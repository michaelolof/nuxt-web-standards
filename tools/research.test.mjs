// Research's seats (RES-8): a seat runs only with a north star, on a model the config names, given only its research's
// own files; it never overwrites an answer; it runs in an empty folder of its own; the key says which model sat each.
import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";

import { defaults } from "./config.mjs";
import { keyText, modelArguments, modelCommand, runModel, seatPrompt, seatRefusals } from "./research.mjs";

const folders = [];

/** @returns A folder of its own for one test, removed after them all. */
function scratch() {
    const folder = mkdtempSync(join(tmpdir(), "research-test-"));

    folders.push(folder);

    return folder;
}

/** @returns The path of an executable written into a folder, standing in for a model's command. */
function stub(folder, name, script) {
    const file = join(folder, name);

    writeFileSync(file, `#!/bin/sh\n${script}\n`);
    chmodSync(file, 0o755);

    return file;
}

/** @returns A seat that may run, with the fields given changed. */
function seatWith(change) {
    return {
        feature: "refunds",
        name: "A",
        model: "claude",
        models: ["claude", "gemini"],
        folder: "/project/docs/research/refunds",
        northStarExists: true,
        answerExists: false,
        inputs: [{ path: "/project/docs/research/refunds/brief.md", text: "Speak as the newcomer." }],
        ...change,
    };
}

after(() => {
    for (const folder of folders) {
        rmSync(folder, { recursive: true, force: true });
    }
});

describe("a seat's refusals", () => {
    it("lets a seat run when everything is in place", () => {
        assert.deepEqual(seatRefusals(seatWith({})), []);
    });

    it("refuses without a north star", () => {
        assert.deepEqual(seatRefusals(seatWith({ northStarExists: false })), [
            "There's no north star (documents.northStar): research is judged against it (RES-3).",
        ]);
    });

    it("never overwrites a seat's answer", () => {
        assert.deepEqual(seatRefusals(seatWith({ answerExists: true })), [
            "A.md already exists: a seat's answer is never overwritten (RES-6).",
        ]);
    });

    it("refuses a file from outside the research's own folder", () => {
        const code = { path: "/project/app/features/refunds/RefundForm.vue", text: "<template />" };

        assert.deepEqual(seatRefusals(seatWith({ inputs: [code] })), [
            "/project/app/features/refunds/RefundForm.vue isn't in the research's folder: a seat reads only its research's files (RES-2).",
        ]);
    });

    it("refuses a model the config doesn't name, a bad feature name and a bad seat name", () => {
        assert.equal(seatRefusals(seatWith({ feature: "Refunds", name: "../A", model: "other" })).length, 3);
    });
});

describe("a seat's prompt", () => {
    it("holds the brief, then the north star, then each file the chair gave it", () => {
        const flows = { path: "/project/docs/research/refunds/flows.md", text: "1. The order shows Refund.\n" };

        assert.equal(
            seatPrompt("# North star\n", "Speak as the newcomer.\n", [flows]),
            "Speak as the newcomer.\n\n---\n\n# The north star\n\n---\n\n# North star\n\n---\n\n## flows.md\n\n1. The order shows Refund.\n",
        );
    });
});

describe("the models", () => {
    it("finds a model's command on the path, or where it installs itself", () => {
        const onPath = scratch();
        const home = scratch();

        stub(onPath, "claude", "exit 0");
        mkdirSync(join(home, ".gemini/bin"), { recursive: true });
        stub(join(home, ".gemini/bin"), "agy", "exit 0");

        assert.equal(modelCommand(defaults.research.models.claude, onPath, home), join(onPath, "claude"));
        assert.equal(modelCommand(defaults.research.models.gemini, "", home), join(home, ".gemini/bin/agy"));
        assert.equal(modelCommand(defaults.research.models.claude, "", home), undefined);
    });

    it("gives Claude its prompt on its input, the web its only tool, and no hooks", () => {
        assert.deepEqual(modelArguments(defaults.research.models.claude, "the prompt"), [
            "-p",
            "--tools",
            "WebSearch,WebFetch",
            "--allowedTools",
            "WebSearch,WebFetch",
            "--settings",
            "{\"disableAllHooks\":true}",
        ]);
    });

    it("gives Gemini its prompt straight after -p, read-only", () => {
        assert.deepEqual(modelArguments(defaults.research.models.gemini, "the prompt"), ["--mode", "plan", "--sandbox", "-p", "the prompt"]);
    });
});

describe("a seat's run", () => {
    it("returns what the model answered, run in an empty folder that's gone afterwards", () => {
        const folder = scratch();
        const where = join(folder, "where.txt");
        const command = stub(folder, "claude", `pwd > "${where}"; ls -A >> "${where}"; cat`);
        const result = runModel(command, "claude", defaults.research.models.claude, "Answer as the newcomer.\n");
        const ranIn = readFileSync(where, "utf8").split("\n").filter((line) => line !== "");

        assert.deepEqual(result, { answer: "Answer as the newcomer.\n" });
        assert.equal(ranIn.length, 1);
        assert.equal(existsSync(ranIn[0]), false);
    });

    it("fails when the model stops with an error or says nothing", () => {
        const folder = scratch();
        const failing = stub(folder, "failing", "echo 'not signed in' >&2; exit 1");
        const silent = stub(folder, "silent", "exit 0");

        assert.deepEqual(runModel(failing, "gemini", defaults.research.models.gemini, "x"), { failure: "gemini stopped with 1: not signed in" });
        assert.deepEqual(runModel(silent, "claude", defaults.research.models.claude, "x"), { failure: "claude stopped with 0: no answer" });
    });
});

describe("the key", () => {
    it("says which model sat each seat", () => {
        assert.equal(
            keyText("refunds", { A: "claude", B: "gemini" }),
            "# The key: refunds\n\n| Seat | Model |\n| --- | --- |\n| A | claude |\n| B | gemini |\n",
        );
    });
});
