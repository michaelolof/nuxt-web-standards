# 08 · Mocks

**Applies when** the app's server forwards to an upstream that isn't delivered, reachable or safe to call from a
developer's machine.

The mock plays the upstream, so the app can be built, run, designed and tested before the upstream delivers. It isn't
the product. It implements exactly the app's contracts, checks every call against them, and the app never knows it's
there.

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| MCK-1 | The mock shares the app's Nuxt listener at `/__mocks/**`, only in development and staging; `pnpm dev:mocks` supplies every setting a machine needs, and `pnpm dev` falls back to it; Storybook runs it in-process. No second server, port or process. | `nuxt.config.ts`, the mock namespace guard, `pnpm standards:check` |
| MCK-2 | The mock is barred everywhere else: production builds leave it out, and every other environment refuses a mock URL, even to another host. | `pnpm standards:check` (production boundary), start-up check |
| MCK-3 | The mock knows nothing of the app: it imports nothing from `app/`, `server/` or `design/`, and the app imports nothing of it. They share only `#shared` and `#contracts`. | ESLint `no-restricted-imports` |
| MCK-4 | The mock implements exactly the contracts: one route per contract, typed against the requirements document, and no other public route. | typecheck, route discovery |
| MCK-5 | Every call to the mock is checked against the upstream's spec both ways, and the check is never switched off or weakened. | the mock's route helper, review |
| MCK-6 | A mock route lands in the same change as the first feature that calls it; an operation not implemented answers `501`. | review |
| MCK-7 | Mock data is invented and comes from seeded builders, shaped exactly like the upstream's answers: never real people, never the upstream's documentation examples. | review |
| MCK-8 | The mock plays the upstream's decisions, as its contract states them, and keeps only the consistency a flow needs. | review |
| MCK-9 | No mock leaks into the app: no mock-only account, role, cookie, header, setting or scenario that app code must recognise. | review |
| MCK-10 | A running app shares one copy: the seed, then the walkthrough's records; stories and tests each read the seed alone, a copy per sign-in, journeys with their own records; resetting someone's running mock needs their go-ahead. | `pnpm standards:check`, review |
| MCK-11 | Stories and local tests use the mock's data: every design story and every test takes the upstream's data from the mock's seed through the app's own edge, never data of its own. | `pnpm standards:check`, review |
| MCK-12 | A record that names a customer names one of the seed's customers; the mock adds none, and makes up no business, for a list's size or a story's state. | review |
| MCK-13 | Every record the mock serves is one the upstream's own rules could reach, and a customer's records are read from one place, so every screen tells the same story. | review, a probe against the upstream's rules |

---

## MCK-1 · The mock shares the Nuxt listener

**Rule.**
- `nuxt.config.ts` mounts the isolated mock service (`mocks/nuxt.ts`) at `/__mocks/**` only for development and
  staging, on the app's own listener.
