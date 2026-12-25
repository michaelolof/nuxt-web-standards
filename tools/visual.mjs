// `pnpm test:visual` (VIS-5, VIS-6, VIS-8, IMP-18): the stories of what changed, from the built Storybook, in each
// context of each mode, one changed at a time, at each of `design.widths`, compared with their baselines. Every story
// only when the owner says so. It runs in the Playwright image pinned to the project's @playwright/test, the image CI
// runs; on a workstation it starts that image. After a round, a re-check covers only what failed and what changed (IMP-8).
//
//   pnpm build-storybook && pnpm test:visual --changed [<git ref>]   the stories the work changed
//   pnpm test:visual --filter <story ids or titles>                  the stories named
//   pnpm test:visual --all --because "<the owner's words>"           every story, only when the owner asks
//   … --update-snapshots                                              make or move those stories' baselines (VIS-7)
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { inScope } from "./audit-stories.mjs";
import { loadConfig, projectRoot } from "./config.mjs";
import { invokedDirectly } from "./invoked.mjs";
import { portsOf } from "./ports.mjs";
import { changedStories, checkScope, fingerprintOf, lastRound, recordRound, roundProblem, scopeRefusal } from "./scope.mjs";
import { tempFolder } from "./temp.mjs";
import { workRefusal } from "./work.mjs";

/** Where `pnpm build-storybook` writes the built Storybook. */
export const builtStorybook = `${tempFolder}/storybook`;

/** Where the gate keeps its plan, its report and its results. */
export const visualFolder = `${tempFolder}/visual`;

/** The gate's own options, which aren't passed on to Playwright, and whether each takes a value. */
const ownOptions = {
    "--changed": "optional",
    "--filter": "required",
    "--all": "none",
    "--because": "required",
    "--run": "none",
};

/** @returns The modes a shot can be taken in: the built system's modifiers, or an adopted system's two themes. */
export function modesOf(root, config) {
    const file = join(root, config.designSystem.tokens.json);

    if (config.designSystem.origin === "built" && existsSync(file)) {
        return JSON.parse(readFileSync(file, "utf8")).modes ?? [];
    }

    return [{ name: "theme", contexts: ["light", "dark"], default: "light" }];
}

/** @returns Every shot the gate takes: each story given that's in the sections, in each mode's context, at each width (VIS-5). */
export function shotsOf({ entries, sections, modes, widths }) {
    const stories = entries.filter((entry) => {
        const tags = entry.tags ?? [];
        const inSection = sections.some((section) => entry.title === section || entry.title.startsWith(`${section}/`));

        return entry.type === "story" && inSection && !tags.includes("visual:skip");
    });
    const variants = [{ mode: "default", globals: "" }];

    for (const mode of modes) {
        for (const context of mode.contexts.filter((name) => name !== mode.default)) {
            variants.push({ mode: `${mode.name}-${context}`, globals: `&globals=${mode.name}:${context}` });
        }
    }

    return stories.flatMap((story) => widths.filter((width) => inScope(story, width)).flatMap((width) => variants.map((variant) => ({ story: story.id, ...variant, width }))));
}

/** @returns The gate's options read from its arguments, and what's left for Playwright. */
export function optionsOf(args) {
    const options = {};
    const rest = [];

    for (let at = 0; at < args.length; at += 1) {
        const arg = args[at] ?? "";
        const takes = ownOptions[arg];

        if (takes === undefined) {
            rest.push(arg);
            continue;
        }

        const next = args[at + 1];
        const hasValue = next !== undefined && !next.startsWith("--");

        options[arg.slice(2)] = takes === "none" || !hasValue ? true : next;
        at += takes !== "none" && hasValue ? 1 : 0;
    }

    return { options, rest };
}

/** @returns The stories with a shot that didn't match, from Playwright's JSON report. */
export function failedStories(report) {
    const failed = new Set();
    const walk = (suite) => {
        for (const spec of suite.specs ?? []) {
            if (spec.ok === false) {
                failed.add(String(spec.title).split(" · ")[0]);
            }
        }

        for (const child of suite.suites ?? []) {
            walk(child);
        }
    };

    for (const suite of report.suites ?? []) {
        walk(suite);
    }

    return [...failed];
}

/** @returns The project's exact @playwright/test version, which names its image (VIS-6). */
export function playwrightVersion(root) {
    const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

    return { ...manifest.dependencies, ...manifest.devDependencies }["@playwright/test"];
}

/** @returns Whether this runs inside the Playwright image: its browsers are where the image puts them. */
function inImage() {
    return process.env.PLAYWRIGHT_BROWSERS_PATH === "/ms-playwright" && existsSync("/ms-playwright");
}

/** @returns Playwright's exit status, comparing the shots of the plan already written. */
function compare(root, config, rest) {
    const cli = join(root, "node_modules/@playwright/test/cli.js");
    const env = {
        ...process.env,
        VISUAL_PORT: String(portsOf(root, config).visual),
        VISUAL_PLAN: join(root, visualFolder, "plan.json"),
    };

    return spawnSync(process.execPath, [cli, "test", "-c", "playwright.visual.config.ts", ...rest], { stdio: "inherit", cwd: root, env }).status ?? 1;
}

