# 05 · Data: the client, queries and stores

How the browser reads data, writes it and keeps the app's own state. There is one way to do each: one client, one
file of reads and writes per area, and a few stores. The data layer calls the server and keeps the answer; the page
decides everything else.

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| DAT-1 | The browser reaches the server only through one client, `useApiClient()`, with one call per service it reaches (`api.<service>(contract, input)`). Raw `$fetch`, `useFetch` and `useAsyncData` are banned in `app/`. | ESLint, typecheck |
| DAT-2 | An area's reads and writes are one composable, `use<Area>Queries()`, in `app/queries/<area>.ts`, one file per area of the data. | review |
| DAT-3 | A read is `read…`: one Pinia Colada `useQuery` with one client call, keyed beside its call, taking `enabled` second, made while the component sets up, and keeping the answer as it was sent. | `standards/layers-queries-imports`, review |
| DAT-4 | A write is a verb and what it acts on: one function that sends one call and throws the refusal. It never reads again. | review |
| DAT-5 | The call site sends the write, catches the refusal for its dialog, then reads again what it shows. | review |
| DAT-6 | The page owns the query: its tab, filters, search, sort, cursor, page size and counts are built in the feature and passed to the read; lists keep them in the address. | review |
| DAT-7 | A record's reads are made by its page, in order, each behind `enabled`; read only what's open; sections take what they draw as props. | review |
| DAT-8 | Freshness is set once (`colada.options.ts`). No page cache of its own, no optimistic update, no answer edited by hand. | review |
| DAT-9 | The app's own state is a few named Pinia stores, each changed only by its own actions; adding one is the owner's decision; a new identity starts empty. | `pnpm standards:check` (stores), review |
| DAT-10 | Cookies and browser storage are read and written only through `app/utils/storage.ts`. | `standards/layers-storage` |
| DAT-11 | No layer of our own where Nuxt, Vue or Pinia has one, and no old function kept alive under a new name. | review |
| DAT-12 | Counts and search come from the source's own answers, one read each, never counted or searched in the browser. | review |

---

## DAT-1 · One client, one call per service

**Rule.**
- The browser calls the server only through `useApiClient()` (`app/api/client.ts`). It returns one call per service
  the app reaches, named for the service (`{ orders }`, `{ upstream }`). There is no bare `api(…)`. Another service gets
  its own call when the app first reaches it.
