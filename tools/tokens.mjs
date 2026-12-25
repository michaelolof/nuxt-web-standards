// `pnpm tokens:build` (SYS-7): a built design system's tokens, from their one source in the W3C Design Tokens format
// (2025.10) and its resolver module, to every file generated from them: the CSS, the SCSS, the types, Storybook's data
// and DESIGN.md. The `tokens` check of `pnpm standards:check` runs the same reading and lists what it finds.
//
//   node .standards/tools/tokens.mjs            write every generated file
//   node .standards/tools/tokens.mjs --check    write nothing; list every problem and each generated file out of date
//   node .standards/tools/tokens.mjs --unused   list the tokens nothing reads (SYS-17)
//   node .standards/tools/tokens.mjs init       write the system's starting files from the standard's templates (SYS-12)
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { contrastBetween, cssColour, srgbOf } from "./colour.mjs";
import { loadConfig, projectRoot } from "./config.mjs";
import { servedFamilies } from "./fonts.mjs";
import { invokedDirectly } from "./invoked.mjs";

const standardRoot = fileURLToPath(new URL("..", import.meta.url));

/** The base stylesheet: the page's defaults, read from the tokens (FND-31). */
export const baseSheet = "app/assets/base.css";

/** The tiers, each a token's first group (SYS-6). */
export const tiers = ["primitive", "semantic", "component"];

/** The grammar's categories (SYS-8), each with the types its tokens may have. */
export const categoryTypes = {
    color: ["color"],
    font: ["fontFamily", "fontWeight", "dimension", "number"],
    typography: ["typography"],
    space: ["dimension"],
    size: ["dimension"],
    radius: ["dimension"],
    border: ["border", "dimension", "strokeStyle"],
    shadow: ["shadow"],
    z: ["number"],
    duration: ["duration"],
    easing: ["cubicBezier"],
    transition: ["transition"],
    breakpoint: ["dimension"],
    layout: ["dimension", "number"],
    opacity: ["number"],
};

/** The types the format defines. */
export const tokenTypes = ["color", "dimension", "fontFamily", "fontWeight", "duration", "cubicBezier", "number", "strokeStyle", "border", "transition", "shadow", "gradient", "typography"];

/** Each composite type's parts and the type of each. */
const compositeParts = {
    border: { color: "color", width: "dimension", style: "strokeStyle" },
    transition: { duration: "duration", delay: "duration", timingFunction: "cubicBezier" },
    shadow: { color: "color", offsetX: "dimension", offsetY: "dimension", blur: "dimension", spread: "dimension" },
    gradient: { color: "color", position: "number" },
    typography: { fontFamily: "fontFamily", fontSize: "dimension", fontWeight: "fontWeight", letterSpacing: "dimension", lineHeight: "number" },
};

const colourSpaces = ["srgb", "srgb-linear", "hsl", "hwb", "lab", "lch", "oklab", "oklch", "display-p3", "a98-rgb", "prophoto-rgb", "rec2020", "xyz-d65", "xyz-d50"];
const namedWeights = {
    thin: 100, hairline: 100, "extra-light": 200, "ultra-light": 200, light: 300, normal: 400, regular: 400, book: 400,
    medium: 500, "semi-bold": 600, "demi-bold": 600, bold: 700, "extra-bold": 800, "ultra-bold": 800, black: 900,
    heavy: 900, "extra-black": 950, "ultra-black": 950,
};
const strokeStyles = ["solid", "dashed", "dotted", "double", "groove", "ridge", "outset", "inset"];
const genericFamilies = new Set(["serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui", "ui-serif", "ui-sans-serif", "ui-monospace", "ui-rounded", "math", "emoji", "fangsong"]);
const hues = new Set(["red", "orange", "amber", "yellow", "lime", "green", "emerald", "teal", "cyan", "sky", "blue", "indigo", "violet", "purple", "magenta", "pink", "rose", "brown", "grey", "gray", "black", "white"]);

/** The contrast each kind of pair needs (WCAG 2.2 1.4.3, 1.4.11). */
export const contrastNeeds = { text: 4.5, large: 3, ui: 3 };

/** A value still to be decided from the brief (SYS-2). */
const todo = "TODO";

