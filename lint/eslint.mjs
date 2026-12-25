// @ts-check

/*
 * The standard's ESLint configuration (STY-1, LAY-7, CMP-2, CMP-15, CMP-19), composed with Nuxt's in the project's
 * eslint.config.mjs:
 *
 *     import withNuxt from "./.nuxt/eslint.config.mjs";
 *     import { standardsEslint } from "./.standards/lint/eslint.mjs";
 *     import config from "./standards.config.mjs";
 *
 *     export default withNuxt(...standardsEslint(config));
 *
 * Each restriction's message says why, so the message teaches the rule.
 */
import stylistic from "@stylistic/eslint-plugin";

import { withDefaults } from "../tools/config.mjs";
import { standardsPlugin } from "./rules/index.mjs";

const testFiles = "**/*.{test,spec}.{ts,mts,mjs}";
const storyFiles = "**/*.stories.ts";

/** Alias patterns use `regex`: in gitignore-style patterns a leading # starts a comment. */
const imports = {
    parent: { regex: "^\\.\\./", message: "LAY-7: use an alias (~/, #shared/, #server/) rather than ../." },
    server: { regex: "^#server(/|$)|(^|/)server/", message: "LAY-7: browser and shared code never import server code." },
    contracts: {
        regex: "^#contracts(/|$)",
        message: "SRV-4: only adapters (server/adapters/) and the mock use an upstream's generated contract.",
    },
    clients: {
        regex: "^(openapi-fetch|axios|got|node-fetch)(/|$)",
        message: "SRV-4: only adapters (server/adapters/) talk to other systems.",
    },
    mocks: {
        regex: "^#mocks?(/|$)|(^|/)mocks/",
        message: "MCK-2: app code never imports the mock; nuxt.config.ts mounts it only in development and staging.",
    },
    app: {
        regex: "^#server(/|$)|^~/|^~~/(server|app|design)(/|$)|(^|/)(server|app|design)/",
        message: "MCK-3: the mock imports nothing from the app; both share only #shared and #contracts.",
    },
    designs: {
        regex: "(^|/)design/",
        message: "DSN-3: the app never imports design/; designs import the app.",
    },
};

/** @returns {["error", { patterns: object[] }]} A no-restricted-imports setting of these patterns. */
function restrictImports(...patterns) {
    return ["error", { patterns }];
}

const everywhere = [
    { selector: "TSEnumDeclaration", message: "STY-2: use a union of string literals, not an enum." },
    {
        selector: "NewExpression[callee.name=/^(Error|TypeError|RangeError)$/]",
        message: "ERR-2: throw AppError through its factories (errors.*).",
    },
    { selector: "CallExpression[callee.name='createError']", message: "ERR-2: throw AppError through its factories (errors.*)." },
    {
        selector: "CallExpression[callee.object.name='window'][callee.property.name='open']:not([arguments.2.value=/noopener/])",
        message: "SEC-11: window.open passes 'noopener' as its third argument.",
    },
];

const browserAndShared = [
    {
        selector: "NewExpression[callee.object.name='Intl'][callee.property.name=/^(NumberFormat|DateTimeFormat)$/]",
        message: "CMP-16: format through shared/format/, never inline.",
    },
    { selector: "CallExpression[callee.property.name=/^toLocale(String|DateString|TimeString)$/]", message: "CMP-16: format through shared/format/." },
    { selector: "Literal[value=/^[a-z]{2}-[A-Z]{2}$/]", message: "CMP-16: don't hard-code a locale; format through shared/format/." },
];

const appOnly = [
    {
        selector: "CallExpression:matches([callee.name=/^(\\$fetch|useFetch|useAsyncData|useLazyFetch|useLazyAsyncData)$/], [callee.object.name='$fetch'])",
        message: "DAT-1: read and write through the area's queries (app/queries/), which use the one client.",
    },
];

const serverOnly = [
    { selector: "CallExpression[callee.name='useRuntimeConfig']", message: "LAY-11: read settings through the validated config helper." },
    { selector: "MemberExpression[object.name='process'][property.name='env']", message: "SEC-9: settings come from runtime config, never process.env." },
];

