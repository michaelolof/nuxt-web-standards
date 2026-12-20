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
| The pattern catalogue's map to this project's components | [`design/PATTERNS.md`](design/PATTERNS.md) |
| The lessons in force | [`design/lessons.md`](design/lessons.md) |
| Departures from the design system | [`design/departures.md`](design/departures.md) |
| Design review notes | [`design/reviews/`](design/reviews/) |
| Plans, completion documents, audits, the register, the defects list | the `documents` paths in `standards.config.mjs` |

## The commands

`pnpm gate:fast` before every hand-over; `pnpm gate` before a merge. Every command and when to run it:
[AGT-9](.standards/15-agents.md#agt-9--the-commands).

## This project's own rules

A rule that holds for this project alone, as `### OWN-n · <the rule>` with its **Rule.**, **Why.** and **Checked by.**
([ADO-5](.standards/16-adoption.md#ado-5--the-projects-own-rules-sit-in-agentsmd)). Its stores, its own server routes,
its allowed ways out of the app and the owner's rules for this project go here.

None yet.
