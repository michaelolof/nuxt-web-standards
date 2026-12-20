// What each session has used of the design harness (DPR-1): OpenDesign's tools and craft rules, and Playwright's looks
// at Storybook's story frames, as `hooks/harness-use.mjs` records them. The critic's `ready` reads it, so a job is never
// given to the standing critic by a session that designed without the harness (DPR-11).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

/** Where each session's record is kept, inside the folder it works in. */
export const harnessFolder = ".cache/harness";

/** The OpenDesign desktop app: its runtime, its craft rules and its skills. Another place can be given in OPEN_DESIGN_APP. */
export const openDesignApp = process.env.OPEN_DESIGN_APP ?? "/Applications/Open Design.app";

/** OpenDesign's own files: its craft rules, skills and design systems. */
export const openDesignFolder = join(openDesignApp, "Contents/Resources/open-design");

/** OpenDesign's craft rules, read whole before a design changes. */
export const craftFolder = join(openDesignFolder, "craft");

/** The craft rules every design is drawn against; a form adds form-validation.md, motion animation-discipline.md. */
export const coreCrafts = [
    "typography.md",
    "typography-hierarchy.md",
    "color.md",
    "state-coverage.md",
    "laws-of-ux.md",
    "accessibility-baseline.md",
];

/** OpenDesign's tools that only read: every session may call them. */
export const readOnlyOpenDesignTools = new Set([
    "list_projects",
    "get_active_context",
    "get_artifact",
    "get_project",
    "get_file",
    "search_files",
    "list_files",
    "list_skills",
    "list_plugins",
    "get_vela_login_status",
    "get_run",
    "list_agents",
]);

const kept = 2000;
const storyFrame = /\/iframe\.html\?[^\s]*\bid=/u;
const phoneWidth = 420;

/** @returns Whether a session's calls loaded the open-design-creator skill in this context. */
export function hasCreatorSkill(calls) {
    return calls.some((call) => {
        const path = String(call.input?.file_path ?? "");
        const skill = String(call.input?.skill ?? "");
        const read = call.name === "Read" && path.endsWith("open-design-creator/SKILL.md") && call.ok;
        const loaded = call.name === "Skill" && skill === "open-design-creator" && call.ok;

        return read || loaded;
    });
}

/** @returns Why an OpenDesign call is refused in this session; "" when it's allowed (DPR-1, DPR-15). */
export function openDesignToolRefusal(toolName, calls) {
    const tool = toolName.replace(/^mcp__open-design__/u, "");

    if (readOnlyOpenDesignTools.has(tool)) {
        return "";
    }

    if (tool === "delete_project") {
        return "delete_project can't be undone and is always refused: delete a project in OpenDesign's own app.";
    }

    if (!hasCreatorSkill(calls)) {
        return `${tool} needs the open-design-creator skill (.claude/skills/open-design-creator/SKILL.md): in production `
            + "design OpenDesign is read, never run (DPR-1).";
    }

    return "";
}

/** @returns The file a session's record is kept in. */
export function harnessFile(root, session) {
    const name = session.replace(/[^\w-]/gu, "_");

    return join(root, harnessFolder, `${name}.json`);
}

/** @returns A session's record: every harness call it made, oldest first. */
export function harnessOf(root, session) {
    const file = harnessFile(root, session);

    if (session === "" || !existsSync(file)) {
        return [];
    }

    try {
        const text = readFileSync(file, "utf8");

        return JSON.parse(text);
    } catch {
        return [];
    }
}

/** @returns What reading a file counts as: a craft rule, OpenDesign's own file, or null. */
function readCall(name, input) {
    const path = String(input.file_path ?? "");

    if (name !== "Read" || !path.startsWith(openDesignFolder)) {
        return null;
    }

    return {
        kind: path.startsWith(craftFolder) ? "craft" : "open-design",
        name: basename(path),
    };
}

/** @returns What a Playwright call counts as: a look at a story's frame, a resize, or another step. */
function playwrightCall(name, input) {
    const step = name.replace("mcp__playwright__", "");
    const url = String(input.url ?? "");

    if (step === "browser_navigate" && storyFrame.test(url)) {
        return {
            kind: "look",
            name: step,
            url,
        };
    }

    if (step === "browser_resize") {
        return {
            kind: "resize",
            name: step,
            width: Number(input.width),
        };
    }

    return {
        kind: "playwright",
        name: step,
    };
}

/** @returns What a tool call counts as in the harness; null when it isn't the harness. */
export function harnessCallOf(name, input) {
    if (name.startsWith("mcp__open-design__")) {
        return {
            kind: "open-design",
            name: name.replace("mcp__open-design__", ""),
        };
    }

    if (name.startsWith("mcp__playwright__")) {
        return playwrightCall(name, input);
    }

    return readCall(name, input);
}

/** Adds one call to a session's record, keeping the latest 2,000. */
export function recordHarness(root, session, call) {
    const file = harnessFile(root, session);
    const before = harnessOf(root, session);
    const after = [...before, call].slice(-kept);

    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(after));
}

/** @returns What a session has used of the harness: OpenDesign and craft rules in all, looks since `since`. */
export function harnessUseOf(calls, since) {
    const lately = calls.filter((call) => call.at >= since);
    const looks = lately.filter((call) => call.kind === "look");
    const crafts = calls.filter((call) => call.kind === "craft").map((call) => call.name);

    return {
        openDesign: calls.filter((call) => call.kind === "open-design").length,
        crafts: [...new Set(crafts)],
        looks: looks.length,
        phone: lately.some((call) => call.kind === "resize" && call.width <= phoneWidth),
        dark: looks.some((call) => call.url.includes("theme:dark")),
    };
}

/** @returns What a session still has to do before its job is ready, one line each; none when it used the harness. */
export function harnessShortfallOf(use, withOpenDesign) {
    const short = [];

    if (withOpenDesign) {
        const missing = coreCrafts.filter((craft) => !use.crafts.includes(craft));

        if (use.openDesign === 0) {
            short.push("Read OpenDesign's skills and design systems for this job through its own tools (list_skills, then "
                + "the skill and system that fit).");
        }

        if (missing.length > 0) {
            short.push(`Read OpenDesign's craft rules whole and check the stories against them: ${missing.join(", ")} (in `
                + `${craftFolder}).`);
        }
    }

    if (use.looks === 0) {
        short.push("Look at this job's stories in their frames with Playwright, errors first.");
    }

    if (!use.phone) {
        short.push("Look at them at a phone's width too: browser_resize to 375×812.");
    }

    if (!use.dark) {
        short.push("And at 1440×900 in the dark theme (the frame's address with &globals=theme:dark).");
    }

    return short;
}
