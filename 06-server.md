# 06 · The server

What the app's Nitro server does and doesn't do. Most rules hold for every server; those marked **Applies when** hold
where the server is a backend for the frontend: it forwards each request to an upstream API that owns the data and the
rules, and keeps no data of its own.

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| SRV-1 | The server holds no business rules: no decision, default, join, count, label or refusal wording of its own. Every decision is the source of truth's. | review |
| SRV-2 | *Pass-through:* one request makes exactly one fixed call upstream, through one forwarding entry and a generated registry. No preflight, join, polling, read-before-write or read-after-write. | `pnpm standards:check` (forwarding), integration tests |
| SRV-3 | The server's own routes are few and inventoried (signing in, identity round trips, health probes), each defined through one route helper and holding no business logic. | `pnpm standards:check` (routes) |
| SRV-4 | Only adapters (`server/adapters/<service>/`) talk to other services or import their contracts, SDKs or clients. | ESLint `no-restricted-imports` |
| SRV-5 | Adapters keep the source's facts: they may rename fields, unwrap envelopes and convert units without changing meaning, read tolerantly, and never infer a missing fact. | review |
| SRV-6 | Every call upstream carries the person's own token and an explicit timeout (5 s reads, 15 s writes), and a write is never retried. | integration tests, review |
| SRV-7 | Middleware guards every request once (the CSRF check, the mock namespace guard); a new middleware is the owner's decision. | review, integration tests |
| SRV-8 | Server plugins check the configuration at start-up and set up observability; nothing else runs on every request. | review |
| SRV-9 | *Pass-through:* the server keeps no data: no database, cache service, queue, job or worker, and no server cache of references or tokens. | `pnpm standards:check` (dependencies) |
| SRV-10 | One image per commit, promoted unchanged; one stateless web role; traffic only once `/readyz` answers; production builds leave the mocks out. | `pnpm standards:check` (production boundary), review |
| SRV-11 | *Pass-through:* the server sends no email; the upstream does. The project designs the templates, which are generated from the same copy and layout as its stories. | the templates' `--check` |

---

## SRV-1 · The server holds no business rules

**Rule.**
- The server parses HTTP, keeps the session, calls the service that owns the data and maps transport answers and
  refusals.
- Never in `server/`: branching on data, defaults (`?? "out"`), computed values (an expiry from hours), dropping or
  swallowing results, wording (refusal sentences, labels), state, `canX` permission checks, choosing an endpoint from
  returned facts.
