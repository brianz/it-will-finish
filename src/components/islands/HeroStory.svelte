<script lang="ts">
  // The hero: the page's thesis told as a transit map in three steps.
  // On a tall enough screen without reduced motion (html.story, set before first paint by Hero.astro), the
  // hero pins under the nav and scrolling draws the map: the Workflows line, then the Durable execution line,
  // then both merge into the Temporal trunk and a train runs to "Guaranteed to finish". Otherwise, and on the
  // server, it renders the finished picture. What draws when is storyState() in src/lib/story.ts.
  import { onMount } from 'svelte';
  import { storyState, stepAt, FINISHED, type StoryState } from '../../lib/story';

  // The fit check has its own page, under the site's base path.
  const fitUrl = `${import.meta.env.BASE_URL.replace(/\/?$/, '/')}fit/`;

  let w = $state(0);
  let h = $state(0);
  let st: StoryState = $state(FINISHED);
  let story = $state(false);
  let header: HTMLElement;
  let stage: HTMLElement;
  // Measured on load and resize, never during a scroll frame.
  let top = 0;
  let dist = 1;
  let raf = 0;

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
    const xe = w - p - 14;
    // The train runs from the interchange into the end station, and disappears beneath it on arrival.
    const t0 = xi + 34;
    const t1 = xe;
    return { narrow, p, y1, y2, ym, mid, xa, b1, b2, xi, xe, t0, t1 };
  });

  // Each line is split where it starts to bend, so its lead-in and its share of the trunk draw separately.
  const P = $derived({
    wfLead: `M0 ${L.y1}H${L.xa}`,
    wfTrunk: `M${L.xa} ${L.y1}L${L.xa + L.b1} ${L.ym - g}H${w}`,
    deLead: `M0 ${L.y2}H${L.xa}`,
    deTrunk: `M${L.xa} ${L.y2}L${L.xa + L.b2} ${L.ym + g}H${w}`,
  });

  const off = (f: number) => (1 - f).toFixed(4);
  const tx = $derived(L.t0 + (L.t1 - L.t0) * st.train);

  const beats = [
    {
      title: 'Workflows',
      mark: 'ol',
      text: 'Everyone already draws these: do this, then that, wait for approval, try again if it fails. Teams usually build them out of queues, cron jobs, status columns and retry loops.',
    },
    {
      title: 'Durable execution',
      mark: 'de',
      text: 'The part most people haven’t heard of. Your code’s progress is recorded step by step, so if the process dies, another one picks up exactly where it stopped. Nothing repeats, nothing is skipped.',
    },
    {
      title: 'Temporal is both',
      mark: 'both',
      text: 'Write the workflow as ordinary code. Temporal makes every line of it durable, so the job runs to the end, whether that takes two seconds or two months.',
    },
  ] as const;

  // How far along the step track the fill has run: the first half while Workflows draws, the second while
  // Durable execution draws, so it reaches each station as that step begins.
  const tf = $derived((st.wf + st.de) / 2);

  function measure() {
    if (!header || !stage) return;
    // p is 0 when the stage first sticks (header top at the nav's bottom edge) and 1 when it lets go.
    top = header.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(stage).top) || 0);
    dist = Math.max(1, header.offsetHeight - stage.offsetHeight);
    paint();
  }

  function paint() {
    raf = 0;
    st = story ? storyState((window.scrollY - top) / dist, L.narrow) : FINISHED;
  }

  function schedule() {
    if (!raf) raf = requestAnimationFrame(paint);
  }

  function goTo(i: 0 | 1 | 2) {
    window.scrollTo({ top: top + stepAt(i, L.narrow) * dist, behavior: 'smooth' });
  }

  onMount(() => {
    const root = document.documentElement;
    const sync = () => {
      story = root.classList.contains('story');
      // Let the pinned layout apply before measuring it.
      requestAnimationFrame(measure);
    };
    const mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', measure);
    sync();
    return () => {
      mo.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', measure);
    };
  });

  $effect(() => () => cancelAnimationFrame(raf));
</script>

