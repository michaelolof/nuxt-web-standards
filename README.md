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
([CO-19](14-collaboration.md#co-19--only-the-owner-commits)):

```sh
git subtree add --prefix .standards https://github.com/michaelolof/nuxt-web-standards v0.1.0 --squash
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
once per machine from `templates/owner/` ([AGT-8](15-agents.md#agt-8--the-owners-own-hooks)).

### What changes in the project

| File | Written by setup | Holds |
| --- | --- | --- |
| `package.json` scripts, `packageManager`, the lint and test packages | merged, where missing | The commands ([AGT-9](15-agents.md#agt-9--the-commands)), pnpm's pin, what the lint and `gate:fast` load ([LAY-14](01-project-layout.md#lay-14--tooling)) |
| `standards.config.mjs` | if absent | The project's facts ([ADO-4](16-adoption.md#ado-4--the-projects-facts-are-one-config-file)) |
| `eslint.config.mjs`, `stylelint.config.mjs`, `vitest.config.ts` | if absent | Nuxt's lint composed with the standard's; the test projects |
| `.editorconfig`, `.npmrc`, `.nvmrc` | if absent | Formatting, exact pins and engine checks, the Node version |
| `AGENTS.md`, `CLAUDE.md` | if absent | The entry, the owner, the project's own rules |
| `.mcp.json`, `.claude/settings.json`, `.claude/skills/` | if absent, in every session folder | OpenDesign and Playwright, the hooks, the skills |
| `.githooks/`, `.github/workflows/gate.yml` | if absent | The git hooks and CI |
| `design/PATTERNS.md`, `design/lessons.md`, `design/departures.md`, `design/reviews/TEMPLATE.md` | if absent | The pattern catalogue's mapping, the lessons, the departures, the review note's template |
| The defects list (`documents.defects`) | if absent, and inside the project | Open test failures and visual defects ([IMP-12](13-implementation-and-audits.md#imp-12--open-defects-live-in-one-list)) |

A file that exists is left alone and reported with how it differs; `--force` replaces it, `--dry-run` writes nothing.
Setup never rewrites `nuxt.config.ts`: it says what that file still needs (Nuxt's ESLint module, with its formatting off,
[STY-1](02-style-and-naming.md#sty-1--the-tools-format-everything)), and `pnpm standards:check` holds it.

## This project's own rules

What holds for one project alone (its stores, its own server routes, its departures, its ways out of the app, a rule the
owner set for it) goes in its `AGENTS.md`, under **This project's own rules**, as `OWN-` items in the standard's format
([ADO-5](16-adoption.md#ado-5--the-projects-own-rules-sit-in-agentsmd)). A rule that holds for every project comes back
here ([ADO-9](16-adoption.md#ado-9--a-rule-that-holds-for-every-project-changes-here)).

## How a project sticks to the rules

| Gate | When | What it runs |
| --- | --- | --- |
| Session start hook | A session starts | Prints the lessons in force |
| Design guard hook | Before every edit, write, shell command and OpenDesign call | Refuses a design change until the harness is open, a hand-over until the loop is done |
| After-edit hook | After an agent edits a file | ESLint and Stylelint on that file; a new lesson, once |
| Before-stop hook | Before an agent's turn ends with changes | `pnpm gate:fast` |
| Pre-commit | Every commit | ESLint and Stylelint on staged files, `pnpm standards:check` |
| Pre-push | Every push | `pnpm gate:fast` |
| CI | Every pull request | `pnpm gate`: lint, typecheck, unit tests, Storybook build, staging build, end-to-end journeys |
| The standing critic | Each design's jobs, and its close | One walk and one re-check per job, one pass at the close |
| Review | Every change | The rules marked "review" |

### Upgrading

`pnpm standards:check --remote` says whether the repository has a newer version tagged. The owner moves the pin:

```sh
git subtree pull --prefix .standards https://github.com/michaelolof/nuxt-web-standards v<next> --squash
```

Then read `CHANGELOG.md`, run `pnpm standards:setup` and `pnpm gate`, and list what the new rules find
([ADO-2](16-adoption.md#ado-2--pin-a-version-move-the-pin-to-upgrade)).

## Principles

- **One way to do each job.** One client, one way to read and write, one error type, one formatter per kind of value; a
  second way is a defect ([IMP-3](13-implementation-and-audits.md#imp-3--one-way-to-do-each-job)).
- **The source decides.** Where an upstream owns the domain, the app's server forwards and maps, and decides nothing
  ([SRV-1](06-server.md#srv-1--the-server-holds-no-business-rules)).
- **Six layers, each the one authority on its job**, designed and built in its own place
  ([CMP-1](04-layers.md#cmp-1--six-layers-each-in-its-place)).
- **The design system as it is written**, copied in, never edited, never another
  ([DSN-2](10-design.md#dsn-2--one-design-system-copied-in-never-edited)).
- **Design runs on the harness**: OpenDesign, its craft rules, Storybook and the standing critic, enforced by a hook
  ([DPR-1](11-design-process.md#dpr-1--design-runs-on-the-harness-or-not-at-all)).
- **A correction made once holds everywhere**: it becomes a rule, or a lesson every session hears
  ([CO-17](14-collaboration.md#co-17--every-correction-becomes-a-rule)).
- **The designer decides; the owner decides what isn't a design's**, and sessions settle what's between them
  ([CO-29](14-collaboration.md#co-29--design-choices-are-the-designers),
  [CO-30](14-collaboration.md#co-30--sessions-settle-what-is-between-them)).

## One feature, end to end

1. **Brief and plan.** The task's brief and its "Done when" lines; an HTML plan with every sub-task, and, where it
   designs, the experience end to end and a hand-off a cold session can start from (CO-2, CO-4, CO-5, CO-31).
2. **Contracts.** **Applies when** there's an upstream: the operations the feature calls, sourced from the upstream's
   document or proposed in its form, generated, and the mock's behaviour beside them (CON-8, MCK-4).
3. **Design.** On the harness: OpenDesign asked, the craft rules read, the journey written, the screens drawn as stories
   of the feature's own components from the pattern catalogue, read live from the mock (DPR-1, DSN-17, DSN-21, DPR-6).
4. **Build.** The feature's module, its area's queries, its page; each layer in its place (LAY-4, DAT-2, CMP-6).
5. **Look and audit.** Every changed story looked at in both themes at every width; the visible audit of only those
   stories; every flow walked to its end (DPR-10, IMP-10).
6. **Critique.** Each job to the standing critic; one walk, one re-check; the close (DPR-11).
7. **Gate.** `pnpm gate:fast`; `pnpm gate` before a merge (IMP-6).
8. **Hand over.** Requires approval, never Done; the completion document straight away (CO-8, CO-9). The owner alone
   marks Done (CO-10).

## What it covers

| Subject | Where |
| --- | --- |
| Setup | [ADO-1](16-adoption.md#ado-1--add-the-standard-to-a-project), [ADO-6](16-adoption.md#ado-6--setup-writes-the-wiring-and-never-overwrites), `tools/setup.mjs`, `templates/` |
| Coding style and guidelines | [02 · Style and naming](02-style-and-naming.md), [03 · Errors](03-errors.md), [04 · Layers](04-layers.md) |
| Tooling | [LAY-14](01-project-layout.md#lay-14--tooling), [15 · Agents and tooling](15-agents.md), `tools/` |
| Design | [10 · Design](10-design.md), [11 · Design process](11-design-process.md) |
| Linting | [STY-1](02-style-and-naming.md#sty-1--the-tools-format-everything), `lint/eslint.mjs`, `lint/rules/`, `lint/stylelint.mjs` |
| Formatting | [STY-1](02-style-and-naming.md#sty-1--the-tools-format-everything), `templates/editorconfig` |
| Libraries | [LAY-12](01-project-layout.md#lay-12--check-before-adding-dependencies), [LAY-13](01-project-layout.md#lay-13--the-standards-libraries) |
| Gates | [IMP-6](13-implementation-and-audits.md#imp-6--check-where-the-work-passes), [AGT-3](15-agents.md#agt-3--agent-hooks-hold-the-rules-as-the-work-happens), [AGT-4](15-agents.md#agt-4--git-hooks-and-ci) |
| Commands and how they're used | [AGT-9](15-agents.md#agt-9--the-commands) |
| MCP servers | [AGT-2](15-agents.md#agt-2--two-mcp-servers-enabled-in-every-folder), [DPR-2](11-design-process.md#dpr-2--the-harness-is-set-up-in-every-folder-a-session-starts-in), `tools/mcp/` |
| Design to implementation to testing | [One feature, end to end](#one-feature-end-to-end), [12 · Testing](12-testing.md) |
| Auditing | [IMP-9](13-implementation-and-audits.md#imp-9--an-audit-numbers-every-finding) to [IMP-11](13-implementation-and-audits.md#imp-11--behaviour-audits-on-a-running-app), [IMP-15](13-implementation-and-audits.md#imp-15--an-audit-of-flows-starts-from-the-screens) |
| Integration | [06 · Server](06-server.md), [07 · Contracts](07-contracts.md), [08 · Mocks](08-mocks.md) |
| Where design and local runs get their data | [MCK-1](08-mocks.md#mck-1--the-mock-shares-the-nuxt-listener) (a developer's machine), [MCK-10](08-mocks.md#mck-10--the-mocks-state) (which copy each place reads), [MCK-11](08-mocks.md#mck-11--stories-and-local-tests-use-the-mocks-data), [DPR-6](11-design-process.md#dpr-6--a-story-reads-the-mock-live) (stories), [TST-5](12-testing.md#tst-5--the-upstreams-data-is-the-mocks), [TST-10](12-testing.md#tst-10--end-to-end-journeys) (tests) |
| Collaboration rules | [14 · Collaboration](14-collaboration.md) |
| Patterns | [DSN-21](10-design.md#dsn-21--the-pattern-catalogue), [CMP-4](04-layers.md#cmp-4--a-pattern-is-what-more-than-one-feature-draws) |
| Shell components | [CMP-5](04-layers.md#cmp-5--one-shell-drawn-once), [DSN-9](10-design.md#dsn-9--a-composite-has-one-implementation), P-09 |
| Features | [LAY-4](01-project-layout.md#lay-4--one-flat-module-per-feature), [CMP-7](04-layers.md#cmp-7--screens-hold-business-logic-only) |
| Security | [09 · Security](09-security.md) |

## Documents

| Document | Holds |
| --- | --- |
| [RULES.md](RULES.md) | Every rule in one line, generated from the chapters |
| [01](01-project-layout.md) to [16](16-adoption.md) | The chapters |
| [decisions.md](decisions.md) | Why the standard is shaped as it is, and what became of a withdrawn rule |
| [CHANGELOG.md](CHANGELOG.md) | What changed in each version |
| `lint/` | The ESLint and Stylelint configs and the standard's own rules, with their tests |
| `tools/` | Setup, the checks, the generator, the harness, the critic's tools, the ports, the MCP launchers |
| `hooks/` | The agent hooks |
| `skills/` | open-design, open-design-creator, critique, patterns |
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

Version 0.1.0, drafted 19 December 2026. Owner: the repository's owner. Proven on two fresh Nuxt 4 apps wired by setup,
one of them as `nuxi init` makes it, changed only as setup and the check said; both pass `pnpm gate:fast` (ESLint,
Stylelint, `pnpm standards:check`, `nuxt typecheck`, their tests and the standard's own). Not yet adopted by a project.
