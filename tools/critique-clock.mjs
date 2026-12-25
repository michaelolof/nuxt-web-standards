// The standing critic's clock (DPR-11, IMP-8), by plan. A plan's jobs are each walked once, then re-checked on what the
// fixes changed, round after round while each round leaves fewer findings open than the last; its close is
// one pass over the whole plan that finishes within 30 minutes (wrap up from minute 20); what's still open goes to the
// unresolved issues file. The state is kept in the reviews folder (`critique.json`), beside the review notes.
//
//   pnpm critique:clock                         each plan under way, whose turn it is and its time
//   pnpm critique:clock critic ["<name>"]       the standing critic takes its seat, or is told who holds it
//   pnpm critique:clock ready <plan> J-n        the design session: a job's stories pass the harness; it carries on
//   pnpm critique:clock ready <plan> --last     every job is drawn: the plan's close is handed to the critic
//   pnpm critique:clock back <plan> J-n --rows <n>   the critic: a job walked (or re-checked), with its open findings
//   pnpm critique:clock fixed <plan> J-n        the design session: a job's findings fixed, for a re-check of what changed
//   pnpm critique:clock close <plan> [--open "<finding>" …]   the critic: the plan closed; open findings written down
//   pnpm critique:clock reopen <plan> "<the owner's words>"   at the owner's word, once a plan has closed
//   pnpm critique:clock queue                   what waits on the critic: re-checks, then closes, then jobs
//   pnpm critique:clock wait --critic           the critic, in the background: returns when something waits
//   node .standards/tools/critique-clock.mjs --notices | --overdue   what the hooks tell a session
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { loadConfig, projectRoot } from "./config.mjs";
import { harnessOf, harnessShortfallOf, harnessUseOf } from "./harness-record.mjs";
import { harnessMode } from "./design-harness.mjs";
import { invokedDirectly } from "./invoked.mjs";
import { workRefusal } from "./work.mjs";

export const minutes = {
    wrapUp: 20,
    loop: 30,
};

const minute = 60 * 1000;
const jobId = /^J-\d+$/u;

/** A refusal: the command stops and says why. */
export class Refusal extends Error {}

/** @returns The clock's file and the unresolved issues file, from the config. */
export function filesOf(root, config) {
    const reviews = join(root, config.design.reviews);

    return {
        state: join(reviews, "critique.json"),
        unresolved: join(reviews, "unresolved-issues.md"),
    };
}

/** @returns The clock's state. */
export function stateOf(file) {
    if (!existsSync(file)) {
        return { seat: null, plans: {} };
    }

    return JSON.parse(readFileSync(file, "utf8"));
}

/** Writes the clock's state. */
function writeState(file, state) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, `${JSON.stringify(state, null, 4)}\n`);
}

/** @returns A plan's record, made when it's new. */
function planIn(state, plan) {
    state.plans[plan] ??= { jobs: {}, close: null, rounds: [] };

    return state.plans[plan];
}

/** @returns Where a plan's close stands at a time: "none", "open", "wrap-up", "overdue" or "closed". */
export function closePhase(record, now) {
    if (record?.close === null || record?.close === undefined) {
        return "none";
    }

    if (record.close.closed !== null) {
        return "closed";
    }

    const spent = (now - record.close.handed) / minute;

    if (spent >= minutes.loop) {
        return "overdue";
    }

    return spent >= minutes.wrapUp ? "wrap-up" : "open";
}

/** @returns What waits on the critic, in its order: re-checks, then closes, then jobs to walk. */
export function queueOf(state) {
    const rechecks = [];
    const closes = [];
    const walks = [];

    for (const [plan, record] of Object.entries(state.plans)) {
        for (const [job, entry] of Object.entries(record.jobs)) {
            if (entry.stage === "fixed") {
                rechecks.push(`${plan} ${job}: re-check its findings`);
            } else if (entry.stage === "ready") {
                walks.push(`${plan} ${job}: walk it to its end`);
            }
        }

        if (record.close !== null && record.close.closed === null) {
            closes.push(`${plan}: the close, one pass over the whole plan`);
        }
    }

    return [...rechecks, ...closes, ...walks];
}

/** @returns What a session's next step does to the state, or a Refusal. Pure, for the tests. */
export function step(state, move, now) {
    const { command, plan, job, rows = 0, open = [], words = "" } = move;
    const record = planIn(state, plan);

    if (command === "ready" && move.last) {
        if (closePhase(record, now) === "closed") {
            throw new Refusal(`${plan}'s critique has closed. At the owner's word: pnpm critique:clock reopen ${plan} "<their words>".`);
        }

        record.close = { handed: now, closed: null, open: [] };

        return `${plan}'s close is handed to the standing critic: one pass over the whole plan within ${String(minutes.loop)} minutes.`;
    }

    if (command === "ready") {
        if (!jobId.test(job ?? "")) {
            throw new Refusal(`Name the job: pnpm critique:clock ready ${plan} J-1, or --last when every job is drawn.`);
        }

        if (record.jobs[job] !== undefined) {
            throw new Refusal(`${plan} ${job} is already with the critic: fix its findings, then pnpm critique:clock fixed ${plan} ${job}.`);
        }

        record.jobs[job] = { stage: "ready", ready: now, rows: 0 };

        return `${plan} ${job} is ready for the standing critic. Carry on with the next job; never wait.`;
    }

    const entry = record.jobs[job ?? ""];

    if (command === "back") {
        if (entry === undefined) {
            throw new Refusal(`${plan} ${String(job)} was never marked ready.`);
        }

        if (entry.stage === "ready") {
            entry.stage = rows > 0 ? "walked" : "held";
            entry.rows = rows;

            return rows > 0 ? `${plan} ${job}: ${String(rows)} findings back to the design session, fixed in one pass.` : `${plan} ${job} holds.`;
        }

        if (entry.stage === "fixed") {
            const before = entry.rows;

            entry.rows = rows;

            if (rows === 0) {
                entry.stage = "held";

                return `${plan} ${job}: re-checked, and holds.`;
            }

            if (rows < before) {
                entry.stage = "walked";

                return `${plan} ${job}: re-checked; ${String(rows)} still open, fewer than the ${String(before)} before: fix them all in one pass, and the re-check covers only what those fixes change.`;
            }

            entry.stage = "rechecked";

            return `${plan} ${job}: re-checked; ${String(rows)} still open, no fewer than the ${String(before)} before: they go to the close.`;
        }

        throw new Refusal(`${plan} ${job} has no fixes waiting for a re-check (DPR-11).`);
    }

    if (command === "fixed") {
        if (entry?.stage !== "walked") {
            throw new Refusal(`${plan} ${String(job)} has no findings waiting to be fixed.`);
        }

        entry.stage = "fixed";

        return `${plan} ${job}'s findings go to the critic, for a re-check of only what the fixes changed.`;
    }

    if (command === "close") {
        if (record.close === null || record.close.closed !== null) {
            throw new Refusal(`${plan}'s close wasn't handed over: the design session runs pnpm critique:clock ready ${plan} --last.`);
        }

        record.close.closed = now;
        record.close.open = open;

        return open.length > 0 ? `${plan} closed; ${String(open.length)} findings go to the unresolved issues file.` : `${plan} closed, every finding settled.`;
    }

    if (command === "reopen") {
        if (closePhase(record, now) !== "closed") {
            throw new Refusal(`${plan} hasn't closed: there's nothing to reopen.`);
        }

        if (words.trim() === "") {
            throw new Refusal("Give the owner's words: pnpm critique:clock reopen <plan> \"<their words>\".");
        }

        record.rounds.push({ jobs: record.jobs, close: record.close, reopened: now, words });
        record.jobs = {};
        record.close = { handed: now, closed: null, open: [] };

        return `${plan} is reopened: reproduce the issue, find every instance of its kind, fix them in one pass, and the critic re-checks what the fixes changed.`;
    }

    throw new Refusal(`No command ${String(command)}.`);
}

/** @returns What the hooks tell a session: closes in their wrap-up (--notices) or past their time (--overdue). */
export function noticesOf(state, now, overdue) {
    const lines = [];

    for (const [plan, record] of Object.entries(state.plans)) {
        const phase = closePhase(record, now);

        if (overdue && phase === "overdue") {
            lines.push(`${plan}'s critique close is past its ${String(minutes.loop)} minutes: close it now, writing what's still open (pnpm critique:clock close ${plan}).`);
        }

        if (!overdue && phase === "wrap-up") {
            lines.push(`${plan}'s critique close is past minute ${String(minutes.wrapUp)}: wrap up.`);
        }
    }

    return lines;
}

/** @returns The harness line a `ready` needs, or a Refusal when the session designed without the harness. */
function harnessUsed(root, record) {
    const session = process.env.CLAUDE_CODE_SESSION_ID ?? process.env.CLAUDE_SESSION_ID ?? "";

    if (session === "") {
        throw new Refusal("`ready` runs in the design session itself, whose use of the harness it checks; no session is named here.");
    }

    const since = Math.max(0, ...Object.values(record.jobs).map((entry) => entry.ready));
    const use = harnessUseOf(harnessOf(root, session), since);
    const short = harnessShortfallOf(use, harnessMode(root) === "open-design");

    if (short.length > 0) {
        throw new Refusal(`Not ready for the critic: this session hasn't designed with the whole harness (DPR-1). First:\n${short.map((line) => `  - ${line}`).join("\n")}`);
    }
}