/** @returns Whether a value is a plain object. */
function isObject(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** @returns Whether a node of a token tree is a token. */
function isToken(node) {
    return isObject(node) && "$value" in node;
}

/** @returns A number for CSS, without float noise. */
function short(number) {
    return String(Number(Number(number).toFixed(6)));
}

/** @returns The token path a value refers to as a whole, or undefined. */
export function referenceOf(value) {
    if (typeof value === "string") {
        return /^\{([^{}]+)\}$/u.exec(value)?.[1];
    }

    if (isObject(value) && typeof value.$ref === "string" && Object.keys(value).length === 1) {
        const pointer = value.$ref.replace(/^#\//u, "").split("/").map((part) => part.replaceAll("~1", "/").replaceAll("~0", "~"));
        const parts = pointer.at(-1) === "$value" ? pointer.slice(0, -1) : pointer;

        return parts.some((part) => part.startsWith("$")) ? `$ref:${value.$ref}` : parts.join(".");
    }

    return undefined;
}

/** @returns A token's custom property (SYS-8): the prefix, then the path without the semantic and component tiers. */
export function propertyOf(path, prefix) {
    const segments = path.split(".");
    const named = segments[0] === "primitive" ? segments : segments.slice(1);

    return `--${prefix}${named.join("-")}`;
}

/** @returns A JSON pointer's node in a document. */
function pointed(document, pointer) {
    let node = document;

    for (const part of pointer.replace(/^\//u, "").split("/").filter(Boolean)) {
        node = isObject(node) ? node[part.replaceAll("~1", "/").replaceAll("~0", "~")] : undefined;
    }

    return node;
}

/** @returns A file's JSON, or the problem reading it. */
function jsonAt(file, label) {
    if (!existsSync(file)) {
        return { problem: `SYS-7: ${label} is missing` };
    }

    try {
        return { value: JSON.parse(readFileSync(file, "utf8")) };
    } catch (error) {
        return { problem: `SYS-7: ${label} isn't valid JSON: ${String(error.message)}` };
    }
}

/** @returns One tree merged into another: groups merged, tokens replaced whole. */
function merge(target, source) {
    for (const [key, value] of Object.entries(source)) {
        const before = target[key];

        if (isObject(value) && !isToken(value) && isObject(before) && !isToken(before)) {
            merge(before, value);
        } else {
            target[key] = structuredClone(value);
        }
    }

    return target;
}

/** @returns Every token in a tree, by path, with the type and deprecation its groups give it. */
export function flatten(tree) {
    const tokens = new Map();
    const walk = (node, path, inherited) => {
        const type = typeof node.$type === "string" ? node.$type : inherited.type;
        const deprecated = "$deprecated" in node ? node.$deprecated : inherited.deprecated;

        if (isToken(node)) {
            tokens.set(path.join("."), {
                path: path.join("."),
                segments: path,
                type,
                value: node.$value,
                description: node.$description,
                deprecated: deprecated ?? false,
            });

            return;
        }

        for (const [key, child] of Object.entries(node)) {
            if (key === "$root" && isToken(child)) {
                walk(child, path, { type, deprecated });
            } else if (!key.startsWith("$") && isObject(child)) {
                walk(child, [...path, key], { type, deprecated });
            }
        }
    };

    walk(tree, [], { type: undefined, deprecated: undefined });

    return tokens;
}

/** @returns A tree with each group's `$extends` filled in from the group it names, its own children winning. */
function extended(tree, problems) {
    const groupAt = (path) => path.split(".").reduce((node, key) => (isObject(node) ? node[key] : undefined), tree);
    const visit = (node, path, seen) => {
        if (!isObject(node) || isToken(node)) {
            return;
        }

        const named = referenceOf(node.$extends);

        if (named !== undefined) {
            const base = groupAt(named);

            if (seen.has(named)) {
                problems.push(`SYS-7: ${path.join(".")} extends ${named} in a cycle`);
            } else if (!isObject(base) || isToken(base)) {
                problems.push(`SYS-7: ${path.join(".")} extends ${named}, which isn't a group`);
            } else {
                visit(base, named.split("."), new Set([...seen, named]));

                const own = { ...node };

                delete own.$extends;

                for (const key of Object.keys(node)) {
                    delete node[key];
                }

                merge(node, merge(structuredClone(base), own));
            }
        }

        for (const [key, child] of Object.entries(node)) {
            if (!key.startsWith("$")) {
                visit(child, [...path, key], seen);
            }
        }
    };

    visit(tree, [], new Set());

    return tree;
}

/** @returns The resolver's layers in order (sets and modifiers), its modifiers, and what's wrong with it. */
export function resolverPlan(document, label) {
    const problems = [];
    const layers = [];

    if (document.version !== "2025.10") {
        problems.push(`SYS-7: ${label}'s version is "${String(document.version)}": the build reads the resolver module 2025.10`);
    }

    if (!Array.isArray(document.resolutionOrder) || document.resolutionOrder.length === 0) {
        problems.push(`SYS-7: ${label} has no resolutionOrder: list its sets and modifiers in the order they apply`);

        return { layers, modifiers: [], problems };
    }

    for (const entry of document.resolutionOrder) {
        const reference = typeof entry?.$ref === "string" ? /^#\/(sets|modifiers)\/(.+)$/u.exec(entry.$ref) : undefined;
        const kind = reference ? (reference[1] === "sets" ? "set" : "modifier") : entry?.type;
        const name = reference ? (reference[2] ?? "") : String(entry?.name ?? "");
        const body = reference ? document[reference[1] ?? ""]?.[name] : entry;

        if (!isObject(body) || (kind !== "set" && kind !== "modifier")) {
            problems.push(`SYS-7: ${label}'s resolutionOrder names ${JSON.stringify(entry)}, which isn't a set or a modifier`);
            continue;
        }

        if (kind === "set") {
            layers.push({ kind, name, sources: Array.isArray(body.sources) ? body.sources : [] });
            continue;
        }

        const contexts = isObject(body.contexts) ? body.contexts : {};
        const names = Object.keys(contexts);
        const fallback = typeof body.default === "string" ? body.default : names[0];

        if (names.length === 0) {
            problems.push(`SYS-9: ${label}'s modifier "${name}" has no contexts`);
        } else if (!names.includes(fallback ?? "")) {
            problems.push(`SYS-9: ${label}'s modifier "${name}" defaults to "${String(fallback)}", which isn't one of its contexts`);
        }

        layers.push({ kind, name, contexts, contextNames: names, default: fallback ?? "" });
    }

    return { layers, modifiers: layers.filter((layer) => layer.kind === "modifier"), problems };
}

/** @returns Each permutation's key: "default", or each modifier set away from its default, as name=context. */
export function permutationKey(inputs, modifiers) {
    const changed = modifiers.filter((modifier) => inputs[modifier.name] !== undefined && inputs[modifier.name] !== modifier.default);

    return changed.length === 0 ? "default" : changed.map((modifier) => `${modifier.name}=${String(inputs[modifier.name])}`).join(",");
}

/** @returns Every combination of the named modifiers' contexts, the rest at their defaults. */
function combinations(modifiers) {
    let all = [{}];

    for (const modifier of modifiers) {
        all = all.flatMap((inputs) => modifier.contextNames.map((context) => ({ ...inputs, [modifier.name]: context })));
    }

    return all;
}

/** @returns A reader of the resolver's sources: each file read once, every problem kept. */
function sourceReader(root, folder, problems) {
    const cache = new Map();

    return (source) => {
        if (isObject(source) && typeof source.$ref === "string") {
            const [file = "", pointer = ""] = source.$ref.split("#");
            const label = relative(root, join(folder, file));

            if (!cache.has(source.$ref)) {
                const read = jsonAt(join(folder, file), label);
                const tree = read.problem === undefined ? (pointer === "" ? read.value : pointed(read.value, pointer)) : undefined;

                if (read.problem !== undefined) {
                    problems.push(read.problem);
                } else if (!isObject(tree)) {
                    problems.push(`SYS-7: ${source.$ref} points at no token tree`);
                }

                cache.set(source.$ref, isObject(tree) ? { tree, label } : undefined);
            }

            return cache.get(source.$ref);
        }

        return isObject(source) ? { tree: source, label: "the resolver's inline source" } : undefined;
    };
}

/** @returns The tokens as one permutation of the modifiers resolves them, each with the file that set it. */
function resolved(plan, inputs, read, problems) {
    const tree = {};
    const origin = new Map();

    for (const layer of plan.layers) {
        const sources = layer.kind === "set" ? layer.sources : (layer.contexts[inputs[layer.name] ?? layer.default] ?? []);

        for (const source of sources) {
            const loaded = read(source);

            if (loaded === undefined) {
                continue;
            }

            for (const path of flatten(loaded.tree).keys()) {
                origin.set(path, loaded.label);
            }

            merge(tree, loaded.tree);
        }
    }

    const tokens = flatten(extended(tree, problems));

    for (const token of tokens.values()) {
        token.file = origin.get(token.path) ?? "an extended group";
    }

    return tokens;
}

/** @returns The paths a context's own sources set. */
function contextPaths(modifier, context, read) {
    const paths = new Set();

    for (const source of modifier.contexts[context] ?? []) {
        const loaded = read(source);

        for (const path of loaded === undefined ? [] : flatten(loaded.tree).keys()) {
            paths.add(path);
        }
    }

    return paths;
}

/** @returns Every token path a value refers to, with the type it must have and the part that refers. */
function referencesIn(type, value) {
    const whole = referenceOf(value);

    if (whole !== undefined) {
        return [{ path: whole, type, part: undefined }];
    }

    const parts = compositeParts[type];

    if (parts === undefined) {
        return [];
    }

    const layers = Array.isArray(value) ? value : [value];

    return layers.filter((layer) => isObject(layer)).flatMap((layer) => Object.entries(parts).flatMap(([part, partType]) => {
        const named = referenceOf(layer[part]);

        return named === undefined ? [] : [{ path: named, type: partType, part }];
    }));
}

/** @returns What's wrong with a literal value of a type, or undefined. */
export function valueProblem(type, value) {
    if (referenceOf(value) !== undefined) {
        return undefined;
    }

    const number = (candidate) => typeof candidate === "number" && Number.isFinite(candidate);

    switch (type) {
        case "color": {
            if (!isObject(value) || !colourSpaces.includes(value.colorSpace)) {
                return `a colour is { colorSpace, components } in one of ${colourSpaces.join(", ")}`;
            }

            if (!Array.isArray(value.components) || value.components.length !== 3 || !value.components.every((component) => component === "none" || number(component))) {
                return "a colour has three components, each a number or \"none\"";
            }

            if (value.alpha !== undefined && (!number(value.alpha) || value.alpha < 0 || value.alpha > 1)) {
                return "a colour's alpha is a number from 0 to 1";
            }

            return value.hex === undefined || /^#[0-9a-f]{6}$/iu.test(value.hex) ? undefined : "a colour's hex is #rrggbb";
        }

        case "dimension": {
            return isObject(value) && number(value.value) && ["px", "rem"].includes(value.unit) ? undefined : "a dimension is { value, unit: \"px\" or \"rem\" }";
        }

        case "duration": {
            return isObject(value) && number(value.value) && ["ms", "s"].includes(value.unit) ? undefined : "a duration is { value, unit: \"ms\" or \"s\" }";
        }

        case "cubicBezier": {
            const valid = Array.isArray(value) && value.length === 4 && value.every((point) => number(point)) && value[0] >= 0 && value[0] <= 1 && value[2] >= 0 && value[2] <= 1;

            return valid ? undefined : "a cubic Bézier is [x1, y1, x2, y2], each x from 0 to 1";
        }

        case "fontFamily": {
            const names = Array.isArray(value) ? value : [value];

            return names.length > 0 && names.every((name) => typeof name === "string" && name !== "") ? undefined : "a font family is a name or a list of names";
        }

        case "fontWeight": {
            return (number(value) && value >= 1 && value <= 1000) || value in namedWeights ? undefined : "a font weight is from 1 to 1000, or one of the format's names";
        }

        case "number": {
            return number(value) ? undefined : "a number is a number";
        }

        case "strokeStyle": {
            return strokeStyles.includes(value) || (isObject(value) && Array.isArray(value.dashArray) && ["round", "butt", "square"].includes(value.lineCap)) ? undefined : `a stroke style is one of ${strokeStyles.join(", ")}, or { dashArray, lineCap }`;
        }

        case "border":
        case "transition":
        case "shadow":
        case "gradient":
        case "typography": {
            return compositeProblem(type, value);
        }

        default: {
            return `"${String(type)}" isn't one of the format's types`;
        }
    }
}

/** @returns What's wrong with a composite value, part by part, or undefined. */
function compositeProblem(type, value) {
    const parts = compositeParts[type] ?? {};
    const layers = type === "gradient" || (type === "shadow" && Array.isArray(value)) ? value : [value];

    if (!Array.isArray(layers) || layers.length === 0) {
        return type === "gradient" ? "a gradient is a list of { color, position }" : `a ${type} is a list of its layers`;
    }

    for (const layer of layers) {
        if (!isObject(layer)) {
            return `a ${type} is { ${Object.keys(parts).join(", ")} }`;
        }

        for (const [part, partType] of Object.entries(parts)) {
            if (!(part in layer)) {
                return `a ${type} has its ${part}`;
            }

            const problem = valueProblem(partType, layer[part]);

            if (problem !== undefined) {
                return `its ${part}: ${problem}`;
            }
        }
    }

    return undefined;
}

/** @returns The literal a token comes to, its references followed; undefined where one is missing, cyclic or to do. */
export function literalOf(path, tokens, seen = new Set()) {
    const token = tokens.get(path);

    if (token === undefined || seen.has(path) || token.value === todo) {
        return undefined;
    }

    const next = new Set([...seen, path]);
    const whole = referenceOf(token.value);

    if (whole !== undefined) {
        return literalOf(whole, tokens, next);
    }

    const parts = compositeParts[token.type];

    if (parts === undefined) {
        return token.value;
    }

    const layerOf = (layer) => {
        const filled = { ...layer };

        for (const part of Object.keys(parts)) {
            const named = referenceOf(layer[part]);

            if (named !== undefined) {
                filled[part] = literalOf(named, tokens, next);
            }
        }

        return filled;
    };

    return Array.isArray(token.value) ? token.value.map((layer) => layerOf(layer)) : layerOf(token.value);
}

/** @returns A font family list for CSS. */
function familiesOf(value) {
    const names = Array.isArray(value) ? value : [value];

    return names.map((name) => (genericFamilies.has(name) ? name : `"${String(name).replaceAll("\"", "")}"`)).join(", ");
}

/** @returns A value as CSS, each reference written by `refer`, and the extra properties a typography token adds. */
function cssOf(type, value, refer) {
    const whole = referenceOf(value);

    if (whole !== undefined) {
        return type === "typography" ? { css: refer(whole), letterSpacing: refer(whole, "-letter-spacing") } : { css: refer(whole) };
    }

    const part = (layer, name, partType) => {
        const named = referenceOf(layer[name]);

        return named === undefined ? cssOf(partType, layer[name], refer).css : refer(named);
    };

    switch (type) {
        case "color": {
            return { css: cssColour(value) };
        }

        case "dimension":
        case "duration": {
            return { css: `${short(value.value)}${String(value.unit)}` };
        }

        case "cubicBezier": {
            return { css: `cubic-bezier(${value.map((point) => short(point)).join(", ")})` };
        }

        case "fontFamily": {
            return { css: familiesOf(value) };
        }

        case "fontWeight": {
            return { css: String(typeof value === "number" ? value : namedWeights[value]) };
        }

        case "number": {
            return { css: short(value) };
        }

        case "strokeStyle": {
            return { css: typeof value === "string" ? value : "dashed" };
        }

        case "border": {
            return { css: `${part(value, "width", "dimension")} ${part(value, "style", "strokeStyle")} ${part(value, "color", "color")}` };
        }

        case "transition": {
            return { css: `${part(value, "duration", "duration")} ${part(value, "timingFunction", "cubicBezier")} ${part(value, "delay", "duration")}` };
        }

        case "shadow": {
            const layers = Array.isArray(value) ? value : [value];
            const written = layers.map((layer) => `${layer.inset === true ? "inset " : ""}${part(layer, "offsetX", "dimension")} ${part(layer, "offsetY", "dimension")} ${part(layer, "blur", "dimension")} ${part(layer, "spread", "dimension")} ${part(layer, "color", "color")}`);

            return { css: written.join(", ") };
        }

        case "gradient": {
            const stops = value.map((stop) => {
                const named = referenceOf(stop.position);
                const position = named === undefined ? `${short(Number(stop.position) * 100)}%` : `calc(${refer(named)} * 100%)`;

                return `${part(stop, "color", "color")} ${position}`;
            });

            return { css: stops.join(", ") };
        }

        case "typography": {
            return {
                css: `${part(value, "fontWeight", "fontWeight")} ${part(value, "fontSize", "dimension")}/${part(value, "lineHeight", "number")} ${part(value, "fontFamily", "fontFamily")}`,
                letterSpacing: part(value, "letterSpacing", "dimension"),
            };
        }

        default: {
            return { css: "" };
        }
    }
}

/** @returns A token's value written in full: every reference replaced by what it comes to. */
function resolvedCss(path, tokens, seen = new Set()) {
    const token = tokens.get(path);

    if (token === undefined || token.value === todo || seen.has(path)) {
        return undefined;
    }

    const next = new Set([...seen, path]);
    let missing = false;
    const refer = (target, suffix = "") => {
        const written = resolvedCss(target, tokens, next);

        if (written === undefined) {
            missing = true;

            return "";
        }

        return suffix === "" ? written.css : (written.letterSpacing ?? "");
    };
    const written = cssOf(token.type, token.value, refer);

    return missing ? undefined : written;
}

/** @returns The project's text of every style and script, by path, to look for a token's property in. */
function readersOf(root, config) {
    const outputs = Object.values(config.designSystem.tokens).map((path) => String(path));
    const found = new Map();
    const stack = ["app", "design", "shared", "layouts"].map((folder) => join(root, folder)).filter((folder) => existsSync(folder));

    while (stack.length > 0) {
        const current = stack.pop() ?? "";

        for (const name of readdirSync(current)) {
            const path = join(current, name);
            const from = relative(root, path);

            if (["node_modules", ".nuxt", ".output", "generated"].includes(name) || outputs.includes(from)) {
                continue;
            }

            if (statSync(path).isDirectory()) {
                stack.push(path);
            } else if (/\.(css|scss|vue|ts)$/u.test(name)) {
                found.set(from, readFileSync(path, "utf8"));
            }
        }
    }

    return found;
}

/** @returns The tokens that refer to each token, directly. */
function dependentsOf(tokens) {
    const dependents = new Map();

    for (const token of tokens.values()) {
        for (const reference of referencesIn(token.type, token.value)) {
            dependents.set(reference.path, [...(dependents.get(reference.path) ?? []), token.path]);
        }
    }

    return dependents;
}

/** @returns The paths given and every token that refers to them, however indirectly, in the tokens' own order. */
function withDependents(paths, tokens) {
    const dependents = dependentsOf(tokens);
    const reached = new Set();
    const stack = [...paths];

    while (stack.length > 0) {
        const path = stack.pop() ?? "";

        if (!reached.has(path)) {
            reached.add(path);
            stack.push(...(dependents.get(path) ?? []));
        }
    }

    return [...tokens.keys()].filter((path) => reached.has(path));
}

/** @returns Every problem with one token as a permutation resolves it. */
function tokenProblems(token, tokens, config) {
    const problems = [];
    const { path, segments, type, value, file } = token;
    const tier = segments[0] ?? "";
    const where = `${path} (${file})`;
    const categories = { ...categoryTypes, ...Object.fromEntries(config.designSystem.categories.map((name) => [name, tokenTypes])) };

    for (const segment of segments) {
        if (!/^[a-z0-9]+$/u.test(segment)) {
            problems.push(`SYS-8: ${where}: "${segment}" isn't a word of lowercase letters and digits`);
        }
    }

    if (!tiers.includes(tier)) {
        problems.push(`SYS-6: ${where} isn't in a tier: a token's first group is primitive, semantic or component`);

        return problems;
    }

    if (tier !== "component") {
        const category = segments[1] ?? "";

        if (!(category in categories)) {
            problems.push(`SYS-8: ${where}: "${category}" isn't one of the categories (${Object.keys(categories).join(", ")}): add one to designSystem.categories when a foundation needs it`);
        } else if (type !== undefined && !(categories[category] ?? []).includes(type)) {
            problems.push(`SYS-8: ${where} is a ${type}; a ${category} token is a ${(categories[category] ?? []).join(" or ")}`);
        }
    }

    if (tier !== "primitive") {
        for (const segment of segments.slice(1)) {
            if (hues.has(segment)) {
                problems.push(`SYS-8: ${where} names a hue ("${segment}"): name the job it does (danger, not red)`);
            }

            if (/\d/u.test(segment)) {
                problems.push(`SYS-8: ${where} names a number ("${segment}"): name the job; numbers are a primitive's steps`);
            }
        }

        if (typeof token.description !== "string" || token.description.trim() === "") {
            problems.push(`SYS-8: ${where} has no $description: say the job it does`);
        }
    }

    if (value === todo) {
        problems.push(`SYS-2: ${where} is still "${todo}": decide it from the brief`);

        return problems;
    }

    if (!tokenTypes.includes(type)) {
        problems.push(`SYS-7: ${where} has ${type === undefined ? "no $type, on it or a group above it" : `the $type "${String(type)}", which the format doesn't have`}`);

        return problems;
    }

    const problem = valueProblem(type, value);

    if (problem !== undefined) {
        problems.push(`SYS-7: ${where}: ${problem}`);

        return problems;
    }

    const references = referencesIn(type, value);
    const whole = referenceOf(value) !== undefined;

    for (const reference of references) {
        if (reference.path.startsWith("$ref:")) {
            problems.push(`SYS-7: ${where} points into a token's parts (${reference.path.slice(5)}): refer to a whole token`);
            continue;
        }

        const target = tokens.get(reference.path);

        if (target === undefined) {
            problems.push(`SYS-7: ${where} refers to ${reference.path}, which no token is`);
            continue;
        }

        if (target.type !== reference.type) {
            problems.push(`SYS-7: ${where}${reference.part === undefined ? "" : `'s ${reference.part}`} refers to ${reference.path}, a ${String(target.type)}; it needs a ${reference.type}`);
        }

        const targetTier = reference.path.split(".")[0];

        if (tier === "primitive") {
            problems.push(`SYS-6: ${where} refers to ${reference.path}: a primitive holds a value`);
        } else if (tier === "semantic" && targetTier === "component") {
            problems.push(`SYS-6: ${where} refers to ${reference.path}: a semantic token points at a primitive or a semantic token`);
        } else if (tier === "component" && targetTier === "primitive") {
            problems.push(`SYS-6: ${where} refers to ${reference.path}: a component token points at a semantic or component token, never a primitive`);
        }

        if (target.deprecated !== false && target.deprecated !== undefined) {
            problems.push(`SYS-16: ${where} refers to ${reference.path}, which is deprecated${typeof target.deprecated === "string" ? `: ${target.deprecated}` : ""}`);
        }
    }

    if (whole && literalOf(path, tokens) === undefined && references.every((reference) => tokens.has(reference.path))) {
        const chain = [];
        let current = path;

        while (current !== undefined && !chain.includes(current)) {
            chain.push(current);
            current = referenceOf(tokens.get(current)?.value);
        }

        if (current !== undefined && tokens.get(current)?.value !== todo) {
            problems.push(`SYS-7: ${where} is in a cycle of references: ${[...chain, current].join(" → ")}`);
        }
    }

    if (tier !== "primitive" && !whole) {
        const colourParts = Object.entries(compositeParts[type] ?? {}).filter(([, partType]) => partType === "color").map(([part]) => part);
        const layers = Array.isArray(value) ? value : [value];
        const literalColour = layers.some((layer) => isObject(layer) && colourParts.some((part) => referenceOf(layer[part]) === undefined));

        if (compositeParts[type] === undefined) {
            problems.push(`SYS-6: ${where} holds a value: a ${tier} token points at ${tier === "semantic" ? "a primitive" : "a semantic token"}`);
        } else if (literalColour) {
            problems.push(`SYS-6: ${where} holds a colour: its colours point at ${tier === "semantic" ? "primitives" : "semantic tokens"}`);
        }
    }

    for (const colour of literalColours(type, value)) {
        const measured = srgbOf(colour);

        if (measured === undefined) {
            problems.push(`FND-2: ${where} is in ${String(colour.colorSpace)}, which the build can't measure: give its sRGB hex`);
        } else if (!measured.inGamut && colour.hex === undefined) {
            problems.push(`FND-2: ${where} is outside sRGB: ease its chroma, or give its sRGB hex for screens that can't show it`);
        }
    }

    return problems;
}

/** @returns The colours a value holds itself, not by reference. */
function literalColours(type, value) {
    if (referenceOf(value) !== undefined) {
        return [];
    }

    if (type === "color") {
        return [value];
    }

    const colourParts = Object.entries(compositeParts[type] ?? {}).filter(([, partType]) => partType === "color").map(([part]) => part);
    const layers = Array.isArray(value) ? value : [value];

    return layers.filter((layer) => isObject(layer)).flatMap((layer) => colourParts.map((part) => layer[part]).filter((part) => isObject(part)));
}

/** @returns The modifiers' contexts each one sets itself, and what's wrong with the modes (SYS-9). */
function modeProblems(plan, read, config, base) {
    const problems = [];
    const owned = new Map();
    const modes = config.designSystem.modes;

    for (const modifier of plan.modifiers) {
        const mode = modes[modifier.name];

        if (!isObject(mode) || typeof mode.attribute !== "string" || !/^data-[a-z]+(-[a-z]+)*$/u.test(mode.attribute)) {
            problems.push(`SYS-9: the modifier "${modifier.name}" has no CSS choice: designSystem.modes.${modifier.name} = { attribute: "data-${modifier.name}" }`);
        }

        for (const context of Object.keys(isObject(mode?.media) ? mode.media : {})) {
            if (!modifier.contextNames.includes(context)) {
                problems.push(`SYS-9: designSystem.modes.${modifier.name}.media names "${context}", which isn't one of its contexts`);
            }
        }

        const paths = new Set();
        const byContext = {};

        for (const context of modifier.contextNames) {
            byContext[context] = contextPaths(modifier, context, read);

            for (const path of byContext[context]) {
                paths.add(path);

                if (path.startsWith("primitive.") && modifier.name !== "brand") {
                    problems.push(`SYS-9: ${modifier.name} "${context}" sets ${path}: a mode changes semantic and component tokens; only a brand changes primitives`);
                }

                if (base.get(path)?.segments[1] === "breakpoint") {
                    problems.push(`FND-13: ${modifier.name} "${context}" sets ${path}: a breakpoint can't change by mode, as media queries read it from the SCSS`);
                }
            }
        }

        owned.set(modifier.name, { paths, byContext });
    }

    for (const name of Object.keys(modes)) {
        if (!plan.modifiers.some((modifier) => modifier.name === name)) {
            problems.push(`SYS-9: designSystem.modes.${name} names no modifier of the resolver`);
        }
    }

    for (const [name, prefixes] of Object.entries(config.designSystem.complete)) {
        const modifier = plan.modifiers.find((candidate) => candidate.name === name);

        if (modifier === undefined) {
            problems.push(`SYS-9: designSystem.complete.${name} names no modifier of the resolver`);
            continue;
        }

        const own = owned.get(name);
        const wanted = [...base.keys()].filter((path) => prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}.`)));

        for (const prefix of prefixes) {
            if (!wanted.some((path) => path === prefix || path.startsWith(`${prefix}.`)) && ![...(own?.paths ?? [])].some((path) => path.startsWith(`${prefix}.`))) {
                problems.push(`SYS-9: designSystem.complete.${name} names ${prefix}, which holds no token`);
            }
        }

        for (const context of modifier.contextNames) {
            const set = own?.byContext[context] ?? new Set();

            for (const path of new Set([...wanted, ...(own?.paths ?? [])].values())) {
                const inScope = prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}.`));

                if (inScope && !set.has(path)) {
                    problems.push(`SYS-9: ${name} "${context}" doesn't set ${path} itself (designSystem.complete.${name}): every context is whole`);
                }
            }
        }
    }

    const names = [...owned.keys()];

    for (const [index, first] of names.entries()) {
        for (const second of names.slice(index + 1)) {
            for (const path of owned.get(first)?.paths ?? []) {
                if (owned.get(second)?.paths.has(path)) {
                    problems.push(`SYS-9: ${path} is set by both ${first} and ${second}: split it into one token for each`);
                }
            }
        }
    }

    return { problems, owned };
}

/** @returns Each contrast pair's ratio in every permutation of the modes that change colour, and what's wrong (FND-4). */
function contrastResults(plan, read, config, context) {
    const { owned, base, sink } = context;
    const colourModifiers = plan.modifiers.filter((modifier) => [...(owned.get(modifier.name)?.paths ?? [])].some((path) => base.get(path)?.type === "color"));
    const permutations = combinations(colourModifiers);
    const results = [];
    const problems = [];
    const pairs = config.designSystem.contrast;

    if (!Array.isArray(pairs)) {
        return { results, problems: ["FND-4: designSystem.contrast is a list of { fore, back, kind } pairs"] };
    }

    const resolutions = permutations.map((inputs) => ({ key: permutationKey(inputs, plan.modifiers), tokens: resolved(plan, inputs, read, sink) }));

    for (const pair of pairs) {
        const grounds = Array.isArray(pair.back) ? pair.back : [pair.back];
        const minimum = typeof pair.minimum === "number" ? pair.minimum : contrastNeeds[pair.kind];

        if (typeof pair.fore !== "string" || grounds.some((ground) => typeof ground !== "string") || minimum === undefined) {
            problems.push(`FND-4: designSystem.contrast has ${JSON.stringify(pair)}: a pair is { fore, back, kind: "text", "large" or "ui" }`);
            continue;
        }

        for (const ground of grounds) {
            const result = { fore: pair.fore, back: ground, kind: pair.kind ?? "custom", minimum, ratios: {} };

            for (const { key, tokens } of resolutions) {
                const fore = literalOf(pair.fore, tokens);
                const back = literalOf(ground, tokens);
                const under = typeof pair.under === "string" ? literalOf(pair.under, tokens) : undefined;
                const label = key === "default" ? "the default modes" : key;

                if (tokens.get(pair.fore)?.value === todo || tokens.get(ground)?.value === todo) {
                    continue;
                }

                if (tokens.get(pair.fore)?.type !== "color" || tokens.get(ground)?.type !== "color" || fore === undefined || back === undefined) {
                    problems.push(`FND-4: ${pair.fore} on ${ground} doesn't resolve to two colours in ${label}`);
                    continue;
                }

                const foreColour = srgbOf(fore);
                let backColour = srgbOf(back);

                if (foreColour === undefined || backColour === undefined) {
                    continue;
                }

                if (backColour.alpha < 1) {
                    const underColour = under === undefined ? undefined : srgbOf(under);

                    if (underColour === undefined) {
                        problems.push(`FND-4: ${ground} is translucent: name the surface under it in the pair's "under"`);
                        continue;
                    }

                    const shown = backColour.rgb.map((channel, at) => (channel * backColour.alpha) + ((underColour.rgb[at] ?? 0) * (1 - backColour.alpha)));

                    backColour = { ...backColour, rgb: shown, alpha: 1 };
                }

                const ratio = contrastBetween(foreColour, backColour);

                result.ratios[key] = Number(ratio.toFixed(2));

                if (ratio < minimum) {
                    problems.push(`FND-4: ${pair.fore} on ${ground} is ${ratio.toFixed(2)}:1 in ${label}; ${String(pair.kind ?? "the pair")} needs ${String(minimum)}:1: map the role to another step`);
                }
            }

            results.push(result);
        }
    }

    return { results, problems };
}

/** @returns The system read whole: every permutation's tokens, the modes, the contrast, and every problem. */
export function readSystem(root, config) {
    const resolverFile = config.designSystem.tokens.resolver;
    const read = jsonAt(join(root, resolverFile), resolverFile);

    if (read.problem !== undefined) {
        return { problems: [`${read.problem}: run pnpm tokens:init, or set designSystem.origin to "adopted"`] };
    }

    const plan = resolverPlan(read.value, resolverFile);
    const problems = [...plan.problems];
    const reader = sourceReader(root, dirname(join(root, resolverFile)), problems);
    const defaults = Object.fromEntries(plan.modifiers.map((modifier) => [modifier.name, modifier.default]));
    const base = resolved(plan, defaults, reader, problems);
    const permutations = [{ key: "default", inputs: defaults, tokens: base }];

    for (const modifier of plan.modifiers) {
        for (const context of modifier.contextNames.filter((name) => name !== modifier.default)) {
            const inputs = { ...defaults, [modifier.name]: context };

            permutations.push({ key: permutationKey(inputs, plan.modifiers), inputs, tokens: resolved(plan, inputs, reader, problems) });
        }
    }

    const modes = modeProblems(plan, reader, config, base);

    problems.push(...modes.problems);

    for (const permutation of permutations) {
        for (const token of permutation.tokens.values()) {
            problems.push(...tokenProblems(token, permutation.tokens, config));
        }
    }

    const properties = new Map();

    for (const permutation of permutations) {
        for (const path of permutation.tokens.keys()) {
            const property = propertyOf(path, config.designSystem.tokenPrefix);
            const before = properties.get(property);

            if (before !== undefined && before !== path) {
                problems.push(`SYS-8: ${before} and ${path} both make ${property}: rename one`);
            }

            properties.set(property, path);
        }
    }

    const contrast = contrastResults(plan, reader, config, { owned: modes.owned, base, sink: problems });

    problems.push(...contrast.problems);

    return {
        plan,
        permutations,
        owned: modes.owned,
        contrast: contrast.results,
        problems: [...new Set(problems)],
    };
}

/** @returns The header every generated file carries. */
function headerOf(config) {
    return `Generated by pnpm tokens:build from ${config.designSystem.tokens.resolver} (SYS-7). Never edit: change the source and rebuild.`;
}

/** @returns The declarations of a set of tokens in one permutation, as CSS lines. */
function declarations(paths, tokens, prefix) {
    const lines = [];
    const refer = (target, suffix = "") => `var(${propertyOf(target, prefix)}${suffix})`;

    for (const path of paths) {
        const token = tokens.get(path);

        if (token === undefined || token.value === todo || valueProblem(token.type, token.value) !== undefined) {
            continue;
        }

        const written = cssOf(token.type, token.value, refer);
        const property = propertyOf(path, prefix);

        lines.push(`    ${property}: ${written.css};`);

        if (written.letterSpacing !== undefined) {
            lines.push(`    ${property}-letter-spacing: ${written.letterSpacing};`);
        }
    }

    return lines;
}

/** @returns The CSS custom properties: every token on :root, and each mode's contexts in their own blocks. */
export function cssFile(system, config) {
    const prefix = config.designSystem.tokenPrefix;
    const [base] = system.permutations;
    const blocks = [`/* ${headerOf(config)} */`];
    const schemeOf = (modifier, context) => config.designSystem.modes[modifier.name]?.colorScheme?.[context];
    const rootScheme = system.plan.modifiers.map((modifier) => schemeOf(modifier, modifier.default)).find(Boolean);
    const rootLines = declarations([...(base?.tokens.keys() ?? [])], base?.tokens ?? new Map(), prefix);

    if (rootScheme !== undefined) {
        rootLines.unshift(`    color-scheme: ${String(rootScheme)};`);
    }

    blocks.push(`:root {\n${rootLines.join("\n")}\n}`);

    for (const modifier of system.plan.modifiers) {
        const mode = config.designSystem.modes[modifier.name] ?? {};
        const attribute = String(mode.attribute ?? `data-${modifier.name}`);
        const owned = [...(system.owned.get(modifier.name)?.paths ?? [])];

        for (const context of modifier.contextNames) {
            const key = context === modifier.default ? "default" : `${modifier.name}=${context}`;
            const tokens = system.permutations.find((permutation) => permutation.key === key)?.tokens ?? new Map();
            const lines = declarations(withDependents(owned, tokens), tokens, prefix);
            const scheme = schemeOf(modifier, context);

            if (scheme !== undefined) {
                lines.unshift(`    color-scheme: ${String(scheme)};`);
            }

            if (lines.length === 0) {
                continue;
            }

            blocks.push(`[${attribute}="${context}"] {\n${lines.join("\n")}\n}`);

            const query = mode.media?.[context];

            if (typeof query === "string") {
                blocks.push(`@media ${query} {\n    :root:not([${attribute}]) {\n${lines.map((line) => `    ${line}`).join("\n")}\n    }\n}`);
            }
        }
    }

    return `${blocks.join("\n\n")}\n`;
}

/** @returns The SCSS partial: the breakpoints, which media queries can't read from custom properties (FND-13). */
export function scssFile(system, config) {
    const prefix = config.designSystem.tokenPrefix;
    const tokens = system.permutations[0]?.tokens ?? new Map();
    const breakpoints = [...tokens.values()].filter((token) => token.segments[0] === "semantic" && token.segments[1] === "breakpoint");
    const lines = [`// ${headerOf(config)}`];
    const entries = [];

    for (const token of breakpoints) {
        const written = resolvedCss(token.path, tokens);

        if (written !== undefined) {
            const name = propertyOf(token.path, prefix).slice(2);

            lines.push(`$${name}: ${written.css};`);
            entries.push(`    ${token.segments.slice(2).join("-")}: $${name},`);
        }
    }

    lines.push(entries.length === 0 ? `$${prefix}breakpoints: ();` : `$${prefix}breakpoints: (\n${entries.join("\n")}\n);`);

    return `${lines.join("\n")}\n`;
}

/** @returns The types: every custom property a style may read, for TypeScript. */
export function typesFile(system, config) {
    const tokens = system.permutations[0]?.tokens ?? new Map();
    const properties = [...tokens.values()].filter((token) => token.segments[0] !== "primitive").map((token) => `    "${propertyOf(token.path, config.designSystem.tokenPrefix)}",`);

    return `// ${headerOf(config)}\nexport const tokenProperties = [\n${properties.join("\n")}\n] as const;\n\nexport type TokenProperty = (typeof tokenProperties)[number];\n`;
}

/** @returns Storybook's data: every token with its tier, type, job and value in every context, the modes and the contrast. */
export function jsonFile(system, config) {
    const prefix = config.designSystem.tokenPrefix;
    const [base] = system.permutations;
    const refer = (target, suffix = "") => `var(${propertyOf(target, prefix)}${suffix})`;
    const tokens = [...(base?.tokens.values() ?? [])].map((token) => {
        const values = {};

        for (const permutation of system.permutations) {
            const own = permutation.tokens.get(token.path);

            if (own === undefined) {
                continue;
            }

            const valid = own.value !== todo && valueProblem(own.type, own.value) === undefined;

            values[permutation.key] = {
                refers: referenceOf(own.value),
                css: valid ? cssOf(own.type, own.value, refer).css : todo,
                resolved: valid ? (resolvedCss(token.path, permutation.tokens)?.css ?? null) : null,
            };
        }

        return {
            path: token.path,
            property: propertyOf(token.path, prefix),
            tier: token.segments[0],
            category: token.segments[1],
            type: token.type ?? null,
            description: token.description ?? null,
            deprecated: token.deprecated,
            values,
        };
    });
    const modes = system.plan.modifiers.map((modifier) => ({
        name: modifier.name,
        attribute: config.designSystem.modes[modifier.name]?.attribute ?? `data-${modifier.name}`,
        contexts: modifier.contextNames,
        default: modifier.default,
        media: config.designSystem.modes[modifier.name]?.media ?? {},
    }));
    const document = {
        note: headerOf(config),
        name: config.designSystem.name,
        prefix,
        modes,
        permutations: system.permutations.map((permutation) => permutation.key),
        tokens,
        contrast: system.contrast,
    };

    return `${JSON.stringify(document, null, 4)}\n`;
}

/** @returns The names of the .vue files directly in a folder. */
function partsIn(root, folder) {
    const start = join(root, folder);

    return existsSync(start) ? readdirSync(start).filter((name) => name.endsWith(".vue")).map((name) => name.replace(/\.vue$/u, "")).sort() : [];
}

/** @returns A cell's text for a Markdown table. */
function cell(text) {
    return String(text).replaceAll("|", "\\|").replaceAll("\n", " ");
}

/** @returns A record's text under its `## ` heading, or undefined when the record or the heading isn't there. */
function recordSection(root, config, name, heading) {
    const file = join(root, config.design.system, name);

    if (!existsSync(file)) {
        return undefined;
    }

    const lines = readFileSync(file, "utf8").split("\n");
    const start = lines.findIndex((line) => line.trim() === `## ${heading}`);

    if (start < 0) {
        return undefined;
    }

    const after = lines.slice(start + 1);
    const end = after.findIndex((line) => /^## /u.test(line));
    const body = (end < 0 ? after : after.slice(0, end)).join("\n").trim();

    return body === "" ? undefined : body;
}

/** @returns A token's value in one permutation, as DESIGN.md shows it: what it refers to, and what it comes to. */
function shownValue(system, token, key) {
    const tokensIn = system.permutations.find((permutation) => permutation.key === key)?.tokens ?? new Map();
    const own = tokensIn.get(token.path);

    if (own === undefined) {
        return "";
    }

    if (own.value === todo) {
        return todo;
    }

    const refers = referenceOf(own.value);
    const written = resolvedCss(token.path, tokensIn)?.css ?? "?";

    return refers === undefined ? `\`${written}\`` : `\`{${refers}}\` → \`${written}\``;
}

/** @returns A table of tokens: name, property, job (but for primitives), and the value in each context that changes one. */
function tokenTable(system, members, prefix) {
    const primitive = members.every((token) => token.segments[0] === "primitive");
    const changing = system.permutations.filter((permutation) => permutation.key !== "default" && members.some((token) => {
        const own = permutation.tokens.get(token.path);

        return JSON.stringify(own?.value) !== JSON.stringify(token.value);
    }));
    const columns = ["default", ...changing.map((permutation) => permutation.key)];
    const lines = [
        `| Token | Property | ${primitive ? "" : "Job | "}${columns.join(" | ")} |`,
        `| --- | --- | ${primitive ? "" : "--- | "}${columns.map(() => "---").join(" | ")} |`,
    ];

    for (const token of members) {
        const deprecated = token.deprecated === false ? "" : ` (deprecated${typeof token.deprecated === "string" ? `: ${token.deprecated}` : ""})`;
        const job = primitive ? "" : `${cell(token.description ?? "")}${deprecated} | `;

        lines.push(`| ${token.path} | \`${propertyOf(token.path, prefix)}\` | ${job}${columns.map((key) => cell(shownValue(system, token, key))).join(" | ")} |`);
    }

    return lines;
}

/** DESIGN.md's sections that hold a foundation's semantic tokens, in OpenDesign's order, with the foundations each holds. */
const designSections = [
    { title: "2. Color Palette & Roles", foundations: ["Colour"] },
    { title: "3. Typography Rules", foundations: ["Type"] },
    { title: "5. Layout Principles", foundations: ["Space", "Size", "Layout"] },
    { title: "6. Depth & Elevation", foundations: ["Shape", "Depth"] },
    { title: "7. Motion", foundations: ["Motion"] },
];

/** @returns The semantic tokens of some foundations, as tables by category, or a line saying there are none yet. */
function foundationTables(system, tokens, foundations, prefix) {
    const categories = foundations.flatMap((name) => foundationCategories[name] ?? [name.toLowerCase()]);
    const lines = [];

    for (const category of categories) {
        const members = tokens.filter((token) => token.segments[0] === "semantic" && token.segments[1] === category);

        if (members.length > 0) {
            lines.push("", `### ${category}`, "", ...tokenTable(system, members, prefix));
        }
    }

    return lines.length > 0 ? lines : ["", "No semantic tokens yet."];
}

/** OpenDesign's identity colour slots, each by the name its swatches and previews pick it by. */
const identityColours = { "--bg": "Background", "--surface": "Surface", "--fg": "Foreground", "--muted": "Muted", "--border": "Border", "--accent": "Accent" };

/** @returns A colour token's sRGB hex in one set of modes, or undefined where it can't be measured. */
function hexIn(path, tokens) {
    const literal = tokens.get(path)?.type === "color" ? literalOf(path, tokens) : undefined;
    const measured = literal === undefined ? undefined : srgbOf(literal);

    if (measured === undefined) {
        return undefined;
    }

    const channels = measured.alpha < 1 ? [...measured.rgb, measured.alpha] : measured.rgb;

    return `#${channels.map((channel) => Math.round(channel * 255).toString(16).padStart(2, "0")).join("")}`;
}

/** @returns Section 2's opening: the colours OpenDesign's identity slots are bound to, in hex in each mode, as OpenDesign reads a swatch. */
function identityLines(system, config, prefix) {
    const slots = config.designSystem.openDesign.slots;
    const bound = Object.entries(identityColours).filter(([slot]) => typeof slots[slot] === "string");
    const [base] = system.permutations;

    if (bound.length === 0) {
        return ["", "_No identity colours yet: OpenDesign's swatches and previews take them from designSystem.openDesign.slots (SYS-13)._"];
    }

    const lines = ["", "### Identity", "", "The colours OpenDesign's slots are bound to, in sRGB hex for its swatches and previews; the tokens below are the source.", ""];

    for (const [slot, label] of bound) {
        const path = String(slots[slot]);
        const shown = [];

        for (const permutation of system.permutations) {
            const hex = hexIn(path, permutation.tokens);

            if (hex !== undefined && !shown.some((entry) => entry.hex === hex)) {
                shown.push({ key: permutation.key, hex });
            }
        }

        const values = shown.map((entry) => (entry.key === "default" ? `\`${entry.hex}\`` : `${entry.key} \`${entry.hex}\``)).join("; ");
        const job = base?.tokens.get(path)?.description ?? "";

        lines.push(`- **${label}** (${values === "" ? "not a colour yet" : values}): ${job === "" ? "" : `${job}; `}\`${propertyOf(path, prefix)}\`, OpenDesign's \`${slot}\`.`);
    }

    return lines;
}

/** OpenDesign's face slots, each by the name its previews read a face by. */
const identityFaces = { "--font-display": "Display", "--font-body": "Body", "--font-mono": "Mono" };

/** @returns Section 3's opening: the faces OpenDesign's face slots are bound to, as font stacks, as OpenDesign reads a face. */
function faceLines(system, config, prefix) {
    const slots = config.designSystem.openDesign.slots;
    const bound = Object.entries(identityFaces).filter(([slot]) => typeof slots[slot] === "string");
    const tokens = system.permutations[0]?.tokens ?? new Map();

    if (bound.length === 0) {
        return ["", "_No identity faces yet: OpenDesign's previews take them from designSystem.openDesign.slots (SYS-13)._"];
    }

    const lines = ["", "### Identity", "", `The faces OpenDesign's slots are bound to, as font stacks; each face is in the package's fonts/. ${bound.map(([slot]) => `\`${slot}\` reads \`${propertyOf(String(slots[slot]), prefix)}\``).join("; ")}.`, ""];

    for (const [slot, label] of bound) {
        const path = String(slots[slot]);
        const literal = literalOf(path, tokens);
        const families = tokens.get(path)?.type === "typography" ? literal?.fontFamily : literal;

        lines.push(`- **${label}**: ${families === undefined ? "not a face yet" : `\`${familiesOf(families)}\``}`);
    }

    return lines;
}

/** @returns A record's section, or a line naming where it's written. */
function recorded(root, config, name, heading, rule) {
    return recordSection(root, config, name, heading) ?? `_Not written yet: "${heading}" in ${config.design.system}/${name} (${rule})._`;
}

/** @returns DESIGN.md (SYS-13): every token and every design choice, in OpenDesign's form, generated from the source and the records. */
export function designFile(system, config, root) {
    const prefix = config.designSystem.tokenPrefix;
    const openDesign = config.designSystem.openDesign;
    const [base] = system.permutations;
    const tokens = [...(base?.tokens.values() ?? [])];
    const name = config.designSystem.name === "" ? "The design system" : config.designSystem.name;
    const catalogue = existsSync(join(root, config.design.patterns)) ? readFileSync(join(root, config.design.patterns), "utf8") : "";
    const patterns = [...catalogue.matchAll(/^\|\s*(P-\d+)\s*\|\s*([^|]*)\|/gmu)].map((found) => `${found[1] ?? ""} ${String(found[2]).trim()}`);
    const modes = ["| Modifier | Contexts | Default | Chosen by |", "| --- | --- | --- | --- |"];

    for (const modifier of system.plan.modifiers) {
        const mode = config.designSystem.modes[modifier.name] ?? {};
        const media = Object.entries(mode.media ?? {}).map(([context, query]) => `\`${String(query)}\` for ${context}`);
        const chosen = [`\`${String(mode.attribute ?? `data-${modifier.name}`)}\` on the root`, ...media].join("; ");

        modes.push(`| ${modifier.name} | ${modifier.contextNames.join(", ")} | ${modifier.default} | ${cell(chosen)} |`);
    }

    const lines = [
        `# ${name}`,
        "",
        `> Category: ${openDesign.category === "" ? "Not set (designSystem.openDesign.category)" : openDesign.category}`,
        `> Surface: ${openDesign.surface}`,
        "",
        ...(openDesign.description === "" ? [] : [`*${openDesign.description}*`, ""]),
        `<!-- ${headerOf(config).replace("(SYS-7)", `and the records in ${config.design.system}/ (SYS-13)`)} OpenDesign reads it through pnpm design:sync (SYS-18). -->`,
        "",
        "## 1. Visual Theme & Atmosphere",
        "",
        recorded(root, config, "PRINCIPLES.md", "The look", "SYS-5"),
    ];

    for (const section of designSections) {
        if (section.title.startsWith("5.")) {
            const components = tokens.filter((token) => token.segments[0] === "component");
            const groups = [...new Set(components.map((token) => token.segments[1] ?? ""))];

            lines.push("", "## 4. Component Stylings", "");
            lines.push(
                "Each part reads its own component tokens, which point at the semantic ones (SYS-6).",
                "",
                `- **UI:** ${partsIn(root, "app/components/ui").join(", ") || "none yet"}`,
                `- **Patterns:** ${partsIn(root, "app/components/patterns").join(", ") || "none yet"}`,
                `- **Shell:** ${partsIn(root, "app/components/shell").join(", ") || "none yet"}`,
                `- **The pattern catalogue** (${config.design.patterns}): ${patterns.join("; ") || "no patterns yet"}`,
            );

            for (const group of groups) {
                lines.push("", `### ${group}`, "", ...tokenTable(system, components.filter((token) => token.segments[1] === group), prefix));
            }
        }

        const identity = { "2.": identityLines, "3.": faceLines }[section.title.slice(0, 2)];

        lines.push("", `## ${section.title}`, ...(identity === undefined ? [] : identity(system, config, prefix)), ...foundationTables(system, tokens, section.foundations, prefix));

        if (section.title.startsWith("2.")) {
            lines.push("", "### Contrast", "");

            if (system.contrast.length === 0) {
                lines.push("No pairs listed yet (designSystem.contrast, FND-4).");
            } else {
                const keys = [...new Set(system.contrast.flatMap((result) => Object.keys(result.ratios)))];

                lines.push(`| Fore | Back | Kind | Needs | ${keys.join(" | ")} |`, `| --- | --- | --- | --- | ${keys.map(() => "---").join(" | ")} |`);

                for (const result of system.contrast) {
                    lines.push(`| ${result.fore} | ${result.back} | ${result.kind} | ${String(result.minimum)}:1 | ${keys.map((key) => (result.ratios[key] === undefined ? "" : `${String(result.ratios[key])}:1`)).join(" | ")} |`);
                }
            }
        }

        if (section.title.startsWith("3.")) {
            const faces = tokens.filter((token) => token.segments[0] === "primitive" && token.type === "fontFamily");

            if (faces.length > 0) {
                lines.push("", "### Faces", "", ...tokenTable(system, faces, prefix));
            }
        }
    }

    lines.push(
        "",
        "## 8. Voice & Tone",
        "",
        recorded(root, config, "PRINCIPLES.md", "Voice", "FND-28"),
        "",
        "## 9. Do's and Don'ts",
        "",
        "### The principles, and what each rules out",
        "",
        recorded(root, config, "PRINCIPLES.md", "Principles", "SYS-5"),
        "",
        "### The system's own",
        "",
        "- Do read a semantic or component token by its custom property; never a primitive, never a typed value (SYS-6, SYS-10).",
        "- Do set a mode by its attribute on the root, as the app does; never a selector of your own for a theme (SYS-9).",
        "- Do put a colour on a ground only where the contrast table lists the pair for that job (FND-4).",
        "- Do build a screen from the catalogue's patterns and the parts; never draw a part a second way (SYS-14, DSN-15).",
        "- Don't type a size, a space, a radius, a shadow, a duration or an easing: each is a token here (SYS-10).",
        "",
        "## 10. Responsive Behavior",
        "",
        `Every screen is drawn and checked at ${config.design.widths.join(", ")} CSS px, in every mode (DSN-14).`,
        "",
        ...modes,
        "",
        "## 11. Agent Prompt Guide",
        "",
        `- Load the tokens' stylesheet (${config.designSystem.tokens.css}, or tokens.css in OpenDesign) and write every value as \`var(--${prefix}…)\`, a property this file lists.`,
        "- Set each mode with its attribute on the root, as the Modes table says; every token follows.",
        "- Draw with the parts and patterns in section 4 before anything new; a new one is added to the system first (SYS-15).",
        "- Write in the voice of section 8, and hold to the principles of section 9.",
        "",
        "## 12. Design Tokens Reference",
    );

    for (const tier of tiers) {
        const inTier = tokens.filter((token) => token.segments[0] === tier);
        const heading = { primitive: "Primitives (read by tokens only)", semantic: "Semantic tokens", component: "Component tokens" }[tier];

        lines.push("", `### ${heading}`);

        if (inTier.length === 0) {
            lines.push("", "None yet.");
            continue;
        }

        for (const group of [...new Set(inTier.map((token) => token.segments[1] ?? ""))]) {
            lines.push("", `#### ${group}`, "", ...tokenTable(system, inTier.filter((token) => token.segments[1] === group), prefix));
        }
    }

    lines.push("");

    return lines.join("\n");
}

