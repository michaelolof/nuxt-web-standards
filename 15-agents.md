# 15 · Agents and tooling

How people and agents work in a project on this standard: the entry file every agent reads, the two MCP servers, the
hooks that hold the rules as the work happens, the skills, the ports and browsers each session keeps to itself, and the
commands. Everything here ships in `.standards/` and is wired by `pnpm standards:setup`
([ADO-6](16-adoption.md#ado-6--setup-writes-the-wiring-and-never-overwrites)).

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| AGT-1 | `AGENTS.md` is every agent's entry: it names the owner, points to the standard and the project's documents, and holds the project's own rules; `CLAUDE.md` is one line, `@AGENTS.md`. | `pnpm standards:check` (agents) |
| AGT-2 | The project's `.mcp.json` names OpenDesign and Playwright, each started by the standard's launcher; every folder a session can start in enables both. | `pnpm standards:check` (agents) |
| AGT-3 | Agent hooks hold the rules as the work happens: the lessons at session start, the design guard before a call, lint after an edit, the harness record after a design tool, the fast gate before a turn ends. | `pnpm standards:check` (agents) |
| AGT-4 | The git hooks run lint on a commit and the fast gate on a push, once the owner switches them on; CI runs the whole gate on every pull request. | `pnpm standards:check` (agents) |
| AGT-5 | The design skills ship with the standard (open-design, open-design-creator, critique, patterns) and are linked into the project, never copied and edited. | `pnpm standards:check` (agents) |
| AGT-6 | Every folder has its own ports, and every session that needs a server or browser of its own takes a free port, its own cache and an isolated profile, and cleans up after itself. | `.standards/tools/ports.mjs`, review |
| AGT-7 | An agent's memory points to the standard and holds no rule of its own; what an agent learns about how to work goes into the standard or the project's own rules. | review |
| AGT-8 | The owner's own hooks (Needs you, and no design questions) are installed once per machine, from the standard's templates. | review |
| AGT-9 | The commands are pnpm scripts, the same in every project, each with one job. | `pnpm standards:check` (scripts) |
| AGT-10 | Tool input carries characters, not escape sequences. | review |

---

## AGT-1 · `AGENTS.md` is every agent's entry

**Rule.**
- `AGENTS.md` at the project's root is the one file every agent and person reads first. It names the owner; says the
  standard (`.standards/`, its version) is mandatory; lists the project's documents and where they are; and holds the
  project's own rules under **This project's own rules**: its stores, its own server routes, its departures from the
  design system, its allowed ways out of the app, and any rule the owner set for this project alone.
- `CLAUDE.md` is one line, `@AGENTS.md`, so every agent reads the same file. Other editors' entry files point there too.
- `AGENTS.md` imports `.standards/RULES.md`, so every session starts with the one-liners in its context.

**Checked by.** `pnpm standards:check` (agents: both files exist, `CLAUDE.md` is `@AGENTS.md`, `AGENTS.md` has the owner
and the own-rules section).

## AGT-2 · Two MCP servers, enabled in every folder

**Rule.**
- `.mcp.json` names `open-design` (`node .standards/tools/mcp/open-design.mjs`) and `playwright`
  (`node .standards/tools/mcp/playwright.mjs`). The launchers pin their versions once, start Playwright on an isolated
  profile with its screenshots outside the repository, and start OpenDesign from its installed desktop app.
- Every folder listed in the config's `sessionFolders` (the app, each worktree, a documents folder) has the same
  `.mcp.json`, and its `.claude/settings.json` lists both in `enabledMcpjsonServers`
  ([DPR-2](11-design-process.md#dpr-2--the-harness-is-set-up-in-every-folder-a-session-starts-in)).

**Checked by.** `pnpm standards:check` (agents).

## AGT-3 · Agent hooks hold the rules as the work happens

**Rule.** `.claude/settings.json` (committed, never only a local file) wires these hooks, each a script in
`.standards/hooks/`:

| Event | Hook | What it does |
| --- | --- | --- |
| `SessionStart` | `lessons-at-start.mjs` | Prints the lessons in force, so the session starts knowing them |
| `PreToolUse` (edits, writes, shell, OpenDesign) | `design-guard.mjs` | Refuses a design change until the harness is open, and a hand-over until the loop is done ([DPR-1](11-design-process.md#dpr-1--design-runs-on-the-harness-or-not-at-all)) |
| `PostToolUse` (edits, writes) | `after-edit.mjs` | Lints the edited file (ESLint, Stylelint) and hands findings back; tells the session each new lesson once |
| `PostToolUse` (OpenDesign, Playwright, reads) | `harness-use.mjs` | Records the session's use of the harness, which the critic's `ready` reads |
| `Stop` | `before-stop.mjs` | Runs `pnpm gate:fast` when the turn leaves changes, and keeps the agent working until it passes; flags a critique close past its 30 minutes |

A hook that fails to run lets the work through and says so; a hook never loops (the stop hook runs once per stop).

**Checked by.** `pnpm standards:check` (agents: every hook above is wired in every session folder's settings).

## AGT-4 · Git hooks and CI

**Rule.**
- `.githooks/pre-commit` runs ESLint and Stylelint on the staged files and `pnpm standards:check`; `.githooks/pre-push`
  runs `pnpm gate:fast`. They run only once the owner sets `git config core.hooksPath .githooks`; an agent never changes
  that setting ([IMP-6](13-implementation-and-audits.md#imp-6--check-where-the-work-passes)).
- CI (`.github/workflows/gate.yml`) runs `pnpm gate` on every pull request and every push to the main branch, on the
  Node version `.nvmrc` pins.

**Checked by.** `pnpm standards:check` (agents: the hooks and the workflow exist and run what this rule says).

## AGT-5 · Skills ship with the standard

**Rule.**
- The standard ships four skills in `.standards/skills/`: `open-design` (the harness, step by step), `open-design-creator`
  (explorations with OpenDesign's generation), `critique` (the standing critic) and `patterns` (the pattern catalogue,
  read from the project's `design/PATTERNS.md`).
- Setup links each into `.claude/skills/<name>`; a project never copies one and edits it. A project's own skill sits
  beside them under its own name.

**Checked by.** `pnpm standards:check` (agents: each skill is linked).

## AGT-6 · Every session has its own ports and its own browser

**Rule.**
- Each folder (the app and each worktree) has its own ports, from `standards.config.mjs` (`ports`) or the folder's
  `.env` (`NUXT_PORT`, `STORYBOOK_PORT`, `E2E_PORT`), so worktrees run side by side
  ([LAY-16](01-project-layout.md#lay-16--a-folders-own-ports)).
- A session that needs its own server or browser (CO-20) takes a free port (`node .standards/tools/ports.mjs free`),
  gives Storybook its own `CACHE_DIR`, opens an isolated browser profile, and cleans up every resource before it finishes.
- A build that a running dev server would see is made in a scratch copy of the folder.

**Checked by.** `.standards/tools/ports.mjs`, review.

## AGT-7 · An agent's memory points to the standard

**Rule.** An agent's memory may hold facts about the person and pointers into the standard, never a rule of its own.
When the owner corrects how work is done, the correction goes into the standard or the project's own rules in the same
work ([CO-17](14-collaboration.md#co-17--every-correction-becomes-a-rule)); the memory, if anything, points to it.

**Why.** The work should be as good whichever person, model or agent does it, and a rule held in one agent's memory is
broken by every other.

**Checked by.** review.

## AGT-8 · The owner's own hooks

**Rule.** Two hooks hold the owner's standing rules across every project, installed once per machine in the owner's
global agent settings, from `.standards/templates/owner/`:
- `no-design-questions.py` (a `Stop` hook) sends a session back once when its final message puts a design choice, or a
  matter between the sessions, to the owner ([CO-29](14-collaboration.md#co-29--design-choices-are-the-designers),
  [CO-30](14-collaboration.md#co-30--sessions-settle-what-is-between-them));
- `owner-inbox.py` (a `Stop` hook) turns each **Needs you** item into one notification
  ([CO-32](14-collaboration.md#co-32--what-needs-the-owner-goes-under-needs-you)).

**Checked by.** review.

## AGT-9 · The commands

**Rule.** The commands are pnpm scripts, the same in every project, each with one job. Setup adds them to
`package.json`; `pnpm standards:check` reports one missing or changed.

| Command | What it does | Run when |
| --- | --- | --- |
| `pnpm dev` | Nuxt's dev server on the folder's `NUXT_PORT`, with the mock where there is one | The owner develops; an agent never starts it (CO-20) |
| `pnpm build` / `pnpm build:staging` | A production build; a staging build with the mock and the API docs | Before a deploy; before the end-to-end suite |
| `pnpm lint` | ESLint, Stylelint, and `pnpm standards:check` | Every change |
| `pnpm lint:fix` | ESLint and Stylelint with `--fix` | To format |
| `pnpm typecheck` | `nuxt typecheck` | Every change |
| `pnpm test` | Unit tests, the tooling's tests and the standard's own rule tests | Every change |
| `pnpm test:integration` | The server's forwarding and protocols against a fresh mock | Server boundaries change |
| `pnpm test:e2e` | Browser journeys against a staging build on `E2E_PORT` | A journey changes |
| `pnpm gate:fast` | `lint`, `typecheck`, `test` | Before every hand-over; the stop hook and pre-push run it |
| `pnpm gate` | `gate:fast`, `build-storybook`, `build:staging`, `test:e2e` | Before a merge; CI runs it |
| `pnpm storybook` / `pnpm build-storybook` | Storybook on `STORYBOOK_PORT`; its static build | The owner runs Storybook; the gate builds it |
| `pnpm standards:setup` | Writes the standard's wiring into the project, never overwriting | Adopting or upgrading the standard |
| `pnpm standards:check` | The project's layout, names, pages, patterns, stores, dependencies, agents and drift against the standard | Every change (in `lint`) |
| `pnpm standards:rules` | Prints the rules at a glance, or one chapter's | To read the rules |
| `pnpm design:harness open` / `look <story>…` | Opens the harness; looks at stories at every width and theme | Before and after a design change |
| `pnpm design:parity` | Compares the UI layer's parts with the design system's | A UI part changes |
| `pnpm inventory <words>` | Finds an existing part, pattern or component by name or words | Before building a part |
| `pnpm audit:stories --filter <stories>` | The visible audit of the stories named | Before a design hand-over |
| `pnpm critique:clock …` / `pnpm critique:lesson …` | The standing critic's queue; the lessons | Handing jobs to the critic; a correction |
| `pnpm contracts:pull` / `generate` / `check` / `drift` | The upstream's contracts ([CON-8](07-contracts.md#con-8--the-way-to-work-in-order)) | **Applies when** there's an upstream |

**Checked by.** `pnpm standards:check` (scripts).

## AGT-10 · Tool input carries characters, not escapes

**Rule.** In tool input (an edit, a write, a command), write the character itself (`—`, `›`, `é`), never a `\u` escape:
an escape lands in the file as six literal characters. Where a script must build a character, it builds it from its code
point.

**Why.** An escape written in tool input lands in the file as typed, and from there on the screen.

**Checked by.** review.
