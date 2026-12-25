# Departures

Where this project departs from its system's nearest pattern or part
([DSN-4](../.standards/14-design.md#dsn-4--a-screen-starts-from-the-systems-nearest)), or, for an adopted system, from
the system's own code ([CMP-3](../.standards/04-layers.md#cmp-3--the-ui-layer-is-the-design-systems-parts)). Each row
names the file, what it departs from, the user story that needs it and why the nearest wouldn't do. A
`standards-pattern-exception <id>:` comment in the code needs its row here, and `pnpm design:parity` accepts a UI
part's difference only when its path is listed.

| File | Departs from | User story | Why the nearest wouldn't do |
| --- | --- | --- | --- |
