# MENFESS — NATAL UKK UNNES 2026

Sistem digital interaktif bertema **Starry Night** untuk kegiatan Menfess pada perayaan **Natal UKK UNNES 2026**. Dibangun sebagai aplikasi web full-stack nyata untuk digunakan oleh jemaat, tim Multimedia, operator Random Draw, MC, dan operator layar videotron LED.

## Fitur Utama

- **Publik (Jemaat)**:
  - Landing page bertema Starry Night (`/`)
  - Form pengiriman Menfess mobile-first (`/send`) dengan dukungan opsi *Send Anonymously*, *character counter*, anti-spam, dan validasi server
  - Halaman konfirmasi pengiriman (`/success`)
- **Moderasi Dua Lapis**:
  - **Lapis 1 (Filter Otomatis)**: Normalisasi teks, deteksi leetspeak/karakter obfuscated, kata kasar/vulgar, ujaran kebencian, pelecehan, ancaman, tautan spam, dan daftar kata blokir kustom
  - **Lapis 2 (Moderasi Manual)**: Panel manajemen pesan (`/admin/messages`, `/admin/pending`, `/admin/approved`, `/admin/flagged`, `/admin/rejected`) dengan pencarian, filter tanggal/status, pagination, detail alasan penandaan, bulk action, serta soft delete & restore
- **Random Draw & Riwayat**:
  - Pengundian manual satu pesan per klik secara atomik di PostgreSQL (`/admin/draw`) dengan alur *Draw Random -> Confirm Draw / Cancel Selection -> Mark as Read*
  - Pencatatan permanen di halaman riwayat (`/admin/history`)
- **Presentation Mode (Videotron 2400 × 720 / 10:3)**:
  - Layar presentasi khusus LED (`/presentation`) dengan sinkronisasi Supabase Realtime dan kontrol operator (`/admin/presentation`)
- **Export Center & QR Code**:
  - Render gambar **JPG 2400 × 720 px** di server (`satori` + `@resvg/resvg-js` + `sharp`) untuk penggunaan offline
  - Export **Laporan PDF** resmi & **Backup CSV** (`/admin/export`)
  - Studio **QR Code** beresolusi tinggi dan poster siap cetak (`/admin/qr`)

## Teknologi

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend**: Next.js Route Handlers & Server Components, Validasi Server-Side
- **Database, Auth, Realtime**: Supabase PostgreSQL, Supabase Auth, Supabase Realtime
- **Export & QR**: `satori`, `@resvg/resvg-js`, `sharp`, `jspdf`, `jspdf-autotable`, `qrcode`
- **Testing**: Vitest & ESLint

## Instalasi & Menjalankan Local Development

1. Masuk ke direktori proyek dan pasang dependency:

```bash
npm install
```

2. Salin `.env.example` menjadi `.env.local` dan lengkapi kredensial Supabase:

```bash
cp .env.example .env.local
```

3. Jalankan migrasi SQL pada Supabase SQL Editor dari file:
   `supabase/migrations/001_initial_schema.sql`

4. Jalankan development server:

```bash
npm run dev
```

Buka `http://localhost:3000` untuk halaman publik dan `http://localhost:3000/admin/login` untuk portal Multimedia.

## Environment Variables

Lihat [`.env.example`](.env.example):

- `NEXT_PUBLIC_SUPABASE_URL`: URL proyek Supabase
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Anon/public key Supabase
- `SUPABASE_SERVICE_ROLE_KEY`: Service Role key Supabase (**WAJIB dirahasiakan, hanya untuk server**)
- `NEXT_PUBLIC_SITE_URL`: URL production website (dipakai sebagai dasar URL QR Code)
- `RATE_LIMIT_SALT`: String acak minimal 32 karakter untuk hashing IP rate limiting

## Pengujian & Build

```bash
npm run test
npm run lint
npm run build
```

## Dokumentasi Lanjutan

- [DEPLOYMENT.md](DEPLOYMENT.md) — Panduan deployment GitHub, Vercel, Supabase, & Custom Domain
- [DATABASE.md](DATABASE.md) — Skema database, fungsi atomik, dan RLS
- [SECURITY.md](SECURITY.md) — Arsitektur keamanan dan kontrol akses role
- [BACKUP-RESTORE.md](BACKUP-RESTORE.md) — Prosedur backup dan pemulihan bencana
- [OPERATOR-GUIDE.md](OPERATOR-GUIDE.md) — Panduan operasional saat acara berlangsung
- [PRE-EVENT-CHECKLIST.md](PRE-EVENT-CHECKLIST.md) — Checklist pengujian pra-acara