/** @returns Every generated file, by path from the project's root, with its text. */
export function generatedFiles(system, config, root) {
    const files = config.designSystem.tokens;

    return [
        { path: files.css, text: cssFile(system, config), rule: "SYS-7" },
        { path: files.scss, text: scssFile(system, config), rule: "SYS-7" },
        { path: files.types, text: typesFile(system, config), rule: "SYS-7" },
        { path: files.json, text: jsonFile(system, config), rule: "SYS-7" },
        { path: config.design.digest, text: designFile(system, config, root), rule: "SYS-13" },
    ];
}

/** @returns Every deprecated token a style or script still reads (SYS-16). */
function deprecatedInUse(system, config, readers) {
    const problems = [];
    const tokens = system.permutations[0]?.tokens ?? new Map();

    for (const token of tokens.values()) {
        if (token.deprecated === false || token.deprecated === undefined) {
            continue;
        }

        const property = propertyOf(token.path, config.designSystem.tokenPrefix);
        const pattern = new RegExp(`${property}(?![\\w-])`, "u");

        for (const [path, text] of readers) {
            if (pattern.test(text)) {
                problems.push(`SYS-16: ${path} reads ${property}, which is deprecated${typeof token.deprecated === "string" ? `: ${token.deprecated}` : ""}`);
            }
        }
    }

    return problems;
}

