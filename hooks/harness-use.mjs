// PostToolUse hook on OpenDesign's and Playwright's tools and on Read (AGT-3, DPR-11): notes each use of the design
// harness a session makes, so the critic's `ready` can refuse a job designed without it. It never blocks the step.
import { readFileSync } from "node:fs";

import { projectRoot } from "../tools/config.mjs";
import { harnessCallOf, recordHarness } from "../tools/harness-record.mjs";

try {
    const input = JSON.parse(readFileSync(0, "utf8"));
    const session = input.session_id ?? "";
    const call = harnessCallOf(input.tool_name ?? "", input.tool_input ?? {});

    if (session !== "" && call !== null) {
        recordHarness(projectRoot(), session, { ...call, at: Date.now() });
    }
} catch {
    // A note that can't be written never stops the session's own step.
}
