---
name: research
description: Use only when the owner asks for research on a named feature, in words ("research how staff refund an order") or with /research <feature>. Research is the opt-in layer before planning (RES-1 to RES-8). A council of separate sessions (product experience for, the newcomer against) is cross-examined blind on two models and settled by evidence. It writes documentation, user flows and a few grey wireframes, in the project's research folder. Never use it on your own initiative, as a step before a plan, or to design a screen.
---

# Research

You are the **chair**. The owner asked for research on one feature. Work out the best experience for it, judged
against the product's north star and global best practice, with a council that argues for and against. Then write it
up as one document. The rules are RES-1 to RES-8 in [21 · Research](../../21-research.md). Read that chapter whole
before you start.

`standards.config.mjs` gives the paths and the models:

- `documents.northStar` is the north star, `docs/north-star.md` by default.
- `documents.research` is the research folder, `docs/research` by default. Below, `<research>` stands for it.
- `research.sides` names the model the seats for sit on and the one the seats against do: Claude and Gemini by default.

## 0 · Before anything

1. **Only on the owner's words** (RES-1). The request names a feature. If it doesn't, ask which feature, in one
   line. Never start research yourself, and never make it a step before a plan.
2. **Read the north star whole.** If it's missing, stop: put "Approve the north star" under **Needs you**
   (RES-3).
3. **What you may read** (RES-2): the north star, the product's own documents (its spec, and the book of its domain
   where it has one), and the web.
4. **What you never read**: the code, the mock, the upstream's API and contracts, Storybook and today's screens. That
   holds for you as for every seat.
5. **No design harness** (RES-5): no OpenDesign tool, no Storybook, no critic. Wireframes are grey HTML in the
   document.
