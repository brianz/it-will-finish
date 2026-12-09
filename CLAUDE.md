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

- The pure TypeScript in `src/lib/` and `src/data/` **has been run and tested** (18 passing `node:test` tests, strict `tsc`).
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

## Architecture

- `src/pages/index.astro` holds the whole page, in order: Hero, `#fit`, `#durable`, `#activities`, `#standalone`, `#timers`, `#signals`, `#humans`, `#updates`, `#saga`, `#later`, `#route`, footer. The section ids are linked from `Nav.astro` and from the fit check's chips, so keep them stable.
- Static parts are Astro components. Interactive parts are Svelte islands in `src/components/islands/`.
  - `FitCheck` uses `client:load` (it's near the top). `HeroMap` uses `client:load`. The rest use `client:visible`.
  - Demos autoplay once when 30% visible, via the `inview` action in `src/lib/inview.ts`.
- **Logic stays out of components.** Anything that decides something lives in `src/lib/` as pure, tested TypeScript: `fit.ts` (outcome, route, reasons, chips, path rows), `sketch.ts` (generated Python), `highlight.ts`. Components only render and handle clicks.
- Content data lives in `src/data/` (`snippets.ts`, `route.ts`).
- Copy buttons: every code block uses the markup `.cw > .chd > button[data-copy]` plus `pre.code > code`. One delegated listener in `Base.astro` handles all of them, including ones that islands render. Use `CodeBlock.astro` in Astro and `CodeView.svelte` inside islands.
- Fit-check answers persist in `localStorage` under `iwf-fit2`. If you change the answer shape, bump the key or migrate the old shape.

## Conventions

**Svelte**
- Svelte 5 runes only: `$state`, `$derived`, `$derived.by`, `$effect`, `$props`. Use event attributes (`onclick={...}`) and snippets. No `export let`, `on:click`, slots or stores.
- Write `aria-pressed={cond ? 'true' : 'false'}` explicitly.
- Use `class:name={...}` directives, not interpolated class names, for any class that scoped CSS targets, so Svelte doesn't prune the selector.
- Long-running demo loops use a generation counter (`gen`) so a restart or unmount stops them, and clean up `requestAnimationFrame` in `onDestroy`.

**Design**
- Use the tokens in `src/styles/global.css` only. The idea is a transit map: each chapter is a station on a thick rail, and each primitive has one line colour:
  - red = activities (including Standalone)
  - amber = timers, schedules, Start Delay
  - blue = signals and people
  - green = queries and updates
  - ink = core concepts (durable execution, compensation, recap)
- Fonts: Figtree (text and headings) and JetBrains Mono (code).
- The page must read well in light and dark mode (CSS `light-dark()`). It must not scroll sideways at 360px. Buttons and touch targets are at least 44px.
- Don't add Tailwind, UI kits or chart libraries. Hand-drawn SVG sized from `bind:clientWidth`/`clientHeight` is the pattern (see `HeroMap`, `ApprovalFork`).

**Copy**
- Plain and specific. Sentence-case headings, no emoji, no em-dash asides, no marketing slogans.
- Don't name customers. Don't promise roadmap features. The Workload Fit guide's "Future Surface Area" section is intentionally excluded.
- Mark made-up examples once ("Sam and the order are made up").

## Accuracy rules for Temporal content

Readers copy these snippets, so they must be correct for the **Temporal Python SDK**:

- `workflow.execute_activity(fn, arg, start_to_close_timeout=...)`: a timeout (start-to-close or schedule-to-close) is required.
- Durable sleep is `await workflow.sleep(timedelta(...))`, not `asyncio.sleep` or `time.sleep`.
- `workflow.wait_condition(fn, timeout=...)` raises `asyncio.TimeoutError` when the timeout wins.
- Handlers are `@workflow.signal`, `@workflow.query` and `@workflow.update`. Validators use `@<update>.validator`, must not mutate state or block, and reject by raising. A rejected update is not written to history.
- Client calls are `handle.signal(...)`, `handle.query(...)` and `handle.execute_update(...)`. Standalone Activities use `client.start_activity(fn, args=[...], id=..., task_queue=..., start_to_close_timeout=...)` and `client.get_activity_handle(activity_id=...)`. They are called from application code, never from inside a workflow.
- Default retry policy: 1s initial interval, backoff coefficient 2.0, maximum interval 100× the initial, unlimited attempts (`maximum_attempts=0`).
- Activities run at least once, so side effects need idempotency keys.
- Queries are not recorded in history. Signals are (`WorkflowExecutionSignaled`). Updates record `WorkflowExecutionUpdateAccepted` and `WorkflowExecutionUpdateCompleted`.
- Keep the "Public Preview" labels on Standalone Activities and Standalone Nexus Operations unless the docs say they're GA. Check docs.temporal.io before changing them.

## Changing the fit check

1. Edit the data or logic in `src/lib/fit.ts` (and `sketch.ts` if the generated code should change).
2. Update `fit.test.ts`. It pins the outcome of every example preset (order, agent, recon → Workflow; email, quote → Standalone Activity; clicks, auto → not Temporal).
3. Run `npm test` and `npm run check`.

The decision tree is: must it finish (no → not Temporal) → has a middle (yes → Workflow) → safe to retry from scratch (yes → Standalone Activity, no → Workflow in steps). On the Standalone Activity branch, ticking any "really a Workflow" check flips the outcome to "A Workflow after all".

## Backlog ideas

- SDK language tabs (TypeScript, Go, Java, .NET) for every snippet. Keep one source of truth per snippet per language in `src/data/`.
- Playwright smoke tests: each demo runs, no console errors, no sideways scroll at 390px.
- An accessibility pass (keyboard order through the fit check, live-region noise).
- An Open Graph image and per-section share links (`#fit`, `#saga`, …).
- An optional "share my answers" link that encodes the fit-check state in the URL hash.
