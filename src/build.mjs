import { mkdir, writeFile, cp, rm } from 'node:fs/promises';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { articles as demo } from './content.mjs';
import { escapeHtml as e, safeUrl, renderMarkdown } from '../public/format.js';

if (existsSync('.env.local')) {
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_ANON_KEY;
  process.loadEnvFile('.env.local');
}
const out = path.resolve('dist');
const site = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
if (!/^https?:\/\/[^/]+/.test(site)) throw Error('SITE_URL harus berupa URL HTTP(S).');
const api = process.env.SUPABASE_URL?.replace(/\/$/, '');
const key = process.env.SUPABASE_ANON_KEY;
const adsClient = process.env.ADSENSE_CLIENT || '';
const adsSlot = process.env.ADSENSE_SLOT || '';
if ((adsClient || adsSlot) && (!/^ca-pub-\d+$/.test(adsClient) || !/^\d+$/.test(adsSlot))) throw Error('Konfigurasi AdSense tidak valid.');
if (!!api !== !!key) throw Error('Isi kedua variabel Supabase untuk build.');
let articles = demo;
if (api && key) {
  const res = await fetch(`${api}/rest/v1/articles?status=eq.published&select=*&order=published_at.desc`, {
    headers: { apikey: key, ...(key.startsWith('eyJ') ? {Authorization: `Bearer ${key}`} : {}) }
  });
  if (!res.ok) throw Error(`Supabase: ${res.status} ${await res.text()}`);
  articles = (await res.json()).map(a => ({
    slug:a.slug, title:a.title, category:a.category, excerpt:a.excerpt, body:a.body,
    date:a.published_at?.slice(0,10), image:a.image_url, featured:a.featured,
    affiliate:a.affiliate_url, video:a.video_url
  }));
}
articles = articles.filter(a => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.slug));
const categorySlug = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'lainnya';
const categories = [...new Map(articles.map(a => [categorySlug(a.category), a.category])).entries()];
const articlePath = a => `/artikel/${a.slug}/`;
const date = d => d ? new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(d)) : '';
const img = a => safeUrl(a.image) || '/assets/feature.svg';
const card = a => `<article class="card"><a class="card-image" href="${articlePath(a)}"><img src="${e(img(a))}" alt="" loading="lazy"></a><div class="card-content"><span class="tag">${e(a.category)}</span><h3><a href="${articlePath(a)}">${e(a.title)}</a></h3><p>${e(a.excerpt)}</p><span class="meta">${e(date(a.date))}</span></div></article>`;
const nav = categories.slice(0,4).map(([slug,name]) => `<a href="/kategori/${slug}/">${e(name)}</a>`).join('');
function page({title, description, route, body, schema, admin=false}) {
  const json = schema ? `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script>` : '';
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(title)} | Ruang Tulis</title><meta name="description" content="${e(description)}">${admin ? '<meta name="robots" content="noindex,nofollow">' : `<link rel="canonical" href="${e(site+route)}"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(description)}"><meta property="og:url" content="${e(site+route)}"><meta property="og:type" content="${schema ? 'article':'website'}">`}<link rel="stylesheet" href="/assets/style.css">${json}</head><body>
  <header class="site-header"><div class="header-inner"><a class="brand" href="/"><span class="brand-mark">R</span> Ruang Tulis</a><nav aria-label="Navigasi utama"><a href="/">Beranda</a>${nav}</nav><a class="search-link" href="/#cari" aria-label="Cari artikel">Cari <span aria-hidden="true">⌕</span></a></div></header>
  <main>${body}</main><footer><div class="footer-inner"><a class="brand" href="/">Ruang Tulis</a><span>Catatan, panduan, dan ide untuk pembaca.</span><a href="/admin/">Admin</a></div></footer>
  <script src="/config.js"></script>${admin ? '<script type="module" src="/admin.js"></script>' : '<script type="module" src="/site.js"></script>'}</body></html>`;
}
async function write(route, html) {
  const dir = path.join(out, ...route.split('/').filter(Boolean));
  await mkdir(dir,{recursive:true}); await writeFile(path.join(dir,'index.html'),html);
}
await rm(out,{recursive:true,force:true});
await cp(path.resolve('public'),out,{recursive:true});
if (api && key) await writeFile(path.join(out,'config.js'), `window.BLOG_CONFIG = ${JSON.stringify({supabaseUrl:api,supabaseAnonKey:key})};\n`);
const featured = articles.find(a => a.featured) || articles[0];
const rest = articles.filter(a => a !== featured);
const hero = featured ? `<section class="hero"><div class="hero-copy"><span class="eyebrow">ARTIKEL PILIHAN</span><h1>${e(featured.title)}</h1><p>${e(featured.excerpt)}</p><a class="button" href="${articlePath(featured)}">Baca artikel <span>→</span></a></div><a class="hero-art" href="${articlePath(featured)}"><img src="${e(img(featured))}" alt=""></a></section>` : '<h1>Ruang Tulis</h1><p>Belum ada artikel terbit.</p>';
const searchData = articles.map(a => ({title:a.title,slug:a.slug,category:a.category}));
await write('/',page({title:'Blog dan Panduan',description:'Baca panduan, ide, dan tulisan terbaru di Ruang Tulis.',route:'/',body:`<div class="container">${hero}<section class="section" id="cari"><div class="section-head"><div><span class="eyebrow">JELAJAHI BLOG</span><h2>Artikel terbaru</h2></div><label class="search-box"><span class="sr-only">Cari artikel</span><input id="search" type="search" placeholder="Cari artikel…"></label></div><div id="search-results" aria-live="polite" hidden></div><div class="grid" id="article-grid">${rest.map(card).join('') || '<p>Belum ada artikel lainnya.</p>'}</div></section></div><script type="application/json" id="search-data">${JSON.stringify(searchData).replace(/</g,'\\u003c')}</script>`}));
for (const [slug,name] of categories) {
  await write(`/kategori/${slug}/`,page({title:name,description:`Artikel kategori ${name} di Ruang Tulis.`,route:`/kategori/${slug}/`,body:`<div class="container section"><span class="eyebrow">KATEGORI</span><h1>${e(name)}</h1><div class="grid">${articles.filter(a=>categorySlug(a.category)===slug).map(card).join('')}</div></div>`}));
}
for (const a of articles) {
  const video = safeUrl(a.video);
  let embed = '';
  if (video) {
    const u = new URL(video, site);
    if (u.protocol === 'https:' && ['muse.ai','www.muse.ai','skiv.ai','www.skiv.ai'].includes(u.hostname) && u.pathname.startsWith('/embed/')) {
      embed = `<iframe class="video-embed" src="${e(u.href)}" title="Video artikel" loading="lazy" allow="fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    }
  }
  const affiliate = safeUrl(a.affiliate);
  const ad = adsClient ? `<div class="ad"><small>Iklan</small><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsClient}" crossorigin="anonymous"></script><ins class="adsbygoogle" style="display:block" data-ad-client="${adsClient}" data-ad-slot="${adsSlot}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>` : '';
  const body = `<article class="reading"><a class="back" href="/kategori/${categorySlug(a.category)}/">← ${e(a.category)}</a><span class="eyebrow">${e(a.category)}</span><h1>${e(a.title)}</h1><p class="lead">${e(a.excerpt)}</p><p class="meta">${e(date(a.date))}</p><img class="article-cover" src="${e(img(a))}" alt=""><div class="prose">${renderMarkdown(a.body)}${ad}${embed || (video ? `<p><a href="${e(video)}" target="_blank" rel="noopener noreferrer">Tonton video →</a></p>` : '')}${affiliate ? `<p><a href="${e(affiliate)}" target="_blank" rel="sponsored noopener noreferrer">Lihat rekomendasi →</a></p><small>Tautan afiliasi dapat menghasilkan komisi.</small>` : ''}</div></article>`;
  await write(articlePath(a),page({title:a.title,description:a.excerpt,route:articlePath(a),body,schema:{'@context':'https://schema.org','@type':'BlogPosting',headline:a.title,description:a.excerpt,datePublished:a.date,image:new URL(img(a),site).href,mainEntityOfPage:site+articlePath(a)}}));
}
const { readFile } = await import('node:fs/promises');
await write('/admin/',page({title:'Admin',description:'Kelola artikel.',route:'/admin/',admin:true,body:await readFile('src/admin.html','utf8')}));
const routes = ['/', ...categories.map(([s])=>`/kategori/${s}/`), ...articles.map(articlePath)];
await writeFile(path.join(out,'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map(r=>`<url><loc>${e(site+r)}</loc></url>`).join('')}</urlset>`);
await writeFile(path.join(out,'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${site}/sitemap.xml\n`);
console.log(`Built ${articles.length} articles in dist/`);
