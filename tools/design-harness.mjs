// The design harness (DPR-1): what a session must have done before it changes a design, and before it hands one over,
// read from the session's own record, never from what it says it did. The design guard (hooks/design-guard.mjs) refuses
// the call when anything is missing; the open-design skill runs the steps.
//
//   pnpm design:harness open [--port <storybook port>]   OpenDesign answers, Storybook answers, the craft rules to read
//   pnpm design:harness look <story id> … [--port <p>]    errors first, then 1440×900, 375×812 and dark; overflow
//   node .standards/tools/design-harness.mjs guard        the hook's check of the call on its standard input
import { spawn } from "node:child_process";
import { closeSync, existsSync, fstatSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { loadConfig, projectRoot } from "./config.mjs";
import { coreCrafts, craftFolder, hasCreatorSkill, openDesignToolRefusal, readOnlyOpenDesignTools } from "./harness-record.mjs";
import { invokedDirectly } from "./invoked.mjs";
import { portsOf } from "./ports.mjs";
import { workRefusal } from "./work.mjs";

const standardUrl = new URL("..", import.meta.url);
const standardRoot = fileURLToPath(standardUrl);

/** Prints a line of the command's answer. */
function print(text) {
    process.stdout.write(`${text}\n`);
}

/** @returns Text made safe to put inside a regular expression. */
function escaped(text) {
    return text.replaceAll(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

/** A shell command that can change a file it names. */
const writes = /\bsed\s+(?:-[a-zA-Z]*i\b|--in-place)|\bperl\s+-[a-zA-Z]*i|\bpython3?\b|\bnode\s+(?:-e|--eval|-p|-)(?:\s|$)|\btee\b|\bcp\b|\bmv\b|\brm\b|\brsync\b|\bpatch\b|\bgit\s+(?:checkout|restore|apply|stash|reset)\b|--fix\b|>/u;

/** Redirections that write nowhere a design lives. */
const harmless = /\d?>\s*\/dev\/null|\d?>&\d/gu;

/** Quoted text: an awk range or a grep pattern, never a redirection or a command. */
const quoted = /'[^']*'|"(?:[^"\\]|\\.)*"/gu;

const closeCommand = /critique(?::clock|-clock\.mjs)\s+ready\b[^\n]*--last/u;
const concepts = "design/explorations/concepts/";

/**
 * @returns The paths that make a change a design, for a project's config: a `.vue` in features, components, pages or
 * layouts; a style in app/assets; anything in design/ except its review notes, its lessons and its throwaway concepts.
 */
export function designPaths(config) {
    const underDesign = [`${config.design.reviews.replace(/\/$/u, "")}/`, config.design.lessons, concepts]
        .filter((path) => path.startsWith("design/"))
        .map((path) => escaped(path.slice("design/".length)));
    const notes = underDesign.length === 0 ? "" : `(?!${underDesign.join("|")})`;
    const part = String.raw`[^\s"';|&>]`;
    const inner = String.raw`(?:app\/(?:features|components|pages|layouts)\/${part}*\.vue|app\/assets\/${part}*\.s?css|design\/${notes}${part}+)`;

    return {
        file: new RegExp(`^${inner}$`, "u"),
        command: new RegExp(String.raw`(?:^|[\s"'=(/])${inner}`, "u"),
        concept: new RegExp(String.raw`(?:^|[\s"'=(/])${escaped(concepts)}${part}*`, "u"),
    };
}

/** An absolute path a command names. */
const absolutePath = /(?<=^|[\s"'=(<>])\/[^\s"';|&<>)]+/gu;

/** A change of folder, and where to. */
const changesFolder = /(?:^|[;&|(]\s*)cd\s+("[^"]+"|'[^']+'|[^\s;&|)]+)/gu;

/** @returns Whether a path is the folder or sits inside it. */
function atOrInside(path, folder) {
    const from = relative(folder, path);

    return !from.startsWith("..") && !isAbsolute(from);
}

/**
 * @returns The paths of a shell command that are this project's: its absolute paths inside the root, made relative to
 * it, and its relative paths unless it only moves into folders elsewhere.
 */
function pathsInProject(command, root) {
    const folders = [...command.matchAll(changesFolder)].map((found) => (found[1] ?? "").replaceAll(/^["']|["']$/gu, ""));
    const elsewhere = (folder) => isAbsolute(folder) && !atOrInside(folder, root);
    const movesAway = folders.length > 0 && folders.every(elsewhere);
    const named = [...command.matchAll(absolutePath)]
        .map((found) => found[0])
        .filter((path) => atOrInside(path, root))
        .map((path) => relative(root, path));
    const rest = movesAway ? "" : command.replaceAll(absolutePath, "");

    return [rest, ...named].join(" ");
}

/** @returns Whether a shell command writes, and names a path of this project the pattern matches. */
function commandWrites(command, root, pattern) {
    const plain = command.replaceAll(harmless, "");
    const unquoted = plain.replaceAll(quoted, "''");

    return pattern.test(pathsInProject(plain, root)) && writes.test(unquoted);
}

/** @returns The text a file write puts in: an edit's new text, a write's content. */
function newText(input) {
    const edits = Array.isArray(input.edits) ? input.edits.map((edit) => edit.new_string ?? "") : [];

    return [input.new_string ?? "", input.content ?? "", ...edits].join("\n");
}

/** @returns Whether a path sits inside a folder. */
function inside(path, folder) {
    const from = relative(folder, path);

    return from !== "" && !from.startsWith("..") && !from.startsWith("/");
}

/**
 * @returns What a tool call does to a design: "open-design-mcp", "concept" (an exploration's throwaway concept),
 * "design" (a change to a design), "completion" or "status" (a hand-over to the owner), "close" (the critic's close),
 * or "" (none of these).
 */
export function callKind(tool, input, project) {
    const { root, config } = project;
    const paths = designPaths(config);

    if (tool.startsWith("mcp__open-design__")) {
        return "open-design-mcp";
    }

    if (tool === "Bash") {
        const command = String(input.command ?? "");

        if (closeCommand.test(command)) {
            return "close";
        }

        if (command.includes("Requires approval")) {
            return "status";
        }

        if (commandWrites(command, root, paths.command)) {
            return "design";
        }

        return commandWrites(command, root, paths.concept) ? "concept" : "";
    }

    const given = String(input.file_path ?? input.notebook_path ?? "");

    if (given === "") {
        return "";
    }

    const path = resolve(root, given);
    const completions = resolve(root, config.documents.completions);
    const plans = resolve(root, config.documents.plans);
    const register = resolve(root, config.documents.register);

    if (path.endsWith(".html") && inside(path, completions)) {
        return "completion";
    }

    if ((path === register || (path.endsWith(".html") && inside(path, plans))) && newText(input).includes("Requires approval")) {
        return "status";
    }

    if (!inside(path, root)) {
        return "";
    }

    const from = relative(root, path);

    if (from.startsWith(concepts)) {
        return "concept";
    }

    return paths.file.test(from) ? "design" : "";
}

/** @returns The bytes of a session's record from its last compaction on: what is still in its context. */
function sinceCompaction(transcript) {
    const marker = Buffer.from("\"subtype\":\"compact_boundary\"");
    const file = openSync(transcript, "r");

    try {
        const { size } = fstatSync(file);
        const chunk = 8 * 1024 * 1024;
        let end = size;
        let start = 0;

        while (end > 0) {
            const from = Math.max(0, end - chunk);
            const length = Math.min(size, end + marker.length) - from;
            const bytes = Buffer.alloc(length);

            readSync(file, bytes, 0, length, from);

            const at = bytes.lastIndexOf(marker);

            if (at >= 0) {
                start = from + at;
                break;
            }

            end = from;
        }

        const tail = Buffer.alloc(size - start);

        readSync(file, tail, 0, tail.length, start);

        return tail.toString("utf8");
    } finally {
        closeSync(file);
    }
}

/** @returns A tool result's text. */
function resultText(content) {
    if (typeof content === "string") {
        return content;
    }

    const parts = Array.isArray(content) ? content : [];

    return parts.map((part) => part.text ?? "").join("\n");
}

/** @returns The calls of a session since its last compaction, in order, each with whether it ran without error. */
export function callsOf(transcript) {
    const text = existsSync(transcript) ? sinceCompaction(transcript) : "";
    const lines = text.split("\n").filter((line) => line.includes("\"tool_use\"") || line.includes("\"tool_result\""));
    const calls = [];
    const byId = new Map();

    for (const line of lines) {
        let record;

        try {
            record = JSON.parse(line);
        } catch {
            continue;
        }

        const content = Array.isArray(record.message?.content) ? record.message.content : [];

        for (const part of content) {
            if (part.type === "tool_use") {
                const call = {
                    id: part.id,
                    name: part.name,
                    input: part.input ?? {},
                    ok: false,
                    text: "",
                };

                calls.push(call);
                byId.set(part.id, call);
            }

            if (part.type === "tool_result" && byId.has(part.tool_use_id)) {
                const call = byId.get(part.tool_use_id);

                call.ok = part.is_error !== true;
                call.text = resultText(part.content);
            }
        }
    }

    return calls;
}

/** @returns Whether a command ran the step and kept its exit status: nothing after it hides a failure. */
export function ranWhole(call, step) {
    const command = String(call.input.command ?? "");
    const at = command.search(step);

    if (call.name !== "Bash" || !call.ok || at < 0) {
        return false;
    }

    const rest = command.slice(at);
    const plain = rest.replaceAll(harmless, "");
    const chained = plain.replaceAll("&&", "");

    return !/[;|&\n]/u.test(chained);
}

const storyFrame = /\/iframe\.html\?[^\s]*\bid=/u;
const openStep = /design(?:-harness\.mjs|:harness)\s+open\b/u;
const lookStep = /design(?:-harness\.mjs|:harness)\s+look\b/u;
const auditStep = /audit(?::stories|-stories\.mjs)\b[^\n]*--(?:filter|changed)\b/u;
const gateStep = /\bgate:fast\b/u;

/** @returns What the session still has to do to open the harness, in this context: empty when it's open. */
export function missingToOpen(calls) {
    const missing = [];
    const asked = calls.some((call) => call.name.startsWith("mcp__open-design__") && call.ok);

    if (!asked) {
        missing.push("Ask OpenDesign through its own tools (get_active_context, list_skills): if the session has none, it "
            + "was started without .mcp.json's servers: say so under Needs you, to restart it");
    }

    if (!calls.some((call) => ranWhole(call, openStep))) {
        missing.push("Run `pnpm design:harness open`, and see it pass");
    }

    for (const rule of coreCrafts) {
        const file = join(craftFolder, rule);
        const read = calls.some((call) => {
            const whole = call.input.limit === undefined && (call.input.offset ?? 1) <= 1;

            return call.name === "Read" && call.input.file_path === file && call.ok && whole;
        });

        if (!read) {
            missing.push(`Read OpenDesign's craft rule whole, with the Read tool: ${file}`);
        }
    }

    return missing;
}

/** @returns The index of the session's last design change in its calls, or -1. */
export function lastDesignChange(calls, project) {
    // A refused call changed nothing: it never makes the session one that designed.
    return calls.findLastIndex((call) => call.ok && callKind(call.name, call.input, project) === "design");
}

/** @returns The images a look printed. */
function imagesOf(call) {
    const lines = call.text.split("\n");

    return lines.filter((line) => line.startsWith("image: ")).map((line) => line.slice("image: ".length).trim());
}

/**
 * @returns What the session still has to do before it hands a design over, from its last design change on: look at
 * every changed story and open every image, audit them, gate, and (for the owner's hand-over) give it to the critic.
 */
export function missingToHandOver(calls, kind, project) {
    const from = lastDesignChange(calls, project) + 1;
    const after = calls.slice(from);
    const missing = [];
    const looks = after.filter((call) => ranWhole(call, lookStep));
    const frames = after.filter((call) => call.name === "mcp__playwright__browser_navigate" && storyFrame.test(String(call.input.url ?? "")));
    const phone = after.some((call) => call.name === "mcp__playwright__browser_resize" && Number(call.input.width) <= 420);
    const dark = frames.some((call) => String(call.input.url).includes("theme:dark"));

    if (looks.length === 0 && !(frames.length > 0 && phone && dark)) {
        missing.push("Look at every story the change touched: `pnpm design:harness look <story id> …`, passing (or "
            + "Playwright's tools on each story's frame at 1440×900, 375×812 and in the dark theme)");
    }

    for (const look of looks) {
        const lookAt = after.indexOf(look);

        for (const image of imagesOf(look)) {
            const seen = after.slice(lookAt).some((call) => call.name === "Read" && call.input.file_path === image && call.ok);

            if (!seen) {
                missing.push(`Open what look drew, with the Read tool: ${image}`);
            }
        }
    }

    if (!after.some((call) => ranWhole(call, auditStep))) {
        missing.push("Audit the changed stories: `pnpm audit:stories --changed` (or `--filter <story id>`), passing");
    }

    if (!after.some((call) => ranWhole(call, gateStep))) {
        missing.push("Run `pnpm gate:fast`, passing");
    }

    if (kind !== "close" && !after.some((call) => ranWhole(call, closeCommand))) {
        missing.push("Give the plan to the standing critic: `pnpm critique:clock ready <plan> --last`");
    }

    return missing;
}

/** @returns Whether a folder holds at least one Vue file. */
function holdsVue(folder) {
    return existsSync(folder) && readdirSync(folder, { recursive: true }).some((name) => String(name).endsWith(".vue"));
}

/** @returns Whether the project has the layouts and parts a design reuses: DPR-1's one exception. */
export function hasPartsToReuse(root) {
    return holdsVue(join(root, "app/layouts")) && holdsVue(join(root, "app/components/ui"));
}

/**
 * @returns How the harness opens on this machine: "open-design" where OpenDesign is installed; "reuse" where it isn't
 * and the project has layouts and parts to reuse (DPR-1's exception); "install" where it isn't and the project has none.
 */
export function harnessMode(root, installed = existsSync(craftFolder)) {
    if (installed) {
        return "open-design";
    }

    return hasPartsToReuse(root) ? "reuse" : "install";
}

/** @returns The tools OpenDesign listed in what its server wrote. */
function toolsIn(out) {
    const lines = out.split("\n").filter((line) => line.trim().startsWith("{"));
    const answers = lines.map((line) => {
        try {
            return JSON.parse(line);
        } catch {
            return {};
        }
    });
    const listed = answers.find((message) => message.id === 2);
    const tools = listed?.result?.tools ?? [];

    return tools.map((tool) => tool.name);
}

/** @returns The names of OpenDesign's tools, through the standard's launcher; none when it doesn't answer. */
function askOpenDesign() {
    const server = join(standardRoot, "tools/mcp/open-design.mjs");
    const child = spawn(process.execPath, [server], { stdio: ["pipe", "pipe", "ignore"] });
    let out = "";

    child.stdout.on("data", (data) => {
        out += String(data);
    });

    /** Sends the server one message. */
    function say(message) {
        child.stdin.write(`${JSON.stringify(message)}\n`);
    }

    say({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
            protocolVersion: "2025-06-18",
            capabilities: {},
            clientInfo: { name: "design-harness", version: "1" },
        },
    });

    return new Promise((done) => {
        const asked = setTimeout(() => {
            say({ jsonrpc: "2.0", method: "notifications/initialized" });
            say({ jsonrpc: "2.0", id: 2, method: "tools/list" });
        }, 1500);
        const ended = setTimeout(() => {
            child.stdin.end();
            child.kill("SIGTERM");
        }, 8000);

        child.on("exit", () => {
            clearTimeout(asked);
            clearTimeout(ended);
            done(toolsIn(out));
        });
    });
}

/** @returns The Storybook port from the arguments, else this folder's. */
function portOf(args, root, config) {
    const at = args.indexOf("--port");

    return at >= 0 ? Number(args[at + 1]) : portsOf(root, config).storybook;
}

/** Opens the harness: OpenDesign answers, Storybook answers, and the craft rules to read are there. */
async function open(args, root, config) {
    const failures = [];
    const mode = harnessMode(root);

    if (mode === "install") {
        failures.push("OpenDesign isn't installed, and this project has no layouts and parts to reuse: install OpenDesign's "
            + "desktop app first (DPR-1).");
    } else if (mode === "reuse") {
        print("OpenDesign isn't installed on this machine. The project has layouts and parts to reuse, so the design goes "
            + "ahead from them (DPR-1's exception), and is looked at, audited, gated and critiqued the same.");
    } else {
        const tools = await askOpenDesign();

        if (tools.length === 0) {
            failures.push("OpenDesign didn't answer through .standards/tools/mcp/open-design.mjs: is its desktop app running?");
        } else {
            const reading = tools.filter((name) => readOnlyOpenDesignTools.has(name)).length;

            print(`OpenDesign answers: ${String(tools.length)} tools (${String(reading)} read-only).`);
        }

        const files = coreCrafts.map((rule) => join(craftFolder, rule));
        const absent = files.filter((file) => !existsSync(file));

        if (absent.length > 0) {
            failures.push(`OpenDesign's craft rules are missing: ${absent.join(", ")}.`);
        } else {
            print("Read each of OpenDesign's craft rules whole, with the Read tool, before you change a design:");

            for (const file of files) {
                print(`  ${file}`);
            }
        }
    }

    const port = portOf(args, root, config);

    try {
        const index = await fetch(`http://localhost:${String(port)}/index.json`);
        const body = await index.json();
        const count = Object.keys(body.entries ?? {}).length;

        print(`Storybook answers on :${String(port)}: ${String(count)} entries.`);
    } catch {
        failures.push(`Storybook isn't answering on :${String(port)}. The owner's is never started or stopped (CO-20): start `
            + "your own on a free port with its own CACHE_DIR, pass --port, and stop it when you're done.");
    }

    if (failures.length > 0) {
        process.stderr.write(`${failures.map((failure) => `✗ ${failure}`).join("\n")}\n`);
        process.exitCode = 1;

        return;
    }

    print(`The harness is open. Then read ${config.design.patterns}, ${config.design.lessons}, the plan's experience, and `
        + "OpenDesign's own read-only tools where they help.");
}

/** @returns A story's frame on the Storybook at the port, in the theme when one is given. */
export function storyFrameUrl(port, id, theme) {
    const address = `http://localhost:${String(port)}/iframe.html?id=${encodeURIComponent(id)}&viewMode=story`;

    return theme === undefined ? address : `${address}&globals=theme:${theme}`;
}

/** @returns What overflows the page, and every cell clipped without an ellipsis, at the page's width. */
async function overflowAt(page, width) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(400);

    return page.evaluate(() => {
        const whole = document.documentElement;
        const cells = [...document.querySelectorAll("td, th, [role='cell'], dd, dt")];
        const clipped = cells.filter((cell) => cell.scrollWidth > cell.clientWidth + 1 && getComputedStyle(cell).textOverflow !== "ellipsis");

        return {
            page: whole.scrollWidth > whole.clientWidth,
            clipped: clipped.slice(0, 5).map((cell) => cell.textContent.trim().slice(0, 60)),
        };
    });
}

/** Opens a story's frame and waits until it's drawn. */
async function draw(page, address, errors) {
    await page.goto(address, { waitUntil: "load", timeout: 60_000 });
    await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => undefined);
    await page.waitForTimeout(1500);

    if (await page.locator("vite-error-overlay").count() > 0) {
        errors.push("Vite's error overlay is up");
    }
}

/** Looks at each story: errors first, then 1440×900, 375×812 and 1440×900 dark, measuring overflow at three widths. */
async function look(args, root, config) {
    const port = portOf(args, root, config);
    const portAt = args.indexOf("--port");
    const ids = args.filter((arg, index) => !arg.startsWith("--") && (portAt < 0 || index !== portAt + 1));

    if (ids.length === 0) {
        process.stderr.write("Usage: pnpm design:harness look <story id> … [--port <storybook port>]\n");
        process.exitCode = 2;

        return;
    }

    const waiting = workRefusal(root);

    if (waiting !== undefined) {
        process.stderr.write(`${waiting}\n`);
        process.exitCode = 1;

        return;
    }

    const require = createRequire(join(root, "package.json"));
    const { chromium } = require("@playwright/test");
    const browser = await chromium.launch();
    let failed = false;

    try {
        for (const id of ids) {
            const folder = join(root, "temp/look", id);
            const errors = [];
            const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
            const page = await context.newPage();

            mkdirSync(folder, { recursive: true });
            page.on("console", (message) => {
                if (message.type() === "error") {
                    errors.push(message.text().slice(0, 200));
                }
            });
            page.on("pageerror", (error) => {
                errors.push(String(error).slice(0, 200));
            });

            await draw(page, storyFrameUrl(port, id), errors);

            const overflow = [];

            for (const width of [1440, 1024, 390]) {
                const found = await overflowAt(page, width);

                if (found.page) {
                    overflow.push(`the page scrolls sideways at ${String(width)}`);
                }

                if (found.clipped.length > 0) {
                    overflow.push(`cells clipped at ${String(width)}: ${found.clipped.join(" | ")}`);
                }
            }

            const desk = join(folder, "1440x900-light.png");
            const phone = join(folder, "375x812-light.png");
            const night = join(folder, "1440x900-dark.png");

            await page.setViewportSize({ width: 1440, height: 900 });
            await page.waitForTimeout(400);
            await page.screenshot({ path: desk, fullPage: true });
            await page.setViewportSize({ width: 375, height: 812 });
            await page.waitForTimeout(400);
            await page.screenshot({ path: phone, fullPage: true });
            await page.setViewportSize({ width: 1440, height: 900 });
            await draw(page, storyFrameUrl(port, id, "dark"), errors);
            await page.screenshot({ path: night, fullPage: true });
            await context.close();

            print(`== ${id}`);
            print(errors.length === 0 ? "errors: none" : `errors: ${errors.join(" · ")}`);
            print(overflow.length === 0 ? "overflow: none" : `overflow: ${overflow.join(" · ")}`);

            for (const image of [desk, phone, night]) {
                print(`image: ${image}`);
            }

            failed ||= errors.length > 0 || overflow.length > 0;
        }
    } finally {
        await browser.close();
    }

    if (failed) {
        process.stderr.write("Fix the errors and the overflow first, then look again.\n");
        process.exitCode = 1;
    } else {
        print("Open every image above with the Read tool, and critique each against the craft rules and the standard, in "
            + "the review note.");
    }
}

/** Refuses the call the hook was asked about, telling the session what it still has to do. */
function refuse(what, missing) {
    const lines = [
        `Refused by the design harness (DPR-1): ${what} needs, first:`,
        ...missing.map((step) => `- ${step}`),
        "The open-design skill (.claude/skills/open-design/SKILL.md) gives each step.",
    ];

    process.stderr.write(`${lines.join("\n")}\n`);
    process.exitCode = 2;
}

/** @returns What the guard decides for one call: { refused: what, missing } or null when it may go ahead. */
export function guardDecision(input, project, calls, installed = existsSync(craftFolder)) {
    const kind = callKind(input.tool_name ?? "", input.tool_input ?? {}, project);
    const mode = harnessMode(project.root, installed);
    const opening = mode === "open-design" ? missingToOpen : () => [];

    if (kind === "") {
        return null;
    }

    if (kind === "open-design-mcp") {
        const refusal = openDesignToolRefusal(input.tool_name ?? "", calls);

        return refusal === "" ? null : { refused: "calling OpenDesign to write or generate", missing: [refusal] };
    }

    if (kind === "concept") {
        const why = "Load the open-design-creator skill (.claude/skills/open-design-creator/SKILL.md) first: a production "
            + "design is drawn as stories of real components (DPR-4, DPR-15).";

        return hasCreatorSkill(calls) ? null : { refused: `editing a concept under ${concepts}`, missing: [why] };
    }

    if (kind === "design") {
        if (mode === "install") {
            return {
                refused: "changing a design",
                missing: ["Install OpenDesign's desktop app: this project has no layouts and parts to reuse, so DPR-1's "
                    + "exception doesn't apply"],
            };
        }

        const missing = opening(calls);

        return missing.length === 0 ? null : { refused: "changing a design", missing };
    }

    const designed = project.designed === true || lastDesignChange(calls, project) >= 0;
    const waiting = project.root === undefined ? undefined : workRefusal(project.root);
    const missing = [...(designed ? [...opening(calls), ...missingToHandOver(calls, kind, project)] : []), ...(waiting === undefined ? [] : [waiting])];
    const handOvers = {
        completion: "writing a design's completion document",
        status: "setting a design's status to Requires approval",
        close: "handing a design to the critic's close",
    };

    return missing.length === 0 ? null : { refused: handOvers[kind], missing };
}

/**
 * The hook's check of the call on standard input: a change to a design needs the harness open in this context; a
 * hand-over by a session that changed a design needs the loop done since its last change. A guard that can't run lets
 * the call through and says so (AGT-3).
 */
async function guard(root) {
    const stdin = readFileSync(0, "utf8");
    let config;

    try {
        config = await loadConfig(root);
    } catch (error) {
        process.stderr.write(`The design guard couldn't read the project's config, so it let this call through: ${String(error)}\n`);

        return;
    }

    const input = JSON.parse(stdin);
    const transcript = input.transcript_path ?? "";
    const calls = transcript === "" ? [] : callsOf(transcript);
    const sessions = join(root, "temp/harness/designed");
    const marker = join(sessions, String(input.session_id ?? "unknown").replace(/[^\w-]/gu, "_"));
    const project = {
        root,
        config,
        designed: existsSync(marker),
    };
    const decision = guardDecision(input, project, calls);

    if (decision !== null) {
        refuse(decision.refused, decision.missing);

        return;
    }

    if (callKind(input.tool_name ?? "", input.tool_input ?? {}, project) === "design") {
        mkdirSync(sessions, { recursive: true });
        writeFileSync(marker, "changed a design\n");
    }
}

if (invokedDirectly(import.meta.url)) {
    const [command, ...args] = process.argv.slice(2);
    const root = projectRoot();

    if (command === "guard") {
        await guard(root);
    } else if (command === "open" || command === "look") {
        const config = await loadConfig(root);

        await (command === "open" ? open(args, root, config) : look(args, root, config));
    } else {
        process.stderr.write("Usage: pnpm design:harness open [--port <p>] | look <story id> … [--port <p>]\n");
        process.exitCode = 2;
    }
}
