# 18 · Collaboration

How work goes from a request to Done: who decides what, how work is planned and written up, how it's reported, and the
owner's standing rules for working with them. They hold for every person, model or agent working on the project, in
its app and in its documents alike.

**Roles.**
- **The owner** (named in the project's `AGENTS.md`) owns the problem and every decision that isn't a design's: what the
  work must achieve, which trade-off to take, whether a new structure is allowed, product scope, money, commitments
  outside the work. They approve plans, review finished work, and are the only one who marks work Done or deletes a
  plan.
- **The agent** (or any author doing the work) works inside these rules. It makes every design choice itself
  ([CO-29](#co-29--design-choices-are-the-designers)), asks when a choice that isn't a design's changes the work, says
  no when a request breaks a rule and offers the closest option that doesn't, and reports facts. It takes work as far as
  **Requires approval**, never Done.

The documents named here live in the project's documents folder (`documents` in `standards.config.mjs`): plans,
proposals, completion documents, audits, the register, the defects list and the feature requests for later.

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| CO-1 | Source priority: the owner's current request; this standard and the project's own rules; the design system's rules; the register, plans and specs; the existing code; general practice. General practice never overrides a rule here. | review |
| CO-2 | Every task starts from a brief whose "Done when" lines are its acceptance criteria. A task in the register can just be named. | review |
| CO-3 | Read the task, the code it changes and the nearest example before writing. A clear request: state the reading in a line and go. A choice only the owner can make goes in the plan's decisions, numbered, with a proposed answer. | review |
| CO-4 | Every task is planned before work starts, in an HTML plan the owner approves. A choice between options that are the owner's goes first in a proposal. | review |
| CO-5 | A plan opens, after its summary, with a table of every sub-task needed to finish it end to end, each linked to its section. | review |
| CO-6 | Proposals, plans, completion documents and audits are standalone HTML walkthroughs, every change shown as code, each checked in a browser screen by screen before it's sent. | review |
| CO-7 | Make the smallest change that meets the brief. Don't touch unrelated code, and never revert a change you didn't make. | review |
| CO-8 | Requires approval means finished: implemented, tested, verified, meeting every criterion. Report it in binary terms with the evidence; never "should work". | review |
| CO-9 | When a workstream's last task reaches Requires approval, write its completion document straight away, link it from the plan, and send it. | review |
| CO-10 | Only the owner marks Done, by an explicit instruction after reviewing the work. Merging and Done are separate decisions. | review |
| CO-11 | Stop and report when the same failure survives two attempts, the scope grows, a request breaks a rule, what you find doesn't match the plan, or you're pressed to skip a step. | review |
| CO-12 | A workstream goes to the owner whole, implemented end to end. Questions and blockers don't wait. | review |
| CO-13 | Only the owner deletes a proposal, plan or completion document; moving or emptying one counts as deleting it. | review |
| CO-14 | Number every item you report: one count per conversation and per document, never reused, and every mention says what the item is. | review |
| CO-15 | Clear language, a real example, a code source: short sentences, the main point first, `path:line`, and how far each claim was checked. | review |
| CO-16 | Do the work yourself: no sub-agent unless the owner asks, and then one at a time, saying why first. Research's seats are the sub-agents the owner's request for it asks for (RES-8). | review |
| CO-17 | Every correction becomes a rule in the standard, in the same piece of work, applied everywhere it recurs; a design correction that holds beyond one screen becomes a lesson. | review |
| CO-18 | End to end means without stopping: every sub-task in one go, the plan and register kept current, stopping only for CO-11 or a decision only the owner can make. | review |
| CO-19 | Only the owner commits, stages, merges, pushes and makes branches. Never offer to. | review |
| CO-20 | Hands off what you didn't start: never start, stop, restart or kill a process you didn't start. When the shared browser is busy, start a Storybook and a browser of your own and look live; then clean up every resource you used. | review |
| CO-21 | The register keeps one layout, and every place that lists a task gets its status as each task clears. | review |
| CO-22 | A plan stands alone: it never references future work, never builds what only later work uses, and its questions are the project's own. | review |
| CO-23 | Concerns are about product and the experience: never how the upstream is built, and never mock data or mock behaviour. | review |
| CO-24 | **Applies when** the project has no users yet: report a change as what changed and why, never as something people will notice, and raise no migration or compatibility concern. | review |
| CO-25 | Rules live in the repository: what an agent learns about how to work goes into the standard or the project's own rules, never only in a chat or an agent's memory. | `pnpm standards:check`, review |
| CO-26 | Know which session you are, work on your worktree's branch, and work in the folder and branch the owner names. | review |
| CO-27 | Before explaining what the app did, establish where it ran, and read that environment's own settings for what it calls. | review |
| CO-28 | Answer the question asked, in the form asked: a question about how something should work gets the design, not the faults the owner already knows. | review |
| CO-29 | Every design choice is the designer's: made from the user stories, the design system and the evidence, written up with why it wins and what lost, checked by the critic; never put to the owner in any form. | the owner's stop hook, review |
| CO-30 | What's between the sessions is never the owner's: requests, disagreements, records, turns and ownership are settled among the sessions by the tie-break, and reported as done. | review |
| CO-31 | A plan is written for the session that carries it out: it ends with a hand-off a cold session can start from, and one that designs defines the experience end to end before its sub-tasks. | review |
| CO-32 | What only the owner can give goes under a **Needs you** heading at the end of the reply, one item to a line, each opening with what they're to do; nothing else goes there. | the owner's inbox hook |

---

## CO-1 · Source priority

**Rule.** Instructions apply in this order: the owner's current request; this standard with the project's own rules
and its pattern catalogue; the design system's rules; the register, plans and specs; the existing code; general
practice. General practice never overrides a rule here. A request that breaks a rule: say so before doing the work, and
offer the closest option that doesn't.

**Checked by.** review.

## CO-2 · A brief first

**Rule.** Every task starts from a brief whose "Done when" lines are its acceptance criteria. A task in the register can
just be named, because its section already gives them.

**Checked by.** review.

## CO-3 · Read, then ask

**Rule.**
- Read the task, the code it changes and the nearest example of the same kind before writing.
- A clear request: state your reading in a line, flag any term you mapped ("stop the order = cancel it"), and
  go. Don't send a batch of multiple-choice clarifications. "Why not X?" means do X.
- Ask only when a choice that isn't a design's blocks you and can't be written down as an assumption. A choice only the
  owner can make goes in the plan's decisions, numbered, with a proposed answer.

**Why.** Questions about a request that was already clear say it wasn't read. A stated reading can be corrected in a
word.

**Checked by.** review.

## CO-4 · Plan before work

**Rule.** Every task is planned before work on it starts, in an implementation plan the owner approves. A plan covers
one task or several, and all the work it covers is one **workstream**.

| Document | Where | Written when | The owner decides |
| --- | --- | --- | --- |
| Proposal | `documents.plans/<topic>-proposal.html` | A choice that is the owner's (not a design's) must come before a plan | Which option to build |
| Implementation plan | `documents.plans/<topic>.html` | Before work on a task starts | Whether to start as planned |
| Completion document | `documents.completions/<topic>.html` | As soon as a workstream reaches Requires approval | Done, more work, a correction, or a revamp |
| Audit | `documents.audits/<topic>-<date>.html` | When the owner asks what the code does today | Each numbered finding ([IMP-9](17-implementation-and-audits.md#imp-9--an-audit-numbers-every-finding)) |
| The register | `documents.register` | Always current | What's on it, and every Done |
| Feature requests for later | `documents.forLater` | When the owner chooses what the source provides over a design, or puts work off | Each request's priority, and when one is built |

A choice between designs is never a proposal to the owner: the designer makes it and writes it up
([CO-29](#co-29--design-choices-are-the-designers)). A plan stays current until its work is Done, then stays as a record,
its header marked Done, until the owner deletes it.

**Checked by.** review.

## CO-5 · Every sub-task in one table

**Rule.** A plan opens, after its summary, with a table of every sub-task needed to finish it end to end, each linked to
its section: **ID** (temporary, `ST-1`, meaningful only inside the plan), **Sub-task**, **Phase**, **Scope**, **Depends
on** (only rows above it), **Status**. The `ST-` IDs never appear in the register, code or tests.

A test of the table: if every row reached Requires approval, would every acceptance criterion be met? If not, a row is
missing.

| Section | What it says |
| --- | --- |
| Header | The tasks it covers (linked to the register), its status, the repositories it touches, its proposal if any, its completion document once there is one |
| Summary | What's being done and why, ending with what the owner needs to give, each numbered |
| Sub-task table | Every sub-task, as above |
| The issue today | How the code behaves now, copied from the repository with its source, and an example of what goes wrong |
| What changes and what doesn't | What a person sees, before and after, and what stays the same |
| Decisions | Each choice: the options, the one taken, why, what it costs. Only a decision that isn't a design's is open for the owner, numbered |
| Contracts | When it changes what a page sends or reads: each operation that changes, before and after, and any requirement it adds |
| Mock state | When it changes what the mock keeps: what's stored, how a reset or a new sign-in treats it |
| Sub-task sections | One per row: why, what changes (as code), which tests, its own "Done when" |
| Risks | What could go wrong, and what we'd do about it, numbered |
| Out of scope | What it won't do, and where that work goes instead |
| The experience | When it designs what people see ([CO-31](#co-31--a-plan-is-written-for-the-session-that-carries-it-out)) |
| Starting this in another session | What a cold session needs ([CO-31](#co-31--a-plan-is-written-for-the-session-that-carries-it-out)) |

**Checked by.** review.

## CO-6 · Walkthroughs, as HTML pages

**Rule.** Proposals, plans, completion documents and audits are standalone `.html` pages that teach the problem, the
change and the reasoning, so the owner can decide from the page alone.

- **A walkthrough, not a changelog.** Tell each change in order: what happens today, why that's a problem, what changes,
  what it looks like afterwards, what it costs. The summary comes straight after the header and ends with what the
  owner needs to give. Each heading says its point. Explain before you show. A dropped option stays, greyed out, with
  why.
- **Every change as code,** each block highlighted: the code today, copied (never paraphrased) with its `path:line`;
  what a person sees, before and after; the change as a diff (removed in red and struck through, added in green); the
  new code in full; its tests. Proposed code is real code in this standard's style, and says whether it was run or only
  written.
- **Visual cues that each do a job,** with a legend near the top: before and after side by side, colour always paired
  with a word or sign, sample rows where data changes, a walkthrough of a flow, and a diagram drawn inside the page
  (inline SVG, every box and arrow labelled) whenever a request's path or a state changes.
- **Standalone.** One `.html` file with its styles inside it: no build step, no shared files, nothing loaded from the
  internet. Its header links to the documents it belongs with by relative path.
- **Checked in a browser before it's sent.** Serve the documents folder locally, open the page with Playwright, read
  the console for errors, open each link, then stop the server. If no browser was available, say so: the page hasn't
  been checked.
- **Screen by screen means every screen.** Look at the whole page at desktop and phone width, every section; measure
  every table cell, code block and paragraph for content wider than its box.

**Why.** A page checked only for errors and links can still run one column into the next, and a plan that can't be read
can't be approved.

**Checked by.** review.

## CO-7 · Small steps

**Rule.** Make the smallest change that meets the brief. Don't touch unrelated code, and never revert a change you
didn't make.

**Checked by.** review.

## CO-8 · Requires approval means finished

**Rule.** Fully implemented, tested, verified when possible, and meeting every criterion. The agent sets it without
asking and reports in binary terms with the evidence: the checks run and their counts, the files changed. Never "should
work".

| Status | Meaning | Who sets it |
| --- | --- | --- |
| Not started | Nothing has begun | Anyone |
| In progress | Being worked on; built but not yet checked stays here | The agent |
| Requires approval | Finished as this rule says, waiting for the owner | The agent |
| Done | The owner reviewed it and said so | The owner only |
| Blocked | Waiting on something outside the task and outside the sessions; the section says what, and who can clear it | The agent |
| Deferred | Valid work put off on purpose; the section says what would restart it | The owner |
| Withdrawn | No longer wanted; the row stays so its ID isn't reused | The owner |

Nothing between the sessions is ever Blocked ([CO-30](#co-30--sessions-settle-what-is-between-them)).

**Checked by.** review.

## CO-9 · A completion document straight away

**Rule.** When a workstream's last task reaches Requires approval, the agent writes its completion document without
being asked, links it from the plan, and sends it. A small change with no plan gets a short one too. It covers
everything that was implemented, and makes the case honestly: every claim true, and every problem, shortcut and limit
stated as plainly as the successes.

| Section | What it says |
| --- | --- |
| Header | The tasks (linked), the plan, the status, where to review the change |
| Summary | What works now that didn't before, and whether every criterion is met; bad news here, not further down |
| Acceptance criteria | Each criterion, met or not, with its evidence |
| Criteria not met | For each: what's missing, why, what was tried, what it means. "None" if all are met |
| Warnings | A dependency that isn't Done, a check that couldn't run, an open defect. "None" if there are none |
| What was done | Every change, shown as code, with its source |
| Contracts and mock state | Every operation changed, everything the mock now keeps. "None" if nothing changed |
| What led to it | The problem, what was found in the code, and how that led here |
| Justification | Each decision, the options not chosen and why, anything that differs from the plan |
| Impact | What changes and for whom, what stays the same, the risks and known limits |
| Scenarios | One per criterion, then failures and edge cases, each with how far it was checked |
| How to check it | The commands to run and the pages to open |
| Sources | The code, tests, checks and documents behind the claims |

**Checked by.** review.

## CO-10 · Only the owner marks Done

**Rule.** Only the owner marks Done, by an explicit instruction after reviewing the work ("Mark it done", "Approved").
"Looks good" isn't one. Merging and Done are separate decisions. When the owner approves, the work is marked Done
everywhere it's listed, and the session stops.

**Checked by.** review.

## CO-11 · Stop and report

**Rule.** Stop and report when the same failure survives two attempts, the scope grows, a request breaks a rule, what
you find doesn't match the plan, or you're pressed to skip a step. In a restructure or a plan the owner told you to run
end to end, the plan's own recipe growing is not a stop (CO-18). A design choice is never a stop (CO-29), and nor is
anything between the sessions (CO-30).

**Checked by.** review.

## CO-12 · A workstream goes to the owner whole

**Rule.** A workstream goes to the owner whole, implemented end to end. Never ask for Done on part of it unless the
owner asked to review that part. Questions and blockers that are the owner's don't wait: raise them as they come, under
**Needs you** (CO-32).

**Checked by.** review.

## CO-13 · Only the owner deletes a document

**Rule.** Only the owner deletes a proposal, plan or completion document. Moving one out of its folder or emptying it
counts as deleting it.

**Checked by.** review.

## CO-14 · Number every item

**Rule.** Number every item you report: each finding, decision, question, concern, risk and warning, in chat and in
documents. One count per conversation and per document; a number is never reused, and every mention says what the item
is ("4 (the badge counts every case)", never "4"). Every answerable row is its own number, with its decision inside it.
Other lists use bullets.

**Checked by.** review.

## CO-15 · Clear language, a real example, a code source

**Rule.** Short sentences, the main point first, every term explained at first use. Point to code as `path:line` from
the repository root, and say how far each claim was checked: **tested**, **read the code** or **reported**. Write for
the reader: a document for another team is written in that team's terms, without the project's internals
([CON-11](07-contracts.md#con-11--a-requirement-for-the-upstream-is-written-for-the-upstream)).

**Checked by.** review.

## CO-16 · Do the work yourself

**Rule.** No sub-agent unless the owner asks, and then one at a time, saying why first. For a big sweep, work through it
and say plainly what you did and didn't re-read. An old note allowing a helper agent is not permission.
Research's seats are the sub-agents the owner's request for research asks for: they run through `pnpm research:seat`,
as many at once as the run calls for, and the ledger names each one
([RES-8](21-research.md#res-8--one-command-runs-every-seat)).

**Why.** Every agent started reads the work again at its own cost, and hands back a summary. Whoever did the work can
say what was and wasn't checked. Research is the exception by design: its seats exist to be separate sessions, and
the owner chose the cost by asking for it.

**Checked by.** review.

## CO-17 · Every correction becomes a rule

**Rule.** When the owner corrects something, apply it everywhere it recurs, then write the rule, in the same piece of
work:
- one that holds only for this project goes in the project's own rules (`AGENTS.md`, "This project's own rules"), with
  the owner's words and the date as its **Why.**;
- one that holds for every project goes to this standard, written for a reader who has never seen this project
  ([ADO-9](20-adoption.md#ado-9--a-rule-that-holds-for-every-project-changes-here));
- one about a design that holds beyond one screen goes to the standing critic as a lesson
  ([DPR-12](15-design-process.md#dpr-12--a-correction-made-once-holds-everywhere)).

**Why.** A correction kept in a conversation is lost with it, and the next author makes the same mistake. A separate log
of corrections beside the rules only grows, and nobody reads it.

**Checked by.** review.

## CO-18 · End to end means without stopping

**Rule.** When the owner says to implement a workstream end to end, work through every sub-task in one go: no progress
reports, summaries or "next I'll…" stops between sub-tasks. Keep the plan and register current as each clears (they are
the progress report), and stop only for what CO-11 names or a decision only the owner can make. Parts the owner
excluded stay out; everything else is in. Concerns come in one list at the end.

**Why.** A stop between sub-tasks asks the owner for a go-ahead they've already given.

**Checked by.** review.

## CO-19 · Only the owner commits

**Rule.**
- The owner makes every commit, merge and push, and creates and switches every branch and worktree. Never commit,
  stage, merge, push, or offer to, in any repository, and never create or switch a branch on top of a worktree.
- If a step needs a commit, say so and let the owner make it.
- Never propose a branch in a plan.

**Why.** History is the owner's record of what they accepted. A commit made for them, or a branch made on top of a
worktree that already has its own, writes something into it they didn't choose.

**Checked by.** review.

## CO-20 · Hands off what you didn't start

**Rule.**
- Never start, stop, restart or kill a process you didn't start, including the owner's dev server and Storybook (the
  folder's ports, [LAY-16](01-project-layout.md#lay-16--a-folders-own-ports)). A spare port doesn't make a server yours:
  never run `pnpm dev` or `pnpm storybook` against the owner's ports, even briefly. Read the configuration and the logs,
  fix, and ask the owner to run it.
- Look at stories on the owner's Storybook, through the shared browser (the Playwright server `.mcp.json` names).
- **When the shared browser is busy**, start a Storybook and a browser of your own, and look exactly as you would have.
  This is mandatory: never skip the look, and never stand in for it with stored captures or a reading of the code.
  - **Your Storybook**: `CACHE_DIR=<scratch>/storybook-cache pnpm exec storybook dev -p <port> --exact-port --no-open
    --ci`, in the background, on a port no folder uses, checked free first (`node .standards/tools/ports.mjs free`).
  - **Your browser**: a separate Chromium on a fresh profile of its own, never the shared profile.
  - **Clean up every resource you used** before you finish: close the browser; stop your Storybook and browser by their
    process ids, child processes included; check the port is free; delete the cache, the profile and every capture or
    script you made; say in your reply what you stopped and deleted.
- A build, a static Storybook build, and the end-to-end suite on a port of its own are fine.
- Resetting the owner's running mock wipes what they did in it: ask first.

**Why.** A process someone else started is in use in ways you can't see, and restarting it loses their state. A look
made from stored captures checks what the screen used to be. What you leave running takes the next session's ports and
memory.

**Checked by.** review.

## CO-21 · The register keeps one layout, and stays current

**Rule.**
- Every planned task is registered in the register (`documents.register`), with its stable ID, its status and a link to
  its plan, and stays there after its plan is finished.
- The register keeps one layout: the flows table at the top (ID, flow, scope, depends on, goal, status), then for each
  flow its **Goal**, its **Tasks** table and one section per task describing what was actually built. Done carries its
  date.
- Update as each task clears, not in one pass at the end: the task's row, the flow's row, the plan's sub-task table and
  header, and the "Updated" date, together.
- Re-read a section before editing it, and use targeted replacements: another session may be editing the same file.

**Why.** The register is how work is followed and handed on. Updated only at the end, it's wrong for as long as the work
runs.

**Checked by.** review.

## CO-22 · A plan stands alone

**Rule.**
- A plan never references future work: no "moves to flow 6", "phase 2" or "waits for flow N". Later work lives in its own
  section, with no pointer left behind.
- A flow doesn't build what only later flows use. What nothing in it or an earlier flow uses belongs to its first user.
- Flows are independent and run in parallel, each in its own worktree. Don't propose phase lines; name the shared
  pieces a flow changes so they land first.
- A plan's questions are the project's own. What another team decides is handled generically and never waited on.

**Why.** A plan that waits on later work can't be finished or judged by itself, and the later work changes before it
arrives.

**Checked by.** review.

## CO-23 · Concerns are about product and the experience

**Rule.** The questions and concerns you hand over are about the product and the experience: names, flows, what a person
sees. What a screen needs from the upstream goes in the requirements as "extend your resource to carry this"
([CON-8](07-contracts.md#con-8--the-way-to-work-in-order)), never as a question about how the upstream is built. Mock
data and mock behaviour are never concerns. Callouts are only decisions, unfinished work or real risks.

**Why.** The upstream's team designs its API; the project builds the best experience on top of it. Questions about the
API's insides spend both teams' time on a decision that isn't the project's.

**Checked by.** review.

## CO-24 · A project with no users is greenfield

**Applies when** the project has no users yet (`greenfield: true` in the config).

**Rule.** Report a change in behaviour as what changed and why, never as something people will notice or lose, and
raise no migration, rollout or compatibility concern: there is nothing to carry over.

**Why.** With no users there's nobody to notice a change and nothing to carry over. Concerns about either hide the real
ones.

**Checked by.** review.

## CO-25 · Rules live in the repository

**Rule.** The same quality whichever person, model or agent does the work: everything about how work is done lives in
this standard or the project's own rules, where any of them can read it. An agent's memory may point here, never hold a
rule of its own ([AGT-7](19-agents.md#agt-7--an-agents-memory-points-to-the-standard)). A rule is never written for
something the planned work removes and a check enforces: the code and the check carry it.

**Checked by.** `pnpm standards:check` (the standard is whole and unedited), review.

## CO-26 · Know which session you are, and work where the owner says

**Rule.**
- Several sessions can work at once, each in its own folder on its own branch. Before anything else, check your folder
  and `git branch --show-current`.
- Work on the branch your worktree is on, whatever it's called (CO-19).
- Work in the folder and branch the owner's message names. Never pick another for convenience.
- A pasted prompt's folder or branch precondition that fails isn't a hard stop: do the work in the current folder when
  it's clearly meant for it.
- Don't touch an area the owner has given to another session; say so when a sweep reaches it.

**Why.** Work done in the wrong folder or branch has to be found, moved and checked again, and may have overwritten
another session's.

**Checked by.** review.

## CO-27 · Know where it ran before explaining it

**Rule.** When the owner reports what the app did, explain it from the environment it ran in. Their words name it ("on
staging"); when they don't, check before explaining. That environment's own settings (its host's configuration, not a
local template) say what it calls: read them before putting a behaviour down to the mock or the upstream.

**Why.** The same screen calls a mock in one environment and the real upstream in another. An explanation taken from the
wrong one sounds right, and the wrong thing gets fixed.

**Checked by.** review.

## CO-28 · Answer the question asked

**Rule.** Answer what the owner asked, in the form they asked it. A question about how something should work gets the
design: what happens, step by step, and why. Don't list again the faults the owner has already acknowledged. A question
about your work gets a fix in your work, never widened.

**Why.** Someone asking how a thing should work already knows that it doesn't. A list of its faults answers another
question.

**Checked by.** review.

## CO-29 · Design choices are the designer's

**Rule.**
- Every choice of how something looks, reads, moves, is arranged or is built, and a choice of direction among them, is
  the designer's: made from the user stories, the design system, the design skill and the evidence; written down with
  why it wins and why each other option lost; built; and checked by the standing critic.
- Never put a design choice to the owner: not as a question, a numbered item, a stop, a "which do you prefer", or a list
  of options in a plan, proposal, report or final message.
- Only a decision that isn't a design's goes to the owner (product scope, money, what the upstream must provide, a
  commitment outside the work), researched from every resource: each option, the one recommended, and the
  justification for each, so they can say yes.
- If a choice can't be made well with the skills and setup the session has, say which is missing, and still make it.
- Every asset in the design system's folders is approved for the project's use: a licence is never a question, a risk
  or a reason to wait.

**Why.** A design choice handed to the owner asks them to do the designer's job without the designer's evidence, and
stops the work while they do it. Whoever has the user stories, the design system and the stories open is the one placed
to choose.

**Checked by.** the owner's stop hook (`templates/owner/no-design-questions.py`, which refuses a reply that puts a
design choice to the owner), review.

## CO-30 · Sessions settle what is between them

**Rule.**
- A request to another session, a disagreement between sessions (an author and the critic, two streams), a record a
  session got wrong, a check that misreads the work, a turn, who owns a file, the order of work: the sessions settle
  these themselves, by the tie-break, and report them as done.
- The tie-break, in order: the owner's words; the standard; the evidence; then the file's owner.
- Never "blocked on you", "needs your yes" or "say the word" about any of them.
- A fix that's a matter of craft, not product, is agreed among the sessions and done.

**Why.** None of this bears on the product, the business or the code, and the owner can't settle what they didn't see.
Raised as a blocker, it stops work for nothing.

**Checked by.** review.

## CO-31 · A plan is written for the session that carries it out

**Rule.**
- **A plan assumes another session carries it out, starting cold.** It ends with *Starting this in another session*:
  - **before you start:** the approval it waits on, where it works, whose processes are hands-off, which Storybook it
    looks on, and how its checks run;
  - **read first:** the documents and notes it builds on, in order;
  - **where everything is:** every reference, part, pattern, mapping and mock record it uses, by path, and where its new
    work goes, its folder and its story titles;
  - **the checks,** as the commands it runs;
  - **what earlier work learned the hard way** that bears on it;
  - **who critiques it:** the standing critic, each job as its stories pass the harness.

  Every path, count and flag in it is checked against the repository before it's sent.
- **A plan that designs what people see defines the experience end to end before its sub-tasks**, grounded in today's
  code and the source's data, never in the look:
  - who comes to it, what brings them, where they come from, and what they need first;
  - its shape: what the first screen holds, in the order it's read, where the depth sits, decided with why and what lost;
  - each job, frame by frame, from what starts it to an outcome that shows, with every branch (a second person, a
    refusal, already done, no permission, a part that didn't load);
  - how it joins the rest of the app: the ways in, out and back;
  - each job's numbers today and its target.
- **Its sub-tasks follow the jobs**, not today's tabs or files, and **its checks cover only what it designs**.

**Why.** The session that writes a plan is seldom the one that carries it out. What the first knew and didn't write
down, the second works out again or guesses.

**Checked by.** review.

## CO-32 · What needs the owner goes under Needs you

**Rule.** What only the owner can give (a decision that isn't a design's, an approval, a plan to send, a critic to
start, a session to resume or reload) goes under a **Needs you** heading at the end of the reply, one item to a line,
each opening with what they're to do ("Approve …", "Resume …"). Nothing else goes there: never a design choice (CO-29),
never something between the sessions (CO-30).

**Why.** The owner is told once, without watching the sessions: their inbox hook turns each item into a notification.

**Checked by.** the owner's inbox hook (`templates/owner/owner-inbox.py`).
