// The fonts check (FND-7): every `@font-face` the project's own styles declare is self-hosted, lists woff2 first, sets
// `font-display`, and declares the weight and style its file holds, read from the file (TrueType, OpenType, WOFF or
// WOFF2), never from its name.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { brotliDecompressSync, inflateSync } from "node:zlib";

/** WOFF2's known table tags, by their index in a table's flags. */
const knownTags = [
    "cmap", "head", "hhea", "hmtx", "maxp", "name", "OS/2", "post", "cvt ", "fpgm", "glyf", "loca", "prep", "CFF ", "VORG",
    "EBDT", "EBLC", "gasp", "hdmx", "kern", "LTSH", "PCLT", "VDMX", "vhea", "vmtx", "BASE", "GDEF", "GPOS", "GSUB", "EBSC",
    "JSTF", "MATH", "CBDT", "CBLC", "COLR", "CPAL", "SVG ", "sbix", "acnt", "avar", "bdat", "bloc", "bsln", "cvar", "fdsc",
    "feat", "fmtx", "fvar", "gvar", "hsty", "just", "lcar", "mort", "morx", "opbd", "prop", "trak", "Zapf", "Silf", "Glat",
    "Gloc", "Feat", "Sill",
];

/** @returns Four bytes as a table tag. */
function tagAt(bytes, at) {
    return String.fromCodePoint(bytes[at] ?? 0, bytes[at + 1] ?? 0, bytes[at + 2] ?? 0, bytes[at + 3] ?? 0);
}

/** @returns A WOFF2 variable-length number and where the next field starts. */
function base128At(bytes, at) {
    let value = 0;

    for (let read = 0; read < 5; read += 1) {
        const byte = bytes[at + read] ?? 0;

        value = (value * 128) + (byte & 0x7F);

        if ((byte & 0x80) === 0) {
            return { value, next: at + read + 1 };
        }
    }

    throw new Error("a WOFF2 length runs past five bytes");
}

/** @returns The OS/2 and fvar tables of an uncompressed font (TrueType or OpenType). */
function sfntTables(bytes) {
    const view = Buffer.from(bytes);
    const count = view.readUInt16BE(4);
    const tables = {};

    for (let index = 0; index < count; index += 1) {
        const at = 12 + (index * 16);
        const tag = tagAt(view, at);
        const offset = view.readUInt32BE(at + 8);
        const length = view.readUInt32BE(at + 12);

        tables[tag] = view.subarray(offset, offset + length);
    }

    return tables;
}

/** @returns A WOFF file's tables, each inflated where it was compressed. */
function woffTables(bytes) {
    const view = Buffer.from(bytes);
    const count = view.readUInt16BE(12);
    const tables = {};

    for (let index = 0; index < count; index += 1) {
        const at = 44 + (index * 20);
        const tag = tagAt(view, at);
        const offset = view.readUInt32BE(at + 4);
        const compressed = view.readUInt32BE(at + 8);
        const length = view.readUInt32BE(at + 12);
        const data = view.subarray(offset, offset + compressed);

        tables[tag] = compressed < length ? inflateSync(data) : data;
    }

    return tables;
}

/** @returns A WOFF2 file's tables: its directory read, its one brotli stream decompressed and cut by the directory. */
function woff2Tables(bytes) {
    const view = Buffer.from(bytes);

    if (tagAt(view, 4) === "ttcf") {
        throw new Error("a WOFF2 collection isn't read: serve one face a file");
    }

    const count = view.readUInt16BE(12);
    const compressedSize = view.readUInt32BE(20);
    const entries = [];
    let at = 48;

    for (let index = 0; index < count; index += 1) {
        const flags = view[at] ?? 0;
        const known = flags & 0x3F;
        const transform = flags >> 6;

        at += 1;

        const tag = known === 63 ? tagAt(view, at) : (knownTags[known] ?? "");

        if (known === 63) {
            at += 4;
        }

        const original = base128At(view, at);

        at = original.next;

        const transformed = ((tag === "glyf" || tag === "loca") && transform === 0) || (tag === "hmtx" && transform === 1);
        let length = original.value;

        if (transformed) {
            const stored = base128At(view, at);

            at = stored.next;
            length = stored.value;
        }

        entries.push({ tag, length });
    }

    const stream = brotliDecompressSync(view.subarray(at, at + compressedSize));
    const tables = {};
    let offset = 0;

    for (const entry of entries) {
        tables[entry.tag] = stream.subarray(offset, offset + entry.length);
        offset += entry.length;
    }

    return tables;
}

