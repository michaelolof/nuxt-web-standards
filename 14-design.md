# 14 · Design

How a screen is designed from the system: what is read first, what a design may draw, where it lives, and what every
screen holds to, whatever the product. How the system itself is built is [10 · Design system](10-design-system.md) to
[13 · Visual verification](13-visual-verification.md); how a design change is made, looked at and critiqued is
[15 · Design process](15-design-process.md); how each layer is built in code is [04 · Layers](04-layers.md).

The standard holds no product's design decisions: how this product's lists narrow, what its dialogs hold, how its
approvals read. Those are the project's own, in its principles (`design/system/PRINCIPLES.md`), its pattern catalogue
(`design/PATTERNS.md`) and its own rules ([ADO-5](20-adoption.md#ado-5--the-projects-own-rules-sit-in-agentsmd)), and
a design holds to them as it holds to this chapter.

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| DSN-1 | One design rulebook, read in order before designing: this chapter, the system's `DESIGN.md`, the principles, the pattern catalogue, the lessons in force; where the catalogue and this chapter disagree, the catalogue wins and the note says so. | `pnpm standards:check` (patterns, tokens), review |
| DSN-2 | Design exactly what was asked, within what the source provides or the requirements already ask for: nothing unasked, unapproved or invented to make a screen look complete. | review |
| DSN-3 | Designs live in the app, as stories of the app's own components; `design/` never holds a component the app needs, and the app never imports `design/`. | ESLint, `pnpm standards:check` (layout) |
| DSN-4 | A screen starts from the system's nearest pattern and parts, never drawing what already exists; where it differs, the difference is a departure recorded with the user story that needs it. | `pnpm standards:check` (patterns), `pnpm inventory`, review |
| DSN-5 | A design sets how a screen looks and behaves, never how its code is written: pages follow this standard and read through the project's contracts. | review |
| DSN-6 | A composite (the shell, search, a shared layout, the email layout, a shared dialog) has one implementation, reused everywhere and never redrawn for a screen. | review |
| DSN-7 | A design starts from the journey: who acts, what they decide, the evidence and where it comes from, then the domain modelled as it really works, at its real scale; decisions sit beside their evidence. | review |
| DSN-8 | A redesign changes the experience, never what can be done: what the source supports and the app does today are its functionality. | review |
| DSN-9 | A screen holds to the project's principles: its review note says how it meets each one, and a screen no principle supports changes or shows a principle missing. | review |
| DSN-10 | Every region says where it stands, once, in its own place: loading in its own shape, empty, nothing matched, failed with a way to try again, not permitted; a missing value never looks real. | review |
| DSN-11 | Accessibility is a design input: WCAG 2.2 AA from the first sketch, every control named, focus managed, changes announced, meaning never carried by colour alone. | axe in `pnpm audit:stories`, ESLint, review |
| DSN-12 | Interface copy speaks in the system's voice and glossary: a button says what it does, a value is labelled by its own name, and no internal system or service is named. | review |
| DSN-13 | A way to another page is a link, an action is a button: navigation can be copied, opened beside and returned to, and the way back returns to the place left. | review |
| DSN-14 | Every screen reads in every mode and at every width the system has: each theme, density and direction, from 320 CSS px to the widest in the brief. | the story audit, `pnpm test:visual`, review |
| DSN-15 | Screens are put together from the project's pattern catalogue: each pattern drawn one way in the whole app, and a screen that needs a new one adds it to the catalogue first. | `pnpm standards:check` (patterns), review |

---

## DSN-1 · One design rulebook

**Rule.**
- Before designing anything, read, in this order: this chapter; the system's `DESIGN.md` (`design/DESIGN.md`,
  [SYS-13](10-design-system.md#sys-13--designmd-is-generated-and-opendesign-reads-it), the same page OpenDesign
  designs with); the principles
  (`design/system/PRINCIPLES.md`); the pattern catalogue (`design/PATTERNS.md`,
  [PRT-10](12-parts-and-patterns.md#prt-10--patterns-are-the-projects-own-in-one-catalogue)); the lessons in force
  (`design/lessons.md`, [DPR-12](15-design-process.md#dpr-12--a-correction-made-once-holds-everywhere)); and, for an
  adopted system, its own written rules for what you're using.
- Where the catalogue and this chapter disagree, the catalogue wins (it was approved as drawn) and the review note says
  so.
- Every rule, pattern and lesson has an ID that code comments, review notes and check messages cite.

**Why.** Authors who have each read part of the rules make the same mistake in screen after screen. One rulebook, read
in one order, is what keeps a weaker author's work at the same bar as a stronger one's.

**Checked by.** `pnpm standards:check` (patterns: the catalogue exists; tokens: `DESIGN.md` is current), review.

## DSN-2 · Design exactly what was asked

**Rule.**
- Design the screens asked for, and nothing beside them: the product spec defines scope. No feature, option or screen
  nobody asked for or approved.
- Draw only what the source (the upstream, or the app's own server) provides, or what the requirements already ask it
  for ([CON-11](07-contracts.md#con-11--a-requirement-for-the-upstream-is-written-for-the-upstream)). A design that
  needs more puts the ask in its review note, and draws what exists until it's answered.
- Never invent a value, a record or a behaviour to make a screen look complete.

**Why.** A feature a design adds on its own initiative has to be taken out again, and a screen drawn around data the
source doesn't have can't ship. A design is judged by what can.

**Checked by.** review.

## DSN-3 · Designs live in the app as stories

**Rule.**
- A design is stories of the app's own components: the screens are drawn by the features that ship, the parts by the
  UI, pattern and shell layers ([CMP-1](04-layers.md#cmp-1--six-layers-each-in-its-place)).
- `design/` holds the stories, the token source, the catalogue, the system's records, the lessons, the departures and
  the review notes. It never holds a component, composable or style the app needs, and the app never imports it.
- A design promoted to the app is corrected in the app from then on
  ([DPR-14](15-design-process.md#dpr-14--a-promoted-design-is-corrected-in-the-app)).

**Why.** Designs kept in their own folder drift from the screens that ship, and a fix to one is never a fix to the
other. With one component under both, the story is the screen.

**Checked by.** ESLint (`no-restricted-imports`: the app never imports `design/`), `pnpm standards:check` (layout).

## DSN-4 · A screen starts from the system's nearest

**Rule.**
- A screen starts from the catalogue's nearest pattern and the system's parts: their layout, their parts, their order.
- **Never draw what already exists.** Before building a component, find the part or pattern for it (`pnpm inventory
  <words>`), and use it. A component neither has goes in the review note as new, with why, and into its layer
  ([SYS-15](10-design-system.md#sys-15--a-change-reaches-the-system-before-any-screen)).
- Where a screen differs from its nearest, the difference is a **departure**, recorded in `design/departures.md` with
  the user story that needs it, the screen it applies to and why the nearest wouldn't do, and marked at the place with
  a `standards-pattern-exception <id>:` comment.

**Why.** Screens drawn from a blank page each invent their own answer to the same problem. Starting from the nearest
gives the same answer every time, and a recorded departure is a decision someone can review.

**Checked by.** `pnpm standards:check` (patterns: every exception comment has its departure), `pnpm inventory`,
review.

## DSN-5 · A design sets the look, never the code

**Rule.** A design sets how a screen looks and behaves. How it is written follows this standard: the page reads through
the project's contracts and its area's queries ([DAT-2](05-data.md#dat-2--one-file-per-area)), the feature holds the
logic, the layers below draw it. A design that needs a call the contracts don't have asks for it
([DSN-2](#dsn-2--design-exactly-what-was-asked)).

**Checked by.** review.

## DSN-6 · A composite has one implementation

**Rule.** The shell, search, a shared layout, the email layout, the account menu, shared dialogs and any whole shared
page each have one implementation, reused everywhere. A screen never redraws one or draws its own version; a change to
one is a change to it, for every screen.

**Why.** A header or a search drawn again for one screen looks the same at first and differs from the next change on.

**Checked by.** review.

## DSN-7 · The journey comes first

**Rule.**
- Before any control, write in the review note: who acts, what brings them, what they're deciding or doing, the
  evidence they need and where it comes from (the spec, the contract, a requirement), how they check it, and what
  happens after.
- **Decisions sit beside their evidence.** A control that decides something is placed where what it decides on is
  shown, never where it's hidden.
- **Model the domain as it works**, then show only that: ask how the thing really works (what it's made of, what
  changes it, who decides), and show that kind's fields in the order they build on each other.
- **Design at real scale:** the real number of rows, options and characters, with a story at that size. Every number
  resolves: typed elsewhere, the data answers.
- **Where the owner asked for research on the work** ([RES-1](21-research.md#res-1--research-is-the-owners-to-ask-for)),
  its flows are the journey's starting point, fitted by the plan to what the source provides.

**Why.** A layout chosen before the journey puts the decision where its evidence isn't, and sends people elsewhere for
what they need to decide. Two rows in a drawing hide what forty do.

**Checked by.** review.

## DSN-8 · A redesign changes the experience, never what can be done

**Rule.** A redesign starts from what's built. What the source supports and what the app does today are its
functionality: the redesign changes how it's reached, read and done, and adds or drops nothing that can be done.

**Why.** When a redesign also adds or drops what people can do, nobody can tell whether the experience got better or
only different.

**Checked by.** review.

## DSN-9 · A screen holds to the project's principles

**Rule.**
- A design's review note says, for each of the project's principles
  ([SYS-5](10-design-system.md#sys-5--principles-and-voice-are-written-first)), how the screen meets it, or why it
  doesn't apply.
- A choice no principle supports either changes, or shows that a principle is missing, which is proposed for the
  principles first.

**Why.** Principles that aren't checked screen by screen become a page nobody reads. Asked of every design, they're
what keeps the hundredth screen faithful to what the product set out to be.

**Checked by.** review.

## DSN-10 · Every region says where it stands

**Rule.**
- Every region has its states, drawn and in a story: loading (in its own shape, so nothing moves when the answer
  lands), empty (what will be here and how to start), nothing matched (what was searched, the way back), failed (said
  once, with a way to try again, what the person chose kept), and not permitted (with a way on).
- A value the source didn't send is shown as missing, in the system's one way, never as a value that looks real; what
  the source doesn't report yet says so in words.
- A batch that finished with failures leads with what failed.

**Why.** A region that goes blank, shows a spinner where its rows will be, or fills a gap with a plausible value
leaves a person unsure what's true. Every state drawn makes the screen honest in each.

**Checked by.** review.

## DSN-11 · Accessibility is a design input

**Rule.** WCAG 2.2 AA from the first sketch: every control has an accessible name; focus is visible, moves into an
overlay and back to what opened it; a status that changes is announced; meaning is never carried by colour alone; every
target meets the size foundation's minimum ([FND-12](11-foundations.md#fnd-12--sizes-are-tokens-controls-targets-and-icons)).
A section with one field is labelled by its heading as the field's `<label>`. The foundations and parts make most of
this automatic; a screen keeps it so.

**Checked by.** axe-core in `pnpm audit:stories`, ESLint (`vuejs-accessibility` where the project adds it), review.

## DSN-12 · Interface copy speaks in the system's voice

**Rule.**
- Copy follows the system's voice and glossary ([FND-28](11-foundations.md#fnd-28--the-voice-and-its-words-are-written-down)),
  in the project's language variant (`copy.language`): its tone, its casing, one word for each thing.
- A button says what it does ("Send refund", never "Submit").
- A value is labelled by its own name, never "Value".
- It never names an internal system, a service or the upstream: where the product speaks, it says "we", or its name.

**Why.** The people using the app don't know which services sit behind it, and don't need to. A label that says what
something does, in the product's one voice, is read once and trusted after.

**Checked by.** review.

## DSN-13 · A way to another page is a link; an action is a button

**Rule.**
- A way to another page is a link (`<a href>`, `NuxtLink`): a row that opens something, a "see all" link, a way back.
  Never a button that navigates.
- An action is a button: it does something on this page, and never navigates as its only effect.
- The way back returns to the place left: the same scroll, the same choices, the row that was opened marked.

**Why.** A link can be copied, opened beside the page and returned to; a button that navigates can't. A person who goes
back expects to find their place, not the top of a fresh list.

**Checked by.** review.

## DSN-14 · Every screen reads in every mode and width

**Rule.** Every screen reads in every context of every mode the system has (each theme, each density, each direction
the brief names), and at every width from 320 CSS px to the widest in the brief. The logo follows the ground around it;
every glyph that carries meaning is legible on every ground. Each is looked at before a design is handed over
([DPR-10](15-design-process.md#dpr-10--look-at-it-yourself-at-every-width-and-mode)).

**Checked by.** the story audit (every mode and width), `pnpm test:visual`, review.

## DSN-15 · Screens are put together from the catalogue

**Rule.**
- Every screen is put together from the project's pattern catalogue
  ([PRT-10](12-parts-and-patterns.md#prt-10--patterns-are-the-projects-own-in-one-catalogue)): each pattern drawn one
  way in the whole app.
- A screen that needs a pattern the catalogue lacks adds it to the catalogue, built in its layer, before the screen
  uses it ([SYS-15](10-design-system.md#sys-15--a-change-reaches-the-system-before-any-screen)).

**Why.** The same job drawn differently in each area has to be learned again in each. One catalogue makes the next
screen familiar before it's opened.

**Checked by.** `pnpm standards:check` (patterns), review.
