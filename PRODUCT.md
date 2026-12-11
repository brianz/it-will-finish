# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Engineers evaluating or adopting Temporal, plus the technical buyers they report to. They arrive two ways, in roughly equal numbers:

- **Cold:** from search, social or temporal.io, with little or no knowledge of Temporal. The page has to explain it from zero and earn their attention.
- **Sent:** a Temporal solutions architect or account executive links them to the page, or to one section of it (`#saga`, `#humans`, …), or straight to the fit check (`/fit/`, or a shared result `/fit/#a=…`), during an evaluation, POC or workshop. They usually have a real job in mind.

The job: decide whether a piece of work they own is a good fit for Temporal, and understand how its primitives behave well enough to explain them to someone else.

## Product Purpose

"It Will Finish" is a single public page with two parts:

1. **Fit check** (its own page, `/fit/`, one question at a time): a short decision tree that sorts a job into a Workflow, a Standalone Activity, or "you probably don't need Temporal". It then shows the matching hallmarks, anti-patterns, building blocks and a first Python sketch. It follows the Workload Fit guide's sniff test.
2. **Concept tour:** live, in-browser demos of durable execution (a crash and replay), activities and retries, Standalone Activities, timers, signals, human in the loop, updates and queries, compensation, Schedules and Nexus.

The page succeeds when a reader:

- leaves knowing whether their job is Temporal-shaped and which primitive it needs, and
- can explain durable execution to a colleague or a buyer, using the page as the reference.

Signing up, booking a call or writing code right away are not the measures of success for this page.

## Positioning

People know *workflows*; few know *durable execution*. Temporal is both. If nobody needs the answer right this second and the work has to get done, it's a Temporal job. Temporal's guarantee is that the work finishes.

The page stands out because it is honest about fit. It tells readers when they don't need Temporal, and it shows durable execution by crashing a worker in front of them, at a different step each run, rather than describing it.

## Operating Context

- Read on desktop during evaluations and workshops, and on phones when the link arrives in chat. It must work from 360px wide upward.
- Section anchors are shared directly. Every section has to make sense when someone lands on it without reading the rest of the page.
- Readers copy the code samples into real projects.
- The demos are browser simulations. They don't connect to a Temporal Service.

## Capabilities and Constraints

- Code samples use the Temporal Python SDK and must be correct for it. CLAUDE.md lists the accuracy rules. Other SDK languages are a backlog idea.
- Standalone Activities and Standalone Nexus Operations stay labelled Public Preview until docs.temporal.io says they are GA.
- The Workload Fit guide's "Future Surface Area" roadmap section is excluded. Don't promise roadmap features.
- Fit-check answers persist in `localStorage` under `iwf-fit3`, and can be shared as a link or copied as a plain-text summary.
- Primitive terminology is fixed: Workflow, Activity, Standalone Activity, Timer, Signal, Query, Update, Schedule, Nexus, Event History, replay, compensation.
- **Open:** whether the page will be an official Temporal property (on temporal.io), a sanctioned SA field asset, or a personal or community explainer. This decides which brand rules apply and what review it needs.

## Brand Commitments

- Name: "It Will Finish".
- Voice: a friendly field guide, plain and specific, in the spirit of "Gently Down the Stream" (the illustrated Kafka explainer). Sentence-case headings, no emoji, no em-dash asides, no marketing slogans.
- Temporal's brand colours are applied (UV `#444CE7` as the core line, a Space Black `#141414` hero with Off White `#F8FAFC` text, per temporal.io/brand); the chapters still follow the reader's light or dark setting. The logo is still to come. The rules depend on the open ownership question above, so keep brand elements swappable (three root tokens) and don't build anything that only works with one identity.
- Don't name customers. Mark made-up examples once ("Sam and the order are made up").

## Evidence on Hand

- `reference/prototype.html`: the single-file prototype this site was ported from.
- The Workload Fit guide (Temporal-Shaped Workloads) is the source for the fit logic.
- There are no testimonials, customer names, benchmarks or performance claims on hand. Don't invent any.

## Product Principles

1. **Honest about fit.** "You don't need Temporal" is a valid, respected outcome.
2. **Show it, then say it.** Each concept is shown with a demo the reader can poke before it is explained in prose.
3. **Correct enough to copy.** Every snippet works as written with the Temporal Python SDK.
4. **Every section stands alone.** A reader who arrives at an anchor gets the full idea there.
5. **Written to be passed on.** The copy should give readers words they can reuse when explaining Temporal to their team.

## Accessibility & Inclusion

- Works in light and dark mode and respects reduced motion.
- Touch targets are at least 44px, and nothing scrolls sideways at 360px.
- Text meets 4.5:1 in both themes, demos that move for more than five seconds can be paused, and the page has a skip link and a main landmark. A screen-reader pass on real devices is still on the backlog.
