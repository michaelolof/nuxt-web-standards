# 02 · Style and naming

How code is formatted, typed, shaped and named, and what its comments say. The tools fix most of it on save; the rest
is what a reader needs to understand the code without asking.

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| STY-1 | ESLint (with Stylistic) and Stylelint format everything: 4 spaces, double quotes, semicolons, trailing commas on multi-line lists, 120 columns, LF, and no final newline in JavaScript, TypeScript and Vue files. No Prettier. | ESLint, Stylelint, EditorConfig |
| STY-2 | TypeScript is strict, with `exactOptionalPropertyTypes` and `noUncheckedIndexedAccess`: no `any`, no `as` but `as const`, no `!`, no `enum`, `type` rather than `interface`, and every type derived from its source. | typecheck, `pnpm standards:check`, type-aware ESLint |
| STY-3 | Name values; don't nest them: a call's result, or an object built for a call, is named in a `const` before it's passed on. An arrow's expression body is for one simple thing. | `standards/no-nested-calls` |
| STY-4 | An object with three or more properties, and a chain of three or more calls, puts each on its own line. | `standards/object-per-line`, `standards/chain-per-line` |
| STY-5 | A function's signature stays on one line within 120 columns; when it doesn't fit, shorten it. | `@stylistic/max-len`, `standards/one-line-signature` |
| STY-6 | A named function is a declaration and an arrow is only an argument; at most three positional parameters, then one typed object; no boolean flag parameters; return early; blank lines around blocks. | `func-style`, `prefer-arrow-callback`, `standards/max-params`, `@stylistic/padding-line-between-statements` |
| STY-7 | A name says what the thing does or is, in plain words, so it reads without its comment. An action is a verb and what it acts on; never a phrase that needs decoding, never a bare verb for a function another file calls. | review |
| STY-8 | Named exports only (default only where a framework needs one), `import type` for types, aliases rather than `../`, no barrel files, imports in groups. | ESLint, review |
| STY-9 | A comment explains a non-obvious why. No history, no `TODO`, no commented-out code, no plan, task or prompt wording; a change fixes the comments it makes wrong. | `no-warning-comments`, `standards/no-process-comments`, review |
| STY-10 | `undefined` means not given and is left out; `null` means known to be empty. | typecheck, review |
| STY-11 | Money crosses between integer minor units and decimal text through one module; dates travel as ISO 8601 UTC; ids are opaque. | `standards/no-minor-unit-math`, review |

---

## STY-1 · The tools format everything

**Rule.**
- ESLint with Stylistic formats JavaScript, TypeScript and Vue; Stylelint formats SCSS. The rules in
  `.standards/lint/eslint.mjs` and `.standards/lint/stylelint.mjs` are authoritative, with matching EditorConfig
  settings (`.standards/templates/editorconfig`). There is no Prettier.
- Nuxt's ESLint module composes them (`eslint.config.mjs` is `withNuxt(...standardsEslint(config))`), with Nuxt's own
  formatting off: `@nuxt/eslint` in `nuxt.config.ts`'s modules and `eslint: { config: { stylistic: false } }`, its
  standalone mode left on. Setup adds the package; `nuxt.config.ts` is the project's own code, so setup says what it
  lacks and the project makes the change.
- 4 spaces, never tabs; double quotes (template literals allowed); semicolons always; trailing commas on every
  multi-line list, object, parameter list and type; braces always, opening on the same line; parentheses around every
  arrow's parameters; no space before a named function's parentheses.
- 120 columns at most; long URLs and strings may run over.
- LF line endings, no trailing spaces, at most one blank line in a row.
- JavaScript, TypeScript and Vue files end **without** a final newline; every other file ends with one.
- Vue templates: one attribute per line once a tag has more than one; the closing bracket on its own line; components
  with no content self-close; attributes in Vue's recommended order.
- SCSS: one declaration per line, properties in alphabetical order, a blank line before each rule.
- Lint warnings fail like errors.

**Why.** Formatting is never discussed in review: the tools decide, and fix on save.

**Checked by.** ESLint, Stylelint, EditorConfig; `pnpm lint:fix` fixes most of it; `pnpm standards:check` (Nuxt's
config loads its ESLint module with its formatting off).

## STY-2 · Strict TypeScript, types from their source

**Rule.**
- `strict`, `exactOptionalPropertyTypes` and `noUncheckedIndexedAccess` are on everywhere. `list[0]` may be
  `undefined`: check it. An optional property is present with a value or absent, never set to `undefined`.
- The typecheck reads the design's code too, which Nuxt's own configs leave out: `nuxt.config.ts` adds `design/` and
  `.storybook/preview.ts` to the browser's context (`typescript.tsConfig.include`), and `.storybook/main.ts` and the
  visual gate's files to Node's (`typescript.nodeTsConfig.include`).
