# Nuxt web standards

How a Nuxt web app is designed, built, tested, audited and handed over, by people and agents alike, with the same
quality whoever does the work. It belongs to no project: each rule says why it holds for any of them, and what differs
between projects is one config file.

The standard is mandatory for every person, model or agent working on a project that carries it. A project pins a
version into `.standards/` and never edits it. Rules are read in `RULES.md` (one line each) and in the chapter that
holds them (the rule, why, an example, and what checks it).

## Install

The standard is installed from its repository, [github.com/michaelolof/nuxt-web-standards](https://github.com/michaelolof/nuxt-web-standards),
at a tagged version. It isn't an npm package.

### 1. Add it to a project

From the project's root, the owner adds a tagged version and runs setup. `git subtree` needs a project with at least one
commit and nothing uncommitted, and makes its own commit, so an agent never runs it
([CO-19](18-collaboration.md#co-19--only-the-owner-commits)):

```sh
git subtree add --prefix .standards https://github.com/michaelolof/nuxt-web-standards v0.2.0 --squash
node .standards/tools/setup.mjs          # later: pnpm standards:setup
pnpm install
pnpm standards:check
```

### 2. Make it block merges

CI runs `pnpm gate` on every pull request (`.github/workflows/gate.yml`, written by setup). `pnpm lint` inside it runs
`pnpm standards:check`, so drifting from the standard fails CI. Switch the git hooks on once per clone:
`git config core.hooksPath .githooks`.

### 3. Everyone else

Agents read `AGENTS.md` (and `CLAUDE.md`, which is `@AGENTS.md`), which imports `RULES.md`. The agent hooks, the two MCP
servers and the skills are wired by setup in every folder a session can start in. The owner installs the two owner hooks
once per machine from `templates/owner/` ([AGT-8](19-agents.md#agt-8--the-owners-own-hooks)).

### What changes in the project

| File | Written by setup | Holds |
| --- | --- | --- |
| `package.json` scripts, `packageManager`, the lint and test packages | merged, where missing | The commands ([AGT-9](19-agents.md#agt-9--the-commands)), pnpm's pin, what the lint and `gate:fast` load ([LAY-14](01-project-layout.md#lay-14--tooling)) |
| `standards.config.mjs` | if absent | The project's facts ([ADO-4](20-adoption.md#ado-4--the-projects-facts-are-one-config-file)) |
| `eslint.config.mjs`, `stylelint.config.mjs`, `vitest.config.ts` | if absent | Nuxt's lint composed with the standard's; the test projects |
| `.editorconfig`, `.npmrc`, `.nvmrc` | if absent | Formatting, exact pins and engine checks, the Node version |
| `AGENTS.md`, `CLAUDE.md` | if absent | The entry, the owner, the project's own rules |
| `.mcp.json`, `.claude/settings.json`, `.claude/skills/` | if absent, in every session folder | OpenDesign and Playwright, the hooks, the skills |
| `.githooks/`, `.github/workflows/gate.yml` | if absent | The git hooks and CI |
| `.gitignore` | `/temp/` added, where missing | The folder every screenshot, report and scratch file goes in ([LAY-17](01-project-layout.md#lay-17--throwaway-output-goes-in-temp)) |
| `design/PATTERNS.md`, `design/lessons.md`, `design/departures.md`, `design/reviews/TEMPLATE.md` | if absent | The pattern catalogue's mapping, the lessons, the departures, the review note's template |
| The defects list (`documents.defects`) | if absent, and inside the project | Open test failures and visual defects ([IMP-12](17-implementation-and-audits.md#imp-12--open-defects-live-in-one-list)) |

A file that exists is left alone and reported with how it differs; `--force` replaces it, `--dry-run` writes nothing.
Setup never rewrites `nuxt.config.ts`: it says what that file still needs (Nuxt's ESLint module, with its formatting off,
[STY-1](02-style-and-naming.md#sty-1--the-tools-format-everything)), and `pnpm standards:check` holds it.

## This project's own rules

What holds for one project alone (its stores, its own server routes, its departures, its ways out of the app, a rule the
owner set for it) goes in its `AGENTS.md`, under **This project's own rules**, as `OWN-` items in the standard's format
([ADO-5](20-adoption.md#ado-5--the-projects-own-rules-sit-in-agentsmd)). A rule that holds for every project comes back
here ([ADO-9](20-adoption.md#ado-9--a-rule-that-holds-for-every-project-changes-here)).

## How a project sticks to the rules

| Gate | When | What it runs |
| --- | --- | --- |
| Session start hook | A session starts | Prints the lessons in force |
| Design guard hook | Before every edit, write, shell command and OpenDesign call | Refuses a design change until the harness is open, a hand-over until the loop is done |
| Throwaway guard hook | Before every write and Playwright call | Refuses a screenshot, snapshot or other throwaway file anywhere but `temp/` |
| After-edit hook | After an agent edits a file | ESLint and Stylelint on that file; a new lesson, once |
| Before-stop hook | Before an agent's turn ends with changes | `pnpm gate:fast`; throwaway files left outside `temp/` |
| Pre-commit | Every commit | ESLint and Stylelint on staged files, `pnpm standards:check` |
| Pre-push | Every push | `pnpm gate:fast` |
| CI | Every pull request | `pnpm gate`, in the pinned Playwright image: lint, typecheck, unit tests, Storybook build, the visual gate on the stories the change touched, staging build, end-to-end journeys; every story only in a run started by hand with the owner's words |
| The check tools | Every audit, visual compare, look, critic's job and hand-over | Refuse a run with no scope, the whole of Storybook without the owner's words, a re-check wider than the last round's failures and changes, and any check while an item on the work list (`pnpm work`) isn't built |
| The standing critic | Each design's jobs, and its close | One walk per job, then re-checks of only what the fixes changed, each round smaller; one pass at the close |
| Review | Every change | The rules marked "review" |

### Upgrading

`pnpm standards:check --remote` says whether the repository has a newer version tagged. The owner moves the pin:

```sh
git subtree pull --prefix .standards https://github.com/michaelolof/nuxt-web-standards v<next> --squash
```

Then read `CHANGELOG.md`, run `pnpm standards:setup` and `pnpm gate`, and list what the new rules find
([ADO-2](20-adoption.md#ado-2--pin-a-version-move-the-pin-to-upgrade)).

## Principles

- **One way to do each job.** One client, one way to read and write, one error type, one formatter per kind of value; a
  second way is a defect ([IMP-3](17-implementation-and-audits.md#imp-3--one-way-to-do-each-job)).
- **The source decides.** Where an upstream owns the domain, the app's server forwards and maps, and decides nothing
  ([SRV-1](06-server.md#srv-1--the-server-holds-no-business-rules)).
- **Six layers, each the one authority on its job**, designed and built in its own place
  ([CMP-1](04-layers.md#cmp-1--six-layers-each-in-its-place)).
- **One design system, built from its foundations up**: the brief, then tokens in three tiers from one source, each
  foundation by its method, the parts and patterns on them, proven pixel-true before any screen uses them; or an
  adopted system, copied in and never edited, with the project's roles over it
  ([SYS-1](10-design-system.md#sys-1--build-it-in-order-one-proven-layer-at-a-time),
  [SYS-4](10-design-system.md#sys-4--one-design-system-built-or-adopted)).
- **No product's design decisions.** The standard gives the method, the architecture and the checks; every value and
  every pattern is the project's own ([14 · Design](14-design.md)).
- **Built around OpenDesign, Storybook and Playwright**: OpenDesign designs, reading the system's generated
  `DESIGN.md`; Storybook is where the system and every screen are seen, tested and audited together; Playwright
  automates the looking ([SYS-18](10-design-system.md#sys-18--built-around-opendesign-storybook-and-playwright)).
- **Design runs on the harness**: OpenDesign, its craft rules, Storybook and the standing critic, enforced by a hook
  ([DPR-1](15-design-process.md#dpr-1--design-runs-on-the-harness-or-not-at-all)).
- **Research, only when the owner asks**: before planning, the best experience for a feature, from the north star and
  global best practice rather than the code, argued by a council for and against on two models and settled by
  evidence. It's documentation, user flows and grey wireframes, and needs no harness
  ([21 · Research](21-research.md)).
- **Check only what you changed, once everything is built, in rounds that narrow.** Given N items, list them
  (`pnpm work start`) and build all N first;
  then test and audit only what they changed; write down every issue and fix them all; then re-check only what the
  fixes changed, and again until nothing is open. The whole visual suite runs only on the owner's word
  ([IMP-8](17-implementation-and-audits.md#imp-8--build-every-item-then-check-what-changed-and-narrow),
  [IMP-18](17-implementation-and-audits.md#imp-18--test-and-audit-only-what-you-changed)).
- **Throwaway output goes in `temp/`**: every screenshot, snapshot, report and scratch file, at the project's root and
  ignored by git, never in a tracked folder ([LAY-17](01-project-layout.md#lay-17--throwaway-output-goes-in-temp)).
- **A correction made once holds everywhere**: it becomes a rule, or a lesson every session hears
  ([CO-17](18-collaboration.md#co-17--every-correction-becomes-a-rule)).
- **The designer decides; the owner decides what isn't a design's**, and sessions settle what's between them
  ([CO-29](18-collaboration.md#co-29--design-choices-are-the-designers),
  [CO-30](18-collaboration.md#co-30--sessions-settle-what-is-between-them)).

## One feature, end to end

Before it, and only when the owner asks: **research**, the feature's best experience argued by a council and written
up as user flows and wireframes, which the plan then starts from (RES-1, RES-4).

1. **Brief and plan.** The task's brief and its "Done when" lines; an HTML plan with every sub-task, and, where it
   designs, the experience end to end and a hand-off a cold session can start from (CO-2, CO-4, CO-5, CO-31).
2. **Contracts.** **Applies when** there's an upstream: the operations the feature calls, sourced from the upstream's
   document or proposed in its form, generated, and the mock's behaviour beside them (CON-8, MCK-4).
3. **Design.** On the harness: OpenDesign asked, the craft rules read, the journey written, the screens drawn as stories
   of the feature's own components from the pattern catalogue, read live from the mock (DPR-1, DSN-7, PRT-10, DPR-6).
4. **Build.** The feature's module, its area's queries, its page; each layer in its place (LAY-4, DAT-2, CMP-6).
5. **Look and audit, once every item is built.** Every changed story looked at in every mode at every width; the
   visible audit and the visual compare of only those stories; every flow walked to its end; every moved baseline
   meant; every issue written down, all fixed in one pass, and the re-check only what the fixes changed, until nothing
   is open (IMP-8, IMP-18, DPR-10, IMP-10, VIS-7).
6. **Critique.** Each job to the standing critic; one walk, then re-checks that narrow; the close (DPR-11).
7. **Gate.** `pnpm gate:fast`; `pnpm gate` before a merge (IMP-6).
8. **Hand over.** Requires approval, never Done; the completion document straight away (CO-8, CO-9). The owner alone
   marks Done (CO-10).

## What it covers

| Subject | Where |
| --- | --- |
| Setup | [ADO-1](20-adoption.md#ado-1--add-the-standard-to-a-project), [ADO-6](20-adoption.md#ado-6--setup-writes-the-wiring-and-never-overwrites), `tools/setup.mjs`, `templates/` |
| Coding style and guidelines | [02 · Style and naming](02-style-and-naming.md), [03 · Errors](03-errors.md), [04 · Layers](04-layers.md) |
| Tooling | [LAY-14](01-project-layout.md#lay-14--tooling), [19 · Agents and tooling](19-agents.md), `tools/` |
| Building a design system | [10 · Design system](10-design-system.md) (the brief, the architecture, the token source, Storybook, governance), [11 · Foundations](11-foundations.md) (colour, type, space, size, layout, shape, depth, motion, icons, imagery, charts, states, content) |
| Parts and patterns on it | [12 · Parts and patterns](12-parts-and-patterns.md) |
| Pixel-perfect, and kept so | [13 · Visual verification](13-visual-verification.md) |
| Designing screens from it | [14 · Design](14-design.md), [15 · Design process](15-design-process.md) |
| Linting | [STY-1](02-style-and-naming.md#sty-1--the-tools-format-everything), `lint/eslint.mjs`, `lint/rules/`, `lint/stylelint.mjs` |
| Formatting | [STY-1](02-style-and-naming.md#sty-1--the-tools-format-everything), `templates/editorconfig` |
| Libraries | [LAY-12](01-project-layout.md#lay-12--check-before-adding-dependencies), [LAY-13](01-project-layout.md#lay-13--the-standards-libraries) |
| Gates | [IMP-6](17-implementation-and-audits.md#imp-6--check-where-the-work-passes), [AGT-3](19-agents.md#agt-3--agent-hooks-hold-the-rules-as-the-work-happens), [AGT-4](19-agents.md#agt-4--git-hooks-and-ci) |
| Commands and how they're used | [AGT-9](19-agents.md#agt-9--the-commands) |
| MCP servers | [AGT-2](19-agents.md#agt-2--two-mcp-servers-enabled-in-every-folder), [DPR-2](15-design-process.md#dpr-2--the-harness-is-set-up-in-every-folder-a-session-starts-in), `tools/mcp/` |
| Design to implementation to testing | [One feature, end to end](#one-feature-end-to-end), [16 · Testing](16-testing.md) |
| What a test or audit covers, and the order of work | [IMP-8](17-implementation-and-audits.md#imp-8--build-every-item-then-check-what-changed-and-narrow), [IMP-18](17-implementation-and-audits.md#imp-18--test-and-audit-only-what-you-changed), [VIS-8](13-visual-verification.md#vis-8--the-visual-gate-runs-on-what-each-change-touched) |
| Screenshots and throwaway data | [LAY-17](01-project-layout.md#lay-17--throwaway-output-goes-in-temp) |
| The design system in OpenDesign, Storybook and Playwright | [SYS-13](10-design-system.md#sys-13--designmd-is-generated-and-opendesign-reads-it), [SYS-18](10-design-system.md#sys-18--built-around-opendesign-storybook-and-playwright) |
| Auditing | [IMP-9](17-implementation-and-audits.md#imp-9--an-audit-numbers-every-finding) to [IMP-11](17-implementation-and-audits.md#imp-11--behaviour-audits-on-a-running-app), [IMP-15](17-implementation-and-audits.md#imp-15--an-audit-of-flows-starts-from-the-screens) |
| Integration | [06 · Server](06-server.md), [07 · Contracts](07-contracts.md), [08 · Mocks](08-mocks.md) |
| Where design and local runs get their data | [MCK-1](08-mocks.md#mck-1--the-mock-shares-the-nuxt-listener) (a developer's machine), [MCK-10](08-mocks.md#mck-10--the-mocks-state) (which copy each place reads), [MCK-11](08-mocks.md#mck-11--stories-and-local-tests-use-the-mocks-data), [DPR-6](15-design-process.md#dpr-6--a-story-reads-the-mock-live) (stories), [TST-5](16-testing.md#tst-5--the-upstreams-data-is-the-mocks), [TST-10](16-testing.md#tst-10--end-to-end-journeys) (tests) |
| Collaboration rules | [18 · Collaboration](18-collaboration.md) |
| Research before planning, when the owner asks | [21 · Research](21-research.md), the `research` skill, `tools/research.mjs` |
| Patterns | [PRT-10](12-parts-and-patterns.md#prt-10--patterns-are-the-projects-own-in-one-catalogue), [CMP-4](04-layers.md#cmp-4--a-pattern-is-what-more-than-one-feature-draws) |
| Shell components | [CMP-5](04-layers.md#cmp-5--one-shell-drawn-once), [DSN-6](14-design.md#dsn-6--a-composite-has-one-implementation), [PRT-11](12-parts-and-patterns.md#prt-11--layouts-and-the-shell-are-built-from-the-parts) |
| Features | [LAY-4](01-project-layout.md#lay-4--one-flat-module-per-feature), [CMP-7](04-layers.md#cmp-7--screens-hold-business-logic-only) |
| Security | [09 · Security](09-security.md) |

## Documents

| Document | Holds |
| --- | --- |
| [RULES.md](RULES.md) | Every rule in one line, generated from the chapters |
| [01](01-project-layout.md) to [21](21-research.md) | The chapters |
| [decisions.md](decisions.md) | Why the standard is shaped as it is, and what became of a withdrawn rule |
| [CHANGELOG.md](CHANGELOG.md) | What changed in each version |
| `lint/` | The ESLint and Stylelint configs and the standard's own rules, with their tests |
| `tools/` | Setup, the checks, the generator, the harness, the critic's tools, the ports, the MCP launchers |
| `hooks/` | The agent hooks |
| `skills/` | open-design, open-design-creator, critique, patterns, research |
| `templates/` | Everything setup writes, and the owner's own hooks |

## How it's enforced

Each rule's **Checked by** line names its check. "Review" means no tool checks it: the author and the reviewer do. A rule
that keeps breaking moves left: from review to a lint rule or a check, and from there into a component that allows only
the right way.

```sh
pnpm install --frozen-lockfile     # the lint packages the standard's own tests load
node tools/standards.mjs           # regenerate RULES.md and MANIFEST.json, after any change
node tools/standards.mjs --check   # the standard is whole: sections, tables, links, one-liners, manifest
pnpm test                          # the standard's own tests: lint rules, checks, setup, harness, critic
```

## Status

Version 0.2.0, 22 December 2026. Owner: the repository's owner. Not yet adopted by a project.

- **Adopting a system:** proven on two fresh Nuxt 4 apps wired by setup, one of them as `nuxi init` makes it, and
  upgraded from 0.1.0 by the changelog's steps; both pass `pnpm gate:fast` (ESLint, Stylelint,
  `pnpm standards:check`, `nuxt typecheck`, their tests and the standard's own).
- **Building a system:** proven on a fresh Nuxt 4 app that ran `pnpm tokens:init` and filled every value by the
  foundations' methods: two themes and two motion contexts, contrast met in every mode, fonts checked against their
  files, a part on component tokens. It passes `pnpm gate:fast`, builds Storybook, and its 168 visual shots match
  their baselines with no pixel differing. The shots ran on the workstation's browser: the pinned image's run, which CI
  does, is not yet proven.
