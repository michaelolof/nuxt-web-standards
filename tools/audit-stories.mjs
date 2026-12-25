// The visible audit of a design's stories (IMP-10, IMP-18). Opens only the stories of what changed, in every theme
// and width, and records: the play's outcome, errors the story threw, console errors, failed requests, a page left
// blank, horizontal overflow, the theme applied, and axe-core's violations (WCAG 2.2 AA and its best practices). After a
// round, a re-check covers only what failed and what changed since (IMP-8). Screenshots and the report go to temp/
// (LAY-17), never a folder git tracks.
//
//   pnpm audit:stories --filter <the stories of what you changed> [--url http://localhost:6006] [--themes light,dark]
//       [--viewports 1440,1024,390,320] [--screenshots] [--out <a folder under temp/>]
//   pnpm audit:stories --changed [<git ref>]                         the stories the work changed
//   pnpm audit:stories --all --because "<the owner's words asking for everything>"
//
// It reads the Storybook already running on this folder's port (STORYBOOK_PORT), or the one --url names; it never
// starts one. Story tags narrow it: `audit:desktop` (760 and wider), `audit:phone` (narrower than 760), `audit:theme-fixed`
// (the story sets its own appearance).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

import { loadConfig, projectRoot } from "./config.mjs";
import { invokedDirectly } from "./invoked.mjs";
import { portsOf } from "./ports.mjs";
import { changedStories, checkScope, fingerprintOf, lastRound, recordRound, roundProblem, scopeRefusal } from "./scope.mjs";
import { tempPath } from "./temp.mjs";
import { workRefusal } from "./work.mjs";

/** @returns The stories an audit may open, or why it refuses (IMP-18): the stories of what changed. */
export function auditScope(options) {
    return checkScope(options);
}

/** @returns Whether a story is audited at a width, by its tags. */
export function inScope(story, width) {
    const tags = story.tags ?? [];

    return !(tags.includes("audit:desktop") && width < 760) && !(tags.includes("audit:phone") && width >= 760);
}

/** @returns What failed in one result, one word each; none when it passed. */
export function problemsOf(result) {
    return [
        result.auditError && "audit-error",
        result.play !== "success" && `play=${String(result.play ?? "missing")}`,
        result.drawn === false && "blank",
        result.storyErrors?.length > 0 && "story-error",
        result.appliedTheme !== result.theme && !result.themeFixed && `theme=${String(result.appliedTheme)}`,
        result.horizontalOverflow > 0 && `overflow ${String(result.horizontalOverflow)}px`,
        result.consoleErrors?.length > 0 && `${String(result.consoleErrors.length)} console`,
        result.failedRequests?.length > 0 && `${String(result.failedRequests.length)} requests`,
        result.axe?.length > 0 && `axe ${result.axe.map((violation) => violation.id).join("/")}`,
    ].filter(Boolean);
}

/** @returns An option's value from the arguments. */
function option(args, name, fallback) {
    const at = args.indexOf(`--${name}`);
    const value = at >= 0 ? args[at + 1] : undefined;

    return value !== undefined && !value.startsWith("--") ? value : fallback;
}