/** What a component below the features never imports: data, state, the client, a feature. */
const dataLayers = {
    regex: "^(~/(api|queries|stores|features)/|#shared/api/)",
    allowTypeImports: true,
    message: "CMP-2: a UI, pattern or shell component takes data as props and sends events; a feature or page reads state.",
};

/** What a component below the features never calls: the router, state, reads and writes. */
const stateCalls = {
    selector: "CallExpression[callee.name=/^(useQuery|useMutation|useQueryCache|useRoute|useRouter|navigateTo|use[A-Z]\\w*Store|use[A-Z]\\w*Queries)$/]",
    message: "CMP-2: a component below the features doesn't read state or move the router; its feature or page does.",
};

/** What only app/queries/ and app/stores/ import: the client and the contracts as values. */
const clientImports = {
    regex: "^(~/api/|#shared/api/upstream/)",
    allowTypeImports: true,
    message: "DAT-1: data comes through app/queries/: import the area's read or write.",
};

/** What app/queries/ never imports: anything that draws or words an answer. */
const queriesImports = {
    regex: "^(~/(components|features|composables|layouts|pages)/|#shared/format)",
    message: "DAT-2: app/queries calls the server and keeps the answer; the page turns it into words.",
};

const moduleState = [
    {
        selector: "Program > VariableDeclaration[kind='let'], Program > ExportNamedDeclaration > VariableDeclaration[kind='let']",
        message: "CMP-11: no module-level state: on the server it's shared by every request. Use a store.",
    },
    {
        selector: "Program > VariableDeclaration > VariableDeclarator > NewExpression[callee.name=/^(Map|Set|WeakMap|WeakSet)$/]",
        message: "CMP-11: no module-level state: on the server it's shared by every request. Use a store.",
    },
];

const storage = [
    { selector: "MemberExpression[object.name=/^(localStorage|sessionStorage)$/]", message: "DAT-10: browser storage goes through app/utils/storage.ts." },
    { selector: "CallExpression[callee.name='useCookie']", message: "DAT-10: cookies go through app/utils/storage.ts." },
];

const swallowedMessage = "ERR-4: don't turn a failure into an empty answer: let it reach the screen.";
const swallowed = [
    "CallExpression[callee.property.name='catch'] > ArrowFunctionExpression[params.length=0][body.type='Identifier'][body.name='undefined']",
    "CallExpression[callee.property.name='catch'] > ArrowFunctionExpression[params.length=0][body.type='Literal']",
    "CallExpression[callee.property.name='catch'] > ArrowFunctionExpression[params.length=0][body.type='ArrayExpression'][body.elements.length=0]",
    "CallExpression[callee.property.name='catch'] > Identifier[name=/^(none|nothing|empty)$/]",
].map((selector) => ({ selector, message: swallowedMessage }));

/** A name that holds a role: `role`, `roleId`, `person.role`, `userRole`. */
const roleName = "/^role(Id|Name|Key)?$|Role(Id|Name|Key)?$/";
const roleMessage = "SEC-1: ask can(permission). Where the role itself is the subject, compare through the one map of roles.";
const roleCompare = [
    {
        selector: `BinaryExpression[operator=/^[!=]==?$/]:matches([left.name=${roleName}], [left.property.name=${roleName}], [right.name=${roleName}], [right.property.name=${roleName}]) > Literal`,
        message: roleMessage,
    },
    {
        selector: `SwitchStatement:matches([discriminant.name=${roleName}], [discriminant.property.name=${roleName}]) > SwitchCase > Literal.test`,
        message: roleMessage,
    },
    {
        selector: `CallExpression[callee.property.name='includes']:matches([arguments.0.name=${roleName}], [arguments.0.property.name=${roleName}]) > MemberExpression > ArrayExpression[elements.0.type='Literal']`,
        message: roleMessage,
    },
];

const formatting = stylistic.configs.customize({
    indent: 4,
    quotes: "double",
    semi: true,
    commaDangle: "always-multiline",
    braceStyle: "1tbs",
    arrowParens: true,
    quoteProps: "as-needed",
});

const inlineElements = [
    "a abbr audio b bdi bdo canvas cite code data del dfn em i iframe ins kbd label map mark noscript object output",
    "picture q ruby s samp small span strong sub sup svg time u var video",
].join(" ").split(" ");
const contentOnTagLine = ["pre", "textarea", "router-link", "RouterLink", "nuxt-link", "NuxtLink", ...inlineElements];

