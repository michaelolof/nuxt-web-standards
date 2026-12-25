// The design system's tools (TST-9): colour measured in every space the format allows; a font's weight read from each
// of the web's formats; the token build's every check reporting its case and passing a whole system; the CSS each mode
// writes; DESIGN.md in OpenDesign's sections and the package OpenDesign reads; init that never overwrites; the visual
// gate's shots, options and failures; and the static server kept to its folder.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { brotliCompressSync, deflateSync } from "node:zlib";

import { checks } from "./check.mjs";
import { contrastBetween, cssColour, srgbOf } from "./colour.mjs";
import { nuxtConfigProblems, withDefaults } from "./config.mjs";
import { declaredWeight, fontFacesIn, fontFacts, fontProblems } from "./fonts.mjs";
import { fileFor } from "./serve-static.mjs";
import { boundSlots, packageFiles, packageId } from "./design-sync.mjs";
import { build, designFile, initialise, propertyOf, readSystem, systemProblems, unusedTokens } from "./tokens.mjs";
import { failedStories, optionsOf, shotsOf } from "./visual.mjs";

/** @returns A fresh folder in the system's temporary space. */
function scratch() {
    return mkdtempSync(join(tmpdir(), "standards-system-"));
}

/** Writes a file, making its folders. */
function put(root, path, text) {
    mkdirSync(join(root, path, ".."), { recursive: true });
    writeFileSync(join(root, path), typeof text === "string" || Buffer.isBuffer(text) ? text : JSON.stringify(text, null, 4));
}

/** @returns Each channel rounded to two places. */
function rounded(rgb) {
    return rgb.map((channel) => Math.round(channel * 100) / 100);
}

describe("colour", () => {
    it("measures sRGB, HSL, HWB, Lab, OKLCH and Display P3 in sRGB", () => {
        assert.deepEqual(rounded(srgbOf({ colorSpace: "srgb", components: [1, 0.5, 0] }).rgb), [1, 0.5, 0]);
        assert.deepEqual(rounded(srgbOf({ colorSpace: "hsl", components: [0, 100, 50] }).rgb), [1, 0, 0]);
        assert.deepEqual(rounded(srgbOf({ colorSpace: "hwb", components: [120, 0, 0] }).rgb), [0, 1, 0]);
        assert.deepEqual(rounded(srgbOf({ colorSpace: "lab", components: [100, 0, 0] }).rgb), [1, 1, 1]);
        assert.deepEqual(rounded(srgbOf({ colorSpace: "oklch", components: [0.627_955, 0.257_683, 29.234] }).rgb), [1, 0, 0]);
        assert.equal(srgbOf({ colorSpace: "srgb-linear", components: [0.214, 0.214, 0.214] }).inGamut, true);
    });

    it("finds a colour outside sRGB, and measures it by its hex where it has one", () => {
        const wide = { colorSpace: "display-p3", components: [1, 0, 0] };

        assert.equal(srgbOf(wide).inGamut, false);
        assert.equal(srgbOf({ ...wide, hex: "#ff0000" }).byHex, true);
        assert.equal(srgbOf({ colorSpace: "a98-rgb", components: [1, 0, 0] }), undefined);
        assert.equal(srgbOf({ colorSpace: "a98-rgb", components: [1, 0, 0], hex: "#ff0000" }).byHex, true);
    });

    it("computes WCAG contrast, compositing a translucent colour over its ground", () => {
        const black = srgbOf({ colorSpace: "srgb", components: [0, 0, 0] });
        const white = srgbOf({ colorSpace: "srgb", components: [1, 1, 1] });
        const half = srgbOf({ colorSpace: "srgb", components: [0, 0, 0], alpha: 0.5 });

        assert.equal(Math.round(contrastBetween(black, white)), 21);
        assert.ok(contrastBetween(half, white) > 3.9 && contrastBetween(half, white) < 4.1);
    });

    it("writes a colour as CSS in the space it was designed in", () => {
        assert.equal(cssColour({ colorSpace: "srgb", components: [1, 1, 1], hex: "#FFFFFF" }), "#ffffff");
        assert.equal(cssColour({ colorSpace: "oklch", components: [0.6, 0.1, 30], alpha: 0.5 }), "oklch(0.6 0.1 30 / 0.5)");
        assert.equal(cssColour({ colorSpace: "hsl", components: ["none", 0, 50] }), "hsl(none 0% 50%)");
        assert.equal(cssColour({ colorSpace: "display-p3", components: [1, 0, 0] }), "color(display-p3 1 0 0)");
    });
});

/** @returns An OS/2 table holding a weight, italic or upright. */
function os2(weight, italic) {
    const table = Buffer.alloc(96);

    table.writeUInt16BE(4, 0);
    table.writeUInt16BE(weight, 4);
    table.writeUInt16BE(italic ? 0x01 : 0x40, 62);

    return table;
}

/** @returns An fvar table with one weight axis. */
function fvar(min, max) {
    const table = Buffer.alloc(36);

    table.writeUInt16BE(1, 0);
    table.writeUInt16BE(16, 4);
    table.writeUInt16BE(2, 6);
    table.writeUInt16BE(1, 8);
    table.writeUInt16BE(20, 10);
    table.write("wght", 16, "latin1");
    table.writeInt32BE(min * 65_536, 20);
    table.writeInt32BE(400 * 65_536, 24);
    table.writeInt32BE(max * 65_536, 28);

    return table;
}

