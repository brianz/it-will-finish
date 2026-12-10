<script lang="ts">
  // A three-lane sequence diagram: Workflow, Your API, Courier. Rows light up in order.
  // "Later" shows the usual callback; "early" shows a signal that arrives before the workflow waits.
  import { inview } from '../../lib/inview';
  import { reducedMotion, wait } from '../../lib/motion';

  type Kind = 'a' | 's' | 'h';
  type Row = { from: 0 | 1 | 2; to: 0 | 1 | 2; label: string; caption: string; kind: Kind; prose?: boolean; dashed?: boolean };
  type Mode = 'late' | 'early';

  const X = [16.667, 50, 83.333];
  const ROWS: Record<string, Row> = {
    req: { from: 0, to: 2, label: 'request_pickup()', caption: 'ActivityTaskScheduled', kind: 'a' },
    ack: { from: 2, to: 0, label: '“We’ll call your webhook”', caption: 'ActivityTaskCompleted', kind: 'a', prose: true, dashed: true },
    wait: { from: 0, to: 0, label: 'waits for picked_up', caption: 'No worker is busy while it waits', kind: 's', prose: true },
    hook: { from: 2, to: 1, label: 'POST /webhooks/courier', caption: 'Hours later', kind: 'h' },
    sig: { from: 1, to: 0, label: 'signal courier_picked_up', caption: 'WorkflowExecutionSignaled', kind: 's' },
    go: { from: 0, to: 0, label: 'resumes', caption: 'send_tracking_email() runs next', kind: 'h', prose: true },
    hookEarly: { from: 2, to: 1, label: 'POST /webhooks/courier', caption: 'Seconds later, before the wait', kind: 'h' },
    sigEarly: { from: 1, to: 0, label: 'signal courier_picked_up', caption: 'Recorded in history; the flag is set', kind: 's' },
    waitEarly: { from: 0, to: 0, label: 'checks picked_up', caption: 'Already true: passes straight through', kind: 's', prose: true },
  };
  const ORDER: Record<Mode, string[]> = {
    late: ['req', 'ack', 'wait', 'hook', 'sig', 'go'],
    early: ['req', 'ack', 'hookEarly', 'sigEarly', 'waitEarly', 'go'],
  };
  const OUTCOME: Record<Mode, string> = {
    late: 'The workflow parked on a condition for hours without holding a worker, then woke the moment the signal landed.',
    early: 'The callback beat the workflow to it. The signal was recorded anyway, so when the workflow reached its wait, the flag was already set.',
  };

  let mode = $state<Mode>('late');
  let shown = $state(0);
  let done = $state(false);
  let gen = 0;

  const rows = $derived(ORDER[mode].map((id) => ROWS[id]));

  /** Inline position for a row's label and caption: anchored to whichever end has room. */
  function anchor(r: Row): string {
    if (r.from === r.to) return `left:calc(${X[r.from]}% + 18px)`;
    const lo = Math.min(X[r.from], X[r.to]);
    const hi = Math.max(X[r.from], X[r.to]);
    return Math.min(r.from, r.to) === 0 ? `left:${lo}%` : `right:${100 - hi}%`;
  }

  async function play(m: Mode) {
    const g = ++gen;
    mode = m;
    shown = 0;
    done = false;
    for (let i = 0; i < ORDER[m].length; i++) {
      await wait(reducedMotion() ? 120 : 800); // six rows: 4.8s, under WCAG 2.2.2's five
      if (g !== gen) return;
      shown = i + 1;
    }
    done = true;
  }
</script>

<div class="panel" use:inview={() => play('late')}>
  <div class="ctl">
    <button type="button" class="btn" class:pri={mode === 'late'} aria-pressed={mode === 'late' ? 'true' : 'false'} onclick={() => play('late')}>Play: callback comes later</button>
    <button type="button" class="btn" class:pri={mode === 'early'} aria-pressed={mode === 'early' ? 'true' : 'false'} onclick={() => play('early')}>Play: callback comes early</button>
  </div>
  <div class="seq">
    <div class="heads"><span>Workflow</span><span>Your API</span><span>Courier</span></div>
    {#each X as x (x)}<span class="life" style:left={`${x}%`}></span>{/each}
    {#each rows as r, i (i)}
      <div class="row" class:ka={r.kind === 'a'} class:ks={r.kind === 's'} class:kh={r.kind === 'h'} class:on={i < shown}>
        {#if r.from === r.to}
          <span class="loop" style:left={`${X[r.from]}%`}></span>
        {:else}
          <span
            class="bar"
            class:r={X[r.to] > X[r.from]}
            class:l={X[r.to] < X[r.from]}
            class:dash={r.dashed}
            style:left={`${Math.min(X[r.from], X[r.to])}%`}
            style:width={`${Math.abs(X[r.to] - X[r.from])}%`}
          ></span>
        {/if}
        <span class="lab" class:p={r.prose} style={anchor(r)}>{r.label}</span>
        <span class="ev" style={anchor(r)}>{r.caption}</span>
      </div>
    {/each}
  </div>
  <p class="say" aria-live="polite">{done ? OUTCOME[mode] : ''}</p>
</div>

<style>
  .seq { position: relative; padding-top: 40px; margin-top: 6px; }
  .heads { position: absolute; top: 0; left: 0; right: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); text-align: center; font-weight: 800; font-size: 15px; }
  .life { position: absolute; top: 34px; bottom: 0; width: 2px; margin-left: -1px; background: var(--rule); }
  /* A row not reached yet is drawn like unridden track: Rule-grey arrow, muted (still readable) text. */
  .row { position: relative; height: 74px; color: var(--rule); transition: color 0.35s; }
  .row.on.ka { color: var(--red-text); }
  .row.on.ks { color: var(--blue); }
  .row.on.kh { color: var(--ink); }
  .bar { position: absolute; top: 30px; height: 4px; background: currentColor; border-radius: 3px; }
  .bar.dash { background: none; border-top: 4px dashed currentColor; height: 0; }
  .bar::after { content: ''; position: absolute; top: -8px; border: 10px solid transparent; }
  .bar.dash::after { top: -12px; }
  .bar.r::after { right: -14px; border-left-color: currentColor; }
  .bar.l::after { left: -14px; border-right-color: currentColor; }
  .lab { position: absolute; top: 4px; font: 600 13px/1.3 'JetBrains Mono', ui-monospace, monospace; white-space: nowrap; color: var(--mute); transition: color 0.35s; }
  .row.on .lab { color: var(--ink); }
  .lab.p { font-family: Figtree, sans-serif; font-size: 14px; }
  .ev { position: absolute; top: 40px; font-size: 13px; color: var(--mute); white-space: nowrap; }
  .loop { position: absolute; top: 21px; width: 22px; height: 22px; margin-left: -11px; border-radius: 50%; border: 4px solid currentColor; background: var(--panel); }
</style>