async function main() {
    const args = process.argv.slice(2);
    const root = projectRoot();
    const config = await loadConfig(root);
    const port = portsOf(root, config).storybook;
    const baseUrl = option(args, "url", `http://localhost:${String(port)}`).replace(/\/$/u, "");
    const filters = option(args, "filter", "").split(",").filter(Boolean);
    const themes = option(args, "themes", "light,dark").split(",");
    const viewports = option(args, "viewports", "1440,1024,390,320").split(",").map(Number);
    const screenshots = args.includes("--screenshots");
    const run = new Date().toISOString().replaceAll(/[:.]/gu, "-");
    const outDir = option(args, "out", tempPath(root, "audit", run));
    const early = scopeRefusal({ filters, changed: args.includes("--changed"), all: args.includes("--all"), because: option(args, "because", "") }) ?? workRefusal(root);
    let index;

    if (early !== undefined) {
        process.stderr.write(`${early}\n`);
        process.exitCode = 1;

        return;
    }

    try {
        const answer = await fetch(`${baseUrl}/index.json`);

        index = await answer.json();
    } catch {
        process.stderr.write(`Storybook isn't answering at ${baseUrl}. Start your own (CO-20), or pass --url.\n`);
        process.exitCode = 1;

        return;
    }

    const entries = Object.values(index.entries ?? {});
    const fingerprint = fingerprintOf(root, entries, config);
    const last = lastRound(root, "audit");
    const refuse = (message) => {
        process.stderr.write(`${message}\n`);
        process.exitCode = 1;
    };
    let changed;

    if (args.includes("--changed")) {
        const base = option(args, "changed", undefined);

        try {
            changed = changedStories({ root, config, entries, base, last, fingerprint });
        } catch (error) {
            refuse(error instanceof Error ? error.message : String(error));

            return;
        }
    }

    const scope = auditScope({
        entries,
        filters,
        changed,
        all: args.includes("--all"),
        because: option(args, "because", ""),
    });

    if ("refusal" in scope) {
        refuse(scope.refusal);

        return;
    }

    const problem = scope.all === true ? undefined : roundProblem({ root, config, entries, stories: scope.stories, last, fingerprint });

    if (problem !== undefined) {
        refuse(problem);

        return;
    }

    if (scope.stories.length === 0) {
        process.stdout.write("No story of what changed: nothing to audit.\n");

        return;
    }

    mkdirSync(outDir, { recursive: true });

    const require = createRequire(join(root, "package.json"));
    const { chromium } = require("@playwright/test");
    const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
    const browser = await chromium.launch();
    const context = await browser.newContext({ deviceScaleFactor: 1 });

    await context.addInitScript(() => {
        function attach() {
            const channel = window.__STORYBOOK_ADDONS_CHANNEL__;

            if (!channel) {
                setTimeout(attach, 20);

                return;
            }

            window.__standardsAudit = { finished: null, errors: [] };
            channel.on("storyFinished", (event) => {
                window.__standardsAudit.finished = event;
            });
            channel.on("storyThrewException", (error) => window.__standardsAudit.errors.push(String(error?.message ?? error)));
            channel.on("playFunctionThrewException", (error) => window.__standardsAudit.errors.push(`play: ${String(error?.message ?? error)}`));
            channel.on("storyErrored", (error) => window.__standardsAudit.errors.push(`render: ${String(error?.title ?? error)}`));
        }

        attach();
    });

    const page = await context.newPage();
    const results = [];

    for (const story of scope.stories) {
        for (const width of viewports.filter((candidate) => inScope(story, candidate))) {
            for (const theme of themes) {
                const consoleErrors = [];
                const failedRequests = [];
                const onConsole = (message) => {
                    if (message.type() === "error") {
                        consoleErrors.push(message.text().slice(0, 300));
                    }
                };
                const onPageError = (error) => {
                    consoleErrors.push(`pageerror: ${error.message.slice(0, 300)}`);
                };
                const onResponse = (response) => {
                    if (response.status() >= 400) {
                        failedRequests.push(`${String(response.status())} ${response.url()}`);
                    }
                };

                page.on("console", onConsole);
                page.on("pageerror", onPageError);
                page.on("response", onResponse);
                await page.setViewportSize({ width, height: width < 600 ? 844 : 960 });

                const result = {
                    id: story.id,
                    title: story.title,
                    theme,
                    viewport: width,
                    themeFixed: (story.tags ?? []).includes("audit:theme-fixed"),
                };
                const url = `${baseUrl}/iframe.html?id=${story.id}&viewMode=story&globals=theme:${theme}`;

                try {
                    await page.mouse.move(0, 0);
                    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
                    await page.waitForFunction(() => window.__standardsAudit?.finished || (window.__standardsAudit?.errors ?? []).length, null, { timeout: 20_000 }).catch(() => undefined);
                    await page.waitForLoadState("networkidle", { timeout: 20_000 });
                    await page.evaluate(() => document.fonts?.ready);
                    await page.waitForTimeout(350);

                    const state = await page.evaluate(() => ({
                        finished: window.__standardsAudit?.finished?.status ?? "unknown",
                        errors: window.__standardsAudit?.errors ?? [],
                        appliedTheme: document.documentElement.getAttribute("data-theme") ?? "light",
                        overflow: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
                        drawn: document.body.innerText.trim() !== "" || document.querySelector("svg, img, canvas") !== null,
                    }));

                    result.play = state.finished;
                    result.storyErrors = state.errors;
                    result.appliedTheme = state.appliedTheme;
                    result.horizontalOverflow = state.overflow;
                    result.drawn = state.drawn;
                    await page.addScriptTag({ content: axeSource });
                    result.axe = await page.evaluate(async () => {
                        const outcome = await window.axe.run(document, {
                            rules: {
                                "landmark-one-main": { enabled: false },
                                "page-has-heading-one": { enabled: false },
                                region: { enabled: false },
                            },
                            resultTypes: ["violations"],
                        });

                        return outcome.violations.map((violation) => ({
                            id: violation.id,
                            impact: violation.impact,
                            nodes: violation.nodes.length,
                            sample: violation.nodes.slice(0, 3).map((node) => node.target.join(" ")),
                        }));
                    });

                    if (screenshots) {
                        result.screenshot = join(outDir, `${story.id}--${theme}--${String(width)}.png`);
                        await page.screenshot({ path: result.screenshot, fullPage: true });
                    }
                } catch (error) {
                    result.auditError = String(error?.message ?? error).slice(0, 300);
                }

                result.consoleErrors = consoleErrors;
                result.failedRequests = failedRequests.filter((request) => !/favicon|__webpack_hmr|\/@vite\/client/u.test(request));
                page.off("console", onConsole);
                page.off("pageerror", onPageError);
                page.off("response", onResponse);
                results.push(result);

                const problems = problemsOf(result);
                const details = problems.length > 0 ? ` — ${problems.join(", ")}` : "";

                process.stdout.write(`${problems.length > 0 ? "✖" : "✓"} ${story.id} · ${theme} · ${String(width)}${details}\n`);
            }
        }
    }

    await browser.close();

    const failing = results.filter((result) => problemsOf(result).length > 0);
    const summary = {
        run,
        baseUrl,
        stories: scope.stories.length,
        themes,
        viewports,
        checks: results.length,
        failing: failing.length,
    };
    const reportPath = join(outDir, "report.json");

    writeFileSync(reportPath, JSON.stringify({ summary, results }, null, 2));
    recordRound(root, "audit", {
        stories: scope.stories.map((story) => story.id),
        failed: [...new Set(failing.map((result) => result.id))],
        fingerprint,
    });
    process.stdout.write(`\n${JSON.stringify(summary)}\nReport: ${reportPath}\n`);

    if (failing.length > 0) {
        process.exitCode = 1;
    }
}

if (invokedDirectly(import.meta.url)) {
    await main();
}