/** @returns A TrueType file of the tables given. */
function sfnt(tables) {
    const tags = Object.keys(tables).sort();
    const header = Buffer.alloc(12 + (16 * tags.length));
    const bodies = [];
    let offset = header.length;

    header.writeUInt32BE(0x00_01_00_00, 0);
    header.writeUInt16BE(tags.length, 4);

    for (const [index, tag] of tags.entries()) {
        const body = tables[tag];
        const at = 12 + (index * 16);

        header.write(tag, at, "latin1");
        header.writeUInt32BE(offset, at + 8);
        header.writeUInt32BE(body.length, at + 12);
        bodies.push(body);
        offset += body.length;
    }

    return Buffer.concat([header, ...bodies]);
}

/** @returns A WOFF file of the tables given, each deflated. */
function woff(tables) {
    const tags = Object.keys(tables).sort();
    const header = Buffer.alloc(44 + (20 * tags.length));
    const bodies = [];
    let offset = header.length;

    header.write("wOFF", 0, "latin1");
    header.writeUInt16BE(tags.length, 12);

    for (const [index, tag] of tags.entries()) {
        const body = deflateSync(tables[tag]);
        const at = 44 + (index * 20);

        header.write(tag, at, "latin1");
        header.writeUInt32BE(offset, at + 4);
        header.writeUInt32BE(body.length, at + 8);
        header.writeUInt32BE(tables[tag].length, at + 12);
        bodies.push(body);
        offset += body.length;
    }

    return Buffer.concat([header, ...bodies]);
}

/** @returns A WOFF2 file of the tables given: known tags, one brotli stream. */
function woff2(tables) {
    const known = { "OS/2": 6, fvar: 47 };
    const tags = Object.keys(tables);
    const directory = tags.flatMap((tag) => [known[tag], tables[tag].length]);
    const stream = brotliCompressSync(Buffer.concat(tags.map((tag) => tables[tag])));
    const header = Buffer.alloc(48);

    header.write("wOF2", 0, "latin1");
    header.writeUInt32BE(0x00_01_00_00, 4);
    header.writeUInt16BE(tags.length, 12);
    header.writeUInt32BE(stream.length, 20);

    return Buffer.concat([header, Buffer.from(directory), stream]);
}

