# MENFESS: NATAL UKK UNNES 2026

Sistem Menfess untuk perayaan Natal UKK UNNES 2026. Jemaat mengirim pesan lewat `ukkunnes.my.id/menfess`, Tim Multimedia mengelola pesan dan materi QR di `/menfess/admin`.

## Alur acara

1. Di pintu masuk, usher membagikan pamflet berisi QR. Pamflet diunduh dari menu Design, ukuran 1080 x 1920 px.
2. Saat acara dimulai, videotron menampilkan QR sesi awal. Ukuran 2400 x 720 px, 10:3.
3. Saat sesi Menfess berlangsung, QR ditampilkan lagi dengan salinan sesi Menfess.
4. Jemaat scan QR, mengisi **dari siapa**, **untuk siapa**, dan **pesan**, lalu menekan **Kirim pesan**.
5. Setelah terkirim, jemaat dapat memilih **Kirim pesan lagi** atau **Selesai**. Tidak ada opsi anonim, setiap pesan membawa nama pengirim.
6. Tim Multimedia membuka menu **Messages**, memilih maksimal 5 pesan terbaik, menekan **Export JPG**, lalu mengunduh gambar 2400 x 720 px satu per satu atau sebagai ZIP. Hasilnya langsung bisa dimasukkan ke Resolume.

Tiga sesi QR tersedia di menu Design: **Sesi 1 · Pintu masuk**, **Sesi 2 · Awal acara**, dan **Sesi 3 · Sesi Menfess**. QR-nya sama, teks dan konteks penayangannya yang berbeda.

## Halaman publik

- `/` dan `/send`: form Menfess. Nama pengirim, nama penerima, dan isi pesan wajib diisi.
- `/success`: konfirmasi setelah mengirim, dengan pilihan kirim lagi atau selesai.
- `/presentation`: layar presentation lama, tidak dipakai dalam alur Resolume.

## Portal admin

Buka `/admin`. Jika sudah login, halaman langsung masuk ke dashboard. Jika belum, diarahkan ke halaman login. Menu yang tersedia:

- **Dashboard**: ringkasan jumlah pesan dan aktivitas terbaru.
- **Messages**: semua pesan, filter status, pencarian, moderasi, dan export JPG 2400 x 720 untuk maksimal 5 pesan sekaligus.
- **Design**: QR utama, pamflet cetak 1080 x 1920, dan videotron 2400 x 720 untuk tiga sesi.
- **Settings**: hanya untuk Super Admin. Berisi nama acara, URL QR, batas karakter, filter kata, dan manajemen akun Tim Multimedia.

## Identitas visual

Logo resmi UKK dari pemilik acara. Palet diambil dari `D:\ANDREAS\COLOR.jpg`: navy `#161d39`, indigo `#24315e`, royal `#4154a0`, periwinkle `#7084da`, es `#d6e6e6`, emas `#d8cf74`, dan starlight `#f6f1ad`. Tipografi Cinzel untuk display dan Plus Jakarta Sans untuk isi. Arah desain dicatat di [DESIGN.md](DESIGN.md).

## Integrasi hosting

- Aplikasi ini berjalan sebagai Cloudflare Worker `in26-menfess` lewat OpenNext.
- `ukkunnes-web` mem-proxy `/menfess/*` ke worker ini melalui service binding `MENFESS`, sehingga pengunjung hanya melihat domain `ukkunnes.my.id`.
- Database Neon PostgreSQL, auth sesi HMAC-SHA256, dan password PBKDF2.
- Rate limit pengiriman dihitung per perangkat (id lokal di browser), bukan hanya per IP, supaya satu Wi-Fi venue tidak memblokir seluruh jemaat. Tanpa localStorage, batas per IP lebih longgar.

## Teknologi

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend**: Next.js Route Handlers dan Server Components, validasi server-side
- **Database dan auth**: Neon PostgreSQL via `@neondatabase/serverless`, sesi cookie HMAC-SHA256, password PBKDF2
- **Hosting**: Cloudflare Workers via OpenNext, di balik proxy `ukkunnes.my.id/menfess`
- **Export dan QR**: `satori`, `@resvg/resvg-js`, `sharp`, `qrcode`, `fflate` untuk ZIP
- **Testing**: Vitest dan ESLint

## Menjalankan lokal

1. Pasang dependency:

```bash
npm install
```

2. Salin `.env.example` menjadi `.env.local` dan lengkapi kredensial Neon PostgreSQL.

3. Jalankan migrasi SQL di `db/migrations/001_initial_schema.sql` dan `db/migrations/002_no_anonymous.sql`.

4. Jalankan development server:

```bash
npm run dev
```

Buka `http://localhost:3000` untuk form dan `http://localhost:3000/admin/login` untuk portal.

## Environment variables

Lihat [`.env.example`](.env.example):

- `NEON_DATABASE_URL`: connection string PostgreSQL Neon, hanya untuk server
- `SESSION_SECRET`: secret penandatangan cookie sesi admin, minimal 32 karakter
- `NEXT_PUBLIC_SITE_URL`: URL production, dipakai sebagai dasar QR
- `NEXT_PUBLIC_BASE_PATH`: `/menfess` untuk build production di balik proxy, kosongkan untuk dev lokal
- `RATE_LIMIT_SALT`: salt acak untuk hashing IP pada rate limit

## Pengujian dan build

```bash
npm run test
npm run lint
npm run build
```

## Dokumentasi lanjutan

- [DEPLOYMENT.md](DEPLOYMENT.md): deployment Cloudflare Workers, Neon, dan proxy
- [DATABASE.md](DATABASE.md): skema database dan fungsi atomik
- [SECURITY.md](SECURITY.md): arsitektur keamanan dan peran akses
- [BACKUP-RESTORE.md](BACKUP-RESTORE.md): prosedur backup dan pemulihan
- [OPERATOR-GUIDE.md](OPERATOR-GUIDE.md): panduan saat acara
- [PRE-EVENT-CHECKLIST.md](PRE-EVENT-CHECKLIST.md): checklist sebelum acara
