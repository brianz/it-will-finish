<script lang="ts">
  // The fit check: the Workload Fit sniff test as a decision tree, then hallmarks,
  // add-ons and anti-patterns, with a live verdict and a generated Python sketch.
  // All decisions live in src/lib/fit.ts and src/lib/sketch.ts; this file is only UI.
  import { onMount } from 'svelte';
  import CodeView from './CodeView.svelte';
  import {
    QUESTIONS, WORKFLOW_HALLMARKS, ACTIVITY_HALLMARKS, NOT_REALLY_ACTIVITY, ADD_ONS, WORKFLOW_ANTIPATTERNS,
    PRESETS, PRESET_KEYS, COLOUR_VAR,
    isOn, isPresetKey, presetAnswers, toggled, outcome, onActivityPath, hasHallmark, verdict, hallmarkCount,
    reasons, warnings, chips, pathRows,
    type FitAnswers, type Hallmark, type PresetKey, type QuestionId, type YesNo,
  } from '../../lib/fit';
  import { sketch } from '../../lib/sketch';

  const STORE = 'iwf-fit2';

  let A = $state<FitAnswers>(presetAnswers('order'));
  let cur = $state<PresetKey | null>('order');
  let restored = false;

  const o = $derived(outcome(A));
  const saPath = $derived(onActivityPath(A));
  const v = $derived(verdict(A, o));
  const count = $derived(hallmarkCount(A, o));
  const why = $derived(reasons(A, o));
  const warn = $derived(warnings(A, o));
  const uses = $derived(chips(A, o));
  const rows = $derived(pathRows(A, o));
  const code = $derived(sketch(A, cur));

  const pressed = (b: boolean) => (b ? 'true' : 'false');
  const on = (id: string) => isOn(A, id);

  function load(k: PresetKey | null) {
    A = k ? presetAnswers(k) : { on: [] };
    cur = k;
  }
  function answer(id: QuestionId, value: YesNo) {
    A[id] = value;
    cur = null;
  }
  function flip(id: string) {
    A.on = toggled(A.on, id);
    cur = null;
  }

  onMount(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) ?? 'null');
      if (saved?.A?.finish) {
        A = { ...saved.A, on: Array.isArray(saved.A.on) ? saved.A.on : [] };
        cur = isPresetKey(saved.cur) ? saved.cur : null;
      }
    } catch {
      /* storage can be missing or blocked; the example answers stay */
    }
    restored = true;
  });

  $effect(() => {
    const snapshot = JSON.stringify({ A: $state.snapshot(A), cur });
    if (!restored) return;
    try {
      localStorage.setItem(STORE, snapshot);
    } catch {
      /* ignore */
    }
  });
</script>

