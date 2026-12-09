import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PRESET_KEYS, presetAnswers, outcome, route, verdict, reasons, chips, warnings, hallmarkCount,
  pathRows, toggled, effective, type FitAnswers,
} from './fit';

const expected: Record<string, string> = {
  order: 'wf', agent: 'wf', recon: 'wf', email: 'sa', quote: 'sa', clicks: 'none', auto: 'none',
};

test('every preset lands on its intended outcome', () => {
  for (const k of PRESET_KEYS) assert.equal(outcome(presetAnswers(k)), expected[k], k);
});

test('presetAnswers returns a copy, not the shared preset object', () => {
  const a = presetAnswers('order');
  a.on.push('x1');
  assert.ok(!presetAnswers('order').on.includes('x1'));
});

test('the sniff test walks the tree in order', () => {
  const a: FitAnswers = { on: [] };
  assert.equal(outcome(a), 'start');
  a.finish = 'no';
  assert.equal(outcome(a), 'none');
  a.finish = 'yes';
  assert.equal(outcome(a), 'pending');
  a.middle = 'yes';
  assert.equal(outcome(a), 'wf');
  assert.equal(route(a), 'middle');
  a.middle = 'no';
  assert.equal(outcome(a), 'pending');
  a.retry = 'no';
  assert.equal(outcome(a), 'wf');
  assert.equal(route(a), 'split');
  assert.equal(verdict(a, 'wf').label, 'Use a Workflow, in steps');
  a.retry = 'yes';
  assert.equal(outcome(a), 'sa');
});

test('a "really a workflow" check flips a Standalone Activity to a Workflow', () => {
  const a = presetAnswers('email');
  a.on = toggled(a.on, 'b4');
  assert.equal(outcome(a), 'wf');
  assert.equal(route(a), 'flip');
  assert.equal(verdict(a, 'wf').label, 'A Workflow after all');
  assert.ok(effective(a, 'w3'), 'b4 implies compensation');
  assert.ok(chips(a, 'wf').some((c) => c.label === 'Compensation'));
  assert.equal(hallmarkCount(a, 'wf'), '');
});

test('reasons, warnings and chips follow the ticks', () => {
  const a = presetAnswers('recon');
  const o = outcome(a);
  assert.ok(reasons(a, o).some(([, t]) => t.startsWith('It repeats')));
  assert.deepEqual(warnings(a, o).map((w) => w.id), ['a5']);
  assert.ok(chips(a, o).some((c) => c.label === 'Schedules'));
  assert.match(hallmarkCount(a, o), /^2 of 6 hallmarks\. Any of the first four/);
});

test('not-Temporal answers list the reasons to reach for something else', () => {
  const a = presetAnswers('clicks');
  assert.equal(reasons(a, 'none').length, 4);
  assert.equal(chips(a, 'none').length, 0);
});

test('path rows light the route actually taken', () => {
  const sa = presetAnswers('email');
  const rows = pathRows(sa, outcome(sa));
  assert.deepEqual(rows.map((r) => r.exitOn), [false, false, true, false]);
  const split: FitAnswers = { finish: 'yes', middle: 'no', retry: 'no', on: [] };
  assert.equal(pathRows(split, outcome(split))[3].exitOn, true);
  assert.equal(pathRows(split, outcome(split))[3].label, 'Workflow, in steps');
});

test('toggled adds and removes without mutating', () => {
  const list = ['a'];
  assert.deepEqual(toggled(list, 'b'), ['a', 'b']);
  assert.deepEqual(toggled(list, 'a'), []);
  assert.deepEqual(list, ['a']);
});
