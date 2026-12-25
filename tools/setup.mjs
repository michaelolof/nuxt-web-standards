// `pnpm standards:setup` (ADO-6): writes the standard's wiring into the project from `.standards/templates/`, and never
// overwrites. A file that exists and differs is left alone and reported; `--force` replaces it; `--dry-run` writes
// nothing. In every folder of the config's `sessionFolders` it writes the same `.mcp.json`, agent settings and skills.
// It never rewrites `nuxt.config.ts`, the project's own code: it says what that file still needs (STY-1).
//
//   node .standards/tools/setup.mjs [--force] [--dry-run]
import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { lintPackages, nuxtConfigProblems, projectRoot, withDefaults } from "./config.mjs";
import { emptyLessons } from "./critique-lesson.mjs";
import { invokedDirectly } from "./invoked.mjs";
import { tempFolder, withTempIgnored } from "./temp.mjs";

const standardUrl = new URL("..", import.meta.url);
const standardRoot = fileURLToPath(standardUrl);

export const skills = ["open-design", "open-design-creator", "critique", "patterns", "research"];

const hookEvents = [
    { event: "SessionStart", matcher: undefined, script: "lessons-at-start.mjs", timeout: 30 },
    { event: "PreToolUse", matcher: "Edit|MultiEdit|Write|NotebookEdit|Bash|mcp__open-design__.*", script: "design-guard.mjs", timeout: 30 },
    { event: "PreToolUse", matcher: "Write|mcp__playwright__.*", script: "throwaway-guard.mjs", timeout: 10 },
    { event: "PostToolUse", matcher: "Edit|MultiEdit|Write", script: "after-edit.mjs", timeout: 120 },
    { event: "PostToolUse", matcher: "mcp__open-design__.*|mcp__playwright__.*|Read|ReadMcpResourceTool", script: "harness-use.mjs", timeout: 10 },
    { event: "Stop", matcher: undefined, script: "before-stop.mjs", timeout: 600 },
];

/** @returns The standard's own package.json: its pnpm. */
function standardManifest() {
    return JSON.parse(readFileSync(join(standardRoot, "package.json"), "utf8"));
}

/** @returns A template's text. */
function template(path) {
    return readFileSync(join(standardRoot, "templates", path), "utf8");
}

/** @returns The path from a session folder to the project's `.standards/`, as a command names it. */
function standardFrom(root, folder) {
    const from = relative(resolve(root, folder), root);

    return from === "" ? ".standards" : `${from}/.standards`;
}

/** @returns A session folder's `.mcp.json` (AGT-2). */
export function mcpJson(root, folder) {
    const standard = standardFrom(root, folder);
    const server = (name) => ({ type: "stdio", command: "node", args: [`${standard}/tools/mcp/${name}.mjs`] });

    return `${JSON.stringify({ mcpServers: { "open-design": server("open-design"), playwright: server("playwright") } }, null, 2)}\n`;
}

/** @returns A session folder's agent settings: both MCP servers enabled and the six hooks wired (AGT-3, DPR-2). */
export function agentSettings(root, folder) {
    const standard = standardFrom(root, folder);
    const hooks = {};

    for (const { event, matcher, script, timeout } of hookEvents) {
        const command = { type: "command", command: `node "$CLAUDE_PROJECT_DIR/${standard}/hooks/${script}"`, timeout };
        const entry = matcher === undefined ? { hooks: [command] } : { matcher, hooks: [command] };

        hooks[event] = [...(hooks[event] ?? []), entry];
    }

    return `${JSON.stringify({ enabledMcpjsonServers: ["open-design", "playwright"], hooks }, null, 4)}\n`;
}

/** @returns AGENTS.md from its template, with the project's name, owner and the standard's version. */
function agentsMd(root, config) {
    const manifest = existsSync(join(root, "package.json")) ? JSON.parse(readFileSync(join(root, "package.json"), "utf8")) : {};
    const version = readFileSync(join(standardRoot, "VERSION"), "utf8").trim();

    return template("AGENTS.md")
        .replaceAll("{{name}}", manifest.name ?? basename(root))
        .replaceAll("{{owner}}", config.owner === "" ? "(name the owner here and in standards.config.mjs)" : config.owner)
        .replaceAll("{{version}}", version);
}

