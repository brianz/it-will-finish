---
name: It Will Finish
description: A transit-map guide to Temporal, where each chapter is a station on one thick rail.
colors:
  ground: "#ffffff"
  ground-night: "#0e1116"
  core-ink: "#121417"
  core-ink-night: "#eef1f5"
  muted-ink: "#596070"
  muted-ink-night: "#9ca4b2"
  rule: "#e1e4e8"
  rule-night: "#2a313c"
  platform: "#f3f4f6"
  platform-night: "#171c24"
  activity-red: "#e6261f"
  activity-red-night: "#ff4b42"
  timer-amber: "#ffb400"
  signal-cyan: "#0e7490"
  signal-cyan-night: "#3cc8ec"
  temporal-uv: "#444ce7"
  temporal-uv-night: "#8b90ff"
  space-black: "#141414"
  off-white: "#f8fafc"
  query-green: "#00854b"
  query-green-night: "#22c07c"
  text-on-line: "#ffffff"
  text-on-line-night: "#0e1116"
  activity-red-text: "#c8201a"
  activity-red-text-night: "#ff4b42"
  timer-amber-text: "#8a5f00"
  timer-amber-text-night: "#ffb400"
  code-string: "#b3261e"
  code-string-night: "#ff8f80"
  code-name: "#00804a"
  code-name-night: "#3fd08f"
typography:
  display:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "clamp(44px, 7vw, 80px)"
    fontWeight: 800
    lineHeight: 1.08
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "clamp(30px, 4vw, 46px)"
    fontWeight: 800
    lineHeight: 1.08
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1.08
    letterSpacing: "-0.02em"
  lede:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.55
  body:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  subhead:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1.3
  compact:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.4
  label:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1.25
  small:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.55
  code:
    fontFamily: "'JetBrains Mono', ui-monospace, Menlo, monospace"
    fontSize: "13.5px"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  mark: "3px"
  box: "6px"
  control: "12px"
  card: "14px"
  panel: "18px"
  pill: "999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "20px"
  lg: "28px"
  gutter: "max(5vw, 16px)"
  rail-inset: "64px"
  chapter: "clamp(44px, 5vw, 80px)"
components:
  button-primary:
    backgroundColor: "{colors.core-ink}"
    textColor: "{colors.ground}"
    rounded: "{rounded.pill}"
    padding: "9px 18px"
    height: "44px"
  button-outline:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.core-ink}"
    rounded: "{rounded.pill}"
    padding: "9px 18px"
    height: "44px"
  button-copy:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.core-ink}"
    rounded: "{rounded.pill}"
    padding: "4px 14px"
    height: "44px"
  chip-line:
    backgroundColor: "{colors.activity-red}"
    textColor: "{colors.text-on-line}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 13px"
    height: "34px"
  chip-amber:
    backgroundColor: "{colors.timer-amber}"
    textColor: "{colors.core-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 13px"
    height: "34px"
  answer-option:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.core-ink}"
    rounded: "{rounded.control}"
    padding: "8px 14px"
    height: "44px"
  answer-option-selected:
    backgroundColor: "{colors.core-ink}"
    textColor: "{colors.ground}"
    rounded: "{rounded.control}"
    padding: "8px 14px"
    height: "44px"
  panel:
    backgroundColor: "{colors.platform}"
    rounded: "{rounded.panel}"
    padding: "clamp(16px, 2.4vw, 24px)"
  code-block:
    backgroundColor: "{colors.platform}"
    textColor: "{colors.core-ink}"
    typography: "{typography.code}"
    rounded: "{rounded.card}"
    padding: "16px 18px"
---

# Design System: It Will Finish

## Overview

**Creative North Star: "The Line Map"**

The page is a transit map of Temporal. One thick rail runs down the left edge, and each chapter is a station on it. Every Temporal primitive has its own line colour. When a chapter's rail turns red or amber, the reader knows they have moved from core concepts to Activities or Timers before reading a word. The same language repeats at every scale. The nav is a line of stations. The fit check is a route with branches. The crash and saga demos are tracks whose dots fill in, pulse, turn red or get struck through as the workflow moves. A dot on a line always means a step, and its fill always shows that step's state.

The look is sturdy signage, not decoration. The hero is a Space Black band in Temporal's brand colours, where the page's thesis draws itself as you scroll. Below it, the ground is plain white (near-black at night) with black ink, high-contrast outlines, solid fills for "on", and flat grey platforms holding the interactive parts. The type is one heavy sans for headings and a plain mono for code, and nothing competes with the diagrams. Density is generous: wide chapter padding, text in measured columns of about 66 characters, and each tool beside its explanation on wide screens.

Temporal's brand colours are applied: UV `#444CE7` is the core line, and the hero is Space Black `#141414` with Off White `#F8FAFC` (temporal.io/brand). The logo is still to come. The colour roles are written so the hues can change while every role and rule stays the same.

**Key Characteristics:**
- One thick vertical rail down the left joins every chapter, coloured by that chapter's primitive.
- Five line colours, each tied to one meaning: Temporal UV (core concepts), activity red, timer amber, signal cyan, query green.
- A train rides the rail as the reader scrolls: the ridden track fills in, stations fill as it reaches them, and each chapter's colour blends into the next.
- Ring dots for steps. Hollow means pending, filled means done, red means failure.
- Pills for actions, rounded rectangles for containers, circles for state.
- Flat surfaces. Depth comes from grey platforms, not shadows.
- Every diagram is hand-drawn SVG or CSS, sized to its container. No chart or UI libraries.
- Light and dark themes through `light-dark()` for the chapters; the hero is always dark. Motion that switches off for reduced-motion users, except what follows the reader's own scrolling.

## Colors

A black-and-white page where colour belongs to the map. Each hue names a Temporal primitive and appears only where that primitive does. Temporal UV is the map's own line: durable execution, and the core concepts built on it.

### Primary
- **Temporal UV** (`temporal-uv`, night `temporal-uv-night`, `--uv`): The core line. Rails for the core-concept chapters (Fit check, Durable execution, Saga, Recap), the Durable execution line in the hero, the rail train, primary buttons, the focus ring, text selection and code keywords. The night value is lighter so it holds 4.5:1 on the night ground. Inside the hero it is always the brand value `#444CE7` (`--uv-brand`).
- **Core Ink** (`core-ink`, night `core-ink-night`): Text, outlines, station rings, selected answers and pills. It is the page's voice. A selected state is always ink, never UV: selection isn't a brand mark.

### Secondary
- **Activity Red** (`activity-red`, night `activity-red-night`): The Activities and Standalone Activities line: their rails, chips, code-margin ticks and Standalone Activity verdicts. It also marks failure states: crashed and failed stations, anti-pattern markers, warning callouts. Red means "this touches the world, and it can fail".
- **Timer Amber** (`timer-amber`, the same in both themes): Timers, Schedules and Start Delay. It is bright enough to stay readable on both grounds, so text on amber is always Core Ink.
- **Signal Cyan** (`signal-cyan`, night `signal-cyan-night`; the token is still `--blue`): Signals and people (human in the loop). It moved from blue to cyan when UV became the core line, so the two can't be mistaken on the map.
- **Query Green** (`query-green`, night `query-green-night`): Queries and Updates, and the success state in retry attempts. Light-mode green is deep enough (`#00854b`) to carry white text.

### Text on colour
The line colours are fills and rails. Small text needs its own values to pass 4.5:1:
- **Text on a line fill** (`text-on-line`, `--on-line`): white on the light-mode fills, Ground Night on the brighter dark-mode fills. Amber fills always take Core Ink (`--on-amber`).
- **Red and amber as text** (`activity-red-text` / `--red-text`, `timer-amber-text` / `--amber-text`): failure tags, the crashed-worker badge, failed retry attempts, timer log labels.
- **Red on the inverted surface** (`--red-text-inv`): the Event History panel is Core Ink, so red text there takes the other theme's red.

### Brand ground
- **Space Black** (`space-black`, `--space`) and **Off White** (`off-white`, `--offwhite`): the hero, in both themes, and the nav while it sits over the hero. The hero redefines `--bg`, `--ink`, `--uv` and `--on-line` and sets `color-scheme: dark`, so everything inside it takes the dark side of every token without rules of its own.

### Neutral
- **Ground** (`ground`, night `ground-night`): Page background, and the background of controls and code that sit inside a platform.
- **Platform Grey** (`platform`, night `platform-night`): Panels that hold demos, code blocks on the page ground, and card cells. It is the only "raised" surface, and it is raised by tone alone.
- **Muted Ink** (`muted-ink`, night `muted-ink-night`): Hints, captions, pending station labels, unvisited nav stops and code comments.
- **Rule** (`rule`, night `rule-night`): Unridden track (the grey line between stations), table borders, unselected control outlines and the nav's base line.
- **Code String and Code Name** (`code-string`, `code-name` and their night pairs): Syntax colours for string literals and decorated names in Python snippets. Use them only inside code.

### Named Rules
**The One Line, One Meaning Rule.** Each line colour stands for exactly one primitive family. Never use red, amber, cyan or green to decorate, add emphasis or "add some colour". If a new element doesn't belong to a primitive, it is Core Ink.

**The Colour Comes From The Chapter Rule.** Components read their line colour from a `--c` custom property that the enclosing section or element sets (`style="--c:var(--red)"`). Rails, station dots, list markers and chips all inherit it. Don't hard-code a hue inside a component. A chapter's colour, and the colour its rail blends into, come from `src/data/chapters.ts`; `Section` and the nav both read it.

**The Swappable Hues Rule.** Brand values live only in `--uv-brand`, `--space` and `--offwhite` at the root of `global.css`; line colours in `--uv`, `--red`, `--amber`, `--blue` and `--green`. To change them, edit those values, then recheck the text-on-colour tokens beside them against 4.5:1. Keep the roles, the role names and every rule above.

## Typography

**Display Font:** Figtree (with system-ui, sans-serif)
**Body Font:** Figtree (with system-ui, sans-serif)
**Label/Mono Font:** JetBrains Mono (with ui-monospace, Menlo, monospace)

**Character:** One friendly geometric sans in two voices: extra-bold (800) for headings that read like station names, and regular for plain prose. JetBrains Mono is kept for anything a reader might copy.

### Hierarchy
- **Display** (800, clamp 44px to 80px, line-height 1.08, tracking -0.035em): The hero title only, "It will finish."
- **Headline** (800, clamp 30px to 46px, 1.08, -0.02em, max 22ch): Chapter titles. Each sits beside its station dot on the rail.
- **Title** (800, 22px, 1.08): Sub-headings inside a chapter's columns ("What just happened", "Retries you don't write"), the hero's three h2s and the recap's closing headings. Verdict headings in the fit check step up to clamp 28px to 40px.
- **Subhead** (700 to 800, 17px, 1.3): Headings inside a panel or demo lane ("Plain background job", "Event History"), fit-check questions, and the brand in the nav.
- **Lede** (400, 18px, 1.55, max 48ch, about 68 characters): The opening paragraph of each chapter. The hero lede scales from 18px to 21px.
- **Body** (400, 16px, 1.55, max 54ch, about 70 characters, `text-wrap: pretty`): Prose. Figtree's 0 is wide, so 1ch is more than an average letter.
- **Compact** (400, 15px, 1.4): Text inside panels, lists, notes, tables and demo captions.
- **Label** (600 to 700, 13px to 14px): Nav stops, chips, station names, button text, code-block captions.
- **Small** (400, 14px, Muted Ink): Disclaimers and hints ("Sam and the order are made up").
- **Code** (JetBrains Mono 400, 13.5px, 1.6): All code, inline and in blocks.

### Named Rules
**The Two Weights Rule.** Headings are always 800 and prose is always 400. Weights 600 and 700 are only for UI labels and emphasis inside UI. There is no light or medium display type.

**The Sentence Case Rule.** Every heading, button and label is in sentence case. There are no uppercase eyebrows or letter-spaced kickers.

## Layout

The page is one column of chapters, each hanging off the left rail. A chapter is padded `chapter` top and bottom (clamp 44px to 80px), with `gutter` on the right and `gutter + rail-inset` on the left. The rail is a 10px bar at `gutter + 14px`, and the station dot sits on it next to the chapter heading. Under 600px the rail narrows to 8px, the station to 26px, and the left inset to `gutter + 40px`.

Inside a chapter, content is capped at 1240px. Explanations and tools sit side by side in a two-column grid (`1fr` / `1.1fr`, gaps clamp 24px to 56px), with the tool usually on the right, and collapse to one column at 1000px. The fit check has its own page (`/fit/`): one centred column, at most 760px wide. A question screen holds only the progress line, the question and Yes/No; the result screen holds the answer and the teaching. The hero has its own grid: title and lede side by side above 900px, the full-bleed map, then three steps that stack at 980px. On a screen at least 700px tall without reduced motion, the hero pins under the nav for 150svh of scrolling (110svh under 980px) while its map draws; see Motion.

The nav is sticky at every width, with an opaque ground (Space Black while over the hero), and its station line scrolls sideways inside itself. The page never scrolls sideways at 360px.

Breakpoints in use: 600px (rail, tables, compact nav), 700px (two-up note grid), 900px (fit check, hero), 1000px (two-column chapters).

### Named Rules
**The Rail Rule.** Every chapter hangs off the rail. Content never crosses to the left of the rail, and no full-width band breaks it, except the Space Black hero, which comes before the line begins.

**The Explain Beside, Stack Below Rule.** On wide screens, a demo sits next to the text that explains it. On narrow screens, the text comes first and the demo follows.

## Elevation & Depth

The system is flat. Depth comes from tone: a Platform Grey panel sits on the white Ground, and anything inside the panel that needs to stand out (code, answer options) goes back to Ground. Borders carry state, not depth. The single shadow in the system is on the floating verdict bar below 900px (`0 6px 20px rgba(0,0,0,0.18)`), because it floats over moving content and must read as detached.

### Named Rules
**The Flat Platform Rule.** No shadows at rest, on hover or on cards. If something needs to look raised, give it a Platform Grey background. The only exception is a control that floats over scrolling content.

## Shapes

Three shapes, each with one job. **Circles** are state: station dots, nav stops, route dots and list bullets. They are always rings with a thick stroke (4px to 7px) that fill solid when the step is done or current. **Pills** (`pill`) are actions and labels: buttons, chips, copy buttons, example presets and retry-attempt tags. **Rounded rectangles** are containers: panels (`panel`, 18px), code blocks and note cells (`card`, 14px), and answer options and worker boxes (`control`, 12px). Checkboxes use `box` (6px), and the anti-pattern list marker is a 3px-rounded red square (`mark`), the one place a bullet isn't round.

Lines are thick and flat-ended: the chapter rail (10px), the demo track (8px), the nav and fit-check route lines (4px), and the hero map's SVG strokes (12px, round joins). In the hero map, Workflows is an outlined Off White line (a 12px stroke with a Space Black core): the idea people already draw. Durable execution is solid UV. They run side by side as the Temporal trunk. Workflows is never cyan, because cyan means signals. A callout is a 4px to 5px left border in the relevant line colour.

### Named Rules
**The Ring and Pill Rule.** Circles mean state, pills mean action, rectangles hold things. Don't make a button round or a station square.

