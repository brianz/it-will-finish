<script lang="ts">
  // The fit check drawn as a workflow: the four questions are stations on a line, and each has an exit branch
  // to the outcome it leads to. The path taken is UV, a reached outcome lights up in its own colour, the question
  // on screen is ringed, and everything not yet reached is grey. Rows come from pathRows() in src/lib/fit.ts.
  // Rendered without a client directive on the home page, it's a static picture of the whole tree.
  import type { PathRow, QuestionId } from '../../lib/fit';

  interface Props {
    rows: PathRow[];
    /** Smaller, for the top of the page on phones and the home-page teaser. */
    compact?: boolean;
    label?: string;
    /** On the result page: picking a question shows it again, to change the answer. */
    onpick?: (id: QuestionId) => void;
  }
  let { rows, compact = false, label = 'The decision tree, as a workflow', onpick }: Props = $props();
</script>

<ol class="route" class:compact aria-label={label}>
  {#each rows as r, i (i)}
    <li
      class="pr"
      class:r={r.reached}
      class:at={r.at}
      class:cur={r.current}
      class:dn={r.down}
      class:up={i > 0 && rows[i - 1].down}
      class:last={r.last}
    >
      <i class="pd"></i>
      {#if r.question}
        {#if onpick && r.id && r.reached}
          {@const id = r.id}
          <button type="button" class="pq pqb" onclick={() => onpick(id)}>{r.question}</button>
        {:else}
          <span class="pq">{r.question}</span>
        {/if}
      {/if}
      <span class="px" class:on={r.exitOn} class:kno={r.kind === 'no'} class:kwf={r.kind === 'wf'} class:ksa={r.kind === 'sa'}>
        {#if !r.last}<b></b>{/if}<em>{r.label}</em>
      </span>
      {#if r.last}<span></span>{/if}
    </li>
  {/each}
</ol>

<style>
  .route { list-style: none; margin: 0; padding: 0; }
  .pr { position: relative; display: grid; grid-template-columns: 26px minmax(0, 1fr) auto; align-items: center; column-gap: 12px; min-height: 64px; }
  /* The line between stations: grey until travelled, then UV. */
  .pr::before, .pr::after { content: ''; position: absolute; left: 10px; width: 6px; background: var(--rule); transition: background-color 0.3s; }
  .pr::before { top: 0; bottom: 50%; }
  .pr::after { top: 50%; bottom: 0; }
  .pr:first-child::before, .pr.last::after { display: none; }
  .pr.dn::after, .pr.up::before { background: var(--uv); }
  .pd { width: 26px; height: 26px; border-radius: 50%; border: 6px solid var(--rule); background: var(--bg); position: relative; z-index: 1; transition: background-color 0.2s, border-color 0.2s; }
  .pr.r .pd { border-color: var(--uv); }
  .pr.at .pd { background: var(--uv); }
  /* Ringed but still: the pulse belongs to the question itself, so the eye goes there. */
  .pr.cur .pd { outline: 3px solid var(--uv); outline-offset: 3px; }
  .pq { font-weight: 700; font-size: 16px; color: var(--mute); line-height: 1.25; transition: color 0.2s; }
  .pr.r .pq { color: var(--ink); }
  .pqb { justify-self: start; min-height: 44px; padding: 0; border: 0; background: none; font: inherit; font-weight: 700; text-align: left; text-decoration: underline; text-decoration-color: var(--rule); text-underline-offset: 4px; }
  .pqb:hover { text-decoration-color: currentColor; }
  /* The exit branch: a short line to the outcome it leads to. */
  .px { display: flex; align-items: center; }
  .px b { width: 26px; height: 6px; background: var(--rule); transition: background-color 0.3s; }
  .px em { font-style: normal; font-weight: 700; font-size: 14px; padding: 5px 12px; border-radius: 999px; border: 2px solid var(--rule); color: var(--mute); white-space: nowrap; background: var(--bg); transition: background-color 0.3s, border-color 0.3s, color 0.3s; }
  .px.on b { background: var(--uv); }
  .px.on.kwf em { background: var(--uv); border-color: var(--uv); color: var(--on-line); }
  .px.on.ksa b { background: var(--red); }
  .px.on.ksa em { background: var(--red); border-color: var(--red); color: var(--on-line); }
  .px.on.kno b { background: var(--ink); }
  .px.on.kno em { border-color: var(--ink); color: var(--ink); }
  .pr.last { grid-template-columns: 26px auto minmax(0, 1fr); }

  /* Compact: for the home-page teaser, and the top of the fit check page on narrow screens. */
  @media (max-width: 900px) {
    .pr { min-height: 46px; column-gap: 10px; grid-template-columns: 22px minmax(0, 1fr) auto; }
    .pr.last { grid-template-columns: 22px auto minmax(0, 1fr); }
    .pr::before, .pr::after { left: 9px; width: 4px; }
    .pd { width: 22px; height: 22px; border-width: 5px; }
    .pq { font-size: 14px; }
    .px b { width: 16px; height: 4px; }
    .px em { font-size: 13px; padding: 3px 10px; }
  }
  .compact .pr { min-height: 46px; column-gap: 10px; grid-template-columns: 22px minmax(0, 1fr) auto; }
  .compact .pr.last { grid-template-columns: 22px auto minmax(0, 1fr); }
  .compact .pr::before, .compact .pr::after { left: 9px; width: 4px; }
  .compact .pd { width: 22px; height: 22px; border-width: 5px; }
  .compact .pq { font-size: 14px; }
  .compact .px b { width: 16px; height: 4px; }
  .compact .px em { font-size: 13px; padding: 3px 10px; }
</style>
