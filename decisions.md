# Decisions

Why the standard is shaped the way it is, and what became of any rule that was withdrawn. A rule's own reason is its
**Why**, in its chapter.

## How it's shaped

- **It names no project.** A rule, its reason and its example hold for a reader who has never seen the project a
  correction came from ([ADO-9](16-adoption.md#ado-9--a-rule-that-holds-for-every-project-changes-here)). A project's
  own rules, with its owner's words, stay in its `AGENTS.md`
  ([ADO-5](16-adoption.md#ado-5--the-projects-own-rules-sit-in-agentsmd)).
- **What differs between projects is one config file**, never a blank in a rule. The rules stay word for word the same in
  every project, so a hash can say whether a copy has drifted
  ([ADO-3](16-adoption.md#ado-3--never-edit-standards), [ADO-4](16-adoption.md#ado-4--the-projects-facts-are-one-config-file)).
- **A pinned copy in the project, not a package.** Everyone, agents included, reads the rules where the code is, at the
  version the project is on, and nothing the app imports at runtime comes from here.
- **Some rules say Applies when.** A rule that holds only for one shape of project (a server that forwards to an
  upstream, a mock of it, changes a second person approves) says so at its chapter's head or on the rule, so the rest of
  the standard holds for every project.
- **Checks ship with the rules.** A rule that can be measured has a lint rule or a check here, with its tests. The rest
  say "review".
- **OpenDesign is required, with one exception.** A design runs on the whole harness or not at all
  ([DPR-1](11-design-process.md#dpr-1--design-runs-on-the-harness-or-not-at-all)). The exception is a machine without it,
  and only for a project that already has the layouts and parts the design reuses.
- **Setup never overwrites, and never rewrites `nuxt.config.ts`.** It's the project's own code, in any shape, so setup
  says what it lacks and the check holds it ([ADO-6](16-adoption.md#ado-6--setup-writes-the-wiring-and-never-overwrites)).

## Withdrawn rules

None yet.