/** @type {import("eslint").Linter.Config} */
const templateFormatting = {
    name: "standards/template-formatting",
    files: ["**/*.vue"],
    rules: {
        "vue/array-bracket-spacing": ["error", "never"],
        "vue/arrow-spacing": ["error", { after: true, before: true }],
        "vue/block-spacing": ["error", "always"],
        "vue/block-tag-newline": ["error", { multiline: "always", singleline: "always" }],
        "vue/brace-style": ["error", "1tbs", { allowSingleLine: false }],
        "vue/comma-dangle": ["error", "always-multiline"],
        "vue/comma-spacing": ["error", { after: true, before: false }],
        "vue/html-closing-bracket-newline": "error",
        "vue/html-closing-bracket-spacing": "error",
        "vue/html-quotes": ["error", "double"],
        "vue/key-spacing": ["error", { afterColon: true, beforeColon: false }],
        "vue/keyword-spacing": ["error", { after: true, before: true }],
        "vue/multiline-html-element-content-newline": ["error", {
            ignoreWhenEmpty: true,
            ignores: contentOnTagLine,
            allowEmptyLines: false,
        }],
        "vue/mustache-interpolation-spacing": "error",
        "vue/no-multi-spaces": "error",
        "vue/no-spaces-around-equal-signs-in-attribute": "error",
        "vue/object-curly-spacing": ["error", "always"],
        "vue/operator-linebreak": ["error", "before"],
        "vue/singleline-html-element-content-newline": ["error", {
            ignoreWhenNoAttributes: true,
            ignoreWhenEmpty: true,
            ignores: contentOnTagLine,
        }],
        "vue/space-in-parens": ["error", "never"],
        "vue/template-curly-spacing": "error",
        "vue/v-bind-style": ["error", "shorthand"],
        "vue/attribute-hyphenation": ["error", "always"],
        "vue/no-restricted-syntax": ["error", {
            selector: "VAttribute[directive=true][key.name.name='on'] > VExpressionContainer > :matches(ArrowFunctionExpression, FunctionExpression)[params.length<2]",
            message: "CMP-10: write the handler as a method's name or an inline call (open('rule', $event)), not an arrow.",
        }],
        "vue/prefer-true-attribute-shorthand": "error",
    },
};

/**
 * @param {Partial<import("../tools/config.mjs").defaults>} given The project's standards.config.mjs.
 * @returns {import("eslint").Linter.Config[]} The standard's flat configs, for Nuxt's withNuxt.
 */
