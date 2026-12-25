// A folder's own ports (LAY-16, AGT-6): each folder's NUXT_PORT, STORYBOOK_PORT, E2E_PORT and VISUAL_PORT come from the
// shell, then its own .env, else from standards.config.mjs, so worktrees run side by side. And a free port for a session's
// own server.
//
//   node .standards/tools/ports.mjs            print this folder's ports
//   node .standards/tools/ports.mjs free       print a port nothing answers on, and no folder's default uses
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";

import { loadConfig } from "./config.mjs";
import { invokedDirectly } from "./invoked.mjs";

/** @returns A setting from the shell, else the folder's .env, or undefined (LAY-16). */
export function folderSetting(root, name) {
    const fromShell = process.env[name];

    if (fromShell !== undefined && fromShell !== "") {
        return fromShell;
    }

    const file = join(root, ".env");

    if (!existsSync(file)) {
        return undefined;
    }

    const text = readFileSync(file, "utf8");
    const pattern = new RegExp(`^\\s*${name}\\s*=\\s*"?([^"\\n#]*)"?`, "mu");
    const found = pattern.exec(text);

    return found?.[1]?.trim();
}

/** @returns The folder's four ports: its .env over the config's defaults. */
export function portsOf(root, config) {
    const nuxt = folderSetting(root, "NUXT_PORT") ?? String(config.ports.nuxt);
    const storybook = folderSetting(root, "STORYBOOK_PORT") ?? String(config.ports.storybook);
    const e2e = folderSetting(root, "E2E_PORT") ?? String(config.ports.e2e);
    const visual = folderSetting(root, "VISUAL_PORT") ?? String(config.ports.visual);

    return {
        nuxt: Number(nuxt),
        storybook: Number(storybook),
        e2e: Number(e2e),
        visual: Number(visual),
    };
}

/** @returns Whether nothing listens on a port. */
export function isFree(port) {
    return new Promise((resolve) => {
        const server = createServer();

        server.once("error", () => {
            resolve(false);
        });
        server.listen(port, "127.0.0.1", () => {
            server.close(() => {
                resolve(true);
            });
        });
    });
}

/** @returns A free port from 4100 up that isn't one of the folder's own. */
export async function freePort(taken) {
    for (let port = 4100; port < 4900; port += 1) {
        if (!taken.includes(port) && await isFree(port)) {
            return port;
        }
    }

    throw new Error("No free port between 4100 and 4900.");
}

async function main() {
    const root = process.cwd();
    const config = await loadConfig(root);
    const ports = portsOf(root, config);

    if (process.argv[2] === "free") {
        const taken = [ports.nuxt, ports.storybook, ports.e2e, ports.visual];
        const port = await freePort(taken);

        process.stdout.write(`${String(port)}\n`);

        return;
    }

    process.stdout.write(`NUXT_PORT=${String(ports.nuxt)}\nSTORYBOOK_PORT=${String(ports.storybook)}\nE2E_PORT=${String(ports.e2e)}\nVISUAL_PORT=${String(ports.visual)}\n`);
}

if (invokedDirectly(import.meta.url)) {
    await main();
}
