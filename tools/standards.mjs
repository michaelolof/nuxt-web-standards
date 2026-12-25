// The standard kept whole (ADO-9): RULES.md generated from the chapters, every chapter's table matching its sections,
// every rule with its parts, every link with its target, every one-liner short, no reason that tells one project's
// story, and the manifest current.
//
//   node tools/standards.mjs             write RULES.md and MANIFEST.json
//   node tools/standards.mjs --check     refuse a standard that isn't whole (the standard's own CI)
//   node tools/standards.mjs --rules [PREFIX]   print the rules at a glance, or one chapter's (pnpm standards:rules)
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { invokedDirectly } from "./invoked.mjs";

const rootUrl = new URL("..", import.meta.url);

/** The standard's own folder. */
export const standardRoot = fileURLToPath(rootUrl);

/** Each chapter's rule prefix, by its number. */
export const prefixes = {
    "01": "LAY",
    "02": "STY",
    "03": "ERR",
    "04": "CMP",
    "05": "DAT",
    "06": "SRV",
    "07": "CON",
    "08": "MCK",
    "09": "SEC",
    "10": "SYS",
    "11": "FND",
    "12": "PRT",
    "13": "VIS",
    "14": "DSN",
    "15": "DPR",
    "16": "TST",
    "17": "IMP",
    "18": "CO",
    "19": "AGT",
    "20": "ADO",
    "21": "RES",
};

/** The longest a rule's one-liner may be, in words. */
export const maxWords = 45;

/** What a Why holds when it tells one project's story instead of giving a reason that holds for any (ADO-9). */
const storySigns = [
    { sign: "a date", pattern: /\b\d{1,2} (?:January|February|March|April|May|June|July|August|September|October|November|December) \d{4}\b/u },
    { sign: "the owner's words", pattern: /\bThe owner[,:]/u },
    { sign: "a quotation", pattern: /"[^"]{25,}"/u },
];

/** Files and folders the manifest leaves out. */
const unhashed = new Set([".git", "node_modules", ".cache", "temp", "MANIFEST.json", ".DS_Store"]);

/** @returns A heading's anchor, as GitHub makes it. */
export function slugOf(heading) {
    const lower = heading.trim().toLowerCase();
    const kept = lower.replaceAll(/[^\p{L}\p{N}\s_-]/gu, "");

    return kept.replaceAll(/\s/gu, "-");
}

/** @returns The chapter files, in order. */
export function chapterFiles(root) {
    const names = readdirSync(root);

    return names.filter((name) => /^\d{2}-[a-z-]+\.md$/u.test(name)).sort();
}

/** @returns A table row's cells, the pipes inside code spans kept. */
function cellsOf(line) {
    const cells = [];
    let current = "";
    let inCode = false;

    for (const char of line.trim().slice(1, -1)) {
        if (char === "`") {
            inCode = !inCode;
        }

        if (char === "|" && !inCode) {
            cells.push(current.trim());
            current = "";
        } else {
            current += char;
        }
    }

    cells.push(current.trim());

    return cells;
}

/**
 * @returns One chapter, read: its title, the lines that say when it applies, its table's rows and its rule
 * sections, each with the text under it.
 */
export function readChapter(root, file) {
    const text = readFileSync(join(root, file), "utf8");
    const lines = text.split("\n");
    const title = (lines[0] ?? "").replace(/^#\s+/u, "");
    const glanceAt = lines.findIndex((line) => line === "## Rules at a glance");
    const intro = glanceAt < 0 ? [] : lines.slice(1, glanceAt);
    const applies = intro.filter((line) => line.startsWith("**Applies when**"));
    const rows = [];

    for (let at = glanceAt + 1; at < lines.length && glanceAt >= 0; at += 1) {
        const line = lines[at] ?? "";

        if (line === "---" || line.startsWith("## ")) {
            break;
        }

        if (line.startsWith("| ") && !line.startsWith("| ID") && !line.startsWith("| ---")) {
            const [id = "", rule = "", enforced = ""] = cellsOf(line);

            rows.push({
                id,
                rule,
                enforced,
                line: at + 1,
            });
        }
    }

    const sections = [];

    for (const [at, line] of lines.entries()) {
        const found = /^## ([A-Z]+-\d+) · (.+)$/u.exec(line);

        if (found) {
            sections.push({
                id: found[1] ?? "",
                title: found[2] ?? "",
                heading: line.slice(3),
                line: at + 1,
                body: "",
            });
        }

        const last = sections.at(-1);

        if (last && !found) {
            last.body += `${line}\n`;
        }
    }

    return {
        file,
        title,
        applies,
        rows,
        sections,
        text,
    };
}

/** @returns Every heading's anchor in a Markdown file, and the explicit `<a id>` anchors. */
function anchorsOf(text) {
    const anchors = new Set();
    let inFence = false;

    for (const line of text.split("\n")) {
        if (line.startsWith("```")) {
            inFence = !inFence;
        }

        const heading = /^#{1,6}\s+(.+)$/u.exec(line);

        if (heading && !inFence) {
            const slug = slugOf(heading[1] ?? "");

            anchors.add(slug);
        }

        for (const named of line.matchAll(/<a id="([^"]+)"/gu)) {
            anchors.add(named[1] ?? "");
        }
    }

    return anchors;
}

