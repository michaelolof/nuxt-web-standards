# Decisions

Why the standard is shaped the way it is, and what became of any rule that was withdrawn. A rule's own reason is its
**Why**, in its chapter.

## How it's shaped

- **It names no project.** A rule, its reason and its example hold for a reader who has never seen the project a
  correction came from ([ADO-9](20-adoption.md#ado-9--a-rule-that-holds-for-every-project-changes-here)). A project's
  own rules, with its owner's words, stay in its `AGENTS.md`
  ([ADO-5](20-adoption.md#ado-5--the-projects-own-rules-sit-in-agentsmd)).
- **What differs between projects is one config file**, never a blank in a rule. The rules stay word for word the same in
  every project, so a hash can say whether a copy has drifted
  ([ADO-3](20-adoption.md#ado-3--never-edit-standards), [ADO-4](20-adoption.md#ado-4--the-projects-facts-are-one-config-file)).
- **A pinned copy in the project, not a package.** Everyone, agents included, reads the rules where the code is, at the
  version the project is on, and nothing the app imports at runtime comes from here.
- **Some rules say Applies when.** A rule that holds only for one shape of project (a server that forwards to an
  upstream, a mock of it, changes a second person approves) says so at its chapter's head or on the rule, so the rest of
  the standard holds for every project.
- **Checks ship with the rules.** A rule that can be measured has a lint rule or a check here, with its tests. The rest
  say "review".
- **OpenDesign is required, with one exception.** A design runs on the whole harness or not at all
  ([DPR-1](15-design-process.md#dpr-1--design-runs-on-the-harness-or-not-at-all)). The exception is a machine without it,
  and only for a project that already has the layouts and parts the design reuses.
- **Setup never overwrites, and never rewrites `nuxt.config.ts`.** It's the project's own code, in any shape, so setup
  says what it lacks and the check holds it ([ADO-6](20-adoption.md#ado-6--setup-writes-the-wiring-and-never-overwrites)).
- **The design chapters give the method, never a value or a product's look.** How to build a design system is chapters
  10 to 13, in the order the work is done; how to design screens from it is 14 and 15. No colour, size, face, duration,
  screen layout or pattern is the standard's: each comes from the project's brief and principles, by the method its
  foundation gives, and is proven by a check or a Storybook page. A product's own design decisions belong in its system
  and its `AGENTS.md`.
- **Tokens are in the W3C Design Tokens format (2025.10) with its resolver module.** An open format is what lets the
  CSS, the docs, the checks and any design tool read one source, and lets a project change tools without retyping its
  system. Modes are the resolver's modifiers, so a new theme, density or brand is files and a config line, never a
  change to a part ([SYS-9](10-design-system.md#sys-9--a-mode-is-a-modifier-and-every-mode-is-whole)).
- **Three tiers, with the tier in the name.** A primitive's custom property keeps `primitive`, so a style that reaches
  past the semantic layer is seen in review and refused by the lint. Composites must point their colours at the tier
  below; their other parts may be written in place, so a shadow's offsets don't each need a primitive.
- **The CSS redeclares what follows from a mode.** A custom property that refers to another is computed where it's
  declared, so a mode's block on a region sets the tokens it changes and every token that refers to them. That is what
  lets a mode apply to part of a page.
- **Contrast is computed from the tokens, not the screen.** Every listed pair in every combination of the modes that
  change colour, each colour space converted to sRGB, so a failing pair is found before any screen draws it.
- **Pixel-perfect means three proofs, in one pinned image.** What the browser computes against the tokens, the build
  over its design, and baselines with no differing pixel, captured in the Playwright image pinned to the project's
  Playwright so the pixels are the same wherever the gate runs
  ([VIS-1](13-visual-verification.md#vis-1--pixel-perfect-is-measured)).
- **Storybook draws the page the app draws.** One base stylesheet sets the page's defaults from the tokens, and the
  check holds Storybook's preview to the stylesheets `nuxt.config.ts` loads, in its order
  ([FND-31](11-foundations.md#fnd-31--the-base-stylesheet-starts-every-page-from-the-tokens)). A story on other
  stylesheets would pass the visual gate on a page nobody ships.
- **The starting files pass the standard's own gate.** What `pnpm tokens:init` and setup write is linted, typechecked
  and built in a project before a version ships, so a project's first `pnpm gate:fast` fails only on what it has still
  to decide.
- **`DESIGN.md` is generated, and OpenDesign reads it one way.** OpenDesign designs from a design system's `DESIGN.md`
  and its tokens stylesheet, so the system's page is written in OpenDesign's form. It's generated from the token source
  and the records rather than written, because a second place a value is typed is a second value; and the sync is one
  way, because a value decided in a design tool and copied back is a value no check saw. A slot OpenDesign needs that no
  token fills is refused, not guessed, so a design there never starts from OpenDesign's defaults.
- **A check covers what changed; the whole suite is the owner's call.** Running every story for one change makes each
  round as slow as the largest, and teaches a session to skip the check. Scope comes from git (what changed since a
  base) and from the last round (what failed, and what changed since), so a re-check can only be smaller. The cost is
  that a token change's reach into a screen no change touched is found only by a full run: the release audit
  ([SYS-17](10-design-system.md#sys-17--consistency-is-audited-not-assumed)) asks the owner for one, and a change to a
  foundation's inputs already widens the scope to the foundation pages.
- **Build every item before checking any.** Checking after each item multiplies the rounds by the items and re-checks
  the same surface each time. Building all first and fixing every finding in one pass means each round of checks is
  over less than the last. The tools hold the narrowing (each records its rounds in `temp/checks/`). They hold the
  order of work through a work list (`pnpm work`): the N items are listed first and marked as each is built, and every
  check and hand-over waits until all are. No tool can see whether an item is really built, so "built" is the
  session's word: the list makes a check run early a false claim rather than an accident, and review catches the
  claim. Dropping a list takes a reason, so giving up the order is never silent.
- **Throwaway output has one folder.** A screenshot left in a tracked folder is committed by the next `git add`, and a
  folder of them hides the change that matters in review. One ignored `temp/` at the root, a hook that refuses a write
  elsewhere and a check that finds one tracked make the place the only place.
- **Adopting a system is still allowed.** A project that adopts one keeps its copy and the roles over it
  ([SYS-4](10-design-system.md#sys-4--one-design-system-built-or-adopted)); `designSystem.origin` says which, and
  defaults to adopted so a project on 0.1.0 reads the same.
- **Research is asked for, never required.** Most work doesn't need a council, and a required layer would hold every
  change hostage to it, so research runs only when the owner asks ([RES-1](21-research.md#res-1--research-is-the-owners-to-ask-for)).
  It reads no code, so what exists can't anchor it, and it needs no design harness, because it makes documentation,
  not screens. Its council is set up as in [Two models, one bar](https://oteseki.substack.com/p/two-models-one-bar):
  sides split between two models, each seat checked blind by the model that didn't sit it, and every disagreement
  settled by a test rather than a vote.

## Withdrawn rules

0.2.0 split 0.1.0's design chapter into the design system's chapters and a shorter design chapter, and withdrew the
rules that set one product's design decisions rather than a method. Where an old rule went:

| 0.1.0 | Became |
| --- | --- |
| DSN-1 · One design rulebook | [DSN-1](14-design.md#dsn-1--one-design-rulebook) |
| DSN-2 · One design system, copied in, never edited | [SYS-4](10-design-system.md#sys-4--one-design-system-built-or-adopted), as the adopted way |
| DSN-3 · Designs live in the app as stories | [DSN-3](14-design.md#dsn-3--designs-live-in-the-app-as-stories) |
| DSN-4 · Design exactly what was asked | [DSN-2](14-design.md#dsn-2--design-exactly-what-was-asked) |
| DSN-5 · A screen starts from the design system's nearest | [DSN-4](14-design.md#dsn-4--a-screen-starts-from-the-systems-nearest) |
| DSN-6 · A design sets the look, never the code | [DSN-5](14-design.md#dsn-5--a-design-sets-the-look-never-the-code) |
| DSN-7 · Styles are scoped SCSS on the design system's tokens | [SYS-10](10-design-system.md#sys-10--styles-read-tokens-never-values) |
| DSN-8 · The frame's colours are one file of roles | [SYS-4](10-design-system.md#sys-4--one-design-system-built-or-adopted), for an adopted system |
| DSN-9 · A composite has one implementation | [DSN-6](14-design.md#dsn-6--a-composite-has-one-implementation) |
| DSN-10 · A flow finishes in its own screens | Withdrawn: one product's navigation |
| DSN-11 · Four sizes, each with one job | [FND-8](11-foundations.md#fnd-8--the-type-scale-is-built-from-its-jobs) and [FND-9](11-foundations.md#fnd-9--the-type-scale-is-closed): the scale is built from the project's jobs, its sizes its own |
| DSN-12 · Both themes read | [DSN-14](14-design.md#dsn-14--every-screen-reads-in-every-mode-and-width), for every mode |
| DSN-13 · Accessibility is a design input | [DSN-11](14-design.md#dsn-11--accessibility-is-a-design-input) |
| DSN-14 · Screens people work in | [DSN-9](14-design.md#dsn-9--a-screen-holds-to-the-projects-principles): the project's own principles |
| DSN-15 · Interface copy | [DSN-12](14-design.md#dsn-12--interface-copy-speaks-in-the-systems-voice) and [FND-28](11-foundations.md#fnd-28--the-voice-and-its-words-are-written-down) |
| DSN-16 · A way to another page is a link | [DSN-13](14-design.md#dsn-13--a-way-to-another-page-is-a-link-an-action-is-a-button) |
| DSN-17 · The journey comes first | [DSN-7](14-design.md#dsn-7--the-journey-comes-first) |
| DSN-18 · A redesign changes the experience, never what can be done | [DSN-8](14-design.md#dsn-8--a-redesign-changes-the-experience-never-what-can-be-done) |
| DSN-19 · Emails are designed like screens | [PRT-12](12-parts-and-patterns.md#prt-12--every-surface-the-product-sends-uses-the-system) |
| DSN-20 · A field fits its data | [PRT-6](12-parts-and-patterns.md#prt-6--each-kind-of-data-has-its-input) |
| DSN-21 · The pattern catalogue | [PRT-10](12-parts-and-patterns.md#prt-10--patterns-are-the-projects-own-in-one-catalogue) and [DSN-15](14-design.md#dsn-15--screens-are-put-together-from-the-catalogue): the catalogue is the project's own; the nineteen patterns P-01 to P-19 are withdrawn |
| DSN-22 · Forms draw the decision | [PRT-7](12-parts-and-patterns.md#prt-7--a-form-has-one-anatomy), as anatomy; the rest withdrawn as one product's forms |
| DSN-23 · Sending for approval opens one dialog | Withdrawn: one product's flow |
| DSN-24 · Files open in the file preview | Withdrawn: one product's part |
| DSN-25 · A page's head holds its title, its count and its actions | Withdrawn: one product's layout |
| DSN-26 · Nothing floats over the content | Withdrawn: one product's layout |
| DSN-27 · A form opens with the caret in its first field | [PRT-7](12-parts-and-patterns.md#prt-7--a-form-has-one-anatomy), as anatomy; the rest withdrawn |
| DSN-28 · A listing narrows by tabs, search and filters | Withdrawn: one product's listing |
| DSN-29 · Every region says where it stands | [DSN-10](14-design.md#dsn-10--every-region-says-where-it-stands) |
| DSN-30 · Only the actions allowed are shown, and each says who acts | Withdrawn: one product's permissions |
| DSN-31 · A status is the design system's tag | Withdrawn; [FND-5](11-foundations.md#fnd-5--colour-is-never-the-only-signal) holds what was general in it |
| DSN-32 · A screen keeps to its subject | Withdrawn: one product's scope |
| DSN-33 · Results appear as they're typed | Withdrawn: one product's search |
| DSN-34 · The sign-in page holds the sign-in only | Withdrawn: one product's door |
| DSN-35 · Layout is a foundation | [FND-14](11-foundations.md#fnd-14--layout-is-a-foundation-built-when-a-design-needs-it) |

The chapters after the design chapter were renumbered: 0.1.0's 11 to 16 are now 15 to 20, their rule IDs unchanged.