/** @returns The tokens nothing reads: no style or script names its property, and no token refers to it (SYS-17). */
export function unusedTokens(system, config, root) {
    const readers = readersOf(root, config);
    const everything = [...readers.values()].join("\n");
    const referred = new Set();

    for (const permutation of system.permutations) {
        for (const token of permutation.tokens.values()) {
            for (const reference of referencesIn(token.type, token.value)) {
                referred.add(reference.path);
            }
        }
    }

    const tokens = [...(system.permutations[0]?.tokens.values() ?? [])];

    return tokens.filter((token) => {
        const property = propertyOf(token.path, config.designSystem.tokenPrefix);
        const pattern = new RegExp(`${property}(?![\\w-])`, "u");

        return !referred.has(token.path) && !pattern.test(everything);
    }).map((token) => token.path);
}

/** @returns A font family token that leads with a face the project doesn't serve (FND-7, VIS-4): a system font is whatever each machine holds. */
function unservedFonts(system, root, config) {
    const [base] = system.permutations;
    const served = servedFamilies(root, config);
    const problems = [];

    for (const token of base?.tokens.values() ?? []) {
        const family = token.type === "typography" ? token.value?.fontFamily : token.value;
        const [first] = Array.isArray(family) ? family : [family];

        if (!["fontFamily", "typography"].includes(token.type) || referenceOf(family) !== undefined || typeof first !== "string" || first === todo || served.has(first.toLowerCase())) {
            continue;
        }

        problems.push(`FND-7: ${token.path} leads with ${first}, which the project doesn't serve: serve the face as woff2 with an @font-face and lead with it; a system font or a generic family comes only after it, as the fallback`);
    }

    return problems;
}

