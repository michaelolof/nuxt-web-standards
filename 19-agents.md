# 19 · Agents and tooling

How people and agents work in a project on this standard: the entry file every agent reads, the two MCP servers, the
hooks that hold the rules as the work happens, the skills, the ports and browsers each session keeps to itself, and the
commands. Everything here ships in `.standards/` and is wired by `pnpm standards:setup`
([ADO-6](20-adoption.md#ado-6--setup-writes-the-wiring-and-never-overwrites)).

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| AGT-1 | `AGENTS.md` is every agent's entry: it names the owner, points to the standard and the project's documents, and holds the project's own rules; `CLAUDE.md` is one line, `@AGENTS.md`. | `pnpm standards:check` (agents) |
| AGT-2 | The project's `.mcp.json` names OpenDesign and Playwright, each started by the standard's launcher; every folder a session can start in enables both. | `pnpm standards:check` (agents) |
| AGT-3 | Agent hooks hold the rules as the work happens: the lessons at session start, the design and throwaway guards before a call, lint after an edit, the harness record after a design tool, the fast gate and stray throwaway files at a turn's end. | `pnpm standards:check` (agents) |
| AGT-4 | Git hooks, once the owner switches them on, lint a commit and run the fast gate on a push; CI runs the gate on every pull request, comparing the stories it touched; every story only in a hand-started run with the owner's words. | `pnpm standards:check` (agents) |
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
  profile with everything it writes (screenshots, snapshots, traces) in `temp/playwright/`
  ([LAY-17](01-project-layout.md#lay-17--throwaway-output-goes-in-temp)), and start OpenDesign from its installed
  desktop app.
- Every folder listed in the config's `sessionFolders` (the app, each worktree, a documents folder) has the same
  `.mcp.json`, and its `.claude/settings.json` lists both in `enabledMcpjsonServers`
  ([DPR-2](15-design-process.md#dpr-2--the-harness-is-set-up-in-every-folder-a-session-starts-in)).

**Checked by.** `pnpm standards:check` (agents).

## AGT-3 · Agent hooks hold the rules as the work happens

**Rule.** `.claude/settings.json` (committed, never only a local file) wires these hooks, each a script in
`.standards/hooks/`:

| Event | Hook | What it does |
| --- | --- | --- |
| `SessionStart` | `lessons-at-start.mjs` | Prints the lessons in force, so the session starts knowing them |
| `PreToolUse` (edits, writes, shell, OpenDesign) | `design-guard.mjs` | Refuses a design change until the harness is open, and a hand-over until the loop is done ([DPR-1](15-design-process.md#dpr-1--design-runs-on-the-harness-or-not-at-all)) |
| `PreToolUse` (writes, Playwright) | `throwaway-guard.mjs` | Refuses a screenshot, snapshot, trace or other throwaway file written anywhere but `temp/` ([LAY-17](01-project-layout.md#lay-17--throwaway-output-goes-in-temp)) |
| `PostToolUse` (edits, writes) | `after-edit.mjs` | Lints the edited file (ESLint, Stylelint) and hands findings back; tells the session each new lesson once |
| `PostToolUse` (OpenDesign, Playwright, reads) | `harness-use.mjs` | Records the session's use of the harness, which the critic's `ready` reads |
| `Stop` | `before-stop.mjs` | Runs `pnpm gate:fast` when the turn leaves changes, and keeps the agent working until it passes; names the items on the work list not built yet (IMP-8); lists throwaway files left outside `temp/` and keeps the agent working until they're moved or removed; flags a critique close past its 30 minutes |

A hook that fails to run lets the work through and says so; a hook never loops (the stop hook runs once per stop).

**Checked by.** `pnpm standards:check` (agents: every hook above is wired in every session folder's settings).

## AGT-4 · Git hooks and CI

**Rule.**
- `.githooks/pre-commit` runs ESLint and Stylelint on the staged files and `pnpm standards:check`; `.githooks/pre-push`
  runs `pnpm gate:fast`. They run only once the owner sets `git config core.hooksPath .githooks`; an agent never changes
  that setting ([IMP-6](17-implementation-and-audits.md#imp-6--check-where-the-work-passes)).
- CI (`.github/workflows/gate.yml`) runs `pnpm gate` on every pull request and every push to the main branch, on the
  Node version `.nvmrc` pins, inside the Playwright image pinned to the project's `@playwright/test`
  ([VIS-6](13-visual-verification.md#vis-6--baselines-are-made-where-the-gate-runs-them)), and keeps the visual gate's
  report (`temp/visual/`) when it fails. Its visual gate compares the stories the pull request (or the push) changed,
  against its base ([VIS-8](13-visual-verification.md#vis-8--the-visual-gate-runs-on-what-each-change-touched)).
- Every story is compared only in a run started by hand (the workflow's `every_story` input), with the owner's words
  that asked for it in `because`
  ([IMP-18](17-implementation-and-audits.md#imp-18--test-and-audit-only-what-you-changed)).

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
  `.env` (`NUXT_PORT`, `STORYBOOK_PORT`, `E2E_PORT`, `VISUAL_PORT`), so worktrees run side by side
  ([LAY-16](01-project-layout.md#lay-16--a-folders-own-ports)).
- A session that needs its own server or browser (CO-20) takes a free port (`node .standards/tools/ports.mjs free`),
  gives Storybook its own `CACHE_DIR`, opens an isolated browser profile, and cleans up every resource before it finishes.
- A build that a running dev server would see is made in a scratch copy of the folder.

**Checked by.** `.standards/tools/ports.mjs`, review.

## AGT-7 · An agent's memory points to the standard

**Rule.** An agent's memory may hold facts about the person and pointers into the standard, never a rule of its own.
When the owner corrects how work is done, the correction goes into the standard or the project's own rules in the same
work ([CO-17](18-collaboration.md#co-17--every-correction-becomes-a-rule)); the memory, if anything, points to it.

**Why.** The work should be as good whichever person, model or agent does it, and a rule held in one agent's memory is
broken by every other.

**Checked by.** review.

## AGT-8 · The owner's own hooks

**Rule.** Two hooks hold the owner's standing rules across every project, installed once per machine in the owner's
global agent settings, from `.standards/templates/owner/`:
- `no-design-questions.py` (a `Stop` hook) sends a session back once when its final message puts a design choice, or a
  matter between the sessions, to the owner ([CO-29](18-collaboration.md#co-29--design-choices-are-the-designers),
  [CO-30](18-collaboration.md#co-30--sessions-settle-what-is-between-them));
- `owner-inbox.py` (a `Stop` hook) turns each **Needs you** item into one notification
  ([CO-32](18-collaboration.md#co-32--what-needs-the-owner-goes-under-needs-you)).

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
| `pnpm test:visual --changed [<ref>]` / `--filter <stories>` | The stories of what changed (since `<ref>`, or since the last round: what failed and what changed since), or the stories named, in each mode and width, against their baselines, in the pinned Playwright image ([VIS-5](13-visual-verification.md#vis-5--every-part-pattern-and-shell-story-has-its-baselines)); refuses a run with no scope, and a re-check wider than the last round's failures and changes ([IMP-18](17-implementation-and-audits.md#imp-18--test-and-audit-only-what-you-changed)); `--update-snapshots` moves baselines | After `build-storybook`; `--changed` in `gate` |
| `pnpm test:visual --all --because "<words>"` | Every story, with the owner's words that asked for it | Only when the owner asks for the full suite |
| `pnpm gate` | `gate:fast`, `build-storybook`, `test:visual --changed`, `build:staging`, `test:e2e` | Before a merge; CI runs it |
| `pnpm storybook` / `pnpm build-storybook` | Storybook on `STORYBOOK_PORT`; its static build, in `temp/storybook/` | The owner runs Storybook; the gate builds it |
| `pnpm standards:setup` | Writes the standard's wiring into the project, never overwriting | Adopting or upgrading the standard |
| `pnpm standards:check` | The project's layout, names, pages, patterns, stores, dependencies, agents, tokens, fonts and drift against the standard | Every change (in `lint`) |
| `pnpm standards:rules` | Prints the rules at a glance, or one chapter's | To read the rules |
| `pnpm tokens:init` | Writes a built design system's starting files: its brief and records, its token source and resolver, its foundation pages, Storybook's config and the base stylesheet ([SYS-12](10-design-system.md#sys-12--the-tools-are-in-place-before-the-first-part)) | Starting a design system |
| `pnpm tokens:build` | Generates the tokens' CSS, SCSS, types, Storybook data and `DESIGN.md` from the source and the records; `--check` lists what's wrong; `--unused` the tokens nothing reads ([SYS-7](10-design-system.md#sys-7--tokens-have-one-source-in-the-standard-format)) | A token or a record changes; at each release of the system |
| `pnpm design:sync [--out <folder>]` | Puts `DESIGN.md`, the tokens and the faces into OpenDesign's catalogue as a design system, one way ([SYS-13](10-design-system.md#sys-13--designmd-is-generated-and-opendesign-reads-it)) | After `tokens:build`, before designing in OpenDesign |
| `pnpm design:harness open` / `look <story>…` | Opens the harness; looks at stories at every width and theme | Before and after a design change |
| `pnpm design:parity` | Compares the UI layer's parts with the design system's | A UI part changes |
| `pnpm inventory <words>` | Finds an existing part, pattern or component by name or words | Before building a part |
| `pnpm work start "<item>" …` / `add` / `built <n>` / `drop --because "<why>"` | The work list: the N items, each marked as it's built. Every check and hand-over waits until all are built; the list is in `temp/checks/work.json` | Before the first item is built, and again with the issues a check found ([IMP-8](17-implementation-and-audits.md#imp-8--build-every-item-then-check-what-changed-and-narrow)) |
| `pnpm audit:stories --changed [<ref>]` / `--filter <stories>` | The visible audit of the stories of what changed, or of those named, with the same scope and round rules as `test:visual`; its report in `temp/audit/` | Once every item is built, then after each round of fixes ([IMP-8](17-implementation-and-audits.md#imp-8--build-every-item-then-check-what-changed-and-narrow)) |
| `pnpm critique:clock …` / `pnpm critique:lesson …` | The standing critic's queue; the lessons | Handing jobs to the critic; a correction |
| `pnpm research:seat <feature> <name> --model <model> --brief <file> [--with <file>]…` / `pnpm research:key <feature>` | Runs one seat of research's council, headless and read-only, given only its research's files; writes `key.md` once every seat has sat ([RES-8](21-research.md#res-8--one-command-runs-every-seat)) | Only in research the owner asked for ([RES-1](21-research.md#res-1--research-is-the-owners-to-ask-for)) |
| `pnpm contracts:pull` / `generate` / `check` / `drift` | The upstream's contracts ([CON-8](07-contracts.md#con-8--the-way-to-work-in-order)) | **Applies when** there's an upstream |

**Checked by.** `pnpm standards:check` (scripts).

## AGT-10 · Tool input carries characters, not escapes

**Rule.** In tool input (an edit, a write, a command), write the character itself (`—`, `›`, `é`), never a `\u` escape:
an escape lands in the file as six literal characters. Where a script must build a character, it builds it from its code
point.

**Why.** An escape written in tool input lands in the file as typed, and from there on the screen.

**Checked by.** review.
