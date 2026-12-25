// Research's seats (RES-8): one command runs any seat of research's council on any model the config names, headless,
// and writes its answer beside the research. A seat starts in an empty folder of its own with only the web to read,
// and everything it may know is written into its prompt: its brief, then the north star, then the files the chair
// gives it, each from the research's own folder. So it can't read the code (RES-2) or another seat's answer (RES-6).
// Which model sat each seat is kept in temp/research/ until `key` writes it at the end.
//
//   pnpm research:seat <feature> <name> --model <model> --brief <file> [--with <file>]...
//   pnpm research:key <feature>
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, delimiter, dirname, isAbsolute, join, resolve, sep } from "node:path";

import { loadConfig, projectRoot } from "./config.mjs";
import { invokedDirectly } from "./invoked.mjs";
import { tempPath } from "./temp.mjs";

const featureName = /^[a-z0-9][a-z0-9-]*$/u;
const seatName = /^[A-Za-z0-9][A-Za-z0-9.-]*$/u;

/** @returns Where a feature's research lives. */
export function researchFolder(root, config, feature) {
    return join(root, config.documents.research, feature);
}

/** @returns Why a seat can't run, or an empty list when it can. */
export function seatRefusals(seat) {
    const refusals = [];

    if (!featureName.test(seat.feature)) {
        refusals.push(`"${seat.feature}" isn't a feature's name: lower case, digits and hyphens.`);
    }

    if (!seatName.test(seat.name)) {
        refusals.push(`"${seat.name}" isn't a seat's name: A, B, A.review, facts.check, walk.1, audit.`);
    }

    if (!seat.models.includes(seat.model)) {
        refusals.push(`--model is one of the config's research.models (${seat.models.join(", ")}), not "${seat.model}".`);
    }

    if (!seat.northStarExists) {
        refusals.push("There's no north star (documents.northStar): research is judged against it (RES-3).");
    }

    if (seat.answerExists) {
        refusals.push(`${seat.name}.md already exists: a seat's answer is never overwritten (RES-6).`);
    }

    for (const input of seat.inputs) {
        if (!input.path.startsWith(`${seat.folder}${sep}`)) {
            refusals.push(`${input.path} isn't in the research's folder: a seat reads only its research's files (RES-2).`);
        }
    }

    return refusals;
}

/** @returns The seat's whole prompt: its brief, then the north star, then each file the chair gave it. */
export function seatPrompt(northStar, brief, inputs) {
    const given = inputs.map((input) => `## ${basename(input.path)}\n\n${input.text.trim()}`);
    const parts = [brief.trim(), "# The north star", northStar.trim(), ...given];

    return `${parts.join("\n\n---\n\n")}\n`;
}

/** @returns Where a model's command is, on the path or in a folder it installs itself in, or undefined. */
export function modelCommand(model, searchPath, home) {
    const onPath = searchPath.split(delimiter).filter((folder) => folder !== "");
    const known = model.folders.map((folder) => folder.replace(/^~(?=$|\/)/u, home));
    const candidates = [...onPath, ...known].map((folder) => join(folder, model.command));

    return candidates.find((candidate) => existsSync(candidate));
}

/** @returns The arguments a model is run with; the prompt goes last where the model takes it as an argument. */
export function modelArguments(model, prompt) {
    return model.prompt === "argument" ? [...model.args, prompt] : [...model.args];
}

/** @returns How the seat went: its answer, or why it failed. */
export function runModel(command, name, model, prompt) {
    const workFolder = mkdtempSync(join(tmpdir(), "research-seat-"));
    const ran = spawnSync(command, modelArguments(model, prompt), {
        cwd: workFolder,
        input: model.prompt === "input" ? prompt : "",
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
    });

    rmSync(workFolder, { recursive: true, force: true });

    if (ran.error !== undefined) {
        return { failure: ran.error.message };
    }

    if (ran.status !== 0 || ran.stdout.trim() === "") {
        const said = ran.stderr.trim() === "" ? "no answer" : ran.stderr.trim();

        return { failure: `${name} stopped with ${String(ran.status)}: ${said}` };
    }

    return { answer: ran.stdout };
}

/** @returns key.md: which model sat each seat, written once the ledger is due. */
export function keyText(feature, sat) {
    const rows = Object.entries(sat).map(([name, model]) => `| ${name} | ${model} |`);

    return [`# The key: ${feature}`, "", "| Seat | Model |", "| --- | --- |", ...rows, ""].join("\n");
}

