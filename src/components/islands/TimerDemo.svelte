<script lang="ts">
  // A durable timer that keeps counting while you deploy, restart or remove every worker.
  // Renders the whole two-column block because the code on the left follows the duration picked on the right.
  import CodeView from './CodeView.svelte';
  import { inview } from '../../lib/inview';
  import { reducedMotion } from '../../lib/motion';

  type Duration = { label: string; arg: string; n: number; unit: 's' | 'd' };
  const DURATIONS: Duration[] = [
    { label: '10 seconds', arg: 'seconds=10', n: 10, unit: 's' },
    { label: '3 days', arg: 'days=3', n: 3, unit: 'd' },
    { label: '30 days', arg: 'days=30', n: 30, unit: 'd' },
    { label: '1 year', arg: 'days=365', n: 365, unit: 'd' },
  ];

  let d = $state(2);
  let progress = $state(0);
  let workers = $state(3);
  let version = $state(1);
  let restarting = $state(false);
  let fired = $state(false);
  let waiting = $state(false);
  let log = $state<{ name: string; detail: string; key?: boolean }[]>([]);
  let paused = $state(false);
  let raf = 0;
  let elapsed = 0; // unpaused milliseconds since the timer started
  let last = 0;

  const dur = $derived(DURATIONS[d]);
  const code = $derived(
    `MIN = timedelta(minutes=1)\n\n# ...inside run()\nawait workflow.execute_activity(\n    send_receipt, order, start_to_close_timeout=MIN)\n\n# One line. Nothing is running while it waits.\nawait workflow.sleep(timedelta(${dur.arg}))\n\nawait workflow.execute_activity(\n    ask_for_review, order, start_to_close_timeout=MIN)`,
  );
  const label = $derived.by(() => {
    const { n, unit } = dur;
    const text = unit === 's' ? `${Math.min(n, Math.floor(progress * n))} of ${n} seconds` : `Day ${Math.min(n, Math.floor(progress * n) + 1)} of ${n}`;
    return progress >= 1 ? `${text}: fired` : text;
  });

  const add = (name: string, detail: string, key = false) => log.push({ name, detail, key });

  function resume() {
    waiting = false;
    add('Worker 1', 'replays history, then runs ask_for_review()');
    add('Done', 'the review request goes out', true);
  }

  function frame() {
    const total = reducedMotion() ? 3000 : 9000;
    const now = performance.now();
    if (!paused) elapsed += now - last;
    last = now;
    progress = Math.min(1, elapsed / total);
    if (progress >= 1 && !fired) {
      fired = true;
      add('TimerFired', `after ${dur.label}`, true);
      if (workers) resume();
      else {
        waiting = true;
        add('Waiting', 'the next step sits on the task queue until a worker polls');
      }
    }
    if (progress < 1) raf = requestAnimationFrame(frame);
  }

  function start() {
    cancelAnimationFrame(raf);
    elapsed = 0;
    last = performance.now();
    paused = false;
    progress = 0;
    fired = false;
    waiting = false;
    log = [];
    add('TimerStarted', `fires in ${dur.label}`, true);
    raf = requestAnimationFrame(frame);
  }

  function pick(i: number) {
    d = i;
    start();
  }

  function deploy() {
    if (!workers || restarting) return;
    restarting = true;
    setTimeout(() => {
      version++;
      restarting = false;
      add('Deployed', `v${version} rolled out, every worker restarted; the timer didn’t notice`);
    }, 800);
  }

  function scale() {
    if (workers) {
      workers = 0;
      add('Scaled to zero', 'no workers at all; the timer keeps counting');
    } else {
      workers = 3;
      add('Scaled up', '3 workers polling again');
      if (waiting) resume();
    }
  }

  // $effect never runs during SSR, so cancelAnimationFrame is only touched in the browser.
  $effect(() => () => cancelAnimationFrame(raf));
</script>

