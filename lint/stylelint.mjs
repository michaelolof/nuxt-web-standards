// @ts-check

/*
 * The standard's Stylelint configuration (SYS-6, SYS-10, SYS-4, FND-9, FND-16, FND-17, FND-19, FND-27, FND-30, CMP-17):
 * scoped SCSS on the design system's tokens only. In the project's stylelint.config.mjs:
 *
 *     import { standardsStylelint } from "./.standards/lint/stylelint.mjs";
 *     import config from "./standards.config.mjs";
 *
 *     export default standardsStylelint(config);
 */
import { withDefaults } from "../tools/config.mjs";
import typeScale from "./type-scale.mjs";

/** @returns {string} A string escaped for a regular expression. */
function escaped(text) {
    return text.replaceAll(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

/** The properties that set a side, which right-to-left turns around (FND-30). */
const physicalProperties = ["/^(margin|padding|scroll-margin|scroll-padding)-(left|right)$/", "/^border-(left|right)/", "/^border-(top|bottom)-(left|right)-radius$/", "left", "right"];

/**
 * @param {Partial<import("../tools/config.mjs").defaults>} given The project's standards.config.mjs.
 * @returns {import("stylelint").Config} The project's Stylelint config.
 */
export function standardsStylelint(given = {}) {
    const config = withDefaults(given);
    const token = escaped(config.designSystem.tokenPrefix);
    const built = config.designSystem.origin === "built";
    const source = config.designSystem.source.replace(/\/$/u, "");
    const tokenOf = (/** @type {string} */ category) => `/^var\\(--${token}${category}-[a-z0-9-]+\\)$/`;
    const scaleTokens = config.typeScale.tokens.map((name) => escaped(name));
    const adoptedFont = scaleTokens.length === 0 ? `/^var\\(--${token}font-[a-z0-9-]+\\)$/` : `/^var\\(--(${scaleTokens.join("|")})\\)$/`;
    const scaleMessage = built
        ? "FND-9: text is set with one of the type scale's typography tokens: font: var(--<prefix>typography-<job>), and its letter-spacing token."
        : "FND-9: a font is one of the type scale's tokens (standards.config.mjs, typeScale.tokens); where the design system's own part draws another, say so in a stylelint-disable-next-line comment naming the part.";
    /** @type {Record<string, string[]>} */
    const allowed = { font: [built ? tokenOf("typography") : adoptedFont, "inherit"] };
    /** @type {Record<string, string>} */
    const allowedMessages = {};

    if (built) {
        allowed["letter-spacing"] = [`/^var\\(--${token}typography-[a-z0-9-]+-letter-spacing\\)$/`, "normal", "inherit"];
        allowed["z-index"] = [tokenOf("z"), "auto"];
        allowed["box-shadow"] = [tokenOf("shadow"), "none"];
        allowed["transition-timing-function"] = [tokenOf("easing")];
        allowed["animation-timing-function"] = [tokenOf("easing")];
        allowedMessages["z-index"] = "FND-17: a z-index is one of the stacking order's tokens (var(--<prefix>z-<layer>)), or auto.";
        allowedMessages["box-shadow"] = "FND-16: a shadow is one of elevation's tokens (var(--<prefix>shadow-<level>)), or none.";
        allowedMessages["transition-timing-function"] = "FND-19: an easing is one of the motion tokens (var(--<prefix>easing-<job>)).";
        allowedMessages["animation-timing-function"] = allowedMessages["transition-timing-function"];
    }

    const disallowedProperties = config.copy.rtl ? physicalProperties : [];
    /** @type {Record<string, string[]>} */
    const disallowedValues = { outline: ["none", "0"] };

    if (built) {
        disallowedValues["/.*/"] = [`/var\\(--${token}primitive-/`];
    }

    if (config.copy.rtl) {
        disallowedValues["text-align"] = ["left", "right"];
        disallowedValues.float = ["left", "right"];
        disallowedValues.clear = ["left", "right"];
    }

    const modes = Object.values(config.designSystem.modes ?? {});
    const modeSelectors = built ? modes.map((mode) => `/${escaped(String(mode?.attribute ?? ""))}/`).filter((pattern) => pattern !== "//") : [];
    const modeMedia = built ? modes.flatMap((mode) => Object.values(mode?.media ?? {}).flatMap((query) => [...String(query).matchAll(/prefers-[a-z-]+/gu)].map((found) => found[0]))) : [];

    return {
        extends: ["stylelint-config-standard-scss"],
        plugins: ["@stylistic/stylelint-plugin", "stylelint-order", typeScale],
        overrides: [
            { files: ["**/*.vue"], customSyntax: "postcss-html" },
            // A part styles its own classes; the base stylesheet is the one place a tag is styled (FND-31).
            ...(built ? [{ files: ["**/*.vue"], rules: { "selector-max-type": [0, { message: "FND-31: a part styles its own classes; only the base stylesheet styles a tag." }] } }] : []),
            {
                // The roles file is the one place an adopted system's theme is written (SYS-4): its light and dark blocks.
                files: [config.themeRoles.file],
                rules: {
                    "selector-disallowed-list": null,
                    "media-feature-name-disallowed-list": null,
                },
            },
            ...(built ? [] : [{
                files: ["app/components/ui/**"],
                rules: {
                    "standards/type-scale": null,
                    "declaration-property-value-allowed-list": null,
                },
            }]),
        ],
        ignoreFiles: ["node_modules/**", ".nuxt/**", ".output/**", ".cache/**", "temp/**", ".standards/**", "**/generated/**", `${source}/**`, "design/explorations/concepts/**"],
        rules: {
            "@stylistic/indentation": 4,
            "@stylistic/string-quotes": "double",
            "@stylistic/declaration-block-trailing-semicolon": "always",
            "order/properties-alphabetical-order": true,
            "color-no-hex": true,
            "color-named": "never",
            "function-disallowed-list": [
                ["rgb", "rgba", "hsl", "hsla", "hwb", "lab", "lch", "oklab", "oklch", "color", "color-mix", "light-dark", "cubic-bezier"],
                {
                    message: (/** @type {string} */ name) => (name === "cubic-bezier"
                        ? "FND-19: an easing is one of the motion tokens."
                        : "SYS-10: colours come from the design system's tokens."),
                },
            ],
            "declaration-no-important": true,
            "at-rule-disallowed-list": [["extend"], { message: "SYS-10: don't @extend; ask the design system for a variant." }],
            "selector-pseudo-class-disallowed-list": [["deep", "global"], { message: "SYS-10: don't reach into other components' styles." }],
            "selector-disallowed-list": [["/data-theme/", "/\\.dark\\b/", "/\\.light\\b/", ...modeSelectors], { message: "SYS-10: modes come from the tokens; never write a mode's selector." }],
            "media-feature-name-disallowed-list": [["prefers-color-scheme", ...modeMedia], { message: "SYS-10: modes come from the tokens; a component never asks which it's in." }],
            "selector-max-id": 0,
            "max-nesting-depth": 3,
            "selector-class-pattern": [
                "^[a-z][a-z0-9]*(-[a-z0-9]+)*(__[a-z0-9]+(-[a-z0-9]+)*)?(--[a-z0-9]+(-[a-z0-9]+)*)?$",
                { message: "Use block__element--modifier, the block named after the component." },
            ],
            "standards/type-scale": [true, { message: scaleMessage }],
            "property-disallowed-list": disallowedProperties.length === 0 ? null : [
                disallowedProperties,
                { message: (/** @type {string} */ property) => `FND-30: ${property} sets a side, which right-to-left turns around: use its logical property (inline-start, inline-end).` },
            ],
            "declaration-property-value-allowed-list": [
                allowed,
                { message: (/** @type {string} */ property) => allowedMessages[property] ?? scaleMessage },
            ],
            "declaration-property-unit-disallowed-list": [
                {
                    "/^(margin|padding|gap|row-gap|column-gap|inset|top|right|bottom|left)/": ["px", "rem", "em"],
                    "/^(transition|transition-duration|transition-delay|animation|animation-duration|animation-delay)$/": ["ms", "s"],
                },
                {
                    message: (/** @type {string} */ property) => (/^(transition|animation)/u.test(property)
                        ? "FND-19: durations come from the motion tokens, which reduced motion sets (CMP-17)."
                        : "SYS-10: spacing comes from the space tokens."),
                },
            ],
            "declaration-property-value-disallowed-list": [
                disallowedValues,
                {
                    message: (/** @type {string} */ property) => {
                        if (property === "outline") {
                            return "FND-27: never remove a focus indicator.";
                        }

                        return ["text-align", "float", "clear"].includes(property)
                            ? `FND-30: ${property} left or right turns around in right-to-left: use start or end.`
                            : "SYS-6: a style reads semantic and component tokens, never a primitive.";
                    },
                },
            ],
            "scss/comment-no-empty": null,
        },
    };
}