- **Applies when** the server forwards to an upstream: what the upstream lacks is a proposed requirement of it and a
  mock behaviour ([CON-8](07-contracts.md#con-8--the-way-to-work-in-order)), never a local implementation. Until the
  upstream delivers it, the feature shows as unavailable against the real upstream.

**Why.** "Pass-through" read as "may compose" turns the server into a second source of truth that disagrees with the
first. Every decision abstracted into the source (or its mock) means going live is a configuration change.

**Checked by.** review.

## SRV-2 · One request, one fixed call upstream

**Applies when** the server forwards to an upstream API.

**Rule.**
- An ordinary request with a valid token makes exactly one fixed upstream call. No permission preflight (`/me`), joins,
  pagination exhaustion, polling, read-before-write, read-after-write or automatic retry of a write.
- The upstream authenticates the caller and checks permissions, confirmation and record scope on the operation itself.
- Edge branches for HTTP parsing, renewing an expired token and mapping refusals are legitimate. Domain decisions,
  generated labels, invented defaults and choosing endpoints are not.
- Domain routes have no route files of their own. One entry (`server/api/[...path].ts`) mounts the forwarding router;
  the contract generator writes the registry from the contracts in `shared/api/upstream/`, each forwarded to the
  upstream path its `forward` names. The router permits only the declared methods; an unknown path or method answers
  404 without calling upstream.
- The forwarding transport validates the upstream's envelope, status and data in every environment.

**Example.** The whole forwarding entry:

```ts
import { createForwardingRouter } from "#server/utils/forwarding-router";

export default createForwardingRouter();
```

**Why.** Going live must be a configuration change, never a rewrite. A server that makes one fixed call per request has
nothing to rewrite.

**Checked by.** `pnpm standards:check` (the entry's exact shape, when `upstream` is set in the config), integration
tests of the forwarder.

## SRV-3 · The server's own routes are few and inventoried

**Rule.**
- Besides the forwarding entry, the server has only the routes listed under "This project's own rules" in `AGENTS.md`:
  typically signing in (which keeps the upstream's session token on the server), an identity provider's round trip,
  and the health probes `/healthz` and `/readyz`.
- Each is defined with one route helper (`defineRoute(contract, handler)`, `server/utils/define-route.ts`), at Nitro's
  matching path and method, and does HTTP protocol work through adapters. No business logic in a route file.
- There is never a project-only API layer in front of the upstream (`/api/app`, say): the browser calls the
  upstream's own paths under `/api/`, forwarded unchanged ([CON-1](07-contracts.md#con-1--three-layers-and-nothing-else)).

**Why.** An app that calls its own API layer needs a full sweep to go live against the real upstream, rather than a
change of configuration.

**Checked by.** `pnpm standards:check` refuses a file under `server/api/` that isn't the forwarding entry or listed.

## SRV-4 · Only adapters talk to other services

**Rule.**
- Everything that talks to another service lives in `server/adapters/<service>/`.
- Only adapters import a contract document or its types (`#contracts/…`), another service's SDK, or `openapi-fetch`.
  Everything else uses the project's own types and the adapters' functions.

**Checked by.** ESLint `no-restricted-imports`.

## SRV-5 · Adapters keep the source's facts

**Rule.**
- The source supplies the domain's facts, masking, labels and client-safe refusal wording.
- An adapter's explicit mappings may rename fields, unwrap envelopes, turn Unix milliseconds into instants and format
  minor units for the browser without changing their value or currency. They never infer eligibility, a lifecycle, a
  missing fact or a default.
- The upstream's snake_case stops at the bindings; the project's JSON is camelCase. Opaque dictionary keys and values
  keep their bytes.
- Response checks are tolerant readers: check the fields you use, ignore the rest, never `.strict()`. A required fact
  that's missing, or a state the contract doesn't have, is refused in every environment.
- Generated bindings are never edited by hand.

**Checked by.** review; the generators' `--check`.

## SRV-6 · The person's token, a timeout, no retries

**Rule.**
- Every call upstream carries the acting person's own token (`Authorization: Bearer …`). Only signing in and renewing
  a session go without one. There is no service credential and no actor header: the upstream knows who is acting from
  the token.
- Calls time out after 5 seconds for reads and 15 for writes.
- A write is never retried automatically. One that times out is `OUTCOME_UNKNOWN`
  ([ERR-8](03-errors.md#err-8--no-write-is-retried-automatically)).
- A call carries the request's trace where the service accepts it.

**Checked by.** integration tests, review.

## SRV-7 · Middleware guards every request once

**Rule.**
- The CSRF middleware checks every unsafe request once ([SEC-7](09-security.md#sec-7--one-csrf-check)). No per-form
  tokens.
- The mock namespace guard keeps the mock routes closed outside development and staging
  ([MCK-2](08-mocks.md#mck-2--the-mock-is-barred-everywhere-else)).
- Middleware never reads or changes domain data. A new middleware runs on every request, so it's a platform change and
  the owner's decision.

**Checked by.** review, integration tests.

## SRV-8 · Plugins start the server and observe it

**Rule.**
- A start-up plugin (`server/plugins/00.start.ts`) checks the configuration when the server starts; a setting that
  doesn't hold stops start-up ([LAY-11](01-project-layout.md#lay-11--settings)). It's the one place raw runtime config
  is read; the rest of the server reads the checked, typed configuration.
- An observability plugin sets up logging and request tracing ([ERR-10](03-errors.md#err-10--logging)).
- Nothing else runs on every request.

**Checked by.** review; ESLint refuses `useRuntimeConfig` in `server/` outside the start-up plugin.

## SRV-9 · The server keeps no data

**Applies when** the server forwards to an upstream API.

**Rule.**
- No database, cache service, job queue, worker or scheduler. The upstream holds every record and every action. A
  feature that needs something kept puts it in a requirement of the upstream and in the mock.
- The session is a sealed cookie holding the upstream's tokens, and nothing else is kept between requests
  ([SEC-12](09-security.md#sec-12--the-session-is-the-sources-sealed-in-a-cookie)).
- No server cache of reference data or token results. Only configured clients and request-local memoisation stay in
  memory. Rate limits are at the edge and upstream.

**Why.** A second store of the same records disagrees with the first, and a server with no state scales and rolls back
without migrations.

**Checked by.** `pnpm standards:check` (no database, queue or cache dependency when `upstream` is set), review.

## SRV-10 · Deployment

**Rule.**
- One image per commit, promoted unchanged through every environment; one stateless web role; no migrations where the
  server keeps no data; rolling back means the previous image; traffic only once `/readyz` answers.
- `pnpm build` leaves the mocks out; a staging build includes them and is never promoted to production
  ([MCK-2](08-mocks.md#mck-2--the-mock-is-barred-everywhere-else)).
- `docs/deployment.md` says how each platform does this.

**Checked by.** `pnpm standards:check` (no mock module in a production build's output), review.

## SRV-11 · The server sends no email

**Applies when** the upstream sends the email.

**Rule.**
- The upstream sends every email; its mock keeps what it "sent" for developers and tests.
- The project designs the templates. Each template is generated from the same copy and layout its stories draw, never
  written or edited by hand ([PRT-12](12-parts-and-patterns.md#prt-12--every-surface-the-product-sends-uses-the-system)).

**Checked by.** the templates' generator `--check` in `pnpm lint`.
