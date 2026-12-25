// Every story starts from the page the app draws (FND-31): the stylesheets nuxt.config.ts loads, in its order, and
// every mode as a toolbar choice (SYS-11).
import type { Preview } from "@storybook/vue3-vite";

import { globalTypes, withModes } from "{{modes}}";

import "{{tokensCss}}";
import "{{baseCss}}";

const preview: Preview = {
    globalTypes,
    decorators: [withModes],
    parameters: {
        a11y: { test: "error" },
    },
};

export default preview;