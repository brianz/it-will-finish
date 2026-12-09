// A tiny Python highlighter. It only knows what the page needs: comments,
// strings (including f-strings), decorators and a short list of keywords.
// Output is HTML with <span class="c|s|d|k">; styles live in global.css.

const KEYWORDS = [
  'from', 'import', 'with', 'as', 'class', 'def', 'async', 'await', 'return', 'if', 'elif', 'else',
  'try', 'except', 'raise', 'for', 'in', 'lambda', 'not', 'is', 'None', 'True', 'False', 'and', 'or',
];

const SOURCE =
  String.raw`(#[^\n]*)|(f?"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(@[\w.]+)|\b(` + KEYWORDS.join('|') + String.raw`)\b`;

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ENTITIES[c] ?? c);
}

export function highlight(src: string): string {
  const re = new RegExp(SOURCE, 'g');
  let out = '';
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    out += escapeHtml(src.slice(last, m.index));
    const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'd' : 'k';
    out += `<span class="${cls}">${escapeHtml(m[0])}</span>`;
    last = re.lastIndex;
  }
  return out + escapeHtml(src.slice(last));
}
