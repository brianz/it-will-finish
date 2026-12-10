<script lang="ts">
  // The hero picture: a "Workflows" line and a "Durable execution" line merging into one Temporal trunk.
  // Drawn at real pixel size from the box's measured width and height, so labels stay 14px on any screen.
  let w = $state(0);
  let h = $state(0);

  const g = 8; // half the gap between the two trunk tracks
  const pw1 = 118; // pill widths, sized for the labels below
  const pw2 = 180;

  const L = $derived.by(() => {
    const narrow = w < 600;
    const p = narrow ? 16 : Math.max(28, w * 0.05);
    const y1 = h * 0.24;
    const y2 = h * 0.76;
    const ym = h * 0.5;
    const mid = Math.max(p + pw2 + 90, w * 0.3);
    const xa = narrow ? p + pw2 + 22 : mid + 95;
    const b1 = ym - g - y1;
    const b2 = y2 - (ym + g);
    const xm = xa + Math.max(b1, b2);
    const xi = narrow ? w - 58 : xm + (w - xm) * 0.32;
    return { narrow, p, y1, y2, ym, mid, xa, b1, b2, xi, xe: w - p - 14 };
  });
</script>

<div class="hfig" bind:clientWidth={w} bind:clientHeight={h}>
  {#if w > 0 && h > 0}
    <svg role="img" aria-label="Two transit lines, Workflows and Durable execution, merge into one shared line labelled Temporal: durable workflows, which runs on to a station labelled Guaranteed to finish.">
      <path class="lw" d={`M0 ${L.y1}H${L.xa}L${L.xa + L.b1} ${L.ym - g}H${w}`} />
      <path class="lw-in" d={`M0 ${L.y1}H${L.xa}L${L.xa + L.b1} ${L.ym - g}H${w}`} />
      <path class="ld" d={`M0 ${L.y2}H${L.xa}L${L.xa + L.b2} ${L.ym + g}H${w}`} />
      {#if !L.narrow}
        <circle class="sta" cx={L.mid} cy={L.y1} r="10" />
        <text x={L.mid} y={L.y1 - 26} text-anchor="middle">Steps, branches, waits</text>
        <circle class="sta" cx={L.mid} cy={L.y2} r="10" />
        <text x={L.mid} y={L.y2 + 38} text-anchor="middle">Survives crashes and restarts</text>
        <rect class="ix" x={L.xe - 12} y={L.ym - g - 12} width="24" height={2 * g + 24} rx="12" />
        <text x={w - L.p} y={L.ym - g - 26} text-anchor="end">Guaranteed to finish</text>
      {/if}
      <g class="pill wf">
        <rect x={L.p} y={L.y1 - 17} width={pw1} height="34" rx="17" />
        <text x={L.p + pw1 / 2} y={L.y1 + 5} text-anchor="middle">Workflows</text>
      </g>
      <g class="pill de">
        <rect x={L.p} y={L.y2 - 17} width={pw2} height="34" rx="17" />
        <text x={L.p + pw2 / 2} y={L.y2 + 5} text-anchor="middle">Durable execution</text>
      </g>
      <rect class="ix" x={L.xi - 18} y={L.ym - g - 18} width="36" height={2 * g + 36} rx="18" />
      <text class="big" x={L.narrow ? w - L.p : L.xi} y={L.ym + g + 46} text-anchor={L.narrow ? 'end' : 'middle'}>Temporal</text>
      <text x={L.narrow ? w - L.p : L.xi} y={L.ym + g + 67} text-anchor={L.narrow ? 'end' : 'middle'}>durable workflows</text>
    </svg>
  {/if}
</div>

<style>
  .hfig { position: relative; height: 310px; margin: clamp(20px, 3vw, 36px) 0 8px; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  path { fill: none; stroke-width: 12; stroke-linejoin: round; }
  /* Workflows is an outlined ink line: the idea people already draw, not yet durable. Blue is reserved for signals. */
  .lw { stroke: var(--ink); }
  .lw-in { stroke: var(--bg); stroke-width: 5; }
  .ld { stroke: var(--ink); }
  .sta, .ix { fill: var(--bg); stroke: var(--ink); stroke-width: 5; }
  text { font: 600 14px Figtree, sans-serif; fill: var(--ink); paint-order: stroke; stroke: var(--bg); stroke-width: 4px; }
  text.big { font-size: 22px; font-weight: 800; }
  .pill rect { stroke: none; }
  .pill.wf rect { fill: var(--bg); stroke: var(--ink); stroke-width: 3.5; }
  .pill.de rect { fill: var(--ink); }
  .pill text { font-weight: 700; font-size: 15px; stroke: none; fill: var(--ink); }
  .pill.de text { fill: var(--bg); }
  @media (max-width: 600px) {
    .hfig { height: 250px; }
  }
</style>
