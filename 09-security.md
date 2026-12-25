# 09 · Access and security

Who may do what, and how the app stays safe. Permissions are the unit of access; the source of truth authorises every
call; the app keeps no credentials and trusts nothing the browser says.

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| SEC-1 | Permissions are the unit: the app asks only `can(permission)`. A role is compared only where it is the subject, through one map of roles and their labels. | `standards/no-role-compare` |
| SEC-2 | The permission catalogue is in code (`shared/access/permissions.ts`), as `feature.key` with a kind, and each permission names the operations it needs. | access coverage test |
| SEC-3 | A person holds each permission whose underlying operations the source of truth says they may call; the source is the authority on what a role can do, not the design. | grants unit tests |
| SEC-4 | The source of truth authorises every call. The interface offers only what a person's permissions allow, hidden rather than greyed. | review |
| SEC-5 | Approvals belong to the source of truth: a governed change is asked of it, and it works out who approves and carries the change out. The app has no approval engine. | review |
| SEC-6 | Audit events belong to the source of truth. The app records none of its own; names are `area.subject.outcome`. | `pnpm standards:check` (audit events) |
| SEC-7 | One CSRF check: a SameSite=Lax session cookie, Origin and Fetch-Metadata, and one static custom header, in one middleware. No per-form tokens. | integration tests |
| SEC-8 | Security headers come from `nuxt-security`: nonce CSP, HSTS, `frame-ancestors 'none'`, `nosniff`, COOP; signed-in pages are `private, no-store` and never indexed. | `nuxt.config.ts`, review |
| SEC-9 | Secrets live only in runtime config: never in code, a client bundle, a store, browser storage or a log. Every key is derived from one secret, one per purpose. | review |
| SEC-10 | Never trust the browser's word on a permission, an amount or an outcome: the source checks it again. Every input is validated by its schema before use. | review |
| SEC-11 | No `v-html` with data; `window.open` always sets `noopener`; redirect targets pass an allow-list. | ESLint, review |
| SEC-12 | The session belongs to the source of truth: only its token, sealed in an `HttpOnly`, `__Host-` cookie, and nothing about it kept on the server. | integration tests |
| SEC-13 | Signing in and confirming who you are belong to the identity provider: the app passes credentials on and never stores, logs or compares one. | review |

---

## SEC-1 · Permissions are the unit

**Rule.**
- The app's own fine-grained permissions are its unit of access, and one layer (`shared/access/`) maps whatever the
  source sends onto them: roles today, the source's own permissions if it adopts them.
