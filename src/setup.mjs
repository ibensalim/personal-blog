import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';

const rl = createInterface({input:stdin,output:stdout});
try {
  if (existsSync('.env.local')) {
    const answer = await rl.question('Konfigurasi sudah ada. Ganti? (y/n) ');
    if (answer.trim().toLowerCase() !== 'y') process.exitCode = 1;
  }
  if (!process.exitCode) {
    const url = (await rl.question('Project URL Supabase (https://....supabase.co): ')).trim().replace(/\/$/,'');
    const key = (await rl.question('Publishable key (sb_publishable_...): ')).trim();
    let parsed;
    try { parsed = new URL(url); } catch { throw Error('Project URL tidak valid.'); }
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.search || parsed.hash || parsed.pathname !== '/') throw Error('Gunakan URL proyek HTTPS tanpa jalur tambahan.');
    let legacyAnon = false;
    if (key.startsWith('eyJ')) {
      try { legacyAnon = JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString()).role === 'anon'; } catch {}
    }
    if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key) && !legacyAnon) throw Error('Gunakan publishable key atau legacy anon key. Jangan gunakan secret/service_role.');
    await writeFile('.env.local', `SUPABASE_URL=${JSON.stringify(url)}\nSUPABASE_ANON_KEY=${JSON.stringify(key)}\n`,{mode:0o600});
    console.log('Konfigurasi tersimpan di .env.local. Jalankan npm run dev.');
  }
} catch (err) {
  console.error(err.message); process.exitCode = 1;
} finally { rl.close(); }
