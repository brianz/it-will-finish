<script lang="ts">
  // A flaky API under the default retry policy: 1s, 2s, 4s ... capped at 100s, no attempt limit.
  import { reducedMotion, wait } from '../../lib/motion';

  type Step = { attempt: number; ok: boolean } | { waitSeconds: number };

  let rate = $state(60);
  // Opens on a worked example so the panel is never empty.
  let steps = $state<Step[]>([{ attempt: 1, ok: false }, { waitSeconds: 1 }, { attempt: 2, ok: false }, { waitSeconds: 2 }, { attempt: 3, ok: true }]);
  let finished = $state(true);
  let example = $state(true);
  let gen = 0;

  const fmt = (t: number) => (t < 60 ? `${t}s` : `${Math.floor(t / 60)}m ${t % 60}s`);

  const summary = $derived.by(() => {
    if (!finished || !steps.length) return '';
    const last = steps[steps.length - 1];
    if (!('attempt' in last)) return '';
    const backoff = steps.reduce((sum, s) => sum + ('waitSeconds' in s ? s.waitSeconds : 0), 0);
    const text = last.ok
      ? last.attempt === 1
        ? 'Worked first time. No retry needed.'
        : `Succeeded on attempt ${last.attempt}, after ${fmt(backoff)} of backoff. The workflow saw one call and one result.`
      : `Still failing after ${last.attempt} attempts and ${fmt(backoff)}. The default policy keeps going, so set maximum_attempts or a schedule-to-close timeout when “forever” is too long.`;
    return example ? `Example run: ${text}` : text;
  });

  async function call() {
    const g = ++gen;
    const p = rate / 100;
    steps = [];
    finished = false;
    example = false;
    for (let i = 0; i < 10; i++) {
      const ok = Math.random() >= p;
      steps.push({ attempt: i + 1, ok });
      if (ok || i === 9) break;
      steps.push({ waitSeconds: Math.min(100, 2 ** i) });
      await wait(reducedMotion() ? 60 : 320);
      if (g !== gen) return;
    }
    finished = true;
  }
</script>

<div class="rng">
  <label for="rate">This API fails</label>
  <input type="range" id="rate" min="0" max="90" step="10" bind:value={rate} />
  <span class="rv">{rate}% of calls</span>
  <button type="button" class="btn pri" onclick={call}>Call it</button>
</div>
<div class="att">
  {#each steps as s, i (i)}
    {#if 'attempt' in s}
      <span class:s={s.ok} class:f={!s.ok}>Attempt {s.attempt} {s.ok ? '✓' : '✕'}</span>
    {:else}
      <span class="w">wait {fmt(s.waitSeconds)}</span>
    {/if}
  {/each}
</div>
<p class="sum" aria-live="polite">{summary}</p>

<style>
  .rng { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin: 0 0 14px; }
  .rng label { font-weight: 700; }
  input[type='range'] { accent-color: var(--red); width: min(260px, 100%); height: 44px; }
  .rv { font-weight: 700; min-width: 7.5em; }
  .att { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; min-height: 44px; }
  .att span { display: inline-flex; align-items: center; min-height: 34px; padding: 4px 11px; border-radius: 999px; font-weight: 700; font-size: 13px; white-space: nowrap; }
  .att .f { border: 2px solid var(--red); color: var(--red-text); }
  .att .s { background: var(--green); color: var(--on-line); }
  .att .w { color: var(--mute); font-weight: 600; padding: 4px 2px; }
  .sum { margin: 12px 0 18px; font-size: 15px; min-height: 1.5em; }
</style>
