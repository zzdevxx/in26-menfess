# PANDUAN DEPLOYMENT

Arsitektur production (semua dalam kuota gratis):

- **Hosting aplikasi**: Cloudflare Worker `in26-menfess` (Next.js lewat OpenNext), upstream `https://in26-menfess.zzdree.workers.dev`.
- **Domain publik**: `https://ukkunnes.my.id/menfess` lewat worker `ukkunnes-web` (proxy `MENFESS`).
- **Database**: Neon PostgreSQL `in26_menfess`.
- Build production memakai `basePath=/menfess`.

## 1. Neon PostgreSQL

1. Siapkan database `in26_menfess` di project Neon.
2. Jalankan migrasi berurutan lewat Neon SQL Editor atau `psql`:
   - `db/migrations/001_initial_schema.sql`
   - `db/migrations/002_no_anonymous.sql`
3. Ambil connection string pooler untuk `NEON_DATABASE_URL`.
4. Buat akun Super Admin pertama. Hash password memakai format `pbkdf2-sha256$100000$<saltB64>$<hashB64>`:

   ```sql
   INSERT INTO public.admin_users (email, password_hash, full_name, role, is_active)
   VALUES ('email-superadmin@domain.org', '<hash>', 'Super Admin Multimedia', 'super_admin', true);
   ```

## 2. Environment variables

| Variable | Keterangan |
|---|---|
| `NEON_DATABASE_URL` | Connection string Neon pooler (secret) |
| `SESSION_SECRET` | Penanda tangan cookie sesi, minimal 32 karakter (secret) |
| `RATE_LIMIT_SALT` | Salt HMAC rate limit, minimal 32 karakter (secret) |
| `NEXT_PUBLIC_BASE_PATH` | `/menfess` untuk production, kosong untuk dev lokal |
| `NEXT_PUBLIC_SITE_URL` | `https://ukkunnes.my.id/menfess` |

Tiga variable pertama disimpan sebagai Worker secrets:

```bat
npx wrangler secret bulk secrets.json
```

## 3. Build dan deploy

```bat
set NEXT_PUBLIC_BASE_PATH=/menfess
set NEXT_PUBLIC_SITE_URL=https://ukkunnes.my.id/menfess
npm ci
npm run deploy
```

`npm run deploy` menjalankan `opennextjs-cloudflare build && opennextjs-cloudflare deploy` sesuai `wrangler.jsonc` dan `open-next.config.ts`.

Rollback: `npx wrangler rollback`, atau deploy ulang commit sebelumnya.

## 4. Integrasi domain

Domain utama dilayani repo `ukkunnes-web`. Pengaturannya:

- Route custom domain `ukkunnes.my.id` ada di `wrangler.jsonc` repo itu.
- `run_worker_first` mengarahkan `/menfess` dan `/menfess/*` ke `src/worker.ts`.
- Worker tersebut mem-proxy path penuh ke worker ini lewat service binding `MENFESS`. Subrequest antar `workers.dev` ditolak Cloudflare dengan error 1042, jadi binding wajib dipakai.
- Cookie `Path=/` dari upstream ditulis ulang menjadi `/menfess`.

Urutan deploy: worker Menfess dulu, verifikasi di upstream, lalu deploy `ukkunnes-web` bila proxy berubah.

## 5. Verifikasi pasca-deploy

- `https://ukkunnes.my.id/menfess` membalas 200 dan menampilkan form.
- `/menfess/send` membalas 200.
- `/menfess/admin` mengarah ke login bila tanpa sesi.
- `/menfess/admin/login` membalas 200.
- Logo `/menfess/ukk-logo.png` membalas 200.
- Kirim satu pesan uji dari ponsel, cek muncul di Messages, lalu export JPG 2400 x 720 dan buka di Resolume.
- Buka Design, unduh pamflet 1080 x 1920 dan videotron 2400 x 720, periksa QR mengarah ke domain production.

## 6. Biaya

Cloudflare Workers Free, Neon Free, dan DNS Cloudflare untuk `ukkunnes.my.id`. Pantau kuota menjelang acara dan naikkan paket bila perkiraan jemaat melebihi kuota gratis.
