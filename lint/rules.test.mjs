// Each of the standard's lint rules reads code (TST-9): a case it reports and one it doesn't, the layer rules with the
// options the config gives them. Run with `node --test`.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import typescriptParser from "@typescript-eslint/parser";
import { RuleTester } from "eslint";
import stylelint from "stylelint";
import vueParser from "vue-eslint-parser";

import { lintParts, standardsEslint } from "./eslint.mjs";
import { standardsPlugin } from "./rules/index.mjs";
import { standardsStylelint } from "./stylelint.mjs";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const rules = standardsPlugin.rules;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
const vueTester = new RuleTester({ languageOptions: { parser: vueParser, ecmaVersion: "latest", sourceType: "module" } });

tester.run("no-nested-calls", rules["no-nested-calls"], {
    valid: [
        "const total = sum(items); show(total);",
        "show(String(value));",
        "const schema = z.object({ name: z.string() });",
        "await Promise.all([readA(1), readB(2)]);",
        "list.map((item) => format(item.name));",
        "expect(read(1)).toBe(2);",
    ],
    invalid: [
        { code: "show(sum(items));", errors: [{ messageId: "nested" }] },
        { code: "send({ total: sum(items) });", errors: [{ messageId: "nested" }] },
    ],
});

tester.run("object-per-line", rules["object-per-line"], {
    valid: [
        "const a = { one: 1, two: 2 };",
        "const rows = [{ id: \"a\", size: 1, kind: \"x\" }];",
        "const b = {\n    one: 1,\n    two: 2,\n    three: 3,\n};",
    ],
    invalid: [{
        code: "const a = { one: 1, two: 2, three: x };",
        output: "const a = {\n    one: 1,\n    two: 2,\n    three: x,\n};",
        errors: [{ messageId: "oneLine" }],
    }],
});

tester.run("chain-per-line", rules["chain-per-line"], {
    valid: [
        "items.filter(isOpen).map(toRow);",
        "const s = z.string().min(1).max(4);",
        "items\n.filter(isOpen)\n.map(toRow)\n.slice(0, 2);",
    ],
    invalid: [{
        code: "items.filter(isOpen).map(toRow).slice(0, 2);",
        output: "items\n.filter(isOpen)\n.map(toRow)\n.slice(0, 2);",
        errors: [{ messageId: "chain" }, { messageId: "chain" }, { messageId: "chain" }],
    }],
});

tester.run("one-line-signature", rules["one-line-signature"], {
    valid: [
        "function read(id, page) {\n    return id;\n}",
        "const thing = { open(id) {\n    return id;\n} };",
        "list.map(function (item) {\n    return item;\n});",
    ],
    invalid: [
        { code: "function read(\n    id,\n    page,\n) {\n    return id;\n}", errors: [{ messageId: "spread" }] },
        { code: "class A {\n    open(\n        id,\n    ) {\n        return id;\n    }\n}", errors: [{ messageId: "spread" }] },
    ],
});

tester.run("no-process-comments", rules["no-process-comments"], {
    valid: [
        "// The upstream reviews each case once, so a retry reads it again first.\nconst a = 1;",
        "// CMP-3: the UI layer draws the design system's part.\nconst b = 2;",
    ],
    invalid: [
        { code: "// ST-12: added as the plan says\nconst a = 1;", errors: [{ messageId: "process" }] },
        { code: "/* proposed in phase 2 */\nconst a = 1;", errors: [{ messageId: "process" }] },
        { code: "// as the plan says, keep it\nconst a = 1;", errors: [{ messageId: "process" }] },
    ],
});

tester.run("no-minor-unit-math", rules["no-minor-unit-math"], {
    valid: ["const share = count / total;", "const width = 100 + gap;"],
    invalid: [
        { code: "const pounds = pence / 100;", errors: [{ messageId: "math" }] },
        { code: "const minor = amount * 100;", errors: [{ messageId: "math" }] },
    ],
});

