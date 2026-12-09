<script lang="ts">
  // Highlighted code inside an island. Same markup as CodeBlock.astro, so the
  // delegated Copy handler in Base.astro works for both.
  import { highlight } from '../../lib/highlight';

  interface Props {
    code: string;
    label?: string;
  }
  let { code, label = '' }: Props = $props();
  const html = $derived(highlight(code));
</script>

<div class="cw">
  <div class="chd"><span>{label}</span><button type="button" data-copy>Copy</button></div>
  <pre class="code"><code>{@html html}</code></pre>
</div>
