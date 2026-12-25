// `pnpm standards:check`: the project against the standard. Each check names the rule it holds and says what to fix.
//
//   node .standards/tools/check.mjs                      every check
//   node .standards/tools/check.mjs --only layout,pages  the checks named
//   node .standards/tools/check.mjs --registry           also each dependency's age on the registry (LAY-12)
//   node .standards/tools/check.mjs --remote             also whether the standard's repository has a newer version tagged
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { configProblems, lintPackages, loadConfig, nuxtConfigProblems } from "./config.mjs";
import { fontProblems } from "./fonts.mjs";
import { invokedDirectly } from "./invoked.mjs";
import { tempFolder, tempIgnored, trackedThrowaway } from "./temp.mjs";
import { baseSheet, systemProblems } from "./tokens.mjs";

const standardUrl = new URL("..", import.meta.url);

/** The standard's own folder: `.standards/` in a project. */
export const standardRoot = fileURLToPath(standardUrl);

const rootFolders = new Set(["app", "server", "shared", "design", "tests", "scripts", "docs", ".standards", "contracts", "mocks", "vendor", "public"]);
const toolFolders = new Set(["node_modules", ".nuxt", ".output", ".data", ".cache", "temp", ".storybook", ".github", ".githooks", ".claude", ".vscode", ".idea", ".git", "storybook-static", "test-results", "playwright-report", "coverage"]);
const appFolders = new Set(["api", "components", "features", "queries", "stores", "composables", "pages", "layouts", "middleware", "plugins", "utils", "assets"]);
const componentFolders = new Set(["ui", "patterns", "shell"]);
const dataStores = new Set(["pg", "postgres", "mysql", "mysql2", "mongodb", "mongoose", "prisma", "@prisma/client", "drizzle-orm", "typeorm", "sequelize", "knex", "redis", "ioredis", "@upstash/redis", "bull", "bullmq", "kafkajs", "amqplib", "better-sqlite3", "sqlite3"]);
const cssFrameworks = new Set(["tailwindcss", "@nuxtjs/tailwindcss", "bootstrap", "bulma", "unocss", "@unocss/nuxt", "windicss"]);

/** @returns Every file under a folder, by path from the project's root, skipping tool folders. */
export function filesUnder(root, folder) {
    const start = join(root, folder);

    if (!existsSync(start)) {
        return [];
    }

    const found = [];
    const stack = [start];

    while (stack.length > 0) {
        const current = stack.pop() ?? "";

        for (const name of readdirSync(current)) {
            const path = join(current, name);

            if (toolFolders.has(name)) {
                continue;
            }

            if (statSync(path).isDirectory()) {
                stack.push(path);
            } else {
                const from = relative(root, path);

                found.push(from);
            }
        }
    }

    return found.sort();
}

/** @returns A file's text, or "" when it doesn't exist. */
function textOf(root, path) {
    const file = join(root, path);

    return existsSync(file) ? readFileSync(file, "utf8") : "";
}

/** @returns The folders directly inside one. */
function foldersIn(root, folder) {
    const start = join(root, folder);

    if (!existsSync(start)) {
        return [];
    }

    return readdirSync(start).filter((name) => statSync(join(start, name)).isDirectory());
}

/** Config (ADO-4). */
function checkConfig(project) {
    return configProblems(project.given);
}

