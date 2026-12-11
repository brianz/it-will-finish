<script lang="ts">
  // "Sharpen it": the optional checklists under a verdict. Hallmarks, add-ons and anti-patterns refine the
  // reasons, the building blocks and the sketch; on the Standalone Activity path, the "really a Workflow" checks
  // can flip the verdict. Each group is folded until opened, with a count of what's ticked.
  import {
    WORKFLOW_HALLMARKS, ACTIVITY_HALLMARKS, NOT_REALLY_ACTIVITY, ADD_ONS, WORKFLOW_ANTIPATTERNS,
    isOn, hasHallmark, onActivityPath, outcome,
    type FitAnswers, type Hallmark,
  } from '../../lib/fit';

  interface Props {
    A: FitAnswers;
    onflip: (id: string) => void;
  }
  let { A, onflip }: Props = $props();

  const o = $derived(outcome(A));
  const saPath = $derived(onActivityPath(A));
  const pressed = (b: boolean) => (b ? 'true' : 'false');

  interface Group {
    key: string;
    title: string;
    hint: string;
    items: Hallmark[];
    warning: boolean;
  }
  const groups = $derived.by((): Group[] => {
    const g: Group[] = [];
    if (saPath) {
      g.push({ key: 'sa', title: 'Which hallmarks does it have?', hint: 'Any of the first three is usually enough on its own.', items: ACTIVITY_HALLMARKS, warning: false });
      g.push({ key: 'flip', title: 'Any of these true? Then it’s a Workflow after all.', hint: 'Ticking one changes the verdict.', items: NOT_REALLY_ACTIVITY, warning: true });
    } else if (o === 'wf') {
      g.push({ key: 'wf', title: 'Which hallmarks does it have?', hint: 'Any of the first four is usually enough on its own.', items: WORKFLOW_HALLMARKS, warning: false });
    }
    if (o === 'wf' || o === 'sa') g.push({ key: 'extras', title: 'Anything else true?', hint: 'It repeats, starts later, or other teams call it.', items: ADD_ONS, warning: false });
    if (o === 'wf' && !saPath) g.push({ key: 'anti', title: 'Is any of this part of the plan?', hint: 'The five common Workflow anti-patterns. Some change the verdict.', items: WORKFLOW_ANTIPATTERNS, warning: true });
    return g;
  });
</script>

{#snippet card(h: Hallmark, warning: boolean)}
  {#if h.sub}
    <div class="hm" class:on={hasHallmark(A, h)}>
      <span class="bx"></span>
      <span>
        <b>{h.title}</b><small>{h.desc}</small>
        <span class="opts">
          {#each h.sub as [sid, stext] (sid)}
            <button type="button" class="opt" aria-pressed={pressed(isOn(A, sid))} onclick={() => onflip(sid)}>{stext}</button>
          {/each}
        </span>
      </span>
    </div>
  {:else}
    <button type="button" class="hm" class:wn={warning} aria-pressed={pressed(isOn(A, h.id))} onclick={() => onflip(h.id)}>
      <span class="bx"></span>
      <span><b>{h.title}</b><small>{h.desc}</small></span>
    </button>
  {/if}
{/snippet}

{#if groups.length}
  <div class="sharpen">
    {#each groups as g (g.key)}
      {@const n = g.items.filter((h) => hasHallmark(A, h)).length}
      <details>
        <summary>
          <span class="ql">{g.title}</span>
          <span class="hint">{g.hint}</span>
          <span class="tog"><span class="tl">{g.items.length} to check</span>{#if n}<span class="tk">{n} ticked</span>{/if}</span>
        </summary>
        <div class="hms">
          {#each g.items as h (h.id)}{@render card(h, g.warning)}{/each}
        </div>
      </details>
    {/each}
  </div>
{/if}

<style>
  .sharpen { display: grid; gap: 10px; }
  details { border: 2px solid var(--rule); border-radius: 14px; padding: 4px 16px; background: var(--bg); }
  details[open] { padding-bottom: 16px; }
  summary { list-style: none; cursor: pointer; padding: 10px 0 0; }
  summary::-webkit-details-marker { display: none; }
  .ql { display: block; font-weight: 700; font-size: 17px; line-height: 1.3; }
  .hint { display: block; font-size: 14px; color: var(--mute); margin-top: 2px; }
  .tog { display: inline-flex; align-items: center; gap: 10px; min-height: 44px; font-weight: 700; font-size: 14px; }
  .tl { text-decoration: underline; text-underline-offset: 3px; }
  .tog::before { content: ''; width: 7px; height: 7px; border: solid var(--ink); border-width: 0 2.5px 2.5px 0; transform: translateY(-2px) rotate(45deg); transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1); }
  details[open] > summary .tog::before { transform: translateY(2px) rotate(-135deg); }
  summary:hover .tl { text-decoration-thickness: 2px; }
  .tk { padding: 2px 10px; border-radius: 999px; background: var(--ink); color: var(--bg); font-size: 13px; }

  .hms { display: grid; gap: 8px; margin-top: 4px; }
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
  .opts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
  .opt { min-height: 44px; padding: 6px 14px; border: 2px solid var(--rule); border-radius: 12px; background: var(--bg); font-weight: 600; font-size: 14px; text-align: left; line-height: 1.3; }
  .opt:hover { border-color: var(--mute); }
  .opt[aria-pressed='true'] { border-color: var(--ink); background: var(--ink); color: var(--bg); }
</style>
