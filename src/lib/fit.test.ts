import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PRESET_KEYS, destinations, isSync, presetAnswers, exampleName, outcome, route, verdict, reasons, changes, chips, warnings, hallmarkCount,
  pathRows, toggled, effective, summary, isBlank, sanitize, encodeAnswers, decodeAnswers, restoreSaved,
  currentStep, previousStep, benefits, answersBefore, isValidStep, answerStep, stepNumber, QUESTIONS, stepsOnPath, isDecided,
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
  a.background = 'no';
  assert.equal(outcome(a), 'none');
  assert.equal(verdict(a, 'none').label, 'You don’t need Temporal for this');
  a.background = 'yes';
  assert.equal(outcome(a), 'pending');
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
  assert.equal(verdict(a, 'wf').label, 'Use a Workflow');
  assert.match(verdict(a, 'wf').short, /middle after all/);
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
  assert.deepEqual(rows.map((r) => r.exitOn), [false, false, false, true, false]);
  const split: FitAnswers = { background: 'yes', finish: 'yes', middle: 'no', retry: 'no', on: [] };
  assert.equal(pathRows(split, outcome(split))[4].exitOn, true);
  assert.equal(pathRows(split, outcome(split))[4].label, 'Workflow');
  const sync: FitAnswers = { background: 'no', on: [] };
  assert.deepEqual(pathRows(sync, outcome(sync)).map((r) => r.exitOn), [true, false, false, false, false]);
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
  assert.match(s, /\nWhy:\n- It can happen in the background/);
  assert.match(s, /What you’ll use: Durable execution, Activities, Schedules\.$/);
  const none = summary(presetAnswers('clicks'), 'none');
  assert.match(none, /\nWhat to use instead:\n- The caller’s own retry/);
  assert.match(none, /\nWhat would change the answer:\n- /);
  assert.doesNotMatch(none, /What you’ll use/);
});

test('share links round-trip and drop anything unknown', () => {
  for (const k of PRESET_KEYS) assert.deepEqual(decodeAnswers(encodeAnswers(presetAnswers(k))), presetAnswers(k), k);
  assert.equal(encodeAnswers({ background: 'yes', finish: 'yes', on: ['w1'] }), 'yy--.w1');
  assert.deepEqual(decodeAnswers('yyn-.s1.zz.s1'), { background: 'yes', finish: 'yes', middle: 'no', on: ['s1'] });
  // Links from before the background question: three letters, and anyone who answered said yes to it.
  assert.deepEqual(decodeAnswers('yn-.s1'), { background: 'yes', finish: 'yes', middle: 'no', on: ['s1'] });
  assert.deepEqual(decodeAnswers('n--'), { background: 'yes', finish: 'no', on: [] });
  assert.equal(decodeAnswers('maybe'), null);
  assert.equal(decodeAnswers(''), null);
});

test('sanitize keeps only known answers', () => {
  assert.equal(sanitize(null), null);
  assert.equal(sanitize('x'), null);
  assert.deepEqual(sanitize({ finish: 'yes', middle: 'perhaps', on: ['w1', 3, 'nope'] }), { background: 'yes', finish: 'yes', on: ['w1'] });
  assert.deepEqual(sanitize({ background: 'no', on: [] }), { background: 'no', on: [] });
  assert.ok(isBlank({ on: [] }));
  assert.ok(!isBlank({ on: ['x1'] }));
});