/** Drift (ADO-3): `.standards/` is exactly its manifest. */
function checkDrift(project) {
    const folder = join(project.root, ".standards");
    const manifestFile = join(folder, "MANIFEST.json");

    if (!existsSync(manifestFile)) {
        return ["ADO-1: .standards/MANIFEST.json is missing: add the standard at a tagged version"];
    }

    const manifest = JSON.parse(readFileSync(manifestFile, "utf8"));
    const listed = manifest.files ?? {};
    const present = filesUnder(folder, ".").map((path) => path.replace(/^\.\//u, ""));
    const problems = [];

    for (const path of present) {
        if (path === "MANIFEST.json" || basename(path) === ".DS_Store") {
            continue;
        }

        const bytes = readFileSync(join(folder, path));
        const hash = createHash("sha256").update(bytes).digest("hex");

        if (!(path in listed)) {
            problems.push(`ADO-3: .standards/${path} isn't part of the standard: put a project's own file outside .standards/`);
        } else if (listed[path] !== hash) {
            problems.push(`ADO-3: .standards/${path} was edited: never edit the standard; restore it, or write a project rule`);
        }
    }

    for (const path of Object.keys(listed)) {
        if (!present.includes(path)) {
            problems.push(`ADO-3: .standards/${path} is missing: restore the standard at version ${String(manifest.version)}`);
        }
    }

    return problems;
}

/** Layout (LAY-1, LAY-2, SYS-4). */
function checkLayout(project) {
    const { root, config } = project;
    const problems = [];

    for (const name of foldersIn(root, ".")) {
        if (!rootFolders.has(name) && !toolFolders.has(name)) {
            problems.push(`LAY-1: ${name}/ isn't one of the root's folders (app, server, shared, design, tests, scripts, docs, contracts, mocks, vendor, public)`);
        }
    }

    for (const name of foldersIn(root, "app")) {
        if (!appFolders.has(name)) {
            problems.push(`LAY-2: app/${name}/ isn't one of app's folders`);
        }
    }

    for (const name of foldersIn(root, "app/components")) {
        if (!componentFolders.has(name)) {
            problems.push(`LAY-2: app/components/${name}/ isn't ui/, patterns/ or shell/: a domain's parts belong to its feature`);
        }
    }

    if (config.designSystem.origin === "adopted" && config.designSystem.name !== "" && !existsSync(join(root, config.designSystem.source))) {
        problems.push(`SYS-4: the adopted design system's copy (${config.designSystem.source}) is missing`);
    }

    return problems;
}

/** Features (LAY-4): one flat module each. */
function checkFeatures(project) {
    const problems = [];

    for (const feature of foldersIn(project.root, "app/features")) {
        for (const inner of foldersIn(project.root, `app/features/${feature}`)) {
            problems.push(`LAY-4: app/features/${feature}/${inner}/ is a folder inside a feature: keep the module flat`);
        }
    }

    return problems;
}

const nuxtNames = /^(app|error|app\.config|nuxt\.config)\.(vue|ts)$/u;

/** Names (LAY-9). */
function checkNames(project) {
    const { root, config } = project;
    const problems = [];
    const files = ["app", "server", "shared"].flatMap((folder) => filesUnder(root, folder));
    const dsPrefix = config.designSystem.prefix;

    for (const path of files) {
        const name = basename(path);

        if (nuxtNames.test(name) || name.startsWith("[")) {
            continue;
        }

        if (name.endsWith(".vue")) {
            const routed = path.startsWith("app/pages/") || path.startsWith("app/layouts/");

            if (!routed && !/^[A-Z][A-Za-z0-9]*\.vue$/u.test(name)) {
                problems.push(`LAY-9: ${path}: a component is named in PascalCase`);
            }

            if (path.startsWith("app/components/ui/") && !name.startsWith(config.uiPrefix)) {
                problems.push(`LAY-9: ${path}: a UI part is named ${config.uiPrefix}… (uiPrefix)`);
            }

            if (path.startsWith("app/components/shell/") && !name.startsWith(config.shellPrefix)) {
                problems.push(`LAY-9: ${path}: a shell part is named ${config.shellPrefix}… (shellPrefix)`);
            }

            if (dsPrefix !== "" && name.startsWith(dsPrefix)) {
                problems.push(`LAY-9: ${path}: the design system's prefix (${dsPrefix}) is its own, never the project's`);
            }
        } else if (/\.(ts|mts|mjs)$/u.test(name) && !/^(\d+\.)?[a-z0-9]+(-[a-z0-9]+)*(\.(test|spec|stories|d|config|options|client|server))*\.(ts|mts|mjs)$/u.test(name)) {
            problems.push(`LAY-9: ${path}: a TypeScript file is named in kebab-case`);
        }
    }

    return problems;
}

/** Pages (CMP-6): each declares its permission, or why it's open. */
function checkPages(project) {
    const problems = [];

    for (const path of filesUnder(project.root, "app/pages")) {
        if (!path.endsWith(".vue")) {
            continue;
        }

        const text = textOf(project.root, path);
        const meta = /definePageMeta\(\s*\{[\s\S]*?\}\s*\)/u.exec(text)?.[0] ?? "";

        if (!/\b(permission|signedIn|public)\s*:/u.test(meta)) {
            problems.push(`CMP-6: ${path} declares no permission in definePageMeta (permission, signedIn: "why" or public: "why")`);
        }
    }

    return problems;
}

/** @returns The pattern catalogue's rows from the project's mapping: each id with its cells. */
export function patternRows(text) {
    const rows = [];

    for (const line of text.split("\n")) {
        const found = /^\|\s*([A-Z]+-\d+)\s*\|(.*)\|\s*$/u.exec(line);

        if (found) {
            const cells = (found[2] ?? "").split("|").map((cell) => cell.trim());

            rows.push({
                id: found[1] ?? "",
                cells,
                line,
            });
        }
    }

    return rows;
}

/** Patterns (PRT-10, CMP-4): the project's own catalogue, each pattern naming its components or why it's not used. */
function checkPatterns(project) {
    const { root, config } = project;
    const problems = [];
    const file = config.design.patterns;
    const text = textOf(root, file);

    if (text === "") {
        return [`PRT-10: ${file} is missing: the project's own catalogue of patterns (pnpm standards:setup writes the template)`];
    }

    const rows = patternRows(text).filter((row) => /^P-\d+$/u.test(row.id));
    const numbers = rows.map((row) => Number(row.id.slice(2)));

    for (const [index, number] of numbers.entries()) {
        if (number !== index + 1) {
            problems.push(`PRT-10: ${file}: ${rows[index]?.id ?? ""} is out of order: number the patterns P-01, P-02, … with none missing`);
            break;
        }
    }

    for (const row of rows) {
        const id = row.id;
        const mapped = row.cells.slice(1).join(" ");

        if (/not used/iu.test(mapped)) {
            continue;
        }

        const paths = [...mapped.matchAll(/`([^`]+\.(vue|ts))`/gu)].map((match) => match[1] ?? "");

        if (paths.length === 0) {
            problems.push(`PRT-10: ${file}: ${id} names no component: name them, or write "not used" and why`);
        }

        for (const path of paths) {
            if (!existsSync(join(root, path))) {
                problems.push(`PRT-10: ${file}: ${id} names ${path}, which doesn't exist`);
            }
        }
    }

    const departures = textOf(root, config.design.departures);

    for (const path of filesUnder(root, "app")) {
        const source = textOf(root, path);

        for (const found of source.matchAll(/standards-pattern-exception\s+([A-Z]+-\d+):\s*(.*)/gu)) {
            const id = found[1] ?? "";

            if (!departures.includes(id) || !departures.includes(path)) {
                problems.push(`DSN-4: ${path} departs from ${id}, and ${config.design.departures} has no row for it there`);
            }
        }
    }

    return problems;
}