/** @returns Playwright's exit status, comparing in the pinned image: here when this is it, else in Docker, which is running. */
function compareInImage(root, config, image, rest) {
    if (inImage()) {
        return compare(root, config, rest);
    }

    const user = process.platform === "linux" ? ["--user", `${String(process.getuid?.())}:${String(process.getgid?.())}`, "-e", "HOME=/tmp"] : [];
    const run = spawnSync("docker", ["run", "--rm", "--ipc=host", ...user, "-v", `${root}:/work`, "-w", "/work", image, "node", ".standards/tools/visual.mjs", "--run", ...rest], { stdio: "inherit" });

    return run.status ?? 1;
}

async function main() {
    const root = projectRoot();
    const config = await loadConfig(root);
    const { options, rest } = optionsOf(process.argv.slice(2));
    const fail = (message) => {
        process.stderr.write(`${message}\n`);
        process.exitCode = 1;
    };

    if (options.run === true) {
        process.exitCode = compare(root, config, rest);

        return;
    }

    const filters = typeof options.filter === "string" ? options.filter.split(",").filter(Boolean) : [];
    const because = typeof options.because === "string" ? options.because : "";
    const early = scopeRefusal({ filters, changed: options.changed !== undefined, all: options.all === true, because }) ?? workRefusal(root);

    if (early !== undefined) {
        fail(early);

        return;
    }

    const version = playwrightVersion(root);
    const image = `mcr.microsoft.com/playwright:v${String(version)}-noble`;

    if (!/^\d+\.\d+\.\d+$/u.test(String(version))) {
        fail("VIS-6: package.json doesn't pin @playwright/test at an exact version: its image is named by it");

        return;
    }

    if (!existsSync(join(root, "playwright.visual.config.ts")) || !existsSync(join(root, "tests/visual/stories.visual.ts"))) {
        fail("VIS-5: playwright.visual.config.ts or tests/visual/stories.visual.ts is missing: run pnpm standards:setup");

        return;
    }

    const indexFile = join(root, builtStorybook, "index.json");

    if (!existsSync(indexFile)) {
        fail(`VIS-8: ${builtStorybook}/index.json is missing: run pnpm build-storybook first`);

        return;
    }

    const entries = Object.values(JSON.parse(readFileSync(indexFile, "utf8")).entries ?? {});
    const fingerprint = fingerprintOf(root, entries, config);
    const last = lastRound(root, "visual");
    let changed;

    if (options.changed !== undefined) {
        const base = typeof options.changed === "string" ? options.changed : process.env.VISUAL_BASE;

        try {
            changed = changedStories({ root, config, entries, base, last, fingerprint });
        } catch (error) {
            fail(`VIS-8: ${error instanceof Error ? error.message : String(error)}`);

            return;
        }
    }

    const scope = checkScope({ entries, filters, changed, all: options.all === true, because });

    if ("refusal" in scope) {
        fail(scope.refusal);

        return;
    }

    const problem = scope.all === true ? undefined : roundProblem({ root, config, entries, stories: scope.stories, last, fingerprint });

    if (problem !== undefined) {
        fail(problem);

        return;
    }

    const shots = shotsOf({ entries: scope.stories, sections: config.design.visual.sections, modes: modesOf(root, config), widths: config.design.widths });

    if (shots.length === 0) {
        process.stdout.write(`No story of what changed is in ${config.design.visual.sections.join(", ")}: nothing to compare.\n`);

        return;
    }

    if (!inImage() && spawnSync("docker", ["info", "--format", "{{.ServerVersion}}"], { encoding: "utf8" }).status !== 0) {
        fail(`VIS-6: Docker isn't running here. The visual gate runs in ${image}, never this machine's browser: start Docker and run it again, or let CI run it.`);

        return;
    }

    const compared = [...new Set(shots.map((shot) => shot.story))];
    const resultsFile = join(root, visualFolder, "results.json");

    mkdirSync(join(root, visualFolder), { recursive: true });
    writeFileSync(join(root, visualFolder, "plan.json"), `${JSON.stringify({ shots }, null, 2)}\n`);
    writeFileSync(resultsFile, "{}\n");
    process.stdout.write(`${String(compared.length)} stories, ${String(shots.length)} shots, in ${image}.\n`);

    const status = compareInImage(root, config, image, rest);
    const report = JSON.parse(readFileSync(resultsFile, "utf8"));
    const failed = report.suites === undefined && status !== 0 ? compared : failedStories(report);

    const updating = rest.some((arg) => arg === "-u" || arg.startsWith("--update-snapshots"));

    recordRound(root, "visual", { stories: compared, failed, updated: updating ? compared.filter((story) => !failed.includes(story)) : [], fingerprint });
    process.exitCode = status;
}

if (invokedDirectly(import.meta.url)) {
    await main();
}
