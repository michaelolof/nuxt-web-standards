// Every mode as a toolbar choice (SYS-11): each modifier of the resolver is a Storybook global, set on the story's root
// as the app sets it. Left unset, the attribute is removed, so the media queries the modes name decide. In
// .storybook/preview.ts: `globalTypes` and `decorators: [withModes]`.
import type { Decorator } from "@storybook/vue3-vite";

import system from "{{tokensJson}}";

type Mode = {
    name: string;
    attribute: string;
    contexts: string[];
    default: string;
};

const modes = system.modes as unknown as Mode[];

/** @returns A mode's toolbar entry: one choice for each of its contexts. */
function toolbarOf(mode: Mode): Record<string, unknown> {
    const items = mode.contexts.map((context) => {
        return { value: context, title: context };
    });

    return {
        description: `The ${mode.name} mode`,
        toolbar: {
            title: mode.name,
            items,
            dynamicTitle: true,
        },
    };
}

const entries = modes.map((mode) => {
    return [mode.name, toolbarOf(mode)];
});

export const globalTypes = Object.fromEntries(entries);

/** Sets each mode's attribute on the root from the toolbar, or removes it when the toolbar leaves it unset. */
export const withModes: Decorator = (story, context) => {
    const root = document.documentElement;

    for (const mode of modes) {
        const chosen: unknown = context.globals[mode.name];

        if (typeof chosen === "string" && mode.contexts.includes(chosen)) {
            root.setAttribute(mode.attribute, chosen);
        } else {
            root.removeAttribute(mode.attribute);
        }
    }

    return story();
};