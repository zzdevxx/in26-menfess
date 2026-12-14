# ARSITEKTUR KEAMANAN — MENFESS NATAL UKK UNNES 2026

## 1. Kontrol Akses & Autentikasi

- **Supabase Auth** digunakan untuk login email & password Tim Multimedia (`/admin/login`) serta pemulihan password (`/admin/reset-password`).
- **Tidak ada registrasi admin publik**. Penambahan akun admin hanya dapat dilakukan oleh **Super Admin** melalui `/admin/settings` (menggunakan `supabase.auth.admin.createUser` di server).
- **Next.js Proxy (`src/proxy.ts`)** memverifikasi sesi pada setiap request ke `/admin/*` dan `/api/admin/*`.
- **Server-Side RBAC (`src/lib/auth.ts` & `src/lib/permissions.ts`)**:
  - `super_admin`: Akses penuh seluruh sistem, pengaturan, manajemen user, restore, dan hapus permanen.
  - `moderator`: Melihat pesan, Approve, Reject, pencarian, soft delete pesan belum diundi. Tidak dapat mengakses pengaturan sensitif, manajemen akun, maupun Random Draw.
  - `operator`: Mengakses Random Draw, Draw History, Presentation Control, dan Export JPG. Tidak dapat mengubah moderasi maupun pengaturan sensitif.

## 2. Keamanan Database & Kunci Rahasia

- `SUPABASE_SERVICE_ROLE_KEY` dan `RATE_LIMIT_SALT` hanya diakses pada sisi server (Route Handlers / Server Components) dan dicegah dipanggil di browser.
- File `.env.local` masuk ke `.gitignore` dan **tidak boleh** diunggah ke GitHub. Hanya `.env.example` yang disimpan di repository.
- Seluruh tabel dilindungi **Row Level Security (RLS)**. Publik tidak dapat membaca daftar pesan dari API maupun Supabase client.

## 3. Validasi, Anti-Spam, dan Sanitasi Input

- **Batas Ukuran Payload**: Endpoint `/api/messages` menolak payload > 16 KB (HTTP 413).
- **Honeypot Field**: Field tersembunyi `website` menolak bot pengisi form otomatis.
- **Rate Limiting & Anti-Duplikasi**: Hash IP (`HMAC-SHA256` + salt) membatasi kiriman berlebih dan mencegah pesan identik beruntun dalam jeda singkat (HTTP 429).
- **Sanitasi Plaintext**: Menghapus karakter kontrol, karakter zero-width, dan tag `<` `>`.
- **Proteksi CSV Injection**: `sanitizeCsvCell` menetralkan sel yang diawali `=`, `+`, `-`, `@`, tab, atau CR saat ekspor CSV.

## 4. Security Headers

Dikonfigurasi di `next.config.ts` dan `vercel.json`:
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-XSS-Protection: 1; mode=block`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `X-Frame-Options: DENY` dan `Cache-Control: no-store` untuk `/admin/*`

## 5. Kebijakan Privasi & Ekspor

- Pesan dengan opsi **Send Anonymously** tetap menyimpan nama pengirim internal di database untuk akuntabilitas moderasi, tetapi di videotron dan mode ekspor default ditampilkan sebagai `Anonymous`.
- Pesan berstatus `PENDING`, `FLAGGED`, dan `REJECTED` diblokir oleh server pada endpoint `/api/admin/export/jpg` dan tidak pernah ditayangkan ke videotron.
- Laporan PDF dan ekspor CSV tidak pernah memuat password, token sesi, atau kunci API.