tester.run("no-invented-fallback", rules["no-invented-fallback"], {
    valid: [
        "const name = record.name ?? null;",
        "const shown = record.name ?? \"—\";",
        { code: "const tone = record.tone ?? \"neutral\";", options: [{ mapper: true, allow: ["neutral"] }] },
    ],
    invalid: [
        { code: "const code = record.currency ?? \"USD\";", errors: [{ messageId: "fallback" }] },
        { code: "const kind = record.kind || \"Admin\";", options: [{ words: ["Admin"] }], errors: [{ messageId: "fallback" }] },
        { code: "const label = record.label ?? \"Unknown\";", options: [{ mapper: true }], errors: [{ messageId: "fallback" }] },
        { code: "function show({ currency = \"EUR\" }) { return currency; }", errors: [{ messageId: "fallback" }] },
    ],
});

tester.run("no-fixed-day", rules["no-fixed-day"], {
    valid: ["const today = clock.today();", "const label = \"12 items\";"],
    invalid: [
        { code: "const due = \"12 Mar 2026\";", errors: [{ messageId: "day" }] },
        { code: "const due = \"2026-03-12\";", errors: [{ messageId: "day" }] },
        { code: "const due = new Date(2026, 2, 12);", errors: [{ messageId: "day" }] },
        { code: "const due = Date.UTC(2026, 2, 12);", errors: [{ messageId: "day" }] },
    ],
});

tester.run("no-fixture-reference", rules["no-fixture-reference"], {
    valid: ["const id = route.params.id;", "const kind = \"refund\";"],
    invalid: [
        { code: "const id = \"01JF8ZQ3K4M5N6P7Q8R9S0T1V2\";", errors: [{ messageId: "reference" }] },
        { code: "const id = \"3f2504e0-4f89-41d3-9a0c-0305e82c3301\";", errors: [{ messageId: "reference" }] },
        { code: "const id = \"C-10042\";", options: [{ patterns: ["^C-\\d{5}$"] }], errors: [{ messageId: "reference" }] },
    ],
});

tester.run("no-outside-link (script)", rules["no-outside-link"], {
    valid: [
        "navigateTo(\"/sign-in\", { external: true });",
        "const to = { href: \"/customers\" };",
    ],
    invalid: [
        { code: "const link = { href: \"https://example.com\" };", errors: [{ messageId: "outside" }] },
        { code: "window.open(url, \"_blank\", \"noopener\");", errors: [{ messageId: "outside" }] },
        { code: "const mail = \"mailto:help@example.com\";", errors: [{ messageId: "outside" }] },
    ],
});

vueTester.run("no-outside-link (template)", rules["no-outside-link"], {
    valid: ["<template><NuxtLink to=\"/customers\">Customers</NuxtLink></template>"],
    invalid: [
        { code: "<template><a href=\"https://example.com\">Help</a></template>", errors: [{ messageId: "outside" }] },
        { code: "<template><NuxtLink to=\"/x\" target=\"_blank\">X</NuxtLink></template>", errors: [{ messageId: "outside" }] },
    ],
});

vueTester.run("no-nested-calls (template)", rules["no-nested-calls"], {
    valid: ["<template><button @click=\"open(row)\">Open</button></template>"],
    invalid: [{ code: "<template><button @click=\"open(find(row))\">Open</button></template>", errors: [{ messageId: "nested" }] }],
});

tester.run("layers-presentational-calls", rules["layers-presentational-calls"], {
    valid: [{ code: "const shown = props.rows;", options: [lintParts.stateCalls] }],
    invalid: [
        { code: "const route = useRoute();", options: [lintParts.stateCalls], errors: 1 },
        { code: "const store = useSessionStore();", options: [lintParts.stateCalls], errors: 1 },
    ],
});

tester.run("layers-swallowed", rules["layers-swallowed"], {
    valid: [{ code: "read().catch((error) => show(error));", options: lintParts.swallowed }],
    invalid: [
        { code: "read().catch(() => []);", options: lintParts.swallowed, errors: 1 },
        { code: "read().catch(() => undefined);", options: lintParts.swallowed, errors: 1 },
    ],
});

