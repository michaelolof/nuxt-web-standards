# 03 · Errors and logging

How a failure is made, carried, shown and logged. There is one error type; every other failure is converted into it
once, at a boundary, and none is ever hidden.

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| ERR-1 | There is one error type, `AppError` (`shared/errors.ts`), with one closed list of codes. | typecheck, review |
| ERR-2 | Errors are made only through the factories (`errors.notFound(…)`, …). `new Error`, h3's `createError` and throwing strings are banned outside `shared/errors.ts`. | ESLint `no-restricted-syntax` |
| ERR-3 | One shape on the wire: `{ error: { code, message, requestId, retryable, fieldErrors?, details?, reason? } }`, with `details` typed per code. | the envelope's zod schema, typecheck |
| ERR-4 | Catch only at a boundary (a route, an adapter, the browser client) and convert there. Never swallow a failure. | `standards/layers-swallowed`, review |
| ERR-5 | A refusal from the source of truth is kept as it was sent: its safe message, its stable reason, the field it names and its confirmation challenge. | integration tests, review |
| ERR-6 | In the browser every failure is one `AppError`: a read's failure is its view's to draw, an ended session returns to sign-in, and a refused dialog stays open saying why. | review, end-to-end journeys |
| ERR-7 | Messages are interface copy: short, plain and safe to show, with the next step when one is known. The request id is always shown. | review |
| ERR-8 | A write that may have gone through is `OUTCOME_UNKNOWN`, and no write is ever retried automatically. | integration tests, review |
| ERR-9 | A 404 never breaks the app: it affects only the part that read it. | review, end-to-end journeys |
| ERR-10 | The server logs through one logger, never `console.log`: structured, redacted, and every unexpected failure once, with its stack. | `no-console`, review |

---

## ERR-1 · One error type

**Rule.** Every failure the app handles is an `AppError` with one of these codes, and no others:

| Code | Status | When |
| --- | --- | --- |
| `INVALID_REQUEST` | 400 | Input failed its schema |
| `SESSION_EXPIRED` | 401 | Not signed in, or the session ended |
| `FORBIDDEN` | 403 | The person lacks the permission, or a rule refuses them |
| `NOT_FOUND` | 404 | It doesn't exist, or the person can't see it |
| `CONFLICT` | 409 | The current state doesn't allow it |
| `CONFIRMATION_REQUIRED` | 428 | The person must confirm who they are first |
| `RATE_LIMITED` | 429 | Too many attempts |
| `SERVICE_UNAVAILABLE` | 503 | A dependency is down, or what's asked isn't delivered yet |
| `OUTCOME_UNKNOWN` | 504 | A change was sent but its result couldn't be confirmed |
| `INTERNAL_ERROR` | 500 | Anything unexpected |

Adding a code means adding its `details` shape and its documentation, and is the owner's decision.

**Why.** One type with a closed list means every screen, test and log reads failures the same way, and the compiler
finds every place a new code must be handled.

**Checked by.** typecheck (`ErrorCode` is a closed union), review.

## ERR-2 · Made only through the factories

**Rule.** `throw errors.forbidden(…)`, `errors.notFound("Order")`, `errors.conflict(message, { reason })`,
`errors.unavailable(…)`, `errors.outcomeUnknown(…)`. Never `new Error`, `new TypeError`, h3's `createError` or a thrown
string outside `shared/errors.ts`. Tests may build plain errors to stand in for what a library throws.

**Checked by.** ESLint `no-restricted-syntax` ("Throw AppError through its factories (errors.*).").

## ERR-3 · One shape on the wire

**Rule.**

```json
{
    "error": {
        "code": "CONFLICT",
        "message": "This request has already been decided.",
        "requestId": "4bf92f3577b34da6a3ce929d0e0e4736",
        "retryable": false,
        "details": { "reason": "already_decided" }
    }
}
```

- `fieldErrors` only with `INVALID_REQUEST`; `details` typed per code; `reason` is the source's stable refusal code,
  kept when it sends one.
- Internal fields (the cause, an upstream's status, an upstream's request id) stay on the error for logging and are
  never sent.

**Checked by.** the envelope's zod schema in `shared/errors.ts`, typecheck.

## ERR-4 · Catch only at a boundary, and never swallow

**Rule.**
- Catch only where a failure crosses a boundary: a route, an adapter, the browser client. Convert it there, once, with
  `toAppError` (`shared/errors.ts`) or the adapter's own conversion.
