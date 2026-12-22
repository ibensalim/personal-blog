import { escapeHtml as e, safeUrl, renderMarkdown } from './format.js';
const $ = id => document.getElementById(id);
const config = window.BLOG_CONFIG || {};
const message = s => { $('message').textContent = s; };
let db, current = null, records = [], user;
const slugify = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const fail = err => message(err?.message || String(err));
function openEditor(a = null) {
  current = a?.id || null;
  $('article-form').reset();
  for (const field of ['title','slug','category','excerpt','body']) $(field).value = a?.[field] || '';
  for (const [field,col] of [['image','image_url'],['affiliate','affiliate_url'],['video','video_url']]) $(field).value = a?.[col] || '';
  $('status').value = a?.status || 'draft';
  $('featured').checked = !!a?.featured;
  $('editor-title').textContent = a ? 'Edit artikel' : 'Artikel baru';
  $('preview-body').hidden = true;
  $('editor').hidden = false;
  $('editor').scrollIntoView({behavior:'smooth'});
}
async function load() {
  const {data,error} = await db.from('articles').select('*').order('created_at',{ascending:false});
  if (error) throw error;
  records = data;
  $('entries').innerHTML = data.length ? data.map(a => `<div class="entry"><span><strong>${e(a.title)}</strong><br><small>${e(a.status)}</small></span><span class="actions"><button class="secondary" data-edit="${e(a.id)}">Edit</button><button class="danger" data-delete="${e(a.id)}">Hapus</button></span></div>`).join('') : '<p>Belum ada artikel.</p>';
  const {data: stats,error: se} = await db.rpc('blog_view_count');
  $('stats').textContent = se ? 'Statistik belum tersedia.' : `${stats ?? 0} kunjungan halaman tercatat.`;
}
async function session() {
  const {data,error} = await db.auth.getUser();
  user = data?.user;
  if (error || !user) { $('login-panel').hidden = false; $('workspace').hidden = true; return; }
  const {data: allowed,error: ae} = await db.rpc('is_blog_admin');
  if (ae || !allowed) {
    await db.auth.signOut(); $('login-panel').hidden = false; $('workspace').hidden = true;
    throw Error('Akun ini belum terdaftar sebagai admin.');
  }
  $('login-panel').hidden = true; $('workspace').hidden = false;
  await load();
}
if (!config.supabaseUrl || !config.supabaseAnonKey) {
  message('Supabase belum dikonfigurasi. Ikuti README untuk mengaktifkan admin.');
  $('login-panel').hidden = true;
} else {
  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
  db = createClient(config.supabaseUrl,config.supabaseAnonKey);
  session().catch(fail);
  $('login-form').addEventListener('submit', async ev => {
    ev.preventDefault();
    try {
      const {error} = await db.auth.signInWithPassword({email:$('email').value,password:$('password').value});
      if (error) throw error;
      message(''); await session();
    } catch(err) { fail(err); }
  });
  $('logout').onclick = async () => { await db.auth.signOut(); location.reload(); };
  $('new').onclick = () => openEditor();
  $('cancel').onclick = () => { $('editor').hidden = true; };
  $('title').oninput = () => { if (!current && !$('slug').dataset.edited) $('slug').value = slugify($('title').value); };
  $('slug').oninput = () => { $('slug').dataset.edited = '1'; };
  $('new').onclick = () => { delete $('slug').dataset.edited; openEditor(); };
  $('preview').onclick = () => { $('preview-body').innerHTML = renderMarkdown($('body').value); $('preview-body').hidden = false; };
  $('entries').onclick = async ev => {
    const edit = ev.target.closest('[data-edit]'), del = ev.target.closest('[data-delete]');
    if (edit) openEditor(records.find(a=>a.id===edit.dataset.edit));
    if (del && confirm('Hapus artikel ini secara permanen?')) {
      try { const {error} = await db.from('articles').delete().eq('id',del.dataset.delete); if(error) throw error; message('Artikel dihapus.'); await load(); } catch(err) { fail(err); }
    }
  };
  $('article-form').onsubmit = async ev => {
    ev.preventDefault();
    try {
      let image = $('image').value.trim();
      const file = $('upload').files[0];
      if (file) {
        if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 5242880) throw Error('Gambar harus JPEG, PNG, atau WebP, maksimal 5 MB.');
        const name = crypto.randomUUID() + '.' + ({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type]);
        const {error} = await db.storage.from('blog-images').upload(name,file,{contentType:file.type});
        if (error) throw error;
        image = db.storage.from('blog-images').getPublicUrl(name).data.publicUrl;
        $('image').value = image; $('upload').value = '';
      }
      const affiliate = $('affiliate').value.trim(), video = $('video').value.trim();
      if (image && !safeUrl(image) || affiliate && !safeUrl(affiliate) || video && !safeUrl(video)) throw Error('URL tidak valid.');
      const status = $('status').value;
      const row = {slug:$('slug').value,title:$('title').value,category:$('category').value,excerpt:$('excerpt').value,body:$('body').value,image_url:image || null,affiliate_url:affiliate || null,video_url:video || null,status,featured:$('featured').checked,published_at:status === 'published' ? (records.find(a=>a.id===current)?.published_at || new Date().toISOString()) : null};
      const result = current ? await db.from('articles').update(row).eq('id',current) : await db.from('articles').insert(row);
      if (result.error) throw result.error;
      $('editor').hidden = true; message('Artikel disimpan. Jalankan build untuk memperbarui blog.'); await load();
    } catch(err) { fail(err); }
  };
}