tester.run("layers-module-state", rules["layers-module-state"], {
    valid: [{ code: "const limit = 3;", options: lintParts.moduleState }],
    invalid: [
        { code: "let count = 0;", options: lintParts.moduleState, errors: 1 },
        { code: "const seen = new Map();", options: lintParts.moduleState, errors: 1 },
    ],
});

tester.run("layers-storage", rules["layers-storage"], {
    valid: [{ code: "const saved = storage.read(\"tab\");", options: lintParts.storage }],
    invalid: [{ code: "localStorage.setItem(\"tab\", tab);", options: lintParts.storage, errors: 1 }],
});

tester.run("no-role-compare", rules["no-role-compare"], {
    valid: [
        { code: "if (can(\"refunds.approve\")) { show(); }", options: lintParts.roleCompare },
        { code: "if (tab === \"admin\") { show(); }", options: lintParts.roleCompare },
    ],
    invalid: [
        { code: "if (person.role === \"admin\") { show(); }", options: lintParts.roleCompare, errors: 1 },
        { code: "switch (role) { case \"finance\": show(); }", options: lintParts.roleCompare, errors: 1 },
        { code: "if ([\"admin\", \"support\"].includes(person.role)) { show(); }", options: lintParts.roleCompare, errors: 1 },
    ],
});

vueTester.run("no-role-compare-template", rules["no-role-compare-template"], {
    valid: [{ code: "<template><p v-if=\"can('refunds.approve')\">Approve</p></template>", options: lintParts.roleCompare }],
    invalid: [{ code: "<template><p v-if=\"person.role === 'admin'\">Approve</p></template>", options: lintParts.roleCompare, errors: 1 }],
});

tester.run("layers-presentational-imports", rules["layers-presentational-imports"], {
    valid: [
        { code: "import type { Row } from \"~/queries/customers\";", options: [{ patterns: [lintParts.dataLayers] }], languageOptions: { parser: typescriptParser } },
        { code: "import AppButton from \"~/components/ui/actions/AppButton.vue\";", options: [{ patterns: [lintParts.dataLayers] }] },
    ],
    invalid: [
        { code: "import { useCustomersQueries } from \"~/queries/customers\";", options: [{ patterns: [lintParts.dataLayers] }], errors: 1 },
        { code: "import { useSessionStore } from \"~/stores/session\";", options: [{ patterns: [lintParts.dataLayers] }], errors: 1 },
    ],
});

vueTester.run("layers-presentational-template-calls", rules["layers-presentational-template-calls"], {
    valid: [{ code: "<template><button @click=\"emit('open')\">Open</button></template>", options: [lintParts.stateCalls] }],
    invalid: [{ code: "<template><button @click=\"navigateTo('/customers')\">Open</button></template>", options: [lintParts.stateCalls], errors: 1 }],
});

tester.run("layers-client-imports", rules["layers-client-imports"], {
    valid: [{ code: "import { useCustomersQueries } from \"~/queries/customers\";", options: [{ patterns: [lintParts.clientImports] }] }],
    invalid: [{ code: "import { client } from \"~/api/client\";", options: [{ patterns: [lintParts.clientImports] }], errors: 1 }],
});

tester.run("layers-queries-imports", rules["layers-queries-imports"], {
    valid: [{ code: "import { client } from \"~/api/client\";", options: [{ patterns: [lintParts.queriesImports] }] }],
    invalid: [
        { code: "import { moneyShown } from \"#shared/format/money-shown\";", options: [{ patterns: [lintParts.queriesImports] }], errors: 1 },
        { code: "import CustomerRow from \"~/features/customers/CustomerRow.vue\";", options: [{ patterns: [lintParts.queriesImports] }], errors: 1 },
    ],
});

vueTester.run("layers-static-styles", rules["layers-static-styles"], {
    valid: ["<template><div :class=\"tone\">Paid</div></template>"],
    invalid: [{ code: "<template><div style=\"color: red\">Paid</div></template>", errors: 1 }],
});