6. **Never commit, stage or branch**
   ([CO-19](../../18-collaboration.md#co-19--only-the-owner-commits)).
7. **Pick the feature's name**: lower case and hyphens, such as `refunds`. Everything goes in `<research>/<feature>/`,
   and the document is `<research>/<feature>.html`.

## 1 · The brief

Copy `templates/brief.md` to `<research>/<feature>/brief.md` and fill it in:

- the owner's words;
- the question in your own words;
- the lines of the north star the feature serves;
- the people;
- the seats.

**Two seats always sit:**

- **A**, product experience, for.
- **B**, the newcomer, against.

**Add the others in pairs:**

- **C**, the everyday expert, for, when the job is done many times a day.
- **D**, risk, against, when money moves, access changes or a step can't be undone.

Add both or neither. If only one of them seems needed, add both anyway, so the two sides stay equal (RES-6). Seats for
sit on `research.sides.for` and seats against on `research.sides.against`.

## 2 · The facts

Copy `templates/facts.md` to `<research>/<feature>/facts.md`. Write the facts every seat relies on, each with its
source from the product's documents or the web: who does the job, how often, what it's for, what a mistake costs, and
the targets. Then have the other model from yours spot-check at least ten of them:

```sh
pnpm research:seat <feature> facts.check --model <the other model> \
  --brief <research>/<feature>/briefs/facts.check.md \
  --with <research>/<feature>/brief.md --with <research>/<feature>/facts.md
```

Each seat's brief is a copy of the matching file in `seats/`, put in `<research>/<feature>/briefs/<name>.md` with the
feature's details filled in. The runner gives a seat only files from `<research>/<feature>/`, so never pass a file from
this skill's folder directly. Correct or drop every fact the check grades false or partly true before any seat starts.

## 3 · The seats for

Run A, and C if it sits, at the same time, each in the background. A seat takes from one to thirty minutes.

```sh
pnpm research:seat <feature> A --model <the side for's model> --brief <research>/<feature>/briefs/A.md \
  --with <research>/<feature>/brief.md --with <research>/<feature>/facts.md
```

The runner writes `<research>/<feature>/A.md` and `A.done`. It never tells the seat which model it's on, and the seat
brief tells it never to say. Which model sat which seat stays in `temp/research/`.

## 4 · The flows and the wireframes

From what the seats for found, write `<research>/<feature>/flows.md` (template: `templates/flows.md`). Each job goes
from its trigger to its outcome, step by step. Each step says what the person sees, what they decide, and what happens
next, including when it goes wrong. Describe what each step's screen shows in words, because the seats against read
the flows, not pictures.

Then draw a few wireframes, only at the steps where the person decides something. Use the sheet in
`templates/wireframes.css`: grey boxes, a system font, real words, and no tokens or colour. The words, the order and
the parts are meant; the look isn't (RES-5).

## 5 · The seats against

Run B, and D if it sits, at the same time. They get the flows and never the seats for's answers:

```sh
pnpm research:seat <feature> B --model <the side against's model> --brief <research>/<feature>/briefs/B.md \
  --with <research>/<feature>/brief.md --with <research>/<feature>/facts.md --with <research>/<feature>/flows.md
```

## 6 · Blind cross-examination

Each seat's answer is checked by the model that didn't sit it: the seats for by the side against's model, and the
seats against by the side for's. The brief is `seats/cross-examination.md`, with the seat's answer, the brief and the
facts:

```sh
pnpm research:seat <feature> A.review --model <the other model> --brief <research>/<feature>/briefs/A.review.md \
  --with <research>/<feature>/A.md --with <research>/<feature>/brief.md --with <research>/<feature>/facts.md
```

Each claim comes back graded true, partly true (with which part holds), false or unverified (RES-7).

## 7 · Disputes

A dispute is a claim one seat makes and another contradicts, or a claim the cross-examination grades false or partly
true while the seat stands by it. Each one goes to evidence or to a cold walk, for two rounds at most:

- **Evidence**: a seat runs again with the dispute as its brief and must bring a source, as `A.2`, `B.2` and so on.
- **A cold walk**: a fresh session, given only a persona and the flows, tries to finish the job and logs where it
  stalls. Use `seats/cold-walk.md` and name it `walk.1`, `walk.2` and so on. The walk runs on the other model from the
  seat whose claim it tests.

What two rounds don't settle is your call
([CO-29](../../18-collaboration.md#co-29--design-choices-are-the-designers)). Write down why each side won or lost. A
design choice never goes to the owner. Only a decision about scope or money does: whether the product should do
something at all, or something that costs money. It goes under **Needs you**, researched, with the options, your
recommendation and the case for each.

## 8 · The document, its audit and the ledger

1. Write `<research>/<feature>.html` from `templates/research.html`. Keep its nine sections, in order (RES-4), and its
   wireframe sheet. Every recommendation names its evidence, and says which line of the north star it moves. Calls you
   made yourself are marked as the chair's, with why.
2. Run the audit on the other model from yours, with `seats/audit.md`, `--with` the document and the seats' answers.
   It looks for anything dropped, softened or unsupported. Fix each thing it finds, or answer it in the ledger with
   evidence.
3. Run `pnpm research:key <feature>`. It writes `key.md`.
4. Fill in `ledger.md` from `templates/ledger.md`, and copy it into the document's last section: who sat each seat on
   which model, every dispute and what settled it, and any seat that ran on the other model because one wasn't
   installed.
5. Open the document in a browser at the widest and narrowest of `design.widths`, and in dark mode, before handing it
   over ([CO-6](../../18-collaboration.md#co-6--walkthroughs-as-html-pages)). Screenshots go in `temp/` and nowhere
   else.

## 9 · Hand-over

Tell the owner in a few lines: the link to the document, the recommendations that matter most, and what the council
couldn't settle and how you settled it. Under **Needs you** goes only a scope or money decision (§7). There are no tasks,
estimates or plan. If the owner then asks for a plan, it starts from the document
([DSN-7](../../14-design.md#dsn-7--the-journey-comes-first), [CO-4](../../18-collaboration.md#co-4--plan-before-work)).

## What every seat brief must keep

These are already in each file in `seats/`. Keep them when you fill one in:

- The persona, the question and the test.
- The five evidence rules (RES-7), word for word.
- The answer's form: claims as numbered rows, each with its source.
- **Never** name yourself or your model, ask anyone a question, write a heading called "Needs you", or propose a
  task, an estimate or a build.
- **Never** assume what the product looks like today. A seat has only its prompt and the web.
