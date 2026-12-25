# 20 · Adoption

How a project takes the standard on, keeps it pinned, upgrades it, and gives back a rule that holds for every project.
The standard is a versioned repository, [github.com/michaelolof/nuxt-web-standards](https://github.com/michaelolof/nuxt-web-standards).
A project carries a pinned copy of it in `.standards/` and never edits it.

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| ADO-1 | A project adds the standard as a pinned copy in `.standards/` (a git subtree of a tagged version), then runs `pnpm standards:setup`. | `pnpm standards:check` (drift) |
| ADO-2 | The project pins one version, and upgrades by moving the pin, reading the changelog, and running setup and the gate. A version is released when it's tagged; until then it takes new work in. | `pnpm standards:check` (drift), review |
| ADO-3 | Nobody edits `.standards/`: a change to it fails the drift check; a project's own rule goes in its own rules. | `pnpm standards:check` (drift) |
| ADO-4 | The project's facts are one config file, `standards.config.mjs`, validated by every check. | `pnpm standards:check` (config) |
| ADO-5 | The project's own rules sit in `AGENTS.md`, under "This project's own rules", in the standard's rule format. | `pnpm standards:check` (agents) |
| ADO-6 | Setup writes the wiring (scripts, configs, hooks, MCP servers, templates) and never overwrites a file without `--force`; it reports what it wrote and what differs. | `pnpm test` (setup's tests) |
| ADO-7 | CI runs `pnpm gate`, which includes `pnpm standards:check`. | `pnpm standards:check` (agents) |
| ADO-8 | An existing project adopts in steps: setup, check, every finding listed in an audit, then fixed layer by layer, nothing visible changing. | review |
| ADO-9 | A rule that holds for every project changes in the standard's repository, with its Why, a new version and a changelog entry; never in a project's copy. | `node tools/standards.mjs --check` (the standard's own) |

---

## ADO-1 · Add the standard to a project

**Rule.** The owner adds the standard at a tagged version, then setup wires it:

```sh
git subtree add --prefix .standards https://github.com/michaelolof/nuxt-web-standards v0.2.0 --squash
node .standards/tools/setup.mjs
```

`git subtree` needs a project with at least one commit and nothing uncommitted, and makes its own commit, so only the
owner runs it ([CO-19](18-collaboration.md#co-19--only-the-owner-commits)). Setup adds the `standards:*` scripts, so
later runs are `pnpm standards:setup`.

A project that can't use a subtree unpacks the tag's archive instead. The drift check works the same:

```sh
mkdir .standards
curl -fL https://github.com/michaelolof/nuxt-web-standards/archive/refs/tags/v0.2.0.tar.gz | tar -xz --strip-components 1 -C .standards
```

**Checked by.** `pnpm standards:check` (drift: `.standards/MANIFEST.json` matches every file in `.standards/`).

## ADO-2 · Pin a version; move the pin to upgrade

**Rule.**
- The project carries one version (`.standards/VERSION`); `AGENTS.md` names it.
- To upgrade, the owner runs
  `git subtree pull --prefix .standards https://github.com/michaelolof/nuxt-web-standards v<next> --squash`. Then read
  `CHANGELOG.md` from the old version to the new; run `pnpm standards:setup` (it reports what changed in the wiring);
  run `pnpm gate`; list what the new rules find in the defects list or an audit.
- `pnpm standards:check --remote` also says whether a newer version is tagged in the repository that the standard's
  `package.json` names.
- Versions follow semver: a new rule a project may already break is a minor version; a rule removed or its meaning
  changed is a major one; a wording or a check's fix is a patch.
- A version is released when it's tagged. Until then it takes new work in: its changelog entry grows, and the next
  version starts only once it's tagged. Work waiting for the owner's approval is still unreleased.

**Why.** A number marks what projects can pin. A version no project can pin yet has nothing to protect, so starting
another beside it only splits one release's changes across two entries and sends a reader to two changelogs for one
upgrade.

**Checked by.** `pnpm standards:check` (drift), review.

## ADO-3 · Never edit `.standards/`

**Rule.** Nobody edits a file in `.standards/`. The drift check hashes every file against `MANIFEST.json` and fails on a
change, an addition or a removal. A project that needs something different writes its own rule (ADO-5); a fix that
every project needs goes to the standard (ADO-9).

**Why.** A standard edited in place stops being the standard: the next upgrade overwrites the change or fails on it.

**Checked by.** `pnpm standards:check` (drift).

## ADO-4 · The project's facts are one config file

**Rule.** `standards.config.mjs` at the project's root holds every fact the standard's rules and checks read, and
nothing else:

| Key | What it says |
| --- | --- |
| `owner` | Who owns the project's decisions |
| `designSystem` | Its `name`; its `origin`, `"built"` from the project's own tokens or `"adopted"` ([SYS-4](10-design-system.md#sys-4--one-design-system-built-or-adopted)); an adopted system's copied `source` folder and component `prefix` (never used for the project's files); its `tokenPrefix` (what follows `--` in its tokens' names, such as `app-`); a built system's `tokens` (the resolver and each generated file's path), `categories` (any token category beyond the grammar's), `modes` (for each modifier, the `attribute` CSS chooses its context by, a `media` query for a context when the attribute is absent, and the `colorScheme` each context gives the browser), `complete` (what each modifier's contexts must all set), `contrast` (the pairs measured in every mode) and `foundations` (the Storybook pages it must have); and `openDesign`, how OpenDesign lists it (`category`, `surface`, `description`), the `craft` rules a design on it applies, and which token fills each of OpenDesign's `slots` ([SYS-13](10-design-system.md#sys-13--designmd-is-generated-and-opendesign-reads-it)) |
| `uiPrefix`, `shellPrefix` | The prefixes of the UI and shell layers' file names |
| `typeScale` | For an adopted system, the tokens that set its type scale (a built one's are its typography tokens) |
| `themeRoles` | The file of the frame's colour roles, and the pairs that must meet contrast |
| `copy` | The interface's language variant, and `rtl` where the brief has a right-to-left language |
| `upstream` | The upstream's name, base-URL setting and contract paths, or `null` where the server forwards to none |
| `mocks` | `{}` where the upstream is mocked ([08 · Mocks](08-mocks.md) applies, and `standards:check` holds `pnpm dev:mocks` and the tests' own copies), or `null` |
| `ports` | The folder's default `nuxt`, `storybook`, `e2e` and `visual` ports |
| `documents` | The documents folder and its plans, completions, audits, register, defects and for-later paths; the north star (`northStar`) and the research folder (`research`) ([21 · Research](21-research.md)) |
| `research` | The `models` a research seat can sit on, each its `command`, the `folders` it installs itself in beside `PATH`, its `args`, and whether it takes the `prompt` on its `input` or as its last `argument`; and the `sides`, the model the seats `for` sit on and the one the seats `against` do ([RES-6](21-research.md#res-6--a-council-for-and-against), [RES-8](21-research.md#res-8--one-command-runs-every-seat)) |
| `design` | The pattern catalogue, lessons, departures and review notes' paths; the system's records (`system`) and its `DESIGN.md` (`digest`); the `widths` designs are looked at and captured at; the `visual` gate's sections |
| `temp` | The folders (`kept`) where a committed image or file of a throwaway kind belongs, such as `public/` and the visual baselines; everything else of that kind goes in `temp/` ([LAY-17](01-project-layout.md#lay-17--throwaway-output-goes-in-temp)) |
| `storybook` | The section titles |
| `outsideLinks` | The files allowed to take a person out of the app ([CMP-19](04-layers.md#cmp-19--leaving-the-app-is-a-decision)) |
| `stores` | The app's stores, each with its job ([DAT-9](05-data.md#dat-9--a-few-stores-for-the-apps-own-state)) |
| `lint` | Patterns of the seed's record references and words a screen may not stand in for a missing value ([CMP-15](04-layers.md#cmp-15--show-what-the-source-sent-or-nothing)) |
| `sessionFolders` | Every folder a session can start in |
| `greenfield` | Whether the project has users yet |

Every check reads it through `.standards/tools/config.mjs`, which fills defaults and refuses an unknown key or a missing
required one.

**Checked by.** `pnpm standards:check` (config).

## ADO-5 · The project's own rules sit in `AGENTS.md`

**Rule.** A rule that holds for this project alone (a store, an own route, a departure, an allowed way out, the owner's
rule for this project) goes in `AGENTS.md` under **This project's own rules**, as a numbered item with its Rule, Why and
Checked by, prefixed `OWN-`. It never contradicts the standard; where it narrows one, it names the rule it narrows.

**Checked by.** `pnpm standards:check` (agents: the section exists, and every `OWN-` item has its three parts).

## ADO-6 · Setup writes the wiring and never overwrites

**Rule.** `pnpm standards:setup` writes, from `.standards/templates/`: the `package.json` scripts (AGT-9) and its
`packageManager` pin where it has none, `eslint.config.mjs`, `stylelint.config.mjs`, `vitest.config.ts`, `.editorconfig`,
`.npmrc`, `.nvmrc`, `.mcp.json`, `.claude/settings.json`, the skills' links, `.githooks/`, `.github/workflows/gate.yml`,
`AGENTS.md`, `CLAUDE.md`, `standards.config.mjs`, `design/PATTERNS.md`, `design/lessons.md`, `design/departures.md`,
the review note's template (`design/reviews/TEMPLATE.md`), and the defects list where it sits inside the project. It
adds the packages the standard's lint loads where they're missing (LAY-14), and says what `nuxt.config.ts` still needs
(STY-1), which it never rewrites. A file that exists is left alone and reported; a script the standard fixes that
differs is reported too; `--force` replaces both, and `--dry-run` writes nothing. In every folder of `sessionFolders` it
writes the same `.mcp.json`, settings and skills' links, each pointing at the project's `.standards/`.

**Checked by.** `pnpm test` (setup's tests: it writes into an empty folder, leaves an existing file alone, and replaces
it only with `--force`).

## ADO-7 · CI runs the gate

**Rule.** CI runs `pnpm gate` on every pull request and every push to the main branch; `pnpm lint` inside it runs
`pnpm standards:check`, so a project that drifts from the standard fails CI.

**Checked by.** `pnpm standards:check` (agents: the workflow runs `pnpm gate`).

## ADO-8 · An existing project adopts in steps

**Rule.**
1. Add the standard and run setup (ADO-1).
2. Run `pnpm standards:check` and `pnpm lint` once, and list every finding in one audit
   ([IMP-9](17-implementation-and-audits.md#imp-9--an-audit-numbers-every-finding)), numbered, with its proposed action.
3. Fix it layer by layer, each a restructure that changes nothing visible
   ([IMP-4](17-implementation-and-audits.md#imp-4--a-restructure-changes-nothing-visible)), each ending green.
4. A rule the project can't meet yet is listed in the defects list with what would meet it; never a bulk suppression.

**Checked by.** review.

## ADO-9 · A rule that holds for every project changes here

**Rule.**
- A correction that holds for every project is written in a clone of the standard's
  [repository](https://github.com/michaelolof/nuxt-web-standards), never in a project's `.standards/`: in the chapter that
  holds its kind, with its check where it can be measured, and that check's tests.
- **It names no project.** The rule, its Why and its example hold for a reader who has never seen the project it came
  from. The Why gives the reason, never who said it, when, or about which screen. An example is about orders, customers
  and refunds, never one project's records, routes or plan numbers. The correction's own words stay in that project
  ([CO-17](18-collaboration.md#co-17--every-correction-becomes-a-rule)).
- `RULES.md` is regenerated (`node tools/standards.mjs`), `CHANGELOG.md` gains the entry, `VERSION` moves by semver, and
  `MANIFEST.json` is regenerated. `node tools/standards.mjs --check` and `node --test` pass before the owner tags it.
- `decisions.md` says why the standard is shaped as it is, and what became of a rule that was withdrawn.

**Checked by.** `node tools/standards.mjs --check` (every rule has its sections, every table row its section, every link
its target, every one-liner at most 45 words, no Why that dates or quotes one project's story, the manifest current);
review.
