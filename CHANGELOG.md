# Changelog

Every version of the standard, newest first. Versions follow semver: a new rule a project may already break is a minor
version, a rule removed or its meaning changed is a major one, a wording or a check's fix is a patch
([ADO-2](20-adoption.md#ado-2--pin-a-version-move-the-pin-to-upgrade)). Before 1.0.0, the minor number carries what
would be a major change (semver's item 4), so 0.x versions can break.

## 0.2.0 · 22 December 2026

How to build a design system, from its foundations, and keep it pixel-true; and research, the layer before planning,
when the owner asks for it. 306 rules in twenty-one chapters, 206 tests.

- **New chapters.** [10 · Design system](10-design-system.md) (SYS-1 to SYS-18): the order it's built in, the brief,
  the audit, the look, principles and voice, tokens in three tiers in the W3C Design Tokens format with its resolver,
  the naming grammar, modes as modifiers, Storybook as its home, its `DESIGN.md` in OpenDesign's form, how it's
  extended, versioned and audited, and the three tools it's built around: OpenDesign designs, reading `DESIGN.md`;
  Storybook is where it's seen, tested and audited together; Playwright automates the looking (SYS-18).
  [11 · Foundations](11-foundations.md) (FND-1 to FND-31): the method for each foundation, from colour, type, space and
  size to layout, shape, elevation, stacking, motion, icons, imagery, states, focus, voice, locale and direction, and
  the base stylesheet every page and story starts from.
  [12 · Parts and patterns](12-parts-and-patterns.md) (PRT-1 to PRT-13): specifying, building and finishing a part, the
  project's own pattern catalogue, layouts, the shell and every surface the product sends.
  [13 · Visual verification](13-visual-verification.md) (VIS-1 to VIS-8): the three proofs of pixel-perfect.
- **The design chapter is rewritten** as [14 · Design](14-design.md) (DSN-1 to DSN-15): how a screen is designed from
  the system, with no product's design decisions in it. The old rules' destinations are in
  [decisions.md](decisions.md#withdrawn-rules). **Breaking:** the nineteen catalogue patterns P-01 to P-19 are
  withdrawn; `design/PATTERNS.md` is the project's own catalogue, and the check reads whatever it numbers.
- **Chapters renumbered:** design process, testing, implementation and audits, collaboration, agents and adoption are
  now 15 to 20. Their rule IDs are unchanged; links to the old file names need moving.
- **Check only what changed, after every item is built, in rounds that narrow (mandatory).**
  [IMP-18](17-implementation-and-audits.md#imp-18--test-and-audit-only-what-you-changed) is new: a test or audit of
  screens and designs covers what the work changed, and the whole visual suite runs only on the owner's words.
  [IMP-8](17-implementation-and-audits.md#imp-8--build-every-item-then-check-what-changed-and-narrow) is rewritten:
  given N items, all N are built before the first check; every issue is written down and all are fixed; each re-check
  covers only what the fixes changed, with a critic or without; a round that makes baselines leaves its stories open
  to one comparison against them (VIS-4). IMP-7 re-runs only what failed. FND-7: every font family token leads with a
  face the project serves, never a system font, which the pinned image itself can render two ways. VIS-5 and VIS-8: every
  story keeps its baselines, but a run compares the stories of what changed. **Breaking:** DPR-11's "one walk and one
  re-check, never a third time" becomes one walk and re-checks that narrow, ending when nothing is open or a round
  stops shrinking.
- **Research, when the owner asks (new chapter).** [21 · Research](21-research.md) (RES-1 to RES-8): research runs
  only when the owner asks for it on a named feature, and is never a step before a plan, a design or a change. It works
  out the feature's best experience from the north star and global best practice, never from the code or the
  upstream. A council argues it out: product experience for, the newcomer against, and the everyday expert and risk
  added in pairs. Seats run as separate sessions, the two sides on two models, each cross-examined blind by the model
  that didn't sit it, and evidence or a cold walk settles every dispute. It produces documentation (user flows, a few
  grey wireframes and the findings) and needs no design harness. `pnpm research:seat` runs one seat headless and
  read-only, in an empty folder of its own, given only its research's files, with the web its only tool; it keeps
  which model sat each seat in `temp/research/` until `pnpm research:key` writes `key.md`. Claude Code (`claude`) and
  Antigravity's Gemini (`agy`) are its default models. The `research` skill holds the run, a brief for each seat and
  the document's templates. `documents` gains `northStar` and `research`, and a new `research` key holds the `models`
  and the `sides`. [CO-16](18-collaboration.md#co-16--do-the-work-yourself) names research's seats as sub-agents the
  owner's request asks for, and [DSN-7](14-design.md#dsn-7--the-journey-comes-first) starts a journey from research's
  flows where the owner asked for research.
- **Throwaway output goes in `temp/` (mandatory).**
  [LAY-17](01-project-layout.md#lay-17--throwaway-output-goes-in-temp) is new: every screenshot, snapshot, trace,
  report, built Storybook and scratch file goes in `temp/` at the project's root, ignored by git, never in a tracked
  folder. A new hook (`throwaway-guard.mjs`) refuses a write elsewhere, the stop hook lists one left behind, and a new
  check (`temp`) fails when `temp/` isn't ignored or such a file is tracked. The tools' own output moved from `.cache/`
  to `temp/`.
- **New tools.** `pnpm tokens:init` writes a built system's starting files (its records, token source and resolver,
  foundation pages, Storybook's config and the base stylesheet); `pnpm tokens:build` generates its CSS
  (every mode in its own block, composable), SCSS breakpoints, types, Storybook data and `DESIGN.md` (every token and
  every design choice, in OpenDesign's twelve sections, the identity colours in hex and faces as font stacks for OpenDesign's swatches and previews), with
  `--check` and `--unused`; `pnpm design:sync` puts
  `DESIGN.md`, the tokens with OpenDesign's slots bound, and the faces into OpenDesign's catalogue (or `--out`), one way;
  `pnpm test:visual` compares the Foundations, UI, Patterns and Shell stories of what changed (`--changed [<ref>]`, or
  `--filter`) with their baselines in each mode and width, in the pinned Playwright image, refuses a run with no scope
  and a re-check wider than the last round, and runs every story only with `--all --because "<the owner's words>"`;
  `pnpm audit:stories` takes the same scope and round rules; `pnpm work` keeps the work list (IMP-8): the N items
  listed first and each marked as it's built, every check, the look, the critic's `ready` and each hand-over refused
  until all are, and a list dropped only with a reason. `tools/colour.mjs` measures every colour space the format
  allows; `tools/fonts.mjs` reads the weight a WOFF2, WOFF, TrueType or OpenType file holds.
- **`pnpm standards:check` has nineteen checks:** `tokens` (the source, tiers, names, modes, contrast in every mode,
  gamut, deprecated tokens in use, a style reading a property no token makes, and generated files current), `sheets`
  (the app loads the tokens and the base, and Storybook loads what the app loads), `fonts` and `temp` are new; `patterns` reads
  the project's own catalogue; `stories` asks a built system for a page per foundation; the Nuxt config check asks the
  typecheck to read `design/`, Storybook's config and the visual gate's files (STY-2).
- **The lint:** for a built system, Stylelint holds `font`, `letter-spacing`, `z-index`, `box-shadow` and easings to
  their tokens, refuses a primitive in a style and a tag selector in a part; every colour function and
  `cubic-bezier()` is refused; physical sides are refused where `copy.rtl` is on; generated files are left alone. Font
  properties are held to the scale by the new `standards/type-scale` rule, which leaves `@font-face` descriptors alone.
  ESLint and Stylelint leave `.cache/` and `temp/` alone.
- **Libraries:** `@types/node`, `vite` and `@vitejs/plugin-vue` join the table, for Node's typecheck and Storybook.
- **Config:** `designSystem` gains `origin` (default `"adopted"`, so a 0.1.0 project reads the same), `tokens`,
  `categories`, `modes`, `complete`, `contrast`, `foundations` and `openDesign` (category, surface, description, craft
  rules and slots); `design` gains `system`, `digest` (`design/DESIGN.md`), `widths` and `visual`; `copy.rtl`;
  `ports.visual`; `temp` (the folders where a committed image belongs). The config merges at every depth. The default
  type scale's sizes are removed.
- **Wiring:** `pnpm gate` runs `test:visual --changed` after the Storybook build, which goes to `temp/storybook/`; CI
  runs the gate in the Playwright image pinned to the project's `@playwright/test`, compares the stories the pull
  request changed against its base, keeps the visual report (`temp/visual/`) when it fails, and compares every story
  only in a run started by hand with the owner's words; setup writes the visual gate's config, wires the throwaway
  guard (six agent hooks) and adds `/temp/` to `.gitignore`.
- **Upgrading from 0.1.0:** move the pin; run `pnpm standards:setup` (it adds `test:visual`, `tokens:build`,
  `tokens:init`, `design:sync`, `work`, `research:seat`, `research:key`, the `research` skill, the visual gate's files
  and `/temp/` in `.gitignore`); set `gate` and
  `build-storybook` to the standard's; add the throwaway guard's `PreToolUse` entry to `.claude/settings.json` in each
  session folder, and take the standard's `.github/workflows/gate.yml` (the Playwright image, `VISUAL_BASE`,
  `fetch-depth: 0` and the `every_story` run): `pnpm standards:setup --dry-run` lists every file that differs, and
  `--force` would replace them all, `AGENTS.md` and `standards.config.mjs` included, so merge these by hand; install `@playwright/test` and `@types/node` at the table's versions; add the
  typecheck's includes to `nuxt.config.ts` as `pnpm standards:check` names them; move any throwaway file a tracked
  folder holds into `temp/` (the `temp` check lists them); move `.cache/harness/` and `.cache/critique/` to
  `temp/harness/` and `temp/critique/` (or delete them, and the harness and the lessons heard start again) and delete
  `.cache/look/`; and move links to the renamed chapters. A project that adopts its system needs nothing else.

## 0.1.0 · 19 December 2026

The first version ([decisions.md](decisions.md) says why it's shaped as it is): 246 rules in sixteen chapters, the
pattern catalogue (P-01 to P-19), the ESLint and Stylelint configs with the standard's own rules, `pnpm standards:check`
(fifteen checks), setup and its templates, the design harness and its guard, the story audit, parity, the inventory,
the standing critic's clock and lessons, the five agent hooks, the four skills, the two MCP launchers and the owner's
two hooks. 142 tests.
