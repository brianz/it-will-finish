import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PRESET_KEYS, presetAnswers, exampleName, outcome, route, verdict, reasons, changes, chips, warnings, hallmarkCount,
  pathRows, toggled, effective, summary, isBlank, sanitize, encodeAnswers, decodeAnswers, restoreSaved,
  type FitAnswers,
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
  assert.equal(hallmarkCount(a, o), '2 of 6 hallmarks.');
});

test('not-Temporal answers say what to use instead and what would change that', () => {
  const a = presetAnswers('clicks');
  assert.equal(reasons(a, 'none').length, 3, 'what to use instead');
  assert.equal(changes('none').length, 3, 'what would change the answer');
  assert.deepEqual(chips(a, 'none').map((c) => c.href), ['#durable']);
  assert.deepEqual(changes('wf'), []);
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

test('the two decisive anti-patterns question the Workflow verdict', () => {
  const a = presetAnswers('order');
  assert.equal(verdict(a, outcome(a)).caution, undefined);
  a.on = toggled(a.on, 'a1');
  assert.equal(outcome(a), 'wf', 'the outcome itself does not change');
  assert.equal(verdict(a, 'wf').label, 'Maybe a Standalone Activity');
  assert.equal(verdict(a, 'wf').caution, true);
  assert.ok(chips(a, 'wf').some((c) => c.label === 'Standalone Activities'));
  a.on = toggled(a.on, 'a3');
  assert.equal(verdict(a, 'wf').label, 'Check the fit first', 'a3 wins over a1');
  const recon = presetAnswers('recon');
  assert.equal(verdict(recon, outcome(recon)).caution, undefined, 'a5 is a warning, not a verdict change');
});

test('summary is plain text that follows the verdict', () => {
  assert.equal(summary({ on: [] }, 'start'), '');
  const recon = presetAnswers('recon');
  const s = summary(recon, outcome(recon));
  assert.match(s, /^Is it Temporal-shaped\? Use a Workflow\n/);
  assert.match(s, /\nWatch out:\n- Large files or payloads/);
  assert.match(s, /\nWhy:\n- It has to finish/);
  assert.match(s, /What you’ll use: Durable execution, Activities, Schedules\.$/);
  const none = summary(presetAnswers('clicks'), 'none');
  assert.match(none, /\nWhat to use instead:\n- The caller’s own retry/);
  assert.match(none, /\nWhat would change the answer:\n- /);
  assert.doesNotMatch(none, /What you’ll use/);
});

test('share links round-trip and drop anything unknown', () => {
  for (const k of PRESET_KEYS) assert.deepEqual(decodeAnswers(encodeAnswers(presetAnswers(k))), presetAnswers(k), k);
  assert.equal(encodeAnswers({ finish: 'yes', on: ['w1'] }), 'y--.w1');
  assert.deepEqual(decodeAnswers('yn-.s1.zz.s1'), { finish: 'yes', middle: 'no', on: ['s1'] });
  assert.equal(decodeAnswers('maybe'), null);
  assert.equal(decodeAnswers(''), null);
});

test('sanitize keeps only known answers', () => {
  assert.equal(sanitize(null), null);
  assert.equal(sanitize('x'), null);
  assert.deepEqual(sanitize({ finish: 'yes', middle: 'perhaps', on: ['w1', 3, 'nope'] }), { finish: 'yes', on: ['w1'] });
  assert.ok(isBlank({ on: [] }));
  assert.ok(!isBlank({ on: ['x1'] }));
});

test('saved answers restore, and old example-only saves are dropped', () => {
  const mine = { finish: 'yes', middle: 'no', on: ['s1'] };
  assert.deepEqual(restoreSaved({ A: mine, cur: null, stash: null }, null), { A: mine, cur: null, stash: null });
  assert.deepEqual(restoreSaved({ A: presetAnswers('email'), cur: 'email', stash: mine }, null)?.stash, mine);
  assert.equal(restoreSaved(null, { A: presetAnswers('order'), cur: 'order' }), null, 'the old default was the Order example');
  assert.deepEqual(restoreSaved(null, { A: mine, cur: null }), { A: mine, cur: null, stash: null });
  assert.equal(restoreSaved(null, null), null);
});

test('example names read mid-sentence without breaking acronyms', () => {
  assert.equal(exampleName('order'), 'order fulfillment');
  assert.equal(exampleName('agent'), 'AI agent with tools');
});
