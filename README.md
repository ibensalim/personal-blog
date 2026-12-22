# Ruang Tulis

Platform blog statis berbahasa Indonesia dengan dashboard Supabase. Dibangun memakai HTML, CSS, JavaScript, dan Node.js tanpa dependensi npm lokal.

## Coba di komputer

Pasang Node.js 20 atau lebih baru, lalu buka terminal di folder ini.

```powershell
npm test
npm run dev
```

Buka http://localhost:3000. Versi demo menampilkan empat artikel contoh. Dashboard membutuhkan konfigurasi Supabase.

## Hubungkan Supabase

1. Buat proyek Supabase baru untuk blog.
2. Buka SQL Editor, salin isi `supabase/schema.sql`, lalu jalankan.
3. Di Authentication → Users, buat akun admin. Salin UUID pengguna tersebut.
4. Jalankan SQL berikut dengan UUID milikmu.

```sql
insert into public.blog_admins(user_id) values ('UUID_PENGGUNA');
```

5. Ambil Project URL dan **publishable key** dari Settings → API Keys. Anon key lama juga didukung. Jangan gunakan `service_role` atau secret key di browser atau GitHub.
6. Di PowerShell, jalankan `npm run setup`. Masukkan Project URL dan publishable key saat diminta. Konfigurasi disimpan di `.env.local` dan diabaikan Git. Lalu jalankan `npm run dev`.

Untuk URL dan key Supabase, `.env.local` diprioritaskan jika tersedia. Alternatif pengaturan melalui variabel lingkungan

```powershell
$env:SUPABASE_URL = "https://PROJECT.supabase.co"
$env:SUPABASE_ANON_KEY = "ANON_KEY"
$env:SITE_URL = "http://localhost:3000"
npm run dev
```

Buka `/admin/` dan masuk dengan akun admin. Buat artikel, isi deskripsi SEO, lalu pilih Terbit dan Simpan. Editor mendukung paragraf, subjudul dengan `##`, dan daftar dengan `- `. Gambar dapat diunggah ke bucket publik `blog-images` atau memakai URL.

Artikel publik dihasilkan saat build. Setelah perubahan di dashboard, jalankan `npm run build` dengan variabel yang sama untuk memperbarui folder `dist`. Server dev membangun ulang saat dimulai. Artikel demo hanya digunakan ketika Supabase tidak dikonfigurasi.

## GitHub dan Cloudflare Pages

1. Salin isi folder proyek ini ke repository `personal-blog` milikmu. Jangan unggah `dist`, file `.env`, atau kunci rahasia.
2. Di Cloudflare Pages, hubungkan repository dan pilih branch `main`.
3. Gunakan build command `npm run build` dan output directory `dist`.
4. Atur `SITE_URL` ke alamat HTTPS blog yang sebenarnya. Tambahkan `SUPABASE_URL` dan `SUPABASE_ANON_KEY` sebagai variabel build. Kunci anon bersifat publik dan akses data dibatasi oleh RLS.
5. Jalankan deployment. Setelah mengedit artikel lewat dashboard, jalankan deployment baru di Pages agar halaman statis dan sitemap diperbarui.

## Monetisasi dan video

- Isi `ADSENSE_CLIENT` (misalnya `ca-pub-1234567890123456`) dan `ADSENSE_SLOT` dengan ID unit iklan untuk menampilkan unit AdSense di artikel. Tanpa keduanya, iklan tidak dimuat. Siapkan persetujuan dan kebijakan privasi sesuai kebutuhan sebelum mengaktifkan iklan.
- Masukkan URL affiliate pada artikel untuk menampilkan tautan dengan penanda sponsored dan keterangan komisi.
- URL HTTPS dengan jalur `/embed/` dari muse.ai atau skiv.ai ditampilkan sebagai embed. URL video lain ditampilkan sebagai tautan.
- Statistik menghitung tampilan halaman artikel melalui Supabase. Angka ini mencakup kunjungan berulang dan dapat dipengaruhi bot. Sesuaikan kebijakan privasi dan retensi data sebelum peluncuran.

## SEO dan keamanan

Build menghasilkan URL artikel dan kategori, title, meta description, canonical, Open Graph, data terstruktur BlogPosting, sitemap, dan robots.txt. Pastikan `SITE_URL` sesuai domain produksi. Tabel artikel menggunakan Row Level Security. Hanya pengguna yang tercantum di `blog_admins` dapat mengubah artikel dan mengunggah gambar. Batasi akses akun admin dan gunakan konfigurasi autentikasi Supabase yang sesuai untuk produksi.

## Struktur

- `src/build.mjs` menghasilkan situs statis.
- `src/content.mjs` berisi artikel demo.
- `src/admin.html` dan `public/admin.js` menyediakan dashboard.
- `public/assets/` berisi gaya dan ilustrasi.
- `supabase/schema.sql` menyiapkan database dan kebijakan akses.
