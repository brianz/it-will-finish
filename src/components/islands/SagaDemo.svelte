<script lang="ts">
  // Compensation: a late, permanent failure unwinds earlier steps in reverse.
  // Undo steps are registered before each step runs, matching the code beside the demo.
  import { inview } from '../../lib/inview';
  import { reducedMotion, wait } from '../../lib/motion';

  type Station = { cls: string; tag: string };
  const STEPS: [string, string][] = [
    ['Charge the card', 'Refund the card'],
    ['Reserve the bike', 'Release the bike'],
    ['Book a courier', ''],
  ];
  const CHOICES: [number, string][] = [
    [2, 'No courier can take it'],
    [1, 'Bike is out of stock'],
    [-1, 'Everything works'],
  ];

  const fresh = (): Station[] => STEPS.map(() => ({ cls: '', tag: '' }));
  const freshUndo = (): Station[] => STEPS.map((pair) => ({ cls: pair[1] ? '' : 'blank', tag: '' }));
  let steps = $state<Station[]>(fresh());
  let undo = $state<Station[]>(freshUndo());
  let say = $state('Pick a failure to see the workflow unwind.');
  let failAt = $state<number | null>(null);
  let gen = 0;

  async function run(f: number) {
    const g = ++gen;
    const T = reducedMotion() ? 150 : 800; // the longest path is six steps: 4.8s, under WCAG 2.2.2's five
    failAt = f;
    steps = fresh();
    undo = freshUndo();
    say = 'Running…';
    for (let i = 0; i < STEPS.length; i++) {
      steps[i] = { cls: 'active', tag: '' };
      await wait(T);
      if (g !== gen) return;
      if (i === f) {
        steps[i] = { cls: 'bad', tag: 'failed for good' };
        say = `“${STEPS[i][0]}” failed with a non-retryable error. Unwinding in reverse…`;
        await wait(T);
        if (g !== gen) return;
        // Every step up to the failed one registered its undo first, so each one runs (the failed step's as a no-op).
        for (let j = Math.min(i, 1); j >= 0; j--) {
          undo[j] = { cls: 'active', tag: '' };
          await wait(T);
          if (g !== gen) return;
          undo[j] = { cls: 'ud', tag: j === i ? 'no-op' : 'done' };
          if (j < i) steps[j] = { cls: 'undone', tag: 'undone' };
        }
        say =
          f === 2
            ? 'Unwound: the bike is back on the shelf and Sam is refunded. The workflow fails cleanly, with nothing left half-done.'
            : 'Unwound: the release ran as a harmless no-op, and Sam is refunded. Nothing is left half-done.';
        return;
      }
      steps[i] = { cls: 'done', tag: '' };
    }
    say = 'All three steps succeeded, so there was nothing to undo.';
  }
</script>

<div class="panel" use:inview={() => run(2)}>
  <div class="ctl">
    {#each CHOICES as [f, label] (f)}
      <button type="button" class="btn" class:pri={failAt === f} aria-pressed={failAt === f ? 'true' : 'false'} onclick={() => run(f)}>{label}</button>
    {/each}
  </div>
  <p class="label">Steps</p>
  <ol class="track" style="--n:3">
    {#each STEPS as pair, i (i)}
      <li class="st {steps[i].cls}"><span class="dot"></span><span class="nm">{pair[0]}</span><span class="tag">{steps[i].tag}</span></li>
    {/each}
  </ol>
  <p class="label">Undo, run in reverse</p>
  <ol class="track comp" style="--n:3">
    {#each STEPS as pair, i (i)}
      <li class="st {undo[i].cls}"><span class="dot"></span><span class="nm">{pair[1] || 'none'}</span><span class="tag">{undo[i].tag}</span></li>
    {/each}
  </ol>
  <p class="say" aria-live="polite">{say}</p>
</div>

<style>
  .label { font-size: 13px; font-weight: 700; color: var(--mute); margin: 18px 0 10px; }
  .comp::before { right: 50%; background: color-mix(in srgb, var(--red) 25%, var(--rule)); }
</style>
