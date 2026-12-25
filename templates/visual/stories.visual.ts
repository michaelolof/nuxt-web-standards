// Every shot `pnpm test:visual` plans (VIS-5): a story of what changed, in one mode's context, at one width, compared
// with its baseline once its fonts have loaded and the network is quiet (VIS-4).
import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

type Shot = {
    story: string;
    mode: string;
    globals: string;
    width: number;
};

const listed = readFileSync(process.env.VISUAL_PLAN ?? "temp/visual/plan.json", "utf8");
const shots = (JSON.parse(listed) as { shots: Shot[] }).shots;

for (const shot of shots) {
    test(`${shot.story} · ${shot.mode} · ${String(shot.width)}`, async ({ page }) => {
        const size = {
            width: shot.width,
            height: shot.width < 600 ? 844 : 900,
        };
        const media = {
            colorScheme: "light",
            reducedMotion: "reduce",
        } as const;

        await page.setViewportSize(size);
        await page.emulateMedia(media);
        await page.goto(`/iframe.html?id=${shot.story}&viewMode=story${shot.globals}`);
        await page.waitForFunction(() => {
            return (document.querySelector("#storybook-root")?.childElementCount ?? 0) > 0;
        });
        await page.waitForLoadState("networkidle");
        await page.evaluate(async () => {
            await document.fonts.ready;
        });
        await expect(page).toHaveScreenshot(`${shot.story}--${shot.mode}--${String(shot.width)}.png`, { fullPage: true });
    });
}