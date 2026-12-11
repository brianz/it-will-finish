# CLAUDE.md

Guidance for Claude Code working in this repository.

## What this is

"It Will Finish" is a single-page interactive guide to Temporal, built with Astro 5 and Svelte 5. It has two jobs:

1. **Fit check:** decide whether a job is Temporal-shaped and which part of Temporal it needs (a Workflow, a Standalone Activity, or neither). The logic follows the Workload Fit guide's sniff test, hallmarks and anti-patterns.
2. **Concept tour:** live demos of durable execution, activities and retries, Standalone Activities, timers, signals, human in the loop, updates and queries, compensation, Schedules and Nexus.

Audience: Temporal customers, from engineers to technical buyers. Tone: a friendly field guide, plain and specific, in the spirit of "Gently Down the Stream" (the illustrated Kafka explainer).

Core thesis, which shapes the copy: people know *workflows*, few know *durable execution*, and Temporal is both. If nobody needs the answer right this second and the work has to get done, it's a Temporal job. Temporal's superpower is the guarantee that the work finishes.

## Status: read this first

This project was ported from a working single-file prototype (`reference/prototype.html`) in an environment that **could not install npm packages**. So:

- The pure TypeScript in `src/lib/` and `src/data/` **has been run and tested** (51 passing `node:test` tests, strict `tsc`).
- The `<script lang="ts">` block of every Svelte component type-checks in strict mode, against stand-in declarations for the runes.
- Svelte templates, `.astro` files and the Astro build have **never been compiled**. Expect a few compile or type errors.

**First task in a fresh clone:**

```bash
npm install
npm test
npm run check
npm run build
npm run dev
```

