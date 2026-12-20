// @ts-check

/*
 * Leaving the app is a decision (CMP-19): a screen opens another site, a new tab, the person's email or phone only
 * from a file the project's config lists in `outsideLinks` (the lint factory leaves those out). The design system's
 * parts can draw an outside link; a screen never asks them to. Tested in lint/rules.test.mjs.
 */

/** @typedef {import("eslint").Rule.RuleModule} RuleModule */
/** @typedef {{ type?: string; value?: unknown; quasis?: { value: { cooked?: string | null } }[] }} TextLike */
/** @typedef {{ type?: string; callee?: { name?: string }; arguments?: unknown[] }} CallLike */

/** An address on another site. */
const otherSite = /^(https?:)?\/\//u;

/** An address another app on the person's device opens. */
const otherApp = /^(mailto|tel|sms):/u;

/**
 * @param {unknown} node
 * @returns {string | null} The text a string or template literal starts with, or null for anything else.
 */
function leadingText(node) {
    const value = /** @type {TextLike | null | undefined} */ (node);

    if (value?.type === "Literal" && typeof value.value === "string") {
        return value.value;
    }

    if (value?.type === "TemplateLiteral") {
        return value.quasis?.[0]?.value.cooked ?? null;
    }

    return null;
}

/**
 * @param {unknown} property
 * @returns {boolean} Whether `external: true` is navigateTo's option for a path in the app, which only reloads it.
 */
function reloadsInApp(property) {
    const call = /** @type {{ parent?: { parent?: CallLike } }} */ (property).parent?.parent;

    if (call?.type !== "CallExpression" || call.callee?.name !== "navigateTo") {
        return false;
    }

    const path = leadingText(call.arguments?.[0]);

    return path !== null && path.startsWith("/") && !otherSite.test(path);
}

/**
 * @param {string | null} name
 * @param {unknown} value
 * @returns {boolean} Whether an attribute or property sends the person outside the app.
 */
function leaves(name, value) {
    const text = leadingText(value);
    const literal = /** @type {{ type?: string; value?: unknown }} */ (value);

    return (name === "external" && literal?.type === "Literal" && literal.value === true)
        || (name === "target" && text === "_blank")
        || ((name === "href" || name === "to") && text !== null && otherSite.test(text));
}

/** @type {RuleModule} */
const noOutsideLink = {
    meta: {
        type: "problem",
        docs: { description: "Leaving the app is a decision (CMP-19)" },
        schema: [],
        messages: {
            outside: "CMP-19: this takes the person outside the app (another site, a new tab, their email or phone). "
                + "Leave it out, or list the file in standards.config.mjs's outsideLinks with the reason.",
        },
    },
    create(context) {
        /** @param {unknown} node */
        function report(node) {
            context.report({ node: /** @type {import("estree").Node} */ (node), messageId: "outside" });
        }

        const script = {
            /** @param {import("estree").Property} property */
            Property(property) {
                const name = property.key.type === "Identifier" ? property.key.name : leadingText(property.key);

                if (leaves(name, property.value) && !reloadsInApp(property)) {
                    report(property);
                }
            },
            /** @param {import("estree").Literal | import("estree").TemplateLiteral} node */
            "Literal, TemplateLiteral"(node) {
                const text = leadingText(node) ?? "";

                if (otherApp.test(text)) {
                    report(node);
                }
            },
            /** @param {import("estree").CallExpression} call */
            "CallExpression[callee.object.name='window'][callee.property.name='open']"(call) {
                report(call);
            },
        };
        const template = {
            /**
             * @param {{
             *     directive: boolean;
             *     key: { name: unknown; argument?: { name?: string } };
             *     value: { type?: string; value?: string; expression?: unknown } | null;
             * }} attribute
             */
            VAttribute(attribute) {
                const name = attribute.directive
                    ? attribute.key.argument?.name ?? null
                    : /** @type {string} */ (attribute.key.name);
                const written = attribute.value?.type === "VLiteral"
                    ? { type: "Literal", value: attribute.value.value }
                    : attribute.value?.expression;
                const bare = !attribute.directive && attribute.value === null;
                const value = bare ? { type: "Literal", value: true } : written;
                const text = leadingText(value) ?? "";

                if (leaves(name, value) || otherApp.test(text)) {
                    report(attribute);
                }
            },
        };
        /** @type {{ defineTemplateBodyVisitor?: Function } | undefined} */
        const services = context.sourceCode.parserServices;

        return services?.defineTemplateBodyVisitor === undefined
            ? script
            : services.defineTemplateBodyVisitor(template, script);
    },
};

export const screenRules = { "no-outside-link": noOutsideLink };
