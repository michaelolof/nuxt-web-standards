// `pnpm design:sync` (SYS-13, SYS-18): puts the built system into OpenDesign as one of its design systems, so what's
// designed there is drawn with the project's own tokens and choices. One way only: the repository is the source and
// nothing is read back. It writes OpenDesign's package (od-design-system-project/v1): the generated DESIGN.md, the
// tokens' stylesheet with OpenDesign's slots bound to the project's tokens (designSystem.openDesign.slots), the slots'
// values, the fonts, and how an agent uses it.
//
//   pnpm tokens:build && pnpm design:sync                 into OpenDesign's catalogue on this machine
//   pnpm design:sync --out temp/open-design                into a folder, to look at it first
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";

import { loadConfig, projectRoot } from "./config.mjs";
import { fontFacesIn, fontFileOf } from "./fonts.mjs";
import { invokedDirectly } from "./invoked.mjs";
import { designFile, jsonFile, propertyOf, readSystem, referenceOf } from "./tokens.mjs";

/** OpenDesign's token slots (its TOKEN_SCHEMA): each one's kind of value, and the layer OpenDesign files it under. */
export const openDesignSlots = {
    "--bg": { type: "color", layer: "A1-identity" },
    "--surface": { type: "color", layer: "A1-identity" },
    "--fg": { type: "color", layer: "A1-identity" },
    "--muted": { type: "color", layer: "A1-identity" },
    "--border": { type: "color", layer: "A1-identity" },
    "--accent": { type: "color", layer: "A1-identity" },
    "--font-display": { type: "fontFamily", layer: "A1-identity" },
    "--font-body": { type: "fontFamily", layer: "A1-identity" },
    "--surface-warm": { type: "color", layer: "B-slot" },
    "--fg-2": { type: "color", layer: "B-slot" },
    "--meta": { type: "color", layer: "B-slot" },
    "--border-soft": { type: "color", layer: "B-slot" },
    "--accent-on": { type: "color", layer: "A2" },
    "--accent-hover": { type: "color", layer: "A2" },
    "--accent-active": { type: "color", layer: "A2" },
    "--success": { type: "color", layer: "A2" },
    "--warn": { type: "color", layer: "A2" },
    "--danger": { type: "color", layer: "A2" },
    "--font-mono": { type: "fontFamily", layer: "A2" },
    "--text-xs": { type: "dimension", layer: "A1-structure" },
    "--text-sm": { type: "dimension", layer: "A1-structure" },
    "--text-base": { type: "dimension", layer: "A1-structure" },
    "--text-lg": { type: "dimension", layer: "A1-structure" },
    "--text-xl": { type: "dimension", layer: "A1-structure" },
    "--text-2xl": { type: "dimension", layer: "A1-structure" },
    "--text-3xl": { type: "dimension", layer: "A1-structure" },
    "--text-4xl": { type: "dimension", layer: "A1-structure" },
    "--leading-tight": { type: "number", layer: "A1-structure" },
    "--leading-body": { type: "number", layer: "A1-structure" },
    "--tracking-display": { type: "dimension", layer: "A1-structure" },
    "--space-1": { type: "dimension", layer: "A2" },
    "--space-2": { type: "dimension", layer: "A2" },
    "--space-3": { type: "dimension", layer: "A2" },
    "--space-4": { type: "dimension", layer: "A2" },
    "--space-5": { type: "dimension", layer: "A2" },
    "--space-6": { type: "dimension", layer: "A2" },
    "--space-8": { type: "dimension", layer: "A2" },
    "--space-12": { type: "dimension", layer: "A2" },
    "--radius-sm": { type: "dimension", layer: "A2" },
    "--radius-md": { type: "dimension", layer: "A2" },
    "--radius-lg": { type: "dimension", layer: "A2" },
    "--radius-pill": { type: "dimension", layer: "A2" },
    "--elev-raised": { type: "shadow", layer: "A2" },
    "--focus-ring": { type: "shadow", layer: "A2" },
    "--motion-fast": { type: "duration", layer: "A2" },
    "--motion-base": { type: "duration", layer: "A2" },
    "--ease-standard": { type: "cubicBezier", layer: "A2" },
    "--container-max": { type: "dimension", layer: "A1-structure" },
};

