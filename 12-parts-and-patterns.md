# 12 · Parts and patterns

How the things screens are made of are built on the foundations: the parts of the UI layer, the patterns that combine
them for a recurring job, the layouts and the shell, and every surface beyond the screen. Where each lives in the code
is [04 · Layers](04-layers.md) ([CMP-1](04-layers.md#cmp-1--six-layers-each-in-its-place)); how each is shown in
Storybook is [DPR-4](15-design-process.md#dpr-4--storybook-is-the-designs-source) and
[DPR-5](15-design-process.md#dpr-5--a-part-is-shown-component--variant--state).

A part here is one of the UI layer's components (`app/components/ui/`, named with the config's `uiPrefix`); a pattern
is one of `app/components/patterns/`, in the project's catalogue (`design/PATTERNS.md`).

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| PRT-1 | The inventory comes before the first part: the parts the screens need, each with its job, grouped by kind and ordered by use; nothing is built that the system already has. | `pnpm inventory`, review |
| PRT-2 | A part is specified before it's built: its anatomy, every measurement as a token, its variants, sizes and states, its content rules, its keyboard and screen-reader behaviour, and how it responds to width. | review |
| PRT-3 | A part's interface is small and typed: props named in the person's terms, one variant prop rather than flags that combine, slots for content, events for what happened, no style or class prop, no domain. | `vue/*` rules, vue-tsc, review |
| PRT-4 | A variant exists for a job (one primary action per region, a destructive action), never for a look; a new variant names the job no existing one does. | review |
| PRT-5 | A part works by keyboard, pointer, touch and screen reader: the native element first, else the WAI-ARIA Authoring Practices pattern for its role, focus moved and returned, changes announced. | the story audit (axe), the part's tests, review |
| PRT-6 | Each kind of data has its input: a date its picker, a number or amount its field in the locale's format, few choices radios, many a searchable select, a record its search, a file its checked upload. | review |
| PRT-7 | A form has one anatomy: a visible label, a hint, the field, its error tied to it; required or optional marked one way; errors shown on leaving or sending, summed up, with focus taken to them. | the story audit (axe), review |
| PRT-8 | A part's stories hold every state it has, every variant and size, its longest and empty content, in every mode, with a docs page saying when to use it and when not. | `pnpm standards:check` (stories), review |
| PRT-9 | A part is done when its checklist is: its spec, tokens only, its stories and docs, accessibility and keyboard tests, its visual baselines, its comparison with its design, the inventory and the changelog. | Stylelint, `pnpm audit:stories`, `pnpm test:visual`, review |
| PRT-10 | Patterns are the project's own, in one catalogue: each a recurring job with its anatomy, its parts and its stories, built once; a screen never draws one a second way. | `pnpm standards:check` (patterns), review |
| PRT-11 | Layouts and the shell are built from the parts and drawn once, with their stories at every width the layout foundation names. | review |
| PRT-12 | Every surface the product sends (email, documents, print, notifications, icons, social cards) uses the system: the same tokens, copy and layout, generated, never written by hand. | review |
| PRT-13 | An adopted system's parts are drawn as its code draws them: its markup, classes and styles, its props, events and slots, proven by parity, its recorded departures excepted. | `pnpm design:parity`, review |

---

## PRT-1 · The inventory comes before the first part

**Rule.**
- Before building parts, list the parts the screens in the brief need, from the audit where there is one
  ([SYS-3](10-design-system.md#sys-3--audit-what-exists-before-replacing-it)), each with its job, and group them by
  kind:
  - **actions:** a button, an icon button, a link, a menu;
  - **inputs:** a text field, a number and amount field, a select, a searchable select, a date and a range picker, a
    checkbox, a radio, a switch, a file upload;
  - **navigation:** tabs, a breadcrumb, a pager, steps, a side navigation;
  - **data:** a table, a list, a description of facts, a badge or tag, an avatar, an amount;
  - **feedback:** a notice, a toast, a progress indicator, a loading placeholder, an empty state, an error state;
  - **overlays:** a dialog, a side sheet, a popover, a tooltip.
- Order them by how many screens need them, and build in that order.
- Before building one, search what exists: `pnpm inventory <words>` finds a part, pattern or component by name or by
  the words of its job, in the project and in an adopted system. Use what's there; a new part names, in its review note,
  the job nothing else does.

**Why.** Parts built when a screen first needs them are built in a hurry, one screen's way, and the next screen builds
its own. An inventory shows the whole set at once, so each part is designed for every place it will be used.

**Checked by.** `pnpm inventory`, review.

## PRT-2 · A part is specified before it is built

**Rule.**
- Each part's spec is written in its docs page (its story's `.mdx` or its docs), before its code:
  - **anatomy:** its named pieces (a field's label, control, hint, error; a table's head, rows, cells, pager);
  - **measurements:** every height, padding, gap, radius, border and type as the token it is, never a number;
  - **variants and sizes:** each with its job ([PRT-4](#prt-4--a-variant-exists-for-a-job));
  - **states:** each of the state foundation's it has ([FND-26](11-foundations.md#fnd-26--every-interactive-part-has-the-whole-set-of-states));
  - **content:** what its words may be, how long, how it wraps or truncates, where an icon may go;
  - **behaviour:** its keyboard keys, its focus order, its role and ARIA pattern
    ([PRT-5](#prt-5--a-part-works-by-keyboard-pointer-touch-and-screen-reader));
  - **width:** how it responds to its container, and to a right-to-left layout where the brief has one.
- Where the part has a design reference (an OpenDesign artifact, an exported frame), the spec names it, and the built
  part is laid over it ([VIS-3](13-visual-verification.md#vis-3--the-build-is-laid-over-its-design)).

**Why.** A part built without a spec gets one decision at a time in code review, and each reviewer makes a different
one. A spec makes the decisions once, in the open, and gives the build something to be measured against.

**Checked by.** review.

## PRT-3 · A part's interface is small and typed

**Rule.**
- Props are for what changes a part's appearance or behaviour, named in the terms of the person using the screen
  (`label`, `hint`, `invalid`), typed with `defineProps<…>()`, with defaults where one is right for most uses.
- One prop chooses the variant, as a union (`variant: "primary" | "secondary" | "danger"`); never flags that can
  combine into something undesigned (`primary` and `danger` both true).
- Content goes in slots; values in and out through `v-model`; what happened is an event named for it (`select`,
  `dismiss`), typed with `defineEmits<…>()`.
- No prop takes a style, a class or a colour: a part's look is its variants and tokens
  ([SYS-14](10-design-system.md#sys-14--extend-the-system-never-fork-it)).
- A part names no domain: it's a table, never an orders table ([CMP-3](04-layers.md#cmp-3--the-ui-layer-is-the-design-systems-parts)).

**Why.** A part's interface is a promise to every screen that uses it. Small and typed, it can't be used in a way it
wasn't designed for, and changes to it are found by the type checker instead of by a person on a page.

**Example.** `AppButton` takes `variant`, `size`, `loading` and `disabled`, and a default slot for its label. A
screen that needs a red button uses `variant="danger"`; there's no `color` prop to reach for.

**Checked by.** `vue/*` rules, vue-tsc, review.

## PRT-4 · A variant exists for a job

**Rule.**
- Each variant of a part has a job written in its spec: the primary action of a region (one per region or overlay),
  a secondary one, a destructive one, a quiet one in a dense row.
- Variants are few. A new variant is added only by naming the job no existing variant does, and is added to the part,
  never made in a screen.
- Sizes are the size foundation's ([FND-12](11-foundations.md#fnd-12--sizes-are-tokens-controls-targets-and-icons)),
  and every part offers the same set where it has sizes.

**Why.** Variants made for how they look multiply until a screen has four kinds of button and a person can't tell which
is the main one. A variant with a job tells the person what it does before they read it.

**Checked by.** review.

## PRT-5 · A part works by keyboard, pointer, touch and screen reader

**Rule.**
- The native element comes first: `<button>` for an action, `<a href>` for navigation, `<input>`, `<select>`,
  `<textarea>`, `<dialog>` and `<details>` where they serve the job.
- Where no native element does, the part follows the W3C's WAI-ARIA Authoring Practices pattern for its role (menu
  button, combobox, listbox, tabs, dialog, disclosure, tooltip, grid) and its keyboard interaction, in full.
- Focus is managed: an overlay moves focus into itself on opening, keeps it inside while open where it's modal, and
  returns it to what opened it on closing; a removed item moves focus to its neighbour.
- A change a person didn't move to (a saved state, a count, a result) is announced through a live region.
- Every part has its keyboard and focus behaviour in its unit test, and its stories pass the story audit's axe checks
  with no violation.

**Why.** A part is built once and used hundreds of times. Getting its keyboard and screen-reader behaviour right there
makes every screen accessible without anyone having to think about it again.

**Checked by.** the story audit (axe), the part's tests, review.

## PRT-6 · Each kind of data has its input

**Rule.**
- The system has an input for each kind of data the product takes, and a screen uses it:
  - a date or a period: the date picker or range picker, with From and To;
  - a number or an amount: the number or amount field, formatted for the locale and the currency, with
    `inputmode`;
  - a choice of a few: radios; on or off: a switch or a checkbox; a choice of many: a searchable select;
  - a record: a search that finds it, never an id typed by hand;
  - a long text: a text area that grows; a file: the upload, which checks type, size and contents in the browser
    before sending, as the server checks again.
- Each input sets the attributes the browser and assistive technology need: `type`, `inputmode`, `autocomplete`,
  `enterkeyhint`.

**Why.** A date typed into a text field, or an amount without its currency, is wrong data waiting to be sent. An input
made for the data stops the mistake before the person makes it.

**Checked by.** review.

## PRT-7 · A form has one anatomy

**Rule.**
- Every field has a visible label (never a placeholder in its place), an optional hint, the control, and its error,
  the hint and error tied to the control with `aria-describedby`.
- Required and optional are marked one way across the product: mark whichever is fewer, and say so once.
- Fields of one row share the size foundation's height
  ([FND-12](11-foundations.md#fnd-12--sizes-are-tokens-controls-targets-and-icons)).
- Errors are shown when a person leaves a field they changed or sends the form, never while they're still typing; a
  correction clears the error as soon as it's right.
- Sending a form with errors shows a summary at its top, each error a link to its field, and moves focus to it; the
  form never loses what the person typed.
- Where a field is the first thing a person does on a page, focus starts in it.

**Why.** Forms are where people do their work, and where most of their frustration happens. One anatomy, learned once,
works the same on every form.

**Checked by.** the story audit (axe: labels and descriptions), review.

## PRT-8 · A part's stories hold every state it has

**Rule.**
- A part's story file holds a story for each variant, and inside each, each size and each state it has
  ([DPR-5](15-design-process.md#dpr-5--a-part-is-shown-component--variant--state)), with:
  - its longest expected content and its emptiest;
  - every mode ([SYS-11](10-design-system.md#sys-11--storybook-is-the-systems-home)), reached from the toolbar;
  - right-to-left, where the brief has it.
- Its docs page holds its spec ([PRT-2](#prt-2--a-part-is-specified-before-it-is-built)): when to use it, when to use
  something else instead, its anatomy and its accessibility.

**Why.** A state that isn't in a story is a state nobody has looked at, and the first person to see it is a user. Every
state in a story means every state has been seen, audited and given a baseline.

**Checked by.** `pnpm standards:check` (stories: titled by their section), review.

## PRT-9 · A part is done when its checklist is

**Rule.** A part is done, and screens may use it, when each of these holds, listed in its review note:

| # | Item | Proved by |
| --- | --- | --- |
| 1 | Its spec is written ([PRT-2](#prt-2--a-part-is-specified-before-it-is-built)) | review |
| 2 | Its styles are tokens only ([SYS-10](10-design-system.md#sys-10--styles-read-tokens-never-values)) | Stylelint |
| 3 | Its interface is typed and small ([PRT-3](#prt-3--a-parts-interface-is-small-and-typed)) | vue-tsc, review |
| 4 | Its stories hold every state ([PRT-8](#prt-8--a-parts-stories-hold-every-state-it-has)) | review |
| 5 | Its accessibility passes ([PRT-5](#prt-5--a-part-works-by-keyboard-pointer-touch-and-screen-reader)) | `pnpm audit:stories`, its tests |
| 6 | What the browser computes matches its tokens ([VIS-2](13-visual-verification.md#vis-2--what-the-browser-computes-is-checked-against-the-tokens)) | `pnpm audit:stories` |
| 7 | It matches its design reference ([VIS-3](13-visual-verification.md#vis-3--the-build-is-laid-over-its-design)) | the overlay, review |
| 8 | Its baselines are taken in every mode and width ([VIS-5](13-visual-verification.md#vis-5--every-part-pattern-and-shell-story-has-its-baselines)) | `pnpm test:visual` |
| 9 | It's found by the inventory, and has its line in the system's changelog ([SYS-16](10-design-system.md#sys-16--the-system-is-versioned-and-nothing-is-removed-without-a-way-on)) | `pnpm inventory`, review |

**Why.** A part half finished is used by a screen the day it appears, and its missing states become the screen's
defects. A checklist makes "done" mean the same thing for every part.

**Checked by.** Stylelint, `pnpm audit:stories`, `pnpm test:visual`, review.

## PRT-10 · Patterns are the project's own, in one catalogue

**Rule.**
- A pattern is a recurring job made of parts: whatever the product does more than once (a list to search and narrow,
  a record to read, a form of several steps, a flow's empty, loading and failed states, a confirmation, a settings
  page). The project finds its own from its screens and its principles; the standard names none.
- `design/PATTERNS.md` is the catalogue: each pattern's ID (`P-01` on), its job, its anatomy, the parts and components
  that draw it (as `` `app/components/…/Name.vue` ``) and its stories, or "not used" with why.
- Each is built once, in `app/components/patterns/` where it holds no domain
  ([CMP-4](04-layers.md#cmp-4--a-pattern-is-what-more-than-one-feature-draws)), with its stories and baselines, and a
  screen never draws one a second way ([DSN-15](14-design.md#dsn-15--screens-are-put-together-from-the-catalogue)).
- A screen that departs from one records the departure
  ([DSN-4](14-design.md#dsn-4--a-screen-starts-from-the-systems-nearest)).

**Why.** The same job drawn differently in each area has to be learned again in each. A catalogue of the product's own
patterns makes the next screen familiar before it's opened.

**Checked by.** `pnpm standards:check` (patterns: every row names components that exist or says "not used"; every
exception has its departure), review.

## PRT-11 · Layouts and the shell are built from the parts

**Rule.**
- Page layouts and templates are built from the layout foundation's regions and the parts
  ([FND-14](11-foundations.md#fnd-14--layout-is-a-foundation-built-when-a-design-needs-it)), when a design first needs
  them.
- The shell (the frame every page stands in: its navigation, header, account and search) is drawn once
  ([CMP-5](04-layers.md#cmp-5--one-shell-drawn-once)), from the parts, with its stories at every width the layout
  foundation names and in every mode.

**Why.** A shell or layout drawn with its own values is a second system around the first. Built from the parts, a
change to the system reaches the frame of every page.

**Checked by.** review.

## PRT-12 · Every surface the product sends uses the system

**Rule.**
- Email, documents and print, notifications, the favicon and app icons, and social cards are surfaces of the system:
  they take its tokens, its voice and its layout rules.
- Email's templates are generated from the same copy and one email layout, with the tokens' resolved values inlined
  (email clients don't read custom properties) from the token build's data; they're never written by hand.
- Printed pages and documents have their print styles (`@media print`) and keep the light palette in every theme.

**Why.** A receipt or a password-reset email is part of the product, and often the part people trust least. Drawn from
the same system, it looks like it came from the same place.

**Checked by.** review.

## PRT-13 · An adopted system's parts are drawn as its code draws them

**Rule.**
- **Applies when** the design system is adopted ([SYS-4](10-design-system.md#sys-4--one-design-system-built-or-adopted)).
- Each part of the UI layer draws the adopted system's markup as its own code draws it (its copy in `vendor/`): its
  elements, classes and scoped styles, adjusted only where they tie it to another product, and keeps its props, events
  and slots.
- `pnpm design:parity` proves each part against the part it draws; a difference is accepted only when its path is a
  recorded departure.
- Where the system ships only written guidance and no code, the UI layer is drawn from that guidance, and its stories
  are the reference.

**Why.** A UI layer that redraws an adopted system its own way drifts from it with every release. Drawing its markup as
its own code does, and proving it, keeps the product true to the system.

**Checked by.** `pnpm design:parity`, review.
