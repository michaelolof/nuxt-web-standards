// Playwright's MCP server (AGT-2, DPR-10): the browser an agent looks at a story with. Its version is pinned here, once
// (LAY-12). Its screenshots, snapshots and logs go to temp/playwright at the project's root (LAY-17), never a folder git
// tracks, and every session starts from an empty browser profile, so one story's storage never reaches the next.
import { spawn } from "node:child_process";

import { projectRoot } from "../config.mjs";
import { invokedDirectly } from "../invoked.mjs";
import { tempPath } from "../temp.mjs";

export const playwrightMcpVersion = "0.0.86";

/** @returns The arguments npx starts Playwright's MCP server with. */
export function playwrightArgs(output = tempPath(projectRoot(), "playwright")) {
    return ["--yes", `@playwright/mcp@${playwrightMcpVersion}`, "--isolated", "--viewport-size", "1440,900", "--output-dir", output];
}

if (invokedDirectly(import.meta.url)) {
    const server = spawn("npx", playwrightArgs(), { stdio: "inherit", shell: process.platform === "win32" });

    for (const signal of ["SIGINT", "SIGTERM"]) {
        process.on(signal, () => {
            server.kill(signal);
        });
    }

    server.on("exit", (code) => {
        process.exitCode = code ?? 1;
    });
}
