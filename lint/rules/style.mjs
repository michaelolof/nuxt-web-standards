// @ts-check

/*
 * Readable code (STY-3, STY-4, STY-5, STY-9): a call's result is named before it's passed on, an object of three or
 * more properties and a chain of three or more calls put each on its own line, a signature stays on one line, and a
 * comment carries no plan or task wording. Neither ESLint nor Stylistic has these. Tested in lint/rules.test.mjs.
 */

/** @typedef {import("eslint").Rule.RuleModule} RuleModule */
/** @typedef {import("estree").Node} Node */
/** @typedef {import("estree").CallExpression | import("estree").NewExpression} Call */

/** Plain conversions: formatting, not logic. */
const conversions = new Set(["String", "Number", "Boolean", "BigInt", "encodeURIComponent", "decodeURIComponent"]);

/** Calls whose arguments are a list of things done together. */
const groupingCallees = new Set(["Promise.all", "Promise.allSettled", "Promise.race", "Promise.any"]);

/** Chains starting here read as one expression: zod schemas and assertions. */
const keptTogether = new Set(["z", "expect"]);

/**
 * @param {Node} callee
 * @returns {{ name: string; root: string }} The name a call is made through, and the identifier its chain starts from.
 */
function calleeOf(callee) {
    if (callee.type === "Identifier") {
        return { name: callee.name, root: callee.name };
    }

    if (callee.type === "MemberExpression" && callee.property.type === "Identifier") {
        /** @type {Node} */
        let root = callee.object;

        while (root.type === "MemberExpression" || root.type === "CallExpression") {
            root = root.type === "CallExpression" ? root.callee : root.object;
        }

        const rootName = root.type === "Identifier" ? root.name : "";
        const prefix = callee.object.type === "Identifier" ? `${callee.object.name}.` : "";

        return { name: `${prefix}${callee.property.name}`, root: rootName };
    }

    return { name: "", root: "" };
}

/**
 * @param {Call} inner
 * @returns {boolean} Whether a call may stay inside another's arguments: it says what it is where it stands.
 */
function mayNest(inner) {
    if (inner.arguments.length === 0) {
        return true;
    }

    const { name, root } = calleeOf(inner.callee);

    return conversions.has(name) || keptTogether.has(root) || root === "Math";
}

/**
 * @param {Node} node
 * @returns {Node[]} An expression's direct sub-expressions.
 */
function childrenOf(node) {
    switch (node.type) {
        case "ObjectExpression":
            return node.properties.map((property) => (property.type === "Property" ? property.value : property.argument));
        case "ArrayExpression":
            return node.elements.filter((element) => element !== null);
        case "SpreadElement":
        case "AwaitExpression":
        case "UnaryExpression":
            return [node.argument];
        case "ConditionalExpression":
            return [node.test, node.consequent, node.alternate];
        case "LogicalExpression":
        case "BinaryExpression":
            return [node.left, node.right];
        case "TemplateLiteral":
            return [];
        case "MemberExpression":
            return node.computed ? [node.object, node.property] : [node.object];
        case "ChainExpression":
            return [node.expression];
        default:
            return "expression" in node && node.expression && typeof node.expression === "object" ? [node.expression] : [];
    }
}

/**
 * @param {Node} node
 * @returns {Call[]} Every call inside an argument that should be named first. Functions passed as arguments are their
 * own code, so they aren't searched.
 */
function nestedCalls(node) {
    switch (node.type) {
        case "CallExpression":
        case "NewExpression":
            return mayNest(node) ? [] : [node];
        case "ArrowFunctionExpression":
        case "FunctionExpression":
        case "TaggedTemplateExpression":
        case "Literal":
        case "Identifier":
            return [];
        default:
            return childrenOf(node).flatMap(nestedCalls);
    }
}

/**
 * @param {import("eslint").Rule.RuleContext} context
 * @param {Record<string, Function>} visitor
 * @returns {Record<string, Function>} The visitor for a script, and for a Vue file's template too.
 */
function withTemplate(context, visitor) {
    /** @type {{ defineTemplateBodyVisitor?: Function } | undefined} */
    const services = context.sourceCode.parserServices;

    return typeof services?.defineTemplateBodyVisitor === "function"
        ? services.defineTemplateBodyVisitor(visitor, visitor)
        : visitor;
}

