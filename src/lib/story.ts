// The hero's three-step story, driven by how far the reader has scrolled through the pinned hero.
// p runs from 0 (hero top at the top of the screen) to 1 (the hero is about to unpin).
//   step 0: the Workflows line draws
//   step 1: the Durable execution line draws
//   step 2: both bend into the Temporal trunk, and a train runs to "Guaranteed to finish"

export interface StoryState {
  /** How much of the Workflows line's lead-in is drawn, 0 to 1. */
  wf: number;
  /** How much of the Durable execution line's lead-in is drawn. */
  de: number;
  /** How much of the shared trunk is drawn. */
  merge: number;
  /** How far the train has run along the trunk. */
  train: number;
  /** The paragraph and indicator station that is current: 0, 1 or 2. */
  active: 0 | 1 | 2;
}

/** Where each step starts and ends, as fractions of the pinned scroll. */
export const STEPS = {
  wf: [0.06, 0.34],
  de: [0.36, 0.62],
  merge: [0.64, 0.78],
  train: [0.74, 0.92],
} as const;

/** Where the indicator's buttons scroll to: the middle of each step, and just past the end for the last. */
export const STEP_AT = [0.22, 0.5, 0.94] as const;

const seg = (p: number, [a, b]: readonly [number, number]) => (p <= a ? 0 : p >= b ? 1 : (p - a) / (b - a));

/**
 * A phone has no train run, so its map would finish at STEPS.merge[1] and leave the rest of the pin doing
 * nothing. Compact mode stretches the steps so the map finishes at COMPACT_END instead.
 */
export const COMPACT_END = 0.95;
const compactScale = STEPS.merge[1] / COMPACT_END;

export function storyState(p: number, compact = false): StoryState {
  const raw = Number.isFinite(p) ? Math.min(1, Math.max(0, p)) : 1;
  const q = compact ? raw * compactScale : raw;
  return {
    wf: seg(q, STEPS.wf),
    de: seg(q, STEPS.de),
    merge: seg(q, STEPS.merge),
    train: seg(q, STEPS.train),
    active: q < STEPS.de[0] ? 0 : q < STEPS.merge[0] ? 1 : 2,
  };
}

/** The scroll progress that shows step i: the inverse of the compact stretch, capped at the end of the pin. */
export function stepAt(i: 0 | 1 | 2, compact = false): number {
  return compact ? Math.min(1, STEP_AT[i] / compactScale) : STEP_AT[i];
}

/** The finished picture: what the server renders and what reduced motion shows. */
export const FINISHED: StoryState = storyState(1);