- The app asks only `useSession().can(permission)`. A component below the features takes the answer as a prop
  ([CMP-2](04-layers.md#cmp-2--below-the-features-props-in-and-events-out)).
- A role is compared only where it is the subject (team and access pages, an approval's wording), through one map of
  roles and their labels (`shared/access/roles.ts`). Never a role compared with a string.

**Why.** Permission is the right unit, not roles, as long as the source's roles or permissions can always be mapped onto
it. A role compared in a screen breaks the day a custom role exists.

**Checked by.** `standards/no-role-compare` (a role compared with a string, in code and templates).

## SEC-2 · The catalogue is in code

**Rule.**
- Each permission is `feature.key` with a kind: `view`, `do` or `approve`, in `shared/access/permissions.ts`.
- Each action and its reverse (lock and unlock, pause and resume) is a separate permission.
- Each permission names the operations it needs (`shared/access/needs.ts`). A new write that a permission's feature
  calls is added to that permission's needs in the same change.
- Every page declares its permission ([CMP-6](04-layers.md#cmp-6--a-page-reads-the-address-declares-its-permission-and-draws-its-feature)),
  and the navigation shows exactly what opens.

**Checked by.** an access coverage test (every operation the code calls is needed by a permission).

## SEC-3 · Grants: what the source says the person holds

**Rule.**
- The source answers what each person may do (their permissions, or their role's), and names what each of its
  operations needs. A person holds each of the app's permissions whose underlying needs they meet, all of them
  (`grantsOf`, `shared/access/grants.ts`). A custom role works as a built-in one does; no code knows a role's name.
- The source is the authority on what each role can do, not the design. Where it gives a role more or less than the
  design drew (a page, a tab, an action), its answer wins: one source for access, nothing hand-kept.
- A page shows only the parts whose reads the person may make: a tab the source would refuse isn't drawn, and the page
  opens on the first part they can read.
- A permission listed as an item (a role's access, a member's access) is the source's own name and description, word
  for word ([DSN-12](14-design.md#dsn-12--interface-copy-speaks-in-the-systems-voice)).

**Why.** A design's role table and the source's answer disagree the moment either changes. One source for access means
the screen never offers what the call will refuse.

**Checked by.** the grants unit tests.

## SEC-4 · The source authorises; the interface offers only what's held

**Rule.**
- The source authorises every call. The interface only offers what a person's permissions allow.
- What a person can't do is hidden, never greyed or locked. A page they can't open draws "no access" in the shell.
- When showing a person's own permissions, list only what they hold: each feature with its permissions under it. Never
  the rest of the catalogue, areas or roles.
- Nobody approves their own request or changes their own access.

**Checked by.** review.

## SEC-5 · Approvals belong to the source of truth

**Applies when** changes need a second person's approval.

**Rule.**
- A change governed by an approval rule is asked of the source: through the write's own route, which answers `202`
  with the source's approval request, or through its approval requests.
- The source holds the action types and their rules, works out who is asked, sees that nobody approves their own, asks
  for confirmation, and carries the change out itself on the last approval.
- The app never carries an approved change out, and has no approval engine, rules or jobs. No side doors.
- Giving access waits for approval; taking it away happens at once, after confirmation.
- A request stays Processing until its outcome is known. Failed always means nothing changed.

**Checked by.** review.

## SEC-6 · Audit events belong to the source of truth

**Rule.**
- The source records what people do, with the change itself. The app records nothing of its own.
- An audit record holds ids and codes, never a name, an email or a reason's words. A page shows names only where the
  source gives them.
- Event names are `area.subject.outcome` (`access.role.changed`).

**Checked by.** `pnpm standards:check` (no audit writer in the app when `upstream` is set).

## SEC-7 · One CSRF check

**Rule.** The session cookie is SameSite=Lax; one middleware (`server/middleware/csrf.ts`) checks Origin and
Fetch-Metadata and one static custom header (named in the project's rules, for example `x-app-request: 1`) on every
unsafe request, once. The client sends the header ([DAT-1](05-data.md#dat-1--one-client-one-call-per-service)). No
per-form tokens.

**Why.** A browser won't send a custom header cross-site without a preflight the server refuses, so one header and the
fetch metadata cover every form without tokens to thread through each.

**Checked by.** integration tests.

## SEC-8 · Security headers

**Rule.** Headers come from `nuxt-security`: a nonce-based CSP, HSTS, `frame-ancestors 'none'`, `nosniff`, COOP.
Signed-in pages are `private, no-store` and never indexed.

**Checked by.** `nuxt.config.ts`, review.

## SEC-9 · Secrets live only in runtime config

**Rule.**
- Secrets live only in runtime config: never in code, a client bundle, a log line or a test fixture.
- Every key the app uses is derived from one secret (`NUXT_SECRET_KEY`), one per purpose.
- Nothing secret goes in a store, the query cache or browser storage
  ([DAT-9](05-data.md#dat-9--a-few-stores-for-the-apps-own-state)).

**Checked by.** review.

## SEC-10 · Never trust the browser's word

**Rule.** The browser's word on a permission, an amount or an outcome is never trusted: the source checks every call on
its own. Every input is validated by its schema before use. Files are checked for type and size in the browser to help
the person, and checked again by the service that keeps them.

**Checked by.** review.

## SEC-11 · No HTML from data; safe links and redirects

**Rule.**
- No `v-html` with data, and no HTML built from strings.
- `window.open` always passes `noopener`; links to other sites use `rel="noopener noreferrer"`.
- Redirect targets (`returnTo`, links from answers) pass the allow-list check.

**Checked by.** `vue/no-v-html`, ESLint (`window.open` without `noopener`), review.

## SEC-12 · The session is the source's, sealed in a cookie

**Rule.**
- The source holds the session. The app keeps only the source's session token, sealed (encrypted and signed) in an
  `HttpOnly`, `SameSite=Lax` cookie, `__Host-` and `Secure` over HTTPS. Nothing about it is kept on the server.
- The token works until the source ends the session; the source's `401` signs the person out.
- Cookies are set only by the session code.

**Checked by.** integration tests.

## SEC-13 · Signing in and confirming who you are belong to the identity provider

**Rule.**
- People sign in through the identity provider the project names; it decides who gets in.
- Confirming who you are before a sensitive action (an authenticator code, a passkey) is the provider's check, made for
  one action and sent with that change. The source enforces it on every marked action.
- The app keeps no credentials: it passes them on and never stores, logs or compares one. Anything that compares a
  secret uses a constant-time comparison.

**Checked by.** review, integration tests.