/** @returns OpenDesign's catalogue of design systems on this machine, or undefined where it isn't known. */
export function catalogueFolder() {
    if (process.env.OPEN_DESIGN_CATALOG !== undefined && process.env.OPEN_DESIGN_CATALOG !== "") {
        return process.env.OPEN_DESIGN_CATALOG;
    }

    return process.platform === "darwin" ? join(homedir(), "Library/Application Support/Open Design/namespaces/release-stable/data/design-systems") : undefined;
}

/** @returns The package's id: the system's name in lowercase words joined by hyphens. */
export function packageId(name) {
    return name.toLowerCase().replaceAll(/[^a-z0-9]+/gu, "-").replaceAll(/^-|-$/gu, "");
}

/** The part of a typography token that each of OpenDesign's slots of another kind takes, by the slot's name. */
const typographyParts = [
    ["--font-", "fontFamily"],
    ["--text-", "fontSize"],
    ["--leading-", "lineHeight"],
    ["--tracking-", "letterSpacing"],
];

/** @returns A typography part written in place, as CSS: a dimension with its unit, a list of families, a number. */
function writtenPart(part) {
    if (Array.isArray(part)) {
        return part.map((family) => (/\s/u.test(String(family)) ? `"${String(family)}"` : String(family))).join(", ");
    }

    if (typeof part === "object" && part !== null && "value" in part) {
        return `${String(part.value)}${String(part.unit ?? "")}`;
    }

    return String(part);
}

/** @returns A typography token's part for a slot: bound to the token the part refers to, or its value written in place. */
function typographyPart({ slot, token, tokens, values, prefix }) {
    const name = typographyParts.find(([start]) => slot.startsWith(start))?.[1];
    const seen = new Set();
    let source = token;

    while (referenceOf(source?.value) !== undefined && !seen.has(source.path)) {
        seen.add(source.path);
        source = tokens.get(referenceOf(source.value));
    }

    const part = name === undefined ? undefined : source?.value?.[name];

    if (part === undefined) {
        return undefined;
    }

    const refers = referenceOf(part);

    if (refers === undefined) {
        return { property: propertyOf(token.path, prefix), binding: writtenPart(part), value: writtenPart(part) };
    }

    const property = propertyOf(refers, prefix);

    return { property, binding: `var(${property})`, value: values.get(refers)?.values?.default?.resolved ?? null };
}

/** @returns Each slot the project binds: its name, the token's custom property, its value in the default context, or the problems. */
export function boundSlots(system, config) {
    const tokens = system.permutations[0]?.tokens ?? new Map();
    const resolved = JSON.parse(jsonFile(system, config));
    const values = new Map((resolved.tokens ?? []).map((token) => [token.path, token]));
    const slots = [];
    const problems = [];

    for (const [slot, path] of Object.entries(config.designSystem.openDesign.slots)) {
        const kind = openDesignSlots[slot];
        const token = tokens.get(path);

        if (kind === undefined) {
            problems.push(`SYS-13: designSystem.openDesign.slots names ${slot}, which isn't one of OpenDesign's slots`);
            continue;
        }

        if (token === undefined) {
            problems.push(`SYS-13: designSystem.openDesign.slots binds ${slot} to ${path}, which no token is`);
            continue;
        }

        const css = values.get(path)?.values?.default?.resolved ?? null;

        if (css === null) {
            problems.push(`SYS-13: ${slot} is bound to ${path}, which has no value yet`);
            continue;
        }

        const prefix = config.designSystem.tokenPrefix;
        const property = propertyOf(path, prefix);

        if (token.type !== "typography" || kind.type === "typography") {
            slots.push({ slot, path, property, binding: `var(${property})`, value: css, ...kind });
            continue;
        }

        const part = typographyPart({ slot, token, tokens, values, prefix });

        if (part === undefined) {
            problems.push(`SYS-13: ${slot} is bound to ${path}, a typography token with no part for a ${kind.type} slot: bind a ${kind.type} token`);
            continue;
        }

        slots.push({ slot, path, ...part, ...kind });
    }

    for (const [slot, kind] of Object.entries(openDesignSlots)) {
        if (kind.layer === "A1-identity" && !(slot in config.designSystem.openDesign.slots)) {
            problems.push(`SYS-13: OpenDesign needs ${slot}: bind it to a token in designSystem.openDesign.slots`);
        }
    }

    return { slots, problems };
}

