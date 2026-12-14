# ARSITEKTUR KEAMANAN — MENFESS NATAL UKK UNNES 2026

## 1. Kontrol Akses & Autentikasi

- **Auth cookie sesi** digunakan untuk login email & password Tim Multimedia (`/admin/login`). Password diverifikasi sebagai hash PBKDF2-SHA256 (100.000 iterasi) di tabel `admin_users`; sesi adalah token HMAC-SHA256 bertanda tangan di cookie `httpOnly` (`src/lib/session.ts`, `src/lib/password.ts`).
- **Tidak ada registrasi admin publik**. Penambahan akun admin hanya dapat dilakukan oleh **Super Admin** melalui `/admin/settings`. Reset password akun lain dilakukan Super Admin dari halaman yang sama; admin yang sudah login dapat mengganti password sendiri di `/admin/reset-password`.
- **Server-side session check (`src/lib/auth.ts`)** memverifikasi cookie sesi dan status aktif akun pada setiap halaman `/admin/*` dan endpoint `/api/admin/*`.
- **Server-Side RBAC (`src/lib/auth.ts` & `src/lib/permissions.ts`)**:
  - `super_admin`: Akses penuh seluruh sistem, pengaturan, manajemen user, restore, dan hapus permanen.
  - `moderator`: Melihat pesan, Approve, Reject, pencarian, soft delete pesan belum diundi. Tidak dapat mengakses pengaturan sensitif, manajemen akun, maupun Random Draw.
  - `operator`: Mengakses Random Draw, Draw History, Presentation Control, dan Export JPG. Tidak dapat mengubah moderasi maupun pengaturan sensitif.

## 2. Keamanan Database & Kunci Rahasia

- `NEON_DATABASE_URL`, `SESSION_SECRET`, dan `RATE_LIMIT_SALT` hanya diakses pada sisi server (Route Handlers / Server Components) dan dicegah dipanggil di browser. Di production ketiganya disimpan sebagai secret Worker Cloudflare.
- File `.env.local` masuk ke `.gitignore` dan **tidak boleh** diunggah ke Git. Hanya `.env.example` yang disimpan di repository.
- Aplikasi adalah satu-satunya pemegang kredensial database. Publik tidak dapat membaca data pesan selain yang ditayangkan operator lewat `/api/presentation/current`.

## 3. Validasi, Anti-Spam, dan Sanitasi Input

- **Batas Ukuran Payload**: Endpoint `/api/messages` menolak payload > 16 KB (HTTP 413).
- **Honeypot Field**: Field tersembunyi `website` menolak bot pengisi form otomatis.
- **Rate Limiting & Anti-Duplikasi**: Hash IP (`HMAC-SHA256` + salt) membatasi kiriman berlebih dan mencegah pesan identik beruntun dalam jeda singkat (HTTP 429).
- **Sanitasi Plaintext**: Menghapus karakter kontrol, karakter zero-width, dan tag `<` `>`.
- **Proteksi CSV Injection**: `sanitizeCsvCell` menetralkan sel yang diawali `=`, `+`, `-`, `@`, tab, atau CR saat ekspor CSV.

## 4. Security Headers

Dikonfigurasi di `next.config.ts` (dan diteruskan proxy `zzdree-web`):
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-XSS-Protection: 1; mode=block`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `X-Frame-Options: DENY` dan `Cache-Control: no-store` untuk `/admin/*`

## 5. Kebijakan Privasi & Ekspor

- Pesan dengan opsi **Send Anonymously** tetap menyimpan nama pengirim internal di database untuk akuntabilitas moderasi, tetapi di videotron dan mode ekspor default ditampilkan sebagai `Anonymous`.
- Pesan berstatus `PENDING`, `FLAGGED`, dan `REJECTED` tidak pernah dimuat ke Export Center (server hanya mengirim status `APPROVED`, `DRAWN`, `READ`), tidak dapat ditayangkan ke videotron, dan endpoint pencatatan ekspor JPG menolaknya.
- Laporan PDF dan ekspor CSV tidak pernah memuat password, token sesi, atau kunci API.
