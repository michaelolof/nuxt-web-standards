# 10 · Design system

How a project's design system is set up and kept: the brief it starts from, the architecture its values live in, the
one source those values come from and what's generated from it, Storybook as its home, the tools that hold it, and how
it grows without breaking. A design system here is the product's whole visual and interaction language, built once as
tokens, parts and patterns, documented in Storybook, and proven by checks, so that every screen built from it is
consistent by construction rather than by care.

The chapters that follow are the steps in order: [11 · Foundations](11-foundations.md) builds each foundation,
[12 · Parts and patterns](12-parts-and-patterns.md) builds what screens are made of, [13 · Visual
verification](13-visual-verification.md) proves the result is pixel-true, and [14 · Design](14-design.md) is how
screens are designed from it. [15 · Design process](15-design-process.md) is how any of it is made and reviewed.

None of these chapters give a value. Every colour, size, duration and face is the project's, decided by the method and
the brief; the standard gives the method, the architecture, and the checks.

The system is built around three tools, each with one job
([SYS-18](#sys-18--built-around-opendesign-storybook-and-playwright)): **OpenDesign**, where it's designed and where its
`DESIGN.md` (every token and design choice, generated) is read; **Storybook**, the shared place where it's seen,
tested and audited; and **Playwright**, which automates the looking: the story audit, the visual baselines, the walks.

The project's facts these rules read (`designSystem.origin`, the token files, the modes, the contrast pairs, the
foundations) are in `standards.config.mjs` ([ADO-4](20-adoption.md#ado-4--the-projects-facts-are-one-config-file)).

**Applies when** the project builds its own system (`designSystem.origin: "built"`): every rule. Where it adopts an
existing one, [SYS-4](#sys-4--one-design-system-built-or-adopted) says which hold.

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| SYS-1 | The system is built in order (brief, audit, principles, architecture, foundations, parts, patterns, proof, then screens), each layer started only once the layer under it is set and proven. | `pnpm standards:check` (tokens, stories), review |
| SYS-2 | The brief comes before any value: brand assets, surfaces, devices, modes, languages, the accessibility level and constraints, written down; a value the brief doesn't support is a to-do, never invented. | `pnpm standards:check` (tokens: no to-do value), review |
| SYS-3 | Where a product exists, audit every value it uses before replacing it: extract, cluster, map each cluster to a job, merge near-duplicates, record the outliers. | review |
| SYS-4 | One design system: built from its own tokens, or adopted from another system's code copied in and never edited, with the project's roles over it; never two, never one borrowed from. | `pnpm standards:check` (layout, tokens, theme), review |
| SYS-5 | The look, the principles and the voice are written before the first foundation: the theme and atmosphere in words, a few principles, each a choice with what it rules out, and the voice the product speaks in. | review |
| SYS-6 | Tokens come in three tiers: primitives hold values, semantic tokens name a job and point at primitives, component tokens name a part's own and point at semantic ones. Styles read the last two only. | `pnpm standards:check` (tokens: tiers), Stylelint |
| SYS-7 | Tokens have one source, in the W3C Design Tokens format with its resolver; the CSS, the SCSS, the types, Storybook's data and `DESIGN.md` are generated from it and never edited. | `pnpm standards:check` (tokens: valid, generated files current) |
| SYS-8 | Token names follow one grammar: tier, category, role, variant, state, in words; a semantic name never holds a hue or a number; every semantic and component token says its job. | `pnpm standards:check` (tokens: names, descriptions) |
| SYS-9 | A mode (theme, density, contrast, brand, motion) is a modifier of the resolver; every context sets every token its modifier owns, and two modifiers never set the same token. | `pnpm standards:check` (tokens: complete, compose) |
| SYS-10 | Styles read tokens, never values: colour, space, size, type, radius, border, shadow, layer, duration and easing are each a token, and only properties a token makes; no theme selector, `!important`, `@extend`, `:deep()` or CSS framework. | Stylelint, `standards/layers-static-styles`, `pnpm standards:check` (dependencies, tokens) |
| SYS-11 | Storybook is the system's home: its sections follow the layers, each foundation has a page that reads the generated tokens, and every mode is a toolbar choice. | `pnpm standards:check` (stories: a page per foundation), review |
| SYS-12 | The tools are in place before the first part: the token build, the lint, Storybook, the contrast and font checks, the story audit and the visual gate, all in `pnpm gate`. | `pnpm standards:check` (scripts), review |
| SYS-13 | The system's `DESIGN.md`, in OpenDesign's form, is generated from its tokens, records, catalogue and parts: every token and every design choice; it's read before any design, and synced one way into OpenDesign. | `pnpm standards:check` (tokens: `DESIGN.md` current), `pnpm design:sync` |
| SYS-14 | Extend the system, never fork it: a new token, mode, part or pattern goes in its layer with its job; nothing copies a part, styles one from outside or adds a one-off value. | Stylelint, ESLint, review |
| SYS-15 | A change reaches the system before any screen uses it: the need, its design on the harness, review against the principles and foundations, build with stories and tests, docs, a changelog line. | review |
| SYS-16 | The system is versioned in its own changelog; a token or part is deprecated with its replacement before it's removed, and nothing reads a deprecated token. | `pnpm standards:check` (tokens: deprecated in use), review |
| SYS-17 | Consistency is audited, not assumed: each release lists unused tokens, one-off values, duplicate parts, contrast that slipped and visual drift, and fixes them as findings. | `pnpm tokens:build --unused`, `pnpm standards:check`, `pnpm test:visual --all`, review |
| SYS-18 | The system is built around three tools, each with one job: OpenDesign designs, reading `DESIGN.md`; Storybook is where it's seen, tested and audited together; Playwright automates the looking, on what changed. | `pnpm standards:check`, `pnpm design:sync`, `pnpm test:visual`, review |

---

## SYS-1 · Build it in order, one proven layer at a time

**Rule.**
- A design system is built in this order. Each step has its output, and the next starts only when it's done:

  | Step | Output | Done when |
  | --- | --- | --- |
  | 1. The brief ([SYS-2](#sys-2--the-brief-comes-before-any-value)) | `design/system/BRIEF.md` | Every input it lists is filled, or marked as not given |
  | 2. The audit, where a product exists ([SYS-3](#sys-3--audit-what-exists-before-replacing-it)) | `design/system/AUDIT.md` | Every value in use is mapped to a job or recorded as an outlier |
  | 3. Principles and voice ([SYS-5](#sys-5--principles-and-voice-are-written-first)) | `design/system/PRINCIPLES.md` | Each principle says what it rules out |
  | 4. The architecture ([SYS-6](#sys-6--tokens-come-in-three-tiers) to [SYS-12](#sys-12--the-tools-are-in-place-before-the-first-part)) | The token source, its resolver, the config, Storybook, the tools | `pnpm tokens:build` runs, and `pnpm standards:check` finds nothing but the foundations' to-dos |
  | 5. Foundations ([11](11-foundations.md)) | The tokens of each foundation, and its Storybook page | Each foundation's checks pass in every mode |
  | 6. Parts ([12](12-parts-and-patterns.md)) | `app/components/ui/` with stories and tests | Each part's checklist ([PRT-9](12-parts-and-patterns.md#prt-9--a-part-is-done-when-its-checklist-is)) |
  | 7. Patterns, layouts, the shell ([12](12-parts-and-patterns.md)) | `components/patterns/`, `components/shell/`, `design/PATTERNS.md` | Each mapped and in its stories |
  | 8. Proof ([13](13-visual-verification.md)) | Baselines for every part, pattern and shell story | `pnpm test:visual` passes in the image CI runs |
  | 9. Screens ([14](14-design.md)) | Features drawn from the layers | The design process's close ([15](15-design-process.md)) |

- Nothing is drawn on a layer that isn't set: no part before its foundations' tokens exist, no screen before its parts
  pass their checklist. A screen that needs what a layer lacks adds it to that layer first
  ([SYS-15](#sys-15--a-change-reaches-the-system-before-any-screen)).
- The steps are revisited, never skipped: a later step that finds an earlier one wrong goes back and corrects it there,
  and everything above it follows from the correction.

**Why.** A system built screen first ends up with as many values as screens, each right where it was drawn and wrong
beside the next. Built from the bottom, each layer is decided once and every layer above inherits it, so the hundredth
screen is as consistent as the first.

**Example.** An order list needs a compact row height the size foundation doesn't have. The row height goes into the
size foundation as a token with its job, the table part reads it, the table's stories and baselines are updated, and
only then does the order list use the table.

**Checked by.** `pnpm standards:check` (tokens: the source is whole; stories: a page per foundation), review.

## SYS-2 · The brief comes before any value

**Rule.**
- Before any value is chosen, `design/system/BRIEF.md` (from the template `pnpm tokens:init` writes) records what the
  system has to serve, and where each fact came from:
  - **The brand as given:** logo files and their variants, typefaces and their licences, colours, imagery, any brand
    guidelines, and who owns each.
  - **The surfaces:** the app, a marketing site, email, documents and print, notifications, app icons and social cards:
    which the system covers.
  - **The people and their work:** who uses the product, how often, how long they stay, on what, in what
    surroundings; how dense the work is.
  - **Devices and widths:** the narrowest and widest screens, pointer and touch, the browsers supported.
  - **Modes:** the themes (light, dark, more contrast), densities, brands and any other way the product changes its
    look as a whole.
  - **Languages and writing:** the languages, their scripts, right-to-left, and the longest strings expected.
  - **Accessibility:** the level (WCAG 2.2 AA is the floor), and anything beyond it the product promises.
  - **Constraints:** performance budgets (fonts, images, CSS), what must match an existing product, deadlines.
- A value the brief doesn't support is a to-do, never invented: in the token source its `$value` is `"TODO"`, and the
  tokens check fails until it's decided. A fact the brief can't give is asked for (a decision that isn't a design's goes
  to the owner, [CO-29](18-collaboration.md#co-29--design-choices-are-the-designers)), and the work carries on around
  it.

**Why.** A colour chosen before the themes are known has to be chosen again for dark; a type scale chosen before the
languages are known breaks on the first long German label. The brief is what makes each later choice once.

**Example.** The brief says the product ships in English and Arabic. Before the type foundation starts, the typeface
criteria include Arabic coverage, the layout foundation uses logical properties, and the icon foundation lists which
icons mirror.

**Checked by.** `pnpm standards:check` (tokens: no `"TODO"` value left), review.

## SYS-3 · Audit what exists before replacing it

**Rule.**
- **Applies when** the product or a predecessor already exists. Before the system replaces it, every value it uses is
  extracted and mapped, in `design/system/AUDIT.md`:
  1. **Extract.** Open every page and story at each width and theme in a browser and read each element's computed
     colour, background, border colour, font family, size, weight, line height, letter spacing, padding, margin, gap,
     radius, shadow, z-index, transition and animation durations. Computed values, not the stylesheets: they're what
     people see.
  2. **Cluster.** Group each kind's values and count their uses. Values a person can't tell apart (two greys a few
     units apart, 15px beside 16px) are one cluster.
  3. **Map.** Give each cluster the job it does (body text, a card's padding, an error's colour). A cluster with no job
     is an outlier.
  4. **Decide.** Each job becomes a semantic token candidate for the foundations; each outlier is recorded with where
     it appears and whether it goes, or becomes a job.
- The audit is evidence for the foundations, never their source: a value used often is still checked against its
  foundation's method before it becomes a token.

**Why.** A product that grew screen by screen holds more values than anyone thinks. Counting them shows which jobs are
real and how many near-duplicates hide behind each, so the system replaces what's there instead of adding to it.

**Example.** The audit finds 31 greys. Clustered, they're 9; mapped, 6 have a job (body, secondary text, a border, a
divider, a page's ground, a raised surface) and 3 are outliers, two of them the same mistake on two pages.

**Checked by.** review.

## SYS-4 · One design system, built or adopted

**Rule.**
- The project has one design system, named in `standards.config.mjs` (`designSystem.name`), and
  `designSystem.origin` says how it came:
  - **`"built"`:** the project's own, made by these chapters from its token source
    ([SYS-7](#sys-7--tokens-have-one-source-in-the-standard-format)). Every rule of chapters 10 to 13 holds.
  - **`"adopted"`:** another system's code is copied into the project (`designSystem.source`, such as
    `vendor/<system>/`) and never edited there. Its tokens are the primitive tier. The project's own colour roles sit
    over them in one file of roles (`themeRoles.file`), each role one of the adopted system's tokens or another role,
    never a literal, and every pair the frame draws (`themeRoles.pairs`) meets its contrast in both themes. Its parts are
    drawn as its code draws them
    ([PRT-13](12-parts-and-patterns.md#prt-13--an-adopted-systems-parts-are-drawn-as-its-code-draws-them)). What the
    project needs differently goes in its own layer, or to the system's owners as a request.
- Never two systems, and never a value, a part or an answer borrowed from another one. Judge against the system's own
  guidelines; where they're silent, against the project's principles
  ([SYS-5](#sys-5--principles-and-voice-are-written-first)).
- Every asset the system has (fonts, icons, logos, imagery) is used in the form the web needs: a font converted to
  woff2, a glyph optimised, an image resized. Its licence is settled with whoever owns it, never a question for a
  design.

**Why.** Two systems in one product show at every seam, and an answer borrowed from another system looks almost right
on the day and drifts from then on.

**Example.** A project adopts a published system's Vue parts. They're copied into `vendor/`, the project's roles file
points its page and frame colours at the system's tokens, and a refund dialog uses the system's dialog through the
project's UI layer, unchanged.

**Checked by.** `pnpm standards:check` (layout: an adopted system's copy exists; tokens: a built system's source is
whole; theme: every role is a token and every pair meets its contrast), review.

## SYS-5 · Principles and voice are written first

**Rule.**
- Before the first foundation, `design/system/PRINCIPLES.md` holds **the look**: the system's visual theme and
  atmosphere in a paragraph or two (the grounds and how colour sits on them, the type, the density, shape, depth and
  motion, and the feeling they give the people in the brief). It opens the system's `DESIGN.md`
  ([SYS-13](#sys-13--designmd-is-generated-and-opendesign-reads-it)), so it's the first thing a designer or an agent
  in OpenDesign reads.
- It holds the product's design principles: three to six, each
  written as a choice that rules something out ("dense over spacious: a person sees a day's orders without scrolling"
  rules out large padding and card grids for lists), with the people in the brief it serves.
- It holds the voice: the product's tone, who it speaks as and to, its casing, and the words it never uses
  ([FND-28](11-foundations.md#fnd-28--the-voice-and-its-words-are-written-down)).
- Every later decision, in a foundation, a part or a screen, names the principle it serves in its review note
  ([DPR-16](15-design-process.md#dpr-16--a-designs-note-says-why-each-choice-won)). A decision no principle supports
  either changes, or shows a principle is missing, which is added here first.

**Why.** Without principles, every disagreement about a design is a matter of taste and is settled by whoever argues
longest. A principle that rules something out settles the same question the same way every time.

**Example.** "Every amount reads the same everywhere" rules out a summary card that rounds while the table beside it
doesn't, and settles the type foundation's choice of tabular figures.

**Checked by.** review.

## SYS-6 · Tokens come in three tiers

**Rule.**
- Every value the system has is a token, in one of three tiers, the tier being the token's first group in the source:
  - **`primitive`:** the raw values, named for what they are: a colour's ramp step, a step of the space scale, a
    font family, a duration. A primitive holds a value, never a reference to another tier.
  - **`semantic`:** a job, named for what it does: the body text's colour, a card's padding, the page title's type, an
    overlay's entrance. A semantic token points at a primitive or another semantic token, never holds a colour or a
    simple value itself.
  - **`component`:** one part's own value, named for the part: a button's inline padding, a table row's height. It
    points at a semantic token or another component token, never at a primitive.
- Styles read semantic and component tokens only. A primitive is read by the token source and nothing else: changing
  the brand is new primitives, a theme is semantic tokens pointing elsewhere, and a part's adjustment is a component
  token, with no style touched.
- A component token exists only where a part needs to differ from the semantic token or a mode must reach it alone; a
  part that uses the semantic token as it is reads it directly.

**Why.** A part that reads a raw value can't follow a theme, and a theme that changes raw values changes every part at
once, including the ones that shouldn't move. Three tiers give each change its own place: the brand, the job, the
part.

**Example.** `primitive.color.blue.600` is a value. `semantic.color.action.primary.background` points at it.
`component.button.background.primary` exists because the button's primary fill must darken in the more-contrast mode
while links don't. The refund dialog's Confirm button reads the component token; nothing reads the primitive.

**Checked by.** `pnpm standards:check` (tokens: each tier points where it may), Stylelint (no primitive token outside
the generated files).

## SYS-7 · Tokens have one source, in the standard format

**Rule.**
- The tokens are written in the W3C Design Tokens Community Group's format (version 2025.10), in `.tokens.json` files
  under `design/tokens/`:
  - every token has `$value`, and `$type` on the token or a group above it;
  - every semantic and component token has a `$description` that says its job;
  - a reference is `"{group.token}"`, the whole path, resolved after every file is merged;
  - colours carry `colorSpace` and `components`, and a `hex` fallback when the space is wider than sRGB;
  - a deprecated token has `$deprecated`, naming its replacement.
- How the tokens vary (themes, densities, motion) is one resolver document, `design/tokens/tokens.resolver.json`, in
  the format's resolver module: its `sets` are the tiers' files, its `modifiers` the modes
  ([SYS-9](#sys-9--a-mode-is-a-modifier-and-every-mode-is-whole)), its `resolutionOrder` the order they apply in.
- `pnpm tokens:build` generates, and nothing else writes:
  - the CSS custom properties (`designSystem.tokens.css`): every token on `:root`, a reference as `var()`, and each
    mode's context in its own block, so modes follow the cascade and compose;
  - the SCSS partial (`designSystem.tokens.scss`): the breakpoints, which media queries can't read from custom
    properties;
  - the types (`designSystem.tokens.types`): every token's custom property name, for TypeScript;
  - Storybook's data (`designSystem.tokens.json`): every token with its tier, type, job and value in every context;
  - the system's `DESIGN.md` ([SYS-13](#sys-13--designmd-is-generated-and-opendesign-reads-it)).
- The generated files carry a "generated" header and are never edited. A token is changed in the source and rebuilt.

**Why.** A value written in two places is two values the day one changes. One source in an open format is what lets the
CSS, the docs, the checks and any design tool agree, and lets the project change tools without retyping its system.

**Example.**

```json
{
  "semantic": {
    "color": {
      "$type": "color",
      "text": {
        "body": { "$value": "{primitive.color.neutral.900}", "$description": "Sentences and table cells" }
      }
    }
  }
}
```

builds `--app-color-text-body: var(--app-primitive-color-neutral-900);` on `:root`, and the dark theme's block points
it at another step.

**Checked by.** `pnpm standards:check` (tokens: every file is valid, every reference resolves with no cycle, every type
matches its value, and every generated file is what the source builds).

## SYS-8 · Token names follow one grammar

**Rule.**
- A token's path is `tier.category.role.variant.state`, each part a word, and only as many parts as it needs:
  `semantic.color.text.secondary`, `semantic.color.action.primary.background.hover`, `semantic.space.inset.card`,
  `component.table.row.height.compact`.
- The categories are fixed nouns, the same in every tier: `color`, `font`, `typography`, `space`, `size`, `radius`,
  `border`, `shadow`, `z`, `duration`, `easing`, `transition`, `breakpoint`, `layout`, `opacity`. Each holds the types
  that fit it (a `space` token is a dimension, a `z` token a number). A project adds a category in
  `designSystem.categories` when a foundation needs one, with its page. A component token's second group is its part.
- A semantic or component name says what the token is for, never what it looks like: never a hue (`color.text.danger`,
  not `color.text.red`), never a number (`space.gap.group`, not `space.16`). Numbers and hues belong to primitives,
  whose steps are ordered (`neutral.100` to `neutral.900`).
- The state is last: `rest` is left out; `hover`, `pressed`, `focus`, `selected`, `disabled`, `invalid` are the words.
- The custom property is the path joined by hyphens after `designSystem.tokenPrefix`, the `semantic` and `component`
  tiers' own names left out: `semantic.color.text.body` is `--app-color-text-body`; a primitive keeps its tier,
  `--app-primitive-color-neutral-900`, so a style that reaches for one is seen.
- No two tokens make the same custom property.

**Why.** A name that describes a look stops being true when the look changes, and a name in a private shorthand is one
nobody else finds. A grammar makes a token's name guessable before it's looked up, and its tier visible in every
style.

**Example.** A designer looks for the colour of a selected row's text. They try `--app-color-text-selected` and it
exists; they never have to ask whether it's `--app-blue-2` or `--app-row-active-fg`.

**Checked by.** `pnpm standards:check` (tokens: each name's characters, no hue or number in a semantic or component
name, every semantic and component token's job described, no two tokens with one custom property), review.

## SYS-9 · A mode is a modifier, and every mode is whole

**Rule.**
- Each way the whole product changes its look is a modifier in the resolver, each value of it a context: `theme`
  (`light`, `dark`, and `contrast` where the brief asks), `density` (`comfortable`, `compact`), `motion` (`full`,
  `reduced`), a `brand` where one product serves several. Each context is a file of the tokens it changes.
- `designSystem.modes` says how CSS chooses each: an attribute (`data-theme="dark"`, on the root or any element, so a
  region can take another theme) and, where the browser can say, a media query used when the attribute is absent
  (`prefers-color-scheme`, `prefers-reduced-motion`, `prefers-contrast`).
- **Every context is whole.** `designSystem.complete` names, for each modifier, the paths every one of its contexts must
  set itself (`theme: ["semantic.color"]`): a dark theme sets every colour role, never inheriting a light one by
  omission.
- **Modes compose.** Two modifiers never set the same token, so any theme with any density is correct without a block
  for the pair. A token that must differ by both is split into two, one per modifier.
- A context changes semantic and component tokens; only a brand changes primitives. Adding a mode is its context files,
  a resolver entry and a config line: no part, pattern or screen changes.

**Why.** A theme that leaves tokens to inherit is finished only where someone looked, and two modes that both set a
token give a result nobody chose. Whole, separate modes are what make every screen right in every mode without
checking every combination by hand.

**Example.** The brief adds a compact density for the order desk. `density/compact.tokens.json` sets the semantic space
and size tokens; the config gets `density: { attribute: "data-density" }`; the order list's page sets
`data-density="compact"` on its region, and every part inside follows.

**Checked by.** `pnpm standards:check` (tokens: every context sets what its modifier owns; no token is set by two
modifiers; every modifier has its CSS choice).

## SYS-10 · Styles read tokens, never values

**Rule.**
- A component's styles are one `<style lang="scss" scoped>` block, and every value in it that the system owns is a
  token: colour, space, size, type, radius, border, shadow, z-index, opacity of a surface, duration and easing.
- Never a hex, `rgb()`, `hsl()`, `oklch()` or named colour; a pixel or rem margin, padding, gap or inset; a font size,
  weight, family or line height outside a typography token; a z-index or shadow literal; a duration or
  `cubic-bezier()`; `!important`; `@extend`; `:deep()` or `:global()`; a theme selector or `prefers-color-scheme`; a
  static inline style; a CSS framework.
- Light and dark, compact and comfortable come from the tokens: a component never asks which mode it's in.
- A part that must draw a value no token holds gets the token first ([SYS-14](#sys-14--extend-the-system-never-fork-it)).
  Where a part must draw between tokens, the line says so with a reason naming the part it follows.
- A style reads only the custom properties the tokens make: a name `DESIGN.md` doesn't list falls back without a word,
  so it is refused.

**Why.** A hand-picked value is one the next theme, the next density and the next screen get wrong, and one nobody can
find when the system changes.

**Example.** A customer card's padding is `var(--app-space-inset-card)` and its corner `var(--app-radius-card)`; its
title is `font: var(--app-typography-heading-card)`. Making cards tighter in compact density changes one token.

**Checked by.** Stylelint (`.standards/lint/stylelint.mjs`), `standards/layers-static-styles`, `pnpm standards:check`
(dependencies: no CSS framework; tokens: a property no token makes).

## SYS-11 · Storybook is the system's home

**Rule.**
- Storybook's sections follow the layers, in order: `Foundations`, `UI`, `Patterns`, `Shell`, `Screens`,
  `Explorations` (`storybook.titles`), with an introduction first: the brief in short, the principles, how to use the
  system and how to change it ([SYS-15](#sys-15--a-change-reaches-the-system-before-any-screen)).
- **Every foundation has its page** (`designSystem.foundations`), titled `Foundations/<name>`, that reads the
  generated tokens and shows each one: its name, its job, its value in every context, and what the browser computed
  for it, beside a specimen (a swatch, a line of type, a bar of space, a box with its radius and shadow, a motion that
  plays when pressed). A value is never typed into a story.
- **Every mode is a toolbar choice.** Each modifier is a Storybook global with its contexts, set on the story's root
  the way the app sets it, so any story is seen in any mode.
- How parts and screens are shown is [DPR-4](15-design-process.md#dpr-4--storybook-is-the-designs-source) and
  [DPR-5](15-design-process.md#dpr-5--a-part-is-shown-component--variant--state).

**Why.** A system documented somewhere other than where it runs drifts from it. Pages that read the generated tokens
can't disagree with the CSS, and a mode in the toolbar makes "check it in dark" one click rather than a build.

**Example.** `Foundations/Colour` lists every colour role in light and dark with its contrast against the grounds it
lands on, computed in the browser from the same CSS the app loads.

**Checked by.** `pnpm standards:check` (stories: a `Foundations/<name>` story for each of `designSystem.foundations`),
review.

## SYS-12 · The tools are in place before the first part

**Rule.**
- Before the first part, the project has, and `pnpm gate` runs:
  - the token build and its check (`pnpm tokens:build`, the `tokens` check of `pnpm standards:check`);
  - the standard's ESLint and Stylelint ([STY-1](02-style-and-naming.md#sty-1--the-tools-format-everything));
  - Storybook with the accessibility add-on, and the foundation pages;
  - the contrast check (the `tokens` check) and the font check (the `fonts` check);
  - the story audit ([IMP-10](17-implementation-and-audits.md#imp-10--the-visible-audit)), which also measures what's
    off the scale ([VIS-2](13-visual-verification.md#vis-2--what-the-browser-computes-is-checked-against-the-tokens));
  - the visual gate (`pnpm test:visual --changed`,
    [VIS-8](13-visual-verification.md#vis-8--the-visual-gate-runs-on-what-each-change-touched));
  - the sync into OpenDesign (`pnpm design:sync`, [SYS-13](#sys-13--designmd-is-generated-and-opendesign-reads-it)).
- `pnpm tokens:init` writes the starting files: the brief, principles, audit and changelog templates, the token source
  in its three tiers with its resolver (a theme and a motion modifier, every role and job the foundations list, each
  value `"TODO"`), a page for each foundation with the Storybook toolbar's modes, Storybook's config (`.storybook/`)
  and the base stylesheet ([FND-31](11-foundations.md#fnd-31--the-base-stylesheet-starts-every-page-from-the-tokens)).
  `pnpm standards:setup` writes the visual gate's config. Neither overwrites.

**Why.** A check added after a hundred parts finds a hundred problems and is switched off. In place from the first
part, it costs nothing and keeps the system exactly as decided.

**Example.** A new project runs `pnpm tokens:init`, fills in its brief, and sets `designSystem.origin: "built"`. The
first `pnpm standards:check` lists every `"TODO"` the foundations still hold, and the list shrinks as each is decided.

**Checked by.** `pnpm standards:check` (scripts: every script the standard's wiring names), review.

## SYS-13 · DESIGN.md is generated, and OpenDesign reads it

**Rule.**
- `design/DESIGN.md` (`design.digest`) is the whole system on one page: every token and every design choice. It's
  generated by `pnpm tokens:build` from the token source and the records in `design/system/`, and never edited by
  hand. A choice is changed where it's made (a token, the principles, the catalogue) and rebuilt.
- It's written in OpenDesign's design-system form. Its head names the system, its category and its surface
  (`designSystem.openDesign`), and its sections come in this order:
  1. **Visual Theme & Atmosphere:** the look, from `PRINCIPLES.md` ([SYS-5](#sys-5--principles-and-voice-are-written-first)).
  2. **Color Palette & Roles:** first the identity: each colour an OpenDesign slot is bound to, in sRGB hex in each
     context, the form OpenDesign takes its swatches and previews from. Then every colour role with its job and its
     value in each context, and the contrast of every pair in every theme
     ([FND-4](11-foundations.md#fnd-4--contrast-is-measured-wherever-a-colour-lands)).
  3. **Typography Rules:** first the identity: each face an OpenDesign slot is bound to, as a font stack, the form
     OpenDesign's previews read. Then every type role, and the faces.
  4. **Component Stylings:** the parts, patterns and shell components that exist, the pattern catalogue, and the
     component tokens.
  5. **Layout Principles:** space, size and the breakpoints.
  6. **Depth & Elevation:** shape, shadows and layers.
  7. **Motion:** durations, easings and transitions.
  8. **Voice & Tone:** the voice, from `PRINCIPLES.md`.
  9. **Do's and Don'ts:** the principles, each with what it rules out, and the system's own.
  10. **Responsive Behavior:** the widths every screen is checked at, and the modes and how each is chosen.
  11. **Agent Prompt Guide:** how a person or an agent designs with the system.
  12. **Design Tokens Reference:** every token by tier and group, with its custom property, its job and its value in
      each context.
- A record not written yet shows as a line naming where it goes, so the page is whole from the first build and says
  what's missing.
- It's what a person or an agent reads before designing ([DSN-1](14-design.md#dsn-1--one-design-rulebook)), and what a
  review cites.
- **OpenDesign reads it through `pnpm design:sync`**, one way. The sync writes a design-system package into
  OpenDesign's catalogue (or `--out <folder>`): `DESIGN.md`, a stylesheet of the faces and the tokens with OpenDesign's
  slots bound to the system's tokens (`designSystem.openDesign.slots`), the token list, the manifest with the craft
  rules a design applies (`designSystem.openDesign.craft`), and the faces. It refuses an adopted system (that system
  has its own), a `DESIGN.md` that isn't what the source builds, and a slot for the system's identity (the grounds, the
  text, the muted text, the border, the accent, the faces) that no token fills.
- Nothing comes back from OpenDesign into the source. A change a design there needs is made in the source and synced
  again ([SYS-15](#sys-15--a-change-reaches-the-system-before-any-screen)).

**Why.** Reading a system means opening dozens of files and Storybook pages; one generated page, always current, can
be read whole before anything is drawn. Written in OpenDesign's form, the same page is what OpenDesign designs with, so
a design there starts from the system's own values and choices rather than a guess at them. One way keeps the token
source the only place a value is decided.

**Example.** The accent gets darker for contrast. It's changed in the semantic tokens; `pnpm tokens:build` rewrites
`DESIGN.md` with the new value and its contrast; `pnpm design:sync` puts it in OpenDesign; the next design there draws
with it, and the stale package can't be synced because the check finds `DESIGN.md` out of date first.

**Checked by.** `pnpm standards:check` (tokens: `DESIGN.md` is what the source builds), `pnpm design:sync` (its
refusals).

## SYS-14 · Extend the system, never fork it

**Rule.**
- The system grows only through its own layers, each with a job:
  - **A token:** in its tier and foundation, named by the grammar, with its job; a mode's contexts updated if it owns
    it.
  - **A mode or context:** a modifier or context in the resolver ([SYS-9](#sys-9--a-mode-is-a-modifier-and-every-mode-is-whole)).
  - **A token category:** added to the grammar ([SYS-8](#sys-8--token-names-follow-one-grammar)) with its foundation's
    page.
  - **A part, variant or pattern:** through [12](12-parts-and-patterns.md), with its stories and checklist.
- Never: a copy of a part changed for one screen, a part's styles reached into from outside, a one-off value in a
  feature, a prop that takes a style or class, a second part for a job one already does.

**Why.** A fork is faster on the day and a second system from then on. An extension through the layers is used by every
screen that needs it next, and changes with the rest of the system.

**Example.** The refunds screen needs a warning banner the system lacks. It's proposed as a variant of the system's
notice part with its job, designed and built there, and the refunds screen uses it; the next screen with a warning
finds it in the inventory.

**Checked by.** Stylelint (no literal values, no `:deep()`), ESLint (`standards/layers-static-styles`), review.

## SYS-15 · A change reaches the system before any screen

**Rule.**
- A change to the system goes through one path, recorded in its review note:
  1. **The need:** the user story or screen that needs it, and why what exists doesn't serve.
  2. **The design**, on the harness ([DPR-1](15-design-process.md#dpr-1--design-runs-on-the-harness-or-not-at-all)),
     against the principles and the foundations.
  3. **The review:** the standing critic and a second reviewer
     ([DPR-11](15-design-process.md#dpr-11--the-standing-critic)).
  4. **The build:** tokens, the part, its stories, its tests and its baselines, passing the gate.
  5. **The docs:** its Storybook page, `DESIGN.md` regenerated and synced into OpenDesign, a line in
     `design/system/CHANGELOG.md`.
- Only then does a screen use it. A screen never waits on a change it could make through this path itself.

**Why.** A change made inside a screen first is copied from that screen, half-finished, before it reaches the system.
Going through the system first means the second screen that needs it finds it whole.

**Checked by.** review.

## SYS-16 · The system is versioned, and nothing is removed without a way on

**Rule.**
- `design/system/CHANGELOG.md` records each change to the system by kind: a token added, changed, deprecated or
  removed; a part or pattern added, changed, deprecated or removed; a mode added. Each line says what a screen using it
  must do, if anything.
- Removing is in two steps. First the token or part is deprecated: in the source `"$deprecated": "use <replacement>"`,
  on a part a deprecation in its docs page, and its uses moved. Then, once nothing reads it, it's removed.
- Nothing reads a deprecated token: the tokens check fails on one in a style.

**Why.** A token removed in one step breaks whatever still read it, silently where CSS falls back. Deprecating first
gives each use a way on and a check that finds it.

**Example.** `semantic.color.text.subtle` is merged into `semantic.color.text.secondary`. It's deprecated with that
replacement, the check lists its eleven uses, they're moved, and the next release removes it.

**Checked by.** `pnpm standards:check` (tokens: no style reads a deprecated token), review.

## SYS-17 · Consistency is audited, not assumed

**Rule.**
- At each release of the system, and before a large design, the system is audited, and each finding is numbered with
  its action ([IMP-9](17-implementation-and-audits.md#imp-9--an-audit-numbers-every-finding)):
  - tokens no style reads (`pnpm tokens:build --unused`), each removed or given its use;
  - tokens used for a job other than their own (a border colour as text), from `DESIGN.md` and review;
  - one-off values the lint was told to allow, each turned into a token or removed;
  - parts that do the same job twice (`pnpm inventory`);
  - contrast that slipped, from the tokens check in every mode;
  - visual drift, from a run of the visual gate on every story. That run is the release audit's, started on the
    owner's words (`pnpm test:visual --all --because "<their words>"`,
    [IMP-18](17-implementation-and-audits.md#imp-18--test-and-audit-only-what-you-changed)), and it's what finds a token
    change's reach into a screen no change touched.

**Why.** Lint catches a value typed today; it doesn't catch a token used for the wrong job, two parts that grew into
one, or a mode nobody opened in months. A regular audit finds what the checks can't see before it spreads.

**Checked by.** `pnpm tokens:build --unused`, `pnpm standards:check`, `pnpm test:visual --all --because "<the
owner's words>"`, review.

## SYS-18 · Built around OpenDesign, Storybook and Playwright

**Rule.**
- The system is built around three tools, each with one job, and none doing another's:
  - **OpenDesign designs.** A design, a part and a direction are drawn there, through its own tools, with its craft
    rules ([DPR-1](15-design-process.md#dpr-1--design-runs-on-the-harness-or-not-at-all)). It reads the system from
    `DESIGN.md`, synced into its catalogue ([SYS-13](#sys-13--designmd-is-generated-and-opendesign-reads-it)), so
    what it draws is drawn in the system's tokens and choices.
  - **Storybook is where the system is seen, tested and audited, together.** Every foundation, part, pattern, shell
    component and screen is a story there ([SYS-11](#sys-11--storybook-is-the-systems-home)): it's where the owner, a
    designer, a reviewer and an agent look at the same thing, and every check of the look runs against it.
  - **Playwright automates the looking.** The story audit
    ([IMP-10](17-implementation-and-audits.md#imp-10--the-visible-audit)), the visual baselines
    ([VIS-5](13-visual-verification.md#vis-5--every-part-pattern-and-shell-story-has-its-baselines)) and a walk of a design all
    drive Storybook's stories in a real browser with Playwright, and what it writes goes in `temp/`
    ([LAY-17](01-project-layout.md#lay-17--throwaway-output-goes-in-temp)).
- What each check covers is what the work changed, never the whole of Storybook
  ([IMP-18](17-implementation-and-audits.md#imp-18--test-and-audit-only-what-you-changed)), in rounds that narrow
  ([IMP-8](17-implementation-and-audits.md#imp-8--build-every-item-then-check-what-changed-and-narrow)).
- A design system that's adopted, not built ([SYS-4](#sys-4--one-design-system-built-or-adopted)), keeps Storybook and
  Playwright, and is read in OpenDesign through its own package.

**Why.** A system designed in one tool, shown in another and checked by hand drifts between the three. Each tool
reading the same generated source, and each kept to its own job, is what lets a design, its stories and its checks
agree, and lets anyone (a person or an agent) find where each thing is done.

**Example.** A new notice variant is drawn in OpenDesign from the synced `DESIGN.md`, built as a part with its
stories, looked at in Storybook in every mode, and checked by Playwright: the audit and the visual compare run on the
notice's own stories and nothing else, and the hand-over names the screens that draw it.

**Checked by.** `pnpm standards:check` (tokens: `DESIGN.md` current; stories: a page for each foundation; scripts),
`pnpm design:sync`, `pnpm test:visual`, `pnpm audit:stories`, review.