/** Stores (DAT-9): every store in app/stores/ is listed in the config. */
function checkStores(project) {
    const problems = [];
    const listed = project.config.stores.map((store) => (typeof store === "string" ? store : store.name));

    for (const path of filesUnder(project.root, "app/stores")) {
        const name = basename(path).replace(/\.(ts|mts)$/u, "");

        if (!path.includes(".test.") && !listed.includes(name)) {
            problems.push(`DAT-9: app/stores/${basename(path)} isn't listed in standards.config.mjs's stores: a new store is the owner's decision`);
        }
    }

    return problems;
}

/** @returns The libraries LAY-13 refuses, read from the chapter's table. */
export function refusedLibraries(root = standardRoot) {
    const text = readFileSync(join(root, "01-project-layout.md"), "utf8");
    const section = text.split("## LAY-13")[1]?.split("## LAY-14")[0] ?? "";
    const refused = new Map();

    for (const line of section.split("\n")) {
        if (!line.startsWith("| ") || line.startsWith("| Job") || line.startsWith("| ---")) {
            continue;
        }

        const cells = line.split("|").map((cell) => cell.trim());
        const job = cells[1] ?? "";
        const last = cells[4] ?? "";

        for (const found of last.matchAll(/`([^`]+)`/gu)) {
            refused.set(found[1] ?? "", job);
        }
    }

    return refused;
}

/** Dependencies (LAY-12, LAY-13, SRV-9). */
function checkDependencies(project, options) {
    const { root, config } = project;
    const manifest = JSON.parse(textOf(root, "package.json") || "{}");
    const all = {
        ...manifest.dependencies,
        ...manifest.devDependencies,
    };
    const refused = refusedLibraries(project.standardRoot);
    const problems = [];

    for (const [name, version] of Object.entries(all)) {
        if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/u.test(String(version)) && !String(version).startsWith("workspace:")) {
            problems.push(`LAY-12: ${name} is pinned as "${String(version)}": pin an exact version`);
        }

        if (refused.has(name)) {
            problems.push(`LAY-13: ${name} is refused for "${refused.get(name) ?? ""}": use the standard's library for that job`);
        }

        if (cssFrameworks.has(name)) {
            problems.push(`SYS-10: ${name} is a CSS framework: styles are scoped SCSS on the design system's tokens`);
        }

        if (config.upstream !== null && dataStores.has(name)) {
            problems.push(`SRV-9: ${name} keeps data: the server forwards to the upstream and keeps none`);
        }
    }

    for (const [name, version] of Object.entries(lintPackages(project.standardRoot))) {
        if (!(name in all)) {
            problems.push(`LAY-14: ${name} is loaded by the standard's lint or its tests: add it as a devDependency (${String(version)}), or run pnpm standards:setup`);
        }
    }

    problems.push(...nuxtConfigProblems(root));

    if (!/^pnpm@\d+\.\d+\.\d+$/u.test(String(manifest.packageManager ?? ""))) {
        problems.push("LAY-14: package.json's packageManager pins pnpm at an exact version");
    }

    if (options.registry) {
        const twoWeeks = 14 * 24 * 60 * 60 * 1000;

        for (const [name, version] of Object.entries(all)) {
            try {
                const answer = execFileSync("npm", ["view", `${name}@${String(version)}`, "time", "--json"], { encoding: "utf8" });
                const times = JSON.parse(answer);
                const published = Date.parse(times[String(version)] ?? "");

                if (Number.isFinite(published) && Date.now() - published < twoWeeks) {
                    problems.push(`LAY-12: ${name}@${String(version)} was published less than two weeks ago`);
                }
            } catch {
                problems.push(`LAY-12: couldn't read ${name}@${String(version)}'s age from the registry`);
            }
        }
    }

    return problems;
}

