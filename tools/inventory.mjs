// `pnpm inventory <words>` (DSN-4, DPR-4): finds an existing part, pattern or component before anything new is built.
// It reads the project's components and features, the pattern catalogue's mapping and the design system's own parts,
// and ranks each by how many of the words its name and its first comment hold.
import { readFileSync } from "node:fs";
import { basename, join } from "node:path";

import { filesUnder } from "./check.mjs";
import { loadConfig, projectRoot } from "./config.mjs";
import { invokedDirectly } from "./invoked.mjs";

/** @returns A name's words: PascalCase, kebab-case and snake_case split and lowered. */
export function wordsOf(name) {
    return name
        .replaceAll(/([a-z0-9])([A-Z])/gu, "$1 $2")
        .split(/[^A-Za-z0-9]+/u)
        .filter(Boolean)
        .map((word) => word.toLowerCase());
}

/** @returns The first comment in a source: its doc block or its first line comment. */
function firstComment(source) {
    return /\/\*\*?([\s\S]*?)\*\//u.exec(source)?.[1] ?? /<!--([\s\S]*?)-->/u.exec(source)?.[1] ?? /^\s*\/\/(.*)$/mu.exec(source)?.[1] ?? "";
}

/** @returns How well an entry matches the words: two for each in its name, one for each in its description. */
export function scoreOf(entry, words) {
    const named = wordsOf(entry.name);
    const described = wordsOf(entry.description);

    return words.reduce((score, word) => {
        const inName = named.some((part) => part.startsWith(word)) ? 2 : 0;
        const inText = described.some((part) => part.startsWith(word)) ? 1 : 0;

        return score + Math.max(inName, inText);
    }, 0);
}

/** @returns Everything the inventory searches: components, features' parts, pattern rows and the design system's parts. */
export function entriesOf(root, config) {
    const entries = [];
    const sources = [
        ["app/components", "component"],
        ["app/features", "feature part"],
        [config.designSystem.source, "design system"],
    ];

    for (const [folder, kind] of sources) {
        for (const path of filesUnder(root, folder).filter((file) => file.endsWith(".vue"))) {
            const source = readFileSync(join(root, path), "utf8");

            entries.push({ kind, name: basename(path, ".vue"), path, description: firstComment(source).slice(0, 300) });
        }
    }

    for (const path of filesUnder(root, "design").filter((file) => file === config.design.patterns)) {
        for (const line of readFileSync(join(root, path), "utf8").split("\n")) {
            const row = /^\|\s*(P-\d+)\s*\|([^|]*)\|(.*)\|\s*$/u.exec(line);

            if (row !== null) {
                entries.push({ kind: "pattern", name: `${row[1] ?? ""} ${(row[2] ?? "").trim()}`, path, description: row[3] ?? "" });
            }
        }
    }

    return entries;
}

async function main() {
    const words = process.argv.slice(2).flatMap((word) => wordsOf(word));

    if (words.length === 0) {
        process.stderr.write("Usage: pnpm inventory <words>\n");
        process.exitCode = 2;

        return;
    }

    const root = projectRoot();
    const config = await loadConfig(root);
    const ranked = entriesOf(root, config)
        .map((entry) => ({ ...entry, score: scoreOf(entry, words) }))
        .filter((entry) => entry.score > 0)
        .sort((one, other) => other.score - one.score || one.name.localeCompare(other.name))
        .slice(0, 20);

    if (ranked.length === 0) {
        process.stdout.write("Nothing matches: a part neither the project nor the design system has goes in the review note as new, with why.\n");

        return;
    }

    process.stdout.write(`${ranked.map((entry) => `${entry.kind.padEnd(13)} ${entry.name.padEnd(36)} ${entry.path}`).join("\n")}\n`);
}

if (invokedDirectly(import.meta.url)) {
    await main();
}
