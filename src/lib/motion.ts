/**
 * Waits `ms` milliseconds. With `paused`, only unpaused time counts: the check runs every 50ms,
 * so a demo the reader paused holds its place (WCAG 2.2.2).
 */
export async function wait(ms: number, paused?: () => boolean): Promise<void> {
  if (!paused) return new Promise((resolve) => setTimeout(resolve, ms));
  let left = ms;
  while (left > 0) {
    const t = performance.now();
    await new Promise((resolve) => setTimeout(resolve, Math.min(50, left)));
    if (!paused()) left -= performance.now() - t;
  }
}

/** True when the viewer asked for less motion. Safe to call during SSR. */
export function reducedMotion(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
