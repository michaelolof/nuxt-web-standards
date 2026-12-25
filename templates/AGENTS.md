# {{name}}

**Owner.** {{owner}}

Every person, model and agent working here reads this file first. The project follows the
[Nuxt web standard](https://github.com/michaelolof/nuxt-web-standards), pinned in [`.standards/`](.standards/README.md) at
version {{version}}. The standard is mandatory; where this file and the standard disagree, the standard wins, unless
a rule below narrows one of its rules and names it.

@.standards/RULES.md

## Where things are

| What | Where |
| --- | --- |
| The standard, its rules at a glance | [`.standards/RULES.md`](.standards/RULES.md) |
| The project's facts the standard reads | [`standards.config.mjs`](standards.config.mjs) |
| The design system's `DESIGN.md`: every token and design choice, read before any design, synced to OpenDesign | [`design/DESIGN.md`](design/DESIGN.md) |
| Screenshots, reports, logs, builds and anything else generated and not kept: never a tracked folder | `temp/`, ignored by git ([LAY-17](.standards/01-project-layout.md#lay-17--throwaway-output-goes-in-temp)) |
| The design system's brief, principles, audit and changelog | [`design/system/`](design/system/) |
| The design system's token source and resolver | [`design/tokens/`](design/tokens/) |
| The pattern catalogue's map to this project's components | [`design/PATTERNS.md`](design/PATTERNS.md) |
| The lessons in force | [`design/lessons.md`](design/lessons.md) |
| Departures from the design system | [`design/departures.md`](design/departures.md) |
| Design review notes | [`design/reviews/`](design/reviews/) |
| Plans, completion documents, audits, the register, the defects list | the `documents` paths in `standards.config.mjs` |

## The commands

`pnpm gate:fast` before every hand-over; `pnpm gate` before a merge. Every command and when to run it:
[AGT-9](.standards/19-agents.md#agt-9--the-commands).

Given several items, list them (`pnpm work start "<item>" …`), build them all first, marking each as it's built
(`pnpm work built <n>`), then check only what they changed, write down every issue as the next list, fix them all, and
re-check only what the fixes changed ([IMP-8](.standards/17-implementation-and-audits.md#imp-8--build-every-item-then-check-what-changed-and-narrow)).
Screens are tested and audited on what you changed only; every story runs only on the owner's words
([IMP-18](.standards/17-implementation-and-audits.md#imp-18--test-and-audit-only-what-you-changed)).

## This project's own rules

A rule that holds for this project alone, as `### OWN-n · <the rule>` with its **Rule.**, **Why.** and **Checked by.**
([ADO-5](.standards/20-adoption.md#ado-5--the-projects-own-rules-sit-in-agentsmd)). Its stores, its own server routes,
its allowed ways out of the app and the owner's rules for this project go here.

None yet.
