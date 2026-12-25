# 15 · Design process

How a design is made, looked at, critiqued and handed over: on one harness (OpenDesign, its craft rules, Storybook and
the standing critic), as stories of the app's own components, looked at by the author at every width and theme, and
critiqued by a session that didn't make it. What a screen must be is [14 · Design](14-design.md); the audits that
measure it are [17 · Implementation and audits](17-implementation-and-audits.md).

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| DPR-1 | A design is made on the harness or not at all: a design change waits until OpenDesign answered, `pnpm design:harness open` passed and the craft rules were read whole; a hand-over waits until the stories were looked at, audited, gated and critiqued. | the design guard hook, `pnpm test` (harness tests) |
| DPR-2 | OpenDesign and Playwright are the project's two MCP servers, enabled in every folder a session can start in; a session without them reloads before it designs. | `pnpm standards:check` (agents) |
| DPR-3 | A design goes journey first, then model, draw, look, audit and present, without stopping; what's unclear is written down as an assumption and the work carries on; questions come in one list at the end. | review |
| DPR-4 | Storybook is the design's source and its documentation: every part, pattern and screen is a story, with an inventory of the parts and an About page per area. | `pnpm standards:check` (story titles), review |
| DPR-5 | A part is shown Component › Variant › State: a story file per component, a story per variant, and its states inside it. | `pnpm standards:check` (story titles), review |
| DPR-6 | A story reads the mock live, through the app's own server, as the person looking; it answers none of the source's data itself, and a call the mock doesn't answer says so. | review |
| DPR-7 | A screen's state is reached as a person reaches it, or drawn by its story's arguments: no frame scenarios and no mock-only switch. | review |
| DPR-8 | A story opens at its state and waits for the reviewer: a screen story never plays by itself, and the stories follow the person's order. | review |
| DPR-9 | A story is reviewable without its source: titled in words by its folder, drawn by the app's own components, responsive, deterministic, and every control works. | `pnpm standards:check` (story titles), review |
| DPR-10 | Look at it yourself before handing over, at every width in `design.widths` and in every mode, and measure what looking misses: every cell's widest content, the widths either side of each breakpoint. | `pnpm design:harness look`, the design guard |
| DPR-11 | One standing critic, started once, critiques each design's jobs once they are built: one walk per job, then re-checks of only what the fixes changed, in rounds that narrow; one pass at the plan's close within 30 minutes; it judges the stories, never the code. | the critique tool's checks, the hooks |
| DPR-12 | A correction made once holds everywhere: it becomes a lesson with its rule and, where it can be measured, a check; every session hears the lessons in force. | `pnpm critique:lesson`, the session-start and after-edit hooks |
| DPR-13 | A restructure changes nothing anyone sees: every screen and story draws and behaves as before, or the step goes to the owner first. | review |
| DPR-14 | A design promoted to the app is corrected in the app: its components live in their feature, and every later correction is made there and looked at in the app. | review |
| DPR-15 | Explorations are quick tests in a section of their own, which nothing imports; they never change the standard or an approved screen. | ESLint, review |
| DPR-16 | A design's review note says why each choice won and what lost, lists its departures and its assumptions, and is checked by a second reviewer who hasn't read the author's answers. | review |

---

## DPR-1 · Design runs on the harness, or not at all

