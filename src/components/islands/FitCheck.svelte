<script lang="ts">
  // The fit check: the Workload Fit sniff test as a decision tree, then hallmarks,
  // add-ons and anti-patterns, with a live verdict and a generated Python sketch.
  // All decisions live in src/lib/fit.ts and src/lib/sketch.ts; this file is only UI.
  import { onMount, tick } from 'svelte';
  import CodeView from './CodeView.svelte';
  import {
    QUESTIONS, WORKFLOW_HALLMARKS, ACTIVITY_HALLMARKS, NOT_REALLY_ACTIVITY, ADD_ONS, WORKFLOW_ANTIPATTERNS,
    PRESETS, PRESET_KEYS, COLOUR_VAR, STORE_KEY, OLD_STORE_KEY, exampleName,
    isOn, presetAnswers, toggled, outcome, onActivityPath, hasHallmark, verdict, hallmarkCount,
    reasons, changes, warnings, chips, pathRows, summary, isBlank, encodeAnswers, decodeAnswers, restoreSaved,
    type FitAnswers, type Hallmark, type PresetKey, type QuestionId, type YesNo,
  } from '../../lib/fit';
  import { sketch } from '../../lib/sketch';

  // A is what's on screen. cur names the example it came from, if any.
  // stash holds the reader's own answers while an example, a shared link or a fresh start is showing,
  // so nothing the reader typed in is ever thrown away by a click.
  let A = $state<FitAnswers>({ on: [] });
  let cur = $state<PresetKey | null>(null);
  let stash = $state<FitAnswers | null>(null);
  let note = $state('');
  let copied = $state('');
  let restored = false;
  let copyTimer: ReturnType<typeof setTimeout> | undefined;
  // Folded groups. Whenever the answers are replaced as a whole (an example, a shared link, a restore,
  // Start over), unfold() opens exactly the groups with something ticked, so no answer starts out hidden.
  type Fold = 'more' | 'extras' | 'anti';
  const opened = $state<Record<Fold, boolean>>({ more: false, extras: false, anti: false });
  const FOLDED: [Fold, Hallmark[]][] = [
    ['more', WORKFLOW_HALLMARKS.slice(4)],
    ['extras', ADD_ONS],
    ['anti', WORKFLOW_ANTIPATTERNS],
  ];
  function unfold() {
    for (const [f, items] of FOLDED) opened[f] = items.some((h) => hasHallmark(A, h));
  }

  const o = $derived(outcome(A));
  const saPath = $derived(onActivityPath(A));
  const v = $derived(verdict(A, o));
  const count = $derived(hallmarkCount(A, o));
  const why = $derived(reasons(A, o));
  const warn = $derived(warnings(A, o));
  const uses = $derived(chips(A, o));
  const turn = $derived(changes(o));
  const rows = $derived(pathRows(A, o));
  const code = $derived(sketch(A, cur));
  const decided = $derived(o === 'wf' || o === 'sa' || o === 'none');

  const pressed = (b: boolean) => (b ? 'true' : 'false');
  const on = (id: string) => isOn(A, id);
  const copy = (a: FitAnswers): FitAnswers => ({ ...$state.snapshot(a), on: [...a.on] });

  /** Before replacing what's on screen, set the reader's own answers aside. Examples are never stashed. */
  function setAside() {
    if (cur === null && !isBlank(A)) stash = copy(A);
  }
  function load(k: PresetKey) {
    setAside();
    A = presetAnswers(k);
    cur = k;
    note = '';
    unfold();
  }
  function startOver() {
    setAside();
    A = { on: [] };
    cur = null;
    note = '';
    unfold();
  }
  function restore() {
    if (!stash) return;
    const back = stash;
    // Swap rather than discard, so the answers being left are still one click away.
    stash = cur === null && !isBlank(A) ? copy(A) : null;
    A = back;
    cur = null;
    note = 'Your earlier answers are back.';
    unfold();
  }
  /** Any edit makes the answers the reader's own. */
  function edited() {
    if (cur) note = `Now your answers, starting from the ${exampleName(cur)} example.`;
    else if (note) note = '';
    cur = null;
  }
  function answer(id: QuestionId, value: YesNo) {
    A[id] = value;
    edited();
  }
  function flip(id: string) {
    A.on = toggled(A.on, id);
    edited();
  }

  const shareLink = () => `${location.origin}${location.pathname}${location.search}#fit=${encodeAnswers(A)}`;

  async function copyText(kind: 'link' | 'summary') {
    const link = shareLink();
    const text = kind === 'link' ? link : `${summary(A, o)}\n\nSee the answers: ${link}`;
    try {
      await navigator.clipboard.writeText(text);
      copied = kind === 'link' ? 'Link copied. It opens the fit check with these answers.' : 'Summary copied, with a link to these answers.';
    } catch {
      if (kind === 'link') {
        history.replaceState(null, '', link);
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

    const shared = location.hash.startsWith('#fit=') ? decodeAnswers(location.hash.slice(5)) : null;
    if (shared) {
      setAside();
      A = shared;
      cur = null;
      note = 'Showing answers from a shared link. Change any of them to make them yours.';
      history.replaceState(null, '', `${location.pathname}${location.search}#fit`);
      document.getElementById('fit')?.scrollIntoView();
    }
    unfold();
    restored = true;
    // The page is rendered with an empty fit check. Restored answers make it taller after the browser has
    // already jumped to a link like #saga, which would leave the reader far above it. Jump again once it has grown.
    const target = location.hash.length > 1 && !location.hash.startsWith('#fit') ? document.getElementById(location.hash.slice(1)) : null;
    if (saved && target) tick().then(() => target.scrollIntoView({ behavior: 'instant' }));
    return () => clearTimeout(copyTimer);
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

{#snippet card(h: Hallmark, warning: boolean)}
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
{/snippet}

{#snippet ticked(items: Hallmark[])}
  {@const n = items.filter((h) => hasHallmark(A, h)).length}
  {#if n}<span class="tk">{n} ticked</span>{/if}
{/snippet}

<!-- A plain group shows every card. A folded one shows its question and a summary until opened.
     `keep` shows the first few cards and folds the rest behind "more signs". -->
{#snippet group(title: string, hint: string, items: Hallmark[], warning: boolean, fold?: Fold, keep?: number)}
  <div class="q" class:done={items.some((h) => hasHallmark(A, h))} role="group" aria-label={title}>
    {#if fold && !keep}
      <details bind:open={opened[fold]}>
        <summary>
          <span class="ql">{title}</span>
          <span class="hint">{hint}</span>
          <span class="tog"><span class="tl">{opened[fold] ? 'Hide' : `Show all ${items.length}`}</span>{#if !opened[fold]}{@render ticked(items)}{/if}</span>
        </summary>
        <div class="hms">
          {#each items as h (h.id)}{@render card(h, warning)}{/each}
        </div>
      </details>
    {:else}
      <p class="ql">{title}</p>
      {#if hint}<p class="hint">{hint}</p>{/if}
      <div class="hms">
        {#each keep ? items.slice(0, keep) : items as h (h.id)}{@render card(h, warning)}{/each}
      </div>
      {#if fold && keep}
        {@const rest = items.slice(keep)}
        <details class="more" bind:open={opened[fold]}>
          <summary><span class="tog"><span class="tl">{opened[fold] ? 'Fewer signs' : `${rest.length} more signs`}</span>{#if !opened[fold]}{@render ticked(rest)}{/if}</span></summary>
          <div class="hms">
            {#each rest as h (h.id)}{@render card(h, warning)}{/each}
          </div>
        </details>
      {/if}
    {/if}
  </div>
{/snippet}

{#snippet watch()}
  {#if warn.length}
    <h3 class="sub">Watch out</h3>
    <ul class="why">
      {#each warn as w (w.id)}
        <li><i class="ring"></i><span><b>{w.title}.</b> {w.desc}</span></li>
      {/each}
    </ul>
  {/if}
{/snippet}

<div class="pre pills" role="group" aria-label="Examples">
  <span class="small">Or try an example:</span>
  {#each PRESET_KEYS as k (k)}
    <button type="button" aria-pressed={pressed(cur === k)} onclick={() => load(k)}>{PRESETS[k].short}</button>
  {/each}
</div>
<p class="small note-line" role="status">
  <span>
    {#if cur}Showing the {exampleName(cur)} example. Change any answer to make it yours.{:else}{note}{/if}
  </span>
  {#if stash}<button type="button" class="lk" onclick={restore}>Back to your earlier answers</button>{/if}
  {#if cur || !isBlank(A)}<button type="button" class="lk" onclick={startOver}>Start over</button>{/if}
</p>

<div class="fit">
  <div>
    {@render question('finish')}
    {#if A.finish === 'yes'}{@render question('middle')}{/if}
    {#if A.finish === 'yes' && A.middle === 'no'}{@render question('retry')}{/if}
    {#if saPath}
      {@render group('Which hallmarks does it have?', 'Any of the first three is usually enough on its own.', ACTIVITY_HALLMARKS, false)}
      {@render group('Any of these true? Then it’s a Workflow after all.', '', NOT_REALLY_ACTIVITY, true)}
    {/if}
    {#if o === 'wf' && !saPath}
      {@render group('Which hallmarks does it have?', 'Any of the first four is usually enough on its own.', WORKFLOW_HALLMARKS, false, 'more', 4)}
    {/if}
    {#if o === 'wf' || o === 'sa'}
      {@render group('Anything else true?', 'It repeats, starts later, or other teams call it.', ADD_ONS, false, 'extras')}
    {/if}
    {#if o === 'wf'}
      {@render group('Is any of this part of the plan?', 'The five common Workflow anti-patterns. Some change the verdict.', WORKFLOW_ANTIPATTERNS, true, 'anti')}
    {/if}
    {#if o !== 'start'}<div class="vbar"><span>{v.label}</span><a href="#verdict">See why</a></div>{/if}
  </div>

  <p class="sr" aria-live="polite">{o === 'start' ? '' : `Verdict: ${v.label}`}</p>
  <aside class="verdict panel" id="verdict" aria-label="Verdict">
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

    {#if v.caution}{@render watch()}{/if}

    {#if why.length}
      <h3 class="sub">{o === 'none' ? 'What to use instead' : 'Why'}</h3>
      <ul class="why">
        {#each why as [colour, text], i (i)}
          <li><i style:--c={COLOUR_VAR[colour]}></i><span>{text}</span></li>
        {/each}
      </ul>
    {/if}

    {#if !v.caution}{@render watch()}{/if}

    {#if turn.length}
      <h3 class="sub">What would change the answer</h3>
      <ul class="why">
        {#each turn as text, i (i)}
          <li><i style:--c={COLOUR_VAR.ink}></i><span>{text}</span></li>
        {/each}
      </ul>
    {/if}

    {#if uses.length}
      <h3 class="sub">{o === 'none' ? 'See what you’d be getting' : 'What you’ll use'}</h3>
      <div class="chips">
        {#each uses as c (c.label)}
          <a class="chip" class:dk={c.colour === 'amber'} class:inv={c.colour === 'ink'} style:--c={COLOUR_VAR[c.colour]} href={c.href}>{c.label}</a>
        {/each}
      </div>
    {/if}

    {#if decided}
      <h3 class="sub">Share it</h3>
      <div class="share">
        <button type="button" class="btn" onclick={() => copyText('link')}>Copy a link to these answers</button>
        <button type="button" class="btn" onclick={() => copyText('summary')}>Copy a summary</button>
      </div>
      <p class="small copied" role="status">{copied}</p>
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
  .note-line { display: flex; flex-wrap: wrap; align-items: center; column-gap: 4px; max-width: none; margin: 6px 0 0; }
  .note-line span { margin-right: 6px; }
  .lk { min-height: 44px; padding: 0 6px; border: 0; background: none; color: var(--ink); font-weight: 700; font-size: 14px; text-decoration: underline; text-underline-offset: 3px; }
  .lk:hover { text-decoration-thickness: 2px; }
  .sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
  .share { display: flex; flex-wrap: wrap; gap: 8px; }
  .copied { min-height: 1.5em; margin: 8px 0 0; }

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
  .hm .opt { min-height: 44px; padding: 6px 14px; font-size: 14px; }

  summary { list-style: none; cursor: pointer; }
  summary::-webkit-details-marker { display: none; }
  summary .ql, summary .hint { display: block; }
  summary .hint { margin-bottom: 0; }
  .tog { display: inline-flex; align-items: center; gap: 10px; min-height: 44px; font-weight: 700; font-size: 14px; }
  .tl { text-decoration: underline; text-underline-offset: 3px; }
  .tog::before { content: ''; width: 7px; height: 7px; border: solid var(--ink); border-width: 0 2.5px 2.5px 0; transform: translateY(-2px) rotate(45deg); transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1); }
  details[open] > summary .tog::before { transform: translateY(2px) rotate(-135deg); }
  summary:hover .tl { text-decoration-thickness: 2px; }
  .tk { font-weight: 600; color: var(--mute); }
  details[open] > .hms { margin-top: 2px; }
  .more > summary { margin-top: 4px; }

  .verdict { position: sticky; top: 84px; max-height: calc(100vh - 100px); overflow: auto; }
  .verdict :global(.code) { --cb: var(--bg); }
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
  .px.on.ksa em { background: var(--red); border-color: var(--red); color: var(--on-line); }
  .px.on.kno em { border-color: var(--ink); color: var(--ink); background: var(--bg); }

  .vl { font-size: clamp(28px, 3.4vw, 40px); margin: 0 0 8px; }
  .vt { margin: 0 0 6px; }
  .vc { margin: 0; }
  .sub { font-size: 16px; margin: 18px 0 8px; }
  .why { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; font-size: 15px; }
  .why li { display: grid; grid-template-columns: 14px minmax(0, 1fr); gap: 10px; line-height: 1.4; }
  .why i { width: 14px; height: 14px; border-radius: 50%; background: var(--c); margin-top: 3px; }
  .why i.ring { background: none; border: 3px solid var(--red); }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }

  .vbar { display: none; }
  @media (max-width: 900px) {
    .fit { grid-template-columns: minmax(0, 1fr); }
    .verdict { position: static; max-height: none; }
    .vbar { display: flex; position: sticky; bottom: 10px; z-index: 4; justify-content: space-between; align-items: center; gap: 12px; padding: 4px 6px 4px 18px; border-radius: 999px; background: var(--ink); color: var(--bg); font-weight: 700; margin-top: 4px; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.18); }
    .vbar a { display: flex; align-items: center; min-height: 44px; color: var(--bg); font-size: 14px; white-space: nowrap; padding: 0 10px; }
  }
</style>
