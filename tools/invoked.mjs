// Whether a module is the script Node was started with, so a tool can be both imported by its tests and run.
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** @returns Whether the module at the URL is the script Node was started with, symlinks and /private resolved. */
export function invokedDirectly(url) {
    const started = process.argv[1];

    if (started === undefined) {
        return false;
    }

    try {
        return realpathSync(started) === realpathSync(fileURLToPath(url));
    } catch {
        return false;
    }
}
