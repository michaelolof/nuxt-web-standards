// The visual gate's config (VIS-5, VIS-8). `pnpm test:visual` runs it in the pinned Playwright image: it serves the
// built Storybook on the folder's visual port and compares each shot in its plan with its baseline, no pixel differing.
// Its report and results go to temp/ (LAY-17).
import { defineConfig } from "@playwright/test";

const port = process.env.VISUAL_PORT ?? "6100";
const baseURL = `http://127.0.0.1:${port}`;
const report = {
    outputFolder: "temp/visual/report",
    open: "never",
} as const;
const results = {
    outputFile: "temp/visual/results.json",
} as const;

export default defineConfig({
    testDir: "tests/visual",
    testMatch: "*.visual.ts",
    snapshotPathTemplate: "tests/visual/baselines/{arg}{ext}",
    outputDir: "temp/visual/results",
    fullyParallel: true,
    forbidOnly: true,
    reporter: [["list"], ["html", report], ["json", results]],
    use: {
        baseURL,
        deviceScaleFactor: 1,
    },
    expect: {
        toHaveScreenshot: {
            maxDiffPixels: 0,
            animations: "disabled",
            caret: "hide",
        },
    },
    webServer: {
        command: `node .standards/tools/serve-static.mjs temp/storybook ${port}`,
        url: `${baseURL}/index.json`,
        reuseExistingServer: false,
    },
});