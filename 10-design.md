# 10 · Design

What a screen must be: the design system it is drawn in, its styles, its words, its type, its states, and the
patterns every screen is put together from. How a design change is made, looked at and critiqued is
[11 · Design process](11-design-process.md); how each layer is built in code is [04 · Layers](04-layers.md).

The project's facts these rules read (the design system's name, where its code is copied, its token prefix, the UI and
shell prefixes, the type scale, the theme's roles, the copy's language) are in `standards.config.mjs`
([ADO-4](16-adoption.md#ado-4--the-projects-facts-are-one-config-file)).

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| DSN-1 | This chapter, the project's pattern catalogue (`design/PATTERNS.md`) and the lessons in force are one rulebook, read in that order before designing anything. Where the catalogue and this chapter disagree, the catalogue wins and the review note says so. | `pnpm standards:check` (patterns), review |
| DSN-2 | One design system, its code copied into the project and never edited, then its written guidelines; never another system cited or borrowed, and never "fixed" where it is deliberate. | `pnpm standards:check` (layout), review |
| DSN-3 | Designs live in the app, as stories of the app's own components; `design/` never holds a component the app needs, and the app never imports `design/`. | ESLint, `pnpm standards:check` (layout) |
| DSN-4 | Design exactly what was asked, within what the source provides or the requirements ask for: nothing unasked, unapproved or invented. | review |
| DSN-5 | A screen starts from the design system's nearest screen or pattern; where it differs, the difference is a departure recorded with the user story that needs it. | `pnpm design:parity`, review |
| DSN-6 | A design sets how a screen looks and behaves, never how its code is written: pages follow this standard and read through the project's contracts. | review |
| DSN-7 | Styles are scoped SCSS on the design system's tokens only: no hex, pixel spacing, `!important`, `@extend`, `:deep()`, theme selectors or CSS framework. Light and dark come from the tokens. | Stylelint, `standards/layers-static-styles` |
| DSN-8 | The frame and the page it stands on take their colours from one file of roles, each a token or another role; a component reads the roles, and every pair the frame draws meets its contrast in both themes. | Stylelint, `pnpm standards:check` (theme), review |
| DSN-9 | A composite (the frame, search, the sign-in layout, the email layout, shared dialogs, a shared page) has one implementation, reused everywhere, never redesigned for a screen. | review |
| DSN-10 | A flow is finished inside its own screens: its messages and outcomes never move onto Home or another page. | review |
| DSN-11 | A page sets its words in the type scale's sizes, each for one job, never a size between them; a fact's label and value are set apart by weight and colour, never size. | Stylelint (type scale), review |
| DSN-12 | Both themes read: the logo follows the ground around it, and every glyph that carries meaning is legible on a dark ground as on a light one. | the story audit (both themes), review |
| DSN-13 | Accessibility is a design input: WCAG 2.2 AA, every control labelled, focus managed, status announced, meaning never carried by colour alone. | axe in `pnpm audit:stories`, ESLint, review |
| DSN-14 | A screen people work in is clear, puts their work in view on arrival with no click to reveal it, is dense with hierarchy, adds friction to match risk, shows data that can't be misread, and works at every width. | review |
| DSN-15 | Interface copy is in the project's language, sentence case, short and plain; buttons say what they do; it never names an internal system, puts a person's name in a control, names a team as who may act, or rewords what the source calls a permission. | ESLint (ellipsis), review |
| DSN-16 | A way to another page is a link: a row that opens its record's page, a card's whole list, a way back. A record is a page; a side sheet is for doing something, never only for reading a record. | review |
| DSN-17 | A design starts from the journey: who acts, what they decide, the evidence and where it comes from, then the domain modelled as it really works, at its real scale. Decision controls never sit where the evidence isn't. | review |
| DSN-18 | A redesign changes the experience, never what can be done: what the source supports and the app does today are its functionality. | review |
| DSN-19 | Emails are designed like screens, and their templates are generated from the same copy and layout. | review |
| DSN-20 | A field fits its data: an amount in the amount field, a record found by search, a date by the date picker, a period as From and To, a few choices as radios, a long list searchable, a reason from the source's list. | review |
| DSN-21 | Screens are put together from the pattern catalogue's patterns (a listing, a record, an approval, a history, a form, states, the shell, an overview, overlays, actions and the rest), each mapped once to its components. | `pnpm standards:check` (patterns), review |
| DSN-22 | A form groups what the person decides the way they decide it, as rich as the work; a dialog holds a confirmation and its reason, several fields on one thing open in a side sheet, and a form of many parts is its own page. | review |
| DSN-23 | **Applies when** changes need a second person: sending for approval opens one dialog that says what is approved, before and after, what holds until it is decided, and the reason. | review |
| DSN-24 | **Applies when** people open files: every file opens in the file preview, a modal over the page that zooms, pans, turns and steps across the page's files. | review |
| DSN-25 | A page's head holds its title, what the source counts beside it and its actions: never a line about one record, a record's amount, or an action that opens a record the person didn't choose. | review |
| DSN-26 | Nothing floats over a page's content: actions sit in its flow, at the head or the end of what they act on; on a phone a step's main actions may sit in the design system's foot bar. | review |
| DSN-27 | A form opens with the caret in the field typed first; a failed send puts it back in the field to fix; every password field is the design system's password input with its show and hide toggle. | review |
| DSN-28 | A listing narrows by tabs, search and filters only: at most four tabs, All included, for its stages; every other narrowing in its filters; one row per item, each column one value. | review |
| DSN-29 | Every region says where it stands, once, in its own place: loading in its own shape, empty, nothing matched, failed with Try again, not permitted; a value the source didn't send shows "—". | review |
| DSN-30 | Only the actions allowed are shown, never greyed; each says who acts and what it does; one action per meaning; every change the source takes has a way in, the first one included. | review |
| DSN-31 | A state, status or severity in a column or summary is the design system's tag, in one tone map; its reason is said in words where the status is explained, never only in a tooltip. | review |
| DSN-32 | A screen keeps to its subject; one kind of information has one presentation; what people call one thing is one list, in an area someone works in. | review |
| DSN-33 | Results appear as they're typed; the browser checks what the browser can see; a change shows the current value beside the new one; an uploaded file is worked on, not only judged. | review |
| DSN-34 | The sign-in page holds the sign-in and nothing else, drawn in the frame like every page. | review |
| DSN-35 | Layout is a foundation: no layout exists until a design needs it, and foundations bind to no part. | review |

---

## DSN-1 · One design rulebook

**Rule.**
- Before designing anything, read, in this order: this chapter; the project's pattern catalogue (`design/PATTERNS.md`,
  [DSN-21](#dsn-21--the-pattern-catalogue)); the lessons in force (`design/lessons.md`,
  [DPR-12](11-design-process.md#dpr-12--a-correction-made-once-holds-everywhere)); the design system's own written rules
  for what you're using.
- Where the catalogue and this chapter disagree, the catalogue wins (it was approved as drawn) and the review note says
  so.
- Every rule, pattern and lesson has an ID that code comments, review notes and check messages cite.

**Why.** Authors who have each read part of the rules make the same mistake in screen after screen. One rulebook, read
in one order, is what keeps a weaker author's work at the same bar as a stronger one's.

**Checked by.** `pnpm standards:check` (patterns: the catalogue exists and maps each pattern), review.

## DSN-2 · One design system, copied in, never edited

**Rule.**
- The project has one design system, named in `standards.config.mjs` (`designSystem.name`). Its code is copied into
  the project (`designSystem.source`, such as `vendor/<design-system>/`) and never edited there: what the project
  needs differently goes in its own layer ([CMP-3](04-layers.md#cmp-3--the-ui-layer-draws-the-design-system)), or to
  the design system's owners as an ask.
- Judge and propose against, in this order: the pattern catalogue; the design system's written guidelines and component
  notes; the UI layer's part that draws it and its story; the approved stories. Never cite another design system, and
  never "fix" what the design system does on purpose.
- **Never draw what already exists.** Before building a component, find the design system's part or the catalogue's
  pattern for it (`pnpm inventory <words>`), and use it. A component neither has goes in the review note as new, with
  why.
- Every asset the design system ships (fonts, icons, logos, imagery) is used in the form the web needs (a font
  converted to woff2, a glyph redrawn, an image resized). Its licence is settled with the design system, never a
  question for a design.

**Why.** An answer borrowed from another design system, or a part drawn again beside the one that exists, looks almost
right on the day and drifts from then on.

**Checked by.** `pnpm standards:check` (layout: the design system's folder exists and is in no lint or edit path),
review.

## DSN-3 · Designs live in the app as stories

**Rule.**
- A design is stories of the app's own components: the screens are drawn by the features that ship, the parts by the
  UI, pattern and shell layers ([CMP-1](04-layers.md#cmp-1--six-layers-each-in-its-place)).
- `design/` holds the stories, the catalogue, the lessons, the departures and the review notes. It never holds a
  component, composable or style the app needs, and the app never imports it.
- A design promoted to the app is corrected in the app from then on
  ([DPR-14](11-design-process.md#dpr-14--a-promoted-design-is-corrected-in-the-app)).

**Why.** Designs kept in their own folder drift from the screens that ship, and a fix to one is never a fix to the
other. With one component under both, the story is the screen.

**Checked by.** ESLint (`no-restricted-imports`: the app never imports `design/`), `pnpm standards:check` (layout).

## DSN-4 · Design exactly what was asked

**Rule.**
- Design the screens asked for, and nothing beside them: the product spec defines scope. No feature, option or screen
  nobody asked for or approved.
- Draw only what the source (the upstream, or the app's own server) provides, or what the requirements already ask it
  for ([CON-11](07-contracts.md#con-11--a-requirement-for-the-upstream-is-written-for-the-upstream)). A design that needs more puts the ask in its
  review note, and draws what exists until it's answered.
- Never invent a value, a record or a behaviour to make a screen look complete.

**Why.** A feature a design adds on its own initiative has to be taken out again, and a screen drawn around data the
source doesn't have can't ship. A design is judged by what can.

**Checked by.** review.

## DSN-5 · A screen starts from the design system's nearest

**Rule.**
- A screen starts from the design system's nearest screen or pattern: its layout, its parts, their order.
- Where it differs, the difference is a **departure**, recorded in `design/departures.md` with the user story that
  needs it, the screen it applies to and why the nearest wouldn't do.
- The UI layer is proven against the design system's code by the parity check: each part's props, events and slots
  follow the part it draws.

**Why.** Screens drawn from a blank page each invent their own answer to the same problem. Starting from the nearest
gives the same answer every time, and a recorded departure is a decision someone can review.

**Checked by.** `pnpm design:parity`, review.

## DSN-6 · A design sets the look, never the code

**Rule.** A design sets how a screen looks and behaves. How it is written follows this standard: the page reads through
the project's contracts and its area's queries ([DAT-2](05-data.md#dat-2--one-file-per-area)), the
feature holds the logic, the layers below draw it. A design that needs a call the contracts don't have asks for it
([DSN-4](#dsn-4--design-exactly-what-was-asked)).

**Checked by.** review.

## DSN-7 · Styles are scoped SCSS on the design system's tokens

**Rule.**
- A component's styles are one `<style lang="scss" scoped>` block on the design system's tokens
  (`designSystem.tokenPrefix`): colour, space, radius, type, motion and shadow are each a token.
- Never a hex or rgb colour, a pixel spacing, `!important`, `@extend`, `:deep()`, a theme selector, a static inline
  style or a CSS framework. Light and dark come from the tokens; a component never asks which theme it's in.
- A UI-layer part that must draw a value between tokens says so on the line, with a reason naming the design system's
  part it follows.

**Why.** A hand-picked value is one the dark theme, the next palette and the next screen get wrong.

**Checked by.** Stylelint (`.standards/lint/stylelint.mjs`), `standards/layers-static-styles`.

## DSN-8 · The frame's colours are one file of roles

**Rule.**
- The frame (the shell) and the page it stands on take their colours from one file of roles (`themeRoles.file`, such as
  `app/assets/scss/theme.scss`): `--<project>-frame`, `--<project>-page`, the active mark, the count, each one of the
  design system's tokens or another role, never a literal.
- A component reads the roles, never the tokens behind them, so another palette is new values for the same roles.
- Every pair the frame draws (text on frame, mark on frame, count on frame) meets its contrast in both themes.

**Why.** Frame colours spread across components mean editing every one of them to try a palette, and checking the dark
theme by eye.

**Checked by.** Stylelint, `pnpm standards:check` (theme: every role resolves to a token in both themes and every listed
pair meets its contrast), review.

## DSN-9 · A composite has one implementation

**Rule.** The frame, search, the sign-in layout, the email layout, the account menu, the alerts, shared dialogs and any
whole shared page each have one implementation, reused everywhere. A screen never redraws one or draws its own version;
a change to one is a change to it, for every screen.

**Why.** A header or a search drawn again for one screen looks the same at first and differs from the next change on.

**Checked by.** review.

## DSN-10 · A flow finishes in its own screens

**Rule.** A flow's messages and outcomes stay in the flow's own screens: a banner about an invitation is on the
invitation's page, never on Home or another feature's page. A page that links into a flow opens it; it doesn't report
on it.

**Checked by.** review.

## DSN-11 · Four sizes, each with one job

**Rule.**
- A page sets its words in the type scale's sizes (`typeScale` in the config), each for one job. The default scale is
  four sizes:

  | Size | Its job |
  | --- | --- |
  | 24 | The page's title, and a record's headline figure |
  | 16 | A card's heading, a sheet or dialog title; never a row's name |
  | 14 | A row's primary name, a fact (its label regular and secondary, its value medium and strong), a sentence |
  | 12 | A time, who did it, a table's head, a badge, mono metadata |

- Never a size between them, in a screen or a shared part. A fact's label and its value are set apart by weight and
  colour, never by size, and a row's name is never bigger than its sibling cells.
- Text colour is one of four roles: strong (headings, row names, fact values), body (sentences, cells), secondary
  (labels, subtitles), muted (times, table heads, metadata). Nothing a person must read is under 12.
- Every link is the design system's link, and every tab row its tabs.

**Why.** Sizes picked screen by screen leave a reader no hierarchy to follow, and make each feature look like a
different product. With one job per size, weight and colour carry the rest.

**Checked by.** Stylelint (a `font` is one of the scale's tokens), the story audit, the standing critic, review.

## DSN-12 · Both themes read

**Rule.** Every screen reads in light and dark. The logo follows the ground around it; every glyph that carries meaning
(a status, a direction, a check) is legible on a dark ground as on a light one; "all clear" is a tick, never an empty
circle. Both themes are looked at before a design is handed over
([DPR-10](11-design-process.md#dpr-10--look-at-it-yourself-at-every-width-and-theme)).

**Checked by.** the story audit (both themes), review.

## DSN-13 · Accessibility is a design input

**Rule.** WCAG 2.2 AA from the first sketch: every control has an accessible name; focus is visible, moves into an
overlay and back to what opened it; a status that changes is announced; meaning is never carried by colour alone; every
target is at least 44 px (48 on a phone). A section with one field is labelled by its heading as the field's `<label>`.

**Checked by.** axe-core in `pnpm audit:stories`, ESLint (`vuejs-accessibility` where the project adds it), review.

## DSN-14 · Screens people work in

**Rule.** A screen people work in every day holds to these, and a design says how it meets each:
- **Clarity.** One subject, its main action plain, nothing to decode.
- **The work in view on arrival.** An overview opens on the person's own work: its figures, its queues, what changed. No
  click, tab or expander reveals it.
- **Density with hierarchy.** As much as the work needs on the first screen, ordered by what's read first; a label heads
  its group; a name and its code read on one line.
- **Friction that matches risk.** A reversible change is one step; an irreversible or wide one asks for confirmation,
  a reason and, where the project requires it, a second person or a fresh identity check.
- **Data that can't be misread.** Every value names its unit, its currency, its zone; figures never wrap; identifiers
  can be copied.
- **Every width works.** The design is drawn first at the width people mostly work at, and works at every width down to
  320.
- **Quick access.** Each job's reach (clicks from arrival) and first-screen content are counted, today and as designed,
  and the design states its target.

**Why.** Someone who opens the same screens all day pays for every extra click and every fact they have to look for.
Reach and first-screen content are counted because a screen that hides the work behind a picker still looks tidy.

**Checked by.** review, the standing critic.

## DSN-15 · Interface copy

**Rule.**
- Copy is in the project's language variant (`copy.language` in the config), sentence case, short and plain: the main
  point first, in the reader's words. A button says what it does ("Send for approval", never "Submit"); a control that
  asks for more before acting ends in an ellipsis ("Change address…").
- It never names an internal system, a service or the upstream: where the system speaks, it says "we", or the product's
  name.
- A label, button, choice, menu item or banner title never carries a person's or business's name: names run long and
  labels must read the same for everyone. A sheet's title, a fact's value and an accessible name may still say whose
  it is.
- Who may act is named by the permission ("someone who can approve refunds"), never by a team or a role.
- A permission listed as an item (a role's access, a change to it) is the source's own name and description, word for
  word, never reworded.
- Copy has none of the habits of generated text: no em or en dash used as punctuation, no "isn't X, it's Y" turns, no
  lists of three for rhythm, no stock words ("seamless", "leverage"). A sentence that needs a dash is two sentences.
- A value is labelled by its field's own name, never "Value".

**Why.** The people using the app don't know which services sit behind it, and don't need to. A name in a button breaks
the layout the day the name is long. A permission reworded here no longer matches the one the person was given.

**Checked by.** ESLint (a control's label that opens more ends in an ellipsis, where the project's rule lists them),
review.

## DSN-16 · A way to another page is a link

**Rule.**
- A way to another page is a link (`<a href>`, `NuxtLink`): a row that opens a record, a card's "all N" link, a way
  back, a count on an overview. Never a button that navigates.
- **A record is a page.** Every row of a listing opens its own record's page, at its own address, the same way,
  whatever it is; a record listed on another page opens that same page. Read only where the source won't change it,
  saying why.
- A side sheet is for doing something (asking, adding, previewing, filtering); one that only reads a record is a defect.
- The way back returns to the place and marks the row.

**Why.** A link can be copied, opened beside the page and returned to; a button that navigates can't. A record shown two
ways on two pages leaves people unsure which one is the whole of it.

**Checked by.** review.

## DSN-17 · The journey comes first

**Rule.**
- Before any control, write in the review note: who acts, what brings them, what they're deciding, the evidence they
  need and where it comes from (the spec, the contract, a requirement), how they check it, and what happens after.
- **Decision controls sit beside the evidence.** Never Approve and Reject while the values and the checks are hidden;
  never resolve from a list. A queue's row opens or takes the work (Open, Assign to me); what's decided is decided on
  the record.
- **Model the domain as it works**, then show only that: ask how the thing really works (what it's made of, what
  changes it, who decides), and show that kind's fields in the order they build on each other.
- **Design at real scale**: a real list has 40 entries, not 2, so it is a table with filters and a searchable select,
  and it has a story at that size. Every number resolves: typed elsewhere, the data answers.
- **Work is assigned by people**, never dealt: a queue never hands out the next item by itself; each person takes items,
  and a lead also assigns them.

**Why.** A layout chosen before the journey puts the decision where its evidence isn't, and sends people elsewhere for
what they need to decide. Two rows in a drawing hide what forty do.

**Checked by.** review.

## DSN-18 · A redesign changes the experience, never what can be done

**Rule.** A redesign starts from what's built. What the source supports and what the app does today are its
functionality: the redesign changes how it's reached, read and done, and adds or drops nothing that can be done. It
needs no research into what people want; the API and today's screens say what they do.

**Why.** When a redesign also adds or drops what people can do, nobody can tell whether the experience got better or
only different.

**Checked by.** review.

## DSN-19 · Emails are designed like screens

**Rule.** A transactional email is designed like a screen: one layout (`design/layouts/email/` or the project's
equivalent) on the email tokens, a calm letterhead, a plain sentence-case headline, the facts that matter, one primary
link and a plain footer, with no internal system names. Its template is generated from the same copy and layout, never
written twice. **Applies when** the app's own server sends email; where an upstream sends it, the design is the
upstream's ([SRV-11](06-server.md#srv-11--the-server-sends-no-email)).

**Checked by.** review.

## DSN-20 · A field fits its data

**Rule.**
- An amount is entered in the design system's amount field, never a text field, and matches the other fields' height.
- A record (a customer, an account, a business) is found by search, by name or ID, never its ID memorised and typed,
  unless the person can't list them; what can be found from it is found for them, not asked.
- A date is the date picker, typed or chosen on its calendar; a period of days is two of them, From and To.
- Two to five choices are radio cards; a select with more than eight options is searchable.
- A list of identifiers (emails, accounts, addresses) is a tag input with removable chips, paste and a live count, never
  a textarea of lines.
- A reason, source or channel comes from the source's own list, and the same field takes the person's own words; never
  a second field for "Other".

**Why.** A typed date can be read back as another day, and an ID typed from memory can belong to another record. A field
that knows its data prevents both.

**Checked by.** review.

## DSN-21 · The pattern catalogue

**Rule.**
- Every screen is put together from the catalogue's patterns. The project's `design/PATTERNS.md` maps each pattern
  below to its components (in `components/patterns/`, `components/shell/`, `components/ui/`) and its stories, and adds
  its own patterns after them; a screen never draws one of them a second way.
- A pattern the project doesn't use is listed as "not used" with why, so the check knows it was considered.
- A screen that departs from a pattern records the departure ([DSN-5](#dsn-5--a-screen-starts-from-the-design-systems-nearest)).

| ID | Pattern | What it holds |
| --- | --- | --- |
| P-01 | A listing and a work queue | The list's name and the source's count; one tab row of at most four tabs on a row of their own; search with Filters at its end under them (Filters at the end of the tab row where the list can't be searched, never alone on a line); applied filters as chips with Clear; one card holding the table, its nothing-matched state and its error; the pager under it. Each row leads with its record's mark, then its name as a link. A work queue is a tab per queue with its count, overdue first, and says when it's all caught up. |
| P-02 | A record | The head: the way back, the subject's mark, name, one meta line and its actions (P-19). Under it, one status strip. Sections as tabs; cards beside an aside of facts; one column on a phone. Every section one shape: title, count, link to its whole list, content under one rule. An amount leads the body's overview card, at most four facts with it; metadata in a Details card in the aside. |
| P-03 | Approval by a second person | Its status once, in the head, with who asked, when, and when it lapses. The decision at the head's end (Reject, Approve; Withdraw for who asked). What changes, before and after (P-14), and the reason; who decides, by permission; the history, ending in Waiting for a decision. After deciding, the way back and Next. |
| P-04 | History | A listing of what happened, to what, who with their role then, when, and how the source answered. On a record, a card of entries. An entry opens in a side sheet with every id an investigation quotes, each copyable; a version that is a whole document opens its own read-only page. |
| P-05 | Bulk actions | The actions in the listing's head. One side sheet: what's acted on, as chips, why, and until when where it ends. What the source would refuse is said before anything is sent; a check answers "N of M", then what isn't there. |
| P-06 | Search across records | The shell's search field over its panel. A whole reference jumps first. Then each kind with its count, first three and See all; the typed words marked. Nothing found says what was typed and what search finds. |
| P-07 | A form of many parts | Its own page: the way back, step progress, one card with a section per part, what's chosen so far beside it. Review checks every part at once and counts the parts to fix. Sending opens the approval dialog (P-12). |
| P-08 | States | Every region says where it stands, once, in its own place: loading in its shape, empty with what comes next, nothing matched with the way back, failed with Try again, rows that didn't fit their contract counted, not permitted with a way home. |
| P-09 | The shell | The frame drawn once: navigation filtered by permission, at most one count per item, the account menu, search; a phone header with Menu opening navigation in a sheet. It holds still while pages change. |
| P-10 | An overview | Opens on the person's own figures, queues and recent changes. A figure strip, each figure a link to the filtered listing it counts; queue cards of at most five rows with "All N" links, each card with its own states. |
| P-11 | A control in force | Placing a pause, a lock or a suspension opens the confirmation (P-12): what stops, what carries on, whether a second person approves, the reason. While in force, the status strip says it once and a card leads the body: since when, who, why, and Resume or the open request. |
| P-12 | Confirmation, approval and identity dialogs | A dialog holds a confirmation, a send for approval, a rejection, a withdrawal or an identity check alone: what happens, the reason, the case, the code. Two sizes. Footer: Cancel, then the action; solid destructive only on the final confirm. |
| P-13 | Side sheets | A form of several fields on one thing, a Filters panel or a read-only inspector of an event opens in a side sheet; components that draw one are named `*Sheet.vue`. Three widths by job. One column; a pinned footer of Cancel and the action (Clear and Done on Filters). |
| P-14 | Before and after | Every proposed change shows the current value beside the new one (What, Before, After), one table shared by reviews, approvals and dialogs; it stays a table on a phone. Calculators and simulators sit beside the form, computing as the person types. |
| P-15 | File preview | Every file opens in one preview modal with labelled controls (Previous page, Zoom in, Rotate, Full screen), panning, stepping across the record's files and the page's words about the file beside it. |
| P-16 | A case review | Cleared checks fold away with a count so the first screen holds what needs deciding. The decision sits at the end of the evidence. After deciding, no list: the way back and Next, both links. |
| P-17 | The door and account security | Signed-out pages in the frame, one card, one step at a time: the sign-in, the second step, invitations, resets. Profile and security in record cards; sensitive changes confirmed by identity. Transactional email (DSN-19). |
| P-18 | Secrets and high-risk changes | A secret is shown once after an identity check, with copy and "you won't see this again", then masked as its name and last four. Deleting something wide: impact, identity, type the name, then progress. A background job: scope, identity, running status, a summary of what succeeded and what failed. |
| P-19 | Actions | Every surface gets its permitted actions in priority order; disallowed ones are dropped first. A head: none, one button, two buttons, or two and a vertical ellipsis menu (one and the menu on a phone). A row: none (no Actions column), one compact button, or a quiet menu; destructive items last, in error ink. A parent's head acts on the parent only. |

Across every screen:
1. **Overlays.** The dialog for a confirmation and its reason alone; the side sheet for everything else; a bottom sheet
   only for a compact picker on a narrow phone.
2. **Filters** always open in a side sheet from the Filters button, never as inline dropdowns; inside, a record is a
   searchable picker, dates are From and To with presets, single choices are radios.
3. **Cards** are the design system's flat surfaces from one family; a shadow only for what floats; never a card styled
   by hand.
4. **Type and colour** follow [DSN-11](#dsn-11--four-sizes-each-with-one-job).
5. **Forms** have four contexts (a page, a side sheet, a dialog, an inline settings editor), peers share one field
   height, and every footer orders Cancel, then the action.
6. **Actions** follow P-19: at most one primary per region or overlay; navigation is always a link.
7. **Identifiers** are copyable with the design system's copy control; secrets show as name and last four.
8. **Status** reads from one tone map ([DSN-31](#dsn-31--a-status-is-the-design-systems-tag)).
9. **Feedback** climbs a ladder: a badge for a steady state, an inline notice for guidance and outcomes, a toast only to
   confirm a utility action that doesn't navigate, a region state for a region.
10. **Money** uses the design system's amount display: tabular figures, never wrapping, signed tones, right-aligned in
    tables.
11. **Marks** lead rows: a customer's kind, a person's avatar, a currency's badge, a direction's indicator, a task's
    glyph.
12. **Navigation**: the way back is the design system's back link; tabs are its tabs, at most four in one row; steps are
    its step progress.
13. **Emails** use the one email layout.

**Why.** The same job (a listing, a record, an approval) drawn differently in each area has to be learned again in each.
One catalogue makes the next screen familiar before it's opened.

**Checked by.** `pnpm standards:check` (patterns: every pattern is mapped or marked not used, every component it names
exists, every exception comment cites a departure), review.

## DSN-22 · Forms draw the decision

**Rule.**
- A form groups what the person decides the way they decide it, even where the source stores it flat; each record sits
  in one group only; what decides the rest comes first.
- A form is as rich as the work: never a questionnaire of one field per step where the decision is several fields seen
  together.
- Where the source takes one change per request, the person picks the one record first, sets only its terms, and
  reviews the whole after: nothing offered then disabled.
- An order is set by placing an item in its line, or swapping neighbours, never by typing a priority number.
- Ending a record is offered inside its change, in the person's words, never as a bare menu item.
- A flow tells its story in steps the person can follow; a click count is a guide, never the measure.
- Where it opens: a confirmation and its reason in a dialog; a form of several fields on one thing in a side sheet; a
  form of many parts on its own page, one column at the design system's form width, sections in a card, ruled between.

**Why.** One question per step hides the trade-offs a decision turns on, and a form shaped by how the source stores it
makes the person translate.

**Checked by.** review, the standing critic.

## DSN-23 · Sending for approval opens one dialog

**Applies when** changes need a second person's approval
([SEC-5](09-security.md#sec-5--approvals-belong-to-the-source-of-truth)).

**Rule.** Sending anything for approval opens the design system's dialog: what's approved, in words, before and after;
what holds until it's decided; the reason; Send for approval. Never a reason field and a Send button on the page. A
page that reviews a change keeps its side column for trying the change out, never for sending it. Who decides is named
by the permission.

**Checked by.** review.

## DSN-24 · Files open in the file preview

**Applies when** people open files the app shows.

**Rule.** Every file opens in the file preview (P-15), a modal over the page: never drawn across a column, in a new tab
or as a download. It zooms (buttons, keys, a pinch, a modifier with the wheel), moves a zoomed page and holds it inside
the stage, turns a quarter at a time and goes full screen; Previous and Next step across the page's files, and the
page's own words about the file read beside it.

**Checked by.** review.

## DSN-25 · A page's head holds its title, its count and its actions

**Rule.**
- A page's head holds a fixed title, the way back where there is one, what the source counts beside the title, and its
  actions: tools secondary, the main action primary with its icon.
- Never in the head: a line about one record (who's next, how late), a record's amount (it leads the record's overview
  card), the record's identity (it opens the body), or an action that opens a record the person didn't choose ("Review
  the oldest"). The rows, in their order, are the way in.
- After a decision: the way back and Next, named the same way in every area.

**Why.** A head that changes with the records under it can't be scanned. An action that opens whichever record is oldest
takes the choice of work away from the person.

**Checked by.** review.

## DSN-26 · Nothing floats over the content

**Rule.** From 768 px wide, a page's actions sit in its flow, at the head or at the end of what they act on. Under
768 px, a step's main actions may sit in the design system's foot bar, edge to edge at the screen's foot, never floating
above the content.

**Checked by.** review.

## DSN-27 · A form opens with the caret in its first field

**Rule.**
- A form opens with the caret in the field the person types first (its `autofocus`, without scrolling the page), or
  the first still empty.
- A send with a field empty or wrong, and a refusal after a field was checked, put the caret back in the field to fix.
- Not where nothing is typed first (a choice of ways, a confirmation), and never a listing's search or filters.
- Every password field is the design system's password input, with its Show password and Hide password toggle, hidden
  again on send.

**Why.** A form with nothing focused costs a click every time it opens, and one that fails without moving to the field
sends the person looking for it. A password nobody can check as they type is often typed wrong.

**Checked by.** review, the standing critic.

## DSN-28 · A listing narrows by tabs, search and filters

**Rule.**
- **Tabs are the stages of the work.** All first, then the stages (to review, waiting, done). **At most four tabs, All
  included**: a list with more keeps the three still to happen or that went wrong, and the rest go in its Status filter.
  A list with no stages has tabs for what the source splits it by. A lone All isn't tabs. Where a card's tabs are its
  lists, the tabs are its title, each with its count.
- **Everything else that narrows is a filter**: why it's here, who has it, when, its kind. Every narrowing choice, a
  day included, is in the Filters sheet; the toolbar holds the tabs, the search and Filters alone, never a view switch
  that repeats a tab or a filter.
- **Typed whole values** (an ID, an email, a reference) are fields at the top of the Filters sheet and match the whole
  value; never a hint of how the source matches.
- **A listing carries only what the item stores**: a column, filter or sort is something the source can index on the
  item, never what's only known by reading inside it. A filter's choices are a closed set the source defines, never a
  list typed into the screen.
- **One row per item, one value per column**: never stacked figures or an explanation in a cell; every column of a
  table with Actions has a width. A cell cut short ends in an ellipsis and shows whole on hover and on the record.
- A tab or filter chosen stays in the page's address; a link into a listing from elsewhere opens it with its filter
  applied as a chip.
- Nothing sits between the tabs and the table: no description line, no notice explaining the tab. A control that
  belongs to the tab shown (adding, choosing a view) sits at the end of the tab row, never in a row of its own.
- **A listing of work covers the whole lifecycle**, not only the exceptions: what passed or was decided is a stage of
  its own, opens the same record with its evidence, and can be reviewed and reopened. All reads every stage alike: the
  same columns for every row, the stage and when it last changed, never a sentence assembled from inside each item.

**Why.** Tabs that also do a filter's job leave two controls competing over one list. Past four tabs people stop reading
them, and figures stacked in one cell can't be compared down a column.

**Checked by.** review, the standing critic.

## DSN-29 · Every region says where it stands

**Rule.**
- Every region has its states, drawn and in a story: loading (in its own shape, holding its rows), empty (what comes
  next), nothing matched (what was searched, the way back), failed (said once, with Try again, the tabs and filters
  kept), not permitted (with a way home).
- A part that failed inside a page is centred where its answer would be, the rest drawn as the source answered.
- A value the source didn't send shows "—" in the quiet tone, never a value that looks real. What the source doesn't
  report yet says so in words.
- A finished batch with failures leads with what failed ("1 of 23 rows failed"), never a red progress bar.

**Checked by.** review.

## DSN-30 · Only the actions allowed are shown, and each says who acts

**Rule.**
- An action not allowed is left out, never shown greyed. When none is allowed, one line in their place says why.
- **An action says who acts**: asking the customer to change something and changing it yourself never share a label or
  a flow.
- **One action per meaning**: two buttons never do the same thing.
- **Every change the source takes has a way in, the first one included.** Before handing over, list what the source
  lets people do to what the screen shows (make one, change it, end it) and point to the control for each. Making one
  starts where people look for it, the listing, even when there's nothing yet to open.
- A row opens its record; the Actions cell holds only the work done from the list, never an Open that repeats the row.

**Why.** A greyed button shows that something exists without saying why it can't be used, so people keep trying it. Two
buttons that seem to mean the same thing make them guess.

**Checked by.** review.

## DSN-31 · A status is the design system's tag

**Rule.**
- A state, status or severity in a column or a summary is the design system's tag, its tone from one map shared by the
  whole app; in a sentence or a title it stays a word.
- A record says its status once, in its status strip or banner, never as a tag beside it too.
- A status's reason is said in words where the status is explained: the banner's who, when and why, and the history's
  entry. Never only in a tooltip, and never a list of reasons under the tag. A status cell holds the tag alone.
- Only a state that asks for something, or isn't plain from its word, carries its meaning on hover.

**Checked by.** review.

## DSN-32 · A screen keeps to its subject

**Rule.**
- A screen shows what it's about and nothing from another feature; what belongs elsewhere is reached from there, not
  repeated.
- One kind of information has one presentation: one page in fixed sections, one panel for any item in it, the same
  sections in the same order on every item, each saying when it's empty. What varies is decided by the data's kind,
  never by which item it is, so a new kind needs no new screen.
- What people call one thing is one list, under that name, even where the source keeps it in two places.
- A page sits in an area someone works in; work one team mainly does has its own workspace, and other records show only
  a read-only summary of it with a link in.
- The same thing has one name on every record and every page.

**Why.** Three ways to view one kind of record are three things to learn and three to fix. What isn't about the screen's
subject competes with what is.

**Checked by.** review.

## DSN-33 · Results appear as they're typed

**Rule.**
- Rates, quotes and worked examples are computed and shown while the person types, debounced; never a button whose only
  job is to reveal a result. A result is kept fresh.
- The browser checks what the browser can see: a file's type, size, columns, row count and ragged rows before it's
  sent; the server checks again. A rule that needs the server's data stays on the server.
- When something changes, show the current value and what the new one comes to.
- An uploaded file is worked on, not only judged: a row corrected, rows removed and put back; the approver sees what was
  changed.

**Why.** A button whose only job is to show a result adds a step before something the person has already asked for. A
file refused after it's uploaded could have been refused before.

**Checked by.** review.

## DSN-34 · The sign-in page holds the sign-in only

**Rule.** The sign-in page and every signed-out step (the second step, a reset, an invitation, a refusal) are drawn in
the frame like every page, one card, one step at a time, and hold the sign-in and nothing else: no pause control, no
extra links, no feature. Imagery behind it, if any, loops without a control of its own.

**Why.** Someone signing in has one job. Every other control on that page is one more thing to read, to secure and to
get wrong before they're in.

**Checked by.** review.

## DSN-35 · Layout is a foundation

**Rule.**
- No layout exists until a design needs it: a page uses the shell and the patterns; a new layout is added to its layer
  when a design first needs it, never ahead of it.
- Foundations (tokens, type, theme roles, motion, layout) bind to no part: they set words and forms only, so the parts
  above them can change without the foundations changing.

**Why.** A layout built ahead of any design is redrawn when the design comes, and a foundation tied to a part moves
every time the part does.

**Checked by.** review.