test('saved answers restore, and old example-only saves are dropped', () => {
  const mine = { background: 'yes', finish: 'yes', middle: 'no', on: ['s1'] };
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

test('the flow walks one question at a time and ends on the verdict', () => {
  let a: FitAnswers = { on: [] };
  assert.equal(currentStep(a), 'background');
  assert.equal(currentStep(answerStep(a, 'background', 'no')), 'verdict');
  a = answerStep(a, 'background', 'yes');
  assert.equal(currentStep(a), 'finish');
  a = answerStep(a, 'finish', 'yes');
  assert.equal(currentStep(a), 'middle');
  a = answerStep(a, 'middle', 'no');
  assert.equal(currentStep(a), 'retry');
  assert.equal(stepNumber(a, 'retry'), 4);
  a = answerStep(a, 'retry', 'yes');
  assert.equal(currentStep(a), 'verdict');
  assert.equal(outcome(a), 'sa');
  const bg: FitAnswers = { background: 'yes', on: [] };
  assert.equal(currentStep(answerStep(bg, 'finish', 'no')), 'verdict');
  assert.equal(currentStep(answerStep(answerStep(bg, 'finish', 'yes'), 'middle', 'yes')), 'verdict');
});

test('changing an earlier answer clears the later ones but keeps ticks', () => {
  const a: FitAnswers = { background: 'yes', finish: 'yes', middle: 'no', retry: 'yes', on: ['s1', 'x1'] };
  const b = answerStep(a, 'finish', 'yes');
  assert.deepEqual(b, { background: 'yes', finish: 'yes', on: ['s1', 'x1'] });
  assert.equal(currentStep(b), 'middle');
  assert.equal(a.middle, 'no', 'does not mutate');
});

test('back steps through the path, and only steps on the path are valid', () => {
  const sa: FitAnswers = { background: 'yes', finish: 'yes', middle: 'no', retry: 'yes', on: [] };
  assert.deepEqual(stepsOnPath(sa), ['background', 'finish', 'middle', 'retry']);
  assert.equal(previousStep(sa, 'verdict'), 'retry');
  assert.equal(previousStep(sa, 'middle'), 'finish');
  assert.equal(previousStep(sa, 'background'), null);
  const none: FitAnswers = { background: 'yes', finish: 'no', on: [] };
  assert.equal(previousStep(none, 'verdict'), 'finish');
  assert.ok(isValidStep(none, 'verdict'));
  assert.ok(!isValidStep(none, 'middle'));
  assert.ok(!isValidStep({ on: [] }, 'verdict'));
  assert.ok(!isValidStep({ on: [] }, 'nonsense'));
  assert.ok(isDecided(none) && !isDecided({ background: 'yes', finish: 'yes', on: [] }));
});

test('every question is short and has a worked example for each answer', () => {
  for (const q of Object.values(QUESTIONS)) {
    assert.ok(q.title.length <= 56, q.title);
    assert.deepEqual(q.options.map(([v]) => v), ['yes', 'no']);
    for (const x of [q.examples.yes, q.examples.no]) {
      assert.ok(x.title && x.caption, q.title);
      assert.ok(x.steps.length >= 2 && x.steps.length <= 5, x.title);
      for (const [label] of x.steps) assert.ok(label.length <= 22, label);
    }
  }
});

test('the route map rings the question on screen', () => {
  const a: FitAnswers = { background: 'yes', finish: 'yes', on: [] };
  assert.deepEqual(pathRows(a, outcome(a)).map((r) => r.current), [false, false, true, false, false]);
  assert.deepEqual(pathRows(a, outcome(a), 'finish').map((r) => r.current), [false, true, false, false, false]);
});

test('every verdict has a one-sentence version, and each outcome three or four big ideas', () => {
  for (const k of PRESET_KEYS) {
    const a = presetAnswers(k);
    const v = verdict(a, outcome(a));
    assert.ok(v.short.length > 0 && v.short.length <= 110, `${k}: ${v.short}`);
    const b = benefits(outcome(a));
    assert.ok(b.length >= 3 && b.length <= 4, k);
    for (const x of b) assert.ok(x.line.length <= 100, x.title);
  }
});

test('big ideas link only to chapters that exist, and the alternatives to Temporal link nowhere', () => {
  const ids = ['durable', 'activities', 'standalone', 'timers', 'signals', 'humans', 'updates', 'saga', 'later', 'route'];
  for (const o of ['wf', 'sa'] as const) for (const b of benefits(o)) assert.ok(b.href && ids.includes(b.href.slice(1)), b.title);
  for (const b of benefits('none')) assert.equal(b.href, undefined);
});

test('going back rewinds the route map to the question on screen', () => {
  const a: FitAnswers = { background: 'yes', finish: 'yes', middle: 'no', retry: 'yes', on: ['s1'] };
  const first = answersBefore(a, 'background');
  assert.deepEqual(first, { on: ['s1'] });
  const rows = pathRows(first, outcome(first), 'background');
  assert.deepEqual(rows.map((r) => [r.current, r.at, r.down, r.exitOn]), [
    [true, false, false, false], [false, false, false, false], [false, false, false, false], [false, false, false, false], [false, false, false, false],
  ]);
  assert.deepEqual(answersBefore(a, 'retry'), { background: 'yes', finish: 'yes', middle: 'no', on: ['s1'] });
  assert.equal(answersBefore(a, 'verdict'), a);
  assert.equal(a.retry, 'yes', 'does not mutate');
});

test('the destinations narrow as the reader answers', () => {
  assert.deepEqual(destinations({ on: [] }), { none: 'open', wf: 'open', sa: 'open' });
  assert.deepEqual(destinations({ background: 'yes', on: [] }), { none: 'open', wf: 'open', sa: 'open' });
  assert.deepEqual(destinations({ background: 'yes', finish: 'yes', on: [] }), { none: 'out', wf: 'open', sa: 'open' });
  assert.deepEqual(destinations({ background: 'no', on: [] }), { none: 'here', wf: 'out', sa: 'out' });
  assert.deepEqual(destinations(presetAnswers('order')), { none: 'out', wf: 'here', sa: 'out' });
  assert.deepEqual(destinations(presetAnswers('email')), { none: 'out', wf: 'out', sa: 'here' });
});

test('a caller who needs the answer in the same request is told to keep it there', () => {
  const a = presetAnswers('auto');
  assert.ok(isSync(a));
  assert.equal(outcome(a), 'none');
  assert.equal(benefits('none', a)[0].title, 'Keep it in the request');
  assert.match(changes('none', a)[0], /answer can come later/);
  assert.ok(!isSync(presetAnswers('clicks')));
  assert.equal(benefits('none', presetAnswers('clicks'))[0].title, 'The caller’s own retry');
});
