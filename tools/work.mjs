// The work list (IMP-8): given N items to build, they're listed first and each is marked as it's built. Nothing that
// checks a screen runs until all N are: the visual test, the story audit, the harness's look, a job handed to the critic
// and a design's hand-over each refuse while an item isn't built. The issues a check finds are the next list, so a
// re-check waits for every fix in the same way. The list is kept in temp/checks/work.json (LAY-17).
//
//   pnpm work                                  the list: each item, built or not
//   pnpm work start "<item>" "<item>" …        the N items, before the first is built
//   pnpm work add "<item>" …                   an item the work turns out to need
//   pnpm work built <n> … | all                items built, by number
//   pnpm work drop --because "<why>"           the list given up, with the reason: the owner stopped or changed the work
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import { projectRoot } from "./config.mjs";
import { invokedDirectly } from "./invoked.mjs";
import { tempPath } from "./temp.mjs";

/** A command that can't be done, with what to do instead. */
export class Refusal extends Error {}

/** @returns Where the work list is kept. */
function listFile(root) {
    return tempPath(root, "checks", "work.json");
}

/** @returns The work list, or undefined when none is kept. */
export function workList(root) {
    const file = listFile(root);

    return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : undefined;
}

/** @returns A count with its noun, singular for one. */
function counted(count, noun) {
    return `${String(count)} ${noun}${count === 1 ? "" : "s"}`;
}

/** @returns The items on a list not built yet. */
function unbuilt(list) {
    return (list?.items ?? []).filter((item) => item.built === null);
}

/** @returns Why a check must wait (IMP-8), or undefined: every item on the work list is built, or no list is kept. */
export function workRefusal(root) {
    const list = workList(root);
    const left = unbuilt(list);

    if (left.length === 0) {
        return undefined;
    }

    const shown = `${left.slice(0, 5).map((item) => `${String(item.n)} ${String(item.item)}`).join("; ")}${left.length > 5 ? "; …" : ""}`;

    return `IMP-8: build every item before checking any. ${String(left.length)} of ${String(list.items.length)} on the work list `
        + `${left.length === 1 ? "isn't" : "aren't"} built (${shown}): build ${left.length === 1 ? "it" : "them"}, and mark each as it's built with pnpm work built <n>.`;
}

/** @returns The list as lines to show. */
export function listLines(list) {
    if (list === undefined) {
        return ["No work list. Given N items to build, list them first: pnpm work start \"<item>\" … (IMP-8)."];
    }

    const built = list.items.filter((item) => item.built !== null).length;

    return [
        `Work list, started ${String(list.started)}: ${String(built)} of ${String(list.items.length)} built.`,
        ...list.items.map((item) => `  ${String(item.n)} ${item.built === null ? "·" : "✓"} ${String(item.item)}`),
    ];
}

/** @returns The words of a command that aren't its options or their values. */
function wordsOf(args) {
    const words = [];

    for (let at = 0; at < args.length; at += 1) {
        if (args[at] === "--because") {
            at += 1;
        } else if (!String(args[at]).startsWith("--")) {
            words.push(String(args[at]));
        }
    }

    return words;
}

/** @returns The list after a command and what to say; a command that can't be done throws a Refusal. */
export function workStep(list, command, args, now) {
    const words = wordsOf(args);
    const left = unbuilt(list);

    if (command === undefined || command === "list") {
        return { list, said: listLines(list).join("\n") };
    }

    if (command === "start") {
        if (words.length === 0) {
            throw new Refusal("Name every item, before the first is built: pnpm work start \"<item>\" \"<item>\" …");
        }

        if (left.length > 0) {
            throw new Refusal(`The work list has ${counted(left.length, "item")} not built. Build them (pnpm work built <n>), add to `
                + "it (pnpm work add \"<item>\"), or give it up with the reason (pnpm work drop --because \"<why>\").");
        }

        const started = { started: now, items: words.map((item, at) => ({ n: at + 1, item, built: null })) };

        return { list: started, said: `Work list: ${counted(words.length, "item")}. Build ${words.length === 1 ? "it" : "them all"}, marking each as it's built `
            + "(pnpm work built <n>); every check waits until all are (IMP-8)." };
    }

    if (list === undefined) {
        throw new Refusal("No work list: pnpm work start \"<item>\" … first.");
    }

    if (command === "add") {
        if (words.length === 0) {
            throw new Refusal("Name the items: pnpm work add \"<item>\" …");
        }

        const items = [...list.items, ...words.map((item, at) => ({ n: list.items.length + at + 1, item, built: null }))];

        return { list: { ...list, items }, said: `Added ${String(words.length)}: ${counted(items.length, "item")} on the list.` };
    }

    if (command === "built") {
        const numbers = words.includes("all") ? list.items.map((item) => item.n) : words.map(Number);
        const unknown = numbers.filter((n) => !list.items.some((item) => item.n === n));

        if (numbers.length === 0 || unknown.length > 0) {
            throw new Refusal(`Name items on the list, 1 to ${String(list.items.length)}, or all: pnpm work built <n> …`);
        }

        const items = list.items.map((item) => (numbers.includes(item.n) && item.built === null ? { ...item, built: now } : item));
        const still = unbuilt({ items }).length;

        return {
            list: { ...list, items },
            said: still === 0 ? "Every item is built: now check what they changed, once (IMP-8, IMP-18)." : `${String(still)} left to build.`,
        };
    }

    if (command === "drop") {
        const at = args.indexOf("--because");
        const because = at < 0 ? "" : String(args[at + 1] ?? "").trim();

        if (because === "") {
            throw new Refusal("Give the reason: pnpm work drop --because \"<why>\". The list is what holds the checks back (IMP-8).");
        }

        return { list: undefined, said: `Work list dropped, with ${counted(left.length, "item")} not built: ${because}` };
    }

    throw new Refusal("Usage: pnpm work [start \"<item>\" … | add \"<item>\" … | built <n> … | all | drop --because \"<why>\"]");
}

/** Keeps the list, or removes it when there's none. */
function keep(root, list) {
    const file = listFile(root);

    if (list === undefined) {
        rmSync(file, { force: true });

        return;
    }

    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, `${JSON.stringify(list, null, 2)}\n`);
}

if (invokedDirectly(import.meta.url)) {
    const root = projectRoot();
    const [command, ...args] = process.argv.slice(2);

    try {
        const { list, said } = workStep(workList(root), command, args, new Date().toISOString());

        if (command !== undefined && command !== "list") {
            keep(root, list);
        }

        process.stdout.write(`${said}\n`);
    } catch (error) {
        if (!(error instanceof Refusal)) {
            throw error;
        }

        process.stderr.write(`${error.message}\n`);
        process.exitCode = 1;
    }
}
