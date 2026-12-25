# 16 · Testing

What the app tests, where each kind of test lives, and how results are reported. Tests cover the app's own
responsibilities: what the browser shows and does, the server's forwarding and sessions, the contracts and the
tooling. The upstream owns its rules, and the mock isn't the product.

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| TST-1 | Test the app's own responsibilities: the browser's behaviour, the server's mapping and validation, routing, cookies and sessions, the contracts and the tooling. The upstream's rules are the upstream's. | review |
| TST-2 | Every new test earns its place: it names the failure it catches, asserts what a person or caller sees, and isn't repeated at another layer. | review |
| TST-3 | Each suite owns one boundary and has its command: unit, integration, end to end, the lint rules' own tests. | `vitest.config.ts`, `playwright.config.ts` |
| TST-4 | Don't test the mock: no test whose subject is a mock, and no new cases in any that exist. | review |
| TST-5 | The upstream's data in a test is the mock's, read live, never a fixture of the test's own; time comes from a clock; a failure comes from stubbing the adapter, never from teaching the mock to fail. | review |
| TST-6 | A test whose responsibility is retired is deleted in the same change; an assertion is never weakened to keep a count. | review |
| TST-7 | A flaky test is fixed or removed within a day: never retried into a pass, slept around, or given a longer timeout to hide it. | review |
| TST-8 | A report names which suites ran, their counts and results, and what didn't run. | review |
| TST-9 | A unit test sits beside its code as `<file>.test.ts`; integration in `tests/integration/`, journeys in `tests/e2e/`; every check has a case it reports and one it doesn't. | `vitest.config.ts`, `pnpm standards:check` |
| TST-10 | One end-to-end journey per flow proves its pages are wired, run against a staging build on a port of its own, signing in as a person does. | `pnpm test:e2e`, CI |
| TST-11 | No coverage or count targets and no markup snapshots; screenshots are compared in one place, the visual gate on the built Storybook, never in a behaviour suite. | review, `pnpm test:visual` |

---

## TST-1 · Test the app's own responsibilities

**Rule.** Cover the browser's behaviour, the server's forwarding, mapping and validation, routing, cookies and
sessions, the contracts and the tooling. Where an upstream owns the domain (its rules, permissions, approvals, state),
exercise the outcomes a journey consumes, and never keep a parallel suite of its rules inside the mock.

**Checked by.** review.

## TST-2 · Every new test earns its place

**Rule.**
- A new test names the concrete failure it catches, the outcome it asserts, and why existing coverage would miss it.
- Extend an existing case or file when it covers the same responsibility. Choose the smallest useful layer. Another
  layer's test must catch a different, integration failure: never the same assertion in unit, integration and browser
  suites.
- Test behaviour and boundaries, not private steps, fixture builders or mock machinery. Don't mirror the implementation
  in the expected value, or re-test a framework or library.
- No test for a reversible, low-impact edit unless it addresses a meaningful failure.

**Checked by.** review.

## TST-3 · Each suite owns one boundary

**Rule.**

| Command | Owns | Run when |
| --- | --- | --- |
| `pnpm test` | Unit tests beside `app/`, `server/`, `shared/`, and the project's tooling and lint rules | Application logic or tooling changes |
| `pnpm test:integration` | The server's forwarding and its explicit HTTP and session protocols, in `tests/integration/` | Server boundaries change |
| `pnpm test:e2e` | Browser journeys against a staging build, in `tests/e2e/` | A change affects a journey |

- Integration tests run the app's server against a fresh mock, which answers the upstream's data; only a failure the
  test is about is a controlled upstream answer. They never call a mock's private functions.
- Shared code gets shared coverage: the forwarder is tested with representative transport, input and failure classes,
  and the generators check every binding. No HTTP test per forwarded route, resource, permission or role.

**Checked by.** `vitest.config.ts`, `playwright.config.ts`.

## TST-4 · Don't test the mock

**Rule.** The mock stands in for other services so the app's own code can be built and run. Write no test whose subject
is a mock (a `mocks/**/*.test.ts`, or an integration test that only checks a stand-in), and add no cases to any that
exist. Test the app's own code and let the mock play the services in those tests. A mock that changes is checked by the
app's tests that use it, by lint and by typecheck. A mock's test count is never evidence.

**Why.** A test of a mock proves the stand-in works, never the product. It costs upkeep at every change, and its count
reads as coverage the app doesn't have.

**Checked by.** review.

## TST-5 · The upstream's data is the mock's