- No second server, port, listener or `pnpm mocks` process. `pnpm dev:mocks` starts one Nuxt process on the folder's
  port ([LAY-16](01-project-layout.md#lay-16--a-folders-own-ports)), with every setting the app needs to run on a
  developer's machine supplied:
  - the upstream's base URL pointed at its mock, `<the app's origin>/__mocks/<upstream>`;
  - each identity provider's settings (issuer, client, secret) pointed at its stand-in, `/__mocks/<provider>`, so
    signing in works with no account anywhere;
  - a session secret made for the run, where the folder's `.env` sets none.
- `pnpm dev` with no upstream URL set (in the shell or the folder's `.env`) hands over to `pnpm dev:mocks`, so a fresh
  clone opens a working app, never a configuration error on every page. With one set, it runs against that upstream.
- Storybook's dev server also runs the mock in-process, for its stories only, with no port or process of its own
  ([DPR-6](11-design-process.md#dpr-6--a-story-reads-the-mock-live)).
- Switching between the mock and the real upstream is configuration (the upstream's URL), never code.

**Why.** A separate mock server is one more process to start, one more port to find, and one more thing that's down
when someone opens the app. A fresh clone that needs settings found by hand before it draws a page isn't one anyone can
run.

**Checked by.** `nuxt.config.ts`'s registration, the mock namespace guard, `pnpm standards:check` (a mocked project
has `pnpm dev:mocks`).

## MCK-2 · The mock is barred everywhere else

**Rule.**
- Build-time registration, the runtime namespace guard and start-up URL validation enforce the same development and
  staging allowlist. Production, review and test environments refuse a mock namespace URL, even to a remote host. A
  URL change never activates an excluded handler.
- `pnpm build` leaves the mock out; a staging build includes it and is never promoted to production.
- The mock holds only invented data and, wherever it runs, sits behind the company's access proxy.

**Checked by.** `pnpm standards:check` (no mock module in a production build's output), the start-up check.

## MCK-3 · The mock knows nothing of the app

**Rule.**
- The mock imports nothing from `server/`, `app/` or `design/`. App code never imports mock code.
- What they share is `#shared` (the permission ids, formats and error words both sides use) and the contracts
  (`#contracts`), which are the whole agreement between them. The mock's types and mappings are its own.
- Where the two meet is the tests: `tests/support/` holds the glue (the app's client over the mock's fetch).

**Checked by.** ESLint `no-restricted-imports`.

## MCK-4 · The mock implements exactly the contracts

**Rule.**
- One mock route per contract, and no other public route ([CON-3](07-contracts.md#con-3--only-what-the-code-calls)).
- Each handler is typed against the requirements document, never written freehand: a handler can't serve a path or
  field the requirements don't define. What the mock keeps of its own (its seed, who can sign in) is typed by its own
  model.
- A route lives in `mocks/<upstream>/routes/<area>.ts`, each route exported; being in the folder is how it's found, and
  two files serving one method and path are refused.
- A gap added to the contracts is implemented in the mock in the same change
  ([CON-8](07-contracts.md#con-8--the-way-to-work-in-order)).

**Checked by.** typecheck of `mocks/`, the route discovery.

## MCK-5 · Every call is checked against the spec, both ways

**Rule.**
- The mock's route helper (`defineMockRoute`) checks every request against the operation's spec: a request the upstream
  would refuse gets `400` in the upstream's error shape, with the exact reason.
- It checks every response against the spec for that operation and status: a response that breaks the spec becomes a
  `500` naming the field and rule.
- This validation is never switched off, skipped or weakened. When it fails, trace the requirement, the browser's
  contract, the binding, the upstream's document, the mock and the adapter to find the disagreement. The app's intended
  API decides the correction; neither the mock nor an adapter workaround defines a separate contract.

**Why.** A mock that answers anything trains the app on answers the upstream will never give.

**Checked by.** the mock's route helper, review.

## MCK-6 · A mock route lands with its first caller

**Rule.** A mock handler is added in the same change as the first feature that calls that operation. An operation that
isn't implemented answers `501`, naming it.

**Checked by.** review.

## MCK-7 · Invented data, from seeded builders

**Rule.**
- Mock data comes from seeded builders in `mocks/data/` (`@faker-js/faker` with a fixed seed), shaped exactly like the
  upstream's answers.
- Never real people's data, and never the upstream's documentation examples (they often disagree with its own schemas).
- People, emails and devices are invented.

**Checked by.** review.

## MCK-8 · The mock plays the upstream's decisions, and no more

**Rule.**
- The mock is the upstream's API as the app needs it: each screen's call gets the upstream's answer, worded, joined
  and decided as its contract states. Every decision, refusal, join and label the app's server mustn't make lives here
  ([SRV-1](06-server.md#srv-1--the-server-holds-no-business-rules)).
- It has no business rules beyond what the upstream's contract states. It authenticates every call by the person's
  token and refuses as the upstream would.
- It keeps the consistency the upstream keeps: a customer's records agree on every screen (MCK-13). Its assumptions
  about the upstream are listed in `mocks/README.md`.
- Mock figures and mock behaviour are never a concern for the owner
  ([CO-23](14-collaboration.md#co-23--concerns-are-about-product-and-the-experience)).

**Checked by.** review.

## MCK-9 · No mock leaks into the app

**Rule.**
- A mock-only convenience is fine only if it lives entirely in the mock. If the app would need code or settings that
  recognise it (a mock-only administrator, a dev-only role, a cookie or header that sets a state, a frame scenario),
  it's out.
- A screen's state is reached as a person reaches it, or drawn by its story
  ([DPR-7](11-design-process.md#dpr-7--a-screens-state-is-reached-as-a-person-reaches-it)).

**Why.** Code that recognises the mock is an abstraction leak: it ships, and it behaves differently against the real
upstream.

**Checked by.** review.

## MCK-10 · The mock's state

**Rule.**
- The mock holds one dataset, seeded from `mocks/<upstream>/seed/`. Its routes read it and their actions change it, so
  what one route does shows in every other. As the upstream's records replace an area's part of the seed, that part
  goes.
- `MOCK_DATASET` says which copy each place reads, and what it holds:

  | Where | Copy | It holds |
  | --- | --- | --- |
  | The app on a developer's machine, and staging (`pnpm dev`, `pnpm dev:mocks`) | one copy for everyone signed in (`shared`, the default) | the seed, then the walkthrough's records |
  | A design story | its own copy, per sign-in (`per-sign-in`, set by Storybook's server) | the seed alone |
  | A unit or integration test | its own copy, per sign-in (`per-sign-in`, in `.env.test`) | the seed alone |
  | An end-to-end journey | its own copy, per sign-in (`per-sign-in-journeys`, set by the journeys' setup) | the seed, then the journeys' records |
  | A walk that changes shared data: an audit, a walkthrough rehearsed | your own staging build's one copy, on a port of your own ([IMP-11](13-implementation-and-audits.md#imp-11--behaviour-audits-on-a-running-app)) | the seed, then the walkthrough's records |

- Everyone signed in to one running mock works on one copy, so what one person asks, another can approve. The first
  call after a start or a reset builds it.
- **The walkthrough's records** (`mocks/<upstream>/walkthrough/`) are what showing every flow on the running mock needs
  beyond the seed. Each is added, never an edit of a seeded record unless its file says which and why; each is in the
  upstream's form and checked against its contract like any other answer. None enters a story's or a test's copy.
- **The journeys' records** (`mocks/<upstream>/journeys.*`) are what a journey starts from that the seed doesn't hold
  (a form half filled in, say), kept out of the seed because the stories would show them.
- The shared copy alone may hold one person with every permission the upstream's roles give, so one sign-in opens every
  page. Stories and tests never sign in as them: each signs in as the person it's about. The app never knows they exist
  (MCK-9).
- What happens outside the app (a carrier delivers, a customer replies, a scheduled check runs) is played from a demo
  desk in the mock (`/__mocks/demo`). The desk also shows the messages people were sent, makes one person's next call
  fail, and starts again. The app never learns the desk exists (MCK-9).
- A reset (`POST /__mocks/<upstream>/reset`, or the desk's Start again) puts every record back and signs everyone out.
  It doesn't reload changed modules: those need the dev server restarted. Resetting wipes what someone did in their
  running mock: ask them first ([CO-20](14-collaboration.md#co-20--hands-off-what-you-didnt-start)).
- Records are dated by the mock's own clock; sign-in, tokens and links by the real one.

**Why.** A flow that needs two people can be shown only when they share the data. Stories and tests that share it see
each other's changes and stop being repeatable. Records added to show a flow change no story; one added to the seed
changes every story that lists it.

**Checked by.** `pnpm standards:check` (a mocked project's `.env.test` reads `MOCK_DATASET=per-sign-in`); review;
ESLint bars `Date.now()` in the mock's routes and dataset.

## MCK-11 · Stories and local tests use the mock's data

**Rule.**
- Every design story, and every test that runs on a developer's machine or in CI, takes the upstream's data from the
  mock: its seed and its builders, answered through the app's own edge as the person looking, on a copy of the seed.

  | Where | How it reads the mock |
  | --- | --- |
  | A design story | Storybook's in-process mock, through the app's own queries ([DPR-6](11-design-process.md#dpr-6--a-story-reads-the-mock-live)) |
  | A unit test that maps the upstream's answers | the mock's answers through a test helper ([TST-5](12-testing.md#tst-5--the-upstreams-data-is-the-mocks)) |
  | An integration test | the app's server against a fresh mock |
  | An end-to-end journey | a staging build, whose mock shares its listener ([TST-10](12-testing.md#tst-10--end-to-end-journeys)) |

- A story or test holds none of the upstream's data itself: no hand-written or recorded answer, fixture file, copied
  payload or inline record shaped like the upstream's.
- A state the seed doesn't hold is reached by acting from the seed, or added to the seed as the upstream would hold it,
  so the app, the stories and the tests all see it. Never a switch in the mock (MCK-9).
- A route the mock doesn't answer yet lands in the mock (MCK-6), never in the story or test that needs it.
- What isn't the upstream's data stays the story's or test's own: the props of a UI or pattern component; a read held
  loading, failing once or absent; a refusal or transport failure the test is about; and the clock.
- A local test never calls a real upstream (staging's included), nor anyone's running app or mock.

**Why.** Fixtures written for one story drift from the upstream and from each other. One seed means every story and
test shows data the app will really get.

**Checked by.** `pnpm standards:check` (no fixture or recorded-answer file in `app/`, `design/`, `tests/` or
`.storybook/`); review.

## MCK-12 · Records name the seed's customers

**Rule.**
- A record in the mock that names a business or a person names one of the seed's customers. Whoever reads its name or
  id somewhere else finds that customer.
- The mock adds no customer, and names no business it doesn't hold, to give a list its size or a story its state. A
  list is as long as the seed's customers make it; what a flow needs is given to the customers already there.

**Why.** Hundreds of made-up records for one list hide that nothing else in the app knows them. A small, consistent
cast is enough for anything a design needs.

**Checked by.** review.

## MCK-13 · The mock's records are ones the upstream could hold

**Rule.**
- Every record the mock serves is one the upstream's own rules could reach. Each state, reason, code, id and decision
  is produced as the upstream's code at the pinned revision produces it, never made from the words of a design's
  sample.
- A customer's records are held in one place, as the upstream holds them, and every read derives from that, so their
  every tab tells the same story.
- What the upstream refuses, the mock refuses, with the upstream's code. What the upstream would never open, keep or
  record, the mock never serves.
- A record added or changed is measured against the upstream's rules before it lands: a probe reads what the mock
  serves and checks it against them.

**Why.** Building screens on data the upstream could never hold designs for states that won't exist and misses the ones
that will.

**Checked by.** review, a probe against the upstream's rules.