describe("fonts", () => {
    it("reads a weight and a style from TrueType, WOFF and WOFF2, and a variable font's range", () => {
        assert.deepEqual(fontFacts(sfnt({ "OS/2": os2(600, false) })).weight, { min: 600, max: 600 });
        assert.equal(fontFacts(woff({ "OS/2": os2(300, true) })).italic, true);
        assert.deepEqual(fontFacts(woff2({ "OS/2": os2(400, false), fvar: fvar(100, 900) })), { weight: { min: 100, max: 900 }, italic: false, variable: true });
        assert.throws(() => fontFacts(Buffer.from("not a font")), /isn't a font file/u);
    });

    it("reads @font-face blocks and their declared weights", () => {
        const [face] = fontFacesIn("@font-face {\n    font-family: \"Text\";\n    font-weight: 100 900;\n    src: url(\"/fonts/text.woff2\") format(\"woff2\");\n}");

        assert.equal(face?.family, "Text");
        assert.deepEqual(declaredWeight(face?.weight ?? ""), { min: 100, max: 900 });
        assert.deepEqual(declaredWeight("bold"), { min: 700, max: 700 });
    });

    it("reports a weight the file doesn't hold, woff2 not first, no font-display and another site's font; passes a true face", () => {
        const root = scratch();
        const config = withDefaults({ owner: "Owner", designSystem: { name: "Kit", tokenPrefix: "kit-" } });

        put(root, "public/fonts/text-600.woff2", woff2({ "OS/2": os2(700, false) }));
        put(root, "public/fonts/text-400.woff2", woff2({ "OS/2": os2(400, false) }));
        put(root, "app/assets/fonts.css", [
            "@font-face { font-family: \"Text\"; font-weight: 600; font-display: swap; src: url(\"/fonts/text-600.woff2\") format(\"woff2\"); }",
            "@font-face { font-family: \"Text\"; font-weight: 400; src: url(\"/fonts/text-400.woff\") format(\"woff\"), url(\"/fonts/text-400.woff2\"); }",
            "@font-face { font-family: \"Far\"; font-display: swap; src: url(\"https://fonts.example/far.woff2\"); }",
            "@font-face { font-family: \"True\"; font-weight: 400; font-display: swap; src: url(\"../../public/fonts/text-400.woff2\") format(\"woff2\"); }",
        ].join("\n"));

        const problems = fontProblems(root, config);

        assert.ok(problems.some((problem) => problem.includes("\"Text\" declares font-weight 600") && problem.includes("holds 700")));
        assert.ok(problems.some((problem) => problem.includes("woff2 comes first")));
        assert.ok(problems.some((problem) => problem.includes("no font-display")));
        assert.ok(problems.some((problem) => problem.includes("from another site")));
        assert.ok(!problems.some((problem) => problem.includes("\"True\"")));
        rmSync(root, { recursive: true });
    });
});

const neutral = {
    $type: "color",
    100: { $value: { colorSpace: "srgb", components: [1, 1, 1], hex: "#ffffff" } },
    900: { $value: { colorSpace: "srgb", components: [0.1, 0.1, 0.1] } },
};

/** The token files of a small whole system: two themes, one modifier each way the product changes. */
const wholeSystem = {
    "design/tokens/tokens.resolver.json": {
        version: "2025.10",
        sets: {
            primitive: { sources: [{ $ref: "primitive.tokens.json" }] },
            semantic: { sources: [{ $ref: "semantic.tokens.json" }] },
            component: { sources: [{ $ref: "component.tokens.json" }] },
        },
        modifiers: {
            theme: { contexts: { light: [{ $ref: "theme/light.tokens.json" }], dark: [{ $ref: "theme/dark.tokens.json" }] }, default: "light" },
        },
        resolutionOrder: [{ $ref: "#/sets/primitive" }, { $ref: "#/sets/semantic" }, { $ref: "#/sets/component" }, { $ref: "#/modifiers/theme" }],
    },
    "design/tokens/primitive.tokens.json": {
        primitive: {
            color: { neutral },
            space: { $type: "dimension", 4: { $value: { value: 16, unit: "px" } } },
            breakpoint: { $type: "dimension", 768: { $value: { value: 768, unit: "px" } } },
        },
    },
    "design/tokens/semantic.tokens.json": {
        semantic: {
            space: { $type: "dimension", inset: { card: { $value: "{primitive.space.4}", $description: "A card's padding" } } },
            breakpoint: { $type: "dimension", medium: { $value: "{primitive.breakpoint.768}", $description: "Two columns from here" } },
        },
    },
    "design/tokens/component.tokens.json": {
        component: { card: { title: { $type: "color", $value: "{semantic.color.text.body}", $description: "A card's title" } } },
    },
    "design/tokens/theme/light.tokens.json": {
        semantic: {
            color: {
                $type: "color",
                text: { body: { $value: "{primitive.color.neutral.900}", $description: "Sentences" } },
                surface: { page: { $value: "{primitive.color.neutral.100}", $description: "The page's ground" } },
            },
        },
    },
    "design/tokens/theme/dark.tokens.json": {
        semantic: {
            color: {
                $type: "color",
                text: { body: { $value: "{primitive.color.neutral.100}", $description: "Sentences" } },
                surface: { page: { $value: "{primitive.color.neutral.900}", $description: "The page's ground" } },
            },
        },
    },
};

const systemConfig = withDefaults({
    owner: "Owner",
    designSystem: {
        name: "Kit",
        origin: "built",
        tokenPrefix: "kit-",
        modes: { theme: { attribute: "data-theme", media: { dark: "(prefers-color-scheme: dark)" } } },
        complete: { theme: ["semantic.color"] },
        contrast: [{ fore: "semantic.color.text.body", back: ["semantic.color.surface.page"], kind: "text" }],
    },
});

/** @returns A project holding the whole system, with each file given changed. */
function project(changes = {}) {
    const root = scratch();

    for (const [path, text] of Object.entries({ ...wholeSystem, ...changes })) {
        if (text !== null) {
            put(root, path, text);
        }
    }

    return root;
}

/** @returns A file of the whole system, changed by a function, for one case. */
function changed(path, change) {
    const copy = structuredClone(wholeSystem[path]);

    change(copy);

    return { [path]: copy };
}

describe("pnpm tokens:build", () => {
    it("builds a whole system, then finds nothing to change", () => {
        const root = project();

        assert.deepEqual(systemProblems(root, systemConfig).filter((problem) => !problem.includes("run pnpm tokens:build")), []);
        assert.equal(build(root, systemConfig).written.length, 5);
        assert.deepEqual(systemProblems(root, systemConfig), []);
        assert.deepEqual(build(root, systemConfig).written, []);
        rmSync(root, { recursive: true });
    });

    it("writes every token on :root as var(), and each context with what follows from it, the media query when unset", () => {
        const root = project();

        build(root, systemConfig);

        const css = readFileSync(join(root, "app/assets/generated/tokens.css"), "utf8");
        const dark = css.split("[data-theme=\"dark\"] {")[1]?.split("}")[0] ?? "";

        assert.match(css, /:root \{[^}]*--kit-color-text-body: var\(--kit-primitive-color-neutral-900\);/u);
        assert.match(css, /--kit-primitive-color-neutral-100: #ffffff;/u);
        assert.match(dark, /--kit-color-text-body: var\(--kit-primitive-color-neutral-100\);/u);
        assert.match(dark, /--kit-card-title: var\(--kit-color-text-body\);/u);
        assert.doesNotMatch(dark, /--kit-space-inset-card/u);
        assert.match(css, /@media \(prefers-color-scheme: dark\) \{\n {4}:root:not\(\[data-theme\]\) \{/u);
        assert.match(readFileSync(join(root, "app/assets/generated/_tokens.scss"), "utf8"), /\$kit-breakpoint-medium: 768px;/u);
        assert.match(readFileSync(join(root, "shared/generated/tokens.ts"), "utf8"), /"--kit-card-title",/u);
        assert.match(readFileSync(join(root, "design/DESIGN.md"), "utf8"), /\| semantic\.color\.text\.body \| semantic\.color\.surface\.page \| text \| 4\.5:1 \| \d+(\.\d+)?:1 \| \d+(\.\d+)?:1 \|/u);

        const data = JSON.parse(readFileSync(join(root, "design/tokens/generated/tokens.json"), "utf8"));

        assert.deepEqual(data.permutations, ["default", "theme=dark"]);
        assert.equal(data.tokens.find((token) => token.path === "component.card.title").values["theme=dark"].resolved, "#ffffff");
        rmSync(root, { recursive: true });
    });

    it("names a primitive with its tier and a semantic or component token without it", () => {
        assert.equal(propertyOf("primitive.color.neutral.900", "kit-"), "--kit-primitive-color-neutral-900");
        assert.equal(propertyOf("semantic.color.text.body", "kit-"), "--kit-color-text-body");
        assert.equal(propertyOf("component.button.background.primary", "kit-"), "--kit-button-background-primary");
    });

    it("reports what each tier may point at", () => {
        const root = project({
            ...changed("design/tokens/semantic.tokens.json", (file) => {
                file.semantic.space.inset.dialog = { $value: { value: 24, unit: "px" }, $description: "A dialog's padding" };
            }),
            ...changed("design/tokens/component.tokens.json", (file) => {
                file.component.card.ground = { $type: "color", $value: "{primitive.color.neutral.100}", $description: "A card's ground" };
            }),
            ...changed("design/tokens/primitive.tokens.json", (file) => {
                file.primitive.space[8] = { $value: "{primitive.space.4}" };
            }),
        });
        const problems = systemProblems(root, systemConfig);

        assert.ok(problems.some((problem) => problem.startsWith("SYS-6: semantic.space.inset.dialog") && problem.includes("holds a value")));
        assert.ok(problems.some((problem) => problem.startsWith("SYS-6: component.card.ground") && problem.includes("never a primitive")));
        assert.ok(problems.some((problem) => problem.startsWith("SYS-6: primitive.space.8") && problem.includes("a primitive holds a value")));
        rmSync(root, { recursive: true });
    });

    it("reports a name with a hue or a number, no job, an unknown category, and a to-do", () => {
        const root = project(changed("design/tokens/semantic.tokens.json", (file) => {
            file.semantic.space.gap = { red: { $value: "{primitive.space.4}" }, 16: { $value: "{primitive.space.4}", $description: "A gap" } };
            file.semantic.colour = { $type: "color", page: { $value: "TODO", $description: "A ground" } };
        }));
        const problems = systemProblems(root, systemConfig);

        assert.ok(problems.some((problem) => problem.startsWith("SYS-8: semantic.space.gap.red") && problem.includes("names a hue")));
        assert.ok(problems.some((problem) => problem.startsWith("SYS-8: semantic.space.gap.red") && problem.includes("no $description")));
        assert.ok(problems.some((problem) => problem.startsWith("SYS-8: semantic.space.gap.16") && problem.includes("names a number")));
        assert.ok(problems.some((problem) => problem.startsWith("SYS-8: semantic.colour.page") && problem.includes("isn't one of the categories")));
        assert.ok(problems.some((problem) => problem.startsWith("SYS-2: semantic.colour.page") && problem.includes("TODO")));
        rmSync(root, { recursive: true });
    });

    it("reports a reference to nothing, a cycle, a type that doesn't match, and a value its type can't hold", () => {
        const root = project(changed("design/tokens/semantic.tokens.json", (file) => {
            file.semantic.space.gap = {
                item: { $value: "{primitive.space.5}", $description: "Items" },
                group: { $value: "{semantic.space.gap.section}", $description: "Groups" },
                section: { $value: "{semantic.space.gap.group}", $description: "Sections" },
                field: { $value: "{primitive.color.neutral.100}", $description: "A field" },
            };
            file.semantic.radius = { $type: "dimension", card: { $value: { value: 8, unit: "em" }, $description: "A card" } };
        }));
        const problems = systemProblems(root, systemConfig);

        assert.ok(problems.some((problem) => problem.includes("semantic.space.gap.item") && problem.includes("refers to primitive.space.5, which no token is")));
        assert.ok(problems.some((problem) => problem.includes("semantic.space.gap.group") && problem.includes("cycle")));
        assert.ok(problems.some((problem) => problem.includes("semantic.space.gap.field") && problem.includes("it needs a dimension")));
        assert.ok(problems.some((problem) => problem.includes("semantic.radius.card") && problem.includes("unit: \"px\" or \"rem\"")));
        rmSync(root, { recursive: true });
    });

    it("reports a context that isn't whole, a token two modifiers set, and a modifier with no CSS choice", () => {
        const resolver = changed("design/tokens/tokens.resolver.json", (file) => {
            file.modifiers.density = { contexts: { comfortable: [{ $ref: "density/comfortable.tokens.json" }] }, default: "comfortable" };
            file.resolutionOrder.push({ $ref: "#/modifiers/density" });
        });
        const dark = changed("design/tokens/theme/dark.tokens.json", (file) => {
            delete file.semantic.color.surface;
        });
        const density = { semantic: { color: { $type: "color", text: { body: { $value: "{primitive.color.neutral.900}", $description: "Sentences" } } } } };
        const root = project({ ...resolver, ...dark, "design/tokens/density/comfortable.tokens.json": density });
        const problems = systemProblems(root, systemConfig);

        assert.ok(problems.some((problem) => problem.startsWith("SYS-9: theme \"dark\" doesn't set semantic.color.surface.page itself")));
        assert.ok(problems.some((problem) => problem.startsWith("SYS-9: semantic.color.text.body is set by both theme and density")));
        assert.ok(problems.some((problem) => problem.startsWith("SYS-9: the modifier \"density\" has no CSS choice")));
        rmSync(root, { recursive: true });
    });

    it("reports a pair under its contrast in the mode it fails in, and a colour outside sRGB without its hex", () => {
        const dark = changed("design/tokens/theme/dark.tokens.json", (file) => {
            file.semantic.color.text.body.$value = "{primitive.color.neutral.900}";
        });
        const primitive = changed("design/tokens/primitive.tokens.json", (file) => {
            file.primitive.color.red = { $type: "color", 600: { $value: { colorSpace: "display-p3", components: [1, 0, 0] } } };
        });
        const root = project({ ...dark, ...primitive });
        const problems = systemProblems(root, systemConfig);

        assert.ok(problems.some((problem) => problem.startsWith("FND-4: semantic.color.text.body on semantic.color.surface.page is 1.00:1 in theme=dark")));
        assert.ok(!problems.some((problem) => problem.startsWith("FND-4") && problem.includes("default modes")));
        assert.ok(problems.some((problem) => problem.startsWith("FND-2: primitive.color.red.600") && problem.includes("outside sRGB")));
        rmSync(root, { recursive: true });
    });

    it("reports a deprecated token a style reads, and a generated file edited by hand", () => {
        const root = project(changed("design/tokens/semantic.tokens.json", (file) => {
            file.semantic.space.inset.card.$deprecated = "use semantic.space.inset.panel";
        }));

        build(root, systemConfig);
        put(root, "app/components/ui/AppCard.vue", "<style lang=\"scss\" scoped>\n.card {\n    padding: var(--kit-space-inset-card);\n}\n</style>\n");
        writeFileSync(join(root, "design/DESIGN.md"), "# Edited\n");

        const problems = systemProblems(root, systemConfig);

        assert.ok(problems.some((problem) => problem.startsWith("SYS-16: app/components/ui/AppCard.vue reads --kit-space-inset-card")));
        assert.ok(problems.some((problem) => problem.startsWith("SYS-13: design/DESIGN.md isn't what the source builds")));
        rmSync(root, { recursive: true });
    });

    it("reports a style that reads a property no token makes, and passes one that reads a token", () => {
        const root = project();

        build(root, systemConfig);
        put(root, "app/components/ui/AppCard.vue", "<style lang=\"scss\" scoped>\n.card {\n    margin: var(--kit-space-inset-panel);\n    padding: var(--kit-space-inset-card);\n}\n</style>\n");

        const problems = systemProblems(root, systemConfig).filter((problem) => problem.startsWith("SYS-10:"));

        assert.deepEqual(problems, ["SYS-10: app/components/ui/AppCard.vue reads --kit-space-inset-panel, which no token makes: name a token design/DESIGN.md lists"]);
        rmSync(root, { recursive: true });
    });

    it("lists the tokens nothing reads", () => {
        const root = project();
        const system = readSystem(root, systemConfig);

        put(root, "app/components/ui/AppCard.vue", "<style lang=\"scss\" scoped>\n.card {\n    padding: var(--kit-space-inset-card);\n}\n</style>\n");

        const unused = unusedTokens(system, systemConfig, root);

        assert.ok(unused.includes("component.card.title"));
        assert.ok(!unused.includes("semantic.space.inset.card"));
        assert.ok(!unused.includes("primitive.space.4"));
        rmSync(root, { recursive: true });
    });

    it("starts a system whose only problems are its to-dos, and never overwrites", () => {
        const root = scratch();
        const config = withDefaults({ ...systemConfig, designSystem: { ...systemConfig.designSystem, contrast: [], complete: { theme: ["semantic.color"], motion: ["semantic.duration"] }, modes: { theme: { attribute: "data-theme" }, motion: { attribute: "data-motion" } } } });
        const first = initialise(root, config);

        assert.ok(first.written.includes("design/tokens/tokens.resolver.json"));
        assert.ok(first.written.includes("design/system/BRIEF.md"));
        assert.ok(first.written.includes("design/foundations/colour.stories.ts"));
        assert.match(readFileSync(join(root, "design/foundations/TokenPage.vue"), "utf8"), /from "\.\.\/tokens\/generated\/tokens\.json"/u);
        assert.match(readFileSync(join(root, "design/foundations/motion.stories.ts"), "utf8"), /categories: \["duration", "easing", "transition"\]/u);
        assert.match(readFileSync(join(root, "design/foundations/TokenPage.vue"), "utf8"), /font: var\(--kit-typography-title-page\);/u);
        assert.match(readFileSync(join(root, "app/assets/base.css"), "utf8"), /background: var\(--kit-color-surface-page\);/u);
        assert.match(readFileSync(join(root, ".storybook/preview.ts"), "utf8"), /from "\.\.\/design\/foundations\/modes";\n\nimport "\.\.\/app\/assets\/generated\/tokens\.css";\nimport "\.\.\/app\/assets\/base\.css";/u);
        assert.match(readFileSync(join(root, ".storybook/main.ts"), "utf8"), /framework: "@storybook\/vue3-vite"/u);

        build(root, config);

        const problems = systemProblems(root, config);

        assert.ok(problems.length > 0);
        assert.deepEqual(problems.filter((problem) => !problem.startsWith("SYS-2:")), []);
        writeFileSync(join(root, "design/system/BRIEF.md"), "# Ours\n");
        assert.ok(initialise(root, config).kept.includes("design/system/BRIEF.md"));
        assert.equal(readFileSync(join(root, "design/system/BRIEF.md"), "utf8"), "# Ours\n");
        rmSync(root, { recursive: true });
    });
});

describe("pnpm standards:check for a built system", () => {
    it("runs the tokens check, and asks for a page for each foundation", () => {
        const root = project();
        const config = withDefaults({ ...systemConfig, designSystem: { ...systemConfig.designSystem, foundations: ["Colour", "Space"] } });

        put(root, "design/foundations/colour.stories.ts", "export default { title: \"Foundations/Colour\" };");

        assert.ok(checks.tokens({ root, config }).some((problem) => problem.includes("run pnpm tokens:build")));
        assert.deepEqual(checks.stories({ root, config }).map((problem) => problem.slice(0, 30)), ["SYS-11: the Space foundation h"]);
        assert.deepEqual(checks.tokens({ root, config: withDefaults({ owner: "Owner", designSystem: { name: "Kit", tokenPrefix: "kit-" } }) }), []);
        rmSync(root, { recursive: true });
    });

    it("refuses a font family token that leads with a face the project doesn't serve, and passes it once served", () => {
        const fonts = changed("design/tokens/primitive.tokens.json", (file) => {
            file.primitive.font = { family: { $type: "fontFamily", mono: { $value: ["ui-monospace", "Menlo", "monospace"] }, sans: { $value: ["Inter", "sans-serif"] } } };
        });
        const root = project(fonts);
        const unserved = () => systemProblems(root, systemConfig).filter((problem) => problem.startsWith("FND-7"));

        assert.deepEqual(unserved().map((problem) => problem.split(",")[0]), [
            "FND-7: primitive.font.family.mono leads with ui-monospace",
            "FND-7: primitive.font.family.sans leads with Inter",
        ]);
        put(root, "app/assets/fonts.css", "@font-face {\n    font-display: swap;\n    font-family: \"Inter\";\n    src: url(\"/fonts/inter.woff2\") format(\"woff2\");\n}\n");
        assert.deepEqual(unserved().map((problem) => problem.split(",")[0]), ["FND-7: primitive.font.family.mono leads with ui-monospace"]);
        rmSync(root, { recursive: true });
    });

    it("asks the app to load the tokens and the base, and every story to load what the app loads, in its order", () => {
        const root = scratch();
        const sheets = (nuxt, preview) => {
            put(root, "nuxt.config.ts", nuxt);

            if (preview !== undefined) {
                put(root, ".storybook/preview.ts", preview);
            }

            return checks.sheets({ root, config: systemConfig }).map((problem) => problem.slice(0, 46));
        };
        const app = "export default defineNuxtConfig({ css: [\"~/assets/generated/tokens.css\", \"~/assets/fonts.css\", \"~/assets/base.css\"] });";
        const same = "import \"../app/assets/generated/tokens.css\";\nimport \"../app/assets/fonts.css\";\nimport \"../app/assets/base.css\";\n";

        assert.deepEqual(sheets("export default defineNuxtConfig({});"), [
            "FND-31: nuxt.config.ts doesn't load ~/assets/g",
            "FND-31: nuxt.config.ts doesn't load ~/assets/b",
            "FND-31: .storybook/preview.ts is missing: pnpm",
        ]);
        assert.deepEqual(sheets(app, "import \"../app/assets/generated/tokens.css\";\nimport \"../app/assets/base.css\";\n"), ["FND-31: .storybook/preview.ts loads assets/gen"]);
        assert.deepEqual(sheets(app, same), []);
        assert.deepEqual(checks.sheets({ root, config: withDefaults({ owner: "Owner", designSystem: { name: "Kit", tokenPrefix: "kit-" } }) }), []);
        rmSync(root, { recursive: true });
    });

    it("asks the typecheck to read the design's code, each part in its context", () => {
        const root = scratch();

        put(root, "design/foundations/modes.ts", "export {};");
        put(root, ".storybook/main.ts", "export {};");
        put(root, "nuxt.config.ts", "export default defineNuxtConfig({ modules: [\"@nuxt/eslint\"], eslint: { config: { stylistic: false } } });");

        assert.deepEqual(nuxtConfigProblems(root), [
            "STY-2: nuxt.config.ts's typecheck leaves out design: add \"../design/**/*\" to typescript.tsConfig.include",
            "STY-2: nuxt.config.ts's typecheck leaves out .storybook/main.ts: add \"../.storybook/main.ts\" to typescript.nodeTsConfig.include",
        ]);
        put(root, "nuxt.config.ts", "export default defineNuxtConfig({ modules: [\"@nuxt/eslint\"], eslint: { config: { stylistic: false } }, typescript: { tsConfig: { include: [\"../design/**/*\"] }, nodeTsConfig: { include: [\"../.storybook/main.ts\"] } } });");
        assert.deepEqual(nuxtConfigProblems(root), []);
        rmSync(root, { recursive: true });
    });
});

/** @returns The small system's config, with OpenDesign's slots bound as given. */
function withSlots(slots) {
    const openDesign = { ...systemConfig.designSystem.openDesign, slots };

    return { ...systemConfig, designSystem: { ...systemConfig.designSystem, openDesign } };
}

const principles = [
    "# Principles",
    "",
    "## The look",
    "",
    "Quiet grounds, one accent.",
    "",
    "## Principles",
    "",
    "| Principle | Rules out |",
    "| --- | --- |",
    "| Calm | Colour for decoration |",
    "",
].join("\n");

describe("DESIGN.md and pnpm design:sync", () => {
    it("writes DESIGN.md in OpenDesign's twelve sections, each record in place or a line naming where it goes", () => {
        const root = project({ "design/system/PRINCIPLES.md": principles });

        build(root, systemConfig);

        const text = readFileSync(join(root, "design/DESIGN.md"), "utf8");
        const headings = [...text.matchAll(/^## (.+)$/gmu)].map((found) => found[1]);

        assert.deepEqual(headings, [
            "1. Visual Theme & Atmosphere",
            "2. Color Palette & Roles",
            "3. Typography Rules",
            "4. Component Stylings",
            "5. Layout Principles",
            "6. Depth & Elevation",
            "7. Motion",
            "8. Voice & Tone",
            "9. Do's and Don'ts",
            "10. Responsive Behavior",
            "11. Agent Prompt Guide",
            "12. Design Tokens Reference",
        ]);
        assert.match(text, /^# Kit\n\n> Category: Not set \(designSystem\.openDesign\.category\)\n> Surface: web\n/u);
        assert.match(text, /## 1\. Visual Theme & Atmosphere\n\nQuiet grounds, one accent\./u);
        assert.match(text, /_Not written yet: "Voice" in design\/system\/PRINCIPLES\.md \(FND-28\)\._/u);
        assert.match(text, /\| Calm \| Colour for decoration \|/u);
        assert.match(text, /\| component\.card\.title \| `--kit-card-title` \| A card's title \|/u);
        rmSync(root, { recursive: true });
    });

    it("opens the colour section with the identity colours in hex, in each mode, in the form OpenDesign reads a swatch", () => {
        const root = project();
        const config = withSlots({ "--bg": "semantic.color.surface.page", "--fg": "semantic.color.text.body" });
        const text = designFile(readSystem(root, config), config, root);
        const unbound = designFile(readSystem(root, systemConfig), systemConfig, root);
        const swatches = [...text.matchAll(/\*\*([A-Za-z][A-Za-z0-9 /&()+_-]{1,40}?)\*\*\s*\(?\s*`?(#[0-9a-fA-F]{3,8})/gu)].map((found) => [found[1], found[2]]);

        assert.match(text, /## 2\. Color Palette & Roles\n\n### Identity\n/u);
        assert.match(text, /- \*\*Background\*\* \(`#ffffff`; theme=dark `#1a1a1a`\): The page's ground; `--kit-color-surface-page`, OpenDesign's `--bg`\./u);
        assert.match(text, /- \*\*Foreground\*\* \(`#1a1a1a`; theme=dark `#ffffff`\): Sentences; `--kit-color-text-body`, OpenDesign's `--fg`\./u);
        assert.deepEqual(swatches, [["Background", "#ffffff"], ["Foreground", "#1a1a1a"]]);
        assert.match(unbound, /## 2\. Color Palette & Roles\n\n_No identity colours yet: .+designSystem\.openDesign\.slots \(SYS-13\)\._/u);
        assert.match(unbound, /## 3\. Typography Rules\n\n_No identity faces yet: /u);
        rmSync(root, { recursive: true });
    });

    it("opens the type section with the identity faces as font stacks, in the form OpenDesign reads a face", () => {
        const root = project(changed("design/tokens/primitive.tokens.json", (file) => {
            file.primitive.font = { family: { $type: "fontFamily", sans: { $value: ["Inter", "sans-serif"] }, mono: { $value: ["Plex Mono", "monospace"] } } };
        }));
        const config = withSlots({ "--font-body": "primitive.font.family.sans", "--font-mono": "primitive.font.family.mono" });
        const text = designFile(readSystem(root, config), config, root);
        const faces = [...text.matchAll(/^[\s>*-]*\**\s*([A-Za-z][A-Za-z /]{1,30}?)\s*\**\s*[:：]\s*`?([^`\n]+?)`?$/gmu)].map((found) => [found[1], found[2]]);

        assert.match(text, /## 3\. Typography Rules\n\n### Identity\n\n.+`--font-body` reads `--kit-primitive-font-family-sans`; `--font-mono` reads `--kit-primitive-font-family-mono`\.\n\n- \*\*Body\*\*: `"Inter", sans-serif`\n- \*\*Mono\*\*: `"Plex Mono", monospace`\n/u);
        assert.deepEqual(faces.filter(([label]) => ["Body", "Mono"].includes(label)), [["Body", "\"Inter\", sans-serif"], ["Mono", "\"Plex Mono\", monospace"]]);
        rmSync(root, { recursive: true });
    });

    it("binds OpenDesign's slots to tokens, and names an unknown slot, a token that isn't, and an identity slot unbound", () => {
        const root = project();
        const config = withSlots({
            "--bg": "semantic.color.surface.page",
            "--fg": "semantic.color.text.body",
            "--space-4": "semantic.space.inset.card",
            "--glow": "semantic.color.text.body",
            "--accent": "semantic.color.action.primary",
        });
        const { slots, problems } = boundSlots(readSystem(root, config), config);
        const unbound = problems.filter((problem) => problem.includes("OpenDesign needs")).map((problem) => problem.split(" ")[3]);

        assert.deepEqual(slots.map((slot) => [slot.slot, slot.property, slot.layer]), [
            ["--bg", "--kit-color-surface-page", "A1-identity"],
            ["--fg", "--kit-color-text-body", "A1-identity"],
            ["--space-4", "--kit-space-inset-card", "A2"],
        ]);
        assert.equal(slots[0]?.value, "#ffffff");
        assert.equal(slots[2]?.value, "16px");
        assert.ok(problems.includes("SYS-13: designSystem.openDesign.slots names --glow, which isn't one of OpenDesign's slots"));
        assert.ok(problems.includes("SYS-13: designSystem.openDesign.slots binds --accent to semantic.color.action.primary, which no token is"));
        assert.deepEqual(unbound, ["--surface:", "--muted:", "--border:", "--font-display:", "--font-body:"]);
        rmSync(root, { recursive: true });
    });

    it("binds a font, size or leading slot to the part of a typography token it takes, never the whole shorthand", () => {
        const root = project({
            ...changed("design/tokens/primitive.tokens.json", (file) => {
                file.primitive.font = {
                    family: { $type: "fontFamily", sans: { $value: ["Inter", "sans-serif"] } },
                    size: { $type: "dimension", 300: { $value: { value: 1, unit: "rem" } } },
                };
            }),
            ...changed("design/tokens/semantic.tokens.json", (file) => {
                const parts = { fontFamily: "{primitive.font.family.sans}", fontSize: "{primitive.font.size.300}", fontWeight: 400, lineHeight: 1.5, letterSpacing: { value: 0, unit: "px" } };

                file.semantic.typography = { body: { $type: "typography", $value: parts, $description: "Sentences" } };
            }),
        });
        const config = withSlots({
            "--font-body": "semantic.typography.body",
            "--text-base": "semantic.typography.body",
            "--leading-body": "semantic.typography.body",
            "--radius-sm": "semantic.typography.body",
        });
        const { slots, problems } = boundSlots(readSystem(root, config), config);
        const bound = Object.fromEntries(slots.map((slot) => [slot.slot, [slot.binding, slot.value]]));

        assert.equal(bound["--font-body"]?.[0], "var(--kit-primitive-font-family-sans)");
        assert.equal(bound["--font-body"]?.[1], "\"Inter\", sans-serif");
        assert.deepEqual(bound["--text-base"], ["var(--kit-primitive-font-size-300)", "1rem"]);
        assert.deepEqual(bound["--leading-body"], ["1.5", "1.5"]);
        assert.ok(problems.some((problem) => problem.startsWith("SYS-13: --radius-sm is bound to semantic.typography.body, a typography token with no part")));
        rmSync(root, { recursive: true });
    });

    it("writes the package OpenDesign reads: DESIGN.md as built, tokens.css with its slots, the token list and the manifest", () => {
        const root = project();
        const config = withSlots({ "--bg": "semantic.color.surface.page", "--fg": "semantic.color.text.body" });

        build(root, config);

        const system = readSystem(root, config);
        const { id, files } = packageFiles(root, config, system, "2026-12-22T00:00:00.000Z");
        const text = (path) => files.find((file) => file.path === path)?.text ?? "";
        const manifest = JSON.parse(text("manifest.json"));
        const tokens = JSON.parse(text("design-tokens.json"));

        assert.equal(id, "kit");
        assert.equal(packageId("My Design System 2"), "my-design-system-2");
        assert.equal(text("DESIGN.md"), readFileSync(join(root, "design/DESIGN.md"), "utf8"));
        assert.equal(text("DESIGN.md"), designFile(system, config, root));
        assert.match(text("tokens.css"), /:root \{\n {4}--bg: var\(--kit-color-surface-page\);\n {4}--fg: var\(--kit-color-text-body\);\n\}/u);
        assert.match(text("tokens.css"), /--kit-color-text-body: var\(--kit-primitive-color-neutral-900\);/u);
        assert.equal(manifest.schemaVersion, "od-design-system-project/v1");
        assert.deepEqual(manifest.files, { design: "DESIGN.md", tokens: "tokens.css", designTokens: "design-tokens.json" });
        assert.equal(tokens.format, "od-design-tokens/v1");
        assert.deepEqual(tokens.tokens.map((token) => [token.name, token.sourceName]), [["--bg", "--kit-color-surface-page"], ["--fg", "--kit-color-text-body"]]);
        assert.deepEqual(files.map((file) => file.path), ["DESIGN.md", "tokens.css", "design-tokens.json", "manifest.json", "metadata.json", "SKILL.md", "README.md"]);
        rmSync(root, { recursive: true });
    });
});

describe("the visual gate", () => {
    it("takes each story in the sections, in each mode's context, at each width its tags allow", () => {
        const entries = [
            { type: "story", id: "ui-button--primary", title: "UI/Button", tags: [] },
            { type: "story", id: "ui-table--wide", title: "UI/Table", tags: ["audit:desktop"] },
            { type: "story", id: "ui-clock--live", title: "UI/Clock", tags: ["visual:skip"] },
            { type: "story", id: "screens-orders--list", title: "Screens/Orders", tags: [] },
            { type: "docs", id: "ui-button--docs", title: "UI/Button", tags: [] },
        ];
        const modes = [{ name: "theme", contexts: ["light", "dark"], default: "light" }, { name: "motion", contexts: ["full", "reduced"], default: "full" }];
        const shots = shotsOf({ entries, sections: ["UI"], modes, widths: [1440, 390] });

        assert.equal(shots.filter((shot) => shot.story === "ui-button--primary").length, 6);
        assert.deepEqual(shots.filter((shot) => shot.story === "ui-table--wide").map((shot) => shot.width), [1440, 1440, 1440]);
        assert.ok(!shots.some((shot) => shot.story === "ui-clock--live" || shot.story.startsWith("screens")));
        assert.ok(shots.some((shot) => shot.mode === "theme-dark" && shot.globals === "&globals=theme:dark"));
    });

    it("keeps its own options and passes the rest to Playwright", () => {
        assert.deepEqual(optionsOf(["--changed", "--update-snapshots"]), { options: { changed: true }, rest: ["--update-snapshots"] });
        assert.deepEqual(optionsOf(["--changed", "origin/main", "-j", "2"]), { options: { changed: "origin/main" }, rest: ["-j", "2"] });
        assert.deepEqual(optionsOf(["--all", "--because", "run everything before the release"]).options, { all: true, because: "run everything before the release" });
    });

    it("reads the stories that failed from Playwright's report", () => {
        const report = {
            suites: [{
                specs: [{ title: "ui-button--primary · theme-light · 1440", ok: true }],
                suites: [{ specs: [{ title: "ui-table--wide · theme-dark · 1440", ok: false }, { title: "ui-table--wide · theme-light · 1440", ok: false }] }],
            }],
        };

        assert.deepEqual(failedStories(report), ["ui-table--wide"]);
        assert.deepEqual(failedStories({}), []);
    });

    it("serves only the folder's own files", () => {
        const root = scratch();

        put(root, "site/index.html", "<p>here</p>");
        put(root, "secret.txt", "no");
        assert.equal(fileFor(join(root, "site"), "/"), join(root, "site/index.html"));
        assert.equal(fileFor(join(root, "site"), "/../secret.txt"), undefined);
        assert.equal(fileFor(join(root, "site"), "/%2e%2e/secret.txt"), undefined);
        rmSync(root, { recursive: true });
    });
});
