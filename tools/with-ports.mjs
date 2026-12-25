// Runs a command with this folder's ports (LAY-16, AGT-6): NUXT_PORT, STORYBOOK_PORT, E2E_PORT and VISUAL_PORT set from
// the folder's .env or standards.config.mjs, and {nuxt}, {storybook}, {e2e} and {visual} in its arguments replaced by them.
//
//   node .standards/tools/with-ports.mjs storybook dev --no-open -p {storybook}
import { spawn } from "node:child_process";

import { loadConfig, projectRoot } from "./config.mjs";
import { invokedDirectly } from "./invoked.mjs";
import { portsOf } from "./ports.mjs";

/** @returns The arguments with each port's placeholder replaced. */
export function withPorts(args, ports) {
    return args.map((arg) => arg.replaceAll("{nuxt}", String(ports.nuxt)).replaceAll("{storybook}", String(ports.storybook)).replaceAll("{e2e}", String(ports.e2e)).replaceAll("{visual}", String(ports.visual)));
}

if (invokedDirectly(import.meta.url)) {
    const root = projectRoot();
    const ports = portsOf(root, await loadConfig(root));
    const [command = "", ...args] = withPorts(process.argv.slice(2), ports);
    const env = {
        ...process.env,
        NUXT_PORT: String(ports.nuxt),
        STORYBOOK_PORT: String(ports.storybook),
        E2E_PORT: String(ports.e2e),
        VISUAL_PORT: String(ports.visual),
    };
    const child = spawn(command, args, { stdio: "inherit", env, shell: process.platform === "win32" });

    for (const signal of ["SIGINT", "SIGTERM"]) {
        process.on(signal, () => {
            child.kill(signal);
        });
    }

    child.on("exit", (code) => {
        process.exitCode = code ?? 1;
    });
}