## Components

Sturdy signage: bold 2px outlines, solid fills, high contrast. Each control is readable from across a room and makes its state obvious without colour alone.

### Buttons
- **Shape:** Fully rounded pill (`pill`), 2px border, at least 44px tall.
- **Primary:** Temporal UV fill and border, text on line (`--on-line`), weight 700, 15px, padding 9px 18px. Used for the main action of a block ("Check if your job fits", "Run the order").
- **Outline:** Ground fill, Core Ink 2px border and text. Used for every secondary action ("Take the tour", "Crash the worker", "Restart timer").
- **Disabled:** 35% opacity, default cursor.
- **Focus:** A 3px Temporal UV outline with a 2px offset. This is global and applies to every focusable element.
- **Copy:** A smaller pill (36px tall, 13px, 2px Rule border) at the top right of every code block. It reads "Copied" for 1.5 seconds.

### Chips
- **Style:** Pills filled with their line colour (`--c`) with `--on-line` text, weight 700, 14px. Amber chips use Core Ink text. Chips that are links are 44px tall; legend chips are 34px. An outlined chip (`.chip.ol`, a 2px ring in the line colour) marks the read-only member of a pair: Query beside a solid Update.
- **Use:** They name which primitive a fit-check result needs and link to its chapter, and they form the legend above the annotated recap code. A chip is a link or a legend, never a filter.

