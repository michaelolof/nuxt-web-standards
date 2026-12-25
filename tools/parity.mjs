// `pnpm design:parity` (CMP-3, DSN-4): each part of the UI layer against the design system's own part it draws. Its
// props, events and slots follow that part's; a part with no counterpart, or a difference, is a departure recorded in
// the departures file with the part's path, or it fails.
import { existsSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

import { filesUnder } from "./check.mjs";
import { loadConfig, projectRoot } from "./config.mjs";
import { invokedDirectly } from "./invoked.mjs";

/** @returns The text inside the brackets that open at `start`, matched to their close. */
function bracketed(text, start, open, close) {
    let depth = 0;

    for (let at = start; at < text.length; at += 1) {
        const arrow = text[at] === ">" && text[at - 1] === "=";

        if (text[at] === open) {
            depth += 1;
        } else if (text[at] === close && !arrow) {
            depth -= 1;

            if (depth === 0) {
                return text.slice(start + 1, at);
            }
        }
    }

    return "";
}

/** @returns The top-level keys of an object literal or type literal's body. */
function keysOf(body) {
    const keys = [];
    let depth = 0;
    let line = "";
    let previous = "";

    for (const character of `${body}\n`) {
        const arrow = character === ">" && previous === "=";
        const opens = "{[(<".includes(character);
        const closes = "}])>".includes(character) && !arrow;

        previous = character;

        if (closes) {
            depth -= 1;
        }

        if (depth === 0 && !closes) {
            if (character === "\n" || character === "," || character === ";") {
                const key = /^\s*(?:readonly\s+)?["']?([\w-]+)["']?\??\s*[:(]/u.exec(line)?.[1];

                if (key !== undefined) {
                    keys.push(key);
                }

                line = "";
            } else {
                line += character;
            }
        }

        if (opens) {
            depth += 1;
        }
    }

    return keys;
}

/** @returns What a macro declares: the keys of its type argument or its object argument, or its array's strings. */
function declared(source, macro) {
    const at = source.indexOf(`${macro}`);

    if (at < 0) {
        return [];
    }

    const after = source.slice(at + macro.length);

    if (after.startsWith("<")) {
        const typed = bracketed(after, 0, "<", ">").trim();

        if (typed.startsWith("{")) {
            return keysOf(bracketed(typed, 0, "{", "}"));
        }

        const named = new RegExp(`(?:interface|type)\\s+${typed}\\s*=?\\s*\\{`, "u").exec(source);

        return named === null ? [] : keysOf(bracketed(source, named.index + named[0].length - 1, "{", "}"));
    }

    const argument = after.startsWith("(") ? bracketed(after, 0, "(", ")").trim() : "";

    if (argument.startsWith("[")) {
        return [...argument.matchAll(/["']([\w:-]+)["']/gu)].map((found) => found[1] ?? "");
    }

    return argument.startsWith("{") ? keysOf(bracketed(argument, 0, "{", "}")) : [];
}

/** @returns A Vue part's props, events and slots, read from its source. */
export function surfaceOf(source) {
    const signatures = [...source.matchAll(/\(\s*(?:e|event)\s*:\s*["']([\w:-]+)["']/gu)].map((found) => found[1] ?? "");
    const events = [...declared(source, "defineEmits"), ...signatures];
    const emitted = [...source.matchAll(/\$emit\(\s*["']([\w:-]+)["']/gu)].map((found) => found[1] ?? "");
    const slots = [...source.matchAll(/<slot\b([^>]*)>/gu)].map((found) => /\bname=["']([\w-]+)["']/u.exec(found[1] ?? "")?.[1] ?? "default");

    return {
        props: [...new Set(declared(source, "defineProps"))].sort(),
        events: [...new Set([...events, ...emitted])].sort(),
        slots: [...new Set(slots)].sort(),
    };
}

/** @returns The differences between our part and the design system's: what's missing and what's added, by kind. */
export function differencesOf(ours, theirs) {
    const found = [];

    for (const kind of ["props", "events", "slots"]) {
        const missing = theirs[kind].filter((name) => !ours[kind].includes(name));
        const added = ours[kind].filter((name) => !theirs[kind].includes(name));

        if (missing.length > 0) {
            found.push(`${kind} missing: ${missing.join(", ")}`);
        }

        if (added.length > 0) {
            found.push(`${kind} added: ${added.join(", ")}`);
        }
    }

    return found;
}

/** @returns Every parity problem in a project. */
export function parityProblems(root, config) {
    const source = config.designSystem.source;
    const theirs = filesUnder(root, source).filter((path) => path.endsWith(".vue"));

    if (theirs.length === 0) {
        return { skipped: `The design system's copy (${source}) ships no Vue parts: its stories are the reference (CMP-3).`, problems: [] };
    }

    const departures = existsSync(join(root, config.design.departures)) ? readFileSync(join(root, config.design.departures), "utf8") : "";
    const byName = new Map(theirs.map((path) => [basename(path, ".vue").replace(new RegExp(`^${config.designSystem.prefix}`, "u"), ""), path]));
    const problems = [];

    for (const path of filesUnder(root, "app/components/ui").filter((file) => file.endsWith(".vue"))) {
        const name = basename(path, ".vue").replace(new RegExp(`^${config.uiPrefix}`, "u"), "");
        const counterpart = byName.get(name);
        const recorded = departures.includes(path);

        if (counterpart === undefined) {
            if (!recorded) {
                problems.push(`CMP-3: ${path} draws no part of the design system (no ${config.designSystem.prefix}${name}.vue): record it in ${config.design.departures}`);
            }

            continue;
        }

        const differences = differencesOf(surfaceOf(readFileSync(join(root, path), "utf8")), surfaceOf(readFileSync(join(root, counterpart), "utf8")));

        if (differences.length > 0 && !recorded) {
            problems.push(`CMP-3: ${path} against ${counterpart}: ${differences.join("; ")}`);
        }
    }

    return { skipped: "", problems };
}

async function main() {
    const root = projectRoot();
    const config = await loadConfig(root);
    const { skipped, problems } = parityProblems(root, config);

    if (skipped !== "") {
        process.stdout.write(`${skipped}\n`);

        return;
    }

    if (problems.length > 0) {
        process.stderr.write(`${problems.map((problem) => `✗ ${problem}`).join("\n")}\n`);
        process.exitCode = 1;

        return;
    }

    process.stdout.write("Every UI part follows the design system's.\n");
}

if (invokedDirectly(import.meta.url)) {
    await main();
}
