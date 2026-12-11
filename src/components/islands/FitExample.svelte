<script lang="ts">
  // One worked example behind "Show me an example", drawn as a tiny transit line: the story's steps are stations,
  // and each station's mark says what happened there. A dashed stretch is time passing; a red cross is a failure;
  // a UV tick is the work finished; "2×" is the harm of running it twice; a grey dash is a loss nobody minds.
  // When the example opens, the line draws in and the stations arrive one after another.
  import type { Example, YesNo } from '../../lib/fit';

  interface Props {
    answer: YesNo;
    x: Example;
  }
  let { answer, x }: Props = $props();
</script>

<figure class="ex" class:yes={answer === 'yes'} style:--n={x.steps.length}>
  <figcaption class="hd">
    <span class="tag">{answer === 'yes' ? 'Yes' : 'No'}</span>
    <b>{x.title}</b>
  </figcaption>

  <ol class="line">
    {#each x.steps as [label, kind], i (i)}
      <li class:bad={kind === 'fail' || kind === 'twice'} style:--i={i}>
        <span class="seg" class:dash={kind === 'wait'}></span>
        <span class="st" class:k-step={kind === 'step'} class:k-wait={kind === 'wait'} class:k-fail={kind === 'fail'} class:k-twice={kind === 'twice'} class:k-done={kind === 'done'} class:k-shrug={kind === 'shrug'}>
          {#if kind === 'done'}
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 10.5l3 3 6-7" /></svg>
          {:else if kind === 'fail'}
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6.5 6.5l7 7M13.5 6.5l-7 7" /></svg>
          {:else if kind === 'wait'}
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 5.5V10l3 2" /></svg>
          {:else if kind === 'shrug'}
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 10h8" /></svg>
          {:else if kind === 'twice'}
            <span class="x2">2×</span>
          {/if}
        </span>
        <span class="lb">{label}</span>
      </li>
    {/each}
  </ol>

  <p class="cap">{x.caption}</p>
</figure>

<style>
  .ex { margin: 0; padding: 16px 18px 18px; border-radius: 16px; background: var(--panel); text-align: left; display: grid; gap: 14px; align-content: start; }
  .hd { display: flex; align-items: center; gap: 10px; }
  .hd b { font-size: 16px; line-height: 1.25; }
  /* Yes is the answer that keeps you on the Temporal path, so it wears UV; No is an outline. */
  .tag { flex: none; padding: 3px 11px; border-radius: 999px; font-size: 13px; font-weight: 800; border: 2px solid var(--ink); color: var(--ink); }
  .yes .tag { background: var(--uv); border-color: var(--uv); color: var(--on-line); }

  /* The line: stations spread evenly; each draws the stretch of track that leads into it. */
  .line { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); }
  .line li { position: relative; display: grid; justify-items: center; gap: 8px; text-align: center; }
  .seg { position: absolute; top: 10px; right: 50%; width: 100%; height: 4px; margin-top: -2px; background: var(--ink); transform-origin: left; }
  .line li:first-child .seg { display: none; }
  .seg.dash { background: repeating-linear-gradient(to right, var(--ink) 0 6px, transparent 6px 11px); }
  .st { position: relative; z-index: 1; display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; border: 4px solid var(--ink); background: var(--panel); }
  .st svg { width: 16px; height: 16px; fill: none; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
  .k-step { background: var(--ink); }
  .k-wait { border-style: dashed; }
  .k-wait svg { stroke: var(--ink); }
  .k-fail { border-color: var(--red); }
  .k-fail svg { stroke: var(--red); }
  .k-done { width: 26px; height: 26px; margin-top: -2px; border-color: var(--uv); background: var(--uv); }
  .k-done svg { stroke: var(--on-line); }
  .k-twice { width: 30px; height: 26px; margin-top: -2px; border-radius: 999px; border-color: var(--red); background: var(--red); }
  .x2 { font-size: 11px; font-weight: 800; color: var(--on-line); letter-spacing: -0.02em; }
  .k-shrug { border-color: var(--mute); }
  .k-shrug svg { stroke: var(--mute); }
  .lb { font-size: 12.5px; font-weight: 600; line-height: 1.25; padding: 0 2px; overflow-wrap: anywhere; }
  .line li.bad .lb { color: var(--red-text); }
  .cap { margin: 0; font-size: 15px; line-height: 1.45; color: var(--mute); }

  /* Arrival: the track draws in from the left and the stations pop in one after another. */
  .seg { animation: draw 0.28s cubic-bezier(0.16, 1, 0.3, 1) both; animation-delay: calc(var(--i) * 110ms); }
  .st { animation: arrive 0.3s cubic-bezier(0.16, 1, 0.3, 1) both; animation-delay: calc(var(--i) * 110ms + 90ms); }
  .lb { animation: fade 0.3s ease both; animation-delay: calc(var(--i) * 110ms + 120ms); }
  @keyframes draw { from { transform: scaleX(0); } }
  @keyframes arrive { from { transform: scale(0.4); opacity: 0; } }
  @keyframes fade { from { opacity: 0; } }
</style>