export function standardsEslint(given = {}) {
    const config = withDefaults(given);
    const plugins = { standards: standardsPlugin };
    const fixtures = config.lint?.fixtureReferences ?? [];
    const inventedWords = config.lint?.inventedWords ?? [];
    const source = config.designSystem.source.replace(/\/$/u, "");

    return [
        {
            name: "standards/ignores",
            ignores: [
                ".standards/**",
                ".cache/**",
                "temp/**",
                `${source}/**`,
                "**/generated/**",
                "shared/api/upstream/**",
                "design/explorations/concepts/**",
            ],
        },
        formatting,
        templateFormatting,
        {
            name: "standards/house-style",
            rules: {
                "@stylistic/array-element-newline": ["error", "consistent"],
                "@stylistic/indent": ["error", 4],
                "@stylistic/eol-last": ["error", "never"],
                "@stylistic/function-call-spacing": ["error", "never"],
                "@stylistic/function-call-argument-newline": ["error", "consistent"],
                "@stylistic/member-delimiter-style": ["error", {
                    multiline: { delimiter: "semi", requireLast: true },
                    singleline: { delimiter: "semi", requireLast: false },
                    multilineDetection: "brackets",
                }],
                "@stylistic/one-var-declaration-per-line": ["error", "always"],
                "@stylistic/space-before-function-paren": ["error", {
                    anonymous: "always",
                    named: "never",
                    asyncArrow: "always",
                    catch: "always",
                }],
                "@stylistic/max-len": ["error", {
                    code: 120,
                    ignoreUrls: true,
                    ignoreStrings: true,
                    ignoreTemplateLiterals: true,
                    ignoreRegExpLiterals: true,
                    ignoreComments: false,
                }],
                "@stylistic/padding-line-between-statements": ["error",
                    { blankLine: "always", prev: "*", next: "return" },
                    { blankLine: "always", prev: ["const", "let"], next: "*" },
                    { blankLine: "any", prev: ["const", "let"], next: ["const", "let"] },
                    { blankLine: "always", prev: "*", next: ["if", "for", "while", "try", "function"] },
                    { blankLine: "always", prev: ["if", "for", "while", "try", "function"], next: "*" },
                ],
                "@stylistic/object-curly-newline": ["error", { multiline: true, consistent: true }],
                "@stylistic/object-property-newline": ["error", { allowAllPropertiesOnSameLine: true }],
                curly: ["error", "all"],
                "func-style": ["error", "declaration", { allowTypeAnnotation: true }],
                "prefer-arrow-callback": "error",
                "no-console": ["error", { allow: ["warn", "error"] }],
                "no-empty": ["error", { allowEmptyCatch: false }],
                "no-throw-literal": "error",
                "no-warning-comments": ["error", { terms: ["todo", "fixme", "xxx"], location: "start" }],
                "no-restricted-syntax": ["error", ...everywhere],
                "no-restricted-imports": restrictImports(imports.parent),
            },
        },
        {
            name: "standards/readable-code",
            files: ["**/*.{ts,mts,vue,mjs}"],
            plugins,
            rules: {
                "standards/no-nested-calls": "error",
                "standards/object-per-line": "error",
                "standards/chain-per-line": "error",
                "standards/one-line-signature": "error",
                "standards/no-process-comments": "error",
                "standards/max-params": ["error", 3],
            },
        },
        {
            name: "standards/stories-and-tests",
            files: [storyFiles, testFiles, "design/**"],
            rules: { "standards/no-nested-calls": "off" },
        },
        {
            name: "standards/typescript",
            files: ["**/*.ts", "**/*.vue"],
            rules: {
                "@typescript-eslint/consistent-type-definitions": ["error", "type"],
                "@typescript-eslint/consistent-type-imports": ["error", { prefer: "type-imports" }],
                "@typescript-eslint/no-explicit-any": "error",
                "@typescript-eslint/no-non-null-assertion": "error",
            },
        },
        {
            name: "standards/vue",
            files: ["**/*.vue"],
            rules: {
                "vue/block-order": ["error", { order: ["template", "script", "style"] }],
                "vue/padding-line-between-blocks": ["error", "always"],
                "vue/html-indent": ["error", 4, {
                    attribute: 1,
                    baseIndent: 1,
                    closeBracket: 0,
                    alignAttributesVertically: false,
                }],
                "vue/max-attributes-per-line": ["error", { singleline: 1, multiline: 1 }],
                "vue/attributes-order": "error",
                "vue/component-api-style": ["error", ["script-setup"]],
                "vue/define-props-declaration": ["error", "type-based"],
                "vue/define-emits-declaration": ["error", "type-literal"],
                "vue/define-macros-order": ["error", { order: ["defineProps", "defineEmits", "defineModel", "defineSlots"] }],
                "vue/block-lang": ["error", { script: { lang: "ts" }, style: { lang: "scss" } }],
                "vue/enforce-style-attribute": ["error", { allow: ["scoped"] }],
                "vue/component-name-in-template-casing": ["error", "PascalCase"],
                "vue/no-v-html": "error",
                "vue/no-mutating-props": "error",
                "vue/require-v-for-key": "error",
                "vue/no-use-v-if-with-v-for": "error",
                "vue/require-default-prop": "off",
            },
        },
        {
            name: "standards/browser-and-shared",
            files: ["app/**", "shared/**"],
            rules: {
                "no-restricted-syntax": ["error", ...everywhere, ...browserAndShared],
                "no-restricted-imports": restrictImports(imports.parent, imports.server, imports.contracts, imports.clients, imports.mocks, imports.designs),
            },
        },
        {
            // The one place values are formatted (CMP-16).
            name: "standards/format",
            files: ["shared/format/**"],
            rules: { "no-restricted-syntax": ["error", ...everywhere] },
        },
        {
            name: "standards/app",
            files: ["app/**"],
            ignores: ["app/api/**"],
            rules: { "no-restricted-syntax": ["error", ...everywhere, ...browserAndShared, ...appOnly] },
        },
        {
            name: "standards/server",
            files: ["server/**"],
            ignores: ["server/utils/config.ts", testFiles],
            rules: {
                "no-restricted-syntax": ["error", ...everywhere, ...serverOnly],
                "no-restricted-imports": restrictImports(imports.parent, imports.contracts, imports.clients, imports.mocks, imports.designs),
            },
        },
        {
            name: "standards/adapters",
            files: ["server/adapters/**"],
            rules: { "no-restricted-imports": restrictImports(imports.parent, imports.mocks, imports.designs) },
        },
        {
            name: "standards/mocks",
            files: ["mocks/**"],
            rules: { "no-restricted-imports": restrictImports(imports.app) },
        },
        {
            name: "standards/design",
            files: ["design/**", ".storybook/**"],
            rules: { "no-restricted-imports": restrictImports(imports.server, imports.contracts, imports.clients, imports.mocks) },
        },
        {
            name: "standards/source-values",
            files: ["app/**/*.{vue,ts}", "shared/**/*.ts"],
            ignores: [storyFiles, testFiles, "shared/clock.ts", "shared/format/**", "app/components/ui/**"],
            plugins,
            rules: {
                "standards/no-minor-unit-math": "error",
                "standards/no-invented-fallback": ["error", { words: inventedWords }],
                "standards/no-fixed-day": "error",
                "standards/no-fixture-reference": ["error", { patterns: fixtures }],
            },
        },
        {
            name: "standards/outside-links",
            files: ["app/**/*.{vue,ts}"],
            ignores: [storyFiles, testFiles, "app/components/**", ...config.outsideLinks.map((entry) => (typeof entry === "string" ? entry : entry.file))],
            plugins,
            rules: { "standards/no-outside-link": "error" },
        },
        {
            name: "standards/layers-presentational",
            files: ["app/components/**/*.{ts,vue}"],
            ignores: [testFiles, storyFiles],
            plugins,
            rules: {
                "standards/layers-presentational-imports": ["error", { patterns: [dataLayers] }],
                "standards/layers-presentational-calls": ["error", stateCalls],
                "standards/layers-presentational-template-calls": ["error", stateCalls],
            },
        },
        {
            name: "standards/layers-client",
            files: ["app/features/**/*.{ts,vue}", "app/pages/**/*.vue", "app/components/**/*.{ts,vue}"],
            ignores: [testFiles, storyFiles],
            plugins,
            rules: { "standards/layers-client-imports": ["error", { patterns: [clientImports] }] },
        },
        {
            name: "standards/layers-queries",
            files: ["app/queries/**/*.ts"],
            ignores: [testFiles],
            plugins,
            rules: { "standards/layers-queries-imports": ["error", { patterns: [queriesImports] }] },
        },
        {
            name: "standards/layers-module-state",
            files: ["app/**/*.ts", "shared/**/*.ts", "server/**/*.ts"],
            ignores: [testFiles, "**/generated/**"],
            plugins,
            rules: { "standards/layers-module-state": ["error", ...moduleState] },
        },
        {
            name: "standards/layers-storage",
            files: ["app/**/*.{ts,vue}"],
            ignores: [testFiles, "app/utils/storage.ts"],
            plugins,
            rules: { "standards/layers-storage": ["error", ...storage] },
        },
        {
            name: "standards/layers-swallowed",
            files: ["app/**/*.{ts,vue}", "shared/**/*.ts", "server/**/*.ts"],
            ignores: [testFiles],
            plugins,
            rules: { "standards/layers-swallowed": ["error", ...swallowed] },
        },
        {
            name: "standards/layers-static-styles",
            files: ["app/**/*.vue"],
            plugins,
            rules: { "standards/layers-static-styles": "error" },
        },
        {
            name: "standards/no-role-compare",
            files: ["app/**/*.{ts,vue}", "shared/**/*.ts"],
            ignores: [testFiles, "shared/access/roles.ts"],
            plugins,
            rules: {
                "standards/no-role-compare": ["error", ...roleCompare],
                "standards/no-role-compare-template": ["error", ...roleCompare],
            },
        },
    ];
}

export const lintParts = {
    stateCalls,
    roleCompare,
    swallowed,
    moduleState,
    storage,
    dataLayers,
    queriesImports,
    clientImports,
};
