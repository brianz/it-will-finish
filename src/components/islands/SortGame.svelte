<script lang="ts">
  // "Workflow code or activity?" Sort each line from Sam's order.
  type Kind = 'w' | 'a';
  const LINES: [string, Kind, string][] = [
    ['if order.total > 1000:', 'w', 'A decision on data the workflow already has. Same input, same answer on every replay.'],
    ['stripe.PaymentIntent.create(amount=total)', 'a', 'A network call that can time out or fail halfway. As an activity it’s retried for you and its result is recorded.'],
    ['for item in order.items:', 'w', 'Looping over data you already have is deterministic. Workflow code.'],
    ['db.execute("UPDATE stock SET ...")', 'a', 'Databases are the outside world: they can be down, slow, or changed by someone else between runs.'],
    ['reply = llm.chat(prompt)', 'a', 'About as non-deterministic as it gets: the same prompt rarely gives the same answer twice.'],
    ['total = sum(i.price for i in order.items)', 'w', 'Pure arithmetic on inputs. Workflow code.'],
    ['send_email(order.email, receipt)', 'a', 'A side effect in someone’s inbox. Activity, ideally with an idempotency key.'],
    ['open("/tmp/label.pdf").read()', 'a', 'Files differ between machines, and workers come and go. File I/O goes in an activity.'],
  ];
  const CHOICES: [Kind, string][] = [
    ['w', 'Workflow'],
    ['a', 'Activity'],
  ];

  // The first line is answered as an example.
  let picks = $state<Record<number, Kind>>({ 0: 'w' });
  const answered = $derived(Object.keys(picks).length);
  const right = $derived(Object.entries(picks).filter(([i, k]) => LINES[Number(i)][1] === k).length);
</script>

<p class="score">
  {#if answered === LINES.length}
    <b>{right} of {LINES.length} right.</b> Rule of thumb: if it leaves the process, it’s an activity.
  {:else}
    {answered} of {LINES.length} sorted, {right} right so far.
  {/if}
</p>
<ol class="sort">
  {#each LINES as [code, kind, why], i (i)}
    {@const pick = picks[i]}
    <li class:ok={pick && pick === kind} class:no={pick && pick !== kind}>
      <div class="row">
        <code>{code}</code>
        <div class="pick">
          {#each CHOICES as [value, label] (value)}
            <button type="button" aria-pressed={pick === value ? 'true' : 'false'} onclick={() => (picks[i] = value)}>{label}</button>
          {/each}
        </div>
      </div>
      {#if pick}<p class="why"><b>{pick === kind ? 'Right.' : 'Not quite.'}</b> {why}</p>{/if}
    </li>
  {/each}
</ol>
<button type="button" class="btn again" onclick={() => (picks = { 0: 'w' })}>Start over</button>

<style>
  .score { font-size: 14px; margin: 8px 0 0; color: var(--mute); }
  .score b { color: var(--ink); }
  .sort { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 10px; }
  /* The result is the whole card's edge plus the words Right / Not quite, never a side stripe. */
  .sort li { background: var(--panel); border-radius: 14px; padding: 12px 14px; border: 2px solid transparent; }
  .sort li.ok { border-color: var(--green); }
  .sort li.no { border-color: var(--red); }
  /* Buttons always sit under the code, so they don't jump between rows of different lengths. */
  .row { display: grid; gap: 8px; justify-items: start; }
  .row code { font-size: 13.5px; font-weight: 600; }
  .pick { display: flex; gap: 6px; }
  .pick button { min-height: 44px; padding: 8px 14px; border-radius: 12px; border: 2px solid var(--rule); background: var(--bg); font-weight: 700; font-size: 14px; }
  .pick button[aria-pressed='true'] { background: var(--ink); color: var(--bg); border-color: var(--ink); }
  .why { font-size: 14px; margin: 8px 0 0; color: var(--mute); }
  .why b { color: var(--ink); }
  .again { margin-top: 12px; }
</style>