### The fit check page (`/fit/`)
A questionnaire, then an answer. The questions only guide the reader to a verdict; the teaching starts on the result.
- **Bar:** Space Black, "It will finish / Is it Temporal-shaped?" and "Back to the tour" (the page name hides under 600px).
- **Destinations:** the three possible answers ("You don't need Temporal", "Workflow", "Standalone Activity") are pills across the top from the first screen, each with a dot in its colour (ink, UV, red). Each answer narrows them: a ruled-out destination is struck through in Muted Ink with its dot faded; the one reached fills with its colour. This is the progress indicator: the reader always sees where they could end up.
- **Trail:** under the destinations, the answers so far ("In the background? Yes — Has to finish? Yes"), joined by short UV dashes; each is a button back to that question.
- **Question screen:** the question is the page's `h1`, centred, 36–68px, short. The tree (`fit.ts`): "Can it happen in the background?" (No: you don't need Temporal for this; keep it in the request), "Does it have to finish?" (No: you don't need Temporal), "Does it have a middle?" (Yes: Workflow), "If it fails halfway, can you safely run it all again?" (Yes: Standalone Activity; No: a Workflow, because it has a middle after all). Two pill buttons, Yes and No (76px tall, 3px Core Ink outline, 26px/800; UV fill on hover; the earlier answer is Core Ink when going back). Y and N on the keyboard answer too. A quiet Back link. Questions slide in from the right (28px, 220ms; none under reduced motion).
- **Examples** ("Show me an example", closed by default): one Yes and one No card side by side (`FitExample`). Each is a tiny transit line: a Yes (UV) or No (outline) tag and a title, the story as stations, and a one-line caption. Station marks: a plain step is a filled ink dot; time passing is a dashed stretch into a dashed ring with clock hands; a failure is a red ring with a cross (its label in red text); the work finishing is a larger UV station with a tick; harm from running twice is a red "2×" pill; a loss nobody minds is a grey ring with a dash. On opening, the track draws in and the stations arrive one after another (110ms apart).
- **Result screen:** the verdict as the `h1` (36–60px) and one sentence. "How you got here": the route map (`FitRoute`) on a panel, with the reader's path lit; each question on it is a link back to that question. "What Temporal gives you" (or "What to use instead"): the big-idea cards, two by two, each opening its tour chapter. Start over, and a line of example links. Folded under a rule: the code sketch, sharing, and "Go deeper: hallmarks and anti-patterns".
- **Home teaser:** the `#fit` chapter keeps its station and title, with a 56px Start button, the tree as a static compact map, the reader's last result and example links.

### Answer options (fit check checklists)
- **Option:** A rounded rectangle (`control`) with a 2px Rule border on Ground, weight 600, 15px, at least 44px tall. Hover strengthens the border to Muted Ink.
- **Selected:** Solid Core Ink fill with Ground text (`aria-pressed="true"`).
- **Hallmark card:** A full-width option with a 22px checkbox (`box`), a bold title and a muted 14px explanation. Selected: Core Ink border and a filled checkbox with a tick. "Warning" hallmarks select in Activity Red instead.

### Panels and containers
- **Corner style:** `panel` (18px) for demo panels, `card` (14px) for code blocks and note cells.
- **Background:** Platform Grey. Code inside a panel flips to Ground.
- **Shadow:** None (see Elevation & Depth).
- **Border:** None. The dark Event History panel in the crash demo is the inverse: a Core Ink fill with Ground text.
- **Internal padding:** clamp 16px to 24px for panels, 16px 18px for code, 14px 16px for note cells.

### Code blocks
- **Structure:** A caption row (13px, weight 600, Muted Ink) with a Copy pill, above a `pre.code` block. The markup `.cw > .chd > button[data-copy]` plus `pre.code > code` is required, because one delegated listener handles every Copy button.
- **Syntax:** Temporal UV keywords (600), Code String literals, Code Name decorators and definitions, and italic Muted Ink comments.
- **Annotated variant:** Each line gets a 5px left tick in its primitive's line colour, so the recap code reads as a map of which primitive each line uses.
- **Width:** Snippets are wrapped to fit a half-width column (about 64 characters). A block that still scrolls sideways shows a soft shadow at its right edge, which disappears at the end of the line.

### Navigation
- **Style:** One horizontal line of stations. A 4px Rule line runs behind the links, and each link has a 14px ring dot in its chapter colour plus a 14px label (weight 600, Muted Ink).
- **Current chapter:** The label becomes a pill filled with its line colour (`--on-line` text, `--on-amber` on amber; weight 700) and gets `aria-current="location"`. Stations behind it are filled, stations ahead stay hollow, and the line is filled in up to the current station, blending through each chapter's colour like the rail. Every label is always a pill-shaped chip on the ground, so the current one fills without anything shifting. The current chapter is the one crossing the band at 35–40% of the screen, the line the rail train rides; over the hero nothing is current. Logic lives in the `Nav.astro` script.
- **Brand:** "It will finish" on the left, weight 800, 17px. This is where a Temporal logo would go later.
- **Sticky at every width:** on a phone the station line is the only way around a 20,000px page. Links are 44px tall.
- **Overflow:** when the line runs past an edge, that edge fades, and the current station is scrolled to the middle of the strip.

### Station track (signature component)
The crash and saga demos lay steps on a horizontal track: an 8px Rule bar with 34px ring dots (7px stroke) spread evenly along it. Each step has a name (14px, 600) and a status tag (13px, muted). State is carried by the dot:
- **Pending:** Muted ring on Ground.
- **Active:** Core Ink ring, pulsing to 118% scale once a second.
- **Done:** A solid Core Ink dot.
- **Replayed:** A Core Ink ring with an inner ring on Platform Grey, meaning the result came from history.
- **Crashed:** An Activity Red ring, with the tag in red and bold.
- **Failed:** A solid Activity Red dot.
- **Undone (compensated):** A muted ring on Platform Grey, with the name struck through.
- **Undo finished:** A solid Core Ink dot on the red-tinted undo track. A finished undo is a success, so it is never failure red.

### The rail and station (chapter frame)
Each chapter is a `Section` with a 10px rail in its line colour, blending into the next chapter's colour over its last 180px. A 32px station dot (Ground fill, 7px Core Ink ring) sits on the rail beside the chapter heading.

### The rail train (signature motion)
A capsule (22×44px, 16×34px under 600px) in the current line colour, with an Off White window, fixed at 40% of the viewport height on the rail: the same line where the nav marks a chapter current. As the reader scrolls:
- The rail behind the train is drawn in full; the rail ahead is the same gradient at 25% opacity (unridden track).
- A station fills with its line colour when the train reaches it, with a 200ms pop going forward.
- The train's colour blends between chapters across the same 180px zone as the rail.
- At the bottom of the page it reaches the end of the rail: the page runs out of scroll before the Recap rail's end reaches the 40% line, so over that last stretch the train runs ahead at twice the scroll speed (`trainLine()`).
- It shows only beside a chapter, runs under the station dots, and is hidden from assistive tech.
Logic: `railState()` in `src/lib/rail.ts`. Without the script, the rail is drawn in full and nothing moves.

### The story hero (the one focal moment)
The hero tells the thesis in three scroll-driven steps (`storyState()` in `src/lib/story.ts`): the Workflows line draws, then Durable execution, then both bend into the Temporal trunk, the interchange fills UV and a train runs to "Guaranteed to finish". The whole route shows first as pale Rule track. The three hero headings become stations on a step track: a 6px line that fills in UV as the story moves, a filled UV station with a UV ring for the current step (heading in Core Ink, 24px), filled stations behind it and hollow Muted Ink ones ahead. Each station is a button that jumps to its step. Only the current step's paragraph shows, at lede size (18–21px), crossfading in one spot; the others stay in the page for screen readers. Up to 900px the track shows stations only (names kept for screen readers) and the current step's name sits under it at 22px. The decision to pin is made before first paint (`html.story`, in `Hero.astro`), so anchor jumps land correctly. Reduced motion, a short screen or no script gives the finished picture, unpinned.

## Do's and Don'ts

### Do:
- **Do** set the line colour with `--c` on the section or element, and let rails, dots, bullets and chips inherit it.
- **Do** show step state with ring dots: hollow for pending, filled for done, red for failure, struck through for undone.
- **Do** keep every control at least 44px tall, and show selection with a solid Core Ink fill plus `aria-pressed`, in every pick-one control (answers, example and timer-length pills, the sort game, demo modes).
- **Do** draw diagrams as hand-made SVG or CSS sized from the container (`bind:clientWidth`), using the line weights above (11px strokes, 8px tracks, 4px routes).
- **Do** use `light-dark()` pairs for every colour except Timer Amber, and check both themes.
- **Do** turn off all animation and transitions under `prefers-reduced-motion`. Demos must still reach their end state, and a time limit the reader must beat is never shortened. The hero doesn't pin; the rail train still follows the scroll, because the reader is moving it.
- **Do** keep the story hero the page's only scroll-driven moment. Chapters below it don't pin, reveal or stagger in.
- **Do** give any demo that moves for more than five seconds a Pause control, and autoplay a demo only once its top is in the upper 60% of the viewport.
- **Do** keep text in measured columns of about 70 characters: 54ch for body, 48ch for ledes (Figtree's 1ch is wide), 22ch for chapter headlines.

### Don't:
- **Don't** use a line colour for anything that isn't its primitive: no red "for emphasis", no green "for success" outside retries and queries, no cyan decorative accents. UV is the core line and the brand, not a highlighter.
- **Don't** add shadows, gradients or glows. Depth is Platform Grey, and the floating verdict bar is the only shadow. The exceptions are functional: the scroll-edge cues on code blocks and the nav strip, which say there is more to see, and the rail's blend from one chapter's colour into the next. No UV glows on the Space Black hero.
- **Don't** add Tailwind, UI kits, icon packs or chart libraries.
- **Don't** set headings in any weight but 800, or in uppercase.
- **Don't** break the rail with full-width bands below the hero.
- **Don't** hard-code Temporal brand colours or logos into components. Brand changes happen in the root tokens and the nav's brand slot.
