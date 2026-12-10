// Where the train on the left rail is, given where the chapters sit on the page.
// Pure: the caller measures the sections (rarely) and passes the train's page y (every scroll frame).

export interface Stop {
  /** Page y of the section's top edge. */
  top: number;
  height: number;
  /** Page y of the centre of the section's station dot. */
  station: number;
}

export interface RailState {
  /** The train is drawn only while it is beside a chapter. */
  visible: boolean;
  /** The chapter the train is in (clamped to the first or last when outside). */
  index: number;
  /** How much of each chapter's rail has been ridden, 0 to 1. */
  fills: number[];
  /** Stations the train has reached. */
  passed: boolean[];
  /** How far through the colour blend at the end of the current chapter, 0 to 1. */
  blend: number;
}

/** The height of the zone at the end of each chapter where its rail blends into the next chapter's colour. */
export const BLEND = 180;

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

export function railState(stops: Stop[], y: number, blend = BLEND): RailState {
  if (stops.length === 0) return { visible: false, index: 0, fills: [], passed: [], blend: 0 };
  const first = stops[0];
  const last = stops[stops.length - 1];
  const visible = y >= first.top && y <= last.top + last.height;
  let index = 0;
  for (let i = 0; i < stops.length; i++) if (y >= stops[i].top) index = i;
  const fills = stops.map((s) => clamp01((y - s.top) / s.height));
  const passed = stops.map((s) => y >= s.station);
  const cur = stops[index];
  const zone = Math.min(blend, cur.height);
  // The last chapter blends into itself, so it never shows a blend.
  const t = index === stops.length - 1 ? 0 : clamp01((y - (cur.top + cur.height - zone)) / zone);
  return { visible, index, fills, passed, blend: t };
}

/**
 * Where the train sits on screen (viewport y). Normally a fixed line (40% of the screen), but the page can run
 * out of scroll before the end of the last chapter reaches that line. Over the last stretch of scroll the train
 * runs ahead, so that at the bottom of the page it sits at `end`, the viewport y where the rail finishes.
 * The stretch is as long as the distance it has to make up, so it catches up at twice the scroll speed.
 */
export function trainLine(line: number, end: number, scrollY: number, maxScroll: number): number {
  const gap = end - line;
  if (gap <= 0) return line;
  const remaining = Math.max(0, maxScroll - scrollY);
  const t = remaining >= gap ? 0 : 1 - remaining / gap;
  return line + gap * t;
}