/** @type {RuleModule} */
const noNestedCalls = {
    meta: {
        type: "suggestion",
        docs: { description: "Name a call's result before passing it to another call (STY-3)" },
        schema: [],
        messages: {
            nested: "STY-3: name this value in a const before passing it: don't nest `{{ inner }}(…)` inside "
                + "`{{ outer }}(…)`. Zod schemas, conversions, Math, assertions and calls without arguments may nest.",
        },
    },
    create(context) {
        /** @param {Call} call */
        function check(call) {
            const outer = calleeOf(call.callee);

            if (outer.root === "expect" || groupingCallees.has(outer.name)) {
                return;
            }

            for (const found of call.arguments.flatMap(nestedCalls)) {
                const inner = calleeOf(found.callee);

                context.report({
                    node: found,
                    messageId: "nested",
                    data: {
                        inner: inner.name || "call",
                        outer: outer.name || "call",
                    },
                });
            }
        }

        return withTemplate(context, { CallExpression: check, NewExpression: check });
    },
};

/**
 * @param {Node} node
 * @returns {boolean} Whether a value is plain enough for a table's row: a literal, a template with no expressions, a
 * negative number, or a list of them.
 */
function isPlainValue(node) {
    switch (node.type) {
        case "Literal":
            return true;
        case "TemplateLiteral":
            return node.expressions.length === 0;
        case "UnaryExpression":
            return node.operator === "-" && node.argument.type === "Literal";
        case "ArrayExpression":
            return node.elements.every((element) => element !== null && isPlainValue(element));
        default:
            return false;
    }
}

/**
 * @param {import("estree").ObjectExpression & import("eslint").Rule.NodeParentExtension} node
 * @returns {boolean} Whether an object is a row of a table, which stays on one line so the table reads down its columns.
 */
function isTableRow(node) {
    const inList = node.parent.type === "ArrayExpression";
    const inRegistry = node.parent.type === "Property" && node.parent.parent.type === "ObjectExpression";

    return (inList || inRegistry) && node.properties.every((property) => property.type === "Property"
        && !property.shorthand
        && !property.method
        && isPlainValue(property.value));
}

/** @type {RuleModule} */
const objectPerLine = {
    meta: {
        type: "layout",
        docs: { description: "An object with three or more properties puts each on its own line (STY-4)" },
        fixable: "whitespace",
        schema: [],
        messages: {
            oneLine: "STY-4: an object with three or more properties puts each on its own line. Only a table's rows "
                + "of plain values stay on one line.",
        },
    },
    create(context) {
        const source = context.sourceCode;

        return {
            ObjectExpression(node) {
                if (node.properties.length <= 2 || !node.loc || !node.range) {
                    return;
                }

                if (node.loc.start.line !== node.loc.end.line || isTableRow(node)) {
                    return;
                }

                const line = source.lines[node.loc.start.line - 1] ?? "";
                const indent = /^\s*/u.exec(line)?.[0] ?? "";
                const inner = `${indent}    `;
                const properties = node.properties.map((property) => `${inner}${source.getText(property)},`);
                const broken = `{\n${properties.join("\n")}\n${indent}}`;
                const range = node.range;

                context.report({
                    node,
                    messageId: "oneLine",
                    fix: (fixer) => fixer.replaceTextRange(range, broken),
                });
            },
        };
    },
};

/**
 * @param {Node} end
 * @returns {{ links: import("estree").MemberExpression[]; calls: number; root: string }} A chain's calls, ending at
 * `end`: the member each call is made through, how many calls it makes, and the identifier it starts from.
 */
function chainOf(end) {
    /** @type {import("estree").MemberExpression[]} */
    const links = [];
    let calls = 0;
    /** @type {Node} */
    let current = end;

    for (;;) {
        if (current.type === "ChainExpression") {
            current = current.expression;
        } else if (current.type === "CallExpression") {
            calls += 1;

            if (current.callee.type !== "MemberExpression" || current.callee.computed) {
                current = current.callee;
                break;
            }

            links.push(current.callee);
            current = current.callee.object;
        } else if (current.type === "MemberExpression") {
            current = current.object;
        } else {
            break;
        }
    }

    return {
        links,
        calls,
        root: current.type === "Identifier" ? current.name : "",
    };
}