- Never swallow a failure: no empty `catch`, and no `.catch` that turns a failure into an empty answer
  (`.catch(() => [])`). A failure reaches the screen.
- A `catch` that handles a failure says what it does with it in code (`refusal.value = toAppError(failure).message`),
  never by silence.

**Why.** A swallowed failure shows the person an empty list that looks like a fact. They act on it.

**Checked by.** `standards/layers-swallowed` (`.standards/lint/eslint.mjs`), `no-empty`, review.

## ERR-5 · A refusal is kept as it was sent

**Applies when** another system (an upstream, an identity provider) decides what's allowed.

**Rule.**
- The source of truth supplies the domain's facts and its client-safe refusal wording. The app keeps its message, its
  stable `reason`, the field it names, and for a confirmation its method, challenge and expiry.
- The source's `401` ends the session (`SESSION_EXPIRED`); `403` and `428` don't (`FORBIDDEN`,
  `CONFIRMATION_REQUIRED`).
- A malformed or internal upstream payload never becomes interface copy: it's `INTERNAL_ERROR`, logged.
- Before removing refusal wording from an adapter, search the tests too for the exact reason string and message: a test
  may pin it even when nothing in `app/` reads it.

**Why.** The app decides nothing it doesn't own ([SRV-1](06-server.md#srv-1--the-server-holds-no-business-rules)): the
reason a change was refused is the source's to give, and rewording it loses what the source meant.

**Checked by.** integration tests, review.

## ERR-6 · Failures in the browser

**Rule.**
- The client (`app/api/client.ts`) turns every failure into one `AppError`. No response at all (offline) is
  `SERVICE_UNAVAILABLE`, retryable.
- A read's failure is its view's to draw: a list's Try again, a record's failure state. It never stops the frame or
  another part of the page (ERR-9).
- A session that ended goes back to sign-in from the client alone.
- A dialog whose write was refused stays open with what was entered, and a banner says why and offers Try again. A
  field the refusal names (`INVALID_REQUEST`) isn't a banner: the dialog shows its own message on that field
  ([CMP-14](04-layers.md#cmp-14--a-dialog-checks-only-that-what-it-asks-for-is-there)).
- `isAppError(error, "FORBIDDEN")` narrows to one code where a screen handles it specially.

**Checked by.** review, end-to-end journeys.

## ERR-7 · Messages are interface copy

**Rule.** A message is short, plain and safe to show: never internal details, a stack trace, another service's raw
message, or the name of an internal system ([DSN-12](14-design.md#dsn-12--interface-copy-speaks-in-the-systems-voice)). The request id is always
shown, so support can trace it. When a next step is known, the message says it, never "Something went wrong".

**Checked by.** review.

## ERR-8 · No write is retried automatically

**Rule.**
- A write that timed out, or got a `5xx` or no answer, may have gone through: it's `OUTCOME_UNKNOWN`, never "try
  again".
- No write is retried automatically, by the server or the browser. The work reconciles by reading again before
  anything is decided.
- A read's temporary failure (`429`, `5xx`, network) is `SERVICE_UNAVAILABLE` and retryable.

**Why.** A retried payment is a second payment. Only a read of the current state can say whether the first one landed.

**Checked by.** integration tests of the server's calls, review.

## ERR-9 · A 404 never breaks the app

**Rule.**
- A 404, whether the route or the record is missing, affects only the part that read it: a list draws empty, a record
  page says the record isn't there, and the frame, the navigation and the page's other parts carry on.
- Nothing every page waits for (the signed-in person, the frame) depends on a route that may not exist yet. The one
  read allowed to stop every page is the one that says who is signed in: without it no page can open.

**Why.** One missing route on a shared read takes down every page of an environment, though only one part needed it.

**Checked by.** review, end-to-end journeys.

## ERR-10 · Logging

**Rule.**
- The server logs through one logger (`server/utils/logger.ts`, on `pino`): `logger`, `logSecurityEvent`,
  `logUnexpectedError`. Never `console.log`.
- Levels: `error` when something broke and someone may need to act; `warn` for a refusal or an uncertain upstream
  failure; `info` for rare, meaningful events (start-up); `debug` in development only.
- Every line carries the request id, the trace id, the route and the acting person's id.
- Never log an email, a name, personal data (national ids, phone and account numbers), card data, codes, tokens,
  cookies, session ids or secrets. The logger redacts known fields; don't rely on it alone.
- Every unexpected failure (`500` and above) is logged with its stack, once, at its root.

**Checked by.** ESLint `no-console` (`warn` and `error` allowed for scripts), review.
