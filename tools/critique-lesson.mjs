// The lessons (DPR-12): a correction given once, written down with its rule and its detector, told to every session
// and checked from then on. The config's `design.lessons` file is the record; this keeps it and reads it.
//
//   pnpm critique:lesson                                   the lessons in force
//   pnpm critique:lesson propose "<the owner's words>" --from <plan>      any session: into the Inbox, for the critic
//   pnpm critique:lesson add "<the owner's words>" --title "<the lesson>" --rule DSN-11 --detector stylelint|lint|hook|look
//   pnpm critique:lesson settle <n>                        the critic: the Inbox's nth entry is settled
//   pnpm critique:lesson area L-1 <feature> clean|told|to fix|fixed|open ["where"]
//   pnpm critique:lesson check                             every lesson names a rule that exists and a known detector
//   node .standards/tools/critique-lesson.mjs --in-force [--session <id>]           for the session-start hook
//   node .standards/tools/critique-lesson.mjs --notices --session <id>              for the after-edit hook
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { loadConfig, projectRoot } from "./config.mjs";
import { invokedDirectly } from "./invoked.mjs";

const standardUrl = new URL("..", import.meta.url);
const standardRoot = fileURLToPath(standardUrl);

export const detectors = new Set(["stylelint", "lint", "hook", "look"]);
export const states = new Set(["unchecked", "clean", "told", "to fix", "fixed", "open"]);

const headOf = /^## (L-(\d+)) · (.+)$/u;
const heardFolder = ".cache/critique/heard";

/** The file a project starts with: what it's for, and an empty Inbox. */
export const emptyLessons = `# Lessons

Corrections made once and applied everywhere (DPR-12). The standing critic keeps this file with \`pnpm critique:lesson\`;
any session adds to its Inbox with \`pnpm critique:lesson propose "<the owner's words>" --from <plan>\`. Every session is
told the lessons in force when it starts, and a new one at its next edit.

A feature's state: **clean** (the lesson holds), **told** (the session holding it has been told), **to fix** (found,
nobody told yet), **fixed**, **open** (an unresolved issue), **unchecked**.

## Inbox

None.
`;

