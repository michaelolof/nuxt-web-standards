// Playwright's MCP server (AGT-2, DPR-10): the browser an agent looks at a story with. Its version is pinned here, once
// (LAY-12). Screenshots go to the system's temporary folder, never the repository, and every session starts from an
// empty browser profile, so one story's storage never reaches the next.
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { invokedDirectly } from "../invoked.mjs";

export const playwrightMcpVersion = "0.0.86";

/** @returns The arguments npx starts Playwright's MCP server with. */
export function playwrightArgs(output = join(tmpdir(), "standards-playwright-mcp")) {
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
