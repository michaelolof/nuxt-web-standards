// Storybook is the system's home (SYS-11): the stories of design/ and app/, with the app's own aliases, so a story
// imports a part the way a page does. Without a Vite config of the project's own, Vue's plugin is added here.
import { fileURLToPath } from "node:url";

import type { StorybookConfig } from "@storybook/vue3-vite";
import vue from "@vitejs/plugin-vue";
import { mergeConfig } from "vite";

const folder = new URL("..", import.meta.url);
const root = fileURLToPath(folder);
const aliases = {
    "~~": root,
    "@@": root,
    "~": `${root}app`,
    "@": `${root}app`,
};

const config: StorybookConfig = {
    framework: "@storybook/vue3-vite",
    stories: ["../design/**/*.stories.ts", "../app/**/*.stories.ts"],
    addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
    viteFinal(vite) {
        const added = {
            plugins: [vue()],
            resolve: { alias: aliases },
        };

        return mergeConfig(vite, added);
    },
};

export default config;