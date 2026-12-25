# 01 · Project layout

Where every kind of code lives, which folder may import which, how files are named, the libraries the project is built
on, and the tools it runs on.

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| LAY-1 | The repository has one root layout: `app/`, `server/`, `shared/`, `design/`, `tests/`, `scripts/`, `docs/` and `.standards/`, plus `contracts/`, `mocks/` and `vendor/` where the project has them, each holding only its kind. | `pnpm standards:check` (layout), review |
| LAY-2 | `app/` has one folder per job: `api/`, `components/`, `features/`, `queries/`, `stores/`, `composables/`, `pages/`, `layouts/`, `middleware/`, `plugins/`, `utils/`, `assets/`. | `pnpm standards:check` (layout) |
| LAY-3 | Each layer imports only from the layers below it: components, then queries and stores, then features, then pages; `shared/` sits under all of them. | `standards/layers-*` lint rules |
| LAY-4 | A feature is one flat module, `app/features/<feature>/`, holding all its screens, parts, mappers and helpers: never a folder per page, never a folder inside a feature. | `pnpm standards:check` (features) |
| LAY-5 | `server/` holds HTTP work only: routes, middleware, plugins, utilities and adapters, and no business rules. | review, [SRV-1](06-server.md#srv-1--the-server-holds-no-business-rules) |
| LAY-6 | `shared/` runs in the browser and on the server alike, and imports everything explicitly. | portable typecheck, ESLint |
| LAY-7 | The browser never imports `server/`; only `mocks/`, `tests/` and Storybook's server import `mocks/`; the mocks import nothing of the app's; the app never imports `design/`; imports use aliases, never `../`. | ESLint `no-restricted-imports` |
| LAY-8 | Generated files are committed, never edited by hand, and lint fails when one is stale. | each generator's `--check` in `pnpm lint` |
| LAY-9 | Files are named for what they hold: kebab-case TypeScript, PascalCase Vue components, the shell's and the UI layer's prefixes from the config, never the design system's own prefix. | `vue/component-name-in-template-casing`, `pnpm standards:check` (names) |
| LAY-10 | A helper is defined once, where its users are: a generic one in `shared/` or `app/utils/`, an area's in its feature. Two helpers for one job is a defect. | review |
| LAY-11 | Settings come only from runtime config, are listed in `docs/configuration.md`, and are checked when the server starts; tests use the committed `.env.test`. | the start-up check, review |
| LAY-12 | Before adding infrastructure, a pattern or a dependency, check what Nuxt, Vue, the design system, the browser or the upstream already does. A dependency is pinned exactly, at least two weeks old, permissively licensed and one per job. | `pnpm standards:check` (dependencies) |
| LAY-13 | The project is built on the standard's libraries, one per job; a library that does a listed job another way is refused. | `pnpm standards:check` (dependencies) |
| LAY-14 | The project runs on pnpm (the version in `packageManager`) and the Node in `.nvmrc`, through the commands in `package.json`, never bare tools, and declares every package the standard's lint loads. | `engine-strict`, `pnpm standards:check` (dependencies), review |
| LAY-15 | The root `README.md` says how to run, test and deploy; a folder gets a `README.md` only when its name doesn't say its purpose; an expensive-to-reverse decision gets a record in `docs/decisions/`. | review |
| LAY-16 | Each folder has its own ports, one value each, set in its `.env`; every script and agent reads them from there, and a taken port stops the server instead of moving it. | `.standards/tools/ports.mjs`, review |
| LAY-17 | Everything generated and not kept (screenshots, browser snapshots, reports, logs, builds, scratch data) goes in `temp/` at the project's root, which git ignores; never in a folder git tracks. | `pnpm standards:check` (temp), agent hooks, review |

---

## LAY-1 · The root layout

**Rule.**

| Folder | Holds |
| --- | --- |
| `app/` | The browser app, also drawn on the server (LAY-2) |
| `server/` | The server: routes, middleware, plugins, adapters (LAY-5) |
| `shared/` | What the browser and the server both use: contracts, access, errors, formatters, schemas (LAY-6) |
| `design/` | Stories of the app's components, the story kit, the token source (`tokens/`) and the system's records (`system/`), the foundation pages, the pattern catalogue, the system's `DESIGN.md` and the design's records ([DSN-3](14-design.md#dsn-3--designs-live-in-the-app-as-stories), [SYS-7](10-design-system.md#sys-7--tokens-have-one-source-in-the-standard-format)) |
| `tests/` | Integration, end-to-end and lint tests; unit tests sit beside their code ([TST-9](16-testing.md#tst-9--where-tests-live)) |
| `scripts/` | The project's own tooling: generators, checks |
| `docs/` | Guides and decision records |
| `.standards/` | This standard, at a pinned version ([ADO-1](20-adoption.md#ado-1--add-the-standard-to-a-project)) |
| `.storybook/` | Storybook's config: the stories' folders, the app's aliases, and a preview that loads the app's stylesheets and the modes ([SYS-11](10-design-system.md#sys-11--storybook-is-the-systems-home), [FND-31](11-foundations.md#fnd-31--the-base-stylesheet-starts-every-page-from-the-tokens)) |
| `contracts/` | Where the server forwards to an upstream API: the upstream's document as copied, and the requirements document generated from the project's contracts ([CON-1](07-contracts.md#con-1--three-layers-and-nothing-else)) |
| `mocks/` | Where an upstream is mocked: the stand-ins, hosted only in development and staging ([MCK-1](08-mocks.md#mck-1--the-mock-shares-the-nuxt-listener)) |
| `vendor/` | Where an adopted design system's code is copied in: the pinned copy and what's generated from it ([SYS-4](10-design-system.md#sys-4--one-design-system-built-or-adopted)) |
| `temp/` | Everything generated and not kept: screenshots, reports, logs, the built Storybook, a check's record, scratch data. Ignored by git ([LAY-17](#lay-17--throwaway-output-goes-in-temp)) |

Nothing else goes at the root except configuration files (`nuxt.config.ts`, `eslint.config.mjs`,
`standards.config.mjs` and the like).

**Why.** One place for each kind of code means a reader finds it without searching, and a check can hold the
boundary.

**Checked by.** `pnpm standards:check` refuses a folder at the root that isn't listed, review.

## LAY-2 · One folder per job in `app/`

**Rule.**

| Folder | Holds | Rule |
| --- | --- | --- |
| `app/api/` | The one client, `useApiClient()` | [DAT-1](05-data.md#dat-1--one-client-one-call-per-service) |
| `app/components/` | Only `ui/` (the design system's parts), `patterns/` (what more than one feature draws) and `shell/` (the frame) | [CMP-1](04-layers.md#cmp-1--six-layers-each-in-its-place) |
| `app/features/` | One module per feature: its screens and their parts, mappers and helpers | LAY-4 |
| `app/queries/` | One file per area of the data: its reads and writes | [DAT-2](05-data.md#dat-2--one-file-per-area) |
| `app/stores/` | The app's own state, a few Pinia stores | [DAT-9](05-data.md#dat-9--a-few-stores-for-the-apps-own-state) |
| `app/composables/` | What features and pages share | [CMP-12](04-layers.md#cmp-12--composables) |
| `app/pages/` | Route files only | [CMP-6](04-layers.md#cmp-6--a-page-reads-the-address-declares-its-permission-and-draws-its-feature) |
| `app/layouts/` | The frame's layout and the layout before signing in | [CMP-5](04-layers.md#cmp-5--one-shell-drawn-once) |
| `app/middleware/` | Route middleware, access only | [CMP-8](04-layers.md#cmp-8--route-middleware-only-checks-access) |
| `app/plugins/` | What starts with the app: the identity reset, the clock, focus, scroll | |
| `app/utils/` | Browser-only helpers: the clock, page addresses, storage | LAY-10 |
| `app/assets/` | The generated tokens' CSS and SCSS, the base stylesheet, the foundations' stylesheets (font faces, keyframes), and an adopted system's colour roles | [SYS-7](10-design-system.md#sys-7--tokens-have-one-source-in-the-standard-format) |

No other folder is added under `app/components/`.

**Why.** A domain's parts belong to its feature. A fourth folder under `components/` becomes a place for parts that
belong nowhere, and they drift.

**Checked by.** `pnpm standards:check` refuses any folder under `app/components/` but the three, and any folder under
`app/` that isn't listed.

## LAY-3 · Each layer imports only from the layers below it

**Rule.** The app is four layers of code, and each imports only from those below it:

1. **Components** (`app/components/`) take props and send events. They never import the client, the queries, the
   stores or the features, and never call them, the route or the router.
2. **Queries and stores** (`app/queries/`, `app/stores/`) are the only way data and the app's own state come in. Only
   they import the client and the contracts as values, and `app/queries/` imports nothing that draws or says words.
3. **Features** (`app/features/`) build screens from components, read through the queries and stores, and move the
   router.
4. **Pages** (`app/pages/`) read the address, declare their permission and draw their feature.

What features and pages share sits in `app/composables/`. `shared/` sits under all four. How these layers meet the
design's layers (foundations, UI, patterns, shell) is [CMP-1](04-layers.md#cmp-1--six-layers-each-in-its-place).

**Why.** Each layer has one job, so a change to how data arrives never reaches a component, and a component can be
drawn in a story with nothing but props.

**Example.** The lint rule that keeps components out of the data layers:

```js
const dataLayers = {
    regex: String.raw`^(~/(api|queries|stores|features)/|#shared/api/)`,
    allowTypeImports: true,
    message: "UI, pattern and shell components take data as props and send events. A feature or page reads state.",
};
```

**Checked by.** `standards/layers-presentational-imports`, `standards/layers-presentational-calls`,
`standards/layers-queries-imports` (`.standards/lint/eslint.mjs`).

## LAY-4 · One flat module per feature

**Rule.**
- Each feature is one folder directly under `app/features/`, named for the feature. It holds all of its screens (its
  list, its records, its dialogs and its steps) and their parts, mappers and helpers.
- A page the navigation lists on its own is its own feature.
- Never a folder per page (`order-record/` beside `orders/`), never grouped by area (`sales/orders/`), and never a
  folder inside a feature.
- A part two features share goes in the feature that owns its job, and the other imports it from there; a part with no
  domain of its own moves to `app/components/patterns/` ([CMP-1](04-layers.md#cmp-1--six-layers-each-in-its-place)).

**Why.** A feature is a module someone owns. Folders per page or per area nest, then split one feature's parts across
places nobody looks.

**Checked by.** `pnpm standards:check` refuses a folder inside a feature.

## LAY-5 · What `server/` holds

**Rule.**

| Folder | Holds |
| --- | --- |
| `server/api/` | Route handlers: the forwarding entry where the server forwards to an upstream ([SRV-2](06-server.md#srv-2--one-request-one-fixed-call-upstream)), and the project's few own routes ([SRV-3](06-server.md#srv-3--the-servers-own-routes-are-few-and-inventoried)) |
| `server/routes/` | Routes outside `/api`: identity round trips, `/healthz`, `/readyz` |
| `server/middleware/` | What guards every request once ([SRV-7](06-server.md#srv-7--middleware-guards-every-request-once)) |
| `server/plugins/` | The start-up configuration check and observability ([SRV-8](06-server.md#srv-8--plugins-start-the-server-and-observe-it)) |
| `server/utils/` | The session, the router, the logger, request tracing, route definitions |
| `server/adapters/<service>/` | The only code that talks to another service ([SRV-4](06-server.md#srv-4--only-adapters-talk-to-other-services)) |

**Checked by.** review; [SRV-3](06-server.md#srv-3--the-servers-own-routes-are-few-and-inventoried)'s inventory.

## LAY-6 · `shared/` runs everywhere and imports explicitly

**Rule.**
- `shared/` holds no browser-only or server-only code: it must run in both.
- `shared/**` imports everything explicitly, never through Nuxt's or Nitro's auto-imports.
- What lives there: `api/` (contracts), `access/` (permissions and grants), `errors.ts`, `format/`, `schemas/`,
  `navigation.ts`, `guards.ts`, `time.ts`, `clock.ts`, and what is generated (`generated/`).

**Why.** Code that runs on both sides is where a server-only import leaks into the browser bundle. Typechecking it on
its own, without auto-imports, catches the leak.

**Checked by.** a portable typecheck (`tsc -p tsconfig.portable.json`, which includes only `shared/`), review.

## LAY-7 · Import boundaries between the app, the server and the mocks

**Rule.**
- Browser code (`app/`) never imports from `server/`.
- Nothing outside `mocks/`, `tests/` and Storybook's server (`.storybook/core/`) imports from `mocks/`. The mocks
  import nothing from `server/`, `app/` or `design/`; they share only `#shared` and `#contracts`
  ([MCK-3](08-mocks.md#mck-3--the-mock-knows-nothing-of-the-app)).
- The app never imports `design/`; designs import the app.
- Only adapters import a service's contract document or client ([SRV-4](06-server.md#srv-4--only-adapters-talk-to-other-services)).
- Imports use the aliases (`~/`, `#shared/`, `#server/`, `#contracts/`), never `../`. `./` only within one folder.

**Checked by.** ESLint `no-restricted-imports` blocks from `.standards/lint/eslint.mjs`.

## LAY-8 · Generated files

**Rule.**
- A file made by a generator (contracts, the requirements document, `RULES.md`, the design system's `DESIGN.md`, email templates) is
  committed, and never edited by hand. Its header says what made it.
- To change one, change its source and run its generator in the same change.
- Every generator has a `--check` mode, run by `pnpm lint`, that fails when the committed file differs from what it
  would write.

**Why.** A hand edit to a generated file is lost at the next run, and until then the file and its source disagree.

**Checked by.** each generator's `--check` in `pnpm lint`.

## LAY-9 · File names

**Rule.**

| Thing | Style | Example |
| --- | --- | --- |
| Folders | kebab-case | `price-lists/` |
| TypeScript files | kebab-case, named for what they hold | `order-shown.ts`, `order-reads.ts` |
| Vue components | PascalCase file and name | `OrderRecord.vue` |
| The shell's components | the config's `shellPrefix` (`Shell` by default) | `ShellFrame.vue` |
| The UI layer's components | the config's `uiPrefix` (`App` by default) | `AppButton.vue` |
| A feature's reads | `<feature>-reads.ts` | `orders-reads.ts` |
| What a feature draws from an answer | `<thing>-shown.ts` | `order-shown.ts` |
| Tests | beside the code, `<file>.test.ts` | `order-shown.test.ts` |
| Server routes | Nitro's `name.method.ts` | `sessions.post.ts` |

- The project's own components never use the design system's own prefix (`designSystem.prefix` in the config): that
  prefix names the design system's parts as its own code names them.
- A name never repeats its folder (`orders/OrdersOrderTable.vue`).

**Why.** A reader tells a design-system part, a shell part and a feature's part apart by name alone.

**Checked by.** `vue/component-name-in-template-casing`; `pnpm standards:check` refuses a component under
`app/components/ui/` without the UI prefix, under `app/components/shell/` without the shell prefix, and any component
with the design system's prefix.

## LAY-10 · A helper is defined once, where its users are

**Rule.**
- A generic helper (a value's shape, a date and time, text) lives once, in `shared/` (`guards.ts`, `format/`,
  `time.ts`) or `app/utils/`, and is named for what it does (`toX`, `formatX`, `isX`).
- A helper one area uses lives in that area's feature.
- No helper file goes under `app/components/ui/` or `shell/`: a component's file holds the component. A pattern's own
  helpers sit beside it in `patterns/`.
- Before writing a helper, search for one that does the job. Two helpers for one job is a defect: keep one.

**Why.** There is one consistent way of doing each thing. A second helper drifts from the first, and readers can't
tell which is meant.

**Checked by.** review.

## LAY-11 · Settings

**Rule.**
- Every setting is runtime config, set through `NUXT_` environment variables, and listed in `docs/configuration.md`
  with its meaning and default.
- Server settings are checked when the server starts: a setting that doesn't hold stops start-up, with a message
  naming it.
- Secrets live only in runtime config ([SEC-9](09-security.md#sec-9--secrets-live-only-in-runtime-config)).
- Tests use the committed `.env.test`, never a developer's `.env`.

**Why.** A setting read lazily fails in the middle of someone's work. Checked at start-up, it fails before traffic.

**Checked by.** the start-up check, review.

## LAY-12 · Check before adding; dependencies

**Rule.**
- Before adding infrastructure, a pattern or a dependency, check, in this order:
  1. Does Nuxt, Nitro, h3, Vue, Pinia, the design system or the browser already do this?
  2. Does the upstream, or another service, own it?
  3. Does this standard name a way (LAY-13)? Use it.
- If nothing covers it, propose it to the owner with what it replaces, before building
  ([DAT-11](05-data.md#dat-11--no-layer-of-our-own)).
- A dependency is pinned to an exact version (`save-exact=true` in `.npmrc`), at least two weeks old when added, under
  a permissive licence (MIT, Apache 2.0, BSD, ISC; anything else needs the owner's approval), and the only library for
  its job. The change names it and says why.
- No CSS framework, ever ([SYS-10](10-design-system.md#sys-10--styles-read-tokens-never-values)).

**Why.** Every dependency is code the project now maintains. A brand-new release is where a compromised or broken
version lands; two weeks lets the ecosystem find it first.

**Checked by.** `pnpm standards:check` (exact versions, licences, CSS frameworks; `--registry` adds the two-week age),
review.

## LAY-13 · The standard's libraries

**Rule.** The project is built on these, one per job. A library that does a listed job another way is refused (the
right column), so there is one way to do each job.

| Job | Library | Proven with | Refused for this job |
| --- | --- | --- | --- |
| Framework | `nuxt` | 4.5.2 | — |
| Views | `vue`, `vue-router` | 3.5.43, 5.3.1 | — |
| The app's own state | `pinia`, `@pinia/nuxt` | 4.1.0, 1.0.3 | `vuex` |
| Reading and caching server data | `@pinia/colada`, `@pinia/colada-nuxt` | 1.4.9, 1.2.1 | `@tanstack/vue-query`, `swrv` |
| Schemas and contracts | `zod` | 4.6.5 | `yup`, `joi`, `valibot`, `superstruct` |
| An upstream's typed client (adapters only) | `openapi-fetch`, `openapi-typescript` | 0.17.0, 7.13.0 | `axios`, `got`, `node-fetch` |
| HTTP on the server | `h3` (with Nuxt) | 1.15.11 | `express`, `fastify` |
| Security headers | `nuxt-security` | 2.6.0 | `helmet` |
| Tokens and sealed sessions | `jose` | 6.2.12 | `jsonwebtoken` |
| Server logs | `pino` | 10.3.1 | `winston`, `bunyan` |
| Ids | `ulid` | 3.0.2 | `uuid` (use `crypto.randomUUID()` where an id needn't sort) |
| Dates and zones | `@internationalized/date` | 3.12.4 | `moment`, `dayjs`, `date-fns`, `luxon` |
| Decimal arithmetic | `decimal.js` | 10.6.0 | `big.js`, `bignumber.js` |
| Phone numbers | `libphonenumber-js` | 1.13.12 | — |
| Headless parts under the design system | `reka-ui` | 2.10.4 | `radix-vue`, `headlessui` |
| Charts | `echarts`, `vue-echarts` | 6.1.0, 8.2.0 | `chart.js`, `apexcharts` |
| Styles | `sass-embedded` | 1.105.0 | any CSS framework (`tailwindcss`, `bootstrap`, `bulma`, `unocss`) |
| Lint and format | `eslint`, `@nuxt/eslint`, `@stylistic/eslint-plugin`, `stylelint`, `stylelint-config-standard-scss`, `stylelint-order`, `@stylistic/stylelint-plugin` | 10.11.0, 1.17.0, 5.10.0, 17.15.0, 17.0.0, 8.1.1, 5.3.0 | `prettier` |
| Types | `typescript`, `vue-tsc`, `@types/node` | 6.0.3, 3.3.11, 24.19.4 | — |
| Unit and integration tests | `vitest`, `@nuxt/test-utils`, `@vue/test-utils`, `@pinia/testing`, `happy-dom` | 4.1.11, 4.3.2, 2.5.1, 2.0.2, 20.14.5 | `jest`, `mocha`, `jsdom` |
| Browser journeys and looks | `@playwright/test` | 1.63.0 | `cypress`, `puppeteer`, `webdriverio` |
| Accessibility checks | `axe-core`, `@storybook/addon-a11y` | 4.13.0, 10.6.0 | — |
| Design workbench | `storybook`, `@storybook/vue3-vite`, `@storybook/addon-docs`, `vite`, `@vitejs/plugin-vue` | 10.6.0, 10.6.0, 10.6.0, 8.3.1, 6.0.9 | — |
| Invented data for mocks | `@faker-js/faker` | 10.6.0 | `chance`, `casual` |
| API docs page | `@scalar/api-reference` | 1.72.1 | `swagger-ui` |
| Running TypeScript scripts | `tsx` | 4.23.15 | `ts-node` |

- "Proven with" is the version this standard was checked on; a project pins its own exact versions (LAY-12) and moves
  them forward on its own.
- A library not in the table follows LAY-12. If it does a job in the table, it's refused.

**Why.** One library per job means one way to do it, and a reader who knows one project of this standard knows the
next.

**Checked by.** `pnpm standards:check` refuses a dependency in the right column.

## LAY-14 · Tooling

**Rule.**
- Use pnpm, at the version in `package.json`'s `packageManager`, and Node from `.nvmrc`; `engine-strict=true` in
  `.npmrc` refuses any other.
- Run checks through their `pnpm` scripts, never bare (`eslint .`): type-aware linting and typecheck need the settings
  and memory their scripts give them.
- Every package the standard's lint and its own tests load (its `package.json`'s `devDependencies`), and those its
  wiring and `pnpm gate:fast` need (Nuxt's ESLint module, Sass, Vitest, vue-tsc), is the project's own devDependency,
  never reached through another package's hoisting; setup adds any that's missing at the standard's version. Storybook
  and Playwright come with the project's Storybook and journeys, at the versions in LAY-13.
- The commands every project has, and when each is used, are [AGT-9](19-agents.md#agt-9--the-commands).

**Why.** One way to run each check means the hooks, CI and every person get the same answer.

**Checked by.** `engine-strict`, `pnpm standards:check` (dependencies: the pnpm pin, and every package the standard's lint
loads), review.

## LAY-15 · Documentation in the repository

**Rule.**
- The root `README.md` says how to run, test and deploy, and every change to one of those keeps it true.
- A folder gets a short `README.md` only when its name doesn't say its purpose.
- A decision that's expensive to reverse (a library, a pattern, a data model) gets a record in
  `docs/decisions/NNNN-title.md`: the context, the decision, the options turned down and why.
- Rules go in this standard or under "This project's own rules" in `AGENTS.md`, never in a README or a guide.

**Checked by.** review.

## LAY-16 · A folder's own ports

**Rule.**
- Each working folder (each clone and each worktree) has its own ports, set once in its `.env`: the dev server
  (`NUXT_PORT`), Storybook (`STORYBOOK_PORT`), the end-to-end server (`E2E_PORT`) and the visual gate's server
  (`VISUAL_PORT`), named in `standards.config.mjs`. `.env.example` lists them.
- Every script reads them the same way: the shell's value, then the folder's `.env`, then the default
  (`.standards/tools/ports.mjs`). The commands that start a server run through `.standards/tools/with-ports.mjs`, which
  sets the four and puts them in the command. So does every agent.
- A taken port stops the server with a message naming it. A server with its port set never moves to another, because
  then nothing else can find it.

**Why.** Several folders run side by side. One value per folder means a script, a person and an agent all reach the
same server, and two folders never fight over one port.

**Checked by.** `.standards/tools/ports.mjs`, review.

## LAY-17 · Throwaway output goes in temp/

**Rule.**
- Everything a person, an agent or a tool generates and doesn't keep goes in `temp/` at the project's root: screenshots,
  browser snapshots and console logs, audit and visual reports, the built Storybook, a check's record of its rounds,
  downloaded or scratch data. `.gitignore` lists `/temp/` (`pnpm standards:setup` adds it).
- Never in a folder git tracks, nor at the root, nor in a tool's own default folder (`test-results/`,
  `playwright-report/`, `.playwright-mcp/`, `storybook-static/`): every tool the standard ships writes to `temp/`, and
  Playwright's MCP server saves there.
- What's kept is kept on purpose, where its job says: visual baselines in `tests/visual/baselines/`, images the app
  serves in `public/` or `app/assets/`. Another folder that keeps pictures is named in `temp.kept`. An OpenDesign
  concept shown in Storybook's Explorations sits in `design/explorations/concepts/`, which git ignores, until its
  direction is built ([DPR-15](15-design-process.md#dpr-15--explorations-are-quick-tests-in-their-own-section)).
- Delete what you made once it's served its purpose; `temp/` can be emptied at any time and nothing breaks.

**Why.** A screenshot or a report left in a tracked folder is one `git add .` from being committed, and the next person
can't tell it from the project's own files. One ignored folder for all of it keeps the tree to what's meant to be there.

**Example.** An agent checks a dialog at three widths. Playwright saves `temp/playwright/dialog-390.png`; the story
audit writes `temp/audit/<run>/report.json`. Neither shows up in `git status`.

**Checked by.** `pnpm standards:check` (temp: `.gitignore` ignores `temp/`, and no throwaway output is tracked), the
throwaway guard (refuses a screenshot or log written outside `temp/`), the stop hook (lists any left behind), review.
