# PANDUAN DEPLOYMENT PRODUCTION — MENFESS NATAL UKK UNNES 2026

Arsitektur production saat ini (semua gratis):

- **Hosting**: Cloudflare Workers (Next.js via OpenNext) — worker `in26-menfess` di `https://in26-menfess.zzdree.workers.dev`
- **Domain publik**: `https://ukkunnes.my.id/menfess` lewat proxy Worker `zzdree-web` (`run_worker_first` untuk `/menfess` dan `/menfess/*`)
- **Database**: Neon PostgreSQL, database `in26_menfess` (project Neon `zzdree`)
- Aplikasi dibangun dengan `basePath=/menfess`, jadi seluruh route hidup di bawah prefix tersebut.

## 1. Persiapan Neon PostgreSQL

1. Buat database baru `in26_menfess` pada project Neon yang ada (atau project baru, region terdekat misalnya `ap-southeast-1` Singapore).
2. Jalankan seluruh isi file `db/migrations/001_initial_schema.sql` pada database tersebut (Neon SQL Editor atau `psql`):
   - Membuat 7 tabel, indeks, trigger `set_updated_at`, seed `site_config` (termasuk `site_url` production), dan fungsi atomik `reserve_random_draw`, `confirm_random_draw`, `cancel_random_draw`, `mark_draw_as_read`, `check_and_increment_rate_limit`.
   - Catatan: tidak ada RLS dan tidak ada `auth.users`. Tabel `admin_users` memakai `password_hash` PBKDF2.
3. Ambil connection string **pooler** database tersebut untuk `NEON_DATABASE_URL`.
4. Buat akun Super Admin pertama: hasilkan hash password dengan skema `pbkdf2-sha256$100000$<saltB64>$<hashB64>` (PBKDF2-SHA256, 100.000 iterasi, salt 16 byte), lalu:

   ```sql
   INSERT INTO public.admin_users (email, password_hash, full_name, role, is_active)
   VALUES ('email-superadmin@domain.org', '<hash>', 'Super Admin Multimedia', 'super_admin', true);
   ```

## 2. Environment Variables

| Variable | Keterangan |
|---|---|
| `NEON_DATABASE_URL` | Connection string Neon pooler database `in26_menfess` (secret) |
| `SESSION_SECRET` | Secret penandatangan cookie sesi admin, acak minimal 32 karakter (secret) |
| `RATE_LIMIT_SALT` | Salt HMAC rate limiting, acak minimal 32 karakter (secret) |
| `NEXT_PUBLIC_BASE_PATH` | `/menfess` untuk build production; kosong untuk dev lokal |
| `NEXT_PUBLIC_SITE_URL` | `https://ukkunnes.my.id/menfess` (dasar URL QR Code) |

Di production, tiga variable pertama adalah **Worker secrets**, bukan plaintext di `wrangler.jsonc`:

```bat
npx wrangler secret bulk secrets.json
```

dengan `secrets.json` berisi `NEON_DATABASE_URL`, `SESSION_SECRET`, `RATE_LIMIT_SALT`.

## 3. Build & Deploy Worker Menfess

Prasyarat: `namespace/worker` belum ada membuatnya otomatis saat deploy pertama.

```bat
set NEXT_PUBLIC_BASE_PATH=/menfess
set NEXT_PUBLIC_SITE_URL=https://ukkunnes.my.id/menfess
npm ci
npm run deploy
```

`npm run deploy` menjalankan `opennextjs-cloudflare build && opennextjs-cloudflare deploy` (konfigurasi di `wrangler.jsonc` dan `open-next.config.ts`). Rollback: `npx wrangler rollback` atau deploy ulang commit sebelumnya.

Catatan runtime Cloudflare:

- Export JPG 2400×720 dirender **di browser operator** (`src/lib/export-jpg-client.ts`: satori + canvas), bukan di server, agar tidak kena batas CPU free tier. Endpoint `POST /api/admin/export/jpg` hanya mencatat aktivitas ekspor.
- Layar presentasi memakai polling 5 detik ke `/api/presentation/current` (tanpa websocket/realtime).

## 4. Integrasi Domain `ukkunnes.my.id/menfess`

Domain utama dilayani repositori `ukkunnes-web` (Astro + Worker). Proxy menfess hidup di `src/worker.ts` repositori tersebut:

- `run_worker_first`: `/menfess` dan `/menfess/*` di `wrangler.jsonc`.
- Handler `proxyMenfess` meneruskan path **penuh** (termasuk prefix `/menfess`) ke worker ini lewat **service binding** `MENFESS` (subrequest fetch antar-`workers.dev` ditolak Cloudflare dengan error 1042), meneruskan cookie/body dengan aman, menulis ulang `Location` relatif dan root `Set-Cookie Path=/` menjadi `/menfess`.
- Path `/menfess` **tidak** di-redirect ke `/menfess/` (Next membalas `/menfess/` dengan 308 ke `/menfess`; redirect sebaliknya akan menjadi loop).
- Deploy: `npm run deploy` di repositori `ukkunnes-web` (sudah ada script-nya).

Deploy urutan yang benar: worker menfess dulu, verifikasi di `*.workers.dev/menfess`, baru deploy `ukkunnes-web`.

## 5. Verifikasi Pasca-Deploy

- Buka `https://ukkunnes.my.id/menfess` (harus 200 tanpa redirect loop), `/menfess/send`, `/menfess/presentation`, `/menfess/admin/login`.
- Uji dari jaringan seluler: kirim satu pesan uji, verifikasi masuk `/admin/pending` dengan cookie sesi, Approve, Random Draw, tayangkan ke `/menfess/presentation`, Export JPG/PDF/CSV.
- QR Code di `/admin/qr` harus mengarah ke `https://ukkunnes.my.id/menfess/send`.

## 6. Biaya

Seluruhnya dalam kuota gratis: Cloudflare Workers Free (100.000 request/hari termasuk proxy `ukkunnes-web`), Neon Free (database `in26_menfess` berbagi project), DNS Cloudflare untuk `ukkunnes.my.id`. Pantau dashboard masing-masing platform menjelang acara; bila prediksi jemaat besar, naikkan paket bila perlu.