Fix whatever `check` and `build` report. Then open the dev server and compare each section against `reference/prototype.html` (open it directly in a browser). Behaviour and look should match. Check at 1280px and 390px wide, in light and dark mode, and with reduced motion on.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server on http://localhost:4321 |
| `npm run build` | Static build to `dist/` |
| `npm run preview` | Serve `dist/` |
| `npm run check` | `astro check`: types for `.astro`, `.svelte`, `.ts` |
| `npm test` | `tsx --test src/lib/*.test.ts` (Node's built-in test runner) |

Deploys: `.github/workflows/deploy.yml` publishes `main` to GitHub Pages after `npm test` and `npm run check` pass. The site is served under `/<repo>/` (from `GITHUB_REPOSITORY` in `astro.config.mjs`), so link to `public/` files through `import.meta.env.BASE_URL`, never a leading `/`.

## Architecture

- `src/pages/index.astro` holds the whole page, in order: Hero, `#fit`, `#durable`, `#activities`, `#standalone`, `#timers`, `#signals`, `#humans`, `#updates`, `#saga`, `#later`, `#route`, footer. The section ids are linked from `Nav.astro` and from the fit check's chips, so keep them stable.
- `src/data/chapters.ts` is the one list of chapters: id, nav label and line colour. `Nav.astro` reads it, and `Section.astro` looks up its colour (and the next chapter's, which its rail blends into) by `id`. Adding a chapter means adding it there too.
- The hero (`Hero.astro` → `HeroStory` island) is the page's one scroll-driven moment. An inline script in `Hero.astro` sets `html.story` before first paint when the screen is at least 700px tall and reduced motion is off; then the hero pins and scrolling draws its map (`storyState()` in `src/lib/story.ts`). Otherwise it shows the finished picture. Deciding before paint keeps anchor jumps (`#saga`) accurate.
- `Rail.astro` runs the train on the left rail: it measures sections on load and resize and paints on scroll, using `railState()` in `src/lib/rail.ts`. It sets `html.rail-on`; without it the rail is drawn in full.
- Static parts are Astro components. Interactive parts are Svelte islands in `src/components/islands/`.
  - `HeroStory` and `FitFlow` (on `/fit/`) use `client:load`, `FitTeaser` uses `client:idle`. The rest use `client:visible`.
  - Demos autoplay once when their top reaches the upper 60% of the viewport, via the `inview` action in `src/lib/inview.ts`. The crash demo (`CrashDemo`) then keeps looping on its own while it's on screen, crashing at a different step after the charge each run (`CRASH_AT`), with Pause and Start over. The plain job's runner is labelled by run ("Run 1", "Run 2"); only the Temporal lane has workers.
- **Logic stays out of components.** Anything that decides something lives in `src/lib/` as pure, tested TypeScript: `fit.ts` (outcome, route, reasons, chips, path rows), `sketch.ts` (generated Python), `highlight.ts`. Components only render and handle clicks.
- Content data lives in `src/data/` (`snippets.ts`, `route.ts`).
- Copy buttons: every code block uses the markup `.cw > .chd > button[data-copy]` plus `pre.code > code`. One delegated listener in `Base.astro` handles all of them, including ones that islands render. Use `CodeBlock.astro` in Astro and `CodeView.svelte` inside islands.
- **The fit check is its own page, `/fit/`** (`src/pages/fit.astro` → `FitFlow` island). It's a questionnaire: one short question per screen with Yes and No (and the Y/N keys), an optional "Show me an example" (`QUESTIONS[id].examples`, drawn by `FitExample` as a tiny line of stations), and the three destinations across the top, narrowing as the reader answers (`destinations()`), with the answer trail under them. The tree is four questions: background (no: keep it in the request), finish (no: not Temporal), middle (yes: Workflow), run it all again (yes: Standalone Activity; no: Workflow). Don't add teaching to the question screens: the result does that, with the route map (`FitRoute`, each question a link back to it), the big ideas and the folded extras. The verdict is one sentence (`verdict().short`) and three or four big ideas (`benefits()`, fixed per outcome, each linking to a tour chapter). The code sketch, sharing and the hallmark/add-on/anti-pattern checklists (`FitSharpen`, under "Go deeper") are folded below. Keep the page's copy short: the detail lives in the tour. Step logic is in `fit.ts`: `currentStep`, `previousStep`, `isValidStep`, `answerStep` (clears later answers), `answersBefore`, `stepsOnPath`, `isDecided`.
- Each step is a `history.pushState` entry (`{ fitStep, n }`), so the browser's Back walks the flow and a reload keeps the step.
- Share links are `/fit/#a=<encodeAnswers>`; example links are `/fit/#ex=<preset>`. Both also work as a hash change on the page. Old `#fit=<answers>` links on the home page redirect to `/fit/#a=`.
- Fit-check answers persist in `localStorage` under `iwf-fit3` (`STORE_KEY` in `fit.ts`), as `{ A, cur, stash }`: the answers on screen, the example they came from, and the reader's own answers set aside while an example or shared link is showing. `restoreSaved()` migrates `iwf-fit2`. If you change the answer shape, bump the key and extend `restoreSaved()`. Examples, shared links and Start over never discard the reader's own answers; they go to `stash`, and "Back to your earlier answers" swaps them back.
- The home page's `#fit` chapter is a teaser: a Start button, the tree as a static `FitRoute`, example links, and `FitTeaser` (the reader's last verdict, `client:idle`: an island that renders nothing on the server never becomes "visible"). Link to `/fit/` through `import.meta.env.BASE_URL`.
- Islands can render taller than their server HTML. A script at the end of `index.astro` holds an anchor target (`#saga`) in place while they load, until the reader scrolls.

## Conventions

**Svelte**
- Svelte 5 runes only: `$state`, `$derived`, `$derived.by`, `$effect`, `$props`. Use event attributes (`onclick={...}`) and snippets. No `export let`, `on:click`, slots or stores.
- Write `aria-pressed={cond ? 'true' : 'false'}` explicitly.
- Use `class:name={...}` directives, not interpolated class names, for any class that scoped CSS targets, so Svelte doesn't prune the selector.
- Long-running demo loops use a generation counter (`gen`) so a restart or unmount stops them, and cancel `requestAnimationFrame` in an `$effect` teardown (`$effect(() => () => cancelAnimationFrame(raf))`), not `onDestroy`: Svelte 5 runs `onDestroy` during server rendering, where browser globals don't exist.
- A demo that moves for more than five seconds needs a Pause control (WCAG 2.2.2). Pass a paused getter to `wait(ms, () => paused)` from `src/lib/motion.ts`, and in `requestAnimationFrame` loops count only unpaused time. Don't schedule demo events with wall-clock `setTimeout`, or Pause won't hold them. Reduced motion may speed a demo up, but never shortens a time limit the reader has to beat.
- Pick-one buttons get `aria-pressed` and the Core Ink fill. Use the global `.pills` class for pill-shaped pick-one rows.

**Design**
- Use the tokens in `src/styles/global.css` only. The idea is a transit map: each chapter is a station on a thick rail, and each primitive has one line colour:
  - red = activities (including Standalone)
  - amber = timers, schedules, Start Delay
  - blue (the token name; the hue is cyan) = signals and people
  - green = queries and updates
  - uv (Temporal UV) = core concepts (fit check, durable execution, compensation, recap), primary buttons, focus ring, the rail train
  - ink = text, outlines, station rings and selected states (never UV: selection isn't a brand mark)
- Temporal brand values live only in `--uv-brand`, `--space` and `--offwhite` in `global.css`. The hero is always Space Black: it redefines `--bg`, `--ink`, `--uv` and `--on-line` and sets `color-scheme: dark`, so components inside it need no dark rules of their own.
- Fonts: Figtree (text and headings) and JetBrains Mono (code).
- The page must read well in light and dark mode (CSS `light-dark()`). It must not scroll sideways at 360px. Buttons and touch targets are at least 44px.
- Line colours are fills. Text on a fill uses `--on-line` (or `--on-amber`); red or amber used as small text uses `--red-text` / `--amber-text`, and red on the inverted Event History panel uses `--red-text-inv`. Plain `--red` as 13px text on Platform Grey fails 4.5:1.
- Wrap snippet lines to about 64 characters so they fit a half-width column. `sketch.test.ts` holds generated code to 72.
- Don't add Tailwind, UI kits or chart libraries. Hand-drawn SVG sized from `bind:clientWidth`/`clientHeight` is the pattern (see `HeroStory`, `ApprovalFork`).
- Motion: the story hero is the only scroll-driven moment and the train is the only scroll-following element. Don't add scroll reveals, staggers or pinning to chapters.

**Copy**
- Plain and specific. Sentence-case headings, no emoji, no em-dash asides, no marketing slogans.
- Don't name customers. Don't promise roadmap features. The Workload Fit guide's "Future Surface Area" section is intentionally excluded.
- Mark made-up examples once ("Sam and the order are made up").

## Accuracy rules for Temporal content

Readers copy these snippets, so they must be correct for the **Temporal Python SDK**:

- `workflow.execute_activity(fn, arg, start_to_close_timeout=...)`: a timeout (start-to-close or schedule-to-close) is required. Every snippet that uses `MIN` defines it (`MIN = timedelta(minutes=1)`), so a copied snippet doesn't raise `NameError`.
- Durable sleep is `await workflow.sleep(timedelta(...))`, not `asyncio.sleep` or `time.sleep`.
- `workflow.wait_condition(fn, timeout=...)` raises `asyncio.TimeoutError` when the timeout wins.
- Handlers are `@workflow.signal`, `@workflow.query` and `@workflow.update`. Validators use `@<update>.validator`, must not mutate state or block, and reject by raising. A rejected update is not written to history.
- Client calls are `handle.signal(...)`, `handle.query(...)` and `handle.execute_update(...)`. Standalone Activities use `client.start_activity(fn, args=[...], id=..., task_queue=..., start_to_close_timeout=...)` and `client.get_activity_handle(activity_id=...)`. They are called from application code, never from inside a workflow.
- Default retry policy: 1s initial interval, backoff coefficient 2.0, maximum interval 100× the initial, unlimited attempts (`maximum_attempts=0`).
- Activities run at least once, so side effects need idempotency keys.
- Queries are not recorded in history. Signals are (`WorkflowExecutionSignaled`). Updates record `WorkflowExecutionUpdateAccepted` and `WorkflowExecutionUpdateCompleted`.
- Keep the "Public Preview" labels on Standalone Activities and Standalone Nexus Operations unless the docs say they're GA. Check docs.temporal.io before changing them.

## Changing the fit check

1. Edit the data or logic in `src/lib/fit.ts` (and `sketch.ts` if the generated code should change). The UI is `FitFlow.svelte` (steps and verdict), `FitRoute.svelte` (the tree) and `FitSharpen.svelte` (checklists).
2. Update `fit.test.ts`. It pins the outcome of every example preset (order, agent, recon → Workflow; email, quote → Standalone Activity; clicks, auto → not Temporal).
3. Run `npm test` and `npm run check`.

The decision tree is: can it happen in the background (no → not Temporal, keep it in the request) → must it finish (no → not Temporal) → has a middle (yes → Workflow) → safe to run it all again (yes → Standalone Activity, no → Workflow, because it has a middle after all). Share links encode four answers; three-letter links from before the background question still decode, as background yes. On the Standalone Activity branch, ticking any "really a Workflow" check flips the outcome to "A Workflow after all". On the Workflow branch, two anti-patterns question the verdict without changing the outcome: a3 (the caller waits and already handles failure) gives "Check the fit first", and a1 (really one activity) gives "Maybe a Standalone Activity". The other anti-patterns are warnings only.

## Backlog ideas

- SDK language tabs (TypeScript, Go, Java, .NET) for every snippet. Keep one source of truth per snippet per language in `src/data/`.
- Playwright smoke tests: each demo runs, no console errors, no sideways scroll at 390px.
- A screen-reader pass on real devices (VoiceOver, NVDA). Contrast, targets, pressed states, landmarks, live regions and pause controls were fixed and checked in headless Chrome only.
- An Open Graph image and per-section share links (`#fit`, `#saga`, …).
