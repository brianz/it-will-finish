<script lang="ts">
  // The core demo: the same four-step order runs as a plain background job and as a
  // Temporal workflow, over and over. Each run, the machine dies at a different step after the
  // charge: the plain job reruns from the top (and charges twice), the workflow replays its Event
  // History and carries on. It plays on its own; the reader can pause it or start over.
  import { onDestroy, tick } from 'svelte';
  import { inview } from '../../lib/inview';
  import { reducedMotion, wait } from '../../lib/motion';

  type Station = { cls: string; tag: string };
  type Lane = 'P' | 'T';
  type HistoryItem = { n?: number; name: string; detail?: string; step?: number; note?: boolean; flash?: boolean };

  const STEPS: [string, string, string][] = [
    ['Charge $1,200', 'charge_card', 'ch_3QxT9'],
    ['Reserve the bike', 'reserve_stock', 'bike A-114'],
    ['Book a courier', 'book_courier', 'pickup 2:30pm'],
    ['Email the receipt', 'send_receipt', 'sent'],
  ];
  const WORKERS = 'ABCDEFGH';
  const blank = (): Station[] => STEPS.map(() => ({ cls: '', tag: '' }));

  let plain = $state<Station[]>(blank());
  let temporal = $state<Station[]>(blank());
  let worker = $state({ P: 0, T: 0 });
  let down = $state({ P: false, T: false });
  let say = $state({ P: 'Waiting to start.', T: 'Waiting to start.' });
  let history = $state<HistoryItem[]>([]);
  let running = $state(false);
  let started = $state(false);
  let note = $state('');
  let paused = $state(false);
  let historyEl: HTMLOListElement | undefined = $state();

  // Engine bookkeeping: not reactive on purpose.
  let gen = 0;
  let eventId = 0;
  const crashFlag = { P: false, T: false };
  const busy = { P: false, T: false };
  // Each run crashes both lanes once, 45% into one step after the charge, cycling through these steps.
  // Counted in unpaused time, so Pause holds it too.
  const CRASH_AT = [2, 1, 3];
  const crashed = { P: false, T: false };
  let crashAt = $state(2);
  let run = $state(0);
  let stepMs = 1500;
  // The loop only starts a new run while the demo is on screen.
  let visible = true;
  let root: HTMLElement | undefined = $state();

  const lane = (k: Lane) => (k === 'P' ? plain : temporal);
  const mark = (k: Lane, i: number, cls: string, tag = '') => {
    lane(k)[i] = { cls, tag };
  };
  const clear = (k: Lane) => STEPS.forEach((_, i) => mark(k, i, ''));
  const hold = (ms: number) => wait(ms, () => paused);
  // Only Temporal has workers. The plain job is just a process the queue starts again: run 1, run 2.
  const runnerLabel = (k: Lane) =>
    k === 'P' ? `Run ${worker.P + 1}${down.P ? ' crashed' : ''}` : `Worker ${WORKERS[worker.T % 8]}${down.T ? ' crashed' : ''}`;

  async function scrollHistory() {
    await tick();
    if (historyEl) historyEl.scrollTop = historyEl.scrollHeight;
  }
  function event(name: string, detail?: string, step?: number) {
    history.push({ n: ++eventId, name, detail, step });
    scrollHistory();
  }
  function historyNote(text: string) {
    history.push({ name: text, note: true });
    scrollHistory();
  }
  function flash(step: number) {
    const item = history.find((h) => h.step === step);
    if (!item) return;
    item.flash = true;
    setTimeout(() => (item.flash = false), 700);
  }

  /** Simulated work. Resolves 'crash' if the worker is crashed mid-step, 'stop' if a new run started. */
  async function work(k: Lane, g: number, i: number): Promise<'ok' | 'crash' | 'stop'> {
    busy[k] = true;
    let left = stepMs;
    while (left > 0) {
      const t = performance.now();
      await wait(50);
      if (g !== gen) {
        busy[k] = false;
        return 'stop';
      }
      if (!crashed[k] && i === crashAt && left <= stepMs * 0.55) {
        crashed[k] = true;
        crashFlag[k] = true;
      }
      if (crashFlag[k]) {
        crashFlag[k] = false;
        busy[k] = false;
        return 'crash';
      }
      if (!paused) left -= performance.now() - t;
    }
    busy[k] = false;
    return 'ok';
  }

  async function runPlain(g: number) {
    let charges = 0;
    let crashed = 0;
    let i = 0;
    clear('P');
    worker.P = 0;
    down.P = false;
    say.P = 'Run 1 started.';
    while (i < STEPS.length) {
      mark('P', i, 'active');
      const r = await work('P', g, i);
      if (r === 'stop') return;
      if (r === 'crash') {
        crashed++;
        mark('P', i, 'crashed', 'crashed here');
        down.P = true;
        say.P = `Run ${worker.P + 1} crashed during “${STEPS[i][0]}”. The queue starts the whole job again from the top.`;
        await hold(1500);
        if (g !== gen) return;
        worker.P++;
        down.P = false;
        clear('P');
        if (charges) mark('P', 0, 'bad', 'charged once already');
        say.P = `Run ${worker.P + 1} starts the whole job again, from the charge.`;
        i = 0;
        continue;
      }
      if (i === 0) {
        charges++;
        if (charges > 1) mark('P', 0, 'bad', 'charged twice');
        else mark('P', 0, 'done');
      } else mark('P', i, 'done');
      i++;
    }
    say.P =
      charges > 1
        ? `Done, but Sam paid $${(1200 * charges).toLocaleString('en-US')}. Steps that had already finished ran again.`
        : crashed
          ? 'Done. Lucky: the crash hit before anything with side effects had finished.'
          : 'Done. No crash this time, so no harm done.';
  }

  async function runTemporal(g: number) {
    let attempt = 1;
    let i = 0;
    const scheduled: boolean[] = [];
    clear('T');
    worker.T = 0;
    down.T = false;
    say.T = 'Running on worker A.';
    history = [];
    eventId = 0;
    event('WorkflowExecutionStarted', 'order-1042');
    while (i < STEPS.length) {
      if (!scheduled[i]) {
        event('ActivityTaskScheduled', STEPS[i][1]);
        scheduled[i] = true;
      }
      mark('T', i, 'active', attempt > 1 ? `attempt ${attempt}` : '');
      const r = await work('T', g, i);
      if (r === 'stop') return;
      if (r === 'crash') {
        const lost = WORKERS[worker.T % 8];
        mark('T', i, 'crashed', 'crashed here');
        down.T = true;
        historyNote(`Worker ${lost} lost. Not an event: the activity attempt times out and is retried.`);
        say.T = `Worker ${lost} crashed. The history is safe on the Temporal Service.`;
        await hold(1000);
        if (g !== gen) return;
        worker.T++;
        down.T = false;
        say.T = `Worker ${WORKERS[worker.T % 8]} picks up the workflow and replays its history…`;
        for (let j = 0; j < i; j++) {
          mark('T', j, 'replay', 'from history');
          flash(j);
          await hold(reducedMotion() ? 150 : 420);
          if (g !== gen) return;
        }
        attempt++;
        say.T = `…skips what already finished and retries “${STEPS[i][0]}” (attempt ${attempt}).`;
        await hold(600);
        if (g !== gen) return;
        continue;
      }
      event('ActivityTaskStarted', `${STEPS[i][1]}, attempt ${attempt}`);
      event('ActivityTaskCompleted', `${STEPS[i][1]} → ${STEPS[i][2]}`, i);
      mark('T', i, 'done', attempt > 1 ? `done on attempt ${attempt}` : '');
      attempt = 1;
      i++;
    }
    event('WorkflowExecutionCompleted', '"done"');
    say.T = 'Done. Finished steps were never re-run, and Sam paid $1,200 once.';
  }

  /** Run the order again and again, crashing at a different step each time, while the demo is on screen. */
  async function loop(g: number) {
    while (g === gen) {
      crashAt = CRASH_AT[run % CRASH_AT.length];
      crashed.P = crashed.T = false;
      crashFlag.P = crashFlag.T = false;
      note = `This run, the machine dies during “${STEPS[crashAt][0]}”.`;
      await Promise.all([runPlain(g), runTemporal(g)]);
      if (g !== gen) return;
      // Time to read both outcomes, then the next run, once the demo is back on screen.
      await hold(4500);
      while (g === gen && !visible) await wait(300);
      if (g !== gen) return;
      run++;
    }
  }

  function start() {
    const g = ++gen;
    stepMs = reducedMotion() ? 700 : 1500;
    run = 0;
    paused = false;
    running = true;
    started = true;
    loop(g);
  }

  $effect(() => {
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(root);
    return () => io.disconnect();
  });

  onDestroy(() => {
    gen++;
  });
