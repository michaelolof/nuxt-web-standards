# 11 · Foundations

How each foundation of a design system is built: what to decide, in what order, what it produces, and what proves it.
A foundation is a set of tokens and the rules for using them; it binds to no part, so parts can change without the
foundations moving ([FND-14](#fnd-14--layout-is-a-foundation-built-when-a-design-needs-it)).

No rule here gives a value. Each gives the method that finds the project's own value from its brief
([SYS-2](10-design-system.md#sys-2--the-brief-comes-before-any-value)) and principles
([SYS-5](10-design-system.md#sys-5--principles-and-voice-are-written-first)), the tokens it ends in, and the check or
the Storybook page that proves it. Where a value comes from a standard (WCAG 2.2's contrast ratios and target sizes),
the standard is named.

Each foundation reads its OpenDesign craft rule whole before it starts
([DPR-1](15-design-process.md#dpr-1--design-runs-on-the-harness-or-not-at-all)): colour reads `color`; type reads
`typography` and `typography-hierarchy`; motion reads `animation-discipline`; states read `state-coverage` and
`form-validation`; every foundation reads `accessibility-baseline`, and a product in a right-to-left language reads
`rtl-and-bidi`. Where a craft rule and the project's brief disagree, the brief wins on the value and the review note
says so.

## Rules at a glance

| ID | Rule | Enforced by |
| --- | --- | --- |
| FND-1 | Every colour has a job before it has a value: the brand's colours, the neutrals, the states and any accent, each named for what it does; a colour no job needs isn't added. | review |
| FND-2 | Each hue is a ramp built in a perceptual space: the same steps across hues at matched lightness, its chroma eased to stay in gamut, every step inside sRGB or given its sRGB fallback. | `pnpm standards:check` (tokens: gamut), the Colour page, review |
| FND-3 | Colour roles are one set (surfaces, text, borders, actions, states, focus), each mapped to a ramp step in every theme; dark is mapped for dark, never inverted. | `pnpm standards:check` (tokens: tiers, complete), review |
| FND-4 | Contrast is measured wherever a colour lands: every text, glyph and control colour on every surface it can sit on, in every theme and state, at WCAG 2.2's ratios, declared in the config. | `pnpm standards:check` (tokens: contrast) |
| FND-5 | Colour is never the only signal: a state also has a word, an icon or a shape, and the state colours are checked under colour-blindness simulation. | review, the Colour page |
| FND-6 | Typefaces are chosen against written criteria: legibility at the smallest size, the figures and weights the roles need, every script in the brief, the licence and the cost; each face has one job. | review |
| FND-7 | Fonts are self-hosted as woff2, subset, and declared at the weight the file holds; every family leads with one, never a system font; nothing is synthesised, and the fallback is matched so the swap doesn't move text. | `pnpm standards:check` (fonts, tokens), review |
| FND-8 | The type scale is built from its jobs: list them, give each the fewest sizes that make its level clear, set each step's line height on the grid and its tracking, and make it hold at 200% zoom. | the Type page, review |
| FND-9 | The type scale is closed: every piece of text is one of its typography tokens, never a size between them; inside a size, weight and colour make the hierarchy. | Stylelint (typography tokens), the story audit, review |
| FND-10 | Text is set for reading and for data: a measure for prose, tabular figures for numbers, breaking for long words, truncation only where the whole is reachable, and links told apart by more than colour. | review |
| FND-11 | Space comes from one base unit: a primitive ramp of its multiples, semantic tokens by job (insets, gaps, a page's margins), related things closer than unrelated ones, density as a mode. | Stylelint, the story audit, review |
| FND-12 | Sizes are tokens: control heights shared by every control of a size, targets of at least 24 CSS px (the brief's own size for touch), icon sizes, and border widths. | the story audit, review |
| FND-13 | Breakpoints come from the content: few, named, set where layouts break, from 320 CSS px up; each sets its columns, gutters, margins and widest measure; a part that lives at several widths uses a container query. | the Layout page, the story audit, review |
| FND-14 | Layout is a foundation, built when a design needs it: page regions and templates exist when a screen needs them, never ahead; foundations bind to no part. | review |
| FND-15 | A few radii and border widths, each with a job; a nested corner's radius is its container's less the gap between them; space separates before a line does. | the Shape page, review |
| FND-16 | Elevation is a few levels, each with a job and one shadow from one light source; dark themes show height by surface; a scrim is its own token; nothing else casts a shadow. | the Depth page, review |
| FND-17 | Stacking order is a token scale, a layer per job with room between; no z-index literal, and a part that makes a stacking context says why. | Stylelint, review |
| FND-18 | Motion has a job before it has a value: it shows where something came from or went, confirms, or shows a change; it never decorates data or shows a number that isn't true. | review |
| FND-19 | Durations and easings are tokens, scaled by the distance and size of what moves; entrances decelerate, exits accelerate and are shorter; each transition the product has is named once. | Stylelint, the Motion page, review |
| FND-20 | Motion respects the person: reduced motion is a context that removes movement, nothing flashes, anything moving over five seconds can be paused, focus never animates, and only transform and opacity move. | `pnpm standards:check` (tokens: complete), Stylelint, review |
| FND-21 | One icon set, on one grid: a box, a live area, one stroke and corner, a rule for filled and outlined, sizes as tokens, optimised SVG in `currentColor`, through one part. | `pnpm standards:check` (stories: the Icons page), review |
| FND-22 | An icon is decorative or it has a name: decorative is hidden from assistive technology, meaningful is named, an icon-only control has a label, and only directional icons mirror. | the story audit (axe), review |
| FND-23 | Brand assets have their rules and one part each: the logo's variants for each ground, its clear space and smallest size; every exported asset is rendered and looked at before use. | review |
| FND-24 | Images are art-directed and sized for the screen: aspect ratios as tokens, modern formats with fallbacks, responsive sources, reserved space, and alternative text by its rule. | review |
| FND-25 | **Applies when** the product draws charts: charts have palettes of their own (categorical, sequential, diverging) told apart by lightness as well as hue, with every series readable without colour. | `pnpm standards:check` (tokens: contrast), review |
| FND-26 | Every interactive part has the whole set of states (rest, hover, focus, pressed, selected, disabled, read-only, loading, invalid), each made of tokens; loading keeps the part's size. | the story audit, review |
| FND-27 | Focus is always visible: one indicator token, at least 2 CSS px and 3:1 against what's around it, shown on `:focus-visible`, never removed, never hidden under something sticky. | Stylelint, `pnpm standards:check` (tokens: contrast), review |
| FND-28 | The voice and its words are written down: tone, person, casing, a glossary of one word per thing, and the formula for an error, an empty state and a confirmation. | review |
| FND-29 | Numbers, dates and money are the locale's, formatted through `Intl` in one place, never by hand; times say their zone. | ESLint (`CMP-16`), review |
| FND-30 | The system holds every language and direction the brief names: no string in a part's code, room for longer text, logical properties, and the direction from the locale. | Stylelint (where right-to-left is in the brief), review |
| FND-31 | One base stylesheet starts every page from the tokens: body type, colour and surface, no browser margins, the focus indicator; the app and Storybook load the same stylesheets in the same order. | `pnpm standards:check` (sheets), Stylelint, the visual gate, review |

---

## FND-1 · Every colour has a job before it has a value

**Rule.**
- Before a ramp is built, the colour foundation lists the jobs colour does in this product, from the brief and the
  audit ([SYS-3](10-design-system.md#sys-3--audit-what-exists-before-replacing-it)):
  - **the brand's colours**, as given, and which of them can carry an action, a ground or an accent;
  - **the neutrals** that carry text, surfaces and borders;
  - **the states** the product reports (success, warning, danger, information, and any of the product's own, such as
    a payment that's pending), one hue each;
  - **an accent** where the principles call for one, and the charts' colours where there are charts
    ([FND-25](#fnd-25--charts-have-palettes-of-their-own)).
- Each hue is named for what it is (`neutral`, `blue`) at the primitive tier and for what it does at the semantic tier
  ([SYS-8](10-design-system.md#sys-8--token-names-follow-one-grammar)).
- A colour with no job isn't added. A new hue is added only by naming the job no existing hue can do.
- A brand colour that can't meet a ratio it would need as text is used where it can (a fill under text that passes, an
  indicator beside a word), and the job it can't do goes to a step that can, recorded in the brief.

**Why.** Colours chosen for how they look multiply until no one knows which grey is which. A palette that starts from
its jobs stays the size of its jobs, and each colour's use is decided before anyone argues about its shade.

**Checked by.** review.

## FND-2 · Ramps are built in a perceptual colour space

**Rule.**
- Each hue becomes a ramp of steps, built in OKLCH (or OKLab), whose lightness is perceptual, so a step's lightness
  means the same in every hue:
  1. **Fix the steps:** the same number of steps, and the same names (`100` to `900`, or `50` to `950`), in every
     ramp, from the brief's need for surface tints, borders, text and fills.
  2. **Space the lightness:** each step at a set lightness, the same in every hue, so step 700 of red and of blue give
     similar contrast on the same ground. Match the brand's colour to the step nearest its lightness and build the
     ramp around it.
  3. **Hold the hue:** the same hue through the ramp, adjusted only where a hue visibly shifts as it lightens (yellow
     towards green, blue towards purple), and the adjustment recorded.
  4. **Ease the chroma:** strongest in the middle, less at the ends, so the light and dark steps stay in gamut and
     don't turn muddy.
  5. **Check the gamut:** every step inside sRGB, or, where the brief supports wide-gamut screens, inside Display P3
     with an sRGB `hex` fallback in the token.
- Neutrals are a ramp too, pure or tinted towards the brand's hue as the principles choose.
- Each step is a primitive token in its colour space (`"colorSpace": "oklch"`); the ramps are shown side by side on
  the Colour page, so uneven steps are seen.

**Why.** Ramps picked by eye in RGB have steps of uneven lightness, so the same step passes contrast in one hue and
fails in the next, and every role has to be checked hue by hue. Perceptual lightness makes the ramps predictable, and
contrast follows from the step.

**Example.** The brand's blue measures L 0.55 in OKLCH, close to step 600's lightness. The blue ramp is built around it
at the same nine lightnesses as the neutral ramp, so `blue.700` on `neutral.50` passes wherever `neutral.700` does.

**Checked by.** `pnpm standards:check` (tokens: a colour outside sRGB without a `hex` fallback), the Colour page, review.

## FND-3 · Colour roles are one set, mapped for each theme

**Rule.**
- The semantic colour tokens are one set of roles. A project's set starts from these and keeps only what it uses:
  - **surface:** the page, a raised surface, a sunken one, an overlay, the inverse, selected, hovered;
  - **text:** strong, body, secondary, muted, disabled, inverse, on an action, a link (and visited, where the product
    needs it);
  - **border:** the default, strong, a divider, a control's edge, selected;
  - **action:** each kind the product has (primary, secondary, danger), with its background, text and border, each at
    rest, hover, pressed and disabled;
  - **state:** each state's text, background, border and solid fill;
  - **focus:** the indicator ([FND-27](#fnd-27--focus-is-always-visible)).
- Each role is a semantic token pointing at a ramp step, in every theme ([SYS-9](10-design-system.md#sys-9--a-mode-is-a-modifier-and-every-mode-is-whole)).
  A role is added only with its job, written in its `$description`.
- Each theme is mapped for itself. In a dark theme: surfaces get lighter as they rise
  ([FND-16](#fnd-16--elevation-is-a-few-levels-from-one-light)); saturated colours move to steps that don't glow;
  body text sits a step below the lightest so it doesn't halate; and every pair is measured again
  ([FND-4](#fnd-4--contrast-is-measured-wherever-a-colour-lands)). A dark theme is never the light one inverted.
- `color-scheme` and `theme-color` in the page follow the theme, so the browser's own controls and bars match.

**Why.** Without a fixed set of roles, each screen picks the step that looks right on its ground, and the next theme
finds a hundred pickings to redo. Roles mapped once per theme make every screen correct in every theme at once.

**Example.** `semantic.color.text.secondary` points at `neutral.600` in light and `neutral.300` in dark. A refund's
reason, an order's date and a field's hint all read it, and none of them is checked one by one.

**Checked by.** `pnpm standards:check` (tokens: semantic colours point at primitives; every theme sets every colour
role), review.

## FND-4 · Contrast is measured wherever a colour lands

**Rule.**
- `designSystem.contrast` lists every pair the system draws: each text, glyph and control colour, with every surface it
  can land on, and what it is:
  - `"text"`: 4.5:1 (WCAG 2.2 1.4.3);
  - `"large"`: text at least 24 CSS px, or 18.66 CSS px bold: 3:1;
  - `"ui"`: a control's edge, an icon that carries meaning, a focus indicator, a chart's mark: 3:1 against what's
    beside it (1.4.11).
- The surfaces include every state a colour lands on: a row's hover and selected fills, a disabled field's ground, a
  notice's tint, a raised surface over the page. A pair is listed against the darkest and lightest ground it can sit
  on, not only the page.
- The tokens check computes each pair from the tokens in every combination of the modes that change colour, converting
  each colour space to sRGB and compositing any alpha over the ground, and fails a pair under its ratio. A failure is
  fixed by mapping the role to another step, never by an exception.
- Text is never made quieter with `opacity`: a contrast check reads the colour, not the opacity above it. A quieter
  text is a quieter colour role.

**Why.** A colour checked on white passes and then sits on a tinted row, a hover fill or a dark card where it fails.
Measuring every pair where it lands, in every theme, is the only way "it passes" is true on every screen.

**Example.**

```js
contrast: [
    { fore: "semantic.color.text.secondary", back: ["semantic.color.surface.page", "semantic.color.surface.raised", "semantic.color.surface.hover"], kind: "text" },
    { fore: "semantic.color.border.control", back: ["semantic.color.surface.page", "semantic.color.surface.raised"], kind: "ui" },
],
```

**Checked by.** `pnpm standards:check` (tokens: contrast of every listed pair in every theme).

## FND-5 · Colour is never the only signal

**Rule.**
- Every state, status and difference that colour shows is also shown another way: a word, an icon, a shape, a
  position, an underline (WCAG 2.2 1.4.1). An error has its message; a status has its label; a link in a sentence is
  underlined.
- The state colours, and the chart colours, are looked at under colour-blindness simulation (protanopia, deuteranopia,
  tritanopia, achromatopsia, in the browser's rendering emulation) on the Colour page, and each pair that must be told
  apart still is.
- Each state has one tone, used everywhere it's shown: the same success colour in a badge, a notice and a chart.

**Why.** One in twelve men can't tell some reds from greens, and nobody can tell colours apart on a washed-out screen in
sunlight. A second signal is what makes a status readable by everyone.

**Checked by.** review, the Colour page.

## FND-6 · Typefaces are chosen against written criteria

**Rule.**
- Before choosing, the type foundation writes the criteria from the brief, and each candidate face is scored against
  them in the review note:
  - legibility at the smallest size the product uses: x-height, open apertures, distinct `I`, `l`, `1` and `O`, `0`;
  - the figures the product needs: tabular and proportional, lining, a slashed or dotted zero where codes are read;
  - the weights the roles need, and whether a variable font gives them in one file;
  - every script and language in the brief, with its diacritics;
  - its licence for the web, the app, email and the other surfaces in the brief;
  - its weight in bytes, subset, against the brief's budget.
- Each face has one job: a face for text, one for code and data where the product shows them, one for display where
  the principles call for it. A fourth face needs a job none of the three can do.
- The system's own font stack is a valid choice, and is chosen against the same criteria.

**Why.** A face chosen for how it looks in a headline can fail at the size most text is set in, or lack the figures a
table needs. Written criteria make the choice once, for the reasons that matter, and show what was traded.

**Checked by.** review.

## FND-7 · Fonts load without faking or shifting

**Rule.**
- Fonts are served from the project, as woff2, listed first in each `src`; subset to the scripts in the brief with
  `unicode-range`.
- Every font family token leads with a face the project serves. A system font (`ui-monospace`, `Menlo`, `system-ui`)
  or a generic family comes only after it, as the fallback: a system font is whatever each machine holds, so it
  renders differently on each, and even the pinned image can pick a different one between two captures
  ([VIS-4](13-visual-verification.md#vis-4--a-story-renders-the-same-on-every-run)).
- Each `@font-face` declares the weight (or the range, for a variable font) the file actually holds, read from the file,
  never from its name: a face declared a step off is synthesised or skipped by the browser.
  `font-synthesis: none` where every weight and style the scale uses is present.
- Each face has `font-display` chosen for its job (`swap` for text, `optional` where a late swap would move a layout
  people are already reading), and only the faces on the first view are preloaded.
- Each face's fallback is matched to it with `size-adjust`, `ascent-override`, `descent-override` and
  `line-gap-override` (Nuxt's fonts module writes them), so the swap from fallback to font moves nothing.

**Why.** A weight declared wrongly renders a faked bold or the wrong face with no error; an unmatched fallback makes the
page jump when the font arrives. Both are invisible in review on a fast machine and obvious on a slow one.

**Example.** A file named `Text-SemiBold.woff2` holds weight 700. It's declared `font-weight: 700`, and the scale's
"semibold" role points at 700, rather than declaring 600 and leaving the browser to fake 700.

**Checked by.** `pnpm standards:check` (fonts: each `@font-face`'s weight is what its file holds, woff2 comes first,
`font-display` is set; tokens: every font family token leads with a face the project serves), review.

## FND-8 · The type scale is built from its jobs

**Rule.**
1. **List the jobs** text does in the product, from the brief and the audit: a page's title, a section's heading, a
   card's heading, body text, a label, a value, an action's label, a caption, a table's head, code and identifiers, a
   figure that leads a page, display text where the principles call for it.
2. **Set the body size** first, from the reading distance and density in the brief: what a person reads most is the
   anchor every other step is measured from.
3. **Find the fewest sizes** that give each job a level a reader can tell apart: by a ratio (each step the last times a
   fixed number) or by hand from the jobs, then checked side by side on the Type page with real content. Two jobs share
   a size where weight and colour can tell them apart.
4. **Set each step:** its line height on the base unit's grid ([FND-11](#fnd-11--space-comes-from-one-base-unit)),
   looser for small text and tighter as size grows; its tracking, tighter for large text and looser for small or
   capitalised text; its weight.
5. **Make it hold:** a step that changes across widths does so at a breakpoint or with `clamp()` between limits; text
   still reads, without overlap or loss, at 200% zoom (1.4.4) and with WCAG's text-spacing overrides (1.4.12).
- Each step is a semantic `typography` token (family, size, weight, line height, tracking), named for its job.

**Why.** A scale built from a ratio alone has sizes no job needs and jobs no size fits. Built from the jobs, it has
exactly the levels the product uses, and each is set for the size it is rather than scaled from one.

**Example.** The jobs show that a table's head and a caption can share the small size, told apart by weight, and that
the product needs no size between body and card heading. The scale has five steps instead of the eight a ratio gave.

**Checked by.** the Type page (each token's specimen, size and line height as the browser computed them), review.

## FND-9 · The type scale is closed

**Rule.**
- Every piece of text is set with one of the scale's typography tokens (`font: var(--app-typography-<job>)`), never a
  size, weight, line height or family of its own, and never a size between two steps.
- Inside a step, hierarchy comes from weight and colour: a fact's label and its value are the same size, apart by
  weight and colour role; a row's name is never larger than the row's other cells.
- The text colours are the colour foundation's text roles ([FND-3](#fnd-3--colour-roles-are-one-set-mapped-for-each-theme)).
- Nothing a person must read is smaller than the brief's minimum.

**Why.** Sizes chosen screen by screen leave a reader no hierarchy to follow and make each feature look like a
different product. A closed scale gives every screen the same levels, and weight and colour do the rest.

**Checked by.** Stylelint (a `font` is a typography token; no `font-size`, `font-weight`, `line-height` or
`font-family`), the story audit (text whose computed size isn't on the scale), review.

## FND-10 · Text is set for reading and for data

**Rule.**
- **Prose** has a measure: a paragraph's line is at most the measure token (in `ch`, from the type foundation's body
  size), and paragraphs are spaced from the scale.
- **Numbers** that are compared (in tables, amounts, totals) use tabular figures (`font-variant-numeric:
  tabular-nums`), and an amount never wraps.
- **Long words and addresses** break where they must (`overflow-wrap: anywhere` in cells) rather than overflow.
- **Truncation** is only for text whose whole is reachable (a title on hover, the record it opens), and never for
  what a person must read in full to act: an amount, an identifier, a reason.
- **Links** in running text are told apart from it by more than colour: an underline, or a contrast of 3:1 with the
  text around it plus a non-colour signal on hover and focus (1.4.1).

**Why.** Type that's right in a specimen can still fail in use: a line too long to follow, a column of numbers that
jitters, an address that breaks a card, a reference cut off just before the digit that mattered.

**Checked by.** review.

## FND-11 · Space comes from one base unit

**Rule.**
- The space foundation picks one base unit from the brief's density and the type scale's line heights, and its
  primitive ramp is multiples of it, with finer steps at the small end where controls need them.
- Semantic space tokens are named by job, not by size:
  - **insets:** a control's padding, a card's, a dialog's, a page's;
  - **gaps:** between items in a group, between groups, between sections, between a label and its field;
  - **the page's margins** at each breakpoint ([FND-13](#fnd-13--breakpoints-come-from-the-content)).
- Proximity carries meaning: what belongs together is closer than what doesn't, so a gap between groups is always
  larger than a gap inside one.
- A denser or roomier layout is a density mode that points the semantic space tokens at other steps
  ([SYS-9](10-design-system.md#sys-9--a-mode-is-a-modifier-and-every-mode-is-whole)), never a second set of parts.

**Why.** Spacing chosen by eye drifts by a few pixels on every screen, and a few pixels is enough to break alignment
and blur which things belong together. One unit and named jobs make every gap a decision made once.

**Checked by.** Stylelint (no pixel or rem spacing), the story audit (spacing off the base unit), review.

## FND-12 · Sizes are tokens: controls, targets and icons

**Rule.**
- **Controls** have a height for each size the system offers (small, medium, large, as the principles need), and every
  control of a size uses it: a field, a select, a button and a segmented control beside each other line up.
- **Targets:** every pointer target is at least 24 by 24 CSS px, or spaced so a 24 px circle on it doesn't reach the
  next (WCAG 2.2 2.5.8); the brief sets the size for touch, and touch targets meet it.
- **Icons, avatars and marks** have their sizes as tokens, matched to the type steps they sit beside.
- **Borders** have their widths as tokens: a hairline, a control's edge, a selected or focused edge.

**Why.** A field two pixels shorter than the button beside it is the first thing a careful eye sees and the last thing a
review finds. Sizes as tokens make alignment automatic and touch targets a property of the part.

**Checked by.** the story audit (targets under the minimum), review.

## FND-13 · Breakpoints come from the content

**Rule.**
- Breakpoints are set where the content breaks, not at devices: lay out the pages the brief names, widen the browser
  from 320 CSS px (WCAG 2.2 1.4.10 reflow) to the widest in the brief, and put a breakpoint where the layout stops
  working. Keep them few and named (`compact`, `medium`, `wide`), as `semantic.breakpoint` tokens, used in media
  queries through the generated SCSS.
- Each breakpoint sets the layout grid: its columns, gutter, page margin and widest content measure, as layout tokens.
- A part that sits at several widths (in a sidebar and in a page) responds to its container
  (`@container`), not the window.
- Nothing scrolls sideways at 320 CSS px except content that needs two dimensions (a wide table, a map), and that
  scrolls inside its own region.

**Why.** Device widths change every year; where a layout breaks is a fact about the content. Breakpoints set by the
content hold on screens that don't exist yet, and container queries let one part be right wherever it's placed.

**Checked by.** the Layout page, the story audit (horizontal overflow at each width), review.

## FND-14 · Layout is a foundation, built when a design needs it

**Rule.**
- Page regions (the shell's navigation, the header, the content, an aside, the footer), safe areas and scroll
  containers are the layout foundation's, as tokens and layout parts.
- No layout exists until a design needs it: a page uses the shell and the patterns; a new layout or template is added
  when a design first needs it, never ahead of it.
- Foundations bind to no part: they set words, values and forms only, so the parts above them can change without the
  foundations changing.

**Why.** A layout built ahead of any design is redrawn when the design comes, and a foundation tied to a part moves
every time the part does.

**Checked by.** review.

## FND-15 · A few radii and borders, each with a job

**Rule.**
- Radii are a few semantic tokens, each with a job (none, a control, a card, a sheet or dialog, a pill), over a
  primitive scale. A part reads its job's radius, never a number.
- A corner inside another corner has the outer radius less the gap between them, so the curves run parallel; where that
  comes to zero or less, the inner corner is square.
- Borders are the colour foundation's border roles at the size foundation's widths. Space separates things first; a
  divider is added only where space alone doesn't, and a border only where a surface needs an edge.

**Why.** Radii picked per part give a product five kinds of corner that almost match. A few radii with jobs, and the
nesting rule, make every surface look like it came from one hand.

**Checked by.** the Shape page, review.

## FND-16 · Elevation is a few levels from one light

**Rule.**
- Elevation has a few levels, each with a job: the page (flat), raised (where the principles give surfaces a shadow),
  an overlay (a menu, a popover), and a modal (a dialog, a sheet). Each is a semantic `shadow` token.
- Every shadow comes from one light source: a key shadow offset downward and a soft ambient one, both from the colour
  foundation's shadow colour, larger and softer as the level rises.
- In a dark theme, height is shown by the surface getting lighter as it rises; shadows there are weaker or absent.
- A modal's scrim is its own token, with its colour and opacity.
- Nothing else casts a shadow, and a shadow never stands in for a border.

**Why.** Shadows tuned part by part come from different lights, and a page with three light sources looks wrong
without anyone saying why. A few levels from one light give depth a meaning: the higher it is, the more it's in front.

**Checked by.** the Depth page, review.

## FND-17 · Stacking order is a token scale

**Rule.**
- Every layer that stacks has a semantic `z` token, in order, with room between them for later layers: the base,
  sticky content, the navigation, a dropdown, an overlay, a modal, a toast, a tooltip.
- No z-index is a number in a style. A new layer is a new token in its place in the order.
- A part that creates a stacking context (by `transform`, `opacity`, `filter` or `isolation`) says so in its docs, so a
  layer above it isn't trapped beneath.

**Why.** Z-indexes chosen as numbers escalate (10, 100, 9999) until a tooltip hides under a header. An ordered scale
makes "what's on top" a decision written once.

**Checked by.** Stylelint (a `z-index` is a token), review.

## FND-18 · Motion has a job before it has a value

**Rule.**
- Motion is used for one of these jobs, and the motion foundation lists which the product has:
  - to show where something came from or went (a sheet from its edge, a menu from its trigger);
  - to confirm an action (a press, a saved state);
  - to show a change of state (expanding, selecting, a value updating in place);
  - to draw attention once, to something that needs it now.
- It never decorates data, and never shows a value that isn't true: a figure is never animated through numbers it
  doesn't hold, and a total never counts up.
- Each transition the product has (an overlay entering and leaving, expanding and collapsing, a page change, feedback,
  a loading state) is named once in the foundation, with its job, and parts use it by name.

**Why.** Motion without a job is noise that slows every task down, and motion that animates numbers shows people money
or counts they don't have. A job for each motion keeps it useful and true.

**Checked by.** review.

## FND-19 · Durations and easings are tokens, scaled by distance

**Rule.**
- Durations are a short primitive scale, and semantic `duration` tokens by job. A motion's duration grows with the
  distance it covers and the size of what moves: a hover's change is shorter than a menu opening, which is shorter than
  a sheet crossing the screen.
- Easings are `cubicBezier` tokens by job: things entering decelerate (ease out), things leaving accelerate (ease in),
  things moving on screen do both (ease in and out). An exit is shorter than its entrance.
- Each named transition is a `transition` token (its duration, its delay and its easing) or a keyframes rule in the
  motion foundation's stylesheet, with its tokens.
- Stagger, where a list arrives, is capped so the last item arrives within the transition's own duration.

**Why.** Durations chosen per part make a product feel uneven: one menu snaps, the next drifts. Scaled by distance from
one set, every motion feels like the same physics.

**Checked by.** Stylelint (no duration or `cubic-bezier()` in a style), the Motion page, review.

## FND-20 · Motion respects the person

**Rule.**
- Reduced motion is a context of the `motion` modifier, chosen by `prefers-reduced-motion: reduce`: movement (travel,
  scale, parallax) becomes none or a fade, and its durations drop. Where an animation would still draw a frame at its
  start, the reduced context runs none at all.
- Nothing flashes more than three times in a second (2.3.1). Anything that moves, blinks or scrolls by itself for more
  than five seconds can be paused, stopped or hidden (2.2.2).
- Focus indicators and error messages appear at once, never animated in.
- Motion animates `transform` and `opacity` only, so it runs on the compositor at the screen's frame rate; layout
  properties (`height`, `top`, `width`) never animate, except a region measuring its own height to open.

**Why.** For people with vestibular disorders, motion causes real sickness; for everyone, motion that drops frames
feels broken. Respecting the setting and moving only what's cheap to move keeps motion helpful for all.

**Checked by.** `pnpm standards:check` (tokens: the reduced context sets every motion token), Stylelint (durations are
tokens), review.

## FND-21 · One icon set, on one grid

**Rule.**
- The product has one icon set, chosen or drawn against the brief, and nothing from another set beside it. Its grid is
  written down: the box, the live area inside it, the stroke width, the corner and cap style, and the rule for filled
  and outlined (such as filled for selected).
- The stroke stays the same at every size, by drawing per size or with `vector-effect: non-scaling-stroke`; a glyph
  keeps its proportions in its box.
- Icon sizes are tokens matched to the type steps ([FND-12](#fnd-12--sizes-are-tokens-controls-targets-and-icons)).
- Every glyph is optimised SVG, coloured with `currentColor`, drawn by one icon part by its name; no icon font, no
  emoji, no character standing in for a glyph.
- The Icons page shows every glyph by name, at every size, in every theme.

**Why.** Icons from two sets, or one set at uneven strokes, look like two products. One grid and one part make every
glyph sit on the line and follow the text's colour in every theme.

**Checked by.** `pnpm standards:check` (stories: the Icons page, where `Icons` is a foundation), review.

## FND-22 · An icon is decorative or it has a name

**Rule.**
- An icon beside a word that says the same is decorative: `aria-hidden="true"`.
- An icon that means something on its own has an accessible name, and an icon-only control has a visible tooltip and
  an `aria-label` that says what it does, not what it shows ("Delete order", not "Bin").
- In a right-to-left layout, icons that show direction (arrows, a back chevron, progress) mirror; icons of things
  (a clock, a tick, a play button, a brand) don't.

**Why.** An unnamed icon is a silent button to someone using a screen reader, and a mirrored clock reads as an error.
Deciding each icon's role once makes both right in every part.

**Checked by.** the story audit (axe: names), review.

## FND-23 · Brand assets have their rules and one part each

**Rule.**
- The logo has its variants (for a light ground, a dark one, and one colour), its clear space and its smallest size,
  written in the brand foundation, and one logo part that picks the variant from the mode it's drawn in. The wordmark is
  the drawn artwork, never typed.
- Every asset exported for the web (logos, illustrations, the favicon and app icons) is rendered and looked at in a
  browser before use, in each theme: an optimiser can strip a style an SVG depends on and leave it blank or black.
- Illustration and photography have their direction written down (their subjects, style, colour treatment and what
  never appears), so the next image is chosen by the same rule.

**Why.** A logo stretched, recoloured or placed on a ground it wasn't made for is the most visible mistake a product
can make, and an asset that renders wrongly after export looks fine in its file.

**Checked by.** review.

## FND-24 · Images are art-directed and sized for the screen

**Rule.**
- Aspect ratios are tokens (`size.ratio.card`, `size.ratio.hero`), and every image box reserves its space with
  `aspect-ratio`, so nothing moves as it loads.
- Images are served in modern formats with fallbacks (AVIF and WebP), at the sizes each breakpoint needs, through
  Nuxt Image with `sizes` and `srcset`; images below the first view load lazily, the largest above it doesn't.
- Alternative text follows one rule: an image that informs says what it shows in context; a decorative one has empty
  `alt`; text is never set in an image.
- Where a crop must change by width, the art direction is written per breakpoint (`<picture>` sources).

**Why.** Images are most of a page's weight and most of its layout shift. Sizes, formats and reserved boxes as part of
the system keep pages fast and still, by default rather than by care.

**Checked by.** review.

## FND-25 · Charts have palettes of their own

**Rule.**
- **Applies when** the product draws charts.
- The chart palettes are their own tokens, built from the ramps
  ([FND-2](#fnd-2--ramps-are-built-in-a-perceptual-colour-space)):
  - **categorical:** a few hues in a fixed order, told apart by lightness as well as hue, so they survive greyscale and
    colour-blindness simulation; more series than hues are grouped or labelled, never given lookalike colours;
  - **sequential:** one hue's steps, light to dark, for a quantity;
  - **diverging:** two hues meeting at a neutral, for values either side of a middle.
- Each series is readable without colour: direct labels, patterns or markers, and a table of the same data.
- A chart's text, axes and gridlines use the text and border roles; its marks are listed as `"ui"` pairs against the
  chart's ground ([FND-4](#fnd-4--contrast-is-measured-wherever-a-colour-lands)), in every theme.

**Why.** A chart is where colour carries the most meaning and is most often the only signal. Palettes built for the job,
with a second signal, make charts readable by everyone, in every theme.

**Checked by.** `pnpm standards:check` (tokens: contrast of the listed chart pairs), review.

## FND-26 · Every interactive part has the whole set of states

**Rule.**
- The state foundation defines how each state is drawn, once, in tokens: rest, hover, focus
  ([FND-27](#fnd-27--focus-is-always-visible)), pressed, selected or checked, disabled, read-only, loading, and
  invalid. Each is a colour role's state, a border, or a change the motion foundation names.
- A state changes as little as it can to be seen: one property class (a fill, an edge, a weight), never the part's size
  or position, so nothing around it moves.
- Hover applies only where the pointer can hover (`@media (hover: hover)`), so a tap doesn't leave it stuck.
- Disabled is drawn so it's still readable, and says why where the reason isn't obvious; read-only shows the value
  plainly and can be copied.
- Loading keeps the part's size and label space, so nothing shifts when it ends; invalid shows its message, never only a
  red edge ([FND-5](#fnd-5--colour-is-never-the-only-signal)).
- Every part's stories show each state it has ([PRT-8](12-parts-and-patterns.md#prt-8--a-parts-stories-hold-every-state-it-has)).

**Why.** States drawn part by part disagree: one button darkens on hover, the next lightens, a third grows. One
definition makes every control behave the same, and makes a missing state obvious.

**Checked by.** the story audit, review.

## FND-27 · Focus is always visible

**Rule.**
- One focus indicator, as tokens (its colour, width and offset), drawn on `:focus-visible` on every focusable part:
  at least 2 CSS px thick around the part, and 3:1 against the colours next to it (WCAG 2.2 1.4.11, with 2.4.13 as the
  aim). An offset ring, or a ring of the page's colour inside the indicator's, keeps it visible on any fill.
- It's never removed (`outline: none` only where the indicator is drawn another way), and it appears at once.
- Nothing sticky hides it: a sticky header or footer leaves room (`scroll-padding`), so the focused element is at least
  partly visible (2.4.11).
- The focus indicator is listed in `designSystem.contrast` as a `"ui"` pair against every surface it can land on.

**Why.** For anyone using a keyboard, the focus indicator is the cursor. One that disappears on a dark button or under
a sticky header leaves them lost on the page.

**Checked by.** Stylelint (`outline: none` refused), `pnpm standards:check` (tokens: the focus pairs), review.

## FND-28 · The voice and its words are written down

**Rule.**
- The content foundation holds, beside the principles ([SYS-5](10-design-system.md#sys-5--principles-and-voice-are-written-first)):
  - **the tone**, and how it changes by moment (an error, a success, a warning), never its grammar;
  - **the person**: who the product speaks as and to;
  - **casing**: sentence case, or the project's own rule, used everywhere;
  - **a glossary**: one word for each thing the product has, the words never to use for it, and words never used at
    all;
  - **the formulas**: an error says what happened, what it means, and what to do, in that order; an empty state says
    what will be here and how to start; a confirmation says what will happen and whether it can be undone; a button
    says what it does as a verb and its object.
- Every string in the system's parts and patterns follows it, and its examples are on the introduction page.

**Why.** Words drift faster than colours: three screens call the same thing three names, and a person wonders whether
they're three things. A written voice and glossary make every screen speak as one product.

**Example.** The glossary says "refund", never "reversal" or "chargeback" for the same thing. An error reads "The refund
wasn't sent because the order is already closed. Reopen the order, then send the refund again."

**Checked by.** review.

## FND-29 · Numbers, dates and money are the locale's

**Rule.**
- Every number, amount, date, time, duration and list is formatted through `Intl`, in one place
  ([CMP-16](04-layers.md#cmp-16--values-are-formatted-through-sharedformat)), with the reader's locale and the amount's own currency;
  never concatenated or padded by hand.
- A time says which zone it's in, once per screen; a relative time ("3 hours ago") has the exact time on hover or
  focus.
- The type foundation's tabular figures are used wherever numbers line up
  ([FND-10](#fnd-10--text-is-set-for-reading-and-for-data)).

**Why.** A date written by hand is wrong for half the world, and an amount without its currency is a different amount
in another market. Formatting in one place makes every screen right in every locale.

**Checked by.** ESLint (`CMP-16`: no formatting outside `shared/format/`), review.

## FND-30 · The system holds every language and direction the brief names

**Rule.**
- No string is written in a part: a part takes its words as props or slots, so a screen can translate them.
- Parts leave room for longer text: labels wrap or the layout gives way, and every part's stories include its longest
  expected string.
- Where the brief includes a right-to-left language (`copy.rtl: true`), styles use logical properties
  (`margin-inline-start`, `inset-inline-end`, `text-align: start`) and the document's `dir` follows the locale; icons
  mirror by [FND-22](#fnd-22--an-icon-is-decorative-or-it-has-a-name); every story is looked at in right-to-left.
- Every face covers the scripts in the brief ([FND-6](#fnd-6--typefaces-are-chosen-against-written-criteria)).

**Why.** A system built for one language breaks on the first translation: a button's label overflows, an arrow points
the wrong way, a margin sits on the wrong side. Built for all of them from the start, it costs nothing extra.

**Checked by.** Stylelint (physical properties, where `copy.rtl` is on), review.

## FND-31 · The base stylesheet starts every page from the tokens

**Rule.**
- One stylesheet, `app/assets/base.css` (`pnpm tokens:init` writes it), sets what every element starts from: the box
  model, the body's surface, text colour and type, headings, paragraphs and lists without the browser's sizes and
  margins, form controls in the body's type, and the focus indicator on `:focus-visible`. It reads semantic tokens
  only.
- It is the one place an element is styled by its tag. A part styles its own classes and never an element outside it.
- The app loads the generated tokens first, then the font faces and the base, in `css` in `nuxt.config.ts`; Storybook's
  `.storybook/preview.ts` imports the same stylesheets in the same order, so a story starts from the page the app draws.

**Why.** Without one base, each part sets its own defaults or inherits the browser's, whose sizes and margins are values
no token holds, and two parts side by side disagree. A story that loads other stylesheets than the app proves nothing
about the app, and the visual gate would pass on a page nobody ships.

**Example.** A story shows a part's heading in the body's type, but the app shows it at the browser's 2em. The app loads
the base and Storybook doesn't: `pnpm standards:check` names the difference, and the preview imports the base.

**Checked by.** `pnpm standards:check` (sheets: the app loads the tokens and the base, and the preview loads what the
app loads), Stylelint (a part names no tag), the visual gate, review.
