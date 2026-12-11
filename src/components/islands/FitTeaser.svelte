<script lang="ts">
  // On the home page: if the reader has taken the fit check before, show their last verdict with a link back to it.
  import { onMount } from 'svelte';
  import { STORE_KEY, restoreSaved, outcome, verdict, isDecided, exampleName } from '../../lib/fit';

  interface Props {
    href: string;
  }
  let { href }: Props = $props();
  let label = $state('');
  let source = $state('');

  onMount(() => {
    let raw: unknown = null;
    try {
      raw = JSON.parse(localStorage.getItem(STORE_KEY) ?? 'null');
    } catch {
      return; // storage can be missing or blocked
    }
    const saved = restoreSaved(raw, null);
    if (!saved || !isDecided(saved.A)) return;
    label = verdict(saved.A, outcome(saved.A)).label;
    source = saved.cur ? ` (the ${exampleName(saved.cur)} example)` : '';
  });
</script>

{#if label}
  <p class="lastres">Your last result{source}: <b>{label}</b>. <a {href}>See it again</a></p>
{/if}

<style>
  .lastres { margin: 14px 0 0; font-size: 15px; }
  .lastres a { font-weight: 700; text-underline-offset: 3px; }
</style>