/** @returns Whether a path sits inside the project. */
function inside(root, path) {
    const from = relative(root, resolve(root, path));

    return !from.startsWith("..") && !from.startsWith("/");
}

/** @returns Every file setup writes, by its path from the project's root, with its text and whether it runs. */
export function plannedFiles(root, config) {
    const files = [
        { path: "standards.config.mjs", text: template("standards.config.mjs") },
        { path: "eslint.config.mjs", text: template("eslint.config.mjs") },
        { path: "stylelint.config.mjs", text: template("stylelint.config.mjs") },
        { path: "vitest.config.ts", text: template("vitest.config.ts") },
        { path: ".editorconfig", text: template("editorconfig") },
        { path: ".npmrc", text: template("npmrc") },
        { path: ".nvmrc", text: template("nvmrc") },
        { path: "AGENTS.md", text: agentsMd(root, config) },
        { path: "CLAUDE.md", text: template("CLAUDE.md") },
        { path: ".githooks/pre-commit", text: template("githooks/pre-commit"), runs: true },
        { path: ".githooks/pre-push", text: template("githooks/pre-push"), runs: true },
        { path: ".github/workflows/gate.yml", text: template("github/gate.yml") },
        { path: "playwright.visual.config.ts", text: template("visual/playwright.visual.config.ts") },
        { path: "tests/visual/stories.visual.ts", text: template("visual/stories.visual.ts") },
        { path: config.design.patterns, text: template("design/PATTERNS.md") },
        { path: config.design.lessons, text: emptyLessons },
        { path: config.design.departures, text: template("design/departures.md") },
        { path: join(config.design.reviews, "TEMPLATE.md"), text: template("design/reviews/TEMPLATE.md") },
    ];

    if (inside(root, config.documents.defects)) {
        files.push({ path: config.documents.defects, text: template("docs/test-defects-results.md") });
    }

    for (const folder of config.sessionFolders) {
        files.push({ path: join(folder, ".mcp.json"), text: mcpJson(root, folder) });
        files.push({ path: join(folder, ".claude/settings.json"), text: agentSettings(root, folder) });
    }

    return files;
}

/** @returns package.json with the standard's scripts merged in, and what changed or was left alone. */
export function mergedScripts(manifest, config, force) {
    const expected = JSON.parse(template("package-scripts.json"));
    const scripts = { ...manifest.scripts };
    const added = [];
    const kept = [];

    for (const [name, command] of Object.entries(expected.scripts)) {
        if (config.upstream === null && expected.upstreamOnly.includes(name)) {
            continue;
        }

        if (!(name in scripts)) {
            scripts[name] = command;
            added.push(name);
        } else if (expected.fixed.includes(name) && scripts[name] !== command) {
            if (force) {
                scripts[name] = command;
                added.push(name);
            } else {
                kept.push(`${name} ("${String(scripts[name])}"; the standard's is "${command}")`);
            }
        }
    }

    return { manifest: { ...manifest, scripts }, added, kept };
}