</script>

{#snippet laneView(title: string, k: Lane, stations: Station[])}
  <div class="lane">
    <div class="lh"><h3>{title}</h3><span class="wk" class:down={down[k]}>{runnerLabel(k)}</span></div>
    <ol class="track">
      {#each STEPS as s, i (i)}
        <li class="st {stations[i].cls}"><span class="dot"></span><span class="nm">{s[0]}</span><span class="tag">{stations[i].tag}</span></li>
      {/each}
    </ol>
    <p class="say" aria-live="polite">{say[k]}</p>
  </div>
{/snippet}

<div class="demo" use:inview={() => start()} bind:this={root}>
  <div>
    <div class="ctl">
      {#if started}
        <button type="button" class="btn pri" onclick={() => (paused = !paused)} aria-pressed={paused ? 'true' : 'false'}>{paused ? 'Resume' : 'Pause'}</button>
        <button type="button" class="btn" onclick={start}>Start over</button>
      {:else}
        <button type="button" class="btn pri" onclick={start}>Run the order</button>
      {/if}
      <span class="small" aria-live="polite">{note}</span>
    </div>
    {@render laneView('Plain background job', 'P', plain)}
    {@render laneView('Temporal workflow', 'T', temporal)}
  </div>
  <div class="hist">
    <h3>Event History</h3>
    <p>Kept by the Temporal Service, not the worker. Simplified: workflow-task events hidden.</p>
    <ol class="hl" bind:this={historyEl}>
      {#if history.length === 0}<li class="empty">Events appear here as the order runs.</li>{/if}
      {#each history as item, i (i)}
        {#if item.note}
          <li class="hnote">{item.name}</li>
        {:else}
          <li class:fl={item.flash}><span>{item.n}</span><span><b>{item.name}</b>{#if item.detail}<small>{item.detail}</small>{/if}</span></li>
        {/if}
      {/each}
    </ol>
  </div>
</div>

<style>
  .demo { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: 20px; max-width: 1240px; margin-top: 22px; align-items: start; }
  .lane { background: var(--panel); border-radius: 18px; padding: 18px 18px 14px; margin-bottom: 14px; }
  .lh { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 16px; }
  .lh h3 { font-size: 17px; }
  .wk { font-size: 13px; font-weight: 700; padding: 4px 11px; border-radius: 999px; border: 2px solid var(--ink); white-space: nowrap; }
  .wk.down { border-color: var(--red); color: var(--red-text); }
  .hist { background: var(--ink); color: var(--bg); border-radius: 18px; padding: 18px; }
  .hist h3 { font-size: 17px; margin-bottom: 4px; }
  .hist p { font-size: 14px; opacity: 0.75; margin-bottom: 10px; }
  .hl { list-style: none; margin: 0; padding: 0; max-height: 440px; overflow: auto; font: 13px/1.45 'JetBrains Mono', ui-monospace, monospace; }
  .hl li { display: grid; grid-template-columns: 2.2em minmax(0, 1fr); gap: 4px; padding: 5px 6px; border-radius: 6px; transition: background 0.3s; }
  .hl li b { font-weight: 600; }
  .hl li small { display: block; opacity: 0.7; font-size: 13px; }
  .hl li.hnote { color: var(--red-text-inv); font-family: Figtree, sans-serif; font-weight: 700; grid-template-columns: minmax(0, 1fr); }
  .hl li.fl { background: color-mix(in srgb, var(--amber) 55%, transparent); }
  .hl li.empty { opacity: 0.6; grid-template-columns: minmax(0, 1fr); font-family: Figtree, sans-serif; }
  @media (max-width: 1000px) {
    .demo { grid-template-columns: minmax(0, 1fr); }
  }
</style>
