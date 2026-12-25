// PostToolUse hook on edits and writes (AGT-3): lints the file an agent just changed, so a broken rule is caught at
// the edit that broke it. Exit code 2 hands the findings back. It also tells the session where a critique close's 30
// minutes stand, and each lesson it hasn't heard yet, once (DPR-11, DPR-12).
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { relative } from "node:path";
import { fileURLToPath } from "node:url";

import { projectRoot } from "../tools/config.mjs";

const root = projectRoot();
const env = { ...process.env, STANDARDS_PROJECT_DIR: root };

/** @returns What one of the standard's tools prints, line by line. */
function toolSays(name, args) {
    const url = new URL(`../tools/${name}`, import.meta.url);
    const told = spawnSync(process.execPath, [fileURLToPath(url), ...args], { cwd: root, encoding: "utf8", env });
    const text = told.stdout?.trim() ?? "";

    return text === "" ? [] : [text];
}

const input = JSON.parse(readFileSync(0, "utf8"));
const file = input.tool_input?.file_path ?? "";
const path = relative(root, file);
const checked = path !== "" && !path.startsWith("..") && !/(^|\/)(node_modules|\.nuxt|\.output|\.cache|temp|\.standards|vendor)\//u.test(path);
const findings = [];

if (checked && /\.(vue|ts|mts|mjs|js)$/u.test(path)) {
    const eslint = spawnSync("pnpm", ["exec", "eslint", path], { cwd: root, encoding: "utf8" });

    if (eslint.status !== 0) {
        findings.push(eslint.stdout || eslint.stderr);
    }
}

if (checked && /\.(vue|scss|css)$/u.test(path)) {
    const stylelint = spawnSync("pnpm", ["exec", "stylelint", path], { cwd: root, encoding: "utf8" });

    if (stylelint.status !== 0) {
        findings.push(stylelint.stdout || stylelint.stderr);
    }
}

const messages = toolSays("critique-clock.mjs", ["--notices"]);
const session = input.session_id ?? "";

if (session !== "") {
    messages.push(...toolSays("critique-lesson.mjs", ["--notices", "--session", session]));
}

if (findings.length > 0) {
    messages.unshift(`${path} breaks the project's rules (.standards/RULES.md). Fix these:\n${findings.join("\n")}`);
}

if (messages.length > 0) {
    process.stderr.write(messages.join("\n\n"));
    process.exit(2);
}