/** @returns The project's own font faces, from the stylesheets in app/assets: each with its file. */
function facesOf(root) {
    const folder = join(root, "app/assets");
    const sheets = existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith(".css")).map((name) => `app/assets/${name}`) : [];

    return sheets.flatMap((sheet) => fontFacesIn(readFileSync(join(root, sheet), "utf8")).map((face) => {
        const file = face.sources[0] === undefined ? undefined : fontFileOf(root, sheet, face.sources[0].url);

        return { ...face, file };
    })).filter((face) => face.file !== undefined && existsSync(face.file));
}

/** @returns Every file of OpenDesign's package, by its path in the package, with its text or the file it copies. */
export function packageFiles(root, config, system, now = new Date().toISOString()) {
    const { slots, problems } = boundSlots(system, config);
    const name = config.designSystem.name;
    const id = packageId(name);
    const openDesign = config.designSystem.openDesign;
    const description = openDesign.description === "" ? `${name}, built from its own tokens.` : openDesign.description;
    const faces = facesOf(root);
    const fonts = faces.map((face) => ({
        family: face.family ?? "",
        file: `fonts/${basename(face.file ?? "")}`,
        weight: Number(face.weight ?? 400),
        style: face.style ?? "normal",
    }));
    const fontFaces = faces.map((face, index) => [
        "@font-face {",
        `    font-family: "${face.family ?? ""}";`,
        `    src: url("${fonts[index]?.file ?? ""}");`,
        `    font-weight: ${face.weight ?? "400"};`,
        `    font-style: ${face.style ?? "normal"};`,
        `    font-display: ${face.display ?? "swap"};`,
        "}",
    ].join("\n"));
    const stylesheet = [
        `/* ${name} for OpenDesign: the project's generated tokens, with OpenDesign's slots bound to them. Written by pnpm design:sync; never edit. */`,
        ...fontFaces,
        readFileSync(join(root, config.designSystem.tokens.css), "utf8").trim(),
        `:root {\n${slots.map((slot) => `    ${slot.slot}: ${slot.binding};`).join("\n")}\n}`,
        "",
    ].join("\n\n");
    const designTokens = {
        schemaVersion: 1,
        format: "od-design-tokens/v1",
        contract: "TOKEN_SCHEMA",
        generatedAt: now,
        source: { tokensCss: "tokens.css" },
        summary: { totalTokens: slots.length, declaredTokens: slots.length, sourceBackedTokens: slots.length, fallbackTokens: 0 },
        tokens: slots.map((slot) => ({
            name: slot.slot,
            value: slot.value,
            type: slot.type,
            layer: slot.layer,
            confidence: "high",
            reason: `Bound to ${slot.binding}, from ${slot.path}, in tokens.css.`,
            sources: ["tokens.css"],
            sourceName: slot.property,
        })),
    };
    const manifest = {
        schemaVersion: "od-design-system-project/v1",
        id,
        name,
        category: openDesign.category,
        description,
        source: { type: "local", path: root, importedAt: now },
        files: { design: "DESIGN.md", tokens: "tokens.css", designTokens: "design-tokens.json" },
        importMode: "verbatim",
        craft: { applies: openDesign.craft, suggested: [], exemptions: [] },
        fonts,
    };
    const metadata = { title: name, category: openDesign.category, surface: openDesign.surface, status: "published", createdAt: now, updatedAt: now };
    const skill = [
        "---",
        `name: ${id}`,
        `description: Use this skill when generating OpenDesign artifacts that should follow ${name}.`,
        "user-invocable: true",
        "---",
        "",
        "Read DESIGN.md and tokens.css before drawing anything.",
        "",
        "1. DESIGN.md holds every token and every design choice: the look, the colour roles and their contrast, the type",
        "   scale, the parts and patterns, layout, depth, motion, the voice, and what the system rules out.",
        "2. Load tokens.css and write every value as one of its custom properties, never a typed value.",
        "3. Set a mode by its attribute on the root, as DESIGN.md's Modes table says.",
        "4. Draw with the parts and patterns DESIGN.md lists before anything new.",
        "",
    ].join("\n");
    const readme = [
        `# ${name}`,
        "",
        description,
        "",
        `Synced one way from ${root} by pnpm design:sync. Change the project's token source or its records, run`,
        "pnpm tokens:build and pnpm design:sync again; nothing here is edited.",
        "",
        "- DESIGN.md: the system, generated from the project's tokens and records.",
        "- tokens.css: the project's tokens, with OpenDesign's slots bound to them.",
        "- design-tokens.json: the slots' values.",
        "- fonts/: the faces the project loads.",
        "",
    ].join("\n");
    const files = [
        { path: "DESIGN.md", text: designFile(system, config, root) },
        { path: "tokens.css", text: stylesheet },
        { path: "design-tokens.json", text: `${JSON.stringify(designTokens, null, 2)}\n` },
        { path: "manifest.json", text: `${JSON.stringify(manifest, null, 2)}\n` },
        { path: "metadata.json", text: `${JSON.stringify(metadata, null, 2)}\n` },
        { path: "SKILL.md", text: skill },
        { path: "README.md", text: readme },
        ...faces.map((face, index) => ({ path: fonts[index]?.file ?? "", copy: face.file })),
    ];

    return { id, files, problems };
}