tester.run("max-params", rules["max-params"], {
    valid: [{ code: "function read(id, page, size) { return [id, page, size]; }", options: [3] }],
    invalid: [{ code: "function read(id, page, size, sort) { return [id, page, size, sort]; }", options: [3], errors: 1 }],
});

describe("standardsEslint", () => {
    it("tests every rule the standards plugin has", () => {
        const source = readFileSync(fileURLToPath(import.meta.url), "utf8");
        const untested = Object.keys(rules).filter((name) => !source.includes(`.run("${name}`));

        assert.deepEqual(untested, []);
    });

    it("names only rules the standards plugin has", () => {
        const configs = standardsEslint({ designSystem: { name: "Kit", tokenPrefix: "kit-" }, owner: "Owner" });
        const named = configs.flatMap((config) => Object.keys(config.rules ?? {}));
        const ours = named.filter((name) => name.startsWith("standards/"));
        const missing = ours.filter((name) => !(name.slice("standards/".length) in rules));

        assert.deepEqual(missing, []);
        assert.ok(ours.length >= 20);
    });

    it("leaves out the files the config allows to leave the app", () => {
        const configs = standardsEslint({ outsideLinks: [{ file: "app/features/help/HelpPage.vue", why: "help centre" }] });
        const outside = configs.find((config) => config.name === "standards/outside-links");

        assert.ok(outside?.ignores?.includes("app/features/help/HelpPage.vue"));
    });

    it("lets shared/format/ format, and nowhere else in the browser or shared code", () => {
        const configs = standardsEslint({});
        const messagesOf = (name) => {
            const found = configs.find((config) => config.name === name);
            const [, ...selectors] = found?.rules?.["no-restricted-syntax"] ?? [];

            return selectors.map((selector) => selector.message);
        };

        assert.ok(messagesOf("standards/browser-and-shared").some((message) => message.startsWith("CMP-16")));
        assert.ok(!messagesOf("standards/format").some((message) => message.startsWith("CMP-16")));
    });
});

describe("standardsStylelint", () => {
    const config = standardsStylelint({ designSystem: { name: "Kit", tokenPrefix: "kit-" }, owner: "Owner" });

    /** @returns The rules a stylesheet breaks. */
    async function broken(code) {
        const result = await stylelint.lint({ code, config, codeFilename: "app/features/x/x.scss" });
        const warnings = result.results[0]?.warnings ?? [];

        return warnings.map((warning) => warning.rule);
    }

    it("refuses a hex colour, pixel spacing, !important, @extend and a bare font size", async () => {
        const found = await broken(".card {\n    color: #fff;\n    padding: 16px;\n}\n");
        const more = await broken(".card {\n    font-size: 14px;\n    margin: var(--kit-space-2) !important;\n}\n");

        assert.ok(found.includes("color-no-hex"));
        assert.ok(found.includes("declaration-property-unit-disallowed-list"));
        assert.ok(more.includes("standards/type-scale"));
        assert.ok(more.includes("declaration-no-important"));
    });

    it("accepts the design system's tokens", async () => {
        const found = await broken(".card {\n    color: var(--kit-text-strong);\n    font: var(--kit-font-body);\n    padding: var(--kit-space-4);\n}\n");

        assert.deepEqual(found, []);
    });

    it("refuses a duration that isn't a motion token, and a theme selector", async () => {
        const found = await broken("[data-theme=\"dark\"] .card {\n    transition: opacity 200ms;\n}\n");

        assert.ok(found.includes("declaration-property-unit-disallowed-list"));
        assert.ok(found.includes("selector-disallowed-list"));
    });
});

