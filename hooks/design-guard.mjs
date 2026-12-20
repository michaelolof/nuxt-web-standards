// PreToolUse hook (AGT-3, DPR-1): design work runs on the harness or not at all. The check is the design harness's
// `guard`, given the call: a change to a design waits until the session has opened the harness in its context, and a
// hand-over until the loop is done since its last change. It exits 2 with what's missing, which the agent is told.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { projectRoot } from "../tools/config.mjs";

const harnessUrl = new URL("../tools/design-harness.mjs", import.meta.url);
const root = projectRoot();
const checked = spawnSync(process.execPath, [fileURLToPath(harnessUrl), "guard"], {
    input: readFileSync(0, "utf8"),
    stdio: ["pipe", "inherit", "inherit"],
    cwd: root,
    env: { ...process.env, STANDARDS_PROJECT_DIR: root },
});

process.exit(checked.status ?? 0);
