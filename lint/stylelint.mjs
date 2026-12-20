// @ts-check

/*
 * The standard's Stylelint configuration (DSN-7, DSN-8, DSN-11, CMP-17): scoped SCSS on the design system's tokens
 * only. In the project's stylelint.config.mjs:
 *
 *     import { standardsStylelint } from "./.standards/lint/stylelint.mjs";
 *     import config from "./standards.config.mjs";
 *
 *     export default standardsStylelint(config);
 */
import { withDefaults } from "../tools/config.mjs";

/** @returns {string} A string escaped for a regular expression. */
function escaped(text) {
    return text.replaceAll(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

/**
 * @param {Partial<import("../tools/config.mjs").defaults>} given The project's standards.config.mjs.
 * @returns {import("stylelint").Config} The project's Stylelint config.
 */
export function standardsStylelint(given = {}) {
    const config = withDefaults(given);
    const token = escaped(config.designSystem.tokenPrefix);
    const source = config.designSystem.source.replace(/\/$/u, "");
    const scaleTokens = config.typeScale.tokens.map((name) => escaped(name));
    const fontValue = scaleTokens.length === 0
        ? `/^var\\(--${token}font-[a-z0-9-]+\\)$/`
        : `/^var\\(--(${scaleTokens.join("|")})\\)$/`;
    const scaleMessage = "DSN-11: a font is one of the type scale's tokens (standards.config.mjs, typeScale.tokens); where "
        + "the design system's own part draws another, say so in a stylelint-disable-next-line comment naming the part.";

    return {
        extends: ["stylelint-config-standard-scss"],
        plugins: ["@stylistic/stylelint-plugin", "stylelint-order"],
        overrides: [
            { files: ["**/*.vue"], customSyntax: "postcss-html" },
            {
                // The roles file is the one place a theme is written (DSN-8): its light and dark blocks.
                files: [config.themeRoles.file],
                rules: {
                    "selector-disallowed-list": null,
                    "media-feature-name-disallowed-list": null,
                },
            },
            {
                files: ["app/components/ui/**"],
                rules: {
                    "property-disallowed-list": null,
                    "declaration-property-value-allowed-list": null,
                },
            },
        ],
        ignoreFiles: ["node_modules/**", ".nuxt/**", ".output/**", ".standards/**", `${source}/**`, "design/explorations/concepts/**"],
        rules: {
            "@stylistic/indentation": 4,
            "@stylistic/string-quotes": "double",
            "@stylistic/declaration-block-trailing-semicolon": "always",
            "order/properties-alphabetical-order": true,
            "color-no-hex": true,
            "color-named": "never",
            "function-disallowed-list": [["rgb", "rgba", "hsl", "hsla"], { message: "DSN-7: colours come from the design system's tokens." }],
            "declaration-no-important": true,
            "at-rule-disallowed-list": [["extend"], { message: "DSN-7: don't @extend; ask the design system for a variant." }],
            "selector-pseudo-class-disallowed-list": [["deep", "global"], { message: "DSN-7: don't reach into other components' styles." }],
            "selector-disallowed-list": [["/data-theme/", "/\\.dark\\b/", "/\\.light\\b/"], { message: "DSN-7: themes come from the tokens; never write theme selectors." }],
            "media-feature-name-disallowed-list": [["prefers-color-scheme"], { message: "DSN-7: themes come from the tokens." }],
            "selector-max-id": 0,
            "max-nesting-depth": 3,
            "selector-class-pattern": [
                "^[a-z][a-z0-9]*(-[a-z0-9]+)*(__[a-z0-9]+(-[a-z0-9]+)*)?(--[a-z0-9]+(-[a-z0-9]+)*)?$",
                { message: "Use block__element--modifier, the block named after the component." },
            ],
            "property-disallowed-list": [["font-size", "line-height", "font-weight", "font-family"], { message: scaleMessage }],
            "declaration-property-value-allowed-list": [{ font: [fontValue, "inherit"] }, { message: scaleMessage }],
            "declaration-property-unit-disallowed-list": [
                {
                    "/^(margin|padding|gap|row-gap|column-gap|inset|top|right|bottom|left)/": ["px", "rem", "em"],
                    "/^(transition|transition-duration|transition-delay|animation|animation-duration|animation-delay)$/": ["ms", "s"],
                },
                {
                    message: (/** @type {string} */ property) => (/^(transition|animation)/u.test(property)
                        ? "CMP-17: durations come from the motion tokens, which reduced motion sets to 0."
                        : "DSN-7: spacing comes from the space tokens."),
                },
            ],
            "declaration-property-value-disallowed-list": [{ outline: ["none", "0"] }, { message: "DSN-13: never remove a focus outline." }],
            "scss/comment-no-empty": null,
        },
    };
}