describe("standardsStylelint for a built system", () => {
    const given = {
        owner: "Owner",
        designSystem: {
            name: "Kit",
            origin: "built",
            tokenPrefix: "kit-",
            modes: { density: { attribute: "data-density" }, motion: { attribute: "data-motion", media: { reduced: "(prefers-reduced-motion: reduce)" } } },
        },
    };

    /** @returns The rules a stylesheet breaks, under a config. */
    async function broken(code, config = standardsStylelint(given), codeFilename = "app/components/ui/AppCard.vue") {
        const result = await stylelint.lint({ code: `<style lang="scss" scoped>\n${code}</style>\n`, config, codeFilename });

        return (result.results[0]?.warnings ?? []).map((warning) => warning.rule);
    }

    it("accepts semantic and component tokens, a typography token and its tracking, in a UI part too", async () => {
        const code = ".card {\n    box-shadow: var(--kit-shadow-raised);\n    font: var(--kit-typography-body);\n    letter-spacing: var(--kit-typography-body-letter-spacing);\n    padding: var(--kit-space-inset-card);\n    transition-timing-function: var(--kit-easing-enter);\n    z-index: var(--kit-z-overlay);\n}\n";

        assert.deepEqual(await broken(code), []);
    });

    it("refuses a primitive, a font token that isn't typography, and literal layers, shadows and easings", async () => {
        const found = await broken(".card {\n    background: var(--kit-primitive-color-blue-600);\n    box-shadow: 0 1px 2px black;\n    font: var(--kit-font-body);\n    transition-timing-function: cubic-bezier(0.2, 0, 0, 1);\n    z-index: 10;\n}\n");

        assert.ok(found.includes("declaration-property-value-disallowed-list"));
        assert.ok(found.includes("declaration-property-value-allowed-list"));
        assert.ok(found.includes("function-disallowed-list"));
    });

    it("refuses a colour function and a mode's own selector or media query", async () => {
        const found = await broken("[data-density=\"compact\"] .card {\n    color: oklch(0.5 0.1 30);\n}\n\n@media (prefers-reduced-motion: reduce) {\n    .card {\n        opacity: 1;\n    }\n}\n");

        assert.ok(found.includes("function-disallowed-list"));
        assert.ok(found.includes("selector-disallowed-list"));
        assert.ok(found.includes("media-feature-name-disallowed-list"));
    });

    it("refuses a physical side where right-to-left is in the brief, and only there", async () => {
        const code = ".card {\n    margin-left: var(--kit-space-gap-item);\n    text-align: left;\n}\n";
        const rtl = standardsStylelint({ ...given, copy: { rtl: true } });

        assert.deepEqual(await broken(code), []);
        assert.ok((await broken(code, rtl)).includes("property-disallowed-list"));
        assert.ok((await broken(code, rtl)).includes("declaration-property-value-disallowed-list"));
    });

    it("refuses a tag selector in a part, which only the base stylesheet styles", async () => {
        const found = await broken(".card {\n    color: var(--kit-color-text-body);\n\n    th {\n        padding: var(--kit-space-gap-item);\n    }\n}\n");

        assert.ok(found.includes("selector-max-type"));
        assert.deepEqual(await broken(".card__cell {\n    padding: var(--kit-space-gap-item);\n}\n"), []);
    });

    it("leaves a font face's descriptors alone, and holds the same properties in a rule to the scale", async () => {
        const face = "@font-face {\n    font-display: swap;\n    font-family: \"Body Text\";\n    font-weight: 400;\n    src: url(\"/fonts/text.woff2\") format(\"woff2\");\n}\n";
        const result = await stylelint.lint({ code: face, config: standardsStylelint(given), codeFilename: "app/assets/fonts.css" });
        const rule = await broken(".card {\n    font-weight: 700;\n}\n");

        assert.deepEqual((result.results[0]?.warnings ?? []).map((warning) => warning.rule), []);
        assert.ok(rule.includes("standards/type-scale"));
    });

    it("leaves the generated tokens alone", async () => {
        const result = await stylelint.lint({ code: ":root {\n    --kit-a: #fff;\n}\n", config: standardsStylelint(given), codeFilename: "app/assets/generated/tokens.css" });

        assert.equal(result.results[0]?.warnings.length ?? 0, 0);
    });
});