{#snippet question(id: QuestionId)}
  {@const q = QUESTIONS[id]}
  <div class="q" class:done={!!A[id]} role="group" aria-labelledby={`ql-${id}`}>
    <p class="ql" id={`ql-${id}`}>{q.title}</p>
    <p class="hint">{q.hint}</p>
    <div class="opts">
      {#each q.options as [value, text] (value)}
        <button type="button" class="opt" aria-pressed={pressed(A[id] === value)} onclick={() => answer(id, value)}>{text}</button>
      {/each}
    </div>
  </div>
{/snippet}

{#snippet group(title: string, hint: string, items: Hallmark[], warning: boolean)}
  <div class="q" class:done={items.some((h) => hasHallmark(A, h))} role="group">
    <p class="ql">{title}</p>
    {#if hint}<p class="hint">{hint}</p>{/if}
    <div class="hms">
      {#each items as h (h.id)}
        {#if h.sub}
          <div class="hm" class:on={hasHallmark(A, h)}>
            <span class="bx"></span>
            <span>
              <b>{h.title}</b><small>{h.desc}</small>
              <span class="opts">
                {#each h.sub as [sid, stext] (sid)}
                  <button type="button" class="opt" aria-pressed={pressed(on(sid))} onclick={() => flip(sid)}>{stext}</button>
                {/each}
              </span>
            </span>
          </div>
        {:else}
          <button type="button" class="hm" class:wn={warning} aria-pressed={pressed(on(h.id))} onclick={() => flip(h.id)}>
            <span class="bx"></span>
            <span><b>{h.title}</b><small>{h.desc}</small></span>
          </button>
        {/if}
      {/each}
    </div>
  </div>
{/snippet}

<div class="pre">
  <span class="small">Examples:</span>
  {#each PRESET_KEYS as k (k)}
    <button type="button" aria-pressed={pressed(cur === k)} onclick={() => load(k)}>{PRESETS[k].label}</button>
  {/each}
  <button type="button" aria-pressed="false" onclick={() => load(null)}>Clear</button>
</div>
<p class="small note-line">
  {#if cur}Showing example answers for: {PRESETS[cur].label.toLowerCase()}. Change any of them.{/if}
</p>

<div class="fit">
  <div>
    {@render question('finish')}
    {#if A.finish === 'yes'}{@render question('middle')}{/if}
    {#if A.finish === 'yes' && A.middle === 'no'}{@render question('retry')}{/if}
    {#if saPath}
      {@render group('Which hallmarks does it have?', 'Any of the first three are usually enough on their own.', ACTIVITY_HALLMARKS, false)}
      {@render group('Any of these true? Then it’s a Workflow after all.', '', NOT_REALLY_ACTIVITY, true)}
    {/if}
    {#if o === 'wf' && !saPath}
      {@render group('Which hallmarks does it have?', 'Any of the first four are usually enough on their own.', WORKFLOW_HALLMARKS, false)}
    {/if}
    {#if o === 'wf' || o === 'sa'}
      {@render group('Anything else true?', '', ADD_ONS, false)}
    {/if}
    {#if o === 'wf'}
      {@render group('Is any of this part of the plan?', 'The common Workflow anti-patterns.', WORKFLOW_ANTIPATTERNS, true)}
    {/if}
    <div class="vbar"><span>{v.label}</span><a href="#verdict">See why</a></div>
  </div>

  <aside class="verdict panel" id="verdict" aria-live="polite">
    <div class="path" aria-label="Your path through the decision tree">
      {#each rows as r, i (i)}
        <div class="pr" class:r={r.reached} class:at={r.at} class:dn={r.down} class:up={i > 0 && rows[i - 1].down} class:last={r.last}>
          <i class="pd"></i>
          {#if r.question}<span class="pq">{r.question}</span>{/if}
          <span class="px" class:on={r.exitOn} class:kno={r.kind === 'no'} class:kwf={r.kind === 'wf'} class:ksa={r.kind === 'sa'}>
            {#if !r.last}<b></b>{/if}<em>{r.label}</em>
          </span>
          {#if r.last}<span></span>{/if}
        </div>
      {/each}
    </div>

    <h3 class="vl">{v.label}</h3>
    <p class="vt">{v.text}</p>
    {#if count}<p class="small vc">{count}</p>{/if}

    {#if why.length}
      <h3 class="sub">{o === 'none' ? 'Reach for something else when' : 'Why'}</h3>
      <ul class="why">
        {#each why as [colour, text], i (i)}
          <li><i style:--c={COLOUR_VAR[colour]}></i><span>{text}</span></li>
        {/each}
      </ul>
    {/if}

    {#if warn.length}
      <h3 class="sub">Watch out</h3>
      <ul class="warn">
        {#each warn as w (w.id)}
          <li><b>{w.title}.</b> {w.desc}</li>
        {/each}
      </ul>
    {/if}

    {#if uses.length}
      <h3 class="sub">What you’ll use</h3>
      <div class="chips">
        {#each uses as c (c.label)}
          <a class="chip" class:dk={c.colour === 'amber'} class:inv={c.colour === 'ink'} style:--c={COLOUR_VAR[c.colour]} href={c.href}>{c.label}</a>
        {/each}
      </div>
    {/if}

    {#if code}
      <h3 class="sub">A first sketch</h3>
      <CodeView {code} label="Python, generated from your answers" />
    {/if}
  </aside>
</div>

<style>
  .fit { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: clamp(24px, 4vw, 56px); align-items: start; max-width: 1240px; margin-top: 26px; }
  .pre { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 18px 0 4px; }
  .pre button { min-height: 40px; padding: 6px 14px; border-radius: 999px; border: 2px solid var(--rule); background: var(--bg); font-weight: 600; font-size: 14px; }
  .pre button[aria-pressed='true'] { border-color: var(--ink); }
  .note-line { min-height: 1.5em; margin: 6px 0 0; }

  .q { position: relative; padding: 0 0 28px 36px; }
  .q::before { content: ''; position: absolute; left: 8px; top: 6px; bottom: -6px; width: 4px; background: var(--rule); }
  .q::after { content: ''; position: absolute; left: 0; top: 2px; width: 20px; height: 20px; border-radius: 50%; border: 4px solid var(--ink); background: var(--bg); }
  .q.done::after { background: var(--ink); }
  .ql { font-weight: 700; font-size: 17px; margin: 0 0 4px; line-height: 1.3; }
  .hint { font-size: 14px; color: var(--mute); margin: 0 0 8px; }
  .opts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
  .opt { min-height: 44px; padding: 8px 14px; border: 2px solid var(--rule); border-radius: 12px; background: var(--bg); font-weight: 600; font-size: 15px; text-align: left; line-height: 1.3; }
  .opt:hover { border-color: var(--mute); }
  .opt[aria-pressed='true'] { border-color: var(--ink); background: var(--ink); color: var(--bg); }

  .hms { display: grid; gap: 8px; margin-top: 10px; }
  .hm { display: grid; grid-template-columns: 24px minmax(0, 1fr); gap: 10px; align-items: start; width: 100%; text-align: left; padding: 10px 12px; border: 2px solid var(--rule); border-radius: 12px; background: var(--bg); font-size: 15px; line-height: 1.35; }
  .hm:hover { border-color: var(--mute); }
  .bx { width: 22px; height: 22px; border-radius: 6px; border: 2px solid var(--mute); margin-top: 1px; display: grid; place-items: center; font-size: 13px; font-weight: 800; color: var(--bg); }
  .hm[aria-pressed='true'], .hm.on { border-color: var(--ink); }
  .hm[aria-pressed='true'] .bx, .hm.on .bx { background: var(--ink); border-color: var(--ink); }
  .hm[aria-pressed='true'] .bx::after, .hm.on .bx::after { content: '✓'; }
  .hm.wn[aria-pressed='true'] { border-color: var(--red); }
  .hm.wn[aria-pressed='true'] .bx { background: var(--red); border-color: var(--red); }
  .hm b { display: block; font-weight: 700; }
  .hm small { display: block; color: var(--mute); font-size: 14px; margin-top: 2px; }
  .hm .opts { margin-top: 8px; }
  .hm .opt { min-height: 38px; padding: 5px 12px; font-size: 14px; }

  .verdict { position: sticky; top: 84px; max-height: calc(100vh - 100px); overflow: auto; }
  .verdict :global(.code) { background: var(--bg); }
  .path { margin: 0 0 18px; }
  .pr { position: relative; display: grid; grid-template-columns: 22px minmax(0, 1fr) auto; align-items: center; column-gap: 10px; min-height: 48px; }
  .pr::before, .pr::after { content: ''; position: absolute; left: 9px; width: 4px; background: var(--rule); }
  .pr::before { top: 0; bottom: 50%; }
  .pr::after { top: 50%; bottom: 0; }
  .pr:first-child::before, .pr.last::after { display: none; }
  .pr.dn::after, .pr.up::before { background: var(--ink); }
  .pd { width: 22px; height: 22px; border-radius: 50%; border: 5px solid var(--rule); background: var(--panel); position: relative; z-index: 1; }
  .pr.r .pd { border-color: var(--ink); }
  .pr.at .pd { background: var(--ink); }
  .pq { font-weight: 700; font-size: 14px; color: var(--mute); line-height: 1.25; }
  .pr.r .pq { color: var(--ink); }
  .px { display: flex; align-items: center; }
  .px b { width: 22px; height: 4px; background: var(--rule); }
  .px em { font-style: normal; font-weight: 700; font-size: 13px; padding: 4px 10px; border-radius: 999px; border: 2px solid var(--rule); color: var(--mute); white-space: nowrap; background: var(--panel); }
  .px.on b { background: var(--ink); }
  .px.on.kwf em { background: var(--ink); border-color: var(--ink); color: var(--bg); }
  .px.on.ksa em { background: var(--red); border-color: var(--red); color: #fff; }
  .px.on.kno em { border-color: var(--ink); color: var(--ink); background: var(--bg); }

  .vl { font-size: clamp(28px, 3.4vw, 40px); margin: 0 0 8px; }
  .vt { margin: 0 0 6px; }
  .vc { margin: 0; }
  .sub { font-size: 16px; margin: 18px 0 8px; }
  .why { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; font-size: 15px; }
  .why li { display: grid; grid-template-columns: 14px minmax(0, 1fr); gap: 10px; line-height: 1.4; }
  .why i { width: 14px; height: 14px; border-radius: 50%; background: var(--c); margin-top: 3px; }
  .warn { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; font-size: 15px; line-height: 1.4; }
  .warn li { border-left: 4px solid var(--red); padding: 2px 0 2px 12px; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }

  .vbar { display: none; }
  @media (max-width: 900px) {
    .fit { grid-template-columns: minmax(0, 1fr); }
    .verdict { position: static; max-height: none; }
    .vbar { display: flex; position: sticky; bottom: 10px; z-index: 4; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 12px 10px 18px; border-radius: 999px; background: var(--ink); color: var(--bg); font-weight: 700; margin-top: 4px; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.18); }
    .vbar a { color: var(--bg); font-size: 14px; white-space: nowrap; padding: 6px 8px; }
  }
</style>