/** @returns What setup would do, and does it unless it's a dry run. */
export function setUp(root, config, options = {}) {
    const { force = false, dryRun = false } = options;
    const report = { written: [], same: [], kept: [], linked: [], scripts: [], todo: nuxtConfigProblems(root) };
    const ignoreFile = join(root, ".gitignore");
    const ignored = withTempIgnored(existsSync(ignoreFile) ? readFileSync(ignoreFile, "utf8") : "");

    if (ignored === undefined) {
        report.same.push(".gitignore");
    } else {
        report.written.push(`.gitignore (${tempFolder}/ added)`);

        if (!dryRun) {
            writeFileSync(ignoreFile, ignored);
        }
    }

    for (const file of plannedFiles(root, config)) {
        const target = join(root, file.path);
        const before = existsSync(target) ? readFileSync(target, "utf8") : undefined;

        if (before === file.text) {
            report.same.push(file.path);
            continue;
        }

        if (before !== undefined && !force) {
            report.kept.push(file.path);
            continue;
        }

        report.written.push(file.path);

        if (!dryRun) {
            mkdirSync(dirname(target), { recursive: true });
            writeFileSync(target, file.text);

            if (file.runs) {
                chmodSync(target, 0o755);
            }
        }
    }

    for (const folder of config.sessionFolders) {
        for (const skill of skills) {
            const link = join(root, folder, ".claude/skills", skill);
            const to = relative(dirname(link), join(root, ".standards/skills", skill));
            const exists = existsSync(link) || (() => {
                try {
                    return lstatSync(link).isSymbolicLink();
                } catch {
                    return false;
                }
            })();
            const linked = exists && lstatSync(link).isSymbolicLink() && readlinkSync(link) === to;

            if (linked) {
                report.same.push(relative(root, link));
                continue;
            }

            if (exists && !force) {
                report.kept.push(relative(root, link));
                continue;
            }

            report.linked.push(relative(root, link));

            if (!dryRun) {
                mkdirSync(dirname(link), { recursive: true });
                rmSync(link, { recursive: true, force: true });
                symlinkSync(to, link, "dir");
            }
        }
    }

    const manifestFile = join(root, "package.json");

    if (existsSync(manifestFile)) {
        const manifest = JSON.parse(readFileSync(manifestFile, "utf8"));
        const merged = mergedScripts(manifest, config, force);

        if (merged.manifest.packageManager === undefined) {
            merged.manifest.packageManager = options.packageManager ?? standardManifest().packageManager;
            merged.added.push("packageManager");
        }

        for (const [name, version] of Object.entries(lintPackages(standardRoot))) {
            const declared = { ...merged.manifest.dependencies, ...merged.manifest.devDependencies };

            if (!(name in declared)) {
                merged.manifest.devDependencies = { ...merged.manifest.devDependencies, [name]: version };
                merged.added.push(`devDependency ${name}@${version}`);
            }
        }

        report.scripts = merged.added;
        report.kept.push(...merged.kept.map((line) => `package.json script ${line}`));

        if (!dryRun && merged.added.length > 0) {
            writeFileSync(manifestFile, `${JSON.stringify(merged.manifest, null, 2)}\n`);
        }
    }

    return report;
}

/** @returns The project's config as setup reads it: the project's file if there is one, else the template, with defaults. */
async function configFor(root) {
    const file = join(root, "standards.config.mjs");
    const from = existsSync(file) ? file : join(standardRoot, "templates/standards.config.mjs");
    const module = await import(`${pathToFileURL(from).href}?at=${String(Date.now())}`);

    return withDefaults(module.default ?? {});
}

async function main() {
    const args = process.argv.slice(2);
    const root = projectRoot();
    const config = await configFor(root);
    const dryRun = args.includes("--dry-run");
    const report = setUp(root, config, { force: args.includes("--force"), dryRun });
    const verb = dryRun ? "Would write" : "Wrote";
    const lines = [
        ...report.written.map((path) => `${verb} ${path}`),
        ...report.linked.map((path) => `${dryRun ? "Would link" : "Linked"} ${path} to the standard's skill`),
        ...report.scripts.map((name) => `${dryRun ? "Would add" : "Added"} package.json ${name}`),
        ...report.kept.map((path) => `Left alone: ${path} differs from the standard's (--force replaces it)`),
        `${String(report.same.length)} already as the standard has them.`,
        ...report.todo.map((line) => `Yours to change: ${line}`),
    ];

    process.stdout.write(`${lines.join("\n")}\n`);

    if (!dryRun) {
        process.stdout.write("Then: fill in standards.config.mjs; building a design system, run pnpm tokens:init; map design/PATTERNS.md; and run pnpm standards:check.\n");
    }
}

if (invokedDirectly(import.meta.url)) {
    await main();
}
