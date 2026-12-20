---
name: open-design-creator
description: Use when exploring new screens, layouts or visual directions with OpenDesign's generation (design briefs, brainstorming, creative direction, start_run, write_file, its desktop canvas). Produces throwaway concepts in Storybook's Explorations section (git-ignored), and hands off to /open-design once a direction is chosen, to build it as real components and stories.
---

# OpenDesign creator: explore freely, build cleanly

Use this skill for **explorations**, never to ship a production screen
([DPR-15](../../11-design-process.md#dpr-15--explorations-are-quick-tests-in-their-own-section)). Production screens
and parts are built with `/open-design`, as real components and stories.

Loading this skill unlocks OpenDesign's write and generation tools (`collect_brief`, `confirm_brief`, `start_run`,
`cancel_run`, `create_project`, `create_artifact`, `write_file`, `delete_file`) in the design guard. `delete_project`
stays refused: delete a project in OpenDesign's own app.

## 1 · Give OpenDesign the design system

Before a new project or run, make sure OpenDesign has the project's design system: its tokens, its type scale, its
parts and its brand assets, from the design system's copy (`designSystem.source` in `standards.config.mjs`). Never copy a
generated screen back into the app.

## 2 · Explore with OpenDesign's own skills

1. Choose the skill with `list_skills`: brainstorming (competing alternatives), a design brief, a design consultation,
   or creative direction.
2. Gather the brief with `collect_brief` and `confirm_brief`, unless the owner asked to skip it.
3. Create the project with the design system, then commission the run with `start_run` (an agent from `list_agents`,
   and one request id reused if the call times out).
4. Runs take minutes: poll `get_run` every 30 to 60 seconds; never cancel early and hand-write the HTML instead.

## 3 · Into Storybook's Explorations

Concepts land in `design/explorations/concepts/<slug>/`, which git ignores, and show in Storybook's Explorations
section in an isolated frame at 1440, 1024 and 390. Nothing in the app imports from `design/explorations/` (ESLint
holds it).

## 4 · Choose, then hand off to `/open-design`

- Compare the concepts against the user stories, the pattern catalogue and the craft rules, and choose the direction
  yourself, with why it wins and what lost ([CO-29](../../14-collaboration.md#co-29--design-choices-are-the-designers)).
  When the owner runs this skill to explore with you, show the concepts in Storybook.
- Once a direction is chosen, switch to `/open-design`: real Vue components in their layers, the mock read live, the
  design system's tokens, the look, the audit and the standing critic. Delete the concept's folder once it's built.
