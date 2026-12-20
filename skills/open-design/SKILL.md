---
name: open-design
description: Use for any task or plan that designs or changes how the project looks or reads (a screen, a part, a story, a style, a design plan, a design review), and whenever the owner runs /open-design with a plan id or a defect. It makes the design harness mandatory and says how each step is done, OpenDesign through its own MCP tools, its craft rules read whole, Storybook looked at in its frame, and the standing critic. A hook (DPR-1) refuses every design change and every hand-over the session hasn't earned, from the session's own record.
---

# Design on the harness, or not at all

Every design is made on one harness ([DPR-1](../../11-design-process.md#dpr-1--design-runs-on-the-harness-or-not-at-all)):
**OpenDesign**, its **craft rules**, **Storybook** and the **standing critic**. Nothing here is optional, and none of
it is the owner's to start or choose ([CO-29](../../14-collaboration.md#co-29--design-choices-are-the-designers)).

The design guard (`.standards/hooks/design-guard.mjs`) runs before every tool call and reads only the session's own
record since its last compaction:

| The call | Refused until, in this context |
| --- | --- |
| A change to a design: a `.vue` in `app/features`, `app/components`, `app/pages` or `app/layouts`; a style in `app/assets`; anything in `design/` except the review notes, the lessons and throwaway concepts. By an edit, a write, or a command that writes (`sed -i`, `python`, `cp`, `--fix`, a redirect…) | OpenDesign's own tools answered; `pnpm design:harness open` passed; each craft rule was read whole with the Read tool |
| A hand-over by a session that changed a design: a completion document, Requires approval on a plan or the register, or `pnpm critique:clock ready <plan> --last` | Since its last design change: `pnpm design:harness look` passed and every image it drew was opened (or Playwright's tools opened the story frames, at a phone's width and in the dark theme); `pnpm audit:stories --filter` passed; `pnpm gate:fast` passed; and, for the owner's hand-over, the critic was given the close |

A step counts only when it ran and kept its exit status: nothing after it (`| tail`, `; echo`, `|| true`) may hide a
failure. Compaction closes the harness: open it again, and read the craft rules again, before the next change. Don't
look for a way round the guard; a design changed through a route it can't see is still a breach of DPR-1.

**The one exception.** On a machine where OpenDesign isn't installed, and only for a project that already has the
layouts (`app/layouts/`) and parts (`app/components/ui/`) a design reuses, `pnpm design:harness open` says so and the
guard skips OpenDesign's steps. The design is drawn from those layouts and parts, and looked at, audited, gated and
critiqued the same. A project with nothing to reuse installs OpenDesign first; the guard refuses until it does.

## 1 · Open the harness, before anything is drawn

1. **OpenDesign, through its own tools.** Call `get_active_context`, then `list_skills`. If the session has no
   OpenDesign tools, it was started without the folder's `.mcp.json` servers enabled: say so in one line, put "Restart
   this session so OpenDesign loads" under **Needs you**, and draw nothing until it's restarted. In production design
   OpenDesign is read, never run: never `start_run`, `write_file` or anything that generates (that's
   `open-design-creator`'s, for explorations).
2. **`pnpm design:harness open`**. It checks that OpenDesign answers and that this folder's Storybook answers, and
   lists the craft rules. When the owner's Storybook is down, never start it
   ([CO-20](../../14-collaboration.md#co-20--hands-off-what-you-didnt-start)): start your own on a free port
   (`node .standards/tools/ports.mjs free`) with its own `CACHE_DIR`, pass `--port`, and stop it when you're done.
3. **Read every craft rule it lists, whole, with the Read tool**: typography, typography hierarchy, colour, state
   coverage, laws of UX and the accessibility baseline for every design; form validation for a form; animation
   discipline for motion.
4. **Read the project's own**: `design/PATTERNS.md` (the catalogue's map), `design/departures.md`, `design/lessons.md`
   (the lessons in force), and the plan's experience, end to end. Search before building a part: `pnpm inventory <words>`.

Where the design system and a craft rule disagree, the design system wins on the value, and the craft rule's purpose is
met another way or the departure is written down with why.

## 2 · Draw

Vue single-file components and their stories, in the layers [CMP-1](../../04-layers.md) names; screens are business
logic only. The plan is the brief; the journey comes before the controls
([DSN-17](../../10-design.md#dsn-17--the-journey-comes-first)). A screen starts from the design system's nearest, and
every pattern from the catalogue ([DSN-21](../../10-design.md#dsn-21--the-pattern-catalogue)).

**Starting from an OpenDesign concept** (`open-design-creator`): read the chosen concept as a visual reference only;
never copy its HTML or CSS into `app/`. Map every region onto the project's parts, use the design system's tokens, read
the mock live, verify on this full harness, and delete the throwaway concept once it's built.

## 3 · Look, for every story the change touches

1. **`pnpm design:harness look <story id> …`** (add `--port` for your own Storybook): errors first, then overflow at
   1440, 1024 and 390 (the page, and every cell clipped without an ellipsis), then full-page images at 1440×900, at
   375×812 and at 1440×900 dark. It fails on any error or overflow: fix those first.
2. **Open every image it lists with the Read tool**, and look.
3. **Critique what you see** against the craft rules and the standard, in the review note's "Against the craft rules":
   for each, what holds, what was fixed, any departure with its reason. Count what the craft rules make you count: one
   dominant entry point per region; no co-primaries; at least two hierarchy vectors; the four sizes
   ([DSN-11](../../10-design.md#dsn-11--four-sizes-each-with-one-job)); the accent used sparingly; contrast; every
   list, table, card, form and panel drawn loading, empty, error, populated and at its edge; focus and labels; motion
   with a purpose.
4. Change the component and look again, until nothing is left to fix.

## 4 · Measure what looking misses

- ESLint and Stylelint (the after-edit hook); `pnpm design:parity` for a UI part you changed;
- `pnpm audit:stories --filter <story id> …`: only the stories you changed
  ([IMP-9](../../13-implementation-and-audits.md#imp-9--an-audit-numbers-every-finding)).

## 5 · The critic, once every job is built

A plan is built in one go and checked in one go
([IMP-8](../../13-implementation-and-audits.md#imp-8--build-the-whole-plan-then-check-it-once)). Build every job; then
run sections 3 and 4 once over all their stories, fix everything, and re-run once.

1. `pnpm critique:clock ready <plan> J-n` for each job, and carry on. Never wait.
2. The critic writes rows in the review note's critique table and sends you one line. Fix them all in one pass, then
   `pnpm critique:clock fixed <plan> J-n`; it re-checks once.
3. Every lesson in force holds in your area: look at your stories against each.
4. If `ready` says no critic holds the seat, put "Start the critic: /critique" under **Needs you**, and carry on.
5. A plan whose critique has closed is drawn again only at the owner's word:
   `pnpm critique:clock reopen <plan> "<their words>"`.

## 6 · Hand over

`pnpm gate:fast`, then `pnpm critique:clock ready <plan> --last` (the critic's close, within 30 minutes). Only then
the completion document and Requires approval, never Done
([CO-10](../../14-collaboration.md#co-10--only-the-owner-marks-done)). The guard checks each of these.

## A plan that designs

A design plan carries the harness as its own sub-tasks, so the session that builds it can't skip them
([CO-31](../../14-collaboration.md#co-31--a-plan-is-written-for-the-session-that-carries-it-out)): open the harness;
each job drawn, looked at, measured and given to the critic; the review note's "Against the craft rules"; the close.