/** @returns Whether a process is alive. */
function alive(pid) {
    try {
        process.kill(pid, 0);

        return true;
    } catch {
        return false;
    }
}

/** @returns The value after a flag, and every value after a repeated flag. */
function valuesOf(args, flag) {
    return args.flatMap((arg, index) => (arg === flag && args[index + 1] !== undefined ? [args[index + 1]] : []));
}

async function main() {
    const args = process.argv.slice(2);
    const root = projectRoot();
    const config = await loadConfig(root);
    const files = filesOf(root, config);
    const state = stateOf(files.state);
    const now = Date.now();
    const [command, plan, ...rest] = args;

    if (command === "--notices" || command === "--overdue") {
        const lines = noticesOf(state, now, command === "--overdue");

        process.stdout.write(lines.length > 0 ? `${lines.join("\n")}\n` : "");

        return;
    }

    if (command === undefined) {
        const lines = Object.entries(state.plans).map(([name, record]) => `${name}: close ${closePhase(record, now)}; jobs ${Object.entries(record.jobs).map(([job, entry]) => `${job} ${String(entry.stage)}`).join(", ") || "none"}`);

        process.stdout.write(lines.length > 0 ? `${lines.join("\n")}\n` : "No plan is with the critic.\n");

        return;
    }

    if (command === "critic") {
        const session = process.env.CLAUDE_CODE_SESSION_ID ?? process.env.CLAUDE_SESSION_ID ?? "";
        const seat = state.seat;

        if (seat !== null && seat.session !== session && seat.pid > 0 && alive(seat.pid) && !args.includes("--take-over")) {
            throw new Refusal(`The critic's seat is held by ${String(seat.name || seat.session)}: talk to that session; a second critic is never started (DPR-11).`);
        }

        state.seat = { session, name: plan ?? "", since: now, pid: 0 };
        writeState(files.state, state);
        process.stdout.write(`You hold the standing critic's seat. Read ${config.design.lessons}, then run pnpm critique:clock wait --critic in the background.\n`);

        return;
    }

    if (command === "queue") {
        const queue = queueOf(state);

        process.stdout.write(queue.length > 0 ? `${queue.join("\n")}\n` : "Nothing waits on the critic.\n");

        return;
    }

    if (command === "wait") {
        state.seat = { ...(state.seat ?? { session: "", name: "", since: now }), pid: process.pid };
        writeState(files.state, state);

        for (let tries = 0; tries < 360; tries += 1) {
            const queue = queueOf(stateOf(files.state));

            if (queue.length > 0) {
                process.stdout.write(`${queue.join("\n")}\n`);

                return;
            }

            await sleep(10_000);
        }

        process.stdout.write("Nothing came in an hour: wait again.\n");

        return;
    }

    if (plan === undefined) {
        throw new Refusal(`Name the plan: pnpm critique:clock ${command} <plan> …`);
    }

    const record = planIn(state, plan);

    if (command === "ready") {
        const waiting = workRefusal(root);

        if (waiting !== undefined) {
            throw new Refusal(waiting);
        }

        harnessUsed(root, record);
    }

    const move = {
        command,
        plan,
        job: rest.find((arg) => jobId.test(arg)),
        last: rest.includes("--last"),
        rows: Number(valuesOf(rest, "--rows")[0] ?? 0),
        open: valuesOf(rest, "--open"),
        words: command === "reopen" ? (rest.find((arg) => !arg.startsWith("--")) ?? "") : "",
    };
    const said = step(state, move, now);

    if (command === "close" && move.open.length > 0) {
        const day = new Date(now).toISOString().slice(0, 10);
        const entries = move.open.map((finding) => `- ${day} · ${plan} · ${finding}`).join("\n");

        mkdirSync(dirname(files.unresolved), { recursive: true });
        appendFileSync(files.unresolved, `${existsSync(files.unresolved) ? "" : "# Unresolved issues\n\n"}${entries}\n`);
    }

    if (command === "ready" && !move.last && state.seat === null) {
        process.stdout.write("No standing critic holds the seat: put \"Start the critic: /critique\" under Needs you.\n");
    }

    writeState(files.state, state);
    process.stdout.write(`${said}\n`);
}

if (invokedDirectly(import.meta.url)) {
    try {
        await main();
    } catch (error) {
        if (!(error instanceof Refusal)) {
            throw error;
        }

        process.stderr.write(`${error.message}\n`);
        process.exitCode = 1;
    }
}
