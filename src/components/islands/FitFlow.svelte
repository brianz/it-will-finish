<script lang="ts">
  // The fit check as a plain questionnaire: one short yes-or-no question per screen, nothing to read but the
  // question (an example only if the reader asks), then the answer. The teaching starts on the result: how you got
  // there, what Temporal gives you, and the folded extras. All decisions live in src/lib/fit.ts and sketch.ts;
  // this file is only UI, state, persistence and history.
  import { onMount, tick } from 'svelte';
  import { fly } from 'svelte/transition';
  import CodeView from './CodeView.svelte';
  import FitRoute from './FitRoute.svelte';
  import FitSharpen from './FitSharpen.svelte';
  import FitExample from './FitExample.svelte';
  import { reducedMotion } from '../../lib/motion';
  import {
    QUESTIONS, PRESETS, PRESET_KEYS, COLOUR_VAR, STORE_KEY, OLD_STORE_KEY, exampleName,
    presetAnswers, toggled, outcome, verdict, hallmarkCount, warnings, benefits, pathRows, summary, NOT_TEMPORAL_TURN,
    isBlank, encodeAnswers, decodeAnswers, restoreSaved, isPresetKey,
    currentStep, previousStep, isValidStep, answerStep, answersBefore, stepNumber, stepsOnPath, destinations, SHORT, SYNC_TURN, isSync,
    type FitAnswers, type PresetKey, type QuestionId, type Step, type YesNo, type Destination,
  } from '../../lib/fit';
  import { sketch } from '../../lib/sketch';

  interface Props {
    /** The home page's URL (with the site's base path), for links back into the tour. */
    home: string;
  }
  let { home }: Props = $props();

  // A is what's on screen. cur names the example it came from, if any. stash holds the reader's own answers
  // while an example, a shared link or a fresh start is showing, so nothing they entered is thrown away.
  let A = $state<FitAnswers>({ on: [] });
  let cur = $state<PresetKey | null>(null);
  let stash = $state<FitAnswers | null>(null);
  // The step on screen. Usually where the answers lead, but Back can show an earlier question.
  let view = $state<Step>('background');
  let note = $state('');
  let copied = $state('');
  let restored = false;
  let copyTimer: ReturnType<typeof setTimeout> | undefined;
  // How many flow steps deep the current history entry is (0 = where the page was opened), so Back can use the
  // browser's history when the previous entry is ours.
  let depth = 0;
  // The step shown at each of this page's history entries (index = depth), as far as this visit knows them.
  let visited: Step[] = [];
  let heading = $state<HTMLElement | null>(null);

  const o = $derived(outcome(A));
  const v = $derived(verdict(A, o));
  const count = $derived(hallmarkCount(A, o));
  const warn = $derived(warnings(A, o));
  const ideas = $derived(benefits(o, A));
  // The map shows where the reader is, so on an earlier question it ignores the answers after it.
  const shown = $derived(answersBefore(A, view));
  const rows = $derived(pathRows(shown, outcome(shown), view));
  const code = $derived(sketch(A, cur));
  const back = $derived(previousStep(A, view));
  // Where the reader could still end up, as of the step on screen, and the answers that got them here.
  const dest = $derived(destinations(shown));
  const trail = $derived(stepsOnPath(shown).filter((q) => shown[q]));
  const DESTS: [Destination, string][] = [
    ['none', 'You don’t need Temporal'],
    ['wf', 'Workflow'],
    ['sa', 'Standalone Activity'],
  ];
  const dur = reducedMotion() ? 0 : 220;

  const pressed = (b: boolean) => (b ? 'true' : 'false');
  const copy = (a: FitAnswers): FitAnswers => ({ ...$state.snapshot(a), on: [...a.on] });

  /** Show a step, as a new history entry so the browser's Back button walks back through the flow. */
  async function show(step: Step, focus = true) {
    view = step;
    depth++;
    visited = [...visited.slice(0, depth), step];
    history.pushState({ fitStep: step, n: depth }, '', location.pathname + location.search);
    if (focus) {
      await tick();
      heading?.focus({ preventScroll: true });
      heading?.closest('.step')?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'instant' : 'smooth' });
    }
  }

  /** Before replacing what's on screen, set the reader's own answers aside. Examples are never stashed. */
  function setAside() {
    if (cur === null && !isBlank(A)) stash = copy(A);
  }
  function load(k: PresetKey) {
    setAside();
    A = presetAnswers(k);
    cur = k;
    note = '';
    show('verdict');
  }
  function startOver() {
    setAside();
    A = { on: [] };
    cur = null;
    note = '';
    show(currentStep(A));
  }
  function restore() {
    if (!stash) return;
    const prev = stash;
    stash = cur === null && !isBlank(A) ? copy(A) : null;
    A = prev;
    cur = null;
    note = 'Your earlier answers are back.';
    show(currentStep(A));
  }
  /** Any edit makes the answers the reader's own. */
  function edited() {
    if (cur) note = `Now your answers, starting from the ${exampleName(cur)} example.`;
    else if (note) note = '';
    cur = null;
  }
  function answer(id: QuestionId, value: YesNo) {
    A = answerStep(A, id, value);
    edited();
    show(currentStep(A));
  }
  function flip(id: string) {
    A = { ...A, on: toggled(A.on, id) };
    edited();
  }
  /** From the result's map: show that question again. The answers stay until it's answered differently. */
  function pick(id: QuestionId) {
    show(id);
  }

  /** Y and N answer the question on screen, unless the reader is typing somewhere. */
  function onKey(e: KeyboardEvent) {
    if (view === 'verdict' || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement | null;
    if (t?.closest('input, textarea, select, [contenteditable]')) return;
    const k = e.key.toLowerCase();
    if (k === 'y' || k === 'n') {
      e.preventDefault();
      answer(view, k === 'y' ? 'yes' : 'no');
    }
  }

  function goBack() {
    if (!back) return;
    // Use the browser's history only when its previous entry is exactly the step Back should show, so the two
    // Back buttons stay in step. Otherwise (arriving from an example, a shared link or a reload) push it.
    if (depth > 0 && visited[depth - 1] === back) history.back();
    else show(back);
  }

  /**
   * A shared link (#a=…) or an example link (#ex=order) replaces what's on screen and opens its verdict.
   * Runs on load, and when the hash changes on this page. Returns true if the hash held answers.
   */
  function fromHash(): boolean {
    const hash = location.hash;
    const shared = hash.startsWith('#a=') ? decodeAnswers(hash.slice(3)) : null;
    const ex = hash.startsWith('#ex=') ? hash.slice(4) : null;
    if (shared) {
      setAside();
      A = shared;
      cur = null;
      note = 'Showing answers from a shared link. Change any of them to make them yours.';
    } else if (isPresetKey(ex)) {
      setAside();
      A = presetAnswers(ex);
      cur = ex;
      note = '';
    } else return false;
    view = currentStep(A);
    visited = [...visited.slice(0, depth), view];
    // Drop the hash, so a reload shows the reader's own state rather than re-applying the link.
    history.replaceState({ fitStep: view, n: depth }, '', location.pathname + location.search);
    return true;
  }

  const shareLink = () => `${location.origin}${location.pathname}${location.search}#a=${encodeAnswers(A)}`;

  async function copyText(kind: 'link' | 'summary') {
    const link = shareLink();
    const text = kind === 'link' ? link : `${summary(A, o)}\n\nSee the answers: ${link}`;
    try {
      await navigator.clipboard.writeText(text);
      copied = kind === 'link' ? 'Link copied. It opens the fit check with these answers.' : 'Summary copied, with a link to these answers.';
    } catch {
      if (kind === 'link') {
        history.replaceState(history.state, '', link);
        copied = 'Couldn’t copy. The link is in your address bar now.';
      } else {
        copied = 'Couldn’t copy. Your browser blocked the clipboard.';
      }
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => (copied = ''), 6000);
  }

  onMount(() => {
    const read = (key: string) => {
      try {
        return JSON.parse(localStorage.getItem(key) ?? 'null');
      } catch {
        return null; // storage can be missing or blocked
      }
    };
    const saved = restoreSaved(read(STORE_KEY), read(OLD_STORE_KEY));
    if (saved) {
      A = saved.A;
      cur = saved.cur;
      stash = saved.stash;
      if (!cur && !isBlank(A)) note = 'Your answers from last time.';
    }
    try {
      localStorage.removeItem(OLD_STORE_KEY);
    } catch {
      /* ignore */
    }

    // A reload keeps the step the reader was on; otherwise start where the answers lead.
    const kept = history.state?.fitStep;
    depth = typeof history.state?.n === 'number' ? history.state.n : 0;
    view = isValidStep(A, kept) ? kept : currentStep(A);
    if (!fromHash()) {
      visited[depth] = view;
      history.replaceState({ fitStep: view, n: depth }, '', location.pathname + location.search);
    }
    restored = true;

    const onPop = (e: PopStateEvent) => {
      const s = e.state?.fitStep;
      depth = typeof e.state?.n === 'number' ? e.state.n : 0;
      view = isValidStep(A, s) ? s : currentStep(A);
      visited[depth] = view;
      tick().then(() => heading?.focus({ preventScroll: true }));
    };
    const onHash = () => fromHash();
    addEventListener('popstate', onPop);
    addEventListener('hashchange', onHash);
    return () => {
      removeEventListener('popstate', onPop);
      removeEventListener('hashchange', onHash);
      clearTimeout(copyTimer);
    };
  });

  $effect(() => {
    const snapshot = JSON.stringify({ A: $state.snapshot(A), cur, stash: $state.snapshot(stash) });
    if (!restored) return;
    try {
      localStorage.setItem(STORE_KEY, snapshot);
    } catch {
      /* ignore */
    }
  });
</script>

<svelte:window onkeydown={onKey} />


<div class="flow" class:done={view === 'verdict'}>
  <!-- Where you could end up: all three answers are on screen from the start, and each answer narrows them. -->
  <div class="dests" role="status" aria-label="Where your answers lead">
    {#each DESTS as [d, name] (d)}
      <span class="dest" class:out={dest[d] === 'out'} class:here={dest[d] === 'here'} class:kwf={d === 'wf'} class:ksa={d === 'sa'} class:kno={d === 'none'}>
        <i></i>{name}<span class="sr">{dest[d] === 'out' ? ', ruled out' : dest[d] === 'here' ? ', your answer' : ', still possible'}</span>
      </span>
    {/each}
  </div>
  <!-- The answers so far, each a way back to change it. -->
  <ol class="trail" aria-label="Your answers so far">
    {#each trail as q (q)}
      <li><button type="button" onclick={() => pick(q)}><span>{SHORT[q]}</span> <b>{shown[q] === 'yes' ? 'Yes' : 'No'}</b></button></li>
    {/each}
  </ol>

  {#key view}
    <section class="step" in:fly={{ x: 28, duration: dur }}>
      {#if view !== 'verdict'}
        {@const q = QUESTIONS[view]}
        <p class="sr" id="qn">Question {stepNumber(A, view)}</p>
        <h1 class="qt" tabindex="-1" bind:this={heading} aria-describedby="qn">{q.title}</h1>
        <div class="yn" role="group" aria-labelledby="qn">
          {#each q.options as [value, text] (value)}
            <button type="button" class="yes-no" aria-pressed={pressed(A[view] === value)} onclick={() => answer(view as QuestionId, value)}>{text}</button>
          {/each}
        </div>
        <details class="exq">
          <summary>Show me an example</summary>
          <div class="exb">
            <FitExample answer="yes" x={q.examples.yes} />
            <FitExample answer="no" x={q.examples.no} />
          </div>
        </details>
        {#if back}<button type="button" class="back" onclick={goBack}>Back</button>{/if}
      {:else}
        <h1 class="vl" tabindex="-1" bind:this={heading}>{v.label}</h1>
        <p class="vt">{v.short}</p>
        {#if cur}<p class="small ex">For the {exampleName(cur)} example.</p>{/if}
        {#if o === 'sa'}<p class="small ex">Standalone Activities are in Public Preview.</p>{/if}

        <h2 class="sub">How you got here</h2>
        <div class="panel route">
          <FitRoute {rows} onpick={pick} label="Your answers through the decision tree. Pick a question to change its answer." />
          <p class="small rhint">Pick a question to change your answer.</p>
        </div>

        <!-- The big ideas: what Temporal gives this job, each opening the chapter of the tour that shows it. -->
        <h2 class="sub">{o === 'none' ? 'What to use instead' : 'What Temporal gives you'}</h2>
        <ul class="ideas" class:few={ideas.length < 4}>
          {#each ideas as b (b.title)}
            <li style:--c={COLOUR_VAR[b.colour]}>
              {#if b.href}
                <a class="idea" href={home + b.href}>
                  <i></i><span class="it"><b>{b.title}</b><span>{b.line}</span></span>
                  <svg class="arr" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" /></svg>
                </a>
              {:else}
                <div class="idea"><i></i><span class="it"><b>{b.title}</b><span>{b.line}</span></span></div>
              {/if}
            </li>
          {/each}
        </ul>
        {#if o === 'none'}<p class="turn">{isSync(A) ? SYNC_TURN : NOT_TEMPORAL_TURN} <a href={home + '#durable'}>See what Temporal guarantees</a></p>{/if}

        <div class="row">
          <button type="button" class="btn pri" onclick={startOver}>Start over</button>
          {#if stash}<button type="button" class="btn" onclick={restore}>Back to your earlier answers</button>{/if}
        </div>
        <p class="small exs">
          Or try an example:
          {#each PRESET_KEYS as k, i (k)}<button type="button" class="lk" onclick={() => load(k)}>{PRESETS[k].short}</button>{i < PRESET_KEYS.length - 1 ? ', ' : '.'}{/each}
        </p>

        <!-- Everything else is optional and folded: the sketch, sharing, and the detailed checklists. -->
        <div class="more">
          {#if code}
            <details>
              <summary><span>See a first code sketch</span></summary>
              <div class="mb"><CodeView {code} label="Python, generated from your answers" /></div>
            </details>
          {/if}
          <details>
            <summary><span>Share these answers</span></summary>
            <div class="mb">
              <div class="share">
                <button type="button" class="btn" onclick={() => copyText('link')}>Copy a link</button>
                <button type="button" class="btn" onclick={() => copyText('summary')}>Copy a summary</button>
              </div>
              <p class="small copied" role="status">{copied}</p>
            </div>
          </details>
          {#if o !== 'none'}
            <details>
              <summary><span>Go deeper: hallmarks and anti-patterns</span></summary>
              <div class="mb">
                <p class="small">Optional. Tick what’s true to test the verdict and tailor the sketch.{#if count} {count}{/if}</p>
                {#if warn.length}
                  <h3 class="sub4">Watch out</h3>
                  <ul class="why">
                    {#each warn as w (w.id)}
                      <li><i class="ring"></i><span><b>{w.title}.</b> {w.desc}</span></li>
                    {/each}
                  </ul>
                {/if}
                <FitSharpen {A} onflip={flip} />
              </div>
            </details>
          {/if}
        </div>
        <p class="small msg" role="status">{note}</p>
      {/if}
    </section>
  {/key}
</div>

<style>
  /* One centred column: on a question it holds nothing but the question; on the result, the teaching. */
  .flow { max-width: 760px; margin: 0 auto; }
  .step { min-width: 0; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

  /* Destinations: the three possible answers, always on screen. Ruled out ones fade and are struck through;
     the one you reach fills with its colour. */
  .dests { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin: 0 auto 10px; }
  .dest { display: inline-flex; align-items: center; gap: 8px; padding: 7px 14px 7px 10px; border-radius: 999px; border: 2px solid var(--rule); font-weight: 700; font-size: 15px; transition: opacity 0.3s, background-color 0.3s, border-color 0.3s, color 0.3s; }
  .dest i { width: 14px; height: 14px; border-radius: 50%; border: 4px solid var(--c); background: var(--bg); transition: background-color 0.3s, border-color 0.3s; }
  .dest.kwf { --c: var(--uv); }
  .dest.ksa { --c: var(--red); }
  .dest.kno { --c: var(--ink); }
  /* Ruled out: struck through in Muted Ink (still readable), its dot faded. */
  .dest.out { color: var(--mute); text-decoration: line-through; text-decoration-thickness: 2px; }
  .dest.out i { opacity: 0.4; }
  .dest.here { border-color: var(--c); background: var(--c); color: var(--on-line); }
  .dest.here i { border-color: var(--on-line); background: var(--on-line); }
  .dest.kno.here { background: var(--bg); color: var(--ink); }
  .dest.kno.here i { border-color: var(--ink); background: var(--ink); }
  /* The trail: each answer so far, joined by a short UV line, each a way back to that question. */
  .trail { list-style: none; display: flex; flex-wrap: wrap; justify-content: center; align-items: center; min-height: 44px; margin: 0 auto clamp(28px, 6vh, 60px); padding: 0; }
  .trail li { display: inline-flex; align-items: center; }
  .trail li + li::before { content: ''; width: 14px; height: 3px; border-radius: 2px; background: var(--uv); }
  .trail button { display: inline-flex; align-items: center; gap: 5px; min-height: 44px; padding: 0 8px; border: 0; background: none; font-size: 14px; color: var(--mute); }
  .trail button b { color: var(--ink); }
  .trail button:hover span { text-decoration: underline; text-underline-offset: 3px; }

  /* The question is the page. */
  .qt { text-align: center; font-size: clamp(36px, 6.4vw, 68px); line-height: 1.05; letter-spacing: -0.03em; max-width: 16ch; margin: 0 auto; outline: none; }
  .yn { display: grid; grid-template-columns: repeat(2, minmax(0, 220px)); justify-content: center; gap: 16px; margin: clamp(32px, 6vh, 56px) 0 0; }
  .yes-no { min-height: 76px; border-radius: 999px; border: 3px solid var(--ink); background: var(--bg); font-weight: 800; font-size: 26px; letter-spacing: -0.01em; transition: background-color 0.15s, border-color 0.15s, color 0.15s; }
  .yes-no:hover { background: var(--uv); border-color: var(--uv); color: var(--on-line); }
  .yes-no[aria-pressed='true'] { background: var(--ink); color: var(--bg); }
  .yes-no[aria-pressed='true']:hover { background: var(--uv); border-color: var(--uv); color: var(--on-line); }

  /* "Show me an example": closed by default, so the screen is only the question until asked. */
  .exq { margin: 28px auto 0; max-width: 700px; text-align: center; }
  .exq summary { display: inline-flex; align-items: center; min-height: 44px; padding: 0 8px; list-style: none; cursor: pointer; font-weight: 700; font-size: 15px; color: var(--mute); text-decoration: underline; text-underline-offset: 3px; }
  .exq summary::-webkit-details-marker { display: none; }
  .exq summary:hover { color: var(--ink); }
  .exq[open] summary { color: var(--ink); }
  .exb { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 10px; text-align: left; }
  .back { display: flex; align-items: center; min-height: 44px; margin: 20px auto 0; padding: 0 10px; border: 0; background: none; color: var(--mute); font-weight: 700; font-size: 15px; text-decoration: underline; text-underline-offset: 3px; }
  .back:hover { color: var(--ink); }

  /* The result: the answer, how you got there, then what Temporal gives you. */
  .vl { font-size: clamp(36px, 5.6vw, 60px); line-height: 1.05; letter-spacing: -0.03em; margin-bottom: 12px; outline: none; }
  .vt { font-size: clamp(18px, 2vw, 22px); max-width: 44ch; margin-bottom: 6px; }
  .ex { margin: 0 0 4px; }
  .sub { font-size: 20px; margin: 36px 0 12px; }
  .route { padding: 18px 20px; }
  .rhint { margin: 8px 0 0; }
  .sub4 { font-size: 16px; margin: 18px 0 8px; }

  .ideas { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .ideas.few { grid-template-columns: minmax(0, 1fr); }
  .idea { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 14px; align-items: start; height: 100%; padding: 18px 16px 18px 18px; border-radius: 16px; border: 2px solid transparent; background: var(--panel); color: inherit; text-decoration: none; transition: border-color 0.15s, background-color 0.15s; }
  a.idea:hover { border-color: var(--c); background: var(--bg); }
  .idea i { width: 18px; height: 18px; margin-top: 3px; border-radius: 50%; border: 5px solid var(--c); background: var(--bg); }
  .it { display: grid; gap: 4px; }
  .it b { font-size: 17px; line-height: 1.3; }
  .it span { font-size: 15px; line-height: 1.45; color: var(--mute); }
  .arr { margin-top: 2px; fill: none; stroke: var(--ink); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; transition: transform 0.15s cubic-bezier(0.16, 1, 0.3, 1); }
  a.idea:hover .arr { transform: translateX(3px); }
  .turn { margin-top: 18px; max-width: 60ch; }
  .turn a { font-weight: 700; text-underline-offset: 3px; }

  .row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-top: 28px; }
  .exs { margin: 14px 0 0; line-height: 1.9; max-width: 62ch; }
  .lk { display: inline; padding: 0; border: 0; background: none; color: var(--ink); font-weight: 600; font-size: 14px; text-decoration: underline; text-underline-offset: 3px; }
  .lk:hover { text-decoration-thickness: 2px; }

  /* Optional extras, folded: quiet rows under a rule. */
  .more { margin-top: 32px; border-top: 1px solid var(--rule); }
  .more details { border-bottom: 1px solid var(--rule); }
  .more summary { display: flex; align-items: center; gap: 10px; min-height: 52px; list-style: none; cursor: pointer; font-weight: 700; font-size: 16px; }
  .more summary::-webkit-details-marker { display: none; }
  .more summary::before { content: ''; width: 7px; height: 7px; border: solid var(--ink); border-width: 0 2.5px 2.5px 0; transform: translateY(-2px) rotate(45deg); transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1); }
  .more details[open] > summary::before { transform: translateY(2px) rotate(-135deg); }
  .more summary:hover span { text-decoration: underline; text-underline-offset: 3px; }
  .mb { padding: 0 0 20px; }
  .why { list-style: none; padding: 0; margin: 0 0 14px; display: grid; gap: 8px; font-size: 15px; }
  .why li { display: grid; grid-template-columns: 14px minmax(0, 1fr); gap: 10px; line-height: 1.45; }
  .why i.ring { width: 14px; height: 14px; border-radius: 50%; margin-top: 4px; border: 3px solid var(--red); }
  .share { display: flex; flex-wrap: wrap; gap: 8px; }
  .copied { min-height: 1.5em; margin: 8px 0 0; }
  .msg { min-height: 1.5em; margin: 14px 0 0; }

  @media (max-width: 600px) {
    .yn { grid-template-columns: minmax(0, 1fr); max-width: 360px; margin-left: auto; margin-right: auto; }
    .yes-no { min-height: 64px; font-size: 22px; }
    .exb { grid-template-columns: minmax(0, 1fr); }
    .ideas { grid-template-columns: minmax(0, 1fr); }
  }
</style>
