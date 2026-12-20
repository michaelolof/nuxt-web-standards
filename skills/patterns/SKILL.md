---
name: patterns
description: Use for any screen work (a new screen, a change to one, a story, a review): the standard's pattern catalogue (P-01 to P-19), the project's map of each pattern to its own components in design/PATTERNS.md, the shared parts that carry them, and the checks that enforce them.
---

# The pattern catalogue

Every screen is put together from the standard's patterns
([DSN-21](../../10-design.md#dsn-21--the-pattern-catalogue)), each drawn one way in the whole app. The project's
`design/PATTERNS.md` maps each pattern to the components that draw it (in `app/components/patterns/`,
`app/components/shell/` and `app/components/ui/`) and their stories, and adds the project's own after them.

Read `design/PATTERNS.md`, `design/departures.md` and the lessons in force before designing or changing a screen.

## Before you build

1. **Pick the pattern for the job** from the catalogue: a listing or work queue (P-01), a record (P-02), approval by a
   second person (P-03), history (P-04), bulk actions (P-05), search across records (P-06), a form of many parts
   (P-07), states (P-08), the shell (P-09), an overview (P-10), a control in force (P-11), dialogs (P-12), side sheets
   (P-13), before and after (P-14), file preview (P-15), a case review (P-16), the door and account security (P-17),
   secrets and high-risk changes (P-18), actions (P-19). Then open the components `design/PATTERNS.md` names for it.
2. **Search before adding**: `pnpm inventory <words>` finds a part, pattern or component by name or words, in the
   project and in the design system. Use what's there; a part neither has goes in the review note as new, with why.
3. **Keep to the across-every-screen rules** under the catalogue in DSN-21: the type scale's four sizes, a status as
   the design system's tag, links that look like links, one primary action per surface, states in place.
4. **A departure** from a pattern or the design system's nearest gets a row in `design/departures.md` (the file, what
   it departs from, the user story, why) and a `standards-pattern-exception P-nn: <why>` comment at the place.

## The checks you'll meet

- **After every edit:** ESLint and Stylelint on the file (the after-edit hook).
- **In `pnpm lint`:** `pnpm standards:check` (every pattern mapped or marked "not used", the components named exist,
  every exception recorded).
- **Before a hand-over:** `pnpm gate:fast`, `pnpm design:parity` for a UI part, `pnpm audit:stories --filter
  <changed stories>`, and `pnpm design:harness look` at 1440×900, 375×812 and dark.
