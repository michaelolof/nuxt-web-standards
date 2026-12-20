// SessionStart hook (AGT-3, DPR-12): a session starts knowing the lessons in force. What it prints is added to the
// session's context; the lessons it names count as heard, so the after-edit hook doesn't repeat them.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { projectRoot } from "../tools/config.mjs";

const lessonUrl = new URL("../tools/critique-lesson.mjs", import.meta.url);

/** @returns The session the agent started, from the hook's input; "" when it sends none. */
function sessionOf() {
    try {
        return JSON.parse(readFileSync(0, "utf8")).session_id ?? "";
    } catch {
        return "";
    }
}

const session = sessionOf();
const named = session === "" ? [] : ["--session", session];
const root = projectRoot();
const told = spawnSync(process.execPath, [fileURLToPath(lessonUrl), "--in-force", ...named], { cwd: root, encoding: "utf8", env: { ...process.env, STANDARDS_PROJECT_DIR: root } });
const text = told.stdout?.trim() ?? "";

if (text !== "") {
    process.stdout.write(`${text}\n`);
}
