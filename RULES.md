# Rules

Every rule in one line, generated from the chapters by `node tools/standards.mjs`: never edit this file by
hand. Each ID links to its rule, which says why and what checks it.

## [01 · Project layout](01-project-layout.md)

| ID | Rule | Enforced by |
| --- | --- | --- |
| [LAY-1](01-project-layout.md#lay-1--the-root-layout) | The repository has one root layout: `app/`, `server/`, `shared/`, `design/`, `tests/`, `scripts/`, `docs/` and `.standards/`, plus `contracts/`, `mocks/` and `vendor/` where the project has them, each holding only its kind. | `pnpm standards:check` (layout), review |
| [LAY-2](01-project-layout.md#lay-2--one-folder-per-job-in-app) | `app/` has one folder per job: `api/`, `components/`, `features/`, `queries/`, `stores/`, `composables/`, `pages/`, `layouts/`, `middleware/`, `plugins/`, `utils/`, `assets/`. | `pnpm standards:check` (layout) |
| [LAY-3](01-project-layout.md#lay-3--each-layer-imports-only-from-the-layers-below-it) | Each layer imports only from the layers below it: components, then queries and stores, then features, then pages; `shared/` sits under all of them. | `standards/layers-*` lint rules |
| [LAY-4](01-project-layout.md#lay-4--one-flat-module-per-feature) | A feature is one flat module, `app/features/<feature>/`, holding all its screens, parts, mappers and helpers: never a folder per page, never a folder inside a feature. | `pnpm standards:check` (features) |
| [LAY-5](01-project-layout.md#lay-5--what-server-holds) | `server/` holds HTTP work only: routes, middleware, plugins, utilities and adapters, and no business rules. | review, [SRV-1](06-server.md#srv-1--the-server-holds-no-business-rules) |
| [LAY-6](01-project-layout.md#lay-6--shared-runs-everywhere-and-imports-explicitly) | `shared/` runs in the browser and on the server alike, and imports everything explicitly. | portable typecheck, ESLint |
| [LAY-7](01-project-layout.md#lay-7--import-boundaries-between-the-app-the-server-and-the-mocks) | The browser never imports `server/`; only `mocks/`, `tests/` and Storybook's server import `mocks/`; the mocks import nothing of the app's; the app never imports `design/`; imports use aliases, never `../`. | ESLint `no-restricted-imports` |
| [LAY-8](01-project-layout.md#lay-8--generated-files) | Generated files are committed, never edited by hand, and lint fails when one is stale. | each generator's `--check` in `pnpm lint` |
| [LAY-9](01-project-layout.md#lay-9--file-names) | Files are named for what they hold: kebab-case TypeScript, PascalCase Vue components, the shell's and the UI layer's prefixes from the config, never the design system's own prefix. | `vue/component-name-in-template-casing`, `pnpm standards:check` (names) |
| [LAY-10](01-project-layout.md#lay-10--a-helper-is-defined-once-where-its-users-are) | A helper is defined once, where its users are: a generic one in `shared/` or `app/utils/`, an area's in its feature. Two helpers for one job is a defect. | review |
| [LAY-11](01-project-layout.md#lay-11--settings) | Settings come only from runtime config, are listed in `docs/configuration.md`, and are checked when the server starts; tests use the committed `.env.test`. | the start-up check, review |
| [LAY-12](01-project-layout.md#lay-12--check-before-adding-dependencies) | Before adding infrastructure, a pattern or a dependency, check what Nuxt, Vue, the design system, the browser or the upstream already does. A dependency is pinned exactly, at least two weeks old, permissively licensed and one per job. | `pnpm standards:check` (dependencies) |
| [LAY-13](01-project-layout.md#lay-13--the-standards-libraries) | The project is built on the standard's libraries, one per job; a library that does a listed job another way is refused. | `pnpm standards:check` (dependencies) |
| [LAY-14](01-project-layout.md#lay-14--tooling) | The project runs on pnpm (the version in `packageManager`) and the Node in `.nvmrc`, through the commands in `package.json`, never bare tools, and declares every package the standard's lint loads. | `engine-strict`, `pnpm standards:check` (dependencies), review |
| [LAY-15](01-project-layout.md#lay-15--documentation-in-the-repository) | The root `README.md` says how to run, test and deploy; a folder gets a `README.md` only when its name doesn't say its purpose; an expensive-to-reverse decision gets a record in `docs/decisions/`. | review |
| [LAY-16](01-project-layout.md#lay-16--a-folders-own-ports) | Each folder has its own ports, one value each, set in its `.env`; every script and agent reads them from there, and a taken port stops the server instead of moving it. | `.standards/tools/ports.mjs`, review |

## [02 · Style and naming](02-style-and-naming.md)

| ID | Rule | Enforced by |
| --- | --- | --- |
| [STY-1](02-style-and-naming.md#sty-1--the-tools-format-everything) | ESLint (with Stylistic) and Stylelint format everything: 4 spaces, double quotes, semicolons, trailing commas on multi-line lists, 120 columns, LF, and no final newline in JavaScript, TypeScript and Vue files. No Prettier. | ESLint, Stylelint, EditorConfig |
| [STY-2](02-style-and-naming.md#sty-2--strict-typescript-types-from-their-source) | TypeScript is strict, with `exactOptionalPropertyTypes` and `noUncheckedIndexedAccess`: no `any`, no `as` but `as const`, no `!`, no `enum`, `type` rather than `interface`, and every type derived from its source. | typecheck, type-aware ESLint |
| [STY-3](02-style-and-naming.md#sty-3--name-values-dont-nest-them) | Name values; don't nest them: a call's result, or an object built for a call, is named in a `const` before it's passed on. An arrow's expression body is for one simple thing. | `standards/no-nested-calls` |
| [STY-4](02-style-and-naming.md#sty-4--objects-and-chains-one-item-per-line) | An object with three or more properties, and a chain of three or more calls, puts each on its own line. | `standards/object-per-line`, `standards/chain-per-line` |
| [STY-5](02-style-and-naming.md#sty-5--one-line-signatures) | A function's signature stays on one line within 120 columns; when it doesn't fit, shorten it. | `@stylistic/max-len`, `standards/one-line-signature` |
| [STY-6](02-style-and-naming.md#sty-6--function-shape) | A named function is a declaration and an arrow is only an argument; at most three positional parameters, then one typed object; no boolean flag parameters; return early; blank lines around blocks. | `func-style`, `prefer-arrow-callback`, `standards/max-params`, `@stylistic/padding-line-between-statements` |
| [STY-7](02-style-and-naming.md#sty-7--names-say-what-things-do) | A name says what the thing does or is, in plain words, so it reads without its comment. An action is a verb and what it acts on; never a phrase that needs decoding, never a bare verb for a function another file calls. | review |
| [STY-8](02-style-and-naming.md#sty-8--imports-and-exports) | Named exports only (default only where a framework needs one), `import type` for types, aliases rather than `../`, no barrel files, imports in groups. | ESLint, review |
| [STY-9](02-style-and-naming.md#sty-9--comments-explain-a-non-obvious-why) | A comment explains a non-obvious why. No history, no `TODO`, no commented-out code, no plan, task or prompt wording; a change fixes the comments it makes wrong. | `no-warning-comments`, `standards/no-process-comments`, review |
| [STY-10](02-style-and-naming.md#sty-10--null-and-undefined) | `undefined` means not given and is left out; `null` means known to be empty. | typecheck, review |
| [STY-11](02-style-and-naming.md#sty-11--money-time-and-ids) | Money crosses between integer minor units and decimal text through one module; dates travel as ISO 8601 UTC; ids are opaque. | `standards/no-minor-unit-math`, review |

## [03 · Errors and logging](03-errors.md)

| ID | Rule | Enforced by |
| --- | --- | --- |
| [ERR-1](03-errors.md#err-1--one-error-type) | There is one error type, `AppError` (`shared/errors.ts`), with one closed list of codes. | typecheck, review |
| [ERR-2](03-errors.md#err-2--made-only-through-the-factories) | Errors are made only through the factories (`errors.notFound(…)`, …). `new Error`, h3's `createError` and throwing strings are banned outside `shared/errors.ts`. | ESLint `no-restricted-syntax` |
| [ERR-3](03-errors.md#err-3--one-shape-on-the-wire) | One shape on the wire: `{ error: { code, message, requestId, retryable, fieldErrors?, details?, reason? } }`, with `details` typed per code. | the envelope's zod schema, typecheck |
| [ERR-4](03-errors.md#err-4--catch-only-at-a-boundary-and-never-swallow) | Catch only at a boundary (a route, an adapter, the browser client) and convert there. Never swallow a failure. | `standards/layers-swallowed`, review |
| [ERR-5](03-errors.md#err-5--a-refusal-is-kept-as-it-was-sent) | A refusal from the source of truth is kept as it was sent: its safe message, its stable reason, the field it names and its confirmation challenge. | integration tests, review |
| [ERR-6](03-errors.md#err-6--failures-in-the-browser) | In the browser every failure is one `AppError`: a read's failure is its view's to draw, an ended session returns to sign-in, and a refused dialog stays open saying why. | review, end-to-end journeys |
| [ERR-7](03-errors.md#err-7--messages-are-interface-copy) | Messages are interface copy: short, plain and safe to show, with the next step when one is known. The request id is always shown. | review |
| [ERR-8](03-errors.md#err-8--no-write-is-retried-automatically) | A write that may have gone through is `OUTCOME_UNKNOWN`, and no write is ever retried automatically. | integration tests, review |
| [ERR-9](03-errors.md#err-9--a-404-never-breaks-the-app) | A 404 never breaks the app: it affects only the part that read it. | review, end-to-end journeys |
| [ERR-10](03-errors.md#err-10--logging) | The server logs through one logger, never `console.log`: structured, redacted, and every unexpected failure once, with its stack. | `no-console`, review |

## [04 · Layers: components, the shell, features and pages](04-layers.md)

| ID | Rule | Enforced by |
| --- | --- | --- |
| [CMP-1](04-layers.md#cmp-1--six-layers-each-in-its-place) | A screen is built from six layers, each in its place and each the one authority on its job: foundations, UI (`components/ui/`), patterns (`components/patterns/`), the shell (`components/shell/`), features (`features/<feature>/`) and pages (`pages/`). | `pnpm standards:check` (layout), layer lint |
| [CMP-2](04-layers.md#cmp-2--below-the-features-props-in-and-events-out) | Below the features, a component takes props and sends events: it never imports or calls the client, the queries, the stores, the features, the route or the router. | `standards/layers-presentational-*` |
| [CMP-3](04-layers.md#cmp-3--the-ui-layer-draws-the-design-system) | The UI layer draws each design-system part as the design system's own code draws it, under the config's UI prefix, its props, events and slots following that part's, proven by parity, and names no domain. | parity check, review |
| [CMP-4](04-layers.md#cmp-4--a-pattern-is-what-more-than-one-feature-draws) | A pattern is what more than one feature draws: one of the catalogue's patterns, built once in `components/patterns/`, holding no domain; a part only one feature draws stays in that feature. | `pnpm standards:check` (patterns), review |
| [CMP-5](04-layers.md#cmp-5--one-shell-drawn-once) | The shell is drawn once, by the `default` layout, and kept while pages change; a page asks it for what it needs through one store; it is never redrawn or redesigned for a screen. | review |
| [CMP-6](04-layers.md#cmp-6--a-page-reads-the-address-declares-its-permission-and-draws-its-feature) | A page reads the address, declares its permission (or why it's open), checks its path parameters and draws its feature, and does nothing else. | `pnpm standards:check` (pages), review |
| [CMP-7](04-layers.md#cmp-7--screens-hold-business-logic-only) | A feature's screens hold business and product logic only: no styling, arrangement or part of their own. A layer's inconsistency is fixed in that layer; anything new a screen needs is added to its layer first. | `standards/layers-static-styles`, Stylelint, review |
| [CMP-8](04-layers.md#cmp-8--route-middleware-only-checks-access) | Route middleware only checks access, and returns `navigateTo` or `abortNavigation`. | review |
| [CMP-9](04-layers.md#cmp-9--one-shape-for-a-single-file-component) | A single-file component is template, then `<script setup lang="ts">`, then scoped SCSS; props, events and models are typed; props are never changed. | `vue/block-order`, `vue/no-mutating-props`, ESLint |
| [CMP-10](04-layers.md#cmp-10--simple-templates) | Templates stay simple: stable keys, no `v-if` with `v-for`, no `v-html`, a handler is a method's name or an inline call, and no static inline styles. | `vue/*` rules, `standards/layers-static-styles` |
| [CMP-11](04-layers.md#cmp-11--no-state-at-module-level) | No state at module level; UI state stays in the component that draws it. | `standards/layers-module-state` |
| [CMP-12](04-layers.md#cmp-12--composables) | A composable is `useX`, one per file, returns an object, cleans up after itself, and does nothing when imported. | review |
| [CMP-13](04-layers.md#cmp-13--a-screen-acts-through-its-areas-writes) | A screen acts through its area's writes and draws what the source answers, including whether a change was made or waits for approval. Nothing reads a button's words or the DOM to decide what to do. | review |
| [CMP-14](04-layers.md#cmp-14--a-dialog-checks-only-that-what-it-asks-for-is-there) | A dialog checks only that what it asks for is there; the source decides the rest, and a refusal keeps the dialog open. | review |
| [CMP-15](04-layers.md#cmp-15--show-what-the-source-sent-or-nothing) | Show what the source sent, or nothing: no invented value, no fixture's name, no typed day, and every "now" from the clock. | `standards/no-invented-fallback`, `standards/no-fixture-reference`, `standards/no-fixed-day` |
| [CMP-16](04-layers.md#cmp-16--values-are-formatted-through-sharedformat) | Every number, amount, date and duration is formatted through `shared/format/`, with times in the reader's own zone, named once. | ESLint `no-restricted-syntax` |
| [CMP-17](04-layers.md#cmp-17--the-shell-stays-still-the-page-steps) | The shell stays still and only the content region steps, on the design system's motion; a page answers at once, in its loading form, and the answer lands in place. | Stylelint (motion tokens), page-change journeys, review |
| [CMP-18](04-layers.md#cmp-18--a-page-and-its-story-draw-the-same-components) | A page composes the same components its story draws; a screen that changes changes its component and its story together. | review |
| [CMP-19](04-layers.md#cmp-19--leaving-the-app-is-a-decision) | Leaving the app is a decision: a screen opens another site, a new tab, `mailto:` or `tel:` only where the project's own rules list that way out. | `standards/no-outside-link`, review |

## [05 · Data: the client, queries and stores](05-data.md)

| ID | Rule | Enforced by |
| --- | --- | --- |
| [DAT-1](05-data.md#dat-1--one-client-one-call-per-service) | The browser reaches the server only through one client, `useApiClient()`, with one call per service it reaches (`api.<service>(contract, input)`). Raw `$fetch`, `useFetch` and `useAsyncData` are banned in `app/`. | ESLint, typecheck |
| [DAT-2](05-data.md#dat-2--one-file-per-area) | An area's reads and writes are one composable, `use<Area>Queries()`, in `app/queries/<area>.ts`, one file per area of the data. | review |
| [DAT-3](05-data.md#dat-3--a-read-is-read) | A read is `read…`: one Pinia Colada `useQuery` with one client call, keyed beside its call, taking `enabled` second, made while the component sets up, and keeping the answer as it was sent. | `standards/layers-queries-imports`, review |
| [DAT-4](05-data.md#dat-4--a-write-is-a-verb-and-what-it-acts-on) | A write is a verb and what it acts on: one function that sends one call and throws the refusal. It never reads again. | review |
| [DAT-5](05-data.md#dat-5--the-call-site-writes-then-reads-again) | The call site sends the write, catches the refusal for its dialog, then reads again what it shows. | review |
| [DAT-6](05-data.md#dat-6--the-page-owns-the-query) | The page owns the query: its tab, filters, search, sort, cursor, page size and counts are built in the feature and passed to the read; lists keep them in the address. | review |
| [DAT-7](05-data.md#dat-7--a-records-reads-are-made-by-its-page) | A record's reads are made by its page, in order, each behind `enabled`; read only what's open; sections take what they draw as props. | review |
| [DAT-8](05-data.md#dat-8--freshness-is-set-once) | Freshness is set once (`colada.options.ts`). No page cache of its own, no optimistic update, no answer edited by hand. | review |
| [DAT-9](05-data.md#dat-9--a-few-stores-for-the-apps-own-state) | The app's own state is a few named Pinia stores, each changed only by its own actions; adding one is the owner's decision; a new identity starts empty. | `pnpm standards:check` (stores), review |
| [DAT-10](05-data.md#dat-10--cookies-and-browser-storage-in-one-place) | Cookies and browser storage are read and written only through `app/utils/storage.ts`. | `standards/layers-storage` |
| [DAT-11](05-data.md#dat-11--no-layer-of-our-own) | No layer of our own where Nuxt, Vue or Pinia has one, and no old function kept alive under a new name. | review |
| [DAT-12](05-data.md#dat-12--counts-and-search-come-from-the-source) | Counts and search come from the source's own answers, one read each, never counted or searched in the browser. | review |

## [06 · The server](06-server.md)

| ID | Rule | Enforced by |
| --- | --- | --- |
| [SRV-1](06-server.md#srv-1--the-server-holds-no-business-rules) | The server holds no business rules: no decision, default, join, count, label or refusal wording of its own. Every decision is the source of truth's. | review |
| [SRV-2](06-server.md#srv-2--one-request-one-fixed-call-upstream) | *Pass-through:* one request makes exactly one fixed call upstream, through one forwarding entry and a generated registry. No preflight, join, polling, read-before-write or read-after-write. | `pnpm standards:check` (forwarding), integration tests |
| [SRV-3](06-server.md#srv-3--the-servers-own-routes-are-few-and-inventoried) | The server's own routes are few and inventoried (signing in, identity round trips, health probes), each defined through one route helper and holding no business logic. | `pnpm standards:check` (routes) |
| [SRV-4](06-server.md#srv-4--only-adapters-talk-to-other-services) | Only adapters (`server/adapters/<service>/`) talk to other services or import their contracts, SDKs or clients. | ESLint `no-restricted-imports` |
| [SRV-5](06-server.md#srv-5--adapters-keep-the-sources-facts) | Adapters keep the source's facts: they may rename fields, unwrap envelopes and convert units without changing meaning, read tolerantly, and never infer a missing fact. | review |
| [SRV-6](06-server.md#srv-6--the-persons-token-a-timeout-no-retries) | Every call upstream carries the person's own token and an explicit timeout (5 s reads, 15 s writes), and a write is never retried. | integration tests, review |
| [SRV-7](06-server.md#srv-7--middleware-guards-every-request-once) | Middleware guards every request once (the CSRF check, the mock namespace guard); a new middleware is the owner's decision. | review, integration tests |
| [SRV-8](06-server.md#srv-8--plugins-start-the-server-and-observe-it) | Server plugins check the configuration at start-up and set up observability; nothing else runs on every request. | review |
| [SRV-9](06-server.md#srv-9--the-server-keeps-no-data) | *Pass-through:* the server keeps no data: no database, cache service, queue, job or worker, and no server cache of references or tokens. | `pnpm standards:check` (dependencies) |
| [SRV-10](06-server.md#srv-10--deployment) | One image per commit, promoted unchanged; one stateless web role; traffic only once `/readyz` answers; production builds leave the mocks out. | `pnpm standards:check` (production boundary), review |
| [SRV-11](06-server.md#srv-11--the-server-sends-no-email) | *Pass-through:* the server sends no email; the upstream does. The project designs the templates, which are generated from the same copy and layout as its stories. | the templates' `--check` |

## [07 · Contracts and upstream APIs](07-contracts.md)

**Applies when** the app's server forwards to an upstream API it doesn't own.

| ID | Rule | Enforced by |
| --- | --- | --- |
| [CON-1](07-contracts.md#con-1--three-layers-and-nothing-else) | The upstream's contracts are three layers and nothing else: its document as copied, the project's requirements (`shared/api/upstream/`), and the requirements document generated from them. There is no project-only API layer. | generators' `--check`, `pnpm standards:check` |
| [CON-2](07-contracts.md#con-2--shapes-come-from-the-upstream-and-are-generated) | Each contract is generated from the upstream's own document, or from a proposal written in the upstream's form, and is never edited by hand. | `pnpm contracts:check` |
| [CON-3](07-contracts.md#con-3--only-what-the-code-calls) | A contract exists only for an operation the code calls; one that nothing calls is removed. | `pnpm contracts:check` |
| [CON-4](07-contracts.md#con-4--a-contract-says-everything-about-its-call) | A contract says everything about its call: method, the browser's path, the upstream's path (`forward`), who may call it, confirmation, idempotency, and zod schemas for every part. Contracts are plain data and zod. | typecheck, ESLint |
| [CON-5](07-contracts.md#con-5--contract-names) | A contract is named `VERB_RESOURCE` in constant case, from its method, path and answer, with the upstream's own name kept as `operationId`. | `pnpm contracts:check` |
| [CON-6](07-contracts.md#con-6--proposals-extend-the-upstreams-own-api) | A proposal extends the upstream's own API in its form: its shapes, ids, money units and lifecycles, with what the project adds and why. | review |
| [CON-7](07-contracts.md#con-7--what-a-gap-is) | A gap is only what the upstream doesn't have in any shape or form. Drift, and the upstream giving the same thing another way, are the project's to follow. | review |
| [CON-8](07-contracts.md#con-8--the-way-to-work-in-order) | Work in this order: source what the upstream sends today; account for every drift; add each gap as a proposal and its mock behaviour in the same change; regenerate; tell the upstream only what it lacks, screen by screen. | review, `pnpm contracts:drift` |
| [CON-9](07-contracts.md#con-9--when-the-upstream-delivers-an-operation) | When the upstream delivers an operation: move the pin, list its id, delete its proposal, regenerate, and check it against the upstream's sandbox. | `pnpm contracts:drift` |
| [CON-10](07-contracts.md#con-10--the-api-docs-are-generated) | The API docs are generated from the requirements document and served on non-production builds, each operation and field marked as the upstream's own or proposed; never written or published by hand. | `pnpm contracts:check` |
| [CON-11](07-contracts.md#con-11--a-requirement-for-the-upstream-is-written-for-the-upstream) | A requirement for the upstream goes screen by screen, once the app uses everything the upstream already provides: what each screen shows and each action needs, never routes, written in the upstream's terms without the project's internals. | review |

## [08 · Mocks](08-mocks.md)

**Applies when** the app's server forwards to an upstream that isn't delivered, reachable or safe to call from a

| ID | Rule | Enforced by |
| --- | --- | --- |
| [MCK-1](08-mocks.md#mck-1--the-mock-shares-the-nuxt-listener) | The mock shares the app's Nuxt listener at `/__mocks/**`, only in development and staging; `pnpm dev:mocks` supplies every setting a machine needs, and `pnpm dev` falls back to it; Storybook runs it in-process. No second server, port or process. | `nuxt.config.ts`, the mock namespace guard, `pnpm standards:check` |
| [MCK-2](08-mocks.md#mck-2--the-mock-is-barred-everywhere-else) | The mock is barred everywhere else: production builds leave it out, and every other environment refuses a mock URL, even to another host. | `pnpm standards:check` (production boundary), start-up check |
| [MCK-3](08-mocks.md#mck-3--the-mock-knows-nothing-of-the-app) | The mock knows nothing of the app: it imports nothing from `app/`, `server/` or `design/`, and the app imports nothing of it. They share only `#shared` and `#contracts`. | ESLint `no-restricted-imports` |
| [MCK-4](08-mocks.md#mck-4--the-mock-implements-exactly-the-contracts) | The mock implements exactly the contracts: one route per contract, typed against the requirements document, and no other public route. | typecheck, route discovery |
| [MCK-5](08-mocks.md#mck-5--every-call-is-checked-against-the-spec-both-ways) | Every call to the mock is checked against the upstream's spec both ways, and the check is never switched off or weakened. | the mock's route helper, review |
| [MCK-6](08-mocks.md#mck-6--a-mock-route-lands-with-its-first-caller) | A mock route lands in the same change as the first feature that calls it; an operation not implemented answers `501`. | review |
| [MCK-7](08-mocks.md#mck-7--invented-data-from-seeded-builders) | Mock data is invented and comes from seeded builders, shaped exactly like the upstream's answers: never real people, never the upstream's documentation examples. | review |
| [MCK-8](08-mocks.md#mck-8--the-mock-plays-the-upstreams-decisions-and-no-more) | The mock plays the upstream's decisions, as its contract states them, and keeps only the consistency a flow needs. | review |
| [MCK-9](08-mocks.md#mck-9--no-mock-leaks-into-the-app) | No mock leaks into the app: no mock-only account, role, cookie, header, setting or scenario that app code must recognise. | review |
| [MCK-10](08-mocks.md#mck-10--the-mocks-state) | A running app shares one copy: the seed, then the walkthrough's records; stories and tests each read the seed alone, a copy per sign-in, journeys with their own records; resetting someone's running mock needs their go-ahead. | `pnpm standards:check`, review |
| [MCK-11](08-mocks.md#mck-11--stories-and-local-tests-use-the-mocks-data) | Stories and local tests use the mock's data: every design story and every test takes the upstream's data from the mock's seed through the app's own edge, never data of its own. | `pnpm standards:check`, review |
| [MCK-12](08-mocks.md#mck-12--records-name-the-seeds-customers) | A record that names a customer names one of the seed's customers; the mock adds none, and makes up no business, for a list's size or a story's state. | review |
| [MCK-13](08-mocks.md#mck-13--the-mocks-records-are-ones-the-upstream-could-hold) | Every record the mock serves is one the upstream's own rules could reach, and a customer's records are read from one place, so every screen tells the same story. | review, a probe against the upstream's rules |

## [09 · Access and security](09-security.md)

| ID | Rule | Enforced by |
| --- | --- | --- |
| [SEC-1](09-security.md#sec-1--permissions-are-the-unit) | Permissions are the unit: the app asks only `can(permission)`. A role is compared only where it is the subject, through one map of roles and their labels. | `standards/no-role-compare` |
| [SEC-2](09-security.md#sec-2--the-catalogue-is-in-code) | The permission catalogue is in code (`shared/access/permissions.ts`), as `feature.key` with a kind, and each permission names the operations it needs. | access coverage test |
| [SEC-3](09-security.md#sec-3--grants-what-the-source-says-the-person-holds) | A person holds each permission whose underlying operations the source of truth says they may call; the source is the authority on what a role can do, not the design. | grants unit tests |
| [SEC-4](09-security.md#sec-4--the-source-authorises-the-interface-offers-only-whats-held) | The source of truth authorises every call. The interface offers only what a person's permissions allow, hidden rather than greyed. | review |
| [SEC-5](09-security.md#sec-5--approvals-belong-to-the-source-of-truth) | Approvals belong to the source of truth: a governed change is asked of it, and it works out who approves and carries the change out. The app has no approval engine. | review |
| [SEC-6](09-security.md#sec-6--audit-events-belong-to-the-source-of-truth) | Audit events belong to the source of truth. The app records none of its own; names are `area.subject.outcome`. | `pnpm standards:check` (audit events) |
| [SEC-7](09-security.md#sec-7--one-csrf-check) | One CSRF check: a SameSite=Lax session cookie, Origin and Fetch-Metadata, and one static custom header, in one middleware. No per-form tokens. | integration tests |
| [SEC-8](09-security.md#sec-8--security-headers) | Security headers come from `nuxt-security`: nonce CSP, HSTS, `frame-ancestors 'none'`, `nosniff`, COOP; signed-in pages are `private, no-store` and never indexed. | `nuxt.config.ts`, review |
| [SEC-9](09-security.md#sec-9--secrets-live-only-in-runtime-config) | Secrets live only in runtime config: never in code, a client bundle, a store, browser storage or a log. Every key is derived from one secret, one per purpose. | review |
| [SEC-10](09-security.md#sec-10--never-trust-the-browsers-word) | Never trust the browser's word on a permission, an amount or an outcome: the source checks it again. Every input is validated by its schema before use. | review |
| [SEC-11](09-security.md#sec-11--no-html-from-data-safe-links-and-redirects) | No `v-html` with data; `window.open` always sets `noopener`; redirect targets pass an allow-list. | ESLint, review |
| [SEC-12](09-security.md#sec-12--the-session-is-the-sources-sealed-in-a-cookie) | The session belongs to the source of truth: only its token, sealed in an `HttpOnly`, `__Host-` cookie, and nothing about it kept on the server. | integration tests |
| [SEC-13](09-security.md#sec-13--signing-in-and-confirming-who-you-are-belong-to-the-identity-provider) | Signing in and confirming who you are belong to the identity provider: the app passes credentials on and never stores, logs or compares one. | review |

## [10 · Design](10-design.md)

| ID | Rule | Enforced by |
| --- | --- | --- |
| [DSN-1](10-design.md#dsn-1--one-design-rulebook) | This chapter, the project's pattern catalogue (`design/PATTERNS.md`) and the lessons in force are one rulebook, read in that order before designing anything. Where the catalogue and this chapter disagree, the catalogue wins and the review note says so. | `pnpm standards:check` (patterns), review |
| [DSN-2](10-design.md#dsn-2--one-design-system-copied-in-never-edited) | One design system, its code copied into the project and never edited, then its written guidelines; never another system cited or borrowed, and never "fixed" where it is deliberate. | `pnpm standards:check` (layout), review |
| [DSN-3](10-design.md#dsn-3--designs-live-in-the-app-as-stories) | Designs live in the app, as stories of the app's own components; `design/` never holds a component the app needs, and the app never imports `design/`. | ESLint, `pnpm standards:check` (layout) |
| [DSN-4](10-design.md#dsn-4--design-exactly-what-was-asked) | Design exactly what was asked, within what the source provides or the requirements ask for: nothing unasked, unapproved or invented. | review |
| [DSN-5](10-design.md#dsn-5--a-screen-starts-from-the-design-systems-nearest) | A screen starts from the design system's nearest screen or pattern; where it differs, the difference is a departure recorded with the user story that needs it. | `pnpm design:parity`, review |
| [DSN-6](10-design.md#dsn-6--a-design-sets-the-look-never-the-code) | A design sets how a screen looks and behaves, never how its code is written: pages follow this standard and read through the project's contracts. | review |
| [DSN-7](10-design.md#dsn-7--styles-are-scoped-scss-on-the-design-systems-tokens) | Styles are scoped SCSS on the design system's tokens only: no hex, pixel spacing, `!important`, `@extend`, `:deep()`, theme selectors or CSS framework. Light and dark come from the tokens. | Stylelint, `standards/layers-static-styles` |
| [DSN-8](10-design.md#dsn-8--the-frames-colours-are-one-file-of-roles) | The frame and the page it stands on take their colours from one file of roles, each a token or another role; a component reads the roles, and every pair the frame draws meets its contrast in both themes. | Stylelint, `pnpm standards:check` (theme), review |
| [DSN-9](10-design.md#dsn-9--a-composite-has-one-implementation) | A composite (the frame, search, the sign-in layout, the email layout, shared dialogs, a shared page) has one implementation, reused everywhere, never redesigned for a screen. | review |
| [DSN-10](10-design.md#dsn-10--a-flow-finishes-in-its-own-screens) | A flow is finished inside its own screens: its messages and outcomes never move onto Home or another page. | review |
| [DSN-11](10-design.md#dsn-11--four-sizes-each-with-one-job) | A page sets its words in the type scale's sizes, each for one job, never a size between them; a fact's label and value are set apart by weight and colour, never size. | Stylelint (type scale), review |
| [DSN-12](10-design.md#dsn-12--both-themes-read) | Both themes read: the logo follows the ground around it, and every glyph that carries meaning is legible on a dark ground as on a light one. | the story audit (both themes), review |
| [DSN-13](10-design.md#dsn-13--accessibility-is-a-design-input) | Accessibility is a design input: WCAG 2.2 AA, every control labelled, focus managed, status announced, meaning never carried by colour alone. | axe in `pnpm audit:stories`, ESLint, review |
| [DSN-14](10-design.md#dsn-14--screens-people-work-in) | A screen people work in is clear, puts their work in view on arrival with no click to reveal it, is dense with hierarchy, adds friction to match risk, shows data that can't be misread, and works at every width. | review |
| [DSN-15](10-design.md#dsn-15--interface-copy) | Interface copy is in the project's language, sentence case, short and plain; buttons say what they do; it never names an internal system, puts a person's name in a control, names a team as who may act, or rewords what the source calls a permission. | ESLint (ellipsis), review |
| [DSN-16](10-design.md#dsn-16--a-way-to-another-page-is-a-link) | A way to another page is a link: a row that opens its record's page, a card's whole list, a way back. A record is a page; a side sheet is for doing something, never only for reading a record. | review |
| [DSN-17](10-design.md#dsn-17--the-journey-comes-first) | A design starts from the journey: who acts, what they decide, the evidence and where it comes from, then the domain modelled as it really works, at its real scale. Decision controls never sit where the evidence isn't. | review |
| [DSN-18](10-design.md#dsn-18--a-redesign-changes-the-experience-never-what-can-be-done) | A redesign changes the experience, never what can be done: what the source supports and the app does today are its functionality. | review |
| [DSN-19](10-design.md#dsn-19--emails-are-designed-like-screens) | Emails are designed like screens, and their templates are generated from the same copy and layout. | review |
| [DSN-20](10-design.md#dsn-20--a-field-fits-its-data) | A field fits its data: an amount in the amount field, a record found by search, a date by the date picker, a period as From and To, a few choices as radios, a long list searchable, a reason from the source's list. | review |
| [DSN-21](10-design.md#dsn-21--the-pattern-catalogue) | Screens are put together from the pattern catalogue's patterns (a listing, a record, an approval, a history, a form, states, the shell, an overview, overlays, actions and the rest), each mapped once to its components. | `pnpm standards:check` (patterns), review |
| [DSN-22](10-design.md#dsn-22--forms-draw-the-decision) | A form groups what the person decides the way they decide it, as rich as the work; a dialog holds a confirmation and its reason, several fields on one thing open in a side sheet, and a form of many parts is its own page. | review |
| [DSN-23](10-design.md#dsn-23--sending-for-approval-opens-one-dialog) | **Applies when** changes need a second person: sending for approval opens one dialog that says what is approved, before and after, what holds until it is decided, and the reason. | review |
| [DSN-24](10-design.md#dsn-24--files-open-in-the-file-preview) | **Applies when** people open files: every file opens in the file preview, a modal over the page that zooms, pans, turns and steps across the page's files. | review |
| [DSN-25](10-design.md#dsn-25--a-pages-head-holds-its-title-its-count-and-its-actions) | A page's head holds its title, what the source counts beside it and its actions: never a line about one record, a record's amount, or an action that opens a record the person didn't choose. | review |
| [DSN-26](10-design.md#dsn-26--nothing-floats-over-the-content) | Nothing floats over a page's content: actions sit in its flow, at the head or the end of what they act on; on a phone a step's main actions may sit in the design system's foot bar. | review |
| [DSN-27](10-design.md#dsn-27--a-form-opens-with-the-caret-in-its-first-field) | A form opens with the caret in the field typed first; a failed send puts it back in the field to fix; every password field is the design system's password input with its show and hide toggle. | review |
| [DSN-28](10-design.md#dsn-28--a-listing-narrows-by-tabs-search-and-filters) | A listing narrows by tabs, search and filters only: at most four tabs, All included, for its stages; every other narrowing in its filters; one row per item, each column one value. | review |
| [DSN-29](10-design.md#dsn-29--every-region-says-where-it-stands) | Every region says where it stands, once, in its own place: loading in its own shape, empty, nothing matched, failed with Try again, not permitted; a value the source didn't send shows "—". | review |
| [DSN-30](10-design.md#dsn-30--only-the-actions-allowed-are-shown-and-each-says-who-acts) | Only the actions allowed are shown, never greyed; each says who acts and what it does; one action per meaning; every change the source takes has a way in, the first one included. | review |
| [DSN-31](10-design.md#dsn-31--a-status-is-the-design-systems-tag) | A state, status or severity in a column or summary is the design system's tag, in one tone map; its reason is said in words where the status is explained, never only in a tooltip. | review |
| [DSN-32](10-design.md#dsn-32--a-screen-keeps-to-its-subject) | A screen keeps to its subject; one kind of information has one presentation; what people call one thing is one list, in an area someone works in. | review |
| [DSN-33](10-design.md#dsn-33--results-appear-as-theyre-typed) | Results appear as they're typed; the browser checks what the browser can see; a change shows the current value beside the new one; an uploaded file is worked on, not only judged. | review |
| [DSN-34](10-design.md#dsn-34--the-sign-in-page-holds-the-sign-in-only) | The sign-in page holds the sign-in and nothing else, drawn in the frame like every page. | review |
| [DSN-35](10-design.md#dsn-35--layout-is-a-foundation) | Layout is a foundation: no layout exists until a design needs it, and foundations bind to no part. | review |

## [11 · Design process](11-design-process.md)

| ID | Rule | Enforced by |
| --- | --- | --- |
| [DPR-1](11-design-process.md#dpr-1--design-runs-on-the-harness-or-not-at-all) | A design is made on the harness or not at all: a design change waits until OpenDesign answered, `pnpm design:harness open` passed and the craft rules were read whole; a hand-over waits until the stories were looked at, audited, gated and critiqued. | the design guard hook, `pnpm test` (harness tests) |
| [DPR-2](11-design-process.md#dpr-2--the-harness-is-set-up-in-every-folder-a-session-starts-in) | OpenDesign and Playwright are the project's two MCP servers, enabled in every folder a session can start in; a session without them reloads before it designs. | `pnpm standards:check` (agents) |
| [DPR-3](11-design-process.md#dpr-3--journey-first-then-model-draw-look-audit-and-present-without-stopping) | A design goes journey first, then model, draw, look, audit and present, without stopping; what's unclear is written down as an assumption and the work carries on; questions come in one list at the end. | review |
| [DPR-4](11-design-process.md#dpr-4--storybook-is-the-designs-source) | Storybook is the design's source and its documentation: every part, pattern and screen is a story, with an inventory of the parts and an About page per area. | `pnpm standards:check` (story titles), review |
| [DPR-5](11-design-process.md#dpr-5--a-part-is-shown-component--variant--state) | A part is shown Component › Variant › State: a story file per component, a story per variant, and its states inside it. | `pnpm standards:check` (story titles), review |
| [DPR-6](11-design-process.md#dpr-6--a-story-reads-the-mock-live) | A story reads the mock live, through the app's own server, as the person looking; it answers none of the source's data itself, and a call the mock doesn't answer says so. | review |
| [DPR-7](11-design-process.md#dpr-7--a-screens-state-is-reached-as-a-person-reaches-it) | A screen's state is reached as a person reaches it, or drawn by its story's arguments: no frame scenarios and no mock-only switch. | review |
| [DPR-8](11-design-process.md#dpr-8--a-story-opens-at-its-state-and-waits) | A story opens at its state and waits for the reviewer: a screen story never plays by itself, and the stories follow the person's order. | review |
| [DPR-9](11-design-process.md#dpr-9--a-story-is-reviewable-without-its-source) | A story is reviewable without its source: titled in words by its folder, drawn by the app's own components, responsive, deterministic, and every control works. | `pnpm standards:check` (story titles), review |
| [DPR-10](11-design-process.md#dpr-10--look-at-it-yourself-at-every-width-and-theme) | Look at it yourself before handing over, at 1440, 1024, 390 and 320 and in both themes, and measure what looking misses: every cell's widest content, the widths either side of each breakpoint. | `pnpm design:harness look`, the design guard |
| [DPR-11](11-design-process.md#dpr-11--the-standing-critic) | One standing critic, started once, critiques each design's jobs once they are built: one walk and one re-check per job, one pass at the plan's close within 30 minutes; it judges the stories, never the code. | the critique tool's checks, the hooks |
| [DPR-12](11-design-process.md#dpr-12--a-correction-made-once-holds-everywhere) | A correction made once holds everywhere: it becomes a lesson with its rule and, where it can be measured, a check; every session hears the lessons in force. | `pnpm critique:lesson`, the session-start and after-edit hooks |
| [DPR-13](11-design-process.md#dpr-13--a-restructure-changes-nothing-anyone-sees) | A restructure changes nothing anyone sees: every screen and story draws and behaves as before, or the step goes to the owner first. | review |
| [DPR-14](11-design-process.md#dpr-14--a-promoted-design-is-corrected-in-the-app) | A design promoted to the app is corrected in the app: its components live in their feature, and every later correction is made there and looked at in the app. | review |
| [DPR-15](11-design-process.md#dpr-15--explorations-are-quick-tests-in-their-own-section) | Explorations are quick tests in a section of their own, which nothing imports; they never change the standard or an approved screen. | ESLint, review |
| [DPR-16](11-design-process.md#dpr-16--a-designs-note-says-why-each-choice-won) | A design's review note says why each choice won and what lost, lists its departures and its assumptions, and is checked by a second reviewer who hasn't read the author's answers. | review |

## [12 · Testing](12-testing.md)

| ID | Rule | Enforced by |
| --- | --- | --- |
| [TST-1](12-testing.md#tst-1--test-the-apps-own-responsibilities) | Test the app's own responsibilities: the browser's behaviour, the server's mapping and validation, routing, cookies and sessions, the contracts and the tooling. The upstream's rules are the upstream's. | review |
| [TST-2](12-testing.md#tst-2--every-new-test-earns-its-place) | Every new test earns its place: it names the failure it catches, asserts what a person or caller sees, and isn't repeated at another layer. | review |
| [TST-3](12-testing.md#tst-3--each-suite-owns-one-boundary) | Each suite owns one boundary and has its command: unit, integration, end to end, the lint rules' own tests. | `vitest.config.ts`, `playwright.config.ts` |
| [TST-4](12-testing.md#tst-4--dont-test-the-mock) | Don't test the mock: no test whose subject is a mock, and no new cases in any that exist. | review |
| [TST-5](12-testing.md#tst-5--the-upstreams-data-is-the-mocks) | The upstream's data in a test is the mock's, read live, never a fixture of the test's own; time comes from a clock; a failure comes from stubbing the adapter, never from teaching the mock to fail. | review |
| [TST-6](12-testing.md#tst-6--delete-tests-with-their-responsibility) | A test whose responsibility is retired is deleted in the same change; an assertion is never weakened to keep a count. | review |
| [TST-7](12-testing.md#tst-7--a-flaky-test-is-fixed-or-removed-within-a-day) | A flaky test is fixed or removed within a day: never retried into a pass, slept around, or given a longer timeout to hide it. | review |
| [TST-8](12-testing.md#tst-8--report-what-ran) | A report names which suites ran, their counts and results, and what didn't run. | review |
| [TST-9](12-testing.md#tst-9--where-tests-live) | A unit test sits beside its code as `<file>.test.ts`; integration in `tests/integration/`, journeys in `tests/e2e/`; every check has a case it reports and one it doesn't. | `vitest.config.ts`, `pnpm standards:check` |
| [TST-10](12-testing.md#tst-10--end-to-end-journeys) | One end-to-end journey per flow proves its pages are wired, run against a staging build on a port of its own, signing in as a person does. | `pnpm test:e2e`, CI |
| [TST-11](12-testing.md#tst-11--no-targets-snapshots-or-screenshot-comparisons) | No coverage or count targets, snapshots or screenshot comparisons. | review |

## [13 · Implementation and audits](13-implementation-and-audits.md)

| ID | Rule | Enforced by |
| --- | --- | --- |
| [IMP-1](13-implementation-and-audits.md#imp-1--read-then-decide-where-it-belongs) | Read the task, the code it changes and the nearest example of the same kind before writing; decide where the code belongs from this standard. | review |
| [IMP-2](13-implementation-and-audits.md#imp-2--the-rule-wins-over-the-code) | When code and a rule disagree, the rule wins: the code is a known gap, fixed or listed, never copied. | review |
| [IMP-3](13-implementation-and-audits.md#imp-3--one-way-to-do-each-job) | One way to do each job: follow the way the standard names, and never add a second. | lint, review |
| [IMP-4](13-implementation-and-audits.md#imp-4--a-restructure-changes-nothing-visible) | A restructure changes nothing visible: what's found wrong goes to the defects list, an open choice takes the option that changes nothing, and the work carries on. | review |
| [IMP-5](13-implementation-and-audits.md#imp-5--a-running-dev-server-keeps-its-paths) | A running dev server keeps its paths: never move a module it has loaded, write a module before what imports it, and load a page after applying a change. | review |
| [IMP-6](13-implementation-and-audits.md#imp-6--check-where-the-work-passes) | Before handing over executable changes, `pnpm gate:fast` passes with the relevant suites; `pnpm gate` passes before a merge; documents take document checks. | agent hooks, git hooks, CI |
| [IMP-7](13-implementation-and-audits.md#imp-7--fix-failures-in-one-batch) | Run the checks once, list every failure, fix them all, then run once more. Never one failure at a time. | review |
| [IMP-8](13-implementation-and-audits.md#imp-8--build-the-whole-plan-then-check-it-once) | Build the whole plan, then check it once: every sub-task back to back, then one look, one audit and one critique over all of them. | review |
| [IMP-9](13-implementation-and-audits.md#imp-9--an-audit-numbers-every-finding) | An audit numbers every finding the owner might answer, each with what it is, where it lives, its journey and impact, who acts, whether the source can solve it, its decisions set out in full, and its recommendation written out. | review |
| [IMP-10](13-implementation-and-audits.md#imp-10--the-visible-audit) | The visible audit opens only the stories of what was designed, in a real browser, at the design's widths in both themes; every flow it touches is walked to its end; then you look yourself. | `pnpm audit:stories` (refuses a sweep), review |
| [IMP-11](13-implementation-and-audits.md#imp-11--behaviour-audits-on-a-running-app) | A behaviour audit drives a running app from your own script, opening and cancelling only; it never acts on shared state. | review |
| [IMP-12](13-implementation-and-audits.md#imp-12--open-defects-live-in-one-list) | A defect not fixed in the same work goes to the defects list with the next `TD-` ID, and is deleted once fixed and checked. | review |
| [IMP-13](13-implementation-and-audits.md#imp-13--resolving-conflicts-carries-the-other-sides-work) | Resolving conflicts means resolving the markers and carrying the other side's changes into the code that replaced theirs; never staging, committing or finishing the merge. | review |
| [IMP-14](13-implementation-and-audits.md#imp-14--words-that-mean-one-thing) | Some words mean one thing: "implementation only", "end to end", "resolve the conflicts", "Done". | review |
| [IMP-15](13-implementation-and-audits.md#imp-15--an-audit-of-flows-starts-from-the-screens) | An audit of flows starts from the app's screens: every action each screen offers, in every state, as everyone who acts, walked to an outcome that shows. | review |
| [IMP-16](13-implementation-and-audits.md#imp-16--a-design-moved-into-the-app-loads-every-page) | A design moved into the app loads every page it touches, on a running app, before it's handed over. | review |
| [IMP-17](13-implementation-and-audits.md#imp-17--a-small-asked-change-is-made-gated-and-reported) | A small change asked for is made, gated and reported: no Storybook, look or audit run unless it changes a design or the owner asks. | review |

## [14 · Collaboration](14-collaboration.md)

| ID | Rule | Enforced by |
| --- | --- | --- |
| [CO-1](14-collaboration.md#co-1--source-priority) | Source priority: the owner's current request; this standard and the project's own rules; the design system's rules; the register, plans and specs; the existing code; general practice. General practice never overrides a rule here. | review |
| [CO-2](14-collaboration.md#co-2--a-brief-first) | Every task starts from a brief whose "Done when" lines are its acceptance criteria. A task in the register can just be named. | review |
| [CO-3](14-collaboration.md#co-3--read-then-ask) | Read the task, the code it changes and the nearest example before writing. A clear request: state the reading in a line and go. A choice only the owner can make goes in the plan's decisions, numbered, with a proposed answer. | review |
| [CO-4](14-collaboration.md#co-4--plan-before-work) | Every task is planned before work starts, in an HTML plan the owner approves. A choice between options that are the owner's goes first in a proposal. | review |
| [CO-5](14-collaboration.md#co-5--every-sub-task-in-one-table) | A plan opens, after its summary, with a table of every sub-task needed to finish it end to end, each linked to its section. | review |
| [CO-6](14-collaboration.md#co-6--walkthroughs-as-html-pages) | Proposals, plans, completion documents and audits are standalone HTML walkthroughs, every change shown as code, each checked in a browser screen by screen before it's sent. | review |
| [CO-7](14-collaboration.md#co-7--small-steps) | Make the smallest change that meets the brief. Don't touch unrelated code, and never revert a change you didn't make. | review |
| [CO-8](14-collaboration.md#co-8--requires-approval-means-finished) | Requires approval means finished: implemented, tested, verified, meeting every criterion. Report it in binary terms with the evidence; never "should work". | review |
| [CO-9](14-collaboration.md#co-9--a-completion-document-straight-away) | When a workstream's last task reaches Requires approval, write its completion document straight away, link it from the plan, and send it. | review |
| [CO-10](14-collaboration.md#co-10--only-the-owner-marks-done) | Only the owner marks Done, by an explicit instruction after reviewing the work. Merging and Done are separate decisions. | review |
| [CO-11](14-collaboration.md#co-11--stop-and-report) | Stop and report when the same failure survives two attempts, the scope grows, a request breaks a rule, what you find doesn't match the plan, or you're pressed to skip a step. | review |
| [CO-12](14-collaboration.md#co-12--a-workstream-goes-to-the-owner-whole) | A workstream goes to the owner whole, implemented end to end. Questions and blockers don't wait. | review |
| [CO-13](14-collaboration.md#co-13--only-the-owner-deletes-a-document) | Only the owner deletes a proposal, plan or completion document; moving or emptying one counts as deleting it. | review |
| [CO-14](14-collaboration.md#co-14--number-every-item) | Number every item you report: one count per conversation and per document, never reused, and every mention says what the item is. | review |
| [CO-15](14-collaboration.md#co-15--clear-language-a-real-example-a-code-source) | Clear language, a real example, a code source: short sentences, the main point first, `path:line`, and how far each claim was checked. | review |
| [CO-16](14-collaboration.md#co-16--do-the-work-yourself) | Do the work yourself: no sub-agent unless the owner asks, and then one at a time, saying why first. | review |
| [CO-17](14-collaboration.md#co-17--every-correction-becomes-a-rule) | Every correction becomes a rule in the standard, in the same piece of work, applied everywhere it recurs; a design correction that holds beyond one screen becomes a lesson. | review |
| [CO-18](14-collaboration.md#co-18--end-to-end-means-without-stopping) | End to end means without stopping: every sub-task in one go, the plan and register kept current, stopping only for CO-11 or a decision only the owner can make. | review |
| [CO-19](14-collaboration.md#co-19--only-the-owner-commits) | Only the owner commits, stages, merges, pushes and makes branches. Never offer to. | review |
| [CO-20](14-collaboration.md#co-20--hands-off-what-you-didnt-start) | Hands off what you didn't start: never start, stop, restart or kill a process you didn't start. When the shared browser is busy, start a Storybook and a browser of your own and look live; then clean up every resource you used. | review |
| [CO-21](14-collaboration.md#co-21--the-register-keeps-one-layout-and-stays-current) | The register keeps one layout, and every place that lists a task gets its status as each task clears. | review |
| [CO-22](14-collaboration.md#co-22--a-plan-stands-alone) | A plan stands alone: it never references future work, never builds what only later work uses, and its questions are the project's own. | review |
| [CO-23](14-collaboration.md#co-23--concerns-are-about-product-and-the-experience) | Concerns are about product and the experience: never how the upstream is built, and never mock data or mock behaviour. | review |
| [CO-24](14-collaboration.md#co-24--a-project-with-no-users-is-greenfield) | **Applies when** the project has no users yet: report a change as what changed and why, never as something people will notice, and raise no migration or compatibility concern. | review |
| [CO-25](14-collaboration.md#co-25--rules-live-in-the-repository) | Rules live in the repository: what an agent learns about how to work goes into the standard or the project's own rules, never only in a chat or an agent's memory. | `pnpm standards:check`, review |
| [CO-26](14-collaboration.md#co-26--know-which-session-you-are-and-work-where-the-owner-says) | Know which session you are, work on your worktree's branch, and work in the folder and branch the owner names. | review |
| [CO-27](14-collaboration.md#co-27--know-where-it-ran-before-explaining-it) | Before explaining what the app did, establish where it ran, and read that environment's own settings for what it calls. | review |
| [CO-28](14-collaboration.md#co-28--answer-the-question-asked) | Answer the question asked, in the form asked: a question about how something should work gets the design, not the faults the owner already knows. | review |
| [CO-29](14-collaboration.md#co-29--design-choices-are-the-designers) | Every design choice is the designer's: made from the user stories, the design system and the evidence, written up with why it wins and what lost, checked by the critic; never put to the owner in any form. | the owner's stop hook, review |
| [CO-30](14-collaboration.md#co-30--sessions-settle-what-is-between-them) | What's between the sessions is never the owner's: requests, disagreements, records, turns and ownership are settled among the sessions by the tie-break, and reported as done. | review |
| [CO-31](14-collaboration.md#co-31--a-plan-is-written-for-the-session-that-carries-it-out) | A plan is written for the session that carries it out: it ends with a hand-off a cold session can start from, and one that designs defines the experience end to end before its sub-tasks. | review |
| [CO-32](14-collaboration.md#co-32--what-needs-the-owner-goes-under-needs-you) | What only the owner can give goes under a **Needs you** heading at the end of the reply, one item to a line, each opening with what they're to do; nothing else goes there. | the owner's inbox hook |

## [15 · Agents and tooling](15-agents.md)

| ID | Rule | Enforced by |
| --- | --- | --- |
| [AGT-1](15-agents.md#agt-1--agentsmd-is-every-agents-entry) | `AGENTS.md` is every agent's entry: it names the owner, points to the standard and the project's documents, and holds the project's own rules; `CLAUDE.md` is one line, `@AGENTS.md`. | `pnpm standards:check` (agents) |
| [AGT-2](15-agents.md#agt-2--two-mcp-servers-enabled-in-every-folder) | The project's `.mcp.json` names OpenDesign and Playwright, each started by the standard's launcher; every folder a session can start in enables both. | `pnpm standards:check` (agents) |
| [AGT-3](15-agents.md#agt-3--agent-hooks-hold-the-rules-as-the-work-happens) | Agent hooks hold the rules as the work happens: the lessons at session start, the design guard before a call, lint after an edit, the harness record after a design tool, the fast gate before a turn ends. | `pnpm standards:check` (agents) |
| [AGT-4](15-agents.md#agt-4--git-hooks-and-ci) | The git hooks run lint on a commit and the fast gate on a push, once the owner switches them on; CI runs the whole gate on every pull request. | `pnpm standards:check` (agents) |
| [AGT-5](15-agents.md#agt-5--skills-ship-with-the-standard) | The design skills ship with the standard (open-design, open-design-creator, critique, patterns) and are linked into the project, never copied and edited. | `pnpm standards:check` (agents) |
| [AGT-6](15-agents.md#agt-6--every-session-has-its-own-ports-and-its-own-browser) | Every folder has its own ports, and every session that needs a server or browser of its own takes a free port, its own cache and an isolated profile, and cleans up after itself. | `.standards/tools/ports.mjs`, review |
| [AGT-7](15-agents.md#agt-7--an-agents-memory-points-to-the-standard) | An agent's memory points to the standard and holds no rule of its own; what an agent learns about how to work goes into the standard or the project's own rules. | review |
| [AGT-8](15-agents.md#agt-8--the-owners-own-hooks) | The owner's own hooks (Needs you, and no design questions) are installed once per machine, from the standard's templates. | review |
| [AGT-9](15-agents.md#agt-9--the-commands) | The commands are pnpm scripts, the same in every project, each with one job. | `pnpm standards:check` (scripts) |
| [AGT-10](15-agents.md#agt-10--tool-input-carries-characters-not-escapes) | Tool input carries characters, not escape sequences. | review |

## [16 · Adoption](16-adoption.md)

| ID | Rule | Enforced by |
| --- | --- | --- |
| [ADO-1](16-adoption.md#ado-1--add-the-standard-to-a-project) | A project adds the standard as a pinned copy in `.standards/` (a git subtree of a tagged version), then runs `pnpm standards:setup`. | `pnpm standards:check` (drift) |
| [ADO-2](16-adoption.md#ado-2--pin-a-version-move-the-pin-to-upgrade) | The project pins one version, and upgrades by moving the pin, reading the changelog, and running setup and the gate. | `pnpm standards:check` (drift) |
| [ADO-3](16-adoption.md#ado-3--never-edit-standards) | Nobody edits `.standards/`: a change to it fails the drift check; a project's own rule goes in its own rules. | `pnpm standards:check` (drift) |
| [ADO-4](16-adoption.md#ado-4--the-projects-facts-are-one-config-file) | The project's facts are one config file, `standards.config.mjs`, validated by every check. | `pnpm standards:check` (config) |
| [ADO-5](16-adoption.md#ado-5--the-projects-own-rules-sit-in-agentsmd) | The project's own rules sit in `AGENTS.md`, under "This project's own rules", in the standard's rule format. | `pnpm standards:check` (agents) |
| [ADO-6](16-adoption.md#ado-6--setup-writes-the-wiring-and-never-overwrites) | Setup writes the wiring (scripts, configs, hooks, MCP servers, templates) and never overwrites a file without `--force`; it reports what it wrote and what differs. | `pnpm test` (setup's tests) |
| [ADO-7](16-adoption.md#ado-7--ci-runs-the-gate) | CI runs `pnpm gate`, which includes `pnpm standards:check`. | `pnpm standards:check` (agents) |
| [ADO-8](16-adoption.md#ado-8--an-existing-project-adopts-in-steps) | An existing project adopts in steps: setup, check, every finding listed in an audit, then fixed layer by layer, nothing visible changing. | review |
| [ADO-9](16-adoption.md#ado-9--a-rule-that-holds-for-every-project-changes-here) | A rule that holds for every project changes in the standard's repository, with its Why, a new version and a changelog entry; never in a project's copy. | `node tools/standards.mjs --check` (the standard's own) |
