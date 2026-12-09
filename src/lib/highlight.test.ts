import { test } from 'node:test';
import assert from 'node:assert/strict';
import { highlight, escapeHtml } from './highlight';

test('escapes HTML outside tokens', () => {
  assert.equal(escapeHtml('a < b & "c"'), 'a &lt; b &amp; &quot;c&quot;');
  assert.equal(highlight('x = a < b'), 'x = a &lt; b');
});

test('marks comments, strings, decorators and keywords', () => {
  const h = highlight('@workflow.defn\nasync def run(self) -> str:  # note\n    return f"order-{id}"');
  assert.ok(h.includes('<span class="d">@workflow.defn</span>'));
  assert.ok(h.includes('<span class="k">async</span>'));
  assert.ok(h.includes('<span class="c"># note</span>'));
  assert.ok(h.includes('<span class="s">f&quot;order-{id}&quot;</span>'));
  assert.ok(h.includes('-&gt; str'));
});

test('does not treat a # inside a string as a comment', () => {
  assert.equal(highlight('"#123"'), '<span class="s">&quot;#123&quot;</span>');
});

test('keywords only match whole words', () => {
  assert.ok(!highlight('inventory').includes('class="k"'));
});