/** @returns Where the models that sat a feature's seats are kept until the key is written. */
function keyRecord(root, feature) {
    return tempPath(root, "research", `${feature}.json`);
}

/** @returns The seats each model sat for a feature. */
function seatsSat(root, feature) {
    const file = keyRecord(root, feature);

    return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
}

/** Notes which model sat a seat, outside the research's folder. */
function noteSeat(root, feature, name, model) {
    const file = keyRecord(root, feature);
    const sat = { ...seatsSat(root, feature), [name]: model };

    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, `${JSON.stringify(sat, null, 4)}\n`);
}

/** @returns The value after each `--flag`, every time it's given. */
function flagValues(args, flag) {
    return args.flatMap((arg, index) => (arg === flag && index + 1 < args.length ? [args[index + 1]] : []));
}

/** @returns A file's path and text, read from where the command was run. */
function inputOf(path) {
    const full = isAbsolute(path) ? path : resolve(process.cwd(), path);

    return { path: full, text: existsSync(full) ? readFileSync(full, "utf8") : "" };
}

/** Runs one seat. */
function seat(root, config, args) {
    const [feature = "", name = ""] = args;
    const model = flagValues(args, "--model")[0] ?? "";
    const briefPath = flagValues(args, "--brief")[0];
    const folder = researchFolder(root, config, feature);
    const northStarFile = join(root, config.documents.northStar);

    if (briefPath === undefined) {
        process.stderr.write("A seat needs its brief: --brief <file>.\n");
        process.exitCode = 1;

        return;
    }

    const brief = inputOf(briefPath);
    const given = flagValues(args, "--with").map((path) => inputOf(path));
    const answerFile = join(folder, `${name}.md`);
    const refusals = [
        ...seatRefusals({
            feature,
            name,
            model,
            models: Object.keys(config.research.models),
            folder,
            northStarExists: existsSync(northStarFile),
            answerExists: existsSync(answerFile),
            inputs: [brief, ...given],
        }),
        ...[brief, ...given].filter((input) => input.text === "").map((input) => `${input.path} is missing or empty.`),
    ];

    if (refusals.length > 0) {
        process.stderr.write(`${refusals.join("\n")}\n`);
        process.exitCode = 1;

        return;
    }

    const chosen = config.research.models[model];
    const command = modelCommand(chosen, process.env.PATH ?? "", homedir());

    if (command === undefined) {
        process.stderr.write(`${model}'s ${chosen.command} isn't installed: run this seat on another model, and say so in the ledger.\n`);
        process.exitCode = 1;

        return;
    }

    const prompt = seatPrompt(readFileSync(northStarFile, "utf8"), brief.text, given);
    const result = runModel(command, model, chosen, prompt);

    if (result.answer === undefined) {
        process.stderr.write(`${result.failure}\n`);
        process.exitCode = 1;

        return;
    }

    mkdirSync(folder, { recursive: true });
    writeFileSync(answerFile, result.answer);
    noteSeat(root, feature, name, model);
    writeFileSync(join(folder, `${name}.done`), `${new Date().toISOString()}\n`);
    process.stdout.write(`Wrote ${join(config.documents.research, feature, `${name}.md`)}\n`);
}

/** Writes key.md once every seat has sat. */
function key(root, config, args) {
    const [feature = ""] = args;
    const sat = seatsSat(root, feature);

    if (Object.keys(sat).length === 0) {
        process.stderr.write(`No seat has sat for "${feature}".\n`);
        process.exitCode = 1;

        return;
    }

    writeFileSync(join(researchFolder(root, config, feature), "key.md"), keyText(feature, sat));
    process.stdout.write(`Wrote ${join(config.documents.research, feature, "key.md")}\n`);
}

async function main() {
    const [command, ...args] = process.argv.slice(2);
    const root = projectRoot();
    const config = await loadConfig(root);

    if (command === "seat") {
        seat(root, config, args);

        return;
    }

    if (command === "key") {
        key(root, config, args);

        return;
    }

    process.stderr.write("Use: research.mjs seat <feature> <name> --model <model> --brief <file> [--with <file>]...\n");
    process.stderr.write("     research.mjs key <feature>\n");
    process.exitCode = 1;
}

if (invokedDirectly(import.meta.url)) {
    await main();
}