/** @returns The signs of one project's story in a rule's Why, if it has one. */
function storyIn(body) {
    const why = /^\*\*Why\.\*\*[\s\S]*?(?=\n\n|$(?![\s\S]))/mu.exec(body)?.[0] ?? "";

    return storySigns.filter((story) => story.pattern.test(why)).map((story) => story.sign);
}

/** @returns Every problem with one chapter's rules. */
export function chapterProblems(chapter) {
    const problems = [];
    const number = chapter.file.slice(0, 2);
    const prefix = prefixes[number];
    const where = chapter.file;

    if (prefix === undefined) {
        problems.push(`${where}: no prefix for chapter ${number}`);

        return problems;
    }

    const rowIds = chapter.rows.map((row) => row.id);
    const sectionIds = chapter.sections.map((section) => section.id);

    for (const [index, id] of rowIds.entries()) {
        const expected = `${prefix}-${String(index + 1)}`;

        if (id !== expected) {
            problems.push(`${where}: the table's row ${String(index + 1)} is ${id}, expected ${expected}`);
        }
    }

    if (rowIds.join(",") !== sectionIds.join(",")) {
        problems.push(`${where}: the table (${rowIds.join(", ")}) and the sections (${sectionIds.join(", ")}) differ`);
    }

    for (const row of chapter.rows) {
        const words = row.rule.split(/\s+/u).filter((word) => word !== "");

        if (words.length > maxWords) {
            problems.push(`${where}:${String(row.line)}: ${row.id}'s one-liner has ${String(words.length)} words (at most ${String(maxWords)})`);
        }

        if (row.enforced === "") {
            problems.push(`${where}:${String(row.line)}: ${row.id} says nothing in "Enforced by"`);
        }
    }

    for (const section of chapter.sections) {
        if (!section.body.includes("**Rule.**")) {
            problems.push(`${where}:${String(section.line)}: ${section.id} has no **Rule.**`);
        }

        if (!section.body.includes("**Checked by.**")) {
            problems.push(`${where}:${String(section.line)}: ${section.id} has no **Checked by.**`);
        }

        const story = storyIn(section.body);

        if (story.length > 0) {
            problems.push(`${where}:${String(section.line)}: ${section.id}'s Why holds ${story.join(" and ")}: give the reason, for a reader who has never seen the project (ADO-9)`);
        }
    }

    return problems;
}

/** @returns Every Markdown file of the standard, by its path from the root. */
function markdownFiles(root, folder = root) {
    const found = [];

    for (const name of readdirSync(folder)) {
        if (unhashed.has(name)) {
            continue;
        }

        const path = join(folder, name);

        if (statSync(path).isDirectory()) {
            found.push(...markdownFiles(root, path));
        } else if (name.endsWith(".md")) {
            const from = relative(root, path);

            found.push(from);
        }
    }

    return found;
}

/** @returns Every relative link in the standard's Markdown that leads nowhere. */
export function brokenLinks(root) {
    const problems = [];
    const files = markdownFiles(root);
    const anchors = new Map();

    for (const file of files) {
        const text = readFileSync(join(root, file), "utf8");

        anchors.set(file, anchorsOf(text));
    }

    // A template's links resolve in the project it's written into, never here.
    for (const file of files.filter((path) => !path.startsWith("templates/"))) {
        const text = readFileSync(join(root, file), "utf8");
        const folder = file.includes("/") ? file.slice(0, file.lastIndexOf("/") + 1) : "";
        let inFence = false;

        for (const [at, line] of text.split("\n").entries()) {
            if (line.startsWith("```")) {
                inFence = !inFence;
            }

            if (inFence) {
                continue;
            }

            for (const link of line.matchAll(/\]\(([^)\s]+)\)/gu)) {
                const target = link[1] ?? "";

                if (/^(https?:|mailto:)/u.test(target) || target.startsWith("../")) {
                    continue;
                }

                const [path = "", anchor = ""] = target.split("#");
                const resolved = path === "" ? file : `${folder}${path}`;

                if (path !== "" && !existsSync(join(root, resolved))) {
                    problems.push(`${file}:${String(at + 1)}: ${target} leads to no file`);
                    continue;
                }

                const known = anchors.get(resolved);

                if (anchor !== "" && known !== undefined && !known.has(anchor)) {
                    problems.push(`${file}:${String(at + 1)}: ${target} leads to no heading`);
                }
            }
        }
    }

    return problems;
}