- Input and result types come from the contract; never write them by hand.
- The server checked the answer against the contract, so the browser doesn't check it again. A failure is one
  `AppError`, and a session that ended goes to sign-in from the client alone
  ([ERR-6](03-errors.md#err-6--failures-in-the-browser)).
- The client sends the CSRF header ([SEC-7](09-security.md#sec-7--one-csrf-check)).
- Only `app/queries/` and `app/stores/` import the client and the contracts as values. Features and pages never call
  it.
- Raw `$fetch`, `useFetch` and `useAsyncData` are banned in `app/`.

**Why.** One typed way to call the server adds the CSRF header, types the answer and decodes errors in one place. A call
names its service, because the app won't always call only one.

**Checked by.** typecheck, ESLint (`$fetch`, `useFetch`, `useAsyncData`, `useLazyFetch`, `useLazyAsyncData`).

## DAT-2 · One file per area

**Rule.**
- `app/queries/` holds one file per area of the data, named for the area, not for a page: `customers.ts`,
  `orders.ts`. Several pages read the same area.
- Each file holds one composable, `use<Area>Queries()`, returning every read and write of the area by a name that says
  what it does ([STY-7](02-style-and-naming.md#sty-7--names-say-what-things-do)).
- A page takes the ones it uses: `const { readOrders, refundOrder } = useOrderQueries();`.
- A new read or write goes into its area's composable; never a second file for an area.

**Why.** A reads file and a writes file per area is verbose, and a file per page repeats the same read in several
places.

**Checked by.** review.

## DAT-3 · A read is `read…`

**Rule.**
- A read is Pinia Colada's `useQuery` with one client call, keyed by its name and the query the page gives, with the
  key beside its call, so every page asking the same thing shares one request.
- It takes `enabled` as its second argument: `readOrders(query, enabled)`.
- It's made while the component sets up, never in a handler: `useQuery` ties itself to the component calling it,
  which fetches it on the server and lets it go on close.
- It keeps the answer as it was sent. It never builds a query, pages, counts, filters, joins two answers or turns the
  answer into words: those are the page's (DAT-6).
- `app/queries/` imports nothing that draws or says words: no component, feature, composable, util, layout, page or
  formatter.

**Example.**

```ts
function readOrder(id: MaybeRefOrGetter<string>, enabled: MaybeRefOrGetter<boolean> = true) {
    return useQuery(() => {
        const asked = toValue(id);

        return {
            key: ["order", asked],
            query: () => api.upstream(GET_ORDER, { params: { id: asked } }),
            enabled: toValue(enabled),
        };
    });
}
```

**Checked by.** `standards/layers-queries-imports`, review.

## DAT-4 · A write is a verb and what it acts on

**Rule.**
- A write is one function in the area's `use<Area>Queries()`, named for what it does and what it acts on
  (`cancelOrder`, `decideRequest`, `saveAddress`).
- It sends one call and throws the refusal as an `AppError`.
- It never reads again inside it, and never marks reads stale for a later reader. That's the call site's (DAT-5).

**Example.**

```ts
async function refundOrder(orderId: string, reason: string): Promise<void> {
    const body = {
        orderId,
        reason,
        clientReference: crypto.randomUUID(),
    };

    await api.upstream(CREATE_REFUND, { body });
}
```

**Checked by.** review.

## DAT-5 · The call site writes, then reads again

**Rule.** The handler for what the person pressed calls the write, catches the refusal for its dialog, then reads again
what it shows (`refetch()`). Never draw a result onto the screen by hand.

**Why.** A refresh hidden in the store runs for callers that didn't need it and misses the ones that did. The call site
knows what it shows; the store's functions keep single responsibilities.

**Example.**

```ts
async function refund(reason: string): Promise<void> {
    const asked = {
        orderId: props.order.id,
        reason,
    };

    try {
        await refundOrder(asked.orderId, asked.reason);
    } catch (failure) {
        refused.value = toAppError(failure).message;

        return;
    }

    await Promise.all([props.reads.order.refetch(), props.reads.refunds.refetch()]);
    closeRefund();
}
```

**Checked by.** review.

## DAT-6 · The page owns the query

**Rule.**
- A page's tab, filters, search, sort, cursor, page size and whether it wants counts are ways of asking the source.
  The feature builds the query from what the person chose, typed by the contract, in its `*-reads.ts`.
- The read takes that query and keeps the answer. It holds no page number, cursor, filter or page size.
- The page keeps its cursors. An option the source can't take isn't offered.
- A list's tab, filters, search and sort live in the address, so a link or a reload opens the same view.
- Turning data into words, and words back into ids, is the page's or the drawing component's.

**Why.** Page numbers, counts, filters, ordering, tabs and search are ways of making a call, so they belong to the
pages that own them. The data layer just manages the calls and the cache.

**Checked by.** review.

## DAT-7 · A record's reads are made by its page

**Rule.**
- A record's reads are made in its feature's `use…RecordReads(id)`, in order, each behind `enabled`. Its `load()`
  reads them for the route page; the feature itself doesn't await, and draws loading while a read has no answer.
- Sections take what they draw as props, never through provide and inject.
- Read only the content that is open: a record's other sections load when they open, deep links included. What only an
  action needs (its reasons, its rules) loads when the action opens.
- Financial, eligibility and security views are read live.
- After a write, read again only what it changed, on that record.
- A read nothing wants any more is let go, so an answer for one record or session never draws over another's.

**Checked by.** review.

## DAT-8 · Freshness is set once

**Rule.**
- Colada's freshness is set once, in `colada.options.ts`: how long an answer is fresh, how long it's kept after no page
  shows it, and whether a window's focus reads it again. Views of the same read share one request and one answer.
- No page or feature keeps a cache of its own. Never edit a cached answer by hand.
- No optimistic updates: the screen shows what the source confirmed.
- The browser keeps answers only in memory, never in `localStorage` or IndexedDB.

**Why.** An optimistic update shows a result the source may refuse. A page's own cache disagrees with the shared one.

**Checked by.** review.

## DAT-9 · A few stores for the app's own state

**Rule.**
- The app's own state (who is signed in and what they may do, toasts, what Back returns to, what the shell shows) is a
  few Pinia stores in `app/stores/`, each listed with its job in `standards.config.mjs` (`stores`) and named in
  `AGENTS.md`'s own rules. A new one is the owner's decision.
- A store is a plain `defineStore`. It keeps its refs inside and changes them only through its own actions; other code
  reads it.
- A new identity starts empty: when who is signed in changes, or what they may do, the query cache is emptied, every
  store reset, and other tabs told.
- UI state stays in the component that draws it ([CMP-11](04-layers.md#cmp-11--no-state-at-module-level)).
- Nothing secret goes in a store or the cache: both are written into the page the server draws.

**Why.** Shared state is where one person's data shows to the next. Few stores, each changed only by its own actions,
keep it findable.

**Checked by.** `pnpm standards:check` (a store not listed in the config), the stores' unit tests, review.

## DAT-10 · Cookies and browser storage, in one place

**Rule.** Every cookie and browser key the app keeps is named once, in `app/utils/storage.ts`, and read and written only
through it. None holds a secret: the session is the server's sealed, HTTP-only cookie, which the browser never reads. A
blocked or absent storage gives nothing and never throws.

**Checked by.** `standards/layers-storage` (refuses `localStorage`, `sessionStorage` and `useCookie` elsewhere).

## DAT-11 · No layer of our own

**Rule.**
- Write code the way Nuxt, Vue and Pinia document it: a store is a plain `defineStore`; a page loads with Nuxt's own
  tools; one client calls the server.
- Between a read and its page sit only plain functions that reshape data.
- A shared helper, wrapper or composable is proposed with the code it replaces and why the framework doesn't already
  do it, and built only once the owner agrees.
- Moving code never keeps an old function's shape by renaming it. When a plan says delete something, delete it; what
  replaces it is written in the new shape.

**Why.** A kit of helpers where the framework already has the tool is complexity every reader pays for. A removed helper
kept under a new name is still there.

**Checked by.** review.

## DAT-12 · Counts and search come from the source

**Rule.**
- A badge or a tab's count comes from one read of the source's counts, the same counts its list uses, so the page, the
  navigation and the list agree. A count the source didn't send stays empty, never a guessed zero.
- No count composable, route-triggered badge read or list read for a badge: a new badge is a new count in the source.
- Search reads the source's results from the third character, after typing rests (about 300 ms).
- The source decides what a write changed: the browser never assumes a `202` carried out the change.

**Why.** A count worked out in the browser disagrees with the list the moment the list pages or filters.

**Checked by.** review.
