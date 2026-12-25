import type { Meta, StoryObj } from "@storybook/vue3-vite";

import TokenPage from "./TokenPage.vue";

const meta = {
    title: "Foundations/{{name}}",
    component: TokenPage,
    args: {
        name: "{{name}}",
        categories: {{categories}},
    },
} satisfies Meta<typeof TokenPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Tokens: Story = {};