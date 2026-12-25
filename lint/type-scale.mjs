// @ts-check

/*
 * `standards/type-scale` (FND-9): text's size, line height, weight and family come from the type scale's tokens, by
 * `font`, never one by one. Inside `@font-face` they're descriptors of the file, not styles, and are left alone (FND-7).
 */
import stylelint from "stylelint";

export const ruleName = "standards/type-scale";

/** The properties the type scale's tokens set together. */
const scaled = new Set(["font-size", "line-height", "font-weight", "font-family"]);

/** @returns {boolean} Whether a declaration describes a font file rather than styling text. */
function inFontFace(/** @type {import("postcss").Declaration} */ declaration) {
    let parent = declaration.parent;

    while (parent !== undefined && parent.type !== "root") {
        if (parent.type === "atrule" && /** @type {import("postcss").AtRule} */ (parent).name.toLowerCase() === "font-face") {
            return true;
        }

        parent = parent.parent;
    }

    return false;
}

/** @type {import("stylelint").Rule<boolean, { message: string }>} */
const rule = (enabled, options) => {
    return (root, result) => {
        if (enabled !== true) {
            return;
        }

        root.walkDecls((declaration) => {
            if (!scaled.has(declaration.prop.toLowerCase()) || inFontFace(declaration)) {
                return;
            }

            stylelint.utils.report({
                result,
                ruleName,
                node: declaration,
                word: declaration.prop,
                message: `${options?.message ?? "FND-9: text is set with the type scale's tokens."} (${ruleName})`,
            });
        });
    };
};

rule.ruleName = ruleName;
rule.messages = {};

export default stylelint.createPlugin(ruleName, rule);
