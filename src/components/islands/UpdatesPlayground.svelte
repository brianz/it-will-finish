<script lang="ts">
  // Talk to a running workflow: a query reads, a signal pushes data in, an update changes
  // state and answers back, and its validator rejects changes once the courier has the parcel.
  type Kind = 'Query' | 'Signal' | 'Update';
  type Entry = { kind: Kind; call: string; reply: string; effect: string };

  const COLOUR: Record<Kind, string> = { Query: 'var(--green)', Signal: 'var(--blue)', Update: 'var(--green)' };
  const START = { status: 'Waiting for courier', address: '88 Pine St', note: 'None', events: 14, picked: false };
  const firstQuery: Entry = { kind: 'Query', call: 'get_status()', reply: '"Waiting for courier"', effect: 'Read-only. Not written to history.' };

  let order = $state({ ...START });
  let feed = $state<Entry[]>([firstQuery]);

  const facts = $derived([
    ['Workflow', 'order-1042'],
    ['Status', order.status],
    ['Ship to', order.address],
    ['Gift note', order.note],
    ['History', `events: ${order.events}`],
  ]);

  function push(e: Entry) {
    feed = [e, ...feed].slice(0, 4);
  }

  function query() {
    push({ kind: 'Query', call: 'get_status()', reply: `"${order.status}"`, effect: 'Read-only. Not written to history.' });
  }
  function signal() {
    order.note = 'Happy birthday!';
    order.events += 1;
    push({ kind: 'Signal', call: 'add_gift_note(…)', reply: 'no reply, by design', effect: '+1 event: WorkflowExecutionSignaled' });
  }
  function update() {
    if (order.picked) {
      push({ kind: 'Update', call: 'change_address("12 Elm St")', reply: 'rejected: "Already picked up"', effect: 'The validator said no, so nothing was written to history.' });
      return;
    }
    order.address = '12 Elm St';
    order.events += 2;
    push({ kind: 'Update', call: 'change_address("12 Elm St")', reply: '"Address changed. Arrives Friday."', effect: '+2 events: UpdateAccepted, UpdateCompleted' });
  }
  function pickUp() {
    if (order.picked) return;
    order.picked = true;
    order.status = 'Picked up, on its way';
    order.events += 1;
    push({ kind: 'Signal', call: 'courier_picked_up()', reply: 'no reply', effect: '+1 event. Now try changing the address again.' });
  }
  function reset() {
    order = { ...START };
    feed = [firstQuery];
  }
</script>

<div class="panel">
  <dl class="card">
    {#each facts as [term, value] (term)}<dt>{term}</dt><dd>{value}</dd>{/each}
  </dl>
  <div class="calls">
    <button type="button" class="call" onclick={query}><span class="chip ol" style:--c={COLOUR.Query}>Query</span><code>get_status()</code></button>
    <button type="button" class="call" onclick={signal}><span class="chip" style:--c={COLOUR.Signal}>Signal</span><code>add_gift_note("Happy birthday!")</code></button>
    <button type="button" class="call" onclick={update}><span class="chip" style:--c={COLOUR.Update}>Update</span><code>change_address("12 Elm St")</code></button>
  </div>
  <div class="ctl tight">
    <button type="button" class="btn" disabled={order.picked} onclick={pickUp}>Courier picks it up</button>
    <button type="button" class="btn" onclick={reset}>Reset</button>
  </div>
  <ol class="feed" aria-live="polite">
    {#each feed as e, i (i)}
      <li>
        <span class="chip mini" class:ol={e.kind === 'Query'} style:--c={COLOUR[e.kind]}>{e.kind}</span>
        <code>{e.call}</code> → {e.reply}
        <span class="fx">{e.effect}</span>
      </li>
    {/each}
  </ol>
</div>

<style>
  .card { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 6px 16px; font-size: 15px; margin: 0 0 16px; }
  dt { color: var(--mute); font-weight: 600; }
  dd { margin: 0; font-weight: 700; }
  .calls { display: grid; gap: 8px; margin-bottom: 12px; }
  .call { display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 6px 12px; border-radius: 12px; border: 2px solid var(--rule); background: var(--bg); text-align: left; font-weight: 600; }
  .call:hover { border-color: var(--mute); }
  .call .chip { min-height: 28px; font-size: 13px; padding: 2px 10px; }
  .call code { font-size: 13px; }
  .tight { margin: 0; }
  .feed { list-style: none; margin: 14px 0 0; padding: 0; display: grid; gap: 8px; }
  .feed li { background: var(--bg); border-radius: 12px; padding: 10px 12px; font-size: 14px; line-height: 1.4; }
  .feed code { font-size: 13px; }
  .mini { min-height: 24px; font-size: 13px; padding: 1px 9px; }
  .fx { color: var(--mute); display: block; }
</style>
