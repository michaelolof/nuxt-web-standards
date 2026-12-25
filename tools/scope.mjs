// What a check of screens covers (IMP-8, IMP-18), for the story audit and the visual gate. By default only the stories
// of what the work changed, named or found from git; every story only on the owner's words. After a round, a re-check
// covers only what failed in it and what changed since, so each round of fixes checks less than the last. Each round's
// record is kept in temp/checks/ (LAY-17).
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";

import { tempPath } from "./temp.mjs";

/** More stories than one piece of work draws: a filter reaching past this is a sweep of an area or the board. */
export const mostStories = 100;

/** The import prefixes Nuxt and Storybook resolve, and where each points from the project's root. */
const aliases = [["~~/", ""], ["@@/", ""], ["~/", "app/"], ["@/", "app/"]];

/** Extensions an import may leave off. */
const extensions = ["", ".ts", ".vue", ".js", ".mjs", ".mts"];

/** @returns A path from the project's root, with its slashes forward and no leading `./`. */
function clean(path) {
    return normalize(path).replaceAll("\\", "/");
}

/** @returns A path without its extension. */
function stem(path) {
    return path.replace(/\.[^./]+$/u, "");
}

/** @returns The files the work changed: against a git ref's common ancestor with HEAD, with what's not committed and what's new. */
export function changedFiles(root, base = "HEAD") {
    const git = (args) => spawnSync("git", args, { cwd: root, encoding: "utf8" });
    const ancestor = base === "HEAD" ? { status: 0, stdout: "HEAD" } : git(["merge-base", base, "HEAD"]);

    if (ancestor.status !== 0) {
        throw new Error(`git can't find ${base}: ${String(ancestor.stderr).trim()}`);
    }

    const diff = git(["diff", "--name-only", ancestor.stdout.trim()]);

    if (diff.status !== 0) {
        throw new Error(`git can't compare with ${base}: ${String(diff.stderr).trim()}`);
    }

    const added = git(["ls-files", "--others", "--exclude-standard"]);
    const lines = `${diff.stdout}\n${added.status === 0 ? added.stdout : ""}`.split("\n");

    return [...new Set(lines.filter((line) => line !== ""))];
}

