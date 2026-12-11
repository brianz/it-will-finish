import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sketch } from './sketch';
import { presetAnswers, toggled } from './fit';

test('order fulfillment sketch has saga, waits, handlers and a business ID', () => {
  const s = sketch(presetAnswers('order'), 'order');
  for (const part of [
    'class OrderFulfillment:', 'except ActivityError:', 'for step in reversed(undo):',
    'await workflow.wait_condition(lambda: self.event_received)', 'except asyncio.TimeoutError:',
    'await workflow.sleep(timedelta(days=30))', '@workflow.signal', '@workflow.query',
    '@workflow.update', '@change.validator', 'id=f"order-{job.id}"',
  ]) assert.ok(s.includes(part), part);
});

test('saga body is indented one level inside try', () => {
  const lines = sketch(presetAnswers('order'), 'order').split('\n');
  const t = lines.findIndex((l) => l === '        try:');
  assert.ok(t > 0);
  assert.ok(lines[t + 1].startsWith('            # Register each undo first'));
  assert.ok(lines[t + 2].startsWith('            undo.append('));
});

test('standalone activity sketch starts from the client with a business ID', () => {
  const s = sketch(presetAnswers('email'), 'email');
  assert.ok(s.includes('client.start_activity('));
  assert.ok(s.includes('id=f"send-welcome-email:{user_id}"'));
  assert.ok(s.includes('client.get_activity_handle('));
  assert.ok(!s.includes('@workflow.defn'));
});

test('no sketch for not-Temporal or unanswered', () => {
  assert.equal(sketch(presetAnswers('clicks'), 'clicks'), '');
  assert.equal(sketch({ on: [] }, null), '');
});

test('split route implies the costly-progress hallmark but adds no handlers', () => {
  const s = sketch({ background: 'yes', finish: 'yes', middle: 'no', retry: 'no', on: [] }, null);
  assert.ok(s.includes('class MyWorkflow:'));
  assert.ok(!s.includes('@workflow.signal'));
});

test('flip via b2 adds the external-event wait', () => {
  const a = presetAnswers('email');
  a.on = toggled(a.on, 'b2');
  assert.ok(sketch(a, null).includes('self.event_received'));
});

test('every generated line fits the verdict panel and each call keeps its timeout', () => {
  for (const k of ['order', 'agent', 'recon', 'email', 'quote'] as const) {
    const s = sketch(presetAnswers(k), k);
    for (const l of s.split('\n')) assert.ok(l.length <= 72, `${k}: ${l.length} chars: ${l}`);
    if (k === 'email' || k === 'quote') continue;
    const calls = s.match(/execute_activity\(/g)?.length ?? 0;
    assert.equal(s.match(/start_to_close_timeout=MIN\)/g)?.length, calls, k);
    assert.ok(s.includes('MIN = timedelta(minutes=1)'), k);
  }
});
