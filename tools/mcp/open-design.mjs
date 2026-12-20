// OpenDesign's MCP server (AGT-2, DPR-1), started from its installed desktop app: the app's own runtime and CLI, pointed
// at its data and its running service. The design guard keeps its write and generation tools to explorations.
//
// The app's service answers on sockets the app names itself, so this finds them where the app makes them, and hands
// them over as OpenDesign's own registration does. With the app closed there are none yet: it opens the app in the
// background and waits for them. Another install can be given in OPEN_DESIGN_APP.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { openDesignApp } from "../harness-record.mjs";
import { invokedDirectly } from "../invoked.mjs";

const runtime = join(openDesignApp, "Contents/Frameworks/Open Design Helper.app/Contents/MacOS/Open Design Helper");
const cli = join(openDesignApp, "Contents/Resources/app/prebundled/daemon/daemon-cli.mjs");
const data = join(homedir(), "Library/Application Support/Open Design/namespaces/release-stable/data");
const openInBackground = ["-g", "-j", openDesignApp, "--args", "--headless", "--od-mcp-managed"];

/** @returns The sockets in one of the folders the app makes them in. */
function socketsIn(folder) {
    if (!existsSync(folder)) {
        return [];
    }

    return readdirSync(folder)
        .map((name) => join(folder, name))
        .filter((file) => file.endsWith(".sock") && statSync(file).isSocket());
}

/** @returns The app's service sockets for this user, in the system's temporary folder or /tmp. */
export function serviceSockets() {
    const user = String(process.getuid?.() ?? "");

    return [join(tmpdir(), `od-sidecar-${user}`), join("/tmp", `od-sidecar-${user}`)].flatMap((folder) => socketsIn(folder));
}

/** @returns How to start OpenDesign's MCP server, opening the desktop app in the background when it isn't running. */
export async function openDesignLaunch() {
    if (!existsSync(runtime) || !existsSync(cli)) {
        throw new Error(`OpenDesign isn't installed at ${openDesignApp}: install its desktop app, then restart this MCP server.`);
    }

    let sockets = serviceSockets();

    if (sockets.length === 0) {
        spawnSync("/usr/bin/open", openInBackground);

        const deadline = Date.now() + 60_000;

        while (sockets.length === 0 && Date.now() < deadline) {
            await sleep(250);
            sockets = serviceSockets();
        }
    }

    return {
        command: runtime,
        args: [cli, "mcp"],
        env: {
            ...process.env,
            ELECTRON_RUN_AS_NODE: "1",
            OD_DATA_DIR: data,
            OD_MCP_BOOTSTRAP_COMMAND: "/usr/bin/open",
            OD_MCP_BOOTSTRAP_ARGS: JSON.stringify(openInBackground),
            OD_MCP_DISCOVERY: JSON.stringify({ daemon: sockets, desktop: sockets }),
        },
    };
}

async function main() {
    let launch;

    try {
        launch = await openDesignLaunch();
    } catch (error) {
        process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
        process.exit(1);
    }

    const server = spawn(launch.command, launch.args, { env: launch.env, stdio: "inherit" });

    for (const signal of ["SIGINT", "SIGTERM"]) {
        process.on(signal, () => {
            server.kill(signal);
        });
    }

    // The editor's open input would keep this bridge alive with nothing behind it: it ends with the server.
    server.on("exit", (code) => {
        process.exit(code ?? 1);
    });
}

if (invokedDirectly(import.meta.url)) {
    await main();
}
