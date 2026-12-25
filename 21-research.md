# 21 · Research

How the best experience for a feature is worked out before anything is planned, when the owner asks for it. Research
is a layer above planning, not a step in it. It works from the product's goals, its north star and global best
practice, never from today's code or what the upstream provides. A council of opposing personas argues it out, and
evidence settles every disagreement. What it produces is documentation: user flows, a few wireframes and the findings.

**Roles.**
- **The owner** asks for research on a feature, and owns the north star.
- **The chair** is the session the owner asked. It writes the brief and the facts, calls the seats, draws the flows,
  settles what evidence can't, and writes the document.
- **The seats** are separate sessions, each speaking as one persona, for or against. They never read each other.

The north star and the research live in the project's documents folder (`documents.northStar` and
`documents.research` in `standards.config.mjs`), and the models a seat can sit on are `research.models`.

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| RES-1 | Research runs only when the owner asks for it on a named feature, in words or with `/research`. It is never a step before a plan, a design or a change, and nothing waits for it. | review |
| RES-2 | Research reads the north star, the product's own documents and global best practice. It never reads the code, the mock, the upstream's API or Storybook, so what exists can't anchor what's best. | `pnpm research:seat` (gives a seat only its research's files), review |
| RES-3 | One document, the owner's, says who the product is for, what it exists to achieve, what good feels like, how we'd know, and what it isn't. It names the people research speaks as, and research is judged against it. | `pnpm research:seat` (refuses without it), review |
| RES-4 | One page per feature holds the question, the north star it serves, the facts, best practice with sources, the user flows step by step, a few wireframes, the council's findings, the recommendations and the ledger. It is never a task, an estimate or a build. | review |
| RES-5 | Research never opens OpenDesign, Storybook or the standing critic, and the design guard doesn't apply to it. Its mockups are grey wireframes in the document itself: their words, order and parts are meant, their look isn't. | the design guard (its paths), review |
| RES-6 | A chair and seats run apart, as fresh sessions: product experience for, the newcomer against, and paired seats the feature needs. Seats never read each other, and each is cross-examined blind, by another model where one is installed. | `pnpm research:seat`, review |
| RES-7 | Every claim carries its source or is marked unverified, and is graded at its source. A dispute goes to evidence or a cold walk, two rounds at most. Then it's the chair's call, written with why; only scope and money go to the owner. | review |
| RES-8 | `pnpm research:seat` runs a seat's brief on a named model, read-only, writing its answer and a `.done` beside it. The owner's request for research is the ask CO-16 needs for its seats. | `tools/research.test.mjs`, review |

## RES-1 · Research is the owner's to ask for

**Rule.**
- Research runs only when the owner asks for it on a named feature, in words ("research how a shop's staff refund an
  order") or with `/research <feature>` (the `research` skill). No session starts it on its own, and no session
  proposes it unless asked.
- It is never a step before anything else. A plan ([CO-4](18-collaboration.md#co-4--plan-before-work)), a design or
  a change goes ahead without it, and nothing waits for it.
- Where research exists for the work, the plan that follows starts its journey from the research's flows
  ([DSN-7](14-design.md#dsn-7--the-journey-comes-first)), and fits them to what the source provides. What the source
  lacks goes where it goes today: a requirement for the upstream, or the feature requests for later.

**Why.** Research costs a council's time, and most work doesn't need it: a fix, a change inside an area already
understood, or a screen whose journey is settled. Made a step, it would hold every change hostage to a layer whose
value is in the few features where the experience is still an open question. So the owner, who sees which features
those are, asks for it.

**Checked by.** review.

## RES-2 · Research starts from the goals, never from what's built

**Rule.**
- Research reads:
  - the north star (RES-3);
  - the product's own documents: its spec, and the book of its domain where it has one;
  - published research, guidelines and studies;
  - how the best products handle the same job.
- It never reads the code, the mock, the upstream's API or contracts, Storybook, or today's screens.
- A seat is given only its research's own files (`documents.research/<feature>/`). `pnpm research:seat` refuses any
  other, and runs each seat in an empty folder of its own with only the web to read (RES-8).

**Why.** What already exists anchors whoever reads it: research that starts from today's screens ends up proposing
today's screens, slightly improved. What the code can do is the plan's question, answered after the research, never
before it.

**Checked by.** `pnpm research:seat` (a file from outside the research is refused), review.

## RES-3 · The north star

**Rule.**
- The north star (`documents.northStar`, by default `docs/north-star.md`) says:
  - who the product is for;
  - what it exists to achieve, for them and for the business;
  - what good feels like to the person using it;
  - how we'd know: measures, not features;
  - what the product isn't;
  - the people research speaks as, at least the newcomer and the everyday expert.
- It is the owner's: it changes only with the owner's approval.
- Research is judged against it. A brief quotes the lines of the north star the feature serves, and every
  recommendation says which line it moves.

**Why.** Without a written goal, "best" means whatever each seat assumes, and the council argues past itself. The goals
and the people are kept in one document because the seats speak as the people and are judged against the goals.

**Checked by.** `pnpm research:seat` (refuses to run without the north star), review.

## RES-4 · A research document is documentation

**Rule.**
- Each piece of research is one page, `documents.research/<feature>.html`, standalone like a plan
  ([CO-6](18-collaboration.md#co-6--walkthroughs-as-html-pages)). It holds, in order:
  1. **The question**: the owner's words, and the lines of the north star it serves.
  2. **The people**: who does the job, and who the seats spoke as.
  3. **The facts**, each with its source and its spot-check.
  4. **Best practice**: how the best products and the published research handle the job, each with its source.
  5. **The user flows**: each job from its trigger to its outcome, step by step, saying what the person sees, decides
     and gets next, including when it goes wrong.
  6. **The wireframes** (RES-5): a few, only at the steps where the person decides.
  7. **The council**: each seat's strongest findings, their grades, each dispute and what settled it.
  8. **Recommendations**: each with its evidence, and the chair's calls marked as the chair's, with why.
  9. **The ledger**: who sat each seat on which model, what was disputed and what settled it.
- The working files sit beside the page, in `documents.research/<feature>/`:
  - `brief.md` and `facts.md`;
  - each seat as `A.md`, `B.md` and so on, with a `.done` file beside each;
  - each cross-examination as `A.review.md` and so on;
  - `key.md`, written last;
  - `ledger.md`.
- It never holds a task, an estimate, a component, a story or a comparison with what's built. Those belong to a plan,
  if the owner asks for one.

**Example.** `docs/research/refunds.html` for "research how a shop's staff refund an order": three flows (a whole
order, part of one, a refund that fails at the bank), two wireframes (choosing what to refund; confirming the amount
and where it goes), four seats, two disputes settled by a cold walk, and nine recommendations, each naming its source
and the line of the north star it moves.

**Why.** Research decides what the experience should be; a plan decides how to build it. Mixed, the plan's
constraints leak back into the research, and the research's open questions stall the plan.

**Checked by.** review.

## RES-5 · Research needs no design harness

**Rule.**
- Research never opens OpenDesign, Storybook or the standing critic
  ([DPR-1](15-design-process.md#dpr-1--design-runs-on-the-harness-or-not-at-all),
  [DPR-11](15-design-process.md#dpr-11--the-standing-critic)). The design guard covers only designs (`app/` parts and
  styles, and `design/`), and research lives in the documents folder, so it never applies.
- Its mockups are wireframes drawn in the document itself: grey boxes, a system font, no tokens and real words. Their
  words, order and parts are meant; their look isn't. The research skill holds the sheet they're drawn with
  (`skills/research/templates/wireframes.css`).
- A wireframe is drawn only at a step where the person decides something. A flow is told in words first.

**Why.** Research is documentation and user flows, and the harness exists to make screens. Wireframes in the design
system's look would read as an approved design and would settle the look before the design step, which owns it.

**Checked by.** the design guard (`tools/design-harness.mjs`, its paths), review.

## RES-6 · A council for and against

**Rule.**
- The chair calls the seats. Two always sit:
  - **Product experience** (for): the best global practice for the job, aimed at the north star. It asks what the
    simplest complete experience is, and who does it best today. Each recommendation cites a named product's flow,
    and where it can be seen, or a published study or guideline.
  - **The newcomer** (against): the north star's first-week user, untrained, reading every word literally, who needs
    to be guided. It walks every flow cold and logs each stall: the step, what they expected, and the word they
    didn't know.
- The chair adds seats in pairs, one on each side, when the feature calls for them:
  - **The everyday expert** (for), when the job is done many times a day. Is it still fast the hundredth time?
  - **Risk** (against), when money moves, access changes or a step can't be undone. What's the worst wrong outcome,
    and what stops it?
- Each seat is a fresh session, run through `pnpm research:seat` (RES-8). It reads only what it's given: the brief,
  the facts, its own seat brief, the flows where it's a seat against, and the web. A seat against sees the flows and
  wireframes, never the reasoning of the seats for.
- Seats for run on `research.sides.for` and seats against on `research.sides.against` (Claude and Gemini by default),
  so the critique never shares the author's blind spots.
- The facts are spot-checked by a session on the other model, at least ten of them, before any seat starts.
- Each seat's file is cross-examined by a session on the model that didn't sit it. Files are lettered A, B, C and so
  on, never named by model. The key from letter to model is written last, in `key.md`.
- The chair's document is audited by a session on the other model, for anything dropped, softened or unsupported.
- Where a model isn't installed or isn't signed in, its seats run as fresh sessions of the other model, and the ledger
  says so.

**Example.** "Research how a shop's staff refund an order": money moves and support does it many times a day, so the
chair calls four seats. A, product experience, and C, the everyday expert, sit on Claude; B, the newcomer, and D,
risk, sit on Gemini. Gemini cross-examines A and C, Claude cross-examines B and D, and Gemini audits the chair's
document.

**Why.** A design argued only by its author is judged by the reasons that produced it. Opposing seats test it from
where it's weakest: the person who has never seen it, and what goes wrong. In practice, a second session of the same
model catches too little as a reviewer, while another vendor's model finds the holes the first missed. Splitting the
sides between two models, each checked by the model that didn't sit it, puts the blind spots on opposite sides of the
table. Letters instead of model names keep a cross-examiner from grading the model rather than the claim.

**Checked by.** `pnpm research:seat` (a seat's answer is never overwritten), review.

## RES-7 · Evidence settles, never votes

**Rule.**
- Five rules hold every seat, cross-examination and audit:
  1. Every claim carries its source: a link, a cited study or guideline, a named product's flow, or a cold walk's
     log. A claim without one is marked unverified.
  2. The cross-examiner checks each source itself.
  3. "No problems found" counts only with a list of what was checked.
  4. Every seat gives its strongest objection, even when it agrees overall.
  5. "Another seat already checked it" isn't evidence.
- Every claim is graded true, partly true (saying which part holds), false or unverified.
- A dispute goes to evidence or to a cold walk, for two rounds at most. In a cold walk, a fresh session given only a
  persona and the flows tries to finish the job and logs where it stalls.
- What neither settles is the chair's call, written with why each side won or lost: a design choice is the
  designer's, never the owner's ([CO-29](18-collaboration.md#co-29--design-choices-are-the-designers)). Only a
  decision about scope or money goes to the owner, researched: the options, the recommendation and why.
- The newcomer and the everyday expert pull in opposite directions, and neither wins by default. The north star sets
  how much each one weighs, and evidence settles each case.

**Why.** Facts settle disagreements; votes and confidence don't. A council that counts seats rewards whichever side
has more of them, and one that weighs confidence rewards the model that sounds surest. Most of what goes wrong in
such a council is the half-truth: a claim that's right but overstated, or missing a condition. So a grade says which
part holds, and a dispute that won't settle on evidence ends with a written call rather than a third round.

**Checked by.** review.

## RES-8 · One command runs every seat

**Rule.**
- `pnpm research:seat <feature> <name> --model <model> --brief <file> [--with <file>]...` runs a seat:
  - It writes the brief, then the north star, then each `--with` file into the seat's prompt, and runs the model
    headless in an empty folder of its own, as `research.models` says. By default:
    - Claude: `claude -p --tools WebSearch,WebFetch --allowedTools WebSearch,WebFetch`, with hooks off, the prompt on
      its input. The web is its only tool.
    - Gemini: Antigravity's `agy --mode plan --sandbox -p <prompt>`, found on `PATH` or in `~/.gemini/bin/`. `agy`
      takes its prompt straight after `-p`.
  - It writes the model's answer to `<name>.md` in the research's folder, then `<name>.done`. Which model sat the seat
    is kept in `temp/research/<feature>.json`, outside the research's folder, until `pnpm research:key <feature>`
    writes `key.md` for the ledger.
  - It refuses when the north star is missing (RES-3), when a file it's given is outside the research's folder
    (RES-2), or when the seat's answer already exists.
  - It says which model is missing when one isn't installed.
- The same command works from any editor, so one way runs every seat
  ([IMP-3](17-implementation-and-audits.md#imp-3--one-way-to-do-each-job)).
- The owner's request for research is the ask [CO-16](18-collaboration.md#co-16--do-the-work-yourself) needs:
  research's seats are sub-agents the owner asked for, run through this command and named in the ledger.

**Why.** A seat run by hand differs from session to session: which tools it had, what it could read, whether it
finished. One command makes every seat the same: read-only, given only its brief, its answer in a known file, and a
`.done` file to say it finished. A seat that can't edit anything writes only its own answer, and hooks are off so a
seat's answer never sets off the owner's own notifications.

**Checked by.** `tools/research.test.mjs`, review.
