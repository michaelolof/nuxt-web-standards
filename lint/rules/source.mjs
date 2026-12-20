// @ts-check

/*
 * Every value from its source (CMP-15, STY-11): what a screen shows or a write sends comes from the source, the clock
 * or the person's own permissions, never typed into the code. Each rule refuses one way a value gets typed in. They
 * apply to `app/` and `shared/`, never to stories, tests or the mock. Tested in lint/rules.test.mjs.
 */

/** @typedef {import("eslint").Rule.RuleModule} RuleModule */
/** @typedef {import("estree").Node} Node */

/** @type {RuleModule} */
const noMinorUnitMath = {
    meta: {
        type: "problem",
        docs: { description: "Convert money between minor units and text only through shared/format (STY-11)" },
        schema: [],
        messages: {
            math: "STY-11: don't {{ op }} by 100: currencies have 0, 2, 3 or more decimals. Convert through "
                + "shared/format's minor-unit functions, and add amounts as integers in minor units.",
        },
    },
    create(context) {
        return {
            BinaryExpression(node) {
                const hundred = [node.left, node.right].some((side) => side.type === "Literal" && side.value === 100);

                if (hundred && (node.operator === "/" || node.operator === "*")) {
                    context.report({
                        node,
                        messageId: "math",
                        data: { op: node.operator === "/" ? "divide" : "multiply" },
                    });
                }
            },
        };
    },
};

/** A currency's code, which is never made up in place of one the source didn't send. */
const currencyCode = /^[A-Z]{3}$/u;

/** @type {RuleModule} */
const noInventedFallback = {
    meta: {
        type: "problem",
        docs: { description: "Show what the source sent, or nothing (CMP-15)" },
        schema: [{
            type: "object",
            properties: {
                mapper: { type: "boolean" },
                allow: { type: "array", items: { type: "string" } },
                words: { type: "array", items: { type: "string" } },
            },
            additionalProperties: false,
        }],
        messages: {
            fallback: "CMP-15: don't stand in \"{{ value }}\" for a value the source didn't send: return null and "
                + "show the empty value (—).",
        },
    },
    create(context) {
        const options = context.options[0] ?? {};
        const mapper = options.mapper === true;
        /** @type {readonly string[]} */
        const allowed = options.allow ?? [];
        /** @type {readonly string[]} */
        const words = options.words ?? [];

        /** @param {Node} right @returns {boolean} Whether the right of `??` or `||` is a value made up. */
        function invented(right) {
            if (right.type !== "Literal" || typeof right.value !== "string" || right.value === "") {
                return false;
            }

            if (allowed.includes(right.value) || right.value === "—") {
                return false;
            }

            return mapper || words.includes(right.value) || currencyCode.test(right.value);
        }

        return {
            LogicalExpression(node) {
                if ((node.operator === "??" || node.operator === "||") && invented(node.right)) {
                    const value = node.right.type === "Literal" ? String(node.right.value) : "";

                    context.report({
                        node: node.right,
                        messageId: "fallback",
                        data: { value },
                    });
                }
            },
            "Property[key.name='currency'] > Literal.value, AssignmentPattern[left.name='currency'] > Literal.right"(
                /** @type {import("estree").Literal} */ node,
            ) {
                if (typeof node.value === "string" && node.value !== "") {
                    context.report({
                        node,
                        messageId: "fallback",
                        data: { value: node.value },
                    });
                }
            },
        };
    },
};

const months = "Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|January|February|March|April|June|July|August|"
    + "September|October|November|December";
const writtenDay = new RegExp(`^\\d{1,2} (${months}) (19|20)\\d\\d$`, "u");
const isoDay = /^(19|20)\d\d-\d\d-\d\d(T[\d:.]+Z?)?$/u;

/** @type {RuleModule} */
const noFixedDay = {
    meta: {
        type: "problem",
        docs: { description: "A day comes from the clock or the record, never typed in (CMP-15)" },
        schema: [],
        messages: {
            day: "CMP-15: don't write a fixed day (\"{{ value }}\"): ask the clock, or format the record's own moment "
                + "through shared/format.",
        },
    },
    create(context) {
        return {
            Literal(node) {
                if (typeof node.value === "string" && (writtenDay.test(node.value) || isoDay.test(node.value))) {
                    context.report({
                        node,
                        messageId: "day",
                        data: { value: node.value },
                    });
                }
            },
            "CallExpression[callee.object.name='Date'][callee.property.name='UTC'], NewExpression[callee.name='Date']"(
                /** @type {import("estree").CallExpression} */ node,
            ) {
                const [year] = node.arguments;

                if (year?.type === "Literal" && typeof year.value === "number" && year.value >= 1900) {
                    context.report({
                        node,
                        messageId: "day",
                        data: { value: `${String(year.value)}, …` },
                    });
                }
            },
        };
    },
};

/** Ids that only a seed or a fixture would put in code: a ULID, a UUID. */
const recordIds = [/^[0-9A-HJKMNP-TV-Z]{26}$/u, /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu];

/** @type {RuleModule} */
const noFixtureReference = {
    meta: {
        type: "problem",
        docs: { description: "A screen works on the record the person chose, never one named in the code (CMP-15)" },
        schema: [{
            type: "object",
            properties: { patterns: { type: "array", items: { type: "string" } } },
            additionalProperties: false,
        }],
        messages: {
            reference: "CMP-15: don't name a fixture's record (\"{{ value }}\"): the screen works on the record the "
                + "person chose, found in the source's data.",
        },
    },
    create(context) {
        /** @type {string[]} */
        const given = context.options[0]?.patterns ?? [];
        const patterns = [...recordIds, ...given.map((pattern) => new RegExp(pattern, "u"))];

        return {
            Literal(node) {
                const value = node.value;

                if (typeof value === "string" && patterns.some((pattern) => pattern.test(value))) {
                    context.report({
                        node,
                        messageId: "reference",
                        data: { value },
                    });
                }
            },
        };
    },
};

export const sourceRules = {
    "no-minor-unit-math": noMinorUnitMath,
    "no-invented-fallback": noInventedFallback,
    "no-fixed-day": noFixedDay,
    "no-fixture-reference": noFixtureReference,
};