/** @returns Every problem with a built system: its source, its modes, its contrast, and its generated files (SYS-7). */
export function systemProblems(root, config) {
    const system = readSystem(root, config);

    if (system.plan === undefined) {
        return system.problems;
    }

    const problems = [...system.problems];

    for (const file of generatedFiles(system, config, root)) {
        const target = join(root, file.path);
        const before = existsSync(target) ? readFileSync(target, "utf8") : undefined;

        if (before !== file.text) {
            problems.push(`${file.rule}: ${file.path} ${before === undefined ? "is missing" : "isn't what the source builds"}: run pnpm tokens:build`);
        }
    }

    const readers = readersOf(root, config);

    problems.push(...deprecatedInUse(system, config, readers), ...missingInUse(system, config, readers), ...unservedFonts(system, root, config));

    return problems;
}

/** @returns A problem for each custom property of the system's prefix that a style reads and no token makes (SYS-10). */
function missingInUse(system, config, readers) {
    const prefix = config.designSystem.tokenPrefix;
    const made = new Set();

    for (const permutation of system.permutations) {
        for (const token of permutation.tokens.values()) {
            const property = propertyOf(token.path, prefix);

            made.add(property);

            if (token.type === "typography") {
                made.add(`${property}-letter-spacing`);
            }
        }
    }

    const pattern = new RegExp(`--${prefix}[a-z0-9-]*[a-z0-9]`, "gu");
    const problems = [];

    for (const [path, text] of readers) {
        const read = new Set(text.match(pattern) ?? []);

        for (const property of [...read].filter((name) => !made.has(name)).sort()) {
            problems.push(`SYS-10: ${path} reads ${property}, which no token makes: name a token ${config.design.digest} lists`);
        }
    }

    return problems;
}

