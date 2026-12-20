# 07 · Contracts and upstream APIs

**Applies when** the app's server forwards to an upstream API it doesn't own.

The app isn't an API authority: it forwards to the upstream. Its contracts say what the app calls on the upstream, in
the upstream's own shapes, and they are its requirements of the upstream. The mock implements exactly the contracts,
and the API docs are generated from them, so what the app calls, what the mock serves and what the upstream's team
reads never differ.

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| CON-1 | The upstream's contracts are three layers and nothing else: its document as copied, the project's requirements (`shared/api/upstream/`), and the requirements document generated from them. There is no project-only API layer. | generators' `--check`, `pnpm standards:check` |
| CON-2 | Each contract is generated from the upstream's own document, or from a proposal written in the upstream's form, and is never edited by hand. | `pnpm contracts:check` |
| CON-3 | A contract exists only for an operation the code calls; one that nothing calls is removed. | `pnpm contracts:check` |
| CON-4 | A contract says everything about its call: method, the browser's path, the upstream's path (`forward`), who may call it, confirmation, idempotency, and zod schemas for every part. Contracts are plain data and zod. | typecheck, ESLint |
| CON-5 | A contract is named `VERB_RESOURCE` in constant case, from its method, path and answer, with the upstream's own name kept as `operationId`. | `pnpm contracts:check` |
| CON-6 | A proposal extends the upstream's own API in its form: its shapes, ids, money units and lifecycles, with what the project adds and why. | review |
| CON-7 | A gap is only what the upstream doesn't have in any shape or form. Drift, and the upstream giving the same thing another way, are the project's to follow. | review |
| CON-8 | Work in this order: source what the upstream sends today; account for every drift; add each gap as a proposal and its mock behaviour in the same change; regenerate; tell the upstream only what it lacks, screen by screen. | review, `pnpm contracts:drift` |
| CON-9 | When the upstream delivers an operation: move the pin, list its id, delete its proposal, regenerate, and check it against the upstream's sandbox. | `pnpm contracts:drift` |
| CON-10 | The API docs are generated from the requirements document and served on non-production builds, each operation and field marked as the upstream's own or proposed; never written or published by hand. | `pnpm contracts:check` |
| CON-11 | A requirement for the upstream goes screen by screen, once the app uses everything the upstream already provides: what each screen shows and each action needs, never routes, written in the upstream's terms without the project's internals. | review |

---

## CON-1 · Three layers, and nothing else

**Rule.**

| Layer | File | What it is |
| --- | --- | --- |
| The upstream's document | `contracts/upstream/openapi.json` | Every operation the upstream supports: its own OpenAPI document, copied unchanged at one revision by `pnpm contracts:pull` |
| The project's requirements | `shared/api/upstream/` | `requirements.json` lists the operations the app calls; `proposed/` holds what the upstream lacks, in its form; each `<resource>.ts` is the generated zod contract |
| The requirements document | `contracts/requirements/openapi.json` | Generated from the requirements by `pnpm contracts:generate`: what the API docs serve, the project's record of what it calls and assumes |

