// Stop hook (AGT-3, IMP-6, IMP-8, LAY-17): before an agent ends a turn that leaves changes in the tree, `pnpm gate:fast`
// passes (lint, typecheck, the unit tests), no item on the work list is left unbuilt, and no screenshot, log or other
// throwaway output is left outside temp/.
// Exit code 2 keeps the agent working until both hold. A critique close past its 30 minutes is flagged first (DPR-11).
// It runs once per stop: when the agent is already continuing because of it, it lets it stop.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { loadConfig, projectRoot, withDefaults } from "../tools/config.mjs";
import { strayFiles, tempFolder } from "../tools/temp.mjs";
import { workRefusal } from "../tools/work.mjs";

const input = JSON.parse(readFileSync(0, "utf8"));

if (input.stop_hook_active) {
    process.exit(0);
}

const root = projectRoot();
const config = await loadConfig(root).catch(() => withDefaults({}));
const clockUrl = new URL("../tools/critique-clock.mjs", import.meta.url);
const clock = spawnSync(process.execPath, [fileURLToPath(clockUrl), "--overdue"], { cwd: root, encoding: "utf8", env: { ...process.env, STANDARDS_PROJECT_DIR: root } });
const messages = (clock.stdout ?? "").trim() === "" ? [] : [(clock.stdout ?? "").trim()];
const stray = strayFiles(root, config);

const waiting = workRefusal(root);

if (waiting !== undefined) {
    messages.push(`Before you finish (IMP-8): ${waiting.replace(/^IMP-8: build every item before checking any\. /u, "")} If you stop first, say why.`);
}

if (stray.length > 0) {
    messages.push(`Before you finish: these are throwaway output outside ${tempFolder}/ (LAY-17). Move them into ${tempFolder}/, or delete the ones you made:\n${stray.map((path) => `- ${path}`).join("\n")}`);
}

const status = spawnSync("git", ["status", "--porcelain"], { cwd: root, encoding: "utf8" });
// A turn that leaves the tree as it was has nothing to check; outside git, the hook can't tell, and checks.
const changed = status.status !== 0 || (status.stdout ?? "").trim() !== "";
const gate = changed ? spawnSync("pnpm", ["-s", "gate:fast"], { cwd: root, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 }) : null;

if (gate !== null && gate.status !== 0) {
    const tail = `${gate.stdout ?? ""}${gate.stderr ?? ""}`.split("\n").slice(-80).join("\n");

    messages.push(`Before you finish: \`pnpm gate:fast\` fails (lint, typecheck or the unit tests). Fix it, or say why you can't:\n${tail}`);
}

if (messages.length > 0) {
    process.stderr.write(messages.join("\n\n"));
    process.exit(2);
}