- No `any` (use `unknown` and narrow it), no `as` casts except `as const`, no `as unknown as`, no non-null `!`.
- `type`, never `interface`. Unions of string literals, never `enum`.
- `import type` for imports used only as types.
- `readonly` arrays for parameters a function doesn't change; `satisfies` to check a value without widening it.
- Types are written once, where the data is defined, and flow everywhere else by inference: a contract's input and
  result from its zod schemas, a schema's type from `z.infer`, a generated contract's from its generated file. Never
  write a shape twice.

**Example.** A record's type, taken from the contract it's read with:

```ts
/** One order, as its record reads it. */
export type OrderRecord = NonNullable<ContractResult<typeof GET_ORDER>>;
```

**Why.** A cast or a hand-written copy of a shape is a claim the compiler can't check. When the source changes, the
copy keeps compiling and lies.

**Checked by.** `pnpm typecheck`; `pnpm standards:check` (the typecheck reads each of those that exists); type-aware
ESLint (`no-explicit-any`, `consistent-type-assertions`,
`no-non-null-assertion`, `consistent-type-definitions`, `consistent-type-imports`, the `no-unsafe-*` rules,
`no-floating-promises`, `switch-exhaustiveness-check`).

## STY-3 · Name values; don't nest them

**Rule.**
- Code says one thing per line. A call's result, an object built for a call, or a value formatted for one is named in
  a `const` first, then passed, at any depth: inside an object or array passed as an argument, and inside a template
  literal passed as one. Wrapping arguments onto separate lines doesn't make nesting readable; naming them does.
- Nesting stays only where it's how the code reads: zod schemas, plain conversions (`` `${String(count)} rows` ``),
  `Math`, assertions, `Promise.all` lists, calls without arguments, and stories' play functions.
- An arrow's expression body is for one simple thing (`(row) => row.id`). Anything that needs a name gets a block body.
- Keep evaluation as it was: a call that runs only sometimes (`a ? f(x) : y`, `a?.f(x)`) is named inside its branch,
  never hoisted above the condition.

**Why.** Code packed to the column limit and wrapped only where lint objects is hard to read. A named value says what
it is; a nested call makes the reader work it out.

**Example.**

```ts
async function saveLine(orderId: string, lineId: string | null, details: Details): Promise<void> {
    const lines = linesWith(orderId, lineId, details);
    const body = { lines };

    await saveOrder(orderId, body);
}
```

**Checked by.** `standards/no-nested-calls`, in Vue templates too.

## STY-4 · Objects and chains, one item per line

**Rule.**
- An object literal with three or more properties puts each on its own line. A table's rows may stay on one line when
  every value is plain and the object is an entry in a list or registry, so the table reads down its columns.
- A chain of three or more calls puts each call on its own line, starting at the first. zod schemas and assertions
  stay on one.

**Example.**

```ts
const customerOrders = {
    kind: "customer",
    id: customerId,
    view: { tab: "orders" },
};
```

**Checked by.** `standards/object-per-line`, `standards/chain-per-line` (both fixed automatically).

## STY-5 · One-line signatures

**Rule.** A function's signature (its name, parameters and return type) stays on one line within 120 columns. When it
doesn't fit, shorten it: fewer parameters (one typed object), a named type, a shorter import alias, no `async` when it
only returns a promise. Never put each parameter on its own line.

**Why.** A signature is read at a glance. One spread over many lines hides what the function takes behind layout.

**Example.**

```ts
async function uploadOrderFile(at: OrderFile, file: File): Promise<void> {
```

**Checked by.** `@stylistic/max-len`, `standards/one-line-signature`. An existing multi-line signature is fixed when its
file is touched.

## STY-6 · Function shape

**Rule.**
- A named function is a `function` declaration. An arrow is only an argument (a callback). This holds for inner
  functions too.
- At most three positional parameters. Beyond that, one object whose type names them. Never a boolean flag parameter:
  split the function or name the choice in the object.
- `async`/`await`, never `.then()` chains.
- A function does one thing. A block you'd put a comment above is probably its own function.
- Return early rather than nesting `if` blocks.
- A blank line before a `return`, after declarations, and around `if`, `for`, `while`, `try` and nested functions.

**Why.** One consistent shape for functions, parameters and spacing means a reader never stops to decode style.

**Checked by.** `func-style`, `prefer-arrow-callback`, `standards/max-params` (three),
`@stylistic/padding-line-between-statements`.

## STY-7 · Names say what things do

**Rule.**
- Plain words. No abbreviations except `id`, `url`, `api` and the project's own listed terms (under "This project's
  own rules" in `AGENTS.md`).
- An action is a verb and what it acts on (`loadPriceLists`, `cancelOrder`, `decideRequest`). A value is what it is
  (`orderStatus`). A boolean reads as a question (`isOpen`, `hasMore`, `canApprove`), never negative (`isNotReady`).
- Never a phrase that needs decoding (`readsOrSoon`, `given`, `listingAt`, `shownAs`).
- A function another file calls never has a bare verb for a name (`decide`, `linkTo`, `claim`, `write`): say what it
  acts on (`createFileLink`, `claimCase`, `writeToCase`). The receiving object doesn't count as context.