/** The foundations' token categories, for each foundation page tokens:init writes (SYS-11). */
export const foundationCategories = {
    Colour: ["color", "opacity"],
    Type: ["font", "typography"],
    Space: ["space"],
    Size: ["size"],
    Layout: ["breakpoint"],
    Shape: ["radius", "border"],
    Depth: ["shadow", "z"],
    Motion: ["duration", "easing", "transition"],
};

/** @returns Each file tokens:init writes, by its path from the project's root, with its text. */
export function startingFiles(config, templates = join(standardRoot, "templates/design-system")) {
    const files = [];
    const system = config.design.system;
    const tokenFolder = dirname(config.designSystem.tokens.resolver);
    const pages = "design/foundations";
    const walk = (folder, into) => {
        for (const name of readdirSync(join(templates, folder))) {
            const from = join(folder, name);

            if (statSync(join(templates, from)).isDirectory()) {
                walk(from, join(into, name));
            } else {
                files.push({ path: join(into, name), text: readFileSync(join(templates, from), "utf8") });
            }
        }
    };

    walk("system", system);
    walk("tokens", tokenFolder);

    const json = relative(pages, config.designSystem.tokens.json);
    const story = readFileSync(join(templates, "foundations/foundation.stories.ts"), "utf8");

    for (const name of ["TokenPage.vue", "modes.ts"]) {
        files.push({ path: join(pages, name), text: readFileSync(join(templates, "foundations", name), "utf8").replaceAll("{{tokensJson}}", json.startsWith(".") ? json : `./${json}`).replaceAll("{{prefix}}", config.designSystem.tokenPrefix) });
    }

    for (const name of config.designSystem.foundations) {
        const categories = foundationCategories[name] ?? [name.toLowerCase()];
        const file = `${name.toLowerCase().replaceAll(/[^a-z0-9]+/gu, "-")}.stories.ts`;

        files.push({ path: join(pages, file), text: story.replaceAll("{{name}}", name).replaceAll("{{categories}}", JSON.stringify(categories).replaceAll(",", ", ")) });
    }

    const base = readFileSync(join(templates, "base/base.css"), "utf8");
    const preview = readFileSync(join(templates, "storybook/preview.ts"), "utf8");

    files.push({ path: baseSheet, text: base.replaceAll("{{prefix}}", config.designSystem.tokenPrefix) });
    files.push({ path: ".storybook/main.ts", text: readFileSync(join(templates, "storybook/main.ts"), "utf8") });
    files.push({ path: ".storybook/preview.ts", text: preview.replaceAll("{{modes}}", relative(".storybook", join(pages, "modes"))).replaceAll("{{tokensCss}}", relative(".storybook", config.designSystem.tokens.css)).replaceAll("{{baseCss}}", relative(".storybook", baseSheet)) });

    return files;
}