/** @returns RULES.md, generated from the chapters. */
export function rulesText(chapters) {
    const lines = [
        "# Rules",
        "",
        "Every rule in one line, generated from the chapters by `node tools/standards.mjs`: never edit this file by",
        "hand. Each ID links to its rule, which says why and what checks it.",
        "",
    ];

    for (const chapter of chapters) {
        lines.push(`## [${chapter.title}](${chapter.file})`, "");

        for (const applies of chapter.applies) {
            lines.push(applies, "");
        }

        lines.push("| ID | Rule | Enforced by |", "| --- | --- | --- |");

        for (const row of chapter.rows) {
            const section = chapter.sections.find((candidate) => candidate.id === row.id);
            const anchor = section === undefined ? "" : `#${slugOf(section.heading)}`;

            lines.push(`| [${row.id}](${chapter.file}${anchor}) | ${row.rule} | ${row.enforced} |`);
        }

        lines.push("");
    }

    return lines.join("\n");
}

/** @returns Every file of the standard with its sha256, by path. */
export function manifestOf(root, folder = root) {
    const hashes = {};

    for (const name of readdirSync(folder).sort()) {
        if (unhashed.has(name)) {
            continue;
        }

        const path = join(folder, name);

        if (statSync(path).isDirectory()) {
            Object.assign(hashes, manifestOf(root, path));
        } else {
            const bytes = readFileSync(path);
            const hash = createHash("sha256").update(bytes).digest("hex");
            const from = relative(root, path);

            hashes[from] = hash;
        }
    }

    return hashes;
}

/** @returns The manifest's text: the version and every file's hash. */
export function manifestText(root) {
    const version = readFileSync(join(root, "VERSION"), "utf8").trim();
    const files = manifestOf(root);
    const manifest = {
        version,
        files,
    };

    return `${JSON.stringify(manifest, null, 2)}\n`;
}

/** @returns Every problem with the standard: chapters, links, RULES.md, the manifest. */
export function standardProblems(root) {
    const files = chapterFiles(root);
    const chapters = files.map((file) => readChapter(root, file));
    const problems = chapters.flatMap((chapter) => chapterProblems(chapter));
    const rules = rulesText(chapters);
    const rulesFile = join(root, "RULES.md");
    const ids = chapters.flatMap((chapter) => chapter.rows.map((row) => row.id));
    const repeated = ids.filter((id, index) => ids.indexOf(id) !== index);

    problems.push(...repeated.map((id) => `${id} is used twice`));
    problems.push(...brokenLinks(root));

    if (!existsSync(rulesFile) || readFileSync(rulesFile, "utf8") !== rules) {
        problems.push("RULES.md isn't what the chapters generate: run node tools/standards.mjs");
    }

    const manifestFile = join(root, "MANIFEST.json");

    if (!existsSync(manifestFile) || readFileSync(manifestFile, "utf8") !== manifestText(root)) {
        problems.push("MANIFEST.json isn't current: run node tools/standards.mjs");
    }

    return problems;
}

/** Prints the rules at a glance, or one chapter's. */
function printRules(root, prefix) {
    const files = chapterFiles(root);
    const chapters = files.map((file) => readChapter(root, file));
    const chosen = prefix === undefined
        ? chapters
        : chapters.filter((chapter) => prefixes[chapter.file.slice(0, 2)] === prefix.toUpperCase());

    for (const chapter of chosen) {
        process.stdout.write(`\n${chapter.title}\n`);

        for (const row of chapter.rows) {
            process.stdout.write(`  ${row.id}  ${row.rule}\n`);
        }
    }
}

function main() {
    const args = process.argv.slice(2);
    const root = standardRoot;

    if (args[0] === "--rules") {
        printRules(root, args[1]);

        return;
    }

    if (args[0] === "--check") {
        const problems = standardProblems(root);

        if (problems.length > 0) {
            const text = problems.map((problem) => `✗ ${problem}`).join("\n");

            process.stderr.write(`${text}\n${String(problems.length)} problems.\n`);
            process.exitCode = 1;

            return;
        }

        process.stdout.write("The standard is whole.\n");

        return;
    }

    const files = chapterFiles(root);
    const chapters = files.map((file) => readChapter(root, file));
    const rules = rulesText(chapters);

    writeFileSync(join(root, "RULES.md"), rules);
    writeFileSync(join(root, "MANIFEST.json"), manifestText(root));
    process.stdout.write(`Wrote RULES.md (${String(chapters.length)} chapters) and MANIFEST.json.\n`);
}

if (invokedDirectly(import.meta.url)) {
    main();
}
