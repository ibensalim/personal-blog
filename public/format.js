export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function safeUrl(value) {
  const s = String(value ?? '').trim();
  return /^(https?:\/\/[^\s]+|\/(?!\/)[^\s]*)$/i.test(s) ? s : '';
}
export function renderMarkdown(source) {
  return String(source ?? '').split(/\n\s*\n/).filter(Boolean).map(block => {
    const heading = block.match(/^(#{1,4})\s+(.+)$/s);
    if (heading) { const n = Math.min(heading[1].length + 1, 5); return `<h${n}>${escapeHtml(heading[2])}</h${n}>`; }
    if (block.split('\n').every(line => /^-\s+/.test(line))) return `<ul>${block.split('\n').map(line => `<li>${escapeHtml(line.replace(/^-\s+/, ''))}</li>`).join('')}</ul>`;
    return `<p>${escapeHtml(block).replace(/\n/g, '<br>')}</p>`;
  }).join('\n');
}