/** The server (SRV-2, SRV-3, SEC-6, MCK-2), where it forwards to an upstream. */
function checkServer(project) {
    const { root, config } = project;

    if (config.upstream === null) {
        return [];
    }

    const problems = [];
    const entry = "server/api/[...path].ts";
    const entryText = textOf(root, entry);
    const agents = textOf(root, "AGENTS.md");

    if (entryText === "") {
        problems.push(`SRV-2: ${entry} is missing: the forwarding entry is one file`);
    } else if (!/export default createForwardingRouter\(/u.test(entryText)) {
        problems.push(`SRV-2: ${entry} is the forwarding entry, and only that: export default createForwardingRouter(…)`);
    }

    const own = [...filesUnder(root, "server/api"), ...filesUnder(root, "server/routes")].filter((path) => path !== entry);

    for (const path of own) {
        const route = path.replace(/\.(ts|mts)$/u, "");

        if (!path.includes(".test.") && !agents.includes(route)) {
            problems.push(`SRV-3: ${path} is an own route not listed in AGENTS.md's own rules`);
        }
    }

    for (const path of filesUnder(root, "server")) {
        if (/audit/iu.test(basename(path)) && !path.startsWith("server/adapters/")) {
            problems.push(`SEC-6: ${path} looks like an audit writer: audit events belong to the upstream`);
        }
    }

    for (const path of filesUnder(root, ".output/server")) {
        if (/(^|\/)mocks\//u.test(path)) {
            problems.push(`MCK-2: the production build holds ${path}`);
        }
    }

    return problems;
}

const fixtureFolder = /(^|\/)(__)?(fixtures?|recordings?|cassettes)(__)?\//iu;
const fixtureFile = /\.(fixtures?|recording)\.[a-z]+$|\.har$/iu;

/** Where stories, tests and a running app get the upstream's data (MCK-1, MCK-10, MCK-11). */
function checkMocks(project) {
    const { root, config } = project;
    const problems = [];

    if (config.upstream !== null) {
        const places = ["app", "design", "tests", ".storybook"].flatMap((folder) => filesUnder(root, folder));

        for (const path of places.filter((place) => fixtureFolder.test(place) || fixtureFile.test(place))) {
            problems.push(`MCK-11: ${path} looks like a fixture or a recorded answer: the upstream's data comes from the mock's seed`);
        }
    }

    if (config.mocks === null) {
        return problems;
    }

    const scripts = JSON.parse(textOf(root, "package.json") || "{}").scripts ?? {};

    if (!("dev:mocks" in scripts)) {
        problems.push("MCK-1: package.json has no dev:mocks: one Nuxt process with every setting the mock needs on a developer's machine");
    }

    if (!/^MOCK_DATASET=per-sign-in\s*$/mu.test(textOf(root, ".env.test"))) {
        problems.push("MCK-10: .env.test doesn't set MOCK_DATASET=per-sign-in: each test signs in on its own copy of the seed");
    }

    return problems;
}

/** Story titles (DPR-4, DPR-5, DPR-9). */
function checkStories(project) {
    const { root, config } = project;
    const problems = [];
    const stories = [...filesUnder(root, "design"), ...filesUnder(root, "app")].filter((path) => path.endsWith(".stories.ts"));

    for (const path of stories) {
        const text = textOf(root, path);
        const title = /\btitle:\s*["'`]([^"'`]+)["'`]/u.exec(text)?.[1];

        if (title === undefined) {
            problems.push(`DPR-9: ${path} has no title: title it in words by its folder`);
            continue;
        }

        const section = title.split("/")[0] ?? "";

        if (!config.storybook.titles.includes(section)) {
            problems.push(`DPR-4: ${path}'s title starts "${section}", not one of the sections (${config.storybook.titles.join(", ")})`);
        }
    }

    if (config.designSystem.origin === "built") {
        const titles = stories.map((path) => /\btitle:\s*["'`]([^"'`]+)["'`]/u.exec(textOf(root, path))?.[1] ?? "");

        for (const name of config.designSystem.foundations) {
            if (!titles.some((title) => title === `Foundations/${name}` || title.startsWith(`Foundations/${name}/`))) {
                problems.push(`SYS-11: the ${name} foundation has no page: a story titled Foundations/${name} that reads the generated tokens (pnpm tokens:init writes one)`);
            }
        }
    }

    return problems;
}

/** Tokens (SYS-2, SYS-6 to SYS-9, SYS-13, SYS-16, FND-2, FND-4): a built system's source, modes, contrast and output. */
function checkTokens(project) {
    return project.config.designSystem.origin === "built" ? systemProblems(project.root, project.config) : [];
}

/** @returns The stylesheets under app/assets a file names, in its order: nuxt.config.ts's `css`, or a preview's imports. */
function sheetsIn(text) {
    const named = text.matchAll(/["'`](?:~\/|@\/|(?:\.\.\/|\.\/)?app\/)(assets\/[^"'`]+\.s?css)["'`]/gu);

    return [...named].map((found) => found[1]);
}

/** The base (FND-31): the app loads the tokens and the base stylesheet, and every story loads what the app loads. */
function checkSheets(project) {
    const { root, config } = project;

    if (config.designSystem.origin !== "built") {
        return [];
    }

    const problems = [];
    const app = sheetsIn(textOf(root, "nuxt.config.ts"));
    const preview = textOf(root, ".storybook/preview.ts");
    const wanted = [config.designSystem.tokens.css, baseSheet].map((path) => relative("app", path)).filter((path) => !path.startsWith(".."));

    for (const sheet of wanted) {
        if (!app.includes(sheet)) {
            problems.push(`FND-31: nuxt.config.ts doesn't load ~/${sheet}: list it in css, the tokens first`);
        }
    }

    if (preview === "") {
        problems.push("FND-31: .storybook/preview.ts is missing: pnpm tokens:init writes one");
    } else if (sheetsIn(preview).join() !== app.join()) {
        problems.push(`FND-31: .storybook/preview.ts loads ${sheetsIn(preview).join(", ") || "no stylesheet"}; nuxt.config.ts loads ${app.join(", ") || "none"}: import the app's, in its order`);
    }

    return problems;
}

/** Fonts (FND-7): each of the project's own `@font-face` rules is what its file holds. */
function checkFonts(project) {
    return fontProblems(project.root, project.config);
}

const hookScripts = ["lessons-at-start.mjs", "design-guard.mjs", "throwaway-guard.mjs", "after-edit.mjs", "harness-use.mjs", "before-stop.mjs"];
const skills = ["open-design", "open-design-creator", "critique", "patterns"];

/** Agents (AGT-1 to AGT-5, DPR-2, ADO-5, ADO-7). */
function checkAgents(project) {
    const { root, config } = project;
    const problems = [];
    const agents = textOf(root, "AGENTS.md");
    const claude = textOf(root, "CLAUDE.md").trim();

    if (agents === "") {
        problems.push("AGT-1: AGENTS.md is missing");
    } else {
        if (!/^\*\*Owner\.\*\*\s+\S/mu.test(agents)) {
            problems.push("AGT-1: AGENTS.md doesn't name the owner (a line starting **Owner.**)");
        }

        if (!agents.includes("## This project's own rules")) {
            problems.push("ADO-5: AGENTS.md has no \"## This project's own rules\" section");
        }

        for (const own of agents.split(/^### /mu).slice(1).filter((part) => /^OWN-\d+/u.test(part))) {
            const id = /^OWN-\d+/u.exec(own)?.[0] ?? "";

            for (const part of ["**Rule.**", "**Why.**", "**Checked by.**"]) {
                if (!own.includes(part)) {
                    problems.push(`ADO-5: AGENTS.md's ${id} has no ${part}`);
                }
            }
        }
    }

    if (claude !== "@AGENTS.md") {
        problems.push("AGT-1: CLAUDE.md is one line, @AGENTS.md");
    }

    for (const folder of config.sessionFolders) {
        const where = folder === "." ? "" : `${folder}/`;
        const mcp = JSON.parse(textOf(root, `${where}.mcp.json`) || "{}");
        const servers = mcp.mcpServers ?? {};

        for (const name of ["open-design", "playwright"]) {
            const args = (servers[name]?.args ?? []).join(" ");

            if (!args.includes(`tools/mcp/${name}.mjs`)) {
                problems.push(`AGT-2: ${where}.mcp.json doesn't start ${name} with the standard's launcher`);
            }
        }

        const settings = JSON.parse(textOf(root, `${where}.claude/settings.json`) || "{}");
        const enabled = settings.enabledMcpjsonServers ?? [];

        if (!enabled.includes("open-design") || !enabled.includes("playwright")) {
            problems.push(`DPR-2: ${where}.claude/settings.json doesn't enable both open-design and playwright`);
        }

        const wired = JSON.stringify(settings.hooks ?? {});

        for (const hook of hookScripts) {
            if (!wired.includes(hook)) {
                problems.push(`AGT-3: ${where}.claude/settings.json doesn't wire ${hook}`);
            }
        }

        for (const skill of skills) {
            const link = join(root, where, ".claude/skills", skill);

            if (!existsSync(join(link, "SKILL.md"))) {
                problems.push(`AGT-5: ${where}.claude/skills/${skill} isn't linked to the standard's skill`);
            } else if (!lstatSync(link).isSymbolicLink()) {
                problems.push(`AGT-5: ${where}.claude/skills/${skill} is a copy: link it to .standards/skills/${skill}`);
            }
        }
    }

    if (!textOf(root, ".githooks/pre-commit").includes("standards:check")) {
        problems.push("AGT-4: .githooks/pre-commit doesn't run pnpm standards:check");
    }

    if (!textOf(root, ".githooks/pre-push").includes("gate:fast")) {
        problems.push("AGT-4: .githooks/pre-push doesn't run pnpm gate:fast");
    }

    if (!/pnpm (run )?gate\b(?!:)/u.test(textOf(root, ".github/workflows/gate.yml"))) {
        problems.push("ADO-7: .github/workflows/gate.yml doesn't run pnpm gate");
    }

    return problems;
}

/** Scripts (AGT-9). */
function checkScripts(project) {
    const manifest = JSON.parse(textOf(project.root, "package.json") || "{}");
    const scripts = manifest.scripts ?? {};
    const expected = JSON.parse(readFileSync(join(project.standardRoot, "templates/package-scripts.json"), "utf8"));
    const problems = [];
    const upstreamOnly = new Set(expected.upstreamOnly ?? []);

    for (const [name, command] of Object.entries(expected.scripts)) {
        if (upstreamOnly.has(name) && project.config.upstream === null) {
            continue;
        }

        if (!(name in scripts)) {
            problems.push(`AGT-9: package.json has no "${name}" script (${String(command)})`);
        } else if (expected.fixed.includes(name) && scripts[name] !== command) {
            problems.push(`AGT-9: package.json's "${name}" is "${String(scripts[name])}", the standard's is "${String(command)}"`);
        }
    }

    return problems;
}

/** @returns A colour's relative luminance, from #rgb or #rrggbb. */
function luminanceOf(hex) {
    const digits = hex.replace("#", "");
    const full = digits.length === 3 ? [...digits].map((digit) => `${digit}${digit}`).join("") : digits.slice(0, 6);
    const channels = [0, 2, 4].map((at) => Number.parseInt(full.slice(at, at + 2), 16) / 255);
    const linear = channels.map((value) => (value <= 0.039_28 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));

    return (0.2126 * (linear[0] ?? 0)) + (0.7152 * (linear[1] ?? 0)) + (0.0722 * (linear[2] ?? 0));
}

/** @returns The contrast between two colours. */
export function contrastOf(first, second) {
    const one = luminanceOf(first);
    const two = luminanceOf(second);
    const lighter = Math.max(one, two);
    const darker = Math.min(one, two);

    return (lighter + 0.05) / (darker + 0.05);
}

/** @returns Every custom property defined in a stylesheet's text, in its light (root) and dark blocks. */
export function propertiesOf(text) {
    const light = {};
    const dark = {};
    const blocks = text.split("}");

    for (const block of blocks) {
        const [selector = "", body = ""] = block.split("{");
        const target = /dark/u.test(selector) ? dark : light;

        for (const found of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/gu)) {
            target[found[1] ?? ""] = (found[2] ?? "").trim();
        }
    }

    return { light, dark };
}

/** @returns A property's colour, following var() through the tables given. */
function resolve(value, tables) {
    let current = value;

    for (let depth = 0; depth < 10; depth += 1) {
        const named = /^var\((--[\w-]+)(?:,[^)]*)?\)$/u.exec(current ?? "");

        if (!named) {
            break;
        }

        const name = named[1] ?? "";
        const found = tables.map((table) => table[name]).find((entry) => entry !== undefined);

        current = found;
    }

    return /^#[0-9a-f]{3,8}$/iu.test(current ?? "") ? current : undefined;
}

/** Theme (SYS-4): the roles are tokens or roles, never literals, and every pair meets its contrast in both themes. */
function checkTheme(project) {
    const { root, config } = project;
    const file = config.themeRoles.file;
    const text = textOf(root, file);

    if (text === "") {
        return config.themeRoles.pairs.length === 0 ? [] : [`SYS-4: ${file} is missing`];
    }

    const problems = [];
    const roles = propertiesOf(text);

    for (const [name, value] of [...Object.entries(roles.light), ...Object.entries(roles.dark)]) {
        if (!/^var\(--[\w-]+(?:,[^)]*)?\)$/u.test(String(value))) {
            problems.push(`SYS-4: ${file}: ${name} is "${String(value)}": a role is one of the design system's tokens or another role`);
        }
    }

    const sheets = filesUnder(root, config.designSystem.source).filter((path) => /\.(s?css)$/u.test(path));
    const tokens = sheets.map((path) => propertiesOf(textOf(root, path)));
    const lightTables = [roles.light, ...tokens.map((table) => table.light)];
    const darkTables = [roles.dark, roles.light, ...tokens.map((table) => table.dark), ...tokens.map((table) => table.light)];

    for (const pair of config.themeRoles.pairs) {
        const minimum = pair.contrast ?? 4.5;

        for (const [theme, tables] of [["light", lightTables], ["dark", darkTables]]) {
            const fore = resolve(`var(${pair.fore})`, tables);
            const back = resolve(`var(${pair.back})`, tables);

            if (fore === undefined || back === undefined) {
                problems.push(`SYS-4: ${pair.fore} on ${pair.back} doesn't resolve to colours in the ${theme} theme`);
                continue;
            }

            const ratio = contrastOf(fore, back);

            if (ratio < minimum) {
                problems.push(`SYS-4: ${pair.fore} on ${pair.back} is ${ratio.toFixed(2)}:1 in the ${theme} theme (at least ${String(minimum)}:1)`);
            }
        }
    }

    return problems;
}

/** Throwaway output (LAY-17): git ignores temp/, and nothing generated and not kept is tracked. */
function checkTemp(project) {
    const problems = [];

    if (!tempIgnored(project.root)) {
        problems.push(`LAY-17: .gitignore doesn't ignore ${tempFolder}/: add "/${tempFolder}/" (pnpm standards:setup does)`);
    }

    for (const path of trackedThrowaway(project.root, project.config)) {
        problems.push(`LAY-17: ${path} is throwaway output tracked by git: untrack it (git rm --cached) and write it under ${tempFolder}/`);
    }

    return problems;
}

export const checks = {
    config: checkConfig,
    drift: checkDrift,
    layout: checkLayout,
    features: checkFeatures,
    names: checkNames,
    pages: checkPages,
    patterns: checkPatterns,
    stores: checkStores,
    dependencies: checkDependencies,
    server: checkServer,
    mocks: checkMocks,
    stories: checkStories,
    agents: checkAgents,
    scripts: checkScripts,
    theme: checkTheme,
    tokens: checkTokens,
    sheets: checkSheets,
    fonts: checkFonts,
    temp: checkTemp,
};

/** @returns Where the standard is installed from: the repository its package.json names. */
export function repositoryOf(standardFolder) {
    const manifest = JSON.parse(readFileSync(join(standardFolder, "package.json"), "utf8"));

    return manifest.repository.url.replace(/^git\+/u, "");
}

/** @returns The versions tagged after this one, from what `git ls-remote --tags` lists. */
export function newerVersions(current, tags) {
    const versions = [...tags.matchAll(/refs\/tags\/v(\d+\.\d+\.\d+)$/gmu)].map((found) => found[1] ?? "");

    return versions.filter((version) => version.localeCompare(current, undefined, { numeric: true }) > 0);
}

/** @returns Whether the standard's repository has a version newer than the project's copy (ADO-2). */
function remoteProblems(standardFolder) {
    const current = readFileSync(join(standardFolder, "VERSION"), "utf8").trim();
    const repository = repositoryOf(standardFolder);
    const asked = spawnSync("git", ["ls-remote", "--tags", repository], { encoding: "utf8" });

    if (asked.status !== 0) {
        return [`ADO-2: ${repository} didn't list its versions: ${asked.stderr.trim()}`];
    }

    const newer = newerVersions(current, asked.stdout);

    return newer.length > 0 ? [`ADO-2: the standard is at ${current}; ${newer.join(", ")} is tagged in ${repository}: read CHANGELOG.md and move the pin`] : [];
}

/** @returns Every problem the checks find in a project. */
export async function projectProblems(root, options = {}) {
    const configFile = join(root, "standards.config.mjs");

    if (!existsSync(configFile)) {
        return ["ADO-4: standards.config.mjs is missing: run pnpm standards:setup"];
    }

    const module = await import(`${configFile}?at=${String(Date.now())}`);
    const given = module.default ?? {};
    const configErrors = configProblems(given);

    if (configErrors.length > 0) {
        return configErrors;
    }

    const config = await loadConfig(root);
    const project = {
        root,
        given,
        config,
        standardRoot: options.standardRoot ?? standardRoot,
    };
    const names = options.only ?? Object.keys(checks);
    const problems = [];

    for (const name of names) {
        const check = checks[name];

        if (check === undefined) {
            problems.push(`No check called ${name}: ${Object.keys(checks).join(", ")}`);
            continue;
        }

        problems.push(...check(project, options));
    }

    if (options.remote === true) {
        problems.push(...remoteProblems(project.standardRoot));
    }

    return problems;
}

async function main() {
    const args = process.argv.slice(2);
    const onlyAt = args.indexOf("--only");
    const options = {
        only: onlyAt < 0 ? undefined : (args[onlyAt + 1] ?? "").split(","),
        registry: args.includes("--registry"),
        remote: args.includes("--remote"),
    };
    const root = process.cwd();
    const problems = await projectProblems(root, options);

    if (problems.length > 0) {
        const text = problems.map((problem) => `✗ ${problem}`).join("\n");

        process.stderr.write(`${text}\n${String(problems.length)} problems against the standard.\n`);
        process.exitCode = 1;

        return;
    }

    const version = readFileSync(join(standardRoot, "VERSION"), "utf8").trim();

    process.stdout.write(`The project meets the standard (v${version}).\n`);
}

if (invokedDirectly(import.meta.url)) {
    await main();
}

