# ARSITEKTUR KEAMANAN

## 1. Autentikasi dan akses

- Login admin memakai email dan password di `/admin/login`.
- Password disimpan sebagai hash **PBKDF2-SHA256** 100.000 iterasi dengan salt per akun (`src/lib/password.ts`).
- Sesi adalah token **HMAC-SHA256** bertanda tangan di cookie `httpOnly`, `sameSite=lax`, `secure` di production, dan `path=/menfess` (`src/lib/session.ts`).
- Tidak ada registrasi admin publik. Akun dibuat Super Admin di menu Settings.
- Setiap halaman `/admin/*` dan endpoint `/api/admin/*` memeriksa cookie dan status aktif akun lewat `src/lib/auth.ts`.

## 2. Peran

| Peran | Hak |
|---|---|
| `super_admin` | Semua menu, pengaturan, manajemen akun, restore, hapus permanen |
| `moderator` | Dashboard, Messages, moderasi, soft delete, export JPG, Design |
| `operator` | Dashboard, export JPG, Design |

Otorisasi ditegakkan di server (`src/lib/permissions.ts`), bukan hanya dengan menyembunyikan menu.

## 3. Tanpa anonim

Nama pengirim wajib diisi. Setiap pesan disimpan dengan nama pengirim dan ditampilkan apa adanya di layar maupun hasil export. Kolom `is_anonymous` adalah warisan database dan selalu `false` untuk pesan baru. Tidak ada jalur UI atau API yang mengubahnya.

## 4. Validasi dan anti-spam

- **Batas payload**: `POST /api/messages` menolak permintaan di atas 16 KB.
- **Honeypot**: field tersembunyi `website` menolak bot.
- **Rate limit**: kunci HMAC dari IP dan id perangkat lokal, 10 kiriman per 5 menit per perangkat. Tanpa id perangkat, batasnya 40 kiriman per 5 menit per IP agar Wi-Fi venue tidak memblokir seluruh jemaat.
- **Anti-duplikat**: pesan identik beruntun dari perangkat yang sama ditahan sementara oleh fungsi database.
- **Panjang**: nama pengirim dan penerima maksimum 80 karakter, pesan mengikuti pengaturan (default 400).
- **Sanitasi**: karakter kontrol, zero-width, dan `<` `>` dihapus sebelum disimpan.

## 5. Rahasia dan database

- `NEON_DATABASE_URL`, `SESSION_SECRET`, dan `RATE_LIMIT_SALT` hanya dibaca di server. Di production ketiganya adalah secret Worker Cloudflare.
- `.env.local` ada di `.gitignore`. Hanya `.env.example` yang masuk repository.
- Aplikasi adalah satu-satunya pemegang kredensial database. Publik hanya dapat mengirim pesan, tidak membaca isi database.

## 6. Header keamanan

Dikonfigurasi di `next.config.ts`:

- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-XSS-Protection: 1; mode=block`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `X-Frame-Options: DENY` dan `Cache-Control: no-store` untuk `/admin/*`

## 7. Export dan privasi

- Gambar videotron 2400 x 720 dirender di browser operator (`src/lib/export-jpg-client.ts`), sehingga data pesan tidak perlu keluar ke layanan pihak ketiga dan Worker tidak terbebani CPU render.
- Hanya admin dengan izin `export_jpg` yang dapat membuka dialog export.
- Soft delete menyembunyikan pesan dari daftar utama, tetapi Super Admin dapat memulihkannya.
- Tidak ada endpoint publik yang menayangkan isi pesan.

## 8. Operasional

- Ganti password Super Admin default sebelum acara di `/admin/reset-password`.
- Setelah acara, pertimbangkan rotasi `SESSION_SECRET` dan `RATE_LIMIT_SALT`.
- Jangan menyalin nilai secret ke laporan, commit, atau chat.
