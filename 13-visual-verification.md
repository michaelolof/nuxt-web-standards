# 13 · Visual verification

How the system is proven pixel-true, and kept so: what the browser computes measured against the tokens, the build
laid over its design, and every part, pattern and shell story held to a screenshot baseline in every mode and width,
taken where the gate runs. Looking is still required ([DPR-10](15-design-process.md#dpr-10--look-at-it-yourself-at-every-width-and-mode));
these are what looking misses.

The widths are `design.widths` in `standards.config.mjs`, and the modes the resolver's modifiers
([SYS-9](10-design-system.md#sys-9--a-mode-is-a-modifier-and-every-mode-is-whole)).

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| VIS-1 | Pixel-perfect is measured: each part, pattern and shell renders its spec's tokens exactly, at every width and in every mode, and the same pixels on every run; three proofs hold it. | `pnpm audit:stories`, `pnpm test:visual`, review |
| VIS-2 | What the browser computes is checked against the tokens: every text's size on the scale, every space on the base unit, every target at its size, measured in the story audit. | `pnpm audit:stories` |
| VIS-3 | A part or screen with a design reference is laid over it at the same width and mode; what differs is a defect or a recorded departure, and the overlay is in the review note. | review |
| VIS-4 | A story renders the same on every run: its fonts loaded, motion off, the caret hidden, its time from the clock, its data fixed, nothing loading when it's captured. | `pnpm test:visual` (a second run matches), review |
| VIS-5 | Every Foundations, UI, Patterns and Shell story has a baseline for each mode's contexts at each width; a run compares the stories of what changed, with no pixel allowed to differ. | `pnpm test:visual` |
| VIS-6 | Baselines are made where the gate runs them: in the Playwright image pinned to the project's Playwright version, never on a workstation's own browser. | `pnpm test:visual`, CI, review |
| VIS-7 | A changed baseline is a design change: updated on purpose in the change that changes the look, its diff reviewed, never updated to make the gate pass. | review |
| VIS-8 | The visual gate runs on every change over the stories it touched, in `pnpm gate` and CI, on the built Storybook; every story only when the owner says so; a failure's report holds the expected, actual and diff images. | `pnpm gate`, CI |

---

## VIS-1 · Pixel-perfect is measured

**Rule.**
- A part, pattern or shell component is pixel-perfect when it renders its spec
  ([PRT-2](12-parts-and-patterns.md#prt-2--a-part-is-specified-before-it-is-built)) exactly: every size, space, type
  metric, colour, radius, border and shadow the spec names, as the tokens it names, at every width and in every mode,
  and the same pixels on every run.
- Three proofs hold it, and a part passes all three before screens use it
  ([PRT-9](12-parts-and-patterns.md#prt-9--a-part-is-done-when-its-checklist-is)):
  1. **What the browser computes** matches the tokens ([VIS-2](#vis-2--what-the-browser-computes-is-checked-against-the-tokens)).
  2. **It matches its design**, laid over it ([VIS-3](#vis-3--the-build-is-laid-over-its-design)).
  3. **It doesn't change by accident**: its baselines ([VIS-5](#vis-5--every-part-pattern-and-shell-story-has-its-baselines)).
- Looking still comes first and last ([DPR-10](15-design-process.md#dpr-10--look-at-it-yourself-at-every-width-and-mode)):
  the proofs find what eyes miss, never replace them.

**Why.** "Pixel-perfect" checked by eye means close enough on the reviewer's screen on the day. Measured, it means the
same thing for every part, and stays true after the review.

**Checked by.** `pnpm audit:stories`, `pnpm test:visual`, review.

## VIS-2 · What the browser computes is checked against the tokens

**Rule.**
- The story audit (`pnpm audit:stories --filter <stories>`) reads the generated tokens and measures every element
  each story draws, at every width and mode it opens, and reports:
  - **type off the scale:** text whose computed font size and line height aren't one of the typography tokens';
  - **space off the grid:** a padding, margin or gap that isn't a space token's value or a multiple of the base unit;
  - **small targets:** a link, button or control whose box is under the size foundation's minimum target
    ([FND-12](11-foundations.md#fnd-12--sizes-are-tokens-controls-targets-and-icons));
  - and, as it always has, overflow, axe-core's violations, errors and failed requests.
- A finding is fixed in the layer that owns it ([CMP-7](04-layers.md#cmp-7--screens-hold-business-logic-only)), or is
  a recorded departure.

**Why.** Lint sees the values a style writes; the browser sees what they come to after the cascade, a parent's
padding and an inherited font. Measuring the computed result catches what a correct-looking stylesheet still gets
wrong.

**Checked by.** `pnpm audit:stories`.

## VIS-3 · The build is laid over its design

**Rule.**
- Where a part or screen has a design reference (an OpenDesign artifact, an exported frame), its story is captured at
  the reference's width and mode, and the two are compared:
  - **as an overlay:** the reference over the story at half opacity, or in difference blend, where every pixel that
    differs shows;
  - **or as a comparison:** the reference saved as the expected image of a Playwright screenshot assertion, so its diff
    image marks each difference.
- Every difference is either fixed, or a departure recorded with its reason ([DSN-4](14-design.md#dsn-4--a-screen-starts-from-the-systems-nearest)).
  Differences that come only from the reference's own rendering (its font smoothing, a rounded measurement) are named
  as such in the review note.
- The overlay or diff image is in the design's review note
  ([DPR-16](15-design-process.md#dpr-16--a-designs-note-says-why-each-choice-won)).

**Why.** A build compared with its design side by side looks right while being three pixels off everywhere. Laid over
it, the three pixels show at once, and are decided rather than missed.

**Example.** The order summary's reference is captured at 1024 wide in light. In difference blend the totals column
shows a four-pixel shift: the table's cell padding read the default space token instead of the compact one. The
padding is fixed, and the overlay goes dark.

**Checked by.** review.

## VIS-4 · A story renders the same on every run

**Rule.** A story captured for a baseline is deterministic:
- **fonts:** captured only after `document.fonts.ready`, every face self-hosted, and every family led by one, never by
  a system font ([FND-7](11-foundations.md#fnd-7--fonts-load-without-faking-or-shifting));
- **motion:** the reduced-motion context, and Playwright's `animations: "disabled"`, so nothing is caught mid-move;
- **the caret:** hidden;
- **time:** from the app's clock, which a story sets ([CMP-15](04-layers.md#cmp-15--show-what-the-source-sent-or-nothing));
- **data:** from the story's arguments or the mock's fixed dataset, never a live or random value;
- **loading:** nothing still loading; images loaded, network quiet.
- A story that can't be made deterministic is tagged `visual:skip`, with why in its docs, and is looked at instead.

**Why.** A baseline that differs between two runs of the same code fails for no reason, and a gate that fails for no
reason is soon ignored. Determinism is what lets a failure mean something changed.

**Checked by.** `pnpm test:visual` (a second run against the new baselines matches: a round that made or moved
baselines leaves its stories open to that one run), review.

## VIS-5 · Every part, pattern and shell story has its baselines

**Rule.**
- Every story whose title starts with one of `design.visual.sections` (`Foundations`, `UI`, `Patterns`, `Shell` by
  default) has a baseline in `tests/visual/baselines/` for each context of each mode, one mode changed at a time, at
  each of `design.widths`, made when the story is made.
- A run compares **the stories of what changed** ([IMP-18](17-implementation-and-audits.md#imp-18--test-and-audit-only-what-you-changed)),
  taken from the built Storybook: `pnpm test:visual --changed` (what the work changed, or since a git ref) or
  `--filter <stories>`. Every story only on the owner's words, `--all --because "<their words>"`. After a round, a
  re-check compares only what failed and what changed since
  ([IMP-8](17-implementation-and-audits.md#imp-8--build-every-item-then-check-what-changed-and-narrow)).
- The comparison allows no differing pixel (`maxDiffPixels: 0`), at Playwright's default colour threshold.
- Screens are added to the sections where their stories are deterministic ([VIS-4](#vis-4--a-story-renders-the-same-on-every-run)).
- The baselines are committed with the change that makes them.

**Why.** A baseline for every story is what lets any of them be compared when it changes, or all of them when the owner
asks. Comparing only what changed keeps each run proportional to the work and its failures about that work.

**Checked by.** `pnpm test:visual`.

## VIS-6 · Baselines are made where the gate runs them

**Rule.**
- Baselines are captured and compared in the Playwright Docker image pinned to the project's `@playwright/test`
  version (`mcr.microsoft.com/playwright:v<version>-noble`), the same image CI runs, never with a workstation's own
  browser and system: fonts, antialiasing and colour profiles differ between systems.
- Making or updating baselines on a workstation runs the same image: `pnpm test:visual --changed --update-snapshots`
  (or `--filter <stories>`) starts it in Docker for the stories of what changed, and refuses when Docker isn't running.
- The image's version moves with `@playwright/test`'s, and moving it is a change that updates every baseline, so it's
  made only on the owner's words (`--all --because "<their words>" --update-snapshots`) and reviewed as one
  ([VIS-7](#vis-7--a-changed-baseline-is-a-reviewed-design-change)).

**Why.** The same page renders a pixel differently on two systems, and a baseline from one fails on the other for no
reason anyone can fix. One pinned image makes the pixels the same wherever the gate runs.

**Checked by.** `pnpm test:visual`, CI, review.

## VIS-7 · A changed baseline is a reviewed design change

**Rule.**
- Baselines change only in the change that means to change the look, by running the gate with `--update-snapshots`
  in the pinned image, and the change says which baselines moved and why.
- The review looks at each moved baseline's before, after and diff, and checks each was meant. A baseline that moved
  and wasn't meant is a defect in the change.
- A baseline is never updated to make a failing gate pass. A design change that moves no baseline didn't change what
  it says it did.

**Why.** A gate whose baselines are updated whenever it fails proves nothing. Reviewing every moved baseline is what
makes each visible change one someone decided.

**Checked by.** review.

## VIS-8 · The visual gate runs on what each change touched

**Rule.**
- `pnpm gate` builds Storybook and runs `pnpm test:visual --changed` on the build, served locally on the folder's visual
  port: the stories the work changed. CI runs the same in the pinned image on every pull request and push, comparing
  the stories the change touched since the branch it targets ([AGT-4](19-agents.md#agt-4--git-hooks-and-ci)).
- Every story is compared only when the owner says so: locally with `--all --because "<their words>"`, in CI by
  starting the gate by hand with "every story" and their words.
- A failure's report holds, for each story that differs, the expected, actual and diff images, in `temp/visual/`
  ([LAY-17](01-project-layout.md#lay-17--throwaway-output-goes-in-temp)); CI keeps it as an artifact.

**Why.** A visual change found weeks later has a dozen changes on top of it, and finding the one that moved the pixels
is the work. Run on every change, the change that moved them is the one that fails.

**Checked by.** `pnpm gate`, CI.
