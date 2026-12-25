// Where everything generated and not kept goes (LAY-17): `temp/` at the project's root, ignored by git. Screenshots,
// reports, logs, browser snapshots, the built Storybook, a check's record and any scratch data are written there, never
// into a folder git tracks. The stop hook, the throwaway guard and the `temp` check hold it.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";

/** The folder, from the project's root. */
export const tempFolder = "temp";

/** @returns A path under temp/ at the project's root. */
export function tempPath(root, ...parts) {
    return join(root, tempFolder, ...parts);
}

/** Tools' own output folders, whose files belong in temp/ and are never tracked. */
export const toolOutputFolders = ["test-results", "playwright-report", ".playwright-mcp", "storybook-static", ".cache"];

/** What throwaway output looks like: a picture, a log, a trace, an archive, a browser's snapshot or console. */
const throwawayName = /\.(png|jpe?g|webp|gif|bmp|log|har|trace|zip)$|(^|\/)(page|console|network)-[^/]*\.(ya?ml|json|log|txt)$/iu;

/** @returns Whether a path, from the project's root, sits in temp/ or a folder the project keeps pictures in. */
function keptAt(path, config) {
    return [tempFolder, ...config.temp.kept].some((folder) => path === folder || path.startsWith(`${folder}/`));
}

/** @returns Whether a path, from the project's root, is throwaway output outside temp/ (LAY-17). */
export function strayPath(path, config) {
    const clean = path.replaceAll("\\", "/");

    return !clean.startsWith("..") && !isAbsolute(clean) && throwawayName.test(clean) && !keptAt(clean, config);
}

/** @returns The lines git prints for a listing, or none outside a repository. */
function gitLines(root, args) {
    const listed = spawnSync("git", args, { cwd: root, encoding: "utf8" });

    return listed.status === 0 ? listed.stdout.split("\n").filter((line) => line !== "") : [];
}

/** @returns The files git neither tracks nor ignores that are throwaway output outside temp/ (LAY-17). */
export function strayFiles(root, config) {
    return gitLines(root, ["ls-files", "--others", "--exclude-standard"]).filter((path) => strayPath(path, config));
}

/** @returns The tracked files that are throwaway output: in temp/, in a tool's output folder, or shaped like it (LAY-17). */
export function trackedThrowaway(root, config) {
    const inFolder = (path) => [tempFolder, ...toolOutputFolders].some((folder) => path.startsWith(`${folder}/`));

    return gitLines(root, ["ls-files"]).filter((path) => inFolder(path) || strayPath(path, config));
}

/** @returns Whether git ignores temp/; outside a repository, whether .gitignore lists it. */
export function tempIgnored(root) {
    const asked = spawnSync("git", ["check-ignore", "-q", `${tempFolder}/any`], { cwd: root });

    if (asked.status === 0 || asked.status === 1) {
        return asked.status === 0;
    }

    const file = join(root, ".gitignore");

    return existsSync(file) && readFileSync(file, "utf8").split("\n").some((line) => /^\/?temp\/?$/u.test(line.trim()));
}

/** @returns .gitignore's text with temp/ added, or undefined when it already lists it. */
export function withTempIgnored(text) {
    if (text.split("\n").some((line) => /^\/?temp\/?$/u.test(line.trim()))) {
        return undefined;
    }

    const before = text === "" || text.endsWith("\n") ? text : `${text}\n`;

    return `${before}# Everything generated and not kept: screenshots, reports, logs, builds (LAY-17)\n/${tempFolder}/\n`;
}

/** @returns Why a tool call would write throwaway output outside temp/ (LAY-17), or undefined. */
export function strayWrite(root, config, tool, input) {
    const browser = tool.startsWith("mcp__playwright__");
    const named = browser ? input.filename : (tool === "Write" ? input.file_path : undefined);

    if (typeof named !== "string" || named === "") {
        return undefined;
    }

    const path = relative(root, resolve(root, named)).replaceAll("\\", "/");
    const inTemp = path === tempFolder || path.startsWith(`${tempFolder}/`);

    if (browser && !inTemp) {
        return `LAY-17: ${named} is outside ${tempFolder}/. Screenshots and the browser's files go in ${tempFolder}/ at the project's root: name the file under ${tempFolder}/, or give no filename.`;
    }

    if (!browser && strayPath(path, config)) {
        return `LAY-17: ${path} is throwaway output in a folder git tracks. Write it under ${tempFolder}/ at the project's root.`;
    }

    return undefined;
}
