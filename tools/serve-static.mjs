// Serves a built folder (the built Storybook) on 127.0.0.1, for the visual gate (VIS-8). Nothing outside the folder is
// served.
//
//   node .standards/tools/serve-static.mjs <folder> <port>
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";

import { invokedDirectly } from "./invoked.mjs";

const types = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".avif": "image/avif",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
    ".woff": "font/woff",
    ".ttf": "font/ttf",
    ".otf": "font/otf",
    ".map": "application/json; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
};

/** @returns The file a request's path names inside the folder, or undefined when it's outside or missing. */
export function fileFor(folder, url) {
    const root = resolve(folder);
    const path = decodeURIComponent(new URL(url, "http://localhost").pathname);
    const target = normalize(join(root, path));

    if (target !== root && !target.startsWith(`${root}${sep}`)) {
        return undefined;
    }

    const file = existsSync(target) && statSync(target).isDirectory() ? join(target, "index.html") : target;

    return existsSync(file) && statSync(file).isFile() ? file : undefined;
}

/** @returns A server of the folder's files. */
export function staticServer(folder) {
    return createServer((request, response) => {
        const file = fileFor(folder, request.url ?? "/");

        if (file === undefined) {
            response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
            response.end("Not found");

            return;
        }

        response.writeHead(200, { "content-type": types[extname(file).toLowerCase()] ?? "application/octet-stream" });
        createReadStream(file).pipe(response);
    });
}

if (invokedDirectly(import.meta.url)) {
    const [folder = ".", port = "6100"] = process.argv.slice(2);

    if (!existsSync(folder)) {
        process.stderr.write(`${folder} doesn't exist: build it first.\n`);
        process.exit(1);
    }

    staticServer(folder).listen(Number(port), "127.0.0.1", () => {
        process.stdout.write(`Serving ${folder} on http://127.0.0.1:${port}\n`);
    });
}
