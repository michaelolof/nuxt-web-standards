// PreToolUse hook on Playwright's tools and writes (AGT-3, LAY-17): screenshots, browser snapshots, logs and other
// throwaway output go in temp/ at the project's root, never a folder git tracks. It exits 2 with where to write instead,
// which the agent is told; a call it can't read goes through.
import { readFileSync } from "node:fs";

import { loadConfig, projectRoot, withDefaults } from "../tools/config.mjs";
import { strayWrite } from "../tools/temp.mjs";

/** @returns The hook's input, or nothing when it can't be read. */
function inputOf() {
    try {
        return JSON.parse(readFileSync(0, "utf8"));
    } catch {
        return {};
    }
}

const root = projectRoot();
const input = inputOf();
const config = await loadConfig(root).catch(() => withDefaults({}));
const refusal = strayWrite(root, config, input.tool_name ?? "", input.tool_input ?? {});

if (refusal !== undefined) {
    process.stderr.write(`${refusal}\n`);
    process.exit(2);
}
