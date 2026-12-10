// The chapters, in page order. One source for the nav labels, each section's line colour,
// and the colour each rail blends into at the end of its chapter.
// uv = core concepts (Temporal's own line), red = activities, amber = timers and schedules,
// blue = signals and people, green = queries and updates.

export type LineColour = 'uv' | 'red' | 'amber' | 'blue' | 'green';

export interface Chapter {
  id: string;
  nav: string;
  colour: LineColour;
}

export const CHAPTERS: Chapter[] = [
  { id: 'fit', nav: 'Fit check', colour: 'uv' },
  { id: 'durable', nav: 'Durable', colour: 'uv' },
  { id: 'activities', nav: 'Activities', colour: 'red' },
  { id: 'standalone', nav: 'Standalone', colour: 'red' },
  { id: 'timers', nav: 'Timers', colour: 'amber' },
  { id: 'signals', nav: 'Signals', colour: 'blue' },
  { id: 'humans', nav: 'People', colour: 'blue' },
  { id: 'updates', nav: 'Updates', colour: 'green' },
  { id: 'saga', nav: 'Saga', colour: 'uv' },
  { id: 'later', nav: 'Schedules & Nexus', colour: 'amber' },
  { id: 'route', nav: 'Recap', colour: 'uv' },
];

/** The chapter with this id and the colour of the one after it (the last chapter blends into itself). */
export function chapter(id: string): Chapter & { next: LineColour } {
  const i = CHAPTERS.findIndex((c) => c.id === id);
  if (i < 0) throw new Error(`Unknown chapter id: ${id}`);
  const c = CHAPTERS[i];
  return { ...c, next: (CHAPTERS[i + 1] ?? c).colour };
}
