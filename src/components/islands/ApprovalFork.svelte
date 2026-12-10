<script lang="ts">
  // Human in the loop: a reviewer's signal races a 48-hour timer. Whichever wins picks the branch.
  import { inview } from '../../lib/inview';

  type Path = 'approve' | 'reject' | 'timeout';
  const OUTCOMES: Record<Path, string> = {
    approve: 'Approved. The signal set self.decision, wait_condition returned, and the order moves on to charging the card. WorkflowExecutionSignaled is in the history.',
    reject: 'Rejected. Same signal, different value: the workflow emails Sam about the cancellation and ends.',
    timeout: 'Nobody decided in time. The 48-hour timer won the race, asyncio.TimeoutError was raised, and the workflow paged the team lead. It keeps waiting for a decision, now with more people watching.',
  };

  let w = $state(0);
  let h = $state(0);
  let path = $state<Path | null>(null);
  let left = $state(1); // share of the 48 hours still left
  let paused = $state(false);
  let raf = 0;
  let elapsed = 0; // unpaused milliseconds since the review started
  let last = 0;

  const F = $derived.by(() => {
    const narrow = w < 520;
    const p = narrow ? 8 : 16;
    const ym = h / 2;
    const yt = h * (narrow ? 0.3 : 0.17);
    const yb = h * (narrow ? 0.7 : 0.83);
    const fx = narrow ? w * 0.3 : Math.max(p + 150, w * 0.36);
    return { narrow, p, ym, yt, yb, fx, xe: w - p - 14 };
  });
  const branch = (y: number) => `M${F.fx} ${F.ym}${y === F.ym ? '' : `L${F.fx + Math.abs(y - F.ym)} ${y}`}H${F.xe}`;
  const hoursLeft = $derived(Math.ceil(48 * left));

  function choose(p: Path) {
    if (path) return;
    path = p;
    cancelAnimationFrame(raf);
  }

  function frame() {
    // Nine seconds stand for 48 hours. Reduced motion doesn't shorten it: it's the reader's time to decide (WCAG 2.2.1).
    const now = performance.now();
    if (!paused) elapsed += now - last;
    last = now;
    left = Math.max(0, 1 - elapsed / 9000);
    if (left <= 0) choose('timeout');
    else if (!path) raf = requestAnimationFrame(frame);
  }

  function start() {
    cancelAnimationFrame(raf);
    path = null;
    left = 1;
    elapsed = 0;
    last = performance.now();
    paused = false;
    raf = requestAnimationFrame(frame);
  }

  // $effect never runs during SSR, so cancelAnimationFrame is only touched in the browser.
  $effect(() => () => cancelAnimationFrame(raf));
</script>

<div class="panel" use:inview={start}>
  <p class="lead"><strong>Sam’s bike is over $1,000, so a reviewer must approve it.</strong> If nobody decides within 48 hours, the team lead is paged.</p>
  <div class="fork" bind:clientWidth={w} bind:clientHeight={h}>
    {#if w > 0 && h > 0}
      <svg role="img" aria-label="A line splits three ways after the review station: approve, reject, or no answer and escalate.">
        <path class="main" d={`M0 ${F.ym}H${F.fx}`} />
        <path class:on={path === 'reject'} d={branch(F.ym)} />
        <path class:on={path === 'approve'} d={branch(F.yt)} />
        <path class="timeout" class:on={path === 'timeout'} d={branch(F.yb)} />
        <circle cx={F.fx} cy={F.ym} r="13" />
        {#each [F.yt, F.ym, F.yb] as y (y)}<circle cx={F.xe} cy={y} r="10" />{/each}
        <text class="m" x={F.p} y={F.ym + 34} text-anchor="start">{F.narrow ? 'Review' : 'Waiting for review'}</text>
        <text x={w - F.p} y={F.yt - 20} text-anchor="end">Approve: ship it</text>
        <text x={w - F.p} y={F.ym - 20} text-anchor="end">Reject: cancel</text>
        <text x={w - F.p} y={F.yb - 20} text-anchor="end">No answer: escalate</text>
      </svg>
    {/if}
  </div>
  <div class="cd"><i style:width={`${left * 100}%`}></i><span>{left > 0 ? `${hoursLeft} hours left to decide` : 'Deadline passed'}</span></div>
  <div class="ctl">
    <button type="button" class="btn pri" disabled={!!path} onclick={() => choose('approve')}>Approve</button>
    <button type="button" class="btn" disabled={!!path} onclick={() => choose('reject')}>Reject</button>
    <button type="button" class="btn" disabled={!!path} onclick={() => (paused = !paused)}>{paused ? 'Start the clock' : 'Stop the clock'}</button>
    <button type="button" class="btn" onclick={start}>Start over</button>
  </div>
  <p class="out" aria-live="polite">{path ? OUTCOMES[path] : 'Waiting for a reviewer. Do nothing and watch the deadline win.'}</p>
</div>

<style>
  .lead { margin-bottom: 4px; }
  .fork { position: relative; height: 280px; margin: 6px 0 4px; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  path { fill: none; stroke-width: 11; stroke-linejoin: round; stroke: var(--rule); transition: stroke 0.3s; }
  path.main, path.on { stroke: var(--blue); }
  path.timeout.on { stroke: var(--amber); }
  circle { fill: var(--bg); stroke: var(--ink); stroke-width: 5; }
  text { font: 700 14px Figtree, sans-serif; fill: var(--ink); paint-order: stroke; stroke: var(--panel); stroke-width: 4px; }
  text.m { fill: var(--mute); font-weight: 600; }
  .cd { position: relative; height: 40px; border-radius: 12px; background: var(--bg); border: 2px solid var(--rule); overflow: hidden; margin: 4px 0 12px; }
  .cd i { position: absolute; inset: 0 auto 0 0; background: color-mix(in srgb, var(--amber) 70%, var(--bg)); }
  .cd span { position: absolute; inset: 0; display: flex; align-items: center; padding: 0 14px; font-weight: 700; font-size: 15px; }
  .out { font-size: 15px; min-height: 4.4em; margin: 10px 0 0; }
</style>