- Never `data`, `info`, `item`, `obj`, `temp` or `handle` on their own.

| Thing | Style | Example |
| --- | --- | --- |
| Variables and functions | camelCase | `approvalCount`, `cancelOrder()` |
| Constants shared widely | UPPER_SNAKE; others camelCase | `SESSION_COOKIE`, `pollAfter` |
| Types | PascalCase noun | `ApprovalRequest` |
| zod schemas | camelCase ending `Schema` | `approvalRequestSchema` |
| Composables | `useX` | `useRecordStack` |
| An area's reads and writes | `use<Area>Queries()`; reads `read…`; writes a verb and what it acts on | `useOrderQueries`, `readOrder`, `refundOrder` |
| Upstream contracts | `VERB_RESOURCE` in constant case ([CON-5](07-contracts.md#con-5--contract-names)) | `CREATE_REFUND` |
| Permissions | `feature.key` | `refunds.approve` |
| Audit events | `area.subject.outcome` | `access.role.changed` |
| Emitted events | camelCase in code, kebab-case in templates | `emit("rowSelect")`, `@row-select` |
| Environment variables | `NUXT_` and UPPER_SNAKE, matching runtime config | `NUXT_UPSTREAM_BASE_URL` |

**Why.** Cryptic names offer a reader nothing. Before naming anything, read the name alone and ask whether a new reader
knows what it does.

**Checked by.** review; contract names by the contract generator's check.

## STY-8 · Imports and exports

**Rule.**
- Named exports only. A default export only where a framework requires one: Vue components, Nitro handlers,
  configuration files.
- `import type` for types.
- Aliases (`~/`, `#shared/`, `#server/`, `#contracts/`) rather than `../`. `./` only within the same folder.
- No barrel files: import from the file itself.
- Import groups, with a blank line between: Node built-ins, packages, aliases, relative.
- In `app/` pages, features and composables, Vue and Nuxt auto-imports are fine. Components below the features and
  `shared/` import what they use explicitly.

**Why.** A named export is found by search and renamed safely. A barrel hides where a thing lives and pulls more into
the bundle than the importer uses.

**Checked by.** ESLint (`consistent-type-imports`, `no-restricted-imports`, `import/order`), the portable typecheck,
review.

## STY-9 · Comments explain a non-obvious why

**Rule.**
- Write a comment only for a reason a reader would otherwise miss: a rule from outside (this standard, an upstream's
  contract), a security or accessibility constraint, a workaround.
- No history ("changed because…", "used to…"): that's the commit message's. No `TODO`: raise it as an item instead. No
  commented-out code: git keeps it.
- No plan, task or prompt wording ("as the plan says", "ST-12", "proposed in phase 2"). Cite a rule by its ID when the
  reason is a rule (`CMP-3`).
- A doc comment (`/** … */`) on an exported function when its name and types don't say everything: units, when it
  throws, what an empty answer means.
- A change fixes every comment it makes wrong. When carrying someone else's code, keep their comments; add none of your
  own unless a reader would otherwise miss why.

**Why.** A comment in a plan's words means nothing to the next reader, who never saw the plan. A comment that repeats
the code goes stale and then contradicts it.

**Example.**

```ts
// The upstream decides each request once, so a retry after a timeout reads the request again before deciding.
```

**Checked by.** `no-warning-comments` (`todo`, `fixme`, `xxx`), `standards/no-process-comments` (plan and task ids,
"as the plan says"), review.

## STY-10 · `null` and `undefined`

**Rule.** `undefined` means "not given": an optional property is left out. `null` means "known to be empty"
(`decidedAt: null` on an undecided request). An upstream's answers use `null` as the upstream sends it.

**Checked by.** `exactOptionalPropertyTypes`, review.

## STY-11 · Money, time and ids

**Rule.**
- Money crosses between integer minor units and decimal text through one module (`shared/format/minor-units.ts`:
  `fromMinor`, `toMinor`, `sumMinor`, `percentOfMinor`), by each currency's own decimal places. Amounts are added as
  integers in one currency. Never `× 100` or `÷ 100`, never a float for money, never `+` on decimal strings.
- Dates travel as ISO 8601 strings in UTC. How they're shown is
  [CMP-16](04-layers.md#cmp-16--values-are-formatted-through-sharedformat).
- Code that depends on "now" takes it from the clock ([CMP-15](04-layers.md#cmp-15--show-what-the-source-sent-or-nothing)),
  never `Date.now()` or `new Date()` in app code.
- Ids are opaque strings: never parsed. A human reference (`ORD-1042`) is for people; code uses the id.

**Why.** Currencies don't all have two decimal places, and floats lose cents. One module that knows each currency's
places is the only place the conversion can be wrong.

**Checked by.** `standards/no-minor-unit-math`, `standards/no-fixed-day`, review.