<header class="hero" id="top" bind:this={header}>
  <div class="stage" bind:this={stage}>
    <div class="hin htop">
      <h1>It will finish.</h1>
      <div>
        <p class="lede">
          Temporal runs durable workflows. If nobody needs the answer right this second, and the work has to get done, it’s a Temporal job.
        </p>
        <div class="cta"><a class="btn pri" href={fitUrl}>Check if your job fits</a><a class="btn" href="#durable">Take the tour</a></div>
      </div>
    </div>

    <div class="hfig" bind:clientWidth={w} bind:clientHeight={h}>
      {#if w > 0 && h > 0}
        <svg
          role="img"
          aria-label="Two transit lines, Workflows and Durable execution, merge into one shared line labelled Temporal: durable workflows, which runs on to a station labelled Guaranteed to finish."
        >
          <!-- The whole route, pale, so the reader can see where the story is going. -->
          <path class="ghost" d={P.wfLead} /><path class="ghost" d={P.wfTrunk} />
          <path class="ghost" d={P.deLead} /><path class="ghost" d={P.deTrunk} />

          <path class="lw" pathLength="1" stroke-dashoffset={off(st.wf)} d={P.wfLead} />
          <path class="lw-in" pathLength="1" stroke-dashoffset={off(st.wf)} d={P.wfLead} />
          <path class="lw" pathLength="1" stroke-dashoffset={off(st.merge)} d={P.wfTrunk} />
          <path class="lw-in" pathLength="1" stroke-dashoffset={off(st.merge)} d={P.wfTrunk} />
          <path class="ld" pathLength="1" stroke-dashoffset={off(st.de)} d={P.deLead} />
          <path class="ld" pathLength="1" stroke-dashoffset={off(st.merge)} d={P.deTrunk} />

          {#if !L.narrow}
            <g class="lab" class:on={st.wf > 0.6}>
              <circle class="sta" cx={L.mid} cy={L.y1} r="10" />
              <text x={L.mid} y={L.y1 - 26} text-anchor="middle">Steps, branches, waits</text>
            </g>
            <g class="lab" class:on={st.de > 0.6}>
              <circle class="sta de" cx={L.mid} cy={L.y2} r="10" />
              <text x={L.mid} y={L.y2 + 38} text-anchor="middle">Survives crashes and restarts</text>
            </g>
          {/if}

          <g class="pill wf">
            <rect x={L.p} y={L.y1 - 17} width={pw1} height="34" rx="17" />
            <text x={L.p + pw1 / 2} y={L.y1 + 5} text-anchor="middle">Workflows</text>
          </g>
          <g class="pill de">
            <rect x={L.p} y={L.y2 - 17} width={pw2} height="34" rx="17" />
            <text x={L.p + pw2 / 2} y={L.y2 + 5} text-anchor="middle">Durable execution</text>
          </g>

          <rect class="ix" class:lit={st.merge >= 1} x={L.xi - 18} y={L.ym - g - 18} width="36" height={2 * g + 36} rx="18" />
          <g class="lab" class:on={st.merge > 0.6}>
            <text class="big" x={L.narrow ? w - L.p : L.xi} y={L.ym + g + 46} text-anchor={L.narrow ? 'end' : 'middle'}>Temporal</text>
            <text x={L.narrow ? w - L.p : L.xi} y={L.ym + g + 67} text-anchor={L.narrow ? 'end' : 'middle'}>durable workflows</text>
          </g>

          {#if !L.narrow}
            <!-- A phone has too little trunk for the run; the interchange lighting up is the payoff there. -->
            <g class="tr" class:on={st.train > 0 && st.train < 1} transform={`translate(${tx} ${L.ym})`}>
              <rect x="-22" y="-14" width="44" height="28" rx="14" />
              <circle cx="11" cy="0" r="4" />
            </g>
            <!-- The terminal is drawn over the train: it pulls in beneath it, and the station lights up. -->
            <rect class="ix end" class:lit={st.train >= 1} x={L.xe - 12} y={L.ym - g - 12} width="24" height={2 * g + 24} rx="12" />
            <g class="lab" class:on={st.train >= 1}>
              <text x={w - L.p} y={L.ym - g - 26} text-anchor="end">Guaranteed to finish</text>
            </g>
          {/if}
        </svg>
      {/if}
    </div>

    <!-- The three steps. Pinned, the headings become stations on a track that fills as you scroll, and only the
         current step's paragraph shows (the others stay in the page for screen readers). Unpinned, all three
         sit side by side. -->
    <div class="hin three" style={`--tf:${tf.toFixed(4)}`}>
      {#each beats as b, i}
        <div class="beat" class:on={st.active === i} class:reached={st.active >= i}>
          <h2>
            {#if story}
              <button class:hint={i === 0 && st.wf === 0} aria-current={st.active === i ? 'step' : undefined} onclick={() => goTo(i as 0 | 1 | 2)}>
                <i class:ol={b.mark === 'ol'} class:de={b.mark === 'de'} class:both={b.mark === 'both'}></i><span>{b.title}</span>
              </button>
            {:else}
              <i class:ol={b.mark === 'ol'} class:de={b.mark === 'de'} class:both={b.mark === 'both'}></i>{b.title}
            {/if}
          </h2>
          <p>{b.text}</p>
        </div>
      {/each}
      <!-- On a phone the track shows dots only, so the current step's name is repeated here, large. -->
      {#if story}<div class="now" aria-hidden="true">{beats[st.active].title}</div>{/if}
    </div>
  </div>
</header>

<style>
  /* Always Space Black with Off White text and brand UV, whatever the reader's theme. Redefining the tokens here
     restyles everything inside (buttons, the map, focus rings); color-scheme picks the dark side of the rest. */
  .hero {
    --bg: var(--space);
    --ink: var(--offwhite);
    --uv: var(--uv-brand);
    --on-line: var(--offwhite);
    color-scheme: dark;
    background: var(--bg);
    color: var(--ink);
  }
  .stage { padding: clamp(36px, 5vw, 72px) 0 clamp(36px, 5vw, 64px); }
  .hin { padding: 0 var(--g); max-width: calc(1240px + 2 * var(--g)); }
  h1 { font-size: clamp(44px, 7vw, 80px); letter-spacing: -0.035em; margin-bottom: 18px; }
  .lede { font-size: clamp(18px, 2vw, 21px); max-width: 44ch; margin-bottom: 22px; }
  @media (min-width: 900px) {
    .htop { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 40px; align-items: end; }
    h1 { margin-bottom: 0; }
    .lede { margin-bottom: 18px; }
  }

  .hfig { position: relative; height: 310px; margin: clamp(20px, 3vw, 36px) 0 8px; }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  path { fill: none; stroke-width: 12; stroke-linejoin: round; stroke-dasharray: 1 1; }
  path.ghost { stroke: var(--rule); stroke-dasharray: none; }
  /* Workflows is an outlined line: the idea people already draw, not yet durable. Durable execution is Temporal's UV. */
  .lw { stroke: var(--ink); }
  .lw-in { stroke: var(--bg); stroke-width: 5; }
  .ld { stroke: var(--uv); }
  .sta, .ix { fill: var(--bg); stroke: var(--ink); stroke-width: 5; transition: fill 0.3s; }
  .sta.de { stroke: var(--uv); }
  .ix.lit { fill: var(--uv); }
  text { font: 600 14px Figtree, sans-serif; fill: var(--ink); paint-order: stroke; stroke: var(--bg); stroke-width: 4px; }
  text.big { font-size: 22px; font-weight: 800; }
  .pill rect { stroke: none; }
  .pill.wf rect { fill: var(--bg); stroke: var(--ink); stroke-width: 3.5; }
  .pill.de rect { fill: var(--uv); }
  .pill text { font-weight: 700; font-size: 15px; stroke: none; fill: var(--ink); }
  /* Labels leave faster than they arrive. */
  .lab { opacity: 0; transition: opacity 0.2s; }
  .lab.on { opacity: 1; transition: opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
  .tr { opacity: 0; transition: opacity 0.2s; }
  .tr.on { opacity: 1; }
  .tr rect { fill: var(--uv); stroke: var(--ink); stroke-width: 3; }
  .tr circle { fill: var(--ink); }

  .three { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(20px, 3vw, 40px); }
  .three h2 { font-size: 22px; margin-bottom: 8px; display: flex; align-items: center; gap: 10px; transition: color 0.3s; }
  .three h2 i { width: 18px; height: 18px; border-radius: 50%; border: 5px solid var(--ink); flex: none; }
  .three h2 i.ol { border-style: double; border-width: 6px; }
  .three h2 i.de { border-color: var(--uv); }
  .three h2 i.both { border-color: var(--ink); background: var(--uv); }
  .three p { margin: 0; transition: color 0.3s; }
  @media (max-width: 980px) {
    .three { grid-template-columns: minmax(0, 1fr); }
  }

  /* The pinned story. The header is taller than the screen by --pin; the stage sticks under the nav meanwhile. */
  :global(html.story) .hero { --pin: 150svh; height: calc(100svh - var(--nav-h, 57px) + var(--pin)); }
  :global(html.story) .stage { position: sticky; top: var(--nav-h, 57px); height: calc(100svh - var(--nav-h, 57px)); display: flex; flex-direction: column; padding: clamp(20px, 4vh, 56px) 0 clamp(12px, 2.5vh, 28px); }
  :global(html.story) .hfig { flex: 1 1 auto; height: auto; min-height: 200px; max-height: 380px; }
  /* The step track. The headings are stations; the line between them fills in UV as the story moves.
     --dc is the stations' centre line, --gp the column gap. */
  :global(html.story) .three { --gp: clamp(16px, 3vw, 40px); --dc: 23px; position: relative; gap: 0 var(--gp); grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-areas: 'h0 h1 h2' 'text text text'; }
  :global(html.story) .three::before, :global(html.story) .three::after { content: ''; position: absolute; top: var(--dc); left: calc(var(--g) + 10px); height: 6px; margin-top: -3px; border-radius: 3px; width: calc(2 * (100% - 2 * var(--g) - 2 * var(--gp)) / 3 + 2 * var(--gp)); }
  :global(html.story) .three::before { background: var(--rule); }
  :global(html.story) .three::after { background: var(--uv); transform: scaleX(var(--tf, 0)); transform-origin: left; }
  :global(html.story) .beat { display: contents; }
  :global(html.story) .beat:nth-child(1) h2 { grid-area: h0; }
  :global(html.story) .beat:nth-child(2) h2 { grid-area: h1; }
  :global(html.story) .beat:nth-child(3) h2 { grid-area: h2; }
  :global(html.story) .three h2 { position: relative; z-index: 1; margin: 0; font-size: 24px; }
  .three h2 button { display: flex; align-items: flex-start; gap: 14px; min-height: 44px; padding: 10px 0; border: 0; background: none; font: inherit; line-height: 26px; letter-spacing: inherit; text-align: left; color: var(--mute); transition: color 0.3s; }
  .three h2 button span { background: var(--bg); padding-right: 10px; }
  .beat.on h2 button { color: var(--ink); }
  .three h2 button:hover { color: var(--ink); }
  :global(html.story) .three h2 i { width: 20px; height: 20px; margin-top: 3px; border: 4px solid var(--mute); border-style: solid; background: var(--bg); transition: background-color 0.2s, border-color 0.2s; }
  :global(html.story) .beat.reached h2 i { border-color: var(--uv); background: var(--uv); }
  :global(html.story) .beat.on h2 i { outline: 3px solid var(--uv); outline-offset: 3px; }
  /* Before the first scroll, the first station pulses three times: the story starts when you scroll. */
  .three h2 button.hint i { animation: pulse 1s ease-in-out 3; }
  /* One paragraph at a time, at lede size, crossfading in a shared cell. */
  :global(html.story) .three p { grid-area: text; margin-top: clamp(8px, 1.8vh, 18px); max-width: 52ch; font-size: clamp(18px, 1.7vw, 21px); line-height: 1.5; opacity: 0; transition: opacity 0.25s cubic-bezier(0.16, 1, 0.3, 1); }
  :global(html.story) .beat.on p { opacity: 1; }
  @media (max-width: 980px) {
    :global(html.story) .hero { --pin: 110svh; }
  }
  .now { display: none; }
  /* Up to 900px three headings don't fit on one line: the track keeps its stations (44px targets, names
     kept for screen readers), and the current step's name sits under it at heading size. */
  @media (max-width: 900px) {
    :global(html.story) .three { --dc: 22px; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto; grid-template-areas: 'h0 h1 h2' 'now now now' 'text text text'; }
    :global(html.story) .three::before, :global(html.story) .three::after { left: calc(var(--g) + 8px); width: calc(100% - 2 * var(--g) - 44px); }
    .three h2 button { min-width: 44px; padding: 14px 0; }
    .three h2 button span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    :global(html.story) .three h2 i { width: 16px; height: 16px; margin-top: 0; }
    :global(html.story) .now { display: block; grid-area: now; margin: 4px 0 0; font-size: 22px; font-weight: 800; line-height: 1.1; letter-spacing: -0.02em; opacity: 1; }
    :global(html.story) .three p { margin-top: 8px; }
  }
  @media (max-width: 600px) {
    :global(html.story) .three p { font-size: 17px; }
  }
</style>