**Rule.**
- Every design (a screen, a part, a story, a style, a design plan, a design review) is made on one harness:
  **OpenDesign** (its skills, design systems and craft rules), **Storybook** (the design's source, DPR-4),
  **Playwright** (looking at each story in its frame) and the **standing critic** (DPR-11). Nothing in it is optional,
  and none of it is the owner's to start or choose.
- **Before a change to a design**, in the session's context since it was last compacted:
  1. OpenDesign answered through its own MCP tools (`get_active_context`, `list_skills`);
  2. `pnpm design:harness open` passed (OpenDesign answers, Storybook answers, the craft rules are there);
  3. each craft rule it lists was read whole: typography, typography hierarchy, colour, state coverage, laws of UX and
     the accessibility baseline for every design; form validation for a form; animation discipline for motion.
- **Before a hand-over** (a completion document, Requires approval, the critic's close), since the last design change:
  `pnpm design:harness look` passed on every changed story and every image it drew was opened; `pnpm audit:stories
  --filter` passed; `pnpm gate:fast` passed; and the plan was given to the critic.
- A step counts only when it ran and kept its exit status: nothing after it (`| tail`, `; echo`, `|| true`) may hide a
  failure. Compaction closes the harness: open it and read the craft rules again before the next change.
- In production design, OpenDesign is read, never run. Its write and generation tools are unlocked only for an
  exploration ([DPR-15](#dpr-15--explorations-are-quick-tests-in-their-own-section)); deleting an OpenDesign project
  is always refused.
- Where the design system and a craft rule disagree, the design system wins on the value, and the craft rule's purpose
  is met another way or the departure is written down with why.
- **The one exception.** On a machine where OpenDesign isn't installed, and only for a project that already has the
  layouts and parts the design reuses, a design goes ahead without OpenDesign's steps, from those layouts and parts, and
  is looked at, audited, gated and critiqued the same. A project with no layouts and parts to reuse installs
  OpenDesign first.
- What a change to a design is: a `.vue` in `app/features`, `app/components`, `app/pages` or `app/layouts`; a style in
  `app/assets`; anything in `design/` except its review notes and throwaway concepts; by an edit, a write or a command
  that writes.

**Why.** A step that's optional is skipped on the day it matters, and a design made without its tools looks finished
until someone opens it. The guard reads the session's own record, never what the session says it did, because the two
often differ.

**Checked by.** the design guard (`.standards/hooks/design-guard.mjs`, a `PreToolUse` hook), which refuses the call and
says what's missing; `pnpm test` (the harness's tests); the standing critic.

## DPR-2 · The harness is set up in every folder a session starts in

**Rule.**
- The project's `.mcp.json` names two servers, each started by the standard's launcher: `open-design`
  (`.standards/tools/mcp/open-design.mjs`) and `playwright` (`.standards/tools/mcp/playwright.mjs`, a pinned version,
  an isolated profile, everything it writes in `temp/playwright/`,
  [LAY-17](01-project-layout.md#lay-17--throwaway-output-goes-in-temp)).
- Every folder a session can start in (the app, each worktree, a documents folder beside it) has the same `.mcp.json`
  and lists both in `enabledMcpjsonServers` in its `.claude/settings.json`, with the same hooks.
- A session without OpenDesign's or Playwright's tools was started before they were enabled: it says so in one line,
  puts "Reload this session so the design tools load" under **Needs you**, and draws nothing until it's reloaded.

**Why.** A session started in a folder without the design tools designs without them, and nothing on the screen says so.

**Checked by.** `pnpm standards:check` (agents: `.mcp.json` names both launchers, and every folder in the config's
`sessionFolders` enables them and carries the hooks).

## DPR-3 · Journey first, then model, draw, look, audit and present, without stopping

**Rule.**
- A design goes in this order: the journey ([DSN-7](14-design.md#dsn-7--the-journey-comes-first)); the domain
  modelled; drawn as stories; looked at (DPR-10); audited; presented. A plan that designs defines the experience end to
  end before its sub-tasks ([CO-31](18-collaboration.md#co-31--a-plan-is-written-for-the-session-that-carries-it-out)).
- Asked for a flow, finish every screen of it, look and audit, then report. Where something is unclear, state your
  reading as an assumption in the review note and keep building. Questions, concerns and callouts come in **one list at
  the end**, never as check-ins along the way. A decision that's genuinely blocked is designed on the best reading and
  named.
- **Build every job, then check what changed, and narrow**
  ([IMP-8](17-implementation-and-audits.md#imp-8--build-every-item-then-check-what-changed-and-narrow), mandatory, with
  a critic or without): the jobs listed (`pnpm work start`), every job drawn one after another and marked built, then
  one look, one audit and one critique over what they changed; every finding written down as the next list and all of
  them fixed; then the re-check covers only what those fixes changed, and
  each round is smaller than the last. Never a job built and checked before the next starts, and never a check of the
  whole Storybook for one change ([IMP-18](17-implementation-and-audits.md#imp-18--test-and-audit-only-what-you-changed)).
- **Close it out.** A design's finish includes what it leaves behind: the requirements it asks for, their documents,
  the small changes outside `design/` it needs. Only a real dependency on someone else's unfinished work stays open,
  saying what it blocks.
- A clear decision in the owner's words is read back in a line, with any term mapped, and built.

**Why.** Questions asked one at a time through a design stop the work for things a written assumption could carry.
What's left open at the end is work someone else has to find.

**Checked by.** review.

## DPR-4 · Storybook is the design's source

**Rule.**
- Storybook is where a design is read and reviewed, and its documentation: every UI part, pattern, shell part and
  screen is a story, drawn by the app's own components.
- Its sections are the layers, titled from the config's `storybook.titles`: Foundations (a page per foundation,
  [SYS-11](10-design-system.md#sys-11--storybook-is-the-systems-home)), UI, Patterns, Shell, Screens (by area), and
  Explorations apart.
- An inventory page lists every part and pattern with its story, so the next author finds a part before building one
  (`pnpm inventory <words>` reads the same list from the source).
- Each area has an About page: what the area is for, its journeys, its departures.

**Why.** A design documented anywhere else is out of date at the next change. Storybook draws the components that ship.

**Checked by.** `pnpm standards:check` (story titles: every story's title starts with a configured section and matches
its folder), review.

## DPR-5 · A part is shown Component › Variant › State

**Rule.** A part's stories are one file per component (`<Part>.stories.ts`), one story per variant, and the variant's
states (default, hover, focus, disabled, loading, error, empty) drawn inside that story, side by side, never a story per
state. A screen's stories are one per state a person reaches (DPR-7).

**Why.** A story per state buries the variants: a reader goes through twelve entries to find there are three.

**Checked by.** `pnpm standards:check` (story titles), review.

## DPR-6 · A story reads the mock live

**Rule.**
- A screen's story draws the feature that ships, and its reads and writes go to Storybook's own server, which runs the
  app's server and the mock ([MCK-11](08-mocks.md#mck-11--stories-and-local-tests-use-the-mocks-data)) as they run in
  development, on a fresh copy of the seed per story.
- How Storybook's server does it (`.storybook/core/`):
  - a Vite plugin in Storybook's dev server answers the stories' calls at a path of its own, on Storybook's own port:
    no port or process of its own ([MCK-1](08-mocks.md#mck-1--the-mock-shares-the-nuxt-listener));
  - the app's server and the mock run in a worker thread of Storybook's process, loaded as the tests load them, so
    their settings and globals stay out of Storybook's own; the worker starts again when `mocks/`, `server/`, `shared/`
    or `contracts/` change;
  - its settings are set before anything reads them: `MOCK_DATASET=per-sign-in` and the mock's clock
    ([MCK-10](08-mocks.md#mck-10--the-mocks-state));
  - the unit tests that map the upstream's answers load the same edge
    ([TST-5](16-testing.md#tst-5--the-upstreams-data-is-the-mocks)): one way in for stories and tests;
  - a refusal the story draws reaches the page as the upstream's answer without the browser logging a failed load,
    which the look would count as an error.
- The story is signed in as the person looking, named by key from the seed's people (`args.person`), and answers none
  of the source's data itself: no fixture, no inline record, no stubbed answer.
- A read or a write the mock doesn't answer says so on the screen, never a made-up answer.
- **Applies when** the project has no mock: the stories read the app's own server in development, against its own
  seeded data, by the same rule.

**Why.** Stories with their own fixtures draw screens the app never shows, and go stale the day the contract changes.

**Checked by.** review, the standing critic.

## DPR-7 · A screen's state is reached as a person reaches it

**Rule.** A screen's state (a pending approval, a refusal, an empty queue) is reached by acting from the seed, as a
person would, in the story's own steps; or, for a part below the features, drawn by the story's arguments. Never a
frame-only scenario, and never a switch in the mock that only stories use
([MCK-9](08-mocks.md#mck-9--no-mock-leaks-into-the-app)).

**Checked by.** review.

## DPR-8 · A story opens at its state and waits

**Rule.** A screen story opens at its state and waits for the reviewer: it never plays a walkthrough by itself, and its
checks are the audit's, not a play function's. One slow walkthrough per flow may exist, started by the reviewer. The
stories in a folder follow the order a person meets them, the most used first.

**Why.** A story that plays itself has moved on before it can be reviewed, and stories in alphabetical order hide the
journey.

**Checked by.** review.

## DPR-9 · A story is reviewable without its source

**Rule.** A story is titled in words by its folder (`Screens/Orders/Refunds/Waiting for approval`), drawn live and
responsive by the app's own components, deterministic (the clock fixed, the seed fixed), and every control in it works:
a reviewer who never opens the code can judge it.

**Checked by.** `pnpm standards:check` (story titles), review.

## DPR-10 · Look at it yourself, at every width and mode

**Rule.**
- Look once every job is built, at the stories they changed, and after a round of fixes at the stories those fixes
  changed ([IMP-8](17-implementation-and-audits.md#imp-8--build-every-item-then-check-what-changed-and-narrow),
  [IMP-18](17-implementation-and-audits.md#imp-18--test-and-audit-only-what-you-changed)). What the look draws goes in
  `temp/look/` ([LAY-17](01-project-layout.md#lay-17--throwaway-output-goes-in-temp)).
- An audit passing isn't looking. Open each changed story in its frame and use it: `pnpm design:harness look <story>
  …` draws each at a desk width (1440×900), a phone width (375×812) and the desk width in the dark theme, records its
  errors and measures overflow at 1440, 1024 and 390; then open every image it drew, and critique it against the craft
  rules and this standard in the review note.
- Then look at the widths and modes the look doesn't draw: every other width in `design.widths` (320 included) and
  every other context of the system's modes (another density, more contrast, right-to-left), from Storybook's
  toolbar.
- Measure what the audit can't see: for each table, every column's widest content against its width; text a box cuts
  off with no ellipsis; each breakpoint the screen is affected by, just either side of it. Truncation is deliberate
  only when the whole value can still be read (on hover, by a copy control).
- Lay the design reference over the story before claiming a match
  ([VIS-3](13-visual-verification.md#vis-3--the-build-is-laid-over-its-design)).
- If the browser or Storybook isn't available, the design is unverified: say so, and don't call it ready.
- Look on the owner's Storybook through the shared browser. When it's busy, start a Storybook and a browser of your
  own ([CO-20](18-collaboration.md#co-20--hands-off-what-you-didnt-start)), never a screenshot from before or a
  reading of the code.

**Why.** Faults sit between the widths an audit measures: a tile that overflows, a cell cut off with nothing to say so.
Looking finds them.

**Checked by.** `pnpm design:harness look`, the design guard (a hand-over waits for it), review.

## DPR-11 · The standing critic

**Rule.**
- One standing critic, started once with `/critique`, critiques every design. It holds the critic's seat
  (`pnpm critique:clock critic "<its session's name>"`); a second critic is never started.
- A plan is built in one go and checked in one go. Once every job's stories pass the harness together, the design
  session runs `pnpm critique:clock ready <plan> J-n` for each job and carries on without waiting.
- The critic walks each job's frames to their end **once**, then re-checks in **rounds that narrow**
  ([IMP-8](17-implementation-and-audits.md#imp-8--build-every-item-then-check-what-changed-and-narrow)). A finding is a
  job that doesn't reach its end, a written rule or lesson the stories break, or a departure with no reason. It writes
  rows in the review note's critique table and hands them back (`back <plan> J-n --rows <n>`); the design session fixes
  them all in one pass and runs `fixed`; the critic re-checks only the findings and what their fixes changed, never the
  job's whole walk again. A re-check that leaves fewer findings open than the round before goes back for another round;
  one that leaves none holds; one that leaves as many or more goes to the close, where it's written down as open.
- At the plan's close (`ready <plan> --last`), one pass over the whole plan, adding the other areas and the ways in and
  out. The close finishes within 30 minutes (wrap up from minute 20); what's still open goes to the unresolved issues
  file and the completion document.
- The critic judges the stories, never the implementation: never the source, its diff or the rest of the note.
- An issue the owner spots after a plan closed reopens it: the critic reproduces it, finds every instance of its kind
  across the plan, records why it was missed and what catches it now, and the rounds narrow the same way: every
  instance fixed in one pass, each re-check only what the fixes changed.
- The critic never asks the owner a design question and never takes a disagreement with a session to them: it settles
  it by the evidence ([CO-29](18-collaboration.md#co-29--design-choices-are-the-designers),
  [CO-30](18-collaboration.md#co-30--sessions-settle-what-is-between-them)).

**Why.** Authors stop seeing their own work, so a design its author approves goes out with faults a second look would
catch. A critique with no end costs more than it finds: one walk, re-checks that only ever get smaller, and a time
limit at the close keep it finite, and a round that stops shrinking ends it.

**Checked by.** `pnpm critique:clock` (it refuses `ready` from a session whose record shows no harness use, a re-check
with no fixes waiting, and another round once one stops shrinking), the before-stop hook (a close past its 30
minutes), review.

## DPR-12 · A correction made once holds everywhere

**Rule.**
- A correction to a design that holds beyond one screen becomes a **lesson** in `design/lessons.md` (the config's
  `lessons` path): the owner's words, the rule it restores (or a new rule written into the standard), its detector (a
  lint or style check where it can be measured, a hook, or looking), and each area's state.
- Any session adds one to the Inbox with `pnpm critique:lesson propose "<the owner's words>" --from <plan>`; the
  critic settles it.
- Every session hears the lessons in force when it starts, and a new one at its next edit (the session-start and
  after-edit hooks).
- When the owner corrects something, find every place the same thing occurs in your work, fix all of them and look
  again; then write the rule, in the same change
  ([CO-17](18-collaboration.md#co-17--every-correction-becomes-a-rule)).
- A rule that keeps breaking moves left: from looking to a lint rule, from a lint rule into a component that allows only
  the right way.

**Why.** A correction only one session heard is needed again in the next area, from the same person, in the same words.

**Checked by.** `pnpm critique:lesson check` (every lesson names a rule that exists and a known detector), the hooks,
review.

## DPR-13 · A restructure changes nothing anyone sees

**Rule.** Moving a design's code between layers, files or names keeps every screen and story identical. What's found
wrong on screen during a restructure goes to the defects list
([IMP-12](17-implementation-and-audits.md#imp-12--open-defects-live-in-one-list)) and the screen stays as it is; a
step that can't stay identical goes to the owner before it's made.

**Checked by.** review (the before-and-after story comparison, of screens nothing is redesigning).

## DPR-14 · A promoted design is corrected in the app

**Rule.** Once a design's components move into `app/features/<feature>/`, every later correction is made there and
looked at in the app, after loading every page it touches
([IMP-16](17-implementation-and-audits.md#imp-16--a-design-moved-into-the-app-loads-every-page)). Its stories keep
drawing those components; no copy stays in `design/`.

**Checked by.** review.

## DPR-15 · Explorations are quick tests in their own section

**Rule.**
- An exploration tests an idea quickly. It lives in Storybook's Explorations section (`design/explorations/`), and
  nothing in the app or the approved stories imports it.
- An exploration's throwaway concepts (from OpenDesign's generation, under the creator skill) live in
  `design/explorations/concepts/`, which git ignores; a chosen direction is built again as real components under
  `/open-design`, never copied from the concept.
- An exploration's feedback stays in its proposal: it never changes the standard, the catalogue or an approved screen.
- Inspiration (another product's screen) is a reference that helps explore, never a source a screen is copied from.
- A proposal that repurposes a screen draws the design system's own screen with the project's data, region by region.

**Why.** An exploration is worth making because it's cheap. Held to a shipped screen's bar it stops being quick, and its
feedback written into the standard turns one experiment into everyone's rule.

**Checked by.** ESLint (nothing imports `design/explorations/`), review.

## DPR-16 · A design's note says why each choice won

**Rule.**
- Every design has a review note (`design/reviews/<plan>.md`, from the project's template) that holds: the brief
  (DSN-7's journey, written before any control); each decision, with why it wins and why each other option lost;
  the departures from the design system's nearest; the assumptions made; a section "Against the craft rules"; the
  critique table; and the standards as a checklist.
- The checklist is filled by the author, then by a second reviewer (another person or model) who hasn't read the
  author's answers. That second pass is what keeps a weaker author's work at the same bar as a stronger one's.
- If a choice can't be made well with the skills and setup the session has, the note says which skill or setup is
  missing, and still makes the choice.

**Why.** A choice with no reason written down is argued again by the next reader. Written up with what lost, it can be
checked without asking anyone.

**Checked by.** review, the standing critic.