<div class="two">
  <div>
    <h3>What it’s for</h3>
    <p>Trial expirations. “Remind me in three days.” SLAs and deadlines. Polling something slowly. Asking for a review a month after delivery. Retrying a whole process tomorrow morning.</p>
    <p>A sleeping workflow uses no worker compute. It can even be evicted from a worker’s memory; when the timer fires, it’s replayed from history and continues on the next line.</p>
    <CodeView {code} label="Sam’s order, after delivery" />
  </div>
  <div class="panel" use:inview={start}>
    <div class="durs pills" role="group" aria-label="Timer length">
      {#each DURATIONS as option, i (option.label)}
        <button type="button" aria-pressed={d === i ? 'true' : 'false'} onclick={() => pick(i)}>{option.label}</button>
      {/each}
    </div>
    <!-- The label is drawn twice: in ink over the empty track, and in near-black clipped to the amber fill,
         so it reads wherever the fill has reached, in both themes. -->
    <div class="tbar">
      <i style:width={`${progress * 100}%`}></i><span>{label}</span><span class="on" aria-hidden="true" style:clip-path={`inset(0 ${100 - progress * 100}% 0 0)`}>{label}</span>
    </div>
    <p class="tsv">Timer held by the Temporal Service. Compressed to a few seconds here.</p>
    <strong>Your workers</strong>
    <div class="fleet">
      {#if workers}
        {#each Array.from({ length: workers }, (_, i) => i) as i (i)}
          <div class="wb" class:rs={restarting}>Worker {i + 1}<small>code v{version}</small></div>
        {/each}
      {:else}
        <div class="none">No workers running</div>
      {/if}
    </div>
    <div class="ctl">
      <button type="button" class="btn" disabled={!workers || restarting} onclick={deploy}>Deploy new code</button>
      <button type="button" class="btn" onclick={scale}>{workers ? 'Scale to zero' : 'Scale back up'}</button>
      <button type="button" class="btn" disabled={progress >= 1} onclick={() => (paused = !paused)}>{paused ? 'Resume' : 'Pause'}</button>
      <button type="button" class="btn" onclick={start}>Restart timer</button>
    </div>
    <ol class="tlog" aria-live="polite">
      {#each log as entry, i (i)}
        <li class:k={entry.key}><b>{entry.name}</b> <span>{entry.detail}</span></li>
      {/each}
    </ol>
  </div>
</div>

<style>
  .durs { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
  .tbar { position: relative; height: 44px; border-radius: 12px; background: var(--bg); border: 2px solid var(--rule); overflow: hidden; margin: 12px 0 6px; }
  .tbar i { position: absolute; inset: 0 auto 0 0; background: var(--amber); }
  .tbar span { position: absolute; inset: 0; display: flex; align-items: center; padding: 0 14px; font-weight: 700; font-size: 15px; color: var(--ink); }
  .tbar span.on { color: var(--on-amber); }
  .tsv { font-size: 14px; color: var(--mute); margin: 0 0 16px; }
  .fleet { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin: 8px 0 12px; min-height: 64px; }
  .wb { border: 2px solid var(--ink); border-radius: 12px; padding: 8px 10px; font-weight: 700; font-size: 14px; line-height: 1.25; transition: opacity 0.3s; }
  .wb small { display: block; font-weight: 600; color: var(--mute); font-size: 13px; }
  .wb.rs { opacity: 0.3; }
  .none { grid-column: 1 / -1; border: 2px dashed var(--rule); border-radius: 12px; display: flex; align-items: center; justify-content: center; color: var(--mute); font-weight: 600; font-size: 14px; text-align: center; padding: 8px; }
  .tlog { list-style: none; margin: 12px 0 0; padding: 0; font: 13px/1.45 'JetBrains Mono', ui-monospace, monospace; display: grid; gap: 4px; }
  .tlog b { font-weight: 600; }
  .tlog span { color: var(--mute); font-family: Figtree, sans-serif; }
  .tlog li.k b { color: var(--amber-text); }
</style>