async function main() {
    const args = process.argv.slice(2);
    const root = projectRoot();
    const config = await loadConfig(root);
    const fail = (message) => {
        process.stderr.write(`${message}\n`);
        process.exitCode = 1;
    };

    if (config.designSystem.origin !== "built") {
        fail("SYS-13: pnpm design:sync puts a built system into OpenDesign; this project adopts one (designSystem.origin).");

        return;
    }

    const system = readSystem(root, config);
    const digest = join(root, config.design.digest);

    if (system.plan === undefined || system.problems.length > 0) {
        fail(`SYS-13: the token source has problems; run pnpm tokens:build and fix them first:\n${system.problems.join("\n")}`);

        return;
    }

    if (!existsSync(digest) || readFileSync(digest, "utf8") !== designFile(system, config, root)) {
        fail(`SYS-13: ${config.design.digest} isn't what the source builds: run pnpm tokens:build first.`);

        return;
    }

    const at = args.indexOf("--out");
    const catalogue = catalogueFolder();
    const built = packageFiles(root, config, system);

    if (built.problems.length > 0) {
        fail(built.problems.join("\n"));

        return;
    }

    if (at < 0 && catalogue === undefined) {
        fail("SYS-13: OpenDesign's catalogue isn't known on this system: set OPEN_DESIGN_CATALOG to its design-systems folder, or pass --out <folder>.");

        return;
    }

    const target = at >= 0 ? resolve(root, args[at + 1] ?? "") : join(catalogue ?? "", built.id);
    const metadataFile = join(target, "metadata.json");
    const createdAt = existsSync(metadataFile) ? JSON.parse(readFileSync(metadataFile, "utf8")).createdAt : undefined;

    for (const file of built.files) {
        const path = join(target, file.path);

        mkdirSync(dirname(path), { recursive: true });

        if (file.copy === undefined) {
            const text = file.path === "metadata.json" && createdAt !== undefined ? file.text.replace(/"createdAt": "[^"]*"/u, `"createdAt": "${String(createdAt)}"`) : file.text;

            writeFileSync(path, text);
        } else {
            copyFileSync(file.copy, path);
        }
    }

    process.stdout.write(`${config.designSystem.name} is in OpenDesign as ${built.id}: ${String(built.files.length)} files in ${relative(root, target).startsWith("..") ? target : relative(root, target)}.\n`);
}

if (invokedDirectly(import.meta.url)) {
    await main();
}
