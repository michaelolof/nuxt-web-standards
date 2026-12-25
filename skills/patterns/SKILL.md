---
name: patterns
description: Use for any screen work (a new screen, a change to one, a story, a review): the project's own pattern catalogue in design/PATTERNS.md, the system's parts and DESIGN.md it's built from, the departures, and the checks that enforce them.
---

# The pattern catalogue

Every screen is put together from the project's own patterns
([PRT-10](../../12-parts-and-patterns.md#prt-10--patterns-are-the-projects-own-in-one-catalogue),
[DSN-15](../../14-design.md#dsn-15--screens-are-put-together-from-the-catalogue)), each drawn one way in the whole app.
`design/PATTERNS.md` lists each pattern with its job and the components that draw it (in `app/components/patterns/`,
`app/components/shell/` and `app/components/ui/`) and their stories.

Read, before designing or changing a screen: the system's `DESIGN.md` (`design/DESIGN.md`), the principles
(`design/system/PRINCIPLES.md`), `design/PATTERNS.md`, `design/departures.md` and the lessons in force.

## Before you build

1. **Pick the pattern for the job** from `design/PATTERNS.md`, and open the components it names. If the catalogue has
   no pattern for the job, the new pattern is added to the catalogue and built in its layer first
   ([SYS-15](../../10-design-system.md#sys-15--a-change-reaches-the-system-before-any-screen)).
2. **Search before adding**: `pnpm inventory <words>` finds a part, pattern or component by name or words, in the
   project and in an adopted system. Use what's there; a part neither has goes in the review note as new, with why.
3. **Keep to the system**: tokens only ([SYS-10](../../10-design-system.md#sys-10--styles-read-tokens-never-values)),
   the type scale's sizes only ([FND-9](../../11-foundations.md#fnd-9--the-type-scale-is-closed)), the project's
   principles ([DSN-9](../../14-design.md#dsn-9--a-screen-holds-to-the-projects-principles)), every region's states
   ([DSN-10](../../14-design.md#dsn-10--every-region-says-where-it-stands)).
4. **A departure** from a pattern or the system's nearest gets a row in `design/departures.md` (the file, what it
   departs from, the user story, why) and a `standards-pattern-exception P-nn: <why>` comment at the place.

## The checks you'll meet

- **After every edit:** ESLint and Stylelint on the file (the after-edit hook).
- **In `pnpm lint`:** `pnpm standards:check` (every pattern names components that exist or says "not used"; every
  exception recorded; the tokens whole and current).
- **Before a hand-over:** `pnpm gate:fast`, `pnpm design:parity` for an adopted system's part, `pnpm audit:stories
  --changed`, `pnpm design:harness look`, the other widths and modes from Storybook's toolbar, and
  `pnpm test:visual --changed` with every moved baseline meant: only what you changed, once every item is built
  (IMP-8, IMP-18).
