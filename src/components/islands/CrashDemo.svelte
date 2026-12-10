<script lang="ts">
  // The core demo: the same four-step order runs as a plain background job and as a
  // Temporal workflow. Crash the worker; the plain job reruns from the top (and charges
  // twice), the workflow replays its Event History and carries on.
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
  // Autoplay crashes each lane once, 45% into "Book a courier". Counted in unpaused time, so Pause holds it too.
  const autoCrash = { P: false, T: false };
  let stepMs = 1500;

  const lane = (k: Lane) => (k === 'P' ? plain : temporal);
  const mark = (k: Lane, i: number, cls: string, tag = '') => {
    lane(k)[i] = { cls, tag };
  };
  const clear = (k: Lane) => STEPS.forEach((_, i) => mark(k, i, ''));
  const hold = (ms: number) => wait(ms, () => paused);
  const workerLabel = (k: Lane) => `Worker ${WORKERS[worker[k] % 8]}${down[k] ? ' crashed' : ''}`;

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
      if (autoCrash[k] && i === 2 && left <= stepMs * 0.55) {
        autoCrash[k] = false;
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
    say.P = 'Running on worker A.';
    while (i < STEPS.length) {
      mark('P', i, 'active');
      const r = await work('P', g, i);
      if (r === 'stop') return;
      if (r === 'crash') {
        crashed++;
        mark('P', i, 'crashed', 'crashed here');
        down.P = true;
        say.P = `Worker ${WORKERS[worker.P % 8]} crashed during “${STEPS[i][0]}”. The queue retries the job from the top.`;
        await hold(1500);
        if (g !== gen) return;
        worker.P++;
        down.P = false;
        clear('P');
        if (charges) mark('P', 0, 'bad', 'charged once already');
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
    say.T = worker.T ? 'Done. Finished steps were never re-run, and Sam paid $1,200 once.' : 'Done. Now run it again and crash it.';
  }

  function start(auto: boolean) {
    const g = ++gen;
    stepMs = reducedMotion() ? 700 : 1500;
    crashFlag.P = crashFlag.T = false;
    autoCrash.P = autoCrash.T = auto;
    paused = false;
    running = true;
    started = true;
    note = auto ? 'Autoplay: we’ll crash it during “Book a courier”.' : '';
    Promise.all([runPlain(g), runTemporal(g)]).then(() => {
      if (g === gen) running = false;
    });
  }

  function crash() {
    if (!running) return;
    if (busy.P) crashFlag.P = true;
    if (busy.T) crashFlag.T = true;
  }

  onDestroy(() => {
    gen++;
  });
</script>

{#snippet laneView(title: string, k: Lane, stations: Station[])}
  <div class="lane">
    <div class="lh"><h3>{title}</h3><span class="wk" class:down={down[k]}>{workerLabel(k)}</span></div>
    <ol class="track">
      {#each STEPS as s, i (i)}
        <li class="st {stations[i].cls}"><span class="dot"></span><span class="nm">{s[0]}</span><span class="tag">{stations[i].tag}</span></li>
      {/each}
    </ol>
    <p class="say" aria-live="polite">{say[k]}</p>
  </div>
{/snippet}

<div class="demo" use:inview={() => start(true)}>
  <div>
    <div class="ctl">
      <button type="button" class="btn pri" onclick={() => start(false)}>{started ? 'Run it again' : 'Run the order'}</button>
      <button type="button" class="btn" disabled={!running} onclick={crash}>Crash the worker</button>
      <button type="button" class="btn" disabled={!running} onclick={() => (paused = !paused)}>{paused ? 'Resume' : 'Pause'}</button>
      <span class="small">{note}</span>
    </div>
    {@render laneView('Plain background job', 'P', plain)}
    {@render laneView('Temporal workflow', 'T', temporal)}
  </div>
  <div class="hist">
    <h3>Event History</h3>
    <p>Kept by the Temporal Service, not the worker. Simplified: workflow-task events hidden.</p>
    <ol class="hl" bind:this={historyEl}>
      {#if history.length === 0}<li class="empty">Run the order to see events appear.</li>{/if}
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