- No other contract folder, overlay, stitched document or older generation of the design is kept.
- There is no project-only API layer of any kind: the browser calls the upstream's own paths under `/api/`, forwarded
  unchanged ([SRV-3](06-server.md#srv-3--the-servers-own-routes-are-few-and-inventoried)).
- The project's own few contracts (signing in) are written with `defineContract` in `shared/api/`.
- The paths are the defaults; `standards.config.mjs` (`upstream`) names them if a project's differ.

**Why.** Generations of an API design kept side by side disagree, and nobody knows which one the code follows. A
project-only layer means a sweep to go live rather than a change of configuration.

**Checked by.** each generator's `--check` in `pnpm lint`; `pnpm standards:check` refuses a path under `/api/` that
isn't an upstream path or a listed own route.

## CON-2 · Shapes come from the upstream, and are generated

**Rule.**
- Each contract in `shared/api/upstream/<resource>.ts` is generated from the upstream's document, so its paths, names,
  types, money units and lifecycles never drift from the upstream's.
- Where the upstream lacks something the app needs (an operation, a field, a value), the addition is written in the
  upstream's form, with why, in `shared/api/upstream/proposed/`, and the contract is generated from it the same way.
- A generated contract is never edited by hand. Generated files are committed, and `pnpm lint` fails when any is stale
  ([LAY-8](01-project-layout.md#lay-8--generated-files)).

**Why.** The app isn't an API server. Its zod contracts define its requirements of the upstream, with shapes sourced
from the upstream's own API, so they can't drift from what the upstream will deliver.

**Checked by.** `pnpm contracts:check`.

## CON-3 · Only what the code calls

**Rule.** A contract exists only for an operation the app's code calls: its id is in `requirements.json`. One that
nothing calls is removed, not kept for later. A mock route or a docs entry never exists without its contract.

**Checked by.** `pnpm contracts:check` (every listed id is imported by `app/queries/` or a store).

## CON-4 · A contract says everything about its call

**Rule.**
- Every contract is written with `defineContract` (`shared/api/define.ts`): `operationId`, `method`, `path` (the
  browser's), `forward` (the upstream's path), `summary`, who may call it (`permission`, or `signedIn: "reason"`, or
  `public: "reason"`), `confirm` where a confirmation is needed, `idempotency`, and zod schemas for params, query, body
  and response, with the extra error codes it may return.
- Contracts are plain data and zod: they import nothing from `app/` or `server/`.
- Request schemas are strict; response schemas from the upstream are tolerant
  ([SRV-5](06-server.md#srv-5--adapters-keep-the-sources-facts)).

**Example.**

```ts
export const CREATE_REFUND = defineContract({
    operationId: "createRefund",
    method: "POST",
    path: "/api/refunds",
    forward: "/refunds",
    summary: "Refund an order",
    permission: "refunds.create",
    idempotency: "client-reference",
    // body and response: zod schemas from the upstream's document
});
```

**Checked by.** typecheck, ESLint (`shared/` import rules).

## CON-5 · Contract names

**Rule.** A contract's constant is `VERB_RESOURCE` in constant case, worked out from its method, its path and its
answer: `LIST`, `GET`, `CREATE`, `EDIT`, `REPLACE` or `DELETE`, then the resource (`LIST_APPROVAL_REQUESTS`,
`CREATE_REFUND`). The upstream's own name for the operation stays as `operationId`.

**Why.** The upstream's operation ids follow its own conventions, which vary. A name worked out from the call reads the
same everywhere in the app.

**Checked by.** `pnpm contracts:check`.

## CON-6 · Proposals extend the upstream's own API

**Rule.**
- A proposal keeps the upstream's existing shapes, meanings, ids, money units and lifecycles, and adds what the app
  needs, with why. It is written in the upstream's form: its routes, its field names, its conventions.
- A product the upstream's other clients already use is a reference for what exists (which products, states,
  exceptions and decisions), never for the upstream's endpoints, scopes or shapes.
- A display label never replaces the underlying status: keep both when they say different things.
- Audit the upstream's published contracts directly, tell a view's transformation from a change to the domain, and
  record the source and the reason for each difference.
- The contracts, the requirements document and the mock agree by construction. That doesn't certify the upstream's
  delivery, which is checked against the upstream itself (CON-9).

**Checked by.** review.

## CON-7 · What a gap is

**Rule.**
- The upstream owns its API and is its authority. The contracts record what the app implements against it today,
  nothing more.
- A gap is only something the app needs that the upstream's API doesn't have in any shape or form. Before calling
  something a gap, search the upstream's whole API for it.
- When the upstream changes, the contracts follow (move the pin). That's drift: the project's work, never a gap or the
  owner's choice.
- When the upstream gives the same thing another way (another route, another field, an id to read further, a request
  to approve instead of a direct change), the app moves onto it and withdraws its proposal. That isn't a gap either.

**Why.** Treating drift as a gap asks the upstream's team to build what they already have, and teaches the app to argue
with its source of truth.

**Checked by.** review.

## CON-8 · The way to work, in order

**Rule.** Always, in this order:

1. **Source what the upstream sends today** for the operations the app implements: its current document
   (`pnpm contracts:pull`), and its sandbox where it can be reached. Measure the drift, operation by operation: none,
   additive or breaking.
2. **Account for every drift in the contracts**: move the pin, or list an operation the upstream has now built in
   `requirements.json` and delete its proposal. Regenerating carries it to the mock and the docs in the same change.
3. **Add each gap** as a proposal in the upstream's form in `proposed/`, with why, and implement it in the mock in the
   same change ([MCK-4](08-mocks.md#mck-4--the-mock-implements-exactly-the-contracts)).
4. **Regenerate**: the API docs serve the result (CON-10).
5. **Tell the upstream** what it lacks in any shape or form, screen by screen, once the app uses everything the upstream
   already provides for those screens (CON-11). Steps 1 to 4 are the project's own way of working on the mock; only step
   5 reaches the upstream.

**Checked by.** review; `pnpm contracts:drift` measures step 1.

## CON-9 · When the upstream delivers an operation

**Rule.** Move the pin (`pnpm contracts:pull`), list its operation id in `requirements.json` and delete its proposal,
regenerate (`pnpm contracts:generate`), and check it against the upstream's sandbox (`pnpm contracts:drift`). Whether
it's available comes from the operation's real answer, never a flag.

**Checked by.** the generators' checks, `pnpm contracts:drift`.

## CON-10 · The API docs are generated

**Rule.**
- `pnpm contracts:generate` writes the requirements document from the contracts' sources, in the upstream's form, each
  operation and field marked as the upstream's own (`x-upstream-published`) or the project's proposal
  (`x-upstream-proposed`).
- An API reference page (`@scalar/api-reference`) serves it at `/__docs/api` in development and staging builds only.
  It's the project's record of what it calls and assumes: the contracts, the mock and the screens agree with it. It
  isn't how the upstream hears of a gap: that's the per-screen pack (CON-11).
- A new need is first a proposal the code calls, regenerated, so the mock plays it; never an edit to a document, and
  never a published artifact.

**Checked by.** `pnpm contracts:check`.

## CON-11 · A requirement for the upstream is written for the upstream

**Rule.**
- **The app first.** Before a requirement is drafted, the app uses everything the upstream already provides for the
  screens it concerns: an audit of what the upstream offers against what the app uses, then the design changes, then
  the build. Only what the upstream lacks in any shape or form (CON-7) is left to ask for.
- **Screen by screen, never routes.** A requirement goes to the upstream as a per-screen pack: page by page as the
  design draws them, what each screen shows, each action on it, what the action applies to and needs, who may take it,
  and numbered open questions. It names no route, method or payload shape: the upstream designs the endpoints. The
  proposals stay the project's working assumption for the mock (CON-8), and aren't sent as the request.
- **Written for the upstream.** It says what goes wrong without it, what it solves, and what the upstream should
  provide in its own terms (its records, fields and conventions), with "Done when" lines, then questions and risks. The
  project's internals (its files, functions and how it maps answers) stay out; one sentence on the effect is enough.
  Questions are never about how the upstream is built ([CO-23](14-collaboration.md#co-23--concerns-are-about-product-and-the-experience)).

**Why.** Requirements drawn as generated endpoints cause back and forth: the upstream's team designs its own API and
needs to know what each screen renders and does. Asking before using what already exists asks for things it has.

**Checked by.** review.
