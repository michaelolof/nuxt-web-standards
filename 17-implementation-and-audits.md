# 17 · Implementation and audits

How a change is made, checked and handed over, and how an audit is run and reported. The plans and write-ups around
the work are [18 · Collaboration](18-collaboration.md); this chapter is the work itself.

The documents named here (audits, the defects list, feature requests for later) live in the project's documents
folder, named in `standards.config.mjs` (`documents`).

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| IMP-1 | Read the task, the code it changes and the nearest example of the same kind before writing; decide where the code belongs from this standard. | review |
| IMP-2 | When code and a rule disagree, the rule wins: the code is a known gap, fixed or listed, never copied. | review |
| IMP-3 | One way to do each job: follow the way the standard names, and never add a second. | lint, review |
| IMP-4 | A restructure changes nothing visible: what's found wrong goes to the defects list, an open choice takes the option that changes nothing, and the work carries on. | review |
| IMP-5 | A running dev server keeps its paths: never move a module it has loaded, write a module before what imports it, and load a page after applying a change. | review |
| IMP-6 | Before handing over executable changes, `pnpm gate:fast` passes with the relevant suites; `pnpm gate` passes before a merge; documents take document checks. | agent hooks, git hooks, CI |
| IMP-7 | Run the checks once, list every failure, fix them all, then re-run only what failed and what the fixes touched. Never one failure at a time. | review |
| IMP-8 | **Mandatory**, with or without a critic: list the N items, build all N; then check only what they changed, list every issue, fix them all, and re-check only what the fixes changed, each round smaller. Never test one item before building the next. | `pnpm work`, `pnpm audit:stories`, `pnpm test:visual`, `pnpm critique:clock`, review |
| IMP-9 | An audit numbers every finding the owner might answer, each with what it is, where it lives, its journey and impact, who acts, whether the source can solve it, its decisions set out in full, and its recommendation written out. | review |
| IMP-10 | The visible audit opens only the stories of what was designed, in a real browser, at the design's widths in both themes; every flow it touches is walked to its end; then you look yourself. | `pnpm audit:stories` (refuses a sweep), review |
| IMP-11 | A behaviour audit drives a running app from your own script, opening and cancelling only; it never acts on shared state. | review |
| IMP-12 | A defect not fixed in the same work goes to the defects list with the next `TD-` ID, and is deleted once fixed and checked. | review |
| IMP-13 | Resolving conflicts means resolving the markers and carrying the other side's changes into the code that replaced theirs; never staging, committing or finishing the merge. | review |
| IMP-14 | Some words mean one thing: "implementation only", "end to end", "resolve the conflicts", "Done". | review |
| IMP-15 | An audit of flows starts from the app's screens: every action each screen offers, in every state, as everyone who acts, walked to an outcome that shows. | review |
| IMP-16 | A design moved into the app loads every page it touches, on a running app, before it's handed over. | review |
| IMP-17 | A small change asked for is made, gated and reported: no Storybook, look or audit run unless it changes a design or the owner asks. | review |
| IMP-18 | **Mandatory.** Screens and designs are tested and audited on what you changed, touched or worked on, and nothing else: never every story or the whole Storybook because of a change. The full visual suite runs only when the owner explicitly says so. | `pnpm audit:stories`, `pnpm test:visual` (refuse a run with no scope; every story needs the owner's words), review |

---

## IMP-1 · Read, then decide where it belongs

**Rule.**
- Read the task, the code it changes, and the nearest existing example of the same kind, before writing.
- Decide where each piece belongs from this standard ([LAY-2](01-project-layout.md#lay-2--one-folder-per-job-in-app),
  [CMP-1](04-layers.md#cmp-1--six-layers-each-in-its-place)). Where an upstream owns the domain, its behaviour
  (composition, counts, eligibility, labels, approvals, refusal wording) is the upstream's and its mock's, never the
  app's ([SRV-1](06-server.md#srv-1--the-server-holds-no-business-rules)).
- Before adding infrastructure, a pattern or a dependency, check what already does it
  ([LAY-12](01-project-layout.md#lay-12--check-before-adding-dependencies)).
- Before removing or rewording copy, search the tests for its exact words: a test may assert them.
- A clear request: state your reading in a line and build ([CO-3](18-collaboration.md#co-3--read-then-ask)).

**Checked by.** review.

## IMP-2 · The rule wins over the code

**Rule.**
- When code and a rule disagree, the rule wins. Treat the code as a known gap: fix it, or list it. Never copy it.
- Default to the framework's documented approach. Don't build custom machinery because you can.
- When a change needs something this standard doesn't cover, find the standard approach in the framework's docs or a
  published standard and cite it. If there is none, ask the owner before building.
- List any rule a change couldn't follow, with the reason, when you hand it over.

**Checked by.** review.

## IMP-3 · One way to do each job

**Rule.** Every job has one way, named in this standard: one client, one way to read, one way to write, one place for
state, one error type, one time module, one formatter per kind of value, one handler style. Follow it. Code that does
a job another way is a defect to fix, never a second option to choose from. A new job's way is proposed to the owner
before a second way exists.

**Why.** Once a job has two ways, a third follows. Each has its own faults, and a fix to one leaves the others.

**Checked by.** the lint rules that hold each way, review.

## IMP-4 · A restructure changes nothing visible

**Rule.**
- Moving code between layers, files or names keeps every screen and story identical
  ([DPR-13](15-design-process.md#dpr-13--a-restructure-changes-nothing-anyone-sees)).
- What's found wrong on screen during a restructure goes to the defects list (IMP-12), and the screen stays as it is.
- A choice the plan leaves open takes the option that changes nothing visible, and the work carries on. The plan's own
  recipe growing is work in scope, not a reason to stop.
- A step that can't stay identical goes to the owner before it's made.
- Screens a plan is redesigning aren't compared before and after: the builds and `pnpm gate:fast` prove the
  restructure under them.

**Why.** When a restructure also changes what people see, no comparison can say whether a difference was meant.
Comparing screens that are about to be replaced proves nothing about the ones that replace them.

**Checked by.** review (the before-and-after story comparison, of screens nothing is redesigning).

## IMP-5 · A running dev server keeps its paths

**Rule.**
- When applying work to a folder a dev server runs from, never move or rename a module the server has loaded: Nitro
  keeps the resolved path, and every page answers 500 until a restart. Add new modules beside it instead. A rename
  that must happen goes to whoever runs the server, who restarts it.
- Keep a loaded component's `<style>` block; removing one breaks the page until a restart.
- Write a new module before anything that imports it: Nitro remembers an import it couldn't resolve, so a registry or
  barrel written while its files don't exist yet answers 500 until a restart, even once they do. Generators write the
  files first and the registry last.
- Editing `nuxt.config.ts` restarts the server itself; do it only when the change needs it.
- After every apply, request the app's first page (its sign-in) until it answers 200 with no error overlay.

**Why.** A registry generated before its files are written leaves the dev server answering 500 ("Could not load …")
until someone restarts it, though the files are there seconds later.

**Checked by.** review.

## IMP-6 · Check where the work passes

**Rule.**
- Before handing over executable changes: `pnpm gate:fast` (lint, typecheck, unit tests) and the suites the change
  touches ([TST-3](16-testing.md#tst-3--each-suite-owns-one-boundary)). `pnpm gate` (adding the static Storybook build,
  a staging build and the end-to-end suite) passes before a merge.
- Finish a coordinated change, its cleanup and its deleted files first, then run the final batch once.
- Documentation-only changes take document checks (links, `pnpm standards:check`), not application tests, unless
  executable configuration changed too.
- The git hooks run only where they're switched on (`git config core.hooksPath .githooks`). If yours aren't, say so in
  your report; don't change the setting yourself.
- Never add bulk suppressions. A genuinely needed exception takes an `eslint-disable-next-line` comment with its reason,
  agreed with the owner.

**Checked by.** the agent hooks (`gate:fast` before an agent's turn ends), the git hooks, CI (`pnpm gate`).

## IMP-7 · Fix failures in one batch

**Rule.** Run the checks once. Write down every failure, in the reply, before touching code. Fix them all. Then re-run
only what failed and what the fixes touched ([IMP-8](#imp-8--build-every-item-then-check-what-changed-and-narrow)).
Never fix one failure and re-run before the next.

**Why.** Fixing one failure and running again before the next pays for the whole run once per failure.

**Checked by.** review.

## IMP-8 · Build every item, then check what changed, and narrow

**Rule.** This is how all work is done, mandatory, with a critic or without one. Given N items to build (a plan's
sub-tasks, a list of fixes, a flow's screens):

1. **List all N, then build them**, one after another, to the end: `pnpm work start "<item>" …` before the first,
   and `pnpm work built <n>` as each is built (`pnpm work add` for one the work turns out to need). Between items run
   nothing that opens a screen: no look, no story audit, no visual test, no critique. The lint on the file you edit
   runs as you go.
2. **Check once, only what the N items changed** ([IMP-18](#imp-18--test-and-audit-only-what-you-changed)): one look,
   one story audit, one visual comparison, and the critic's walk where there's a critic, over the stories of what
   changed.
3. **Write down every issue** that check found, all of them, before fixing any: they're the next work list
   (`pnpm work start "<issue>" …`).
4. **Fix them all**, in one pass.
5. **Re-check only what the fixes changed**, and what failed. Each round covers less than the one before; repeat 3 to 5
   until nothing is found.

Never build one item and test it, or test everything, before building the next.

**Why.** Checking after each item checks work the next item then changes, and multiplies the check by N. Building
everything first means one check for the whole group; fixing everything found before checking again means each round of
fixes is checked once, and since the fixes are fewer each round, the surface to check shrinks with them.

**Example.** Six fixes to a form. All six are made; one audit of the form's stories finds four issues; all four are
fixed; the re-check opens only the two stories those fixes touched, and finds one; it's fixed, and the last re-check
opens that one story.

**Checked by.** `pnpm work`: while an item on the list isn't built, `pnpm test:visual`, `pnpm audit:stories`,
`pnpm design:harness look`, `pnpm critique:clock ready` and every hand-over refuse, and the stop hook names what's left.
A list is dropped only with a reason (`pnpm work drop --because "<why>"`). `pnpm audit:stories` and
`pnpm test:visual`: each keeps its last round in `temp/checks/`, refuses a re-check that reaches a story which neither
failed nor changed since, and with `--changed` after a round opens exactly what failed and what changed. A round that
made or moved baselines leaves its stories open to one comparison against them
([VIS-4](13-visual-verification.md#vis-4--a-story-renders-the-same-on-every-run)). `pnpm critique:clock`: the critic
re-checks a job while each round leaves fewer findings open. Review, for a list that names every item, and an item
marked built that isn't.

## IMP-9 · An audit numbers every finding

**Rule.**
- An audit (of code, logic, contracts or screens) is a standalone HTML page in the audits folder, named for its subject
  and date (`frontend-logic-<date>.html`), checked in a browser like any walkthrough
  ([CO-6](18-collaboration.md#co-6--walkthroughs-as-html-pages)).
- Every row the owner might answer is its own numbered item: what it is, what uses it, and a proposed action with when.
  A table of files with verdicts doesn't count as itemised.
- Each finding says how far it was checked: **tested**, **read the code**, or **reported**.
- Each finding says **who acts**: everyone who has to work on it. Where the upstream must build something, the app has a
  part too (what it shows until then, and using it after), so it reads both, and the action says whose part is whose.
- Each finding that needs the upstream says whether the upstream can actually solve it: whether it holds the
  information at all, read from its own records, not only whether a route exists. It reads *holds it*, *already sends
  it*, *must record it*, or *not the upstream's* (naming whose).
- Each finding says **where it lives** (the screen by its click path, and the code), the **journey** a person takes to
  run into it, and its **impact**, in plain words.
- A finding that waits on the owner's decision sets the decision out in the finding itself, and only there: each choice
  numbered after the finding ("38a"), as a full question for someone who hasn't read the code or the conversation: what's
  happening, the options and what each means for the people using the app, and the proposed answer with why. A code
  never stands in for the explanation. It never asks whether something the spec already asks for is wanted, only when,
  where and how.
- Each finding writes its **recommendation** out in full: what the app builds (now, and once the upstream delivers),
  what the upstream provides in words, and what's true when it's done. A number pointing to another list isn't a
  recommendation.
- Each recommended implementation is its own numbered item, with lettered parts the owner can answer one by one, the
  findings it solves, what it depends on, what it doesn't solve, and what's true when it's done.
- An audit brought up to date keeps only what's still open, grouped by priority: what stops someone's job, what shows
  something untrue or blank, what can wait. What closed is listed by number with where it closed; no number is reused.
- Where the owner chooses what the upstream provides over what a design drew, the design changes to match, and what it
  drew beyond becomes a numbered request in the feature requests for later: what it is, why not now, why we'd want it,
  the journey without and with it, its impact and priority, who acts, and when it's done.
- Decisions aren't repeated in a list of their own. The owner replies by number ("38a: A", "38: as proposed").
- What the owner decides becomes a rule ([CO-17](18-collaboration.md#co-17--every-correction-becomes-a-rule)).

**Why.** The owner answers findings by number, often without having read the code. One written in shorthand can't be
answered, one whose recommendation sits in another list can't be weighed, and one the upstream has no data for can't be
built.

**Checked by.** review.

## IMP-10 · The visible audit

**Rule.**
- Run the gate by hand first (`pnpm exec eslint` and `stylelint` on what you changed): a story that breaks the rules
  never reaches the audit.
- The audit opens **only the stories of what was designed**
  ([IMP-18](#imp-18--test-and-audit-only-what-you-changed)): the stories the task created or changed, named with
  `--filter` or found from the work with `--changed`. A shared part is audited in its own stories, not in every screen
  that draws it. Never a sweep of the board or an area. After a fix, only what failed and what the fix changed
  ([IMP-8](#imp-8--build-every-item-then-check-what-changed-and-narrow)).
- `pnpm audit:stories` refuses a run without `--filter` or `--changed`, one whose filter reaches more than 100 stories,
  and a re-check that reaches past what failed and what changed. Everything runs only when the owner asks, with
  `--all --because "<their words>"`. Its report and screenshots go to `temp/audit/`
  ([LAY-17](01-project-layout.md#lay-17--throwaway-output-goes-in-temp)).
- `pnpm audit:stories --url <Storybook> --filter <stories>` opens each story in a real browser and records its errors,
  console errors, failed requests, a page left blank, horizontal overflow and axe-core's violations (WCAG 2.2 AA and its
  best practices), at 1440, 1024, 390 and 320, light and dark.
- Audit against the owner's running Storybook, one run at a time. Never start, restart or serve one of your own unless
  the shared browser is busy ([CO-20](18-collaboration.md#co-20--hands-off-what-you-didnt-start)).
- Compare each changed screen with its reference (the design system's nearest), not only with the commit before: a
  fault that was already there looks unchanged against a commit.
- **Walk every flow the change touches** from its first screen to its last: press every control, type what a person
  would and read back what it shows, go past every confirmation to its outcome, at desktop and phone. Opening each story
  and recording what it draws isn't an audit of a flow.
- Then look yourself ([DPR-10](15-design-process.md#dpr-10--look-at-it-yourself-at-every-width-and-mode)): menus,
  dialogs, sheets, filters, forms; keyboard access and visible focus; the loading, empty, error, not-permitted and
  destructive states.
- If the browser or Storybook isn't available, the work is unverified: say so, and don't call it ready.

**Why.** A sweep of every story buries what changed under what didn't. An audit that only opens each story hasn't walked
a flow.

**Checked by.** `pnpm audit:stories` (refuses a sweep), review.

## IMP-11 · Behaviour audits on a running app

**Rule.**
- To audit behaviour (page changes, overlays, scroll), drive the running dev server from a script of your own, in your
  scratch space, loading Playwright from the app's own dependencies, in a browser of your own. It starts no server.
- Sign in as a seeded person, save the session once and reuse it. Slow the network (`/api/**` delayed 600 ms) to see
  real loading.
- Open and cancel only: never confirm a dialog or act, because the mock's state is shared with whoever runs the server.
- A walk that changes shared data runs on your own staging build, on a port of your own, with its own copy of the data.

**Checked by.** review.

## IMP-12 · Open defects live in one list

**Rule.**
- A test failure or visual defect not fixed in the same piece of work goes into the defects list (`documents.defects`)
  as one row: the next free `TD-` ID (in order, never reused), where, what fails exactly, at which widths or runs, and a
  "Check with" command.
- When one is fixed, verify it with its "Check with" command, then delete its row entirely: never strike it through or
  mark it done.

**Why.** A list that keeps what's fixed stops showing what's broken now.

**Checked by.** review.

## IMP-13 · Resolving conflicts carries the other side's work

**Rule.** Resolving conflicts means two things:
1. Resolve the conflict markers so each side's intent survives.
2. Where one side changed code the other side replaced (moved, restructured or rebuilt), carry those changes into the
   code that replaced it, following this standard. Never leave them in, or add to, the replaced code.

- Say how big the carry-over is before spending hours on it.
- Prove it with the repository's checks and the other side's own journeys and stories.
- Never stage, commit or finish the merge: the owner does ([CO-19](18-collaboration.md#co-19--only-the-owner-commits)).
- Report it done once no markers are left; run the gate only if asked.

**Why.** A merge can lose work after its markers are gone: a change to code the other side replaced ends up in code
nothing draws.

**Checked by.** review.

## IMP-14 · Words that mean one thing

**Rule.**

| The owner says | It means |
| --- | --- |
| "Implementation only" | Build, and keep lint and typecheck green. No browser, unit or story audits: those wait for one combined pass. |
| "End to end" | Every sub-task in one go, without progress stops ([CO-18](18-collaboration.md#co-18--end-to-end-means-without-stopping)). |
| "Resolve the conflicts" | IMP-13. |
| "Done" / "Mark it done" | Only the owner says it, explicitly. "Looks good" isn't it ([CO-10](18-collaboration.md#co-10--only-the-owner-marks-done)). |
| "Approved" | Mark it Done everywhere it's listed, then stop. |
| "Continue from there", a folder or a branch named | Work in that folder and branch ([CO-26](18-collaboration.md#co-26--know-which-session-you-are-and-work-where-the-owner-says)). |
| "Share the local file" | Its path and its `file://` link, never a published copy. |

**Checked by.** review.

## IMP-15 · An audit of flows starts from the screens

**Rule.**
- "Every flow" means every action the app's screens offer, in every state a record can be in, for every person who can
  act. Find them from the app: as each person who acts, open every list, every page of it, every row, every tab and
  every menu, and record what each screen offers and what it shuts. Then read each action's conditions in the features
  for the states no record is in. A list of flows written from memory, a walkthrough, or a check of the contracts and
  the mock's data is never "every flow".
- Walk each action on every record that offers it, not one sample: fill every field, answer the identity check, have the
  second person decide where one must, and read the record again. A flow passes only when its outcome shows on the
  screen.
- A walk that changes shared data runs on your own staging build (IMP-11).
- Report what was checked, and what wasn't, in plain words: never "every flow" or "N of N" for less than this.

**Why.** A list of flows written from memory leaves out the ones nobody thought of, and those are the ones that break.
Checking the mock against the contracts says nothing about whether a person can finish.

**Checked by.** review.

## IMP-16 · A design moved into the app loads every page

**Rule.** After moving a design's components into `app/features/`, load each page it touches on a running app (your own
build on your own port, or the owner's dev server, read only), and fix every 404, error overlay and console error
before handing over. A page that draws in Storybook can still fail to resolve in the app.

**Checked by.** review.

## IMP-17 · A small asked change is made, gated and reported

**Rule.** A small change the owner asks for (a word, a value, a rule's text) is made, `pnpm gate:fast` run, and
reported. It takes no Storybook, look or audit run unless it changes a design (then
[DPR-1](15-design-process.md#dpr-1--design-runs-on-the-harness-or-not-at-all) holds) or the owner asks for one.

**Why.** A full design round on a one-word change costs many times the change.

**Checked by.** review.

## IMP-18 · Test and audit only what you changed

**Rule.** Mandatory, for every check of screens and designs: a look, the story audit, the visual comparison, a flow
walked in the browser.
- By default it covers **only what you changed, touched or worked on**: the stories of the parts, patterns, screens and
  foundations the work created or changed. A shared part is checked in its own stories, never in every screen that
  draws it; a change to the tokens or the app's stylesheets is checked on the foundation pages and the parts you're
  working on.
- **Never the whole Storybook or the full visual suite because of a change.** Every story runs only when the owner
  explicitly says so, and the run carries their words: `--all --because "<their words>"`, or the CI run started by hand
  with them ([VIS-8](13-visual-verification.md#vis-8--the-visual-gate-runs-on-what-each-change-touched)).
- Name the stories with `--filter <ids or titles>`, or let the tool find them from the work with `--changed` (against
  what isn't committed, or a git ref; after a round, what failed and what changed since,
  [IMP-8](#imp-8--build-every-item-then-check-what-changed-and-narrow)).
- What a change reaches beyond what you touched is the owner's to have checked: say what it might reach in the
  hand-over, and run every story only when they ask.

**Why.** A sweep of every story after each change spends most of its time on screens nothing touched, buries what did
change under what didn't, and repeats the same cost on every round of fixes. Checking only what changed keeps each
check proportional to the work.

**Example.** A fix to the date field is checked in the date field's stories, at every width and mode. The forty forms
that use it aren't opened; the hand-over says they use it, and the owner decides whether to run every story.

**Checked by.** `pnpm audit:stories` and `pnpm test:visual` (each refuses a run that names nothing, refuses `--all`
without the owner's words, and refuses a filter reaching past 100 stories), CI (compares the stories each change
touched), review.