/** @returns The tables of a font file in any of the web's formats. */
function tablesOf(bytes) {
    const signature = tagAt(bytes, 0);

    if (signature === "wOF2") {
        return woff2Tables(bytes);
    }

    if (signature === "wOFF") {
        return woffTables(bytes);
    }

    if (signature === "OTTO" || signature === "true" || (bytes[0] === 0 && bytes[1] === 1 && bytes[2] === 0 && bytes[3] === 0)) {
        return sfntTables(bytes);
    }

    throw new Error("it isn't a font file this check reads (TrueType, OpenType, WOFF or WOFF2)");
}

/** @returns A 16.16 fixed-point number. */
function fixedAt(view, at) {
    return view.readInt32BE(at) / 65_536;
}

/**
 * @returns What a font file holds: its weight (a range for a variable font's `wght` axis) and whether it's italic (its
 * OS/2 italic or oblique bit, or a `slnt` or `ital` axis).
 */
export function fontFacts(bytes) {
    const tables = tablesOf(bytes);
    const os2 = tables["OS/2"];

    if (os2 === undefined || os2.length < 64) {
        throw new Error("it has no OS/2 table to read its weight from");
    }

    const os2View = Buffer.from(os2);
    const weightClass = os2View.readUInt16BE(4);
    const selection = os2View.readUInt16BE(62);
    const axes = {};
    const fvar = tables.fvar;

    if (fvar !== undefined && fvar.length >= 16) {
        const view = Buffer.from(fvar);
        const axesAt = view.readUInt16BE(4);
        const axisCount = view.readUInt16BE(8);
        const axisSize = view.readUInt16BE(10);

        for (let index = 0; index < axisCount; index += 1) {
            const at = axesAt + (index * axisSize);

            axes[tagAt(view, at)] = { min: fixedAt(view, at + 4), max: fixedAt(view, at + 12) };
        }
    }

    const weight = axes.wght === undefined ? { min: weightClass, max: weightClass } : axes.wght;
    const italic = (selection & 0x01) !== 0 || (selection & 0x200) !== 0 || axes.ital !== undefined || axes.slnt !== undefined;

    return { weight, italic, variable: axes.wght !== undefined };
}

/** The CSS keywords a font weight can be written as. */
const weightWords = { normal: 400, bold: 700 };

/** @returns A declared `font-weight` as its least and greatest, or undefined when it can't be read. */
export function declaredWeight(text) {
    const words = text.trim().split(/\s+/u).map((word) => weightWords[word] ?? Number(word));

    if (words.length === 0 || words.length > 2 || words.some((word) => !Number.isFinite(word))) {
        return undefined;
    }

    const [first = 0, second = first] = words;

    return { min: Math.min(first, second), max: Math.max(first, second) };
}

/** @returns Each `@font-face` block in a stylesheet's text: its descriptors, and the urls of its `src` in order. */
export function fontFacesIn(text) {
    const faces = [];

    for (const found of text.matchAll(/@font-face\s*\{([^}]*)\}/gu)) {
        const body = found[1] ?? "";
        const descriptor = (name) => new RegExp(`(?:^|;|\\s)${name}\\s*:\\s*([^;]+)`, "u").exec(body)?.[1]?.trim();
        const src = descriptor("src") ?? "";
        const sources = [...src.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)(?:\s*format\(\s*["']?([^"')]+)["']?\s*\))?/gu)].map((match) => ({ url: match[1] ?? "", format: match[2] }));

        faces.push({
            family: descriptor("font-family")?.replaceAll(/["']/gu, ""),
            weight: descriptor("font-weight"),
            style: descriptor("font-style"),
            display: descriptor("font-display"),
            sources,
        });
    }

    return faces;
}