/** @returns The project files a story file imports directly, from the project's root, as written (an extension may be left off). */
export function importsOf(root, storyFile) {
    const file = join(root, storyFile);

    if (!existsSync(file)) {
        return [];
    }

    const text = readFileSync(file, "utf8");
    const specifiers = [...text.matchAll(/(?:\bimport\s*|\bfrom\s*|\bimport\(\s*)["']([^"']+)["']/gu)].map((found) => found[1] ?? "");

    return specifiers.flatMap((specifier) => {
        const alias = aliases.find(([prefix]) => specifier.startsWith(prefix));

        if (alias !== undefined) {
            return [clean(`${alias[1]}${specifier.slice(alias[0].length)}`)];
        }

        return specifier.startsWith(".") ? [clean(join(dirname(storyFile), specifier))] : [];
    });
}

/** @returns Whether a changed file reaches every foundation page: the token source, what's generated from it, the app's stylesheets, Storybook's config. */
function reachesFoundations(file, config) {
    const tokenFolder = dirname(config.designSystem.tokens.resolver);
    const generated = Object.values(config.designSystem.tokens);

    return file.startsWith(`${tokenFolder}/`) || generated.includes(file) || file.startsWith("app/assets/") || file.startsWith(".storybook/");
}

/** @returns Whether a story's title is a foundation page's. */
function isFoundation(entry) {
    return entry.title === "Foundations" || entry.title.startsWith("Foundations/");
}

/** @returns The stories changed files reach: a changed story file's, those of a story file importing a changed file directly, and the foundation pages for the tokens, stylesheets or Storybook's config. */
export function storiesOfFiles({ root, entries, files, config }) {
    const stories = entries.filter((entry) => entry.type === "story");
    const changed = new Set(files.map((file) => clean(file)));
    const changedStems = new Set([...changed].map((file) => stem(file)));
    const reached = new Set();

    for (const file of new Set(stories.map((entry) => clean(entry.importPath ?? "")))) {
        const imported = importsOf(root, file);

        if (changed.has(file) || imported.some((path) => changed.has(path) || changedStems.has(path) || changedStems.has(stem(path)))) {
            reached.add(file);
        }
    }

    const foundations = [...changed].some((file) => reachesFoundations(file, config));

    return stories.filter((entry) => reached.has(clean(entry.importPath ?? "")) || (foundations && isFoundation(entry)));
}

/** @returns Why a check refuses before it reads a story (IMP-18): it names nothing, or asks for every story without the owner's words. */
export function scopeRefusal({ filters = [], changed = false, all = false, because = "" }) {
    if (all) {
        return because.trim() === "" ? "--all checks every story, only when the owner asks for it: give their words in --because \"…\" (IMP-18)." : undefined;
    }

    if (filters.length === 0 && !changed) {
        return "Check only what you changed (IMP-18): name its stories with --filter <ids or titles>, or --changed for the stories "
            + "the work changed. Every story only on the owner's words: --all --because \"<their words>\".";
    }

    return undefined;
}

/** @returns The stories a check opens, or why it refuses (IMP-18): those named, those the work changed, or every one on the owner's words. */
export function checkScope({ entries, filters = [], changed, all = false, because = "" }) {
    const stories = entries.filter((entry) => entry.type === "story");
    const refusal = scopeRefusal({ filters, changed: changed !== undefined, all, because });

    if (refusal !== undefined) {
        return { refusal };
    }

    if (all) {
        return { stories: stories.filter((entry) => !entry.title.startsWith("Explorations/")), all: true };
    }

    const named = stories.filter((entry) => filters.some((filter) => entry.id.startsWith(filter) || entry.title.startsWith(filter)));

    if (filters.length > 0 && named.length === 0) {
        return { refusal: `--filter matches no story: ${filters.join(", ")}.` };
    }

    if (named.length > mostStories) {
        return { refusal: `--filter reaches ${String(named.length)} stories, more than one piece of work draws (${String(mostStories)}): name the stories of what you changed (IMP-18).` };
    }

    const chosen = new Map([...named, ...(changed ?? [])].map((entry) => [entry.id, entry]));

    return { stories: [...chosen.values()] };
}

/** @returns Every file under a folder, from the project's root. */
function filesIn(root, folder) {
    const start = join(root, folder);

    if (!existsSync(start) || !statSync(start).isDirectory()) {
        return [];
    }

    return readdirSync(start, { withFileTypes: true }).flatMap((entry) => {
        const path = `${folder}/${entry.name}`;

        return entry.isDirectory() ? filesIn(root, path) : [path];
    });
}

/** @returns Each file a story reads, with its content's hash: the story files, what they import, and the foundations' inputs. */
export function fingerprintOf(root, entries, config) {
    const wanted = new Set();

    for (const entry of entries) {
        if (entry.type !== "story") {
            continue;
        }

        const file = clean(entry.importPath ?? "");

        wanted.add(file);

        for (const imported of importsOf(root, file)) {
            wanted.add(imported);
        }
    }

    for (const folder of [dirname(config.designSystem.tokens.resolver), "app/assets", ".storybook"]) {
        for (const file of filesIn(root, folder)) {
            wanted.add(file);
        }
    }

    const hashes = {};

    for (const path of wanted) {
        const found = extensions.map((extension) => `${path}${extension}`).find((candidate) => existsSync(join(root, candidate)) && statSync(join(root, candidate)).isFile());

        if (found !== undefined) {
            hashes[found] = createHash("sha1").update(readFileSync(join(root, found))).digest("hex");
        }
    }

    return hashes;
}

/** @returns Where a tool keeps its last round. */
function roundFile(root, tool) {
    return tempPath(root, "checks", `${tool}.json`);
}

/** @returns A tool's last round, or undefined. */
export function lastRound(root, tool) {
    const file = roundFile(root, tool);

    return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : undefined;
}

/** Keeps a round: the stories checked, those that failed, those whose baselines it made or moved, and the fingerprint of what they read. */
export function recordRound(root, tool, round) {
    const file = roundFile(root, tool);

    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, `${JSON.stringify({ at: new Date().toISOString(), ...round }, null, 2)}\n`);
}

/** @returns The stories a re-check may open after a round: those that failed in it, those whose baselines it made or moved (VIS-4), and those whose files changed since. */
function stillOpen({ root, config, entries, last, fingerprint }) {
    const before = last.fingerprint ?? {};
    const files = Object.keys({ ...before, ...fingerprint }).filter((file) => before[file] !== fingerprint[file]);
    const failed = new Set([...(last.failed ?? []), ...(last.updated ?? [])]);
    const reached = new Set(storiesOfFiles({ root, entries, files, config }).map((entry) => entry.id));

    return entries.filter((entry) => entry.type === "story" && (failed.has(entry.id) || reached.has(entry.id)));
}

/** @returns The stories `--changed` names: against a ref when one is given; else, after a round, what failed and what changed since; else what isn't committed. */
export function changedStories({ root, config, entries, base, last, fingerprint }) {
    if (base === undefined && last !== undefined) {
        return stillOpen({ root, config, entries, last, fingerprint });
    }

    return storiesOfFiles({ root, entries, files: changedFiles(root, base ?? "HEAD"), config });
}

/** @returns Why a re-check reaches too far (IMP-8), or undefined: after a round, only what failed in it and what changed since. */
export function roundProblem({ root, config, entries, stories, last, fingerprint }) {
    if (last === undefined) {
        return undefined;
    }

    const allowed = new Set(stillOpen({ root, config, entries, last, fingerprint }).map((entry) => entry.id));
    const beyond = stories.filter((entry) => !allowed.has(entry.id)).map((entry) => entry.id);

    if (beyond.length === 0) {
        return undefined;
    }

    const shown = `${beyond.slice(0, 5).join(", ")}${beyond.length > 5 ? ", …" : ""}`;

    return `IMP-8: a re-check covers only what failed in the last round, what it made baselines for, and what changed since. ${String(beyond.length)} of these stories did neither (${shown}): leave them out.`;
}