/** @returns The lessons in a lessons file: id, number, title, rule, detector and each feature's state. */
export function lessonsOf(text) {
    const lessons = [];

    for (const part of text.split(/^(?=## )/mu)) {
        const head = headOf.exec(part.split("\n")[0] ?? "");

        if (head === null) {
            continue;
        }

        const rule = /\*\*Rule:\*\*\s*([A-Z]+-\d+)/u.exec(part)?.[1] ?? "";
        const detector = /\*\*Detector:\*\*\s*([a-z]+)/u.exec(part)?.[1] ?? "";
        const areas = [...part.matchAll(/^\| ([\w-]+) \| ([a-z ]+?) \| ([^|]*)\|$/gmu)]
            .filter((row) => row[1] !== "Area")
            .map((row) => ({ area: row[1] ?? "", state: (row[2] ?? "").trim(), where: (row[3] ?? "").trim() }));

        lessons.push({
            id: head[1] ?? "",
            number: Number(head[2]),
            title: head[3] ?? "",
            rule,
            detector,
            areas,
        });
    }

    return lessons;
}

/** @returns The Inbox's entries. */
export function inboxOf(text) {
    const inbox = text.split(/^## Inbox$/mu)[1]?.split(/^## /mu)[0] ?? "";

    return inbox.split("\n").filter((line) => line.startsWith("- "));
}

/** @returns The lessons file with the Inbox's entries replaced. */
function withInbox(text, entries) {
    const [before, after = ""] = text.split(/^## Inbox$/mu);
    const rest = after.includes("\n## ") ? after.slice(after.indexOf("\n## ") + 1) : "";
    const body = entries.length === 0 ? "None." : entries.join("\n");

    return `${before ?? ""}## Inbox\n\n${body}\n${rest === "" ? "" : `\n${rest}`}`;
}

/** @returns The rule IDs the standard and the project's own rules define. */
export function ruleIdsOf(root, standard = standardRoot) {
    const ids = new Set();
    const chapters = readdirSync(standard).filter((name) => /^\d\d-.+\.md$/u.test(name));

    for (const name of chapters) {
        for (const found of readFileSync(join(standard, name), "utf8").matchAll(/^## ([A-Z]+-\d+) · /gmu)) {
            ids.add(found[1]);
        }
    }

    const agents = join(root, "AGENTS.md");

    if (existsSync(agents)) {
        for (const found of readFileSync(agents, "utf8").matchAll(/^### (OWN-\d+)/gmu)) {
            ids.add(found[1]);
        }
    }

    return ids;
}

/** @returns Every problem with the lessons: a rule that doesn't exist, an unknown detector or state. */
export function lessonProblems(text, ruleIds) {
    const problems = [];

    for (const lesson of lessonsOf(text)) {
        if (!ruleIds.has(lesson.rule)) {
            problems.push(`DPR-12: ${lesson.id} names rule "${lesson.rule}", which neither the standard nor AGENTS.md defines`);
        }

        if (!detectors.has(lesson.detector)) {
            problems.push(`DPR-12: ${lesson.id}'s detector "${lesson.detector}" isn't one of ${[...detectors].join(", ")}`);
        }

        for (const area of lesson.areas) {
            if (!states.has(area.state)) {
                problems.push(`DPR-12: ${lesson.id}'s ${area.area} is "${area.state}", not one of ${[...states].join(", ")}`);
            }
        }
    }

    return problems;
}

/** @returns One line per lesson in force. */
export function inForceLines(lessons) {
    return lessons.map((lesson) => `- ${lesson.id} · ${lesson.title} (${lesson.rule}; ${lesson.detector})`);
}

/** @returns A lesson appended to the file, numbered after the last. */
export function withLesson(text, lesson, features, day) {
    const next = Math.max(0, ...lessonsOf(text).map((each) => each.number)) + 1;
    const rows = features.map((feature) => `| ${feature} | unchecked |  |`).join("\n");
    const table = features.length === 0 ? "" : `\n| Area | State | Where |\n| --- | --- | --- |\n${rows}\n`;
    const entry = `## L-${String(next)} · ${lesson.title}\n\n- **From:** the owner: "${lesson.words}"\n- **Rule:** ${lesson.rule} · `
        + `**Detector:** ${lesson.detector}\n- **Since:** ${day}\n${table}`;

    return `${text.trimEnd()}\n\n${entry}`;
}

/** @returns The file with one feature's state set in one lesson. */
export function withArea(text, id, area, state, where) {
    const parts = text.split(/^(?=## )/mu);
    const at = parts.findIndex((part) => part.startsWith(`## ${id} · `));

    if (at < 0) {
        throw new Error(`No lesson ${id}.`);
    }

    const part = parts[at] ?? "";
    const row = `| ${area} | ${state} | ${where} |`;
    const existing = new RegExp(`^\\| ${area} \\| [a-z ]+? \\| [^|]*\\|$`, "mu");
    const changed = existing.test(part)
        ? part.replace(existing, row)
        : part.includes("| Area | State | Where |")
            ? part.replace(/(\| --- \| --- \| --- \|\n(?:\|[^\n]*\n)*)/u, `$1${row}\n`)
            : `${part.trimEnd()}\n\n| Area | State | Where |\n| --- | --- | --- |\n${row}\n\n`;

    parts[at] = changed;

    return parts.join("");
}

/** @returns The lessons a session has heard, and records the ones given as heard. */
function heard(root, session, told) {
    const file = join(root, heardFolder, `${session.replace(/[^\w-]/gu, "_")}.json`);
    const before = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];

    if (told.length > 0) {
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, JSON.stringify([...new Set([...before, ...told])]));
    }

    return before;
}

/** @returns The value after a flag. */
function valueOf(args, flag) {
    const at = args.indexOf(flag);

    return at >= 0 ? args[at + 1] : undefined;
}

async function main() {
    const args = process.argv.slice(2);
    const root = projectRoot();
    const config = await loadConfig(root);
    const file = join(root, config.design.lessons);
    const text = existsSync(file) ? readFileSync(file, "utf8") : emptyLessons;
    const lessons = lessonsOf(text);
    const [command, ...rest] = args;
    const session = valueOf(args, "--session") ?? "";
    const day = new Date().toISOString().slice(0, 10);
    const write = (changed) => {
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, changed);
    };

    if (command === "--in-force") {
        if (lessons.length > 0) {
            process.stdout.write(`Lessons in force (${config.design.lessons}, DPR-12). Design so that each holds; a correction that holds beyond one screen goes to the standing critic: pnpm critique:lesson propose "<their words>" --from <plan>.\n${inForceLines(lessons).join("\n")}\n`);
        }

        if (session !== "") {
            heard(root, session, lessons.map((lesson) => lesson.id));
        }

        return;
    }

    if (command === "--notices") {
        if (session === "") {
            return;
        }

        const already = heard(root, session, []);
        const fresh = lessons.filter((lesson) => !already.includes(lesson.id));

        if (fresh.length > 0) {
            process.stdout.write(`New lessons from the standing critic (${config.design.lessons}):\n${inForceLines(fresh).join("\n")}\n`);
            heard(root, session, fresh.map((lesson) => lesson.id));
        }

        return;
    }

    if (command === undefined || command === "list") {
        process.stdout.write(lessons.length > 0 ? `${inForceLines(lessons).join("\n")}\n` : "No lessons yet.\n");

        return;
    }

    if (command === "check") {
        const problems = lessonProblems(text, ruleIdsOf(root));

        if (problems.length > 0) {
            process.stderr.write(`${problems.join("\n")}\n`);
            process.exitCode = 1;
        }

        return;
    }

    if (command === "propose") {
        const words = rest.find((arg) => !arg.startsWith("--")) ?? "";
        const from = valueOf(rest, "--from") ?? "";

        if (words === "" || from === "") {
            throw new Error("pnpm critique:lesson propose \"<the owner's words>\" --from <plan>");
        }

        write(withInbox(text, [...inboxOf(text), `- ${day} · from ${from}: "${words}"`]));
        process.stdout.write("Proposed: it's in the Inbox for the standing critic.\n");

        return;
    }

    if (command === "settle") {
        const at = Number(rest[0]) - 1;
        const inbox = inboxOf(text);

        if (!(at >= 0 && at < inbox.length)) {
            throw new Error(`The Inbox has ${String(inbox.length)} entries.`);
        }

        write(withInbox(text, inbox.filter((_, index) => index !== at)));
        process.stdout.write("Settled.\n");

        return;
    }

    if (command === "add") {
        const lesson = {
            words: rest.find((arg, index) => !arg.startsWith("--") && !rest[index - 1]?.startsWith("--")) ?? "",
            title: valueOf(rest, "--title") ?? "",
            rule: valueOf(rest, "--rule") ?? "",
            detector: valueOf(rest, "--detector") ?? "",
        };
        const features = existsSync(join(root, "app/features")) ? readdirSync(join(root, "app/features")).filter((name) => !name.startsWith(".")) : [];
        const changed = withLesson(text, lesson, features, day);
        const problems = lessonProblems(changed, ruleIdsOf(root));

        if (lesson.title === "" || problems.length > 0) {
            throw new Error(lesson.title === "" ? "Give the lesson's --title." : problems.join("\n"));
        }

        write(changed);
        process.stdout.write(`Added ${lessonsOf(changed).at(-1)?.id ?? ""}. Every session hears it at its next edit.\n`);

        return;
    }

    if (command === "area") {
        const [id = "", area = "", ...stateWords] = rest;
        const known = [...states].find((state) => stateWords.join(" ").startsWith(state)) ?? "";
        const where = stateWords.join(" ").slice(known.length).trim();

        if (known === "") {
            throw new Error(`The state is one of ${[...states].join(", ")}.`);
        }

        write(withArea(text, id, area, known, where));
        process.stdout.write(`${id}: ${area} is ${known}.\n`);

        return;
    }

    throw new Error(`No command ${command}.`);
}

if (invokedDirectly(import.meta.url)) {
    try {
        await main();
    } catch (error) {
        process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
        process.exitCode = 1;
    }
}
