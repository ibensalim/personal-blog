import { escapeHtml as e } from './format.js';
const search = document.getElementById('search');
if (search) {
  const data = JSON.parse(document.getElementById('search-data').textContent);
  search.addEventListener('input', () => {
    const q = search.value.trim().toLowerCase();
    const result = document.getElementById('search-results');
    result.hidden = !q;
    document.getElementById('article-grid').hidden = !!q;
    const matches = data.filter(a => (a.title+' '+a.category).toLowerCase().includes(q));
    result.innerHTML = matches.length ? '<ul>'+matches.map(a=>`<li><a href="/artikel/${e(a.slug)}/">${e(a.title)}</a></li>`).join('')+'</ul>' : '<p>Artikel tidak ditemukan.</p>';
  });
}
// Count page views without storing visitor identifiers. Fail silently if unconfigured.
const cfg = window.BLOG_CONFIG || {};
if (cfg.supabaseUrl && cfg.supabaseAnonKey && location.pathname.startsWith('/artikel/')) {
  fetch(cfg.supabaseUrl.replace(/\/$/,'')+'/rest/v1/page_views',{
    method:'POST',headers:{apikey:cfg.supabaseAnonKey,...(cfg.supabaseAnonKey.startsWith('eyJ') ? {Authorization:'Bearer '+cfg.supabaseAnonKey} : {}),'Content-Type':'application/json'},
    body:JSON.stringify({path:location.pathname.slice(0,250)})
  }).catch(()=>{});
}
