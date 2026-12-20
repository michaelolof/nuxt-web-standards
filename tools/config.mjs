// The project's facts (ADO-4): `standards.config.mjs` at the project's root, read with its defaults filled in. Every
// check and the lint factory read the project through this, so an unknown or missing key fails in one place.
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ownRoot = fileURLToPath(new URL("..", import.meta.url));

/**
 * @returns Every package a project declares as its own for the standard (LAY-14): what the standard's lint and tests
 * load, and what its wiring and `pnpm gate:fast` need (Nuxt's ESLint module, Sass, Vitest, vue-tsc).
 */
export function lintPackages(standardRoot = ownRoot) {
    const standard = JSON.parse(readFileSync(join(standardRoot, "package.json"), "utf8"));
    const wiring = JSON.parse(readFileSync(join(standardRoot, "templates/package-scripts.json"), "utf8"));

    return { ...standard.devDependencies, ...wiring.devDependencies };
}

/** The files Nuxt reads its config from. */
const nuxtConfigs = ["nuxt.config.ts", "nuxt.config.mjs", "nuxt.config.js"];

/** @returns What the project's Nuxt config lacks for the standard's lint to load (STY-1). */
export function nuxtConfigProblems(root) {
    const file = nuxtConfigs.find((name) => existsSync(join(root, name)));

    if (file === undefined) {
        return ["STY-1: there's no nuxt.config.ts: Nuxt's ESLint module composes the standard's lint"];
    }

    const text = readFileSync(join(root, file), "utf8");
    const problems = [];

    if (!text.includes("@nuxt/eslint")) {
        problems.push(`STY-1: ${file} doesn't load "@nuxt/eslint" in its modules: it writes the config eslint.config.mjs composes`);
    }

    if (!/stylistic\s*:\s*false/u.test(text)) {
        problems.push(`STY-1: ${file} leaves Nuxt's formatting on: set eslint: { config: { stylistic: false } }, so the standard's is the one`);
    }

    return problems;
}

/** The default type scale (DSN-11): four sizes, each with one job. */
export const defaultTypeScale = [
    { size: 24, job: "the page's title and a record's headline figure" },
    { size: 16, job: "a card's heading, a sheet or dialog title" },
    { size: 14, job: "a row's name, a fact, a sentence" },
    { size: 12, job: "a time, who did it, a table's head, a badge" },
];

/** What a project gets for every key it leaves out. */
export const defaults = {
    owner: "",
    designSystem: {
        name: "",
        source: "vendor/design-system",
        prefix: "",
        tokenPrefix: "",
    },
    uiPrefix: "App",
    shellPrefix: "Shell",
    typeScale: {
        sizes: defaultTypeScale,
        tokens: [],
    },
    themeRoles: {
        file: "app/assets/scss/theme.scss",
        pairs: [],
    },
    copy: { language: "en-GB" },
    upstream: null,
    mocks: null,
    ports: {
        nuxt: 3000,
        storybook: 6006,
        e2e: 3100,
    },
    documents: {
        root: "docs",
        plans: "docs/implementation",
        completions: "docs/completion",
        audits: "docs/audits",
        register: "docs/tasks.md",
        defects: "docs/test-defects-results.md",
        forLater: "docs/feature-requests/for-later.html",
    },
    design: {
        patterns: "design/PATTERNS.md",
        lessons: "design/lessons.md",
        departures: "design/departures.md",
        reviews: "design/reviews",
    },
    storybook: {
        titles: ["Foundations", "UI", "Patterns", "Shell", "Screens", "Explorations"],
    },
    outsideLinks: [],
    stores: [],
    lint: {
        fixtureReferences: [],
        inventedWords: [],
    },
    sessionFolders: ["."],
    greenfield: false,
};

/** The keys a project must set. */
const required = ["owner", "designSystem.name", "designSystem.tokenPrefix"];

/** @returns Whether a value is a plain object. */
function isObject(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** @returns The project's value over the default, objects merged one level down. */
function merged(base, given) {
    const result = { ...base };

    for (const [key, value] of Object.entries(given)) {
        const fallback = base[key];

        result[key] = isObject(fallback) && isObject(value) ? { ...fallback, ...value } : value;
    }

    return result;
}

/** @returns A dotted key's value. */
function valueAt(config, path) {
    let value = config;

    for (const key of path.split(".")) {
        value = isObject(value) ? value[key] : undefined;
    }

    return value;
}

/** @returns Every problem with a project's config: unknown keys, and required keys left empty. */
export function configProblems(given) {
    const problems = [];

    for (const key of Object.keys(given)) {
        if (!(key in defaults)) {
            problems.push(`standards.config.mjs: unknown key "${key}"`);
        }
    }

    const config = merged(defaults, given);

    for (const path of required) {
        const value = valueAt(config, path);

        if (value === undefined || value === "") {
            problems.push(`standards.config.mjs: "${path}" is required`);
        }
    }

    if (config.upstream !== null && !isObject(config.upstream)) {
        problems.push("standards.config.mjs: \"upstream\" is an object or null");
    }

    if (config.mocks !== null && !isObject(config.mocks)) {
        problems.push("standards.config.mjs: \"mocks\" is an object or null");
    }

    return problems;
}

/** @returns The config, with defaults, from the project's raw export. */
export function withDefaults(given) {
    return merged(defaults, given);
}

/** @returns The project's config, read from its root, with defaults; throws when it's missing or wrong. */
export async function loadConfig(root) {
    const file = join(root, "standards.config.mjs");

    if (!existsSync(file)) {
        throw new Error(`No standards.config.mjs in ${root}: run pnpm standards:setup`);
    }

    const url = pathToFileURL(file).href;
    const module = await import(url);
    const given = module.default ?? {};
    const problems = configProblems(given);

    if (problems.length > 0) {
        throw new Error(problems.join("\n"));
    }

    return withDefaults(given);
}

/**
 * @returns The project's root: STANDARDS_PROJECT_DIR when set, else the folder holding `.standards/` when the tools run
 * from there, else the folder the command runs in. A hook started from another session folder still finds the project.
 */
export function projectRoot() {
    const given = process.env.STANDARDS_PROJECT_DIR;

    if (given !== undefined && given !== "") {
        return given;
    }

    const standardUrl = new URL("..", import.meta.url);
    const standard = fileURLToPath(standardUrl).replace(/\/$/u, "");

    return basename(standard) === ".standards" ? dirname(standard) : process.cwd();
}