/** @returns What tokens:init wrote and what it left alone. */
export function initialise(root, config, options = {}) {
    const report = { written: [], kept: [] };

    for (const file of startingFiles(config, options.templates)) {
        const target = join(root, file.path);

        if (existsSync(target)) {
            report.kept.push(file.path);
            continue;
        }

        report.written.push(file.path);

        if (options.dryRun !== true) {
            mkdirSync(dirname(target), { recursive: true });
            writeFileSync(target, file.text);
        }
    }

    return report;
}

/** @returns What tokens:build wrote, and the problems left (the source's to-dos among them). */
export function build(root, config) {
    const system = readSystem(root, config);

    if (system.plan === undefined) {
        return { written: [], problems: system.problems };
    }

    const written = [];

    for (const file of generatedFiles(system, config, root)) {
        const target = join(root, file.path);
        const before = existsSync(target) ? readFileSync(target, "utf8") : undefined;

        if (before !== file.text) {
            mkdirSync(dirname(target), { recursive: true });
            writeFileSync(target, file.text);
            written.push(file.path);
        }
    }

    return { written, problems: system.problems };
}

async function main() {
    const args = process.argv.slice(2);
    const root = projectRoot();
    const config = await loadConfig(root);
    const write = (lines) => {
        process.stdout.write(`${lines.join("\n")}\n`);
    };

    if (args[0] === "init") {
        const report = initialise(root, config, { dryRun: args.includes("--dry-run") });

        write([
            ...report.written.map((path) => `Wrote ${path}`),
            ...report.kept.map((path) => `Left alone: ${path} exists`),
            config.designSystem.origin === "built" ? "Then: fill in the brief, and run pnpm tokens:build." : "Then: fill in the brief, set designSystem.origin to \"built\", and run pnpm tokens:build.",
        ]);

        return;
    }

    if (config.designSystem.origin !== "built") {
        write([`The design system is ${config.designSystem.origin}: it has no token source to build (SYS-4).`]);

        return;
    }

    if (args.includes("--unused")) {
        const system = readSystem(root, config);
        const unused = system.plan === undefined ? [] : unusedTokens(system, config, root);

        write(unused.length === 0 ? ["Every token is read."] : [...unused.map((path) => `○ ${path}`), `${String(unused.length)} tokens nothing reads (SYS-17): remove each, or give it its use.`]);
        process.exitCode = unused.length === 0 ? 0 : 1;

        return;
    }

    if (args.includes("--check")) {
        const problems = systemProblems(root, config);

        write(problems.length === 0 ? ["The tokens build as the source says."] : [...problems.map((problem) => `✗ ${problem}`), `${String(problems.length)} problems with the tokens.`]);
        process.exitCode = problems.length === 0 ? 0 : 1;

        return;
    }

    const result = build(root, config);
    const todos = result.problems.filter((problem) => problem.startsWith("SYS-2:"));
    const others = result.problems.filter((problem) => !problem.startsWith("SYS-2:"));

    write([
        ...result.written.map((path) => `Wrote ${path}`),
        result.written.length === 0 ? "Every generated file is current." : `${String(result.written.length)} files written.`,
        ...others.map((problem) => `✗ ${problem}`),
        todos.length === 0 ? "" : `${String(todos.length)} values are still "${todo}" (SYS-2): pnpm tokens:build --check lists them.`,
    ].filter(Boolean));
    process.exitCode = others.length === 0 ? 0 : 1;
}

if (invokedDirectly(import.meta.url)) {
    await main();
}
