# Patterns

This project's pattern catalogue
([PRT-10](../.standards/12-parts-and-patterns.md#prt-10--patterns-are-the-projects-own-in-one-catalogue)): each
recurring job the product does, built once from the system's parts and drawn one way on every screen. The patterns are
the project's own, found from its screens and its principles; the standard names none.

Each row gives the pattern's ID (`P-01` on), its job, and the components that draw it (as
`` `app/components/…/Name.vue` ``) with their stories, or says "not used" and why. `pnpm standards:check` fails on a
row that names no component and doesn't say "not used", and on a component named here that doesn't exist.

Under the table, each pattern has its section: its job, its anatomy (the parts it's made of, in order), when to use it
and when to use another, and its states.

| ID | Pattern | Components and stories |
| --- | --- | --- |
