// @ts-check

/*
 * The standard's ESLint plugin, `standards`: its own rules (style, source, screen) and the layer rules, each a named
 * copy of ESLint's or eslint-plugin-vue's own (no-restricted-imports, no-restricted-syntax, max-params), so a layer's
 * restriction adds to a file's others instead of replacing them, and its message names the rule it holds.
 */
import vue from "eslint-plugin-vue";
import { builtinRules } from "eslint/use-at-your-own-risk";

import { screenRules } from "./screen.mjs";
import { sourceRules } from "./source.mjs";
import { styleRules } from "./style.mjs";

/**
 * @param {string} name
 * @returns {import("eslint").Rule.RuleModule} ESLint's own rule of that name.
 */
function builtinRule(name) {
    const rule = builtinRules.get(name);

    if (rule === undefined) {
        throw new Error(`ESLint has no rule ${name}`);
    }

    return rule;
}

const restrictedImports = builtinRule("no-restricted-imports");
const restrictedSyntax = builtinRule("no-restricted-syntax");
/** @type {import("eslint").Rule.RuleModule} */
const templateSyntax = /** @type {any} */ (vue.rules)["no-restricted-syntax"];
/** @type {import("eslint").Rule.RuleModule} */
const staticStyles = /** @type {any} */ (vue.rules)["no-static-inline-styles"];

export const standardsPlugin = {
    meta: { name: "standards" },
    rules: {
        ...styleRules,
        ...sourceRules,
        ...screenRules,
        "layers-presentational-imports": restrictedImports,
        "layers-presentational-calls": restrictedSyntax,
        "layers-presentational-template-calls": templateSyntax,
        "layers-client-imports": restrictedImports,
        "layers-queries-imports": restrictedImports,
        "layers-module-state": restrictedSyntax,
        "layers-storage": restrictedSyntax,
        "layers-swallowed": restrictedSyntax,
        "layers-static-styles": staticStyles,
        "no-role-compare": restrictedSyntax,
        "no-role-compare-template": templateSyntax,
        "max-params": builtinRule("max-params"),
    },
};
