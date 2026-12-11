# It Will Finish

An interactive guide to Temporal for customers and engineers. It answers two questions:

1. **Is this job a good fit for Temporal, and which part of Temporal?** A short decision tree, based on the Workload Fit guide, sorts a job into a **Workflow**, a **Standalone Activity**, or "you probably don't need Temporal". Then it shows the matching hallmarks, anti-patterns, building blocks and a first Python sketch.
2. **How do the pieces work?** Live demos walk through durable execution (a worker crash and replay), activities and retries, Standalone Activities, durable timers, signals, human-in-the-loop approvals, updates and queries, compensation (sagas), Schedules and Nexus.

The thesis: most people know workflows, few know durable execution, and Temporal sits where the two meet. If nobody needs the answer right this second and the work has to get done, it's a Temporal job.

Built with [Astro](https://astro.build) and [Svelte 5](https://svelte.dev). It's one static page. Each interactive part is a Svelte island, so the rest of the page ships as plain HTML.

## Quick start

You need Node.js 20 or newer (22 LTS recommended; there's an `.nvmrc`).

```bash
npm install
npm run dev        # http://localhost:4321
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Static build into `dist/` |
| `npm run preview` | Serve the built `dist/` locally |
| `npm run check` | Type-check `.astro`, `.svelte` and `.ts` files (`astro check`) |
| `npm test` | Unit tests for the fit-check logic, sketch generator and highlighter |

## Project layout

```
src/
  pages/index.astro          The whole page: every section, in order
  layouts/Base.astro         <head>, fonts, global CSS, the shared Copy-button handler
  components/
    Nav.astro                Chapter links drawn as stations; highlights the current section
    Hero.astro               Title, thesis and the three "Workflows / Durable execution / Temporal" columns
    Section.astro            One chapter: rail colour, station dot, heading, slot
    CodeBlock.astro          Highlighted, labelled code block with Copy (static)
    islands/                 Svelte 5 components, hydrated in the browser
      HeroMap.svelte         The two-lines-merge transit map
      FitFlow.svelte         The fit check (/fit/): one question per step, verdict, sketch
      FitRoute.svelte        The decision tree drawn as a workflow
      FitSharpen.svelte      Optional hallmark, add-on and anti-pattern checklists
      FitTeaser.svelte       The reader's last fit-check result, on the home page
      CrashDemo.svelte       Plain job vs Temporal workflow, crash and replay, Event History
      SortGame.svelte        "Workflow code or activity?"
      RetrySim.svelte        A flaky API under the default retry policy
      TimerDemo.svelte       A durable timer that survives deploys and scale-to-zero
      SignalSequence.svelte  Webhook callback as a signal, early and late
      ApprovalFork.svelte    Reviewer signal racing a 48-hour timeout
      UpdatesPlayground.svelte  Query vs signal vs update, with a validator
      SagaDemo.svelte        Compensation running in reverse
      CodeView.svelte        CodeBlock's twin for use inside islands
  lib/
    fit.ts                   Fit-check data and pure decision logic (tested)
    sketch.ts                Generates the Python sketch from the answers (tested)
    highlight.ts             Tiny Python syntax highlighter (tested)
    inview.ts, motion.ts     Autoplay-on-scroll action, wait() and reduced-motion helper
  data/
    snippets.ts              Every static Python snippet on the page
    route.ts                 The annotated end-to-end workflow and the cheat sheet
  styles/global.css          Design tokens, the rail, shared parts (buttons, panels, tracks, tables)
reference/prototype.html     The single-file prototype this project was ported from
```

## Editing content

- **Fit-check questions, hallmarks, anti-patterns, examples:** `src/lib/fit.ts`. Run `npm test` after any change; `fit.test.ts` pins which outcome each example lands on.
- **Generated sketch:** `src/lib/sketch.ts`, tested in `sketch.test.ts`.
- **Code snippets beside the demos:** `src/data/snippets.ts`. These are what readers copy, so keep them correct for the Temporal Python SDK.
- **Section copy:** `src/pages/index.astro`.
- **Colours and type:** the tokens at the top of `src/styles/global.css`. Each primitive has one line colour: red = activities, amber = timers and schedules, cyan = signals and people (the token is `--blue`), green = updates and queries, Temporal UV = core concepts. Temporal's brand values live in `--uv-brand`, `--space` and `--offwhite`.

## Deploying

`npm run build` produces a fully static site in `dist/`. Host it anywhere that serves static files.

**GitHub Pages** is set up in `.github/workflows/deploy.yml`. Every push to `main` runs the tests and the type check, builds the site and publishes it to `https://<owner>.github.io/<repo>/`. You can also run it by hand from the Actions tab. One-time setup: in the repo's **Settings → Pages**, set **Source** to **GitHub Actions**.

The address comes from the repo's Pages settings at build time (`actions/configure-pages` passes `SITE_URL` and `BASE_PATH` to the build). With a custom domain set in Settings → Pages, the site is built for the domain's root; without one it's built for `/<repo>/`. Changing the domain needs no code change, only a new deploy. Locally neither is set and the site is served from `/`. Link to files in `public/` through `import.meta.env.BASE_URL`, not a leading `/`, or they break under the sub-path.

## Browser support

Current Chrome, Edge, Firefox and Safari (17.5+). Theming uses CSS `light-dark()`, so the page follows the viewer's light or dark setting. Animations are turned off for people who prefer reduced motion.

## Accuracy notes

- Code samples use the Temporal Python SDK. Every SDK has the same primitives.
- Standalone Activities and Standalone Nexus Operations are labelled Public Preview, as they were when this was written. Check the docs before relying on that label.
- The demos are simulations in the browser. They don't talk to a Temporal Service.
- The fit guidance follows the Workload Fit guide (Temporal-Shaped Workloads). Its "Future Surface Area" roadmap section is intentionally not on the page.

## Handing off to Claude Code

See `CLAUDE.md` for project conventions, accuracy rules and the first tasks to run.
