# 04 · Layers: components, the shell, features and pages

How a screen is put together. A screen is built from six layers, each the one authority on its job, and each designed
and implemented in its own place. This chapter says what each layer holds, what a page does, how a component is
written, and what a screen shows and how it moves. What each layer must look like is
[14 · Design](14-design.md); how a design change is made and checked is [15 · Design process](15-design-process.md).

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| CMP-1 | A screen is built from six layers, each in its place and each the one authority on its job: foundations, UI (`components/ui/`), patterns (`components/patterns/`), the shell (`components/shell/`), features (`features/<feature>/`) and pages (`pages/`). | `pnpm standards:check` (layout), layer lint |
| CMP-2 | Below the features, a component takes props and sends events: it never imports or calls the client, the queries, the stores, the features, the route or the router. | `standards/layers-presentational-*` |
| CMP-3 | The UI layer is the design system's parts, under the config's UI prefix: built by the system's own chapters, or drawn as an adopted system's code draws them; it takes props, sends events and names no domain. | parity check, the part's checklist, review |
| CMP-4 | A pattern is what more than one feature draws: one of the catalogue's patterns, built once in `components/patterns/`, holding no domain; a part only one feature draws stays in that feature. | `pnpm standards:check` (patterns), review |
| CMP-5 | The shell is drawn once, by the `default` layout, and kept while pages change; a page asks it for what it needs through one store; it is never redrawn or redesigned for a screen. | review |
| CMP-6 | A page reads the address, declares its permission (or why it's open), checks its path parameters and draws its feature, and does nothing else. | `pnpm standards:check` (pages), review |
| CMP-7 | A feature's screens hold business and product logic only: no styling, arrangement or part of their own. A layer's inconsistency is fixed in that layer; anything new a screen needs is added to its layer first. | `standards/layers-static-styles`, Stylelint, review |
| CMP-8 | Route middleware only checks access, and returns `navigateTo` or `abortNavigation`. | review |
| CMP-9 | A single-file component is template, then `<script setup lang="ts">`, then scoped SCSS; props, events and models are typed; props are never changed. | `vue/block-order`, `vue/no-mutating-props`, ESLint |
| CMP-10 | Templates stay simple: stable keys, no `v-if` with `v-for`, no `v-html`, a handler is a method's name or an inline call, and no static inline styles. | `vue/*` rules, `standards/layers-static-styles` |
| CMP-11 | No state at module level; UI state stays in the component that draws it. | `standards/layers-module-state` |
| CMP-12 | A composable is `useX`, one per file, returns an object, cleans up after itself, and does nothing when imported. | review |
| CMP-13 | A screen acts through its area's writes and draws what the source answers, including whether a change was made or waits for approval. Nothing reads a button's words or the DOM to decide what to do. | review |
| CMP-14 | A dialog checks only that what it asks for is there; the source decides the rest, and a refusal keeps the dialog open. | review |
| CMP-15 | Show what the source sent, or nothing: no invented value, no fixture's name, no typed day, and every "now" from the clock. | `standards/no-invented-fallback`, `standards/no-fixture-reference`, `standards/no-fixed-day` |
| CMP-16 | Every number, amount, date and duration is formatted through `shared/format/`, with times in the reader's own zone, named once. | ESLint `no-restricted-syntax` |
| CMP-17 | A page answers at once, in its loading form, and the answer lands in place; what stays on the next page stays still, and what changes moves as the motion foundation says. | Stylelint (motion tokens), page-change journeys, review |
| CMP-18 | A page composes the same components its story draws; a screen that changes changes its component and its story together. | review |
| CMP-19 | Leaving the app is a decision: a screen opens another site, a new tab, `mailto:` or `tel:` only where the project's own rules list that way out. | `standards/no-outside-link`, review |

---

## CMP-1 · Six layers, each in its place

**Rule.** Every screen is built from these layers, from the bottom up. Each is the one authority on its job: a layer
above uses what the one below gives and never overrides it.

| Layer | Implementation | Design | Checked by |
| --- | --- | --- | --- |
| **Foundations** | The design system's tokens, the type scale, motion, and the project's colour roles (one file, [SYS-4](10-design-system.md#sys-4--one-design-system-built-or-adopted)). No components. | Storybook › Foundations draws every value and its measures ([DPR-4](15-design-process.md#dpr-4--storybook-is-the-designs-source)). | Stylelint (tokens only, sizes only from the scale), the theme pair check |
| **UI** | `app/components/ui/<group>/` (`actions/`, `forms/`, `overlays/`, `feedback/`, `data/`, `navigation/`, `icons/`, `brand/`): each component draws one design-system part (CMP-3). Knows no domain, holds no state. | Storybook › UI, laid out Component › Variant › State ([DPR-5](15-design-process.md#dpr-5--a-part-is-shown-component--variant--state)); the inventory is searched before anything new is built. | parity, the folder check, the layer lint |
| **Patterns** | `app/components/patterns/`: what more than one feature draws (CMP-4), from the pattern catalogue ([PRT-10](12-parts-and-patterns.md#prt-10--patterns-are-the-projects-own-in-one-catalogue)). Props in, events out. | Storybook › Patterns, one story per pattern state; the project maps each catalogue pattern to its component in `design/PATTERNS.md`. | the layer lint, the pattern-exception check |
| **Shell** | `app/components/shell/`: the frame (navigation, header, search, account menu), drawn once by `app/layouts/default.vue` (CMP-5); the pages before signing in drawn by their own layout. | One implementation, never redesigned for a screen ([DSN-6](14-design.md#dsn-6--a-composite-has-one-implementation)); Storybook › Shell, the sign-in pages included. | the layer lint, the theme pair check, looks at 1440, 1024 and 390 |
| **Features** | `app/features/<feature>/`, flat ([LAY-4](01-project-layout.md#lay-4--one-flat-module-per-feature)): screens and their parts; reads through its area's queries, builds the screen from the layers below, sends writes, asks permissions and passes them down. | Screens are business and product logic only (CMP-7); Storybook › Screens draws the feature's own components reading the mock ([DPR-6](15-design-process.md#dpr-6--a-story-reads-the-mock-live)). | the layer import lint, the repository checks |
| **Pages** | `app/pages/`: reads the address, declares its permission, draws its feature (CMP-6). | Nothing of their own: a page draws what its feature's stories draw (CMP-18). | the page check |

- A part only one feature draws belongs to that feature, never to `patterns/`. A part a second feature starts to draw
  moves to `patterns/` when it has no domain of its own, or stays in the feature that owns its job.
- Before building a part, search `app/components/`, the features and the design system's code. Two versions of one
  thing is a defect: report it and keep one.
- Imports go only downward ([LAY-3](01-project-layout.md#lay-3--each-layer-imports-only-from-the-layers-below-it)).

**Why.** A layer that is the one authority on its job is fixed once and fixed everywhere. When screens decide their own
look, the same thing is drawn a dozen ways and every correction has to be found a dozen times.

**Checked by.** `pnpm standards:check` refuses any other folder under `app/components/`; the layer lint (CMP-2).

## CMP-2 · Below the features, props in and events out

**Rule.**
- A UI, pattern or shell component takes data as props and sends events. It never imports the client, the queries,
  the stores or the features (type imports are fine), and never calls `useQuery`, a store, `useRoute`, `useRouter` or
  `navigateTo`.
- What it needs from a page arrives as props, or as an answer through a key its page provides (CMP-13).
- A permission is asked by the feature (`can(…)`) and passed down as a prop (`mayDecide`).
- These components import what they use (`vue`, other components) explicitly.

**Why.** A component that only takes props can be drawn by a story with nothing else, and its page can change how it
reads data without touching it.

**Checked by.** `standards/layers-presentational-imports`, `standards/layers-presentational-calls`,
`standards/layers-presentational-template-calls`.

## CMP-3 · The UI layer is the design system's parts

**Rule.**
- `app/components/ui/` is the project's UI layer: the design system's parts, each under the config's UI prefix
  (`uiPrefix`).
  - For a system the project builds, they are the system's parts, built by
    [12 · Parts and patterns](12-parts-and-patterns.md) on its tokens, each done by its checklist
    ([PRT-9](12-parts-and-patterns.md#prt-9--a-part-is-done-when-its-checklist-is)).
  - For an adopted system, each part draws the system's own part as its code draws it, keeping its props, events and
    slots, proven by parity, its recorded departures excepted
    ([PRT-13](12-parts-and-patterns.md#prt-13--an-adopted-systems-parts-are-drawn-as-its-code-draws-them)).
- A UI component takes props, sends events and draws markup. It never imports state, the API or the router, and never
  names a domain.

**Why.** The UI layer is where the system becomes code. A part that holds a domain or state can't be used by the next
screen, and a part that redraws an adopted system its own way drifts from it with every release.

**Checked by.** the parity check (`pnpm design:parity`, for an adopted system that ships code), the part's checklist,
review.

## CMP-4 · A pattern is what more than one feature draws

**Rule.**
- A pattern is a part more than one feature draws and that has no domain of its own: a listing's toolbar, a record's
  head, a history, a confirmation dialog, a file preview.
- Each is one of the catalogue's patterns ([PRT-10](12-parts-and-patterns.md#prt-10--patterns-are-the-projects-own-in-one-catalogue)), built once in
  `app/components/patterns/` and mapped to its catalogue entry in the project's `design/PATTERNS.md`.
- A screen that does a pattern's job uses the pattern. A departure from it needs a row in the departures register
  (`design/departures.md`) and a comment where it departs (`standards-pattern-exception <id>: <why>`).
- A pattern's own helpers sit beside it in `patterns/`.

**Why.** The same job done the same way on every screen is what makes an app learnable. A pattern drawn once is fixed
once.

**Checked by.** `pnpm standards:check` (every exception comment has its register row), review.

## CMP-5 · One shell, drawn once

**Rule.**
- The shell (navigation, header, search, account menu, alerts) is the layout `app/layouts/default.vue`, drawn once
  and kept while pages change. The pages before signing in have their own layout. A new layout needs a design and a
  reason.
- While a page is on screen, it puts what it asks of the shell (its navigation place, a toast, search results) in the
  shell store. The server draws the navigation's current place from the address.
- A record's Back, and the pages it opens, come from one composable; addresses are built in one helper file.
- The shell is never redrawn, animated or redesigned for a screen. If it can't take a screen's content, it is extended
  once, in the shell ([DSN-6](14-design.md#dsn-6--a-composite-has-one-implementation)).

**Why.** A frame redrawn on every page flickers, loses its scroll and its open menus, and a copy made for one screen
drifts from the rest.

**Checked by.** review.

## CMP-6 · A page reads the address, declares its permission and draws its feature

**Rule.**
- A file in `app/pages/` is a route and nothing else.
- Every page declares in `definePageMeta` the permission that opens it, or `signedIn: "reason"` (any signed-in person,
  for their own pages), or `public: "reason"`.
- Path parameters are checked with `validate`. Unknown query parameters are ignored, never refused.
- A page draws its feature inside the screen wrapper, which draws "no access" in the shell where the permission
  doesn't open.
- A page answers at once: in the browser it doesn't await its feature's reads, and the server still draws it whole
  (`onServerPrefetch`) (CMP-17).
- A list's tab, filters and search go in its address; a record's tab is part of its path (`/customers/<id>/orders`).

**Checked by.** `pnpm standards:check` (every page declares its permission or says why), review.

## CMP-7 · Screens hold business logic only

**Rule.**
- A feature's screens decide what to show and do: which records, which actions, in what order, for whom. They never
  decide how anything looks or is arranged: no styling of their own, no arrangement a pattern or layout owns, no part
  of their own where a layer has one, no override of a layer's look.
- A layer's inconsistency (two listings drawn differently, a pattern that can't take a case) is fixed in that layer,
  in the same work, never patched in a screen or left for later.
- Anything new a screen needs (a variant, a state, a pattern) is added to its layer first, with its story, then used.
  The screen waits; it never draws a stand-in.

**Why.** Screens reuse; they are never the authority on layouts, the shell, components or patterns. A screen that
patches a layer leaves the layer wrong everywhere else.

**Checked by.** `standards/layers-static-styles`; Stylelint on a feature's styles (spacing and arrangement only from
tokens); review.

## CMP-8 · Route middleware only checks access

**Rule.** Route middleware checks that the person is signed in and returns `navigateTo` or `abortNavigation`. It never
loads page data. One global middleware sends a signed-out person to sign-in with a safe `returnTo`; a page whose
permission the person doesn't hold still opens, and draws "no access" (CMP-6).

**Checked by.** review.

## CMP-9 · One shape for a single-file component

**Rule.**
- Blocks in this order, a blank line between: `<template>`, `<script setup lang="ts">`, `<style lang="scss" scoped>`.
- Props with `defineProps<{ … }>()` and defaults through `withDefaults`; events with `defineEmits<{ … }>()` in the
  named-tuple form; two-way binding with `defineModel`, never a hand-written `modelValue` and `update:modelValue`;
  `defineSlots` when a slot passes data.
- Inside `<script setup>`: imports, then props, emits, models and slots, then composables, local state, derived state,
  watchers, functions, lifecycle hooks.
- Never change a prop: copy it into local state or send an event. Boolean props default to `false` and are named for
  the non-default case (`disabled`). Props carry data, not callbacks.
- `computed` for anything derived. Watchers only for side effects, never to compute a value. Template refs through
  `useTemplateRef`, never `document.querySelector`.
- Split a component when it does more than one job, or its template passes about 150 lines; a large screen splits into
  one component per section or step.

**Example.**

```ts
const props = withDefaults(defineProps<{
    step: StepShown;
    /** A write is on its way: the step waits for the answer. */
    busy?: boolean | undefined;
}>(), {
    busy: false,
});

const emit = defineEmits<{
    /** A file for one of the order's lines. */
    uploadFile: [at: OrderFile, file: File];
}>();
```

**Checked by.** `vue/block-order`, `vue/define-macros-order`, `vue/no-mutating-props`, `vue/require-explicit-emits`,
review.

## CMP-10 · Simple templates

**Rule.**
- Every `v-for` has a stable `:key` (an id, never the index). Never `v-if` and `v-for` on one element: filter in a
  `computed`.
- No `v-html` ([SEC-11](09-security.md#sec-11--no-html-from-data-safe-links-and-redirects)).
- An expression longer than a property access or a simple comparison becomes a `computed` or a function.
- A handler is a method's name (`@click="save"`) or an inline call that passes what it needs
  (`@open="emit('open', $event)"`). An arrow is kept only for an event with several payloads, which it names.
- No static inline `style`: styles go in the scoped block.
- Components are written in PascalCase in templates.

**Checked by.** `vue/require-v-for-key`, `vue/no-use-v-if-with-v-for`, `vue/no-v-html`, `vue/no-restricted-syntax`
(handlers), `standards/layers-static-styles`, `vue/component-name-in-template-casing`.

## CMP-11 · No state at module level

**Rule.** No `let`, `Map` or `Set` at the top of a module in components, composables or helpers: on the server it's
shared by every request, and leaks between people. Shared state is a store
([DAT-9](05-data.md#dat-9--a-few-stores-for-the-apps-own-state)); UI state (what's open, what's entered, what's chosen)
stays in the component that draws it.

**Checked by.** `standards/layers-module-state`.

## CMP-12 · Composables

**Rule.**
- A composable is a function named `useX` that uses Vue or Nuxt; a function that doesn't is a plain helper.
- One per file, named after it. It returns an object, so callers take what they need.
- It cleans up listeners, intervals and observers in `onScopeDispose` (or `onBeforeUnmount` in a component).
- Importing its file does nothing.
- `app/composables/` holds only what features and pages share. A composable one feature uses lives in that feature.
- No composable wraps the framework to rename it ([DAT-11](05-data.md#dat-11--no-layer-of-our-own)).

**Checked by.** review.

## CMP-13 · A screen acts through its area's writes

**Rule.**
- A feature sends what the person asked through its area's writes in `app/queries/`
  ([DAT-4](05-data.md#dat-4--a-write-is-a-verb-and-what-it-acts-on)), and draws the next state once the source has done
  it. Refused, it stays as it was.
- A component below the features emits what it's asked, or asks through a key its page provides, which sends it and
  answers how the source took it.
- Whether a change was made or waits for another person's approval is the source's answer to the write, which the
  write returns. What waits says "sent for approval", never that it's done, and the page never works it out by reading
  other records.
- Nothing reads a button's words or the DOM to decide what to do.

**Why.** A screen that says "Role changed" for a change kept for someone else's approval tells the person something
false, and they act on it.

**Checked by.** review.

## CMP-14 · A dialog checks only that what it asks for is there

**Rule.**
- A required field left empty shows the dialog's own message on the field when the person presses its primary, and
  nothing is sent ("Enter the reason for the refund."). The body sent is typed by the write's contract.
- What the source refuses keeps the dialog open with what was entered, and a banner says why and offers Try again. A
  refusal because a request already waits names it, and the primary opens it.
- Rules that need the source's data (a duplicate, the current state) stay with the source. If a design wants one
  answered before the primary, read it; never copy the rule into the browser.
- Messages show through the design-system field's error state.

**Checked by.** review.

## CMP-15 · Show what the source sent, or nothing

**Rule.**
- No value that looks like a fact stands in for one the source didn't send: a value it didn't send shows "—", and a
  code the app has no words for shows as it was sent.
- A filter's options are the words of a label map typed against the source's enum, or the values the rows have; never
  a list that can't match.
- A write sends the form's own values (codes, ids, minor units), never words read back from the screen.
- App code names no fixture record (a reference, a customer id) and types no day or time.
- Every "now" comes from the clock: `useClock()` in a component, `clockNow()` in a helper, never `Date.now()` or
  `new Date()`. The clock stands at a sample moment only in a build told to freeze it.
- A rule the source decides (ranking, pricing, who may approve) is asked of the source. Until it answers, the screen
  says it isn't available yet.

**Why.** A screen shows what the source sent, never something that only looks like it. An invented default is read as
a fact.

**Checked by.** `standards/no-invented-fallback`, `standards/no-fixture-reference`, `standards/no-fixed-day`
(`.standards/lint/rules/`), with `mapper: true` for files that map an upstream's records.

## CMP-16 · Values are formatted through `shared/format/`

**Rule.**
- Never format a number inline: counts, shares, sizes, durations and money each through their formatter in
  `shared/format/`. `new Intl.NumberFormat` and `toLocaleString` appear only there. No hard-coded locale.
- Money always shows its currency, and is a decimal string, never a float
  ([STY-11](02-style-and-naming.md#sty-11--money-time-and-ids)).
- A time is shown in the reader's own zone (from their account where it sets one, UTC when it doesn't). Every formatter
  reads it through one function; "Today", day boundaries and date filters follow it. No code writes a zone's name by
  hand.
- The zone is named once where the eye lands first: in a list's date heading or column title, on a record's first
  time, in a sentence on its own time.
- A day reads "Today, 13:05" and any other day the full date with its year, "18 Nov 2026, 14:10". Never "Yesterday",
  and never a date without its year. An event always carries its time.
- A time that belongs to a fixed zone (a cut-off, a schedule) keeps that zone and names it.
- Durations read "52 min", "1 h 15 min", "1 day 11 h". Emails say it the same way.

**Why.** People work across zones. Each reads their own clock, the zone is always on screen so two people comparing a
time can see whose clock it is, and one formatter means every screen agrees.

**Checked by.** ESLint `no-restricted-syntax` (`Intl.NumberFormat`, `toLocaleString`, a locale literal), the
formatters' unit tests, review.

## CMP-17 · A page answers at once; what changes moves as the motion foundation says

**Rule.**
- A page answers at once. In the browser it doesn't await its reads: it draws its loading form in its own shape (a
  list's rows at a row's height, a record's sections) and the answer lands in place, nothing above it moving. Never an
  empty region, an empty state or a missing-value mark while the source hasn't answered.
- What stays on the next page (the shell, its navigation) stays where it is through the change; the navigation's
  current place moves at once. What changes moves by the motion foundation's named page transition
  ([FND-18](11-foundations.md#fnd-18--motion-has-a-job-before-it-has-a-value)), and under reduced motion nothing moves.
- Signing in and out are full loads: the page left stays as it is until the browser replaces it, never drawn signed
  out.
- Focus goes to the new page. A page lands at its top, or where Back left it.
- A list that reloads keeps its height; Next and Previous show its top.
- Overlays, toasts and drawers sit on the window, lock the page behind them where they're modal, and move as the motion
  foundation says.
- Durations and easings are the motion tokens ([FND-19](11-foundations.md#fnd-19--durations-and-easings-are-tokens-scaled-by-distance)).

**Why.** A page change that blanks the region, redraws what didn't change or jumps content feels broken even when it's
fast. Answering at once in the page's own shape is what makes it feel immediate.

**Checked by.** Stylelint (no literal duration or easing), page-change journeys, review.

## CMP-18 · A page and its story draw the same components

**Rule.**
- A page composes the same feature its story draws, with the same components and props, and adds only data loading
  and actions. The story's outcomes are the page's real calls ([DPR-6](15-design-process.md#dpr-6--a-story-reads-the-mock-live)).
- A screen that changes changes its component and its story together, and the change shows both.
- One end-to-end journey per flow proves the page is wired ([TST-10](16-testing.md#tst-10--end-to-end-journeys)).

**Why.** A story of a copy proves nothing about the page. A story of the page's own components is a design the app
already is.

**Checked by.** review.

## CMP-19 · Leaving the app is a decision

**Rule.**
- No screen offers a link, button, menu item or related record that opens another site or app, a new tab, or the
  person's email or phone (`mailto:`, `tel:`), unless "This project's own rules" in `AGENTS.md` lists that way out
  (signing in with an identity provider is the usual one).
- A way out not listed is left out, not drawn disabled, even where the design draws one.
- The design system's parts (`app/components/`) can still draw an outside link; no screen asks them to unless listed.
- Showing an address, copying it and downloading a file aren't leaving the app.

**Why.** Every way out is a place the person loses their work and their context. Which ones exist is the owner's
decision, so the code holds only the ones decided.

**Checked by.** `standards/no-outside-link` (allowed ways out from `standards.config.mjs`, `outsideLinks`), review.
