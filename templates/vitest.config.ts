import { defineConfig } from "vitest/config";

// The test projects (TST-3, TST-9): unit tests beside their code, integration tests in tests/integration/. The
// standard's own tests run with node --test, never here.
export default defineConfig({
    test: {
        projects: [
            {
                test: {
                    name: "unit",
                    environment: "node",
                    include: ["{app,server,shared,scripts}/**/*.test.{ts,mts,mjs}", "tests/lint/**/*.test.{ts,mjs}"],
                },
            },
            {
                test: {
                    name: "integration",
                    environment: "node",
                    include: ["tests/integration/**/*.test.ts"],
                },
            },
        ],
    },
});