import { test } from 'node:test';
import assert from 'node:assert/strict';
import { railState, trainLine, BLEND, type Stop } from './rail';

// Three chapters stacked from y=1000: 1000-2000, 2000-3500, 3500-4000. Stations 80px below each top.
const stops: Stop[] = [
  { top: 1000, height: 1000, station: 1080 },
  { top: 2000, height: 1500, station: 2080 },
  { top: 3500, height: 500, station: 3580 },
];

test('above the first chapter: hidden, nothing ridden', () => {
  const s = railState(stops, 400);
  assert.equal(s.visible, false);
  assert.equal(s.index, 0);
  assert.deepEqual(s.fills, [0, 0, 0]);
  assert.deepEqual(s.passed, [false, false, false]);
  assert.equal(s.blend, 0);
});

test('inside a chapter: earlier rails full, current partly, later empty', () => {
  const s = railState(stops, 2750);
  assert.equal(s.visible, true);
  assert.equal(s.index, 1);
  assert.deepEqual(s.fills, [1, 0.5, 0]);
  assert.deepEqual(s.passed, [true, true, false]);
  assert.equal(s.blend, 0);
});

test('a station is passed only once the train reaches it', () => {
  assert.equal(railState(stops, 2079).passed[1], false);
  assert.equal(railState(stops, 2080).passed[1], true);
});

test('the colour blends across the last BLEND pixels of a chapter', () => {
  assert.equal(railState(stops, 2000 - BLEND).blend, 0);
  assert.equal(railState(stops, 2000 - BLEND / 2).blend, 0.5);
  assert.equal(railState(stops, 1999.999).blend > 0.99, true);
  // Crossing into the next chapter starts its own count from zero.
  assert.equal(railState(stops, 2000).index, 1);
  assert.equal(railState(stops, 2000).blend, 0);
});

test('the last chapter never blends, and below it the train hides', () => {
  assert.equal(railState(stops, 3990).blend, 0);
  const s = railState(stops, 5000);
  assert.equal(s.visible, false);
  assert.equal(s.index, 2);
  assert.deepEqual(s.fills, [1, 1, 1]);
});

test('a chapter shorter than the blend zone blends over its whole height', () => {
  const short: Stop[] = [
    { top: 0, height: 100, station: 20 },
    { top: 100, height: 100, station: 120 },
  ];
  assert.equal(railState(short, 50).blend, 0.5);
});

test('no chapters: hidden, empty', () => {
  assert.deepEqual(railState([], 10), { visible: false, index: 0, fills: [], passed: [], blend: 0 });
});

test('the train stays on its line until the last stretch of scroll, then reaches the end of the rail', () => {
  // Line at 320px; the rail ends 500px down the screen when the page is fully scrolled (max scroll 10000).
  assert.equal(trainLine(320, 500, 0, 10000), 320);
  assert.equal(trainLine(320, 500, 10000 - 180, 10000), 320);
  assert.equal(trainLine(320, 500, 10000 - 90, 10000), 410);
  assert.equal(trainLine(320, 500, 10000, 10000), 500);
  // Overscroll (rubber-banding) never pushes it past the end.
  assert.equal(trainLine(320, 500, 10050, 10000), 500);
});

test('when the rail already reaches the line, the train never moves off it', () => {
  assert.equal(trainLine(320, 200, 10000, 10000), 320);
  assert.equal(trainLine(320, 320, 10000, 10000), 320);
});