/** @returns Where a stylesheet's font url is in the project, or undefined when it's another site's. */
export function fontFileOf(root, sheet, url) {
    const bare = url.split(/[?#]/u)[0] ?? "";

    if (/^(https?:)?\/\//u.test(bare) || bare.startsWith("data:")) {
        return undefined;
    }

    if (bare.startsWith("~~/") || bare.startsWith("@@/")) {
        return join(root, bare.slice(3));
    }

    if (bare.startsWith("~/") || bare.startsWith("@/")) {
        return join(root, "app", bare.slice(2));
    }

    if (bare.startsWith("/")) {
        return join(root, "public", bare);
    }

    return join(dirname(join(root, sheet)), bare);
}

/** @returns Every stylesheet and component under the folders, by path from the root, skipping generated output. */
function stylesUnder(root, folders) {
    const found = [];
    const stack = folders.map((folder) => join(root, folder)).filter((folder) => existsSync(folder));
    const skipped = new Set(["node_modules", ".nuxt", ".output", ".cache", "temp", "generated"]);

    while (stack.length > 0) {
        const current = stack.pop() ?? "";

        for (const name of readdirSync(current)) {
            const path = join(current, name);

            if (skipped.has(name)) {
                continue;
            }

            if (statSync(path).isDirectory()) {
                stack.push(path);
            } else if (/\.(css|scss|vue)$/u.test(name)) {
                found.push(relative(root, path));
            }
        }
    }

    return found.sort();
}

/** @returns The families the project serves itself: every family an `@font-face` in its own styles declares, lower-cased. */
export function servedFamilies(root, config) {
    const source = config.designSystem.source.replace(/\/$/u, "");
    const folders = [...new Set(["app", "design", "public", source].filter((folder) => folder !== ""))];
    const served = new Set();

    for (const sheet of stylesUnder(root, folders)) {
        for (const face of fontFacesIn(readFileSync(join(root, sheet), "utf8"))) {
            if (face.family !== undefined) {
                served.add(face.family.toLowerCase());
            }
        }
    }

    return served;
}

/** @returns Every problem with the project's own font faces (FND-7). */
export function fontProblems(root, config) {
    const problems = [];
    const source = config.designSystem.source.replace(/\/$/u, "");
    const sheets = stylesUnder(root, ["app", "design", "public"]).filter((path) => !path.startsWith(`${source}/`));

    for (const sheet of sheets) {
        for (const face of fontFacesIn(readFileSync(join(root, sheet), "utf8"))) {
            const name = `${sheet}: @font-face "${face.family ?? "(no family)"}"`;
            const [first] = face.sources;

            if (first === undefined) {
                problems.push(`FND-7: ${name} has no src url`);
                continue;
            }

            if (!/\.woff2$/iu.test(first.url.split(/[?#]/u)[0] ?? "") && first.format !== "woff2") {
                problems.push(`FND-7: ${name} lists ${first.url} first: woff2 comes first`);
            }

            if (face.display === undefined) {
                problems.push(`FND-7: ${name} has no font-display: swap for text, optional where a late swap would move what people read`);
            }

            const file = fontFileOf(root, sheet, first.url);

            if (file === undefined) {
                problems.push(`FND-7: ${name} loads ${first.url} from another site: fonts are served from the project`);
                continue;
            }

            if (!existsSync(file)) {
                problems.push(`FND-7: ${name} names ${first.url}, which isn't in the project`);
                continue;
            }

            let facts;

            try {
                facts = fontFacts(readFileSync(file));
            } catch (error) {
                problems.push(`FND-7: ${name}: ${relative(root, file)} can't be read: ${String(error.message)}`);
                continue;
            }

            const declared = face.weight === undefined ? { min: 400, max: 400 } : declaredWeight(face.weight);
            const held = facts.weight.min === facts.weight.max ? String(facts.weight.min) : `${String(facts.weight.min)} ${String(facts.weight.max)}`;

            if (declared === undefined) {
                problems.push(`FND-7: ${name} declares font-weight "${String(face.weight)}", which isn't a weight or a range`);
            } else if (declared.min < facts.weight.min || declared.max > facts.weight.max) {
                problems.push(`FND-7: ${name} declares font-weight ${face.weight ?? "400 (by default)"}; ${relative(root, file)} holds ${held}: declare what the file holds`);
            }

            const declaredItalic = /italic|oblique/u.test(face.style ?? "");

            if (declaredItalic !== facts.italic) {
                problems.push(`FND-7: ${name} declares font-style ${face.style ?? "normal (by default)"}; ${relative(root, file)} is ${facts.italic ? "italic" : "upright"}`);
            }
        }
    }

    return problems;
}
