import { test } from 'node:test';
import assert from 'node:assert/strict';
import { storyState, stepAt, FINISHED, STEPS, STEP_AT, COMPACT_END } from './story';

test('nothing is drawn at the start, everything at the end', () => {
  assert.deepEqual(storyState(0), { wf: 0, de: 0, merge: 0, train: 0, active: 0 });
  assert.deepEqual(storyState(1), { wf: 1, de: 1, merge: 1, train: 1, active: 2 });
  assert.deepEqual(FINISHED, storyState(1));
});

test('progress outside 0..1 or not a number is clamped, and NaN shows the finished picture', () => {
  assert.deepEqual(storyState(-3), storyState(0));
  assert.deepEqual(storyState(7), storyState(1));
  assert.deepEqual(storyState(Number.NaN), FINISHED);
});

test('steps run in order: one line, then the other, then the trunk', () => {
  const mid = storyState((STEPS.wf[0] + STEPS.wf[1]) / 2);
  assert.ok(mid.wf > 0 && mid.wf < 1);
  assert.equal(mid.de, 0);
  assert.equal(mid.active, 0);
  const two = storyState((STEPS.de[0] + STEPS.de[1]) / 2);
  assert.equal(two.wf, 1);
  assert.ok(two.de > 0 && two.de < 1);
  assert.equal(two.merge, 0);
  assert.equal(two.active, 1);
  const three = storyState(STEPS.merge[1]);
  assert.equal(three.merge, 1);
  assert.equal(three.active, 2);
});

test('every value only grows as the reader scrolls down', () => {
  let prev = storyState(0);
  for (let i = 1; i <= 200; i++) {
    const s = storyState(i / 200);
    for (const k of ['wf', 'de', 'merge', 'train', 'active'] as const) assert.ok(s[k] >= prev[k], `${k} at ${i / 200}`);
    prev = s;
  }
});

test('each indicator button lands on its own step', () => {
  STEP_AT.forEach((p, i) => assert.equal(storyState(p).active, i));
});

test('compact mode (phones) finishes the map near the end of the pin, not early', () => {
  assert.ok(storyState(0.9, true).merge < 1);
  assert.equal(storyState(COMPACT_END, true).merge, 1);
  assert.equal(storyState(1, true).active, 2);
  assert.ok(storyState(STEPS.merge[1], true).merge < 1);
});

test('each indicator button lands on its own step in both modes', () => {
  for (const compact of [false, true]) ([0, 1, 2] as const).forEach((i) => assert.equal(storyState(stepAt(i, compact), compact).active, i, `${i} ${compact}`));
});
