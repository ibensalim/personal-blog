import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, safeUrl, renderMarkdown } from '../public/format.js';
test('escapes HTML and rejects unsafe links', () => {
  assert.equal(escapeHtml('<script>'),'&lt;script&gt;');
  assert.equal(safeUrl('javascript:alert(1)'),'');
  assert.equal(safeUrl('//evil.example'),'');
  assert.equal(safeUrl('https://example.com'),'https://example.com');
});
test('renders headings and lists without injecting HTML', () => {
  assert.equal(renderMarkdown('## Judul\n\n- Satu\n- <dua>'),'<h3>Judul</h3>\n<ul><li>Satu</li><li>&lt;dua&gt;</li></ul>');
});