/** @type {RuleModule} */
const chainPerLine = {
    meta: {
        type: "layout",
        docs: { description: "A chain of three or more calls puts each call on its own line (STY-4)" },
        fixable: "whitespace",
        schema: [],
        messages: {
            chain: "STY-4: a chain of three or more calls puts each call on its own line. Zod schemas and assertions "
                + "may stay on one.",
        },
    },
    create(context) {
        const source = context.sourceCode;

        /** @param {import("estree").CallExpression & import("eslint").Rule.NodeParentExtension} node */
        function check(node) {
            const parent = node.parent.type === "ChainExpression" ? node.parent.parent : node.parent;

            if (parent.type === "MemberExpression") {
                return;
            }

            const chain = chainOf(node);

            if (chain.calls < 3 || keptTogether.has(chain.root)) {
                return;
            }

            for (const link of chain.links) {
                const dot = source.getTokenBefore(link.property);
                const before = dot && source.getTokenBefore(dot);

                if (!dot || !before || before.loc.end.line !== dot.loc.start.line) {
                    continue;
                }

                /** @type {[number, number]} */
                const gap = [before.range[1], dot.range[0]];

                context.report({
                    node: link.property,
                    messageId: "chain",
                    fix: (fixer) => fixer.replaceTextRange(gap, "\n"),
                });
            }
        }

        return { CallExpression: check };
    },
};

/**
 * @param {import("estree").Function & import("eslint").Rule.NodeParentExtension} node
 * @returns {boolean} Whether a function has a signature of its own to keep on one line: a declaration or a method.
 */
function hasSignature(node) {
    if (node.type === "FunctionDeclaration") {
        return true;
    }

    const parent = node.parent;

    return node.type === "FunctionExpression"
        && (parent.type === "MethodDefinition" || (parent.type === "Property" && parent.method));
}

/** @type {RuleModule} */
const oneLineSignature = {
    meta: {
        type: "layout",
        docs: { description: "A function's signature stays on one line (STY-5)" },
        schema: [],
        messages: {
            spread: "STY-5: keep the signature on one line. If it doesn't fit, shorten it: one typed object for the "
                + "parameters, a named type, a shorter name.",
        },
    },
    create(context) {
        const source = context.sourceCode;

        /** @param {import("estree").Function & import("eslint").Rule.NodeParentExtension} node */
        function check(node) {
            if (!hasSignature(node) || !node.loc || node.body.type !== "BlockStatement") {
                return;
            }

            const owner = node.parent.type === "MethodDefinition" || node.parent.type === "Property" ? node.parent : node;
            const first = source.getFirstToken(owner);
            const brace = source.getFirstToken(node.body);

            if (first && brace && first.loc.start.line !== brace.loc.start.line) {
                context.report({ node: owner, messageId: "spread" });
            }
        }

        return {
            FunctionDeclaration: check,
            FunctionExpression: check,
        };
    },
};

/** Plan, task and prompt wording a comment never carries (STY-9). */
const processWords = [
    /\b(?:ST|TD|J)-\d+\b/u,
    /\bV\d+\.\d+\b/u,
    /\bas the (?:plan|brief|prompt|task) (?:says|said|asks|asked)\b/iu,
    /\b(?:per|from|in) the (?:plan|brief|prompt)\b/iu,
    /\bsub-?task\b/iu,
    /\bphase \d+\b/iu,
    /\bproposed in\b/iu,
    /\bthe owner (?:asked|wants|said)\b/iu,
];

/** @type {RuleModule} */
const noProcessComments = {
    meta: {
        type: "suggestion",
        docs: { description: "A comment explains a non-obvious why, never the plan or task behind it (STY-9)" },
        schema: [{
            type: "object",
            properties: { extra: { type: "array", items: { type: "string" } } },
            additionalProperties: false,
        }],
        messages: {
            process: "STY-9: a comment explains a non-obvious why. \"{{ found }}\" is the plan's or task's wording, "
                + "which the next reader never saw: say the reason, or cite the rule by its ID.",
        },
    },
    create(context) {
        /** @type {string[]} */
        const extra = context.options[0]?.extra ?? [];
        const patterns = [...processWords, ...extra.map((pattern) => new RegExp(pattern, "iu"))];

        return {
            Program() {
                for (const comment of context.sourceCode.getAllComments()) {
                    for (const pattern of patterns) {
                        const found = pattern.exec(comment.value);

                        if (found) {
                            context.report({
                                loc: comment.loc ?? { line: 1, column: 0 },
                                messageId: "process",
                                data: { found: found[0] },
                            });
                            break;
                        }
                    }
                }
            },
        };
    },
};

export const styleRules = {
    "no-nested-calls": noNestedCalls,
    "object-per-line": objectPerLine,
    "chain-per-line": chainPerLine,
    "one-line-signature": oneLineSignature,
    "no-process-comments": noProcessComments,
};