**Rule.**
- The upstream's data in a test comes from the mock ([MCK-11](08-mocks.md#mck-11--stories-and-local-tests-use-the-mocks-data)):
  its seed and builders, never a fixture, recorded answer or inline record of the test's own.
- An answer a unit test maps is the mock's, read live through the app's own edge, in process, as the stories read it
  ([DPR-6](15-design-process.md#dpr-6--a-story-reads-the-mock-live)): never a copy kept beside the test.
- A transport failure, or a refusal whose mapping the test is about, is given by stubbing the adapter or a controlled
  upstream answer in the test, never by teaching the mock to fail.
- Time comes through a clock (a parameter, or the app's clock), never the wall clock.
- Tests use the committed `.env.test`, never a developer's `.env`, running services or the real upstream. A harness owns
  and cleans up its processes, listeners and state.

**Checked by.** review.

## TST-6 · Delete tests with their responsibility

**Rule.** When a responsibility moves or goes, its tests are reviewed with it: stale cases and unused helpers are
removed in the same change as their last user. Moving logic into the mock never moves its old tests there. Review
assertions against the current contract; never weaken one to keep a passing count.

**Checked by.** review.

## TST-7 · A flaky test is fixed or removed within a day

**Rule.** Never retry a test into a passing claim, add sleeps, weaken assertions or lengthen timeouts to hide an
unexplained failure. A flake goes on the defects list with its runs as evidence
([IMP-12](17-implementation-and-audits.md#imp-12--open-defects-live-in-one-list)) until it's fixed.

**Checked by.** review.

## TST-8 · Report what ran

**Rule.** A report says which suites ran, their case counts and results, and the checks that didn't run. Parameterised
cases are kept apart from scenarios written one by one. Earlier results keep their date and are never presented as
checking a changed version. A failure that isn't yours is proven so: the same specs on a copy without your change.

**Checked by.** review.

## TST-9 · Where tests live

**Rule.**
- A unit test sits beside its code: `invoice-shown.ts` and `invoice-shown.test.ts`. A script's test sits beside the
  script.
- Integration tests in `tests/integration/`, end-to-end journeys in `tests/e2e/`, the project's own checks' tests in
  `tests/lint/`, shared test glue in `tests/support/`.
- A check proves it reads code: each lint rule or repository check has a case it reports and one it doesn't. The
  standard's own rules carry theirs (`.standards/lint/rules.test.mjs`, run by `node --test`).

**Checked by.** the test projects in `vitest.config.ts`, `pnpm standards:check` (layout).

## TST-10 · End-to-end journeys

**Rule.**
- One end-to-end journey per flow proves its pages are wired: the person signs in, acts, and sees the source's answer.
- Journeys run against a staging build, which includes the mock on the same listener (`pnpm build:staging`, then
  `E2E_PORT=<a free port> pnpm test:e2e`). A production build has no mock. The global setup starts the built app and
  refuses a port something already answers on. Rebuild after every app change.
- The global setup starts it with `MOCK_DATASET=per-sign-in-journeys`: each sign-in its own copy of the seed and the
  journeys' records, never the walkthrough's ([MCK-10](08-mocks.md#mck-10--the-mocks-state)).
- When a developer's dev server runs from the same folder, build and run in a scratch copy: a build rewrites the
  `.nuxt` the dev server uses.
- "Sign in as" is signing in as a person does: their email, password and second step from the seed.
- A journey reaches its state by acting from the seed
  ([DPR-7](15-design-process.md#dpr-7--a-screens-state-is-reached-as-a-person-reaches-it)).

**Checked by.** `pnpm test:e2e`, CI (`pnpm gate`).

## TST-11 · No targets or markup snapshots; screenshots only in the visual gate

**Rule.**
- No coverage-percentage or test-count targets, and no snapshot tests of markup or data. A lower count reached by
  hiding the same work inside a loop is not simplification.
- Screenshots are compared in one place: the visual gate, on the built Storybook's Foundations, UI, Patterns and Shell
  stories, in the pinned image ([VIS-5](13-visual-verification.md#vis-5--every-part-pattern-and-shell-story-has-its-baselines)).
  Never in a unit, integration or end-to-end suite, whose subject is behaviour.
- The look of a screen is also checked by looking and the visible audit
  ([IMP-10](17-implementation-and-audits.md#imp-10--the-visible-audit)).

**Why.** A markup snapshot fails on every harmless change and is updated without being read; a screenshot inside a
journey fails on data and timing. Screenshots of deterministic stories, in one pinned image, are where a pixel that
moved means a design changed.

**Checked by.** review, `pnpm test:visual`.
