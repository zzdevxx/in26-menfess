# DATABASE

Database: **Neon PostgreSQL**, project `in26_menfess`, diakses lewat `@neondatabase/serverless` dengan SQL langsung. Tidak ada PostgREST dan tidak ada RLS. Migrasi ada di `db/migrations/`.

- `001_initial_schema.sql`: skema awal, indeks, trigger, seed `site_config`, dan fungsi atomik.
- `002_no_anonymous.sql`: menyelaraskan `allow_anonymous` menjadi `false` pada JSON pengaturan. Aplikasi sendiri sudah tidak membaca opsi anonim.
- `003_public_wall_replies_curation.sql`: menghapus produksi status `PENDING`, menambah tabel `message_replies`, kolom `curated_at`/`curated_by` untuk Pilihan Tayang, dan kolom laporan ringan.

## Tabel yang dipakai aplikasi

### `messages`

Satu baris per pesan Menfess.

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | UUID PK | |
| `sender_name` | TEXT | Wajib, nama pengirim |
| `is_anonymous` | BOOLEAN | Kolom lama, selalu `false` untuk pesan baru |
| `recipient_name` | TEXT | Wajib |
| `message` | TEXT | Isi pesan, maksimum dari pengaturan |
| `status` | TEXT | `APPROVED`, `FLAGGED`, `REJECTED`, `DRAWN`, `READ`. `PENDING` tidak lagi diproduksi. |
| `moderation_reason` | TEXT | Alasan filter atau penolakan |
| `moderation_metadata` | JSONB | Skor, kategori, dan kata pemicu |
| `created_at`, `updated_at` | TIMESTAMPTZ | |
| `drawn_at`, `read_at` | TIMESTAMPTZ | Warisan alur undian, hanya untuk riwayat |
| `deleted_at` | TIMESTAMPTZ | Soft delete, dapat dipulihkan Super Admin |
| `curated_at`, `curated_by` | TIMESTAMPTZ, UUID | Pilihan Tayang; `curated_by` merujuk `admin_users` |
| `report_count`, `last_reported_at` | INTEGER, TIMESTAMPTZ | Laporan ringan dari dinding publik |

State machine: `APPROVED` tayang, `FLAGGED` disembunyikan sampai ditinjau, `REJECTED` disembunyikan permanen, `DRAWN`/`READ` warisan undian yang tidak dipakai alur baru.

`DRAWN` dan `READ` dipertahankan agar data lama tetap terbaca. Alur acara 2026 tidak memakai undian; pemilihan 5 pesan terbaik dilakukan manual di menu Messages.

### `message_replies`

Balasan jemaat untuk satu pesan utama. Tabel terpisah agar query pesan utama, export, dan dashboard tidak berubah.

| Kolom | Tipe | Keterangan |
|---|---|---|
| `id` | UUID PK | |
| `message_id` | UUID FK | Merujuk `messages(id)`, `ON DELETE CASCADE` |
| `sender_name` | TEXT | Wajib, maksimum 100 karakter |
| `message` | TEXT | Isi reply, maksimum 300 karakter |
| `status` | TEXT | `APPROVED`, `FLAGGED`, `REJECTED` |
| `moderation_reason` | TEXT | Alasan filter |
| `moderation_metadata` | JSONB | Skor, kategori, dan kata pemicu |
| `report_count`, `last_reported_at` | INTEGER, TIMESTAMPTZ | Laporan dari dinding |
| `created_at`, `deleted_at` | TIMESTAMPTZ | |

Reply satu level saja: reply tidak dapat dibalas lagi. Dinding hanya membaca reply `APPROVED` yang belum dihapus, maksimal 3 per pesan.

### `admin_users`

Akun Tim Multimedia.

- `id` UUID PK, `email` unik, `full_name`, `role` (`super_admin`, `moderator`, `operator`), `is_active`, `created_at`.
- `password_hash` memakai PBKDF2-SHA256 100.000 iterasi dengan salt per akun.

### `activity_logs`

Jejak audit aksi admin: moderasi, penghapusan, pemulihan, perubahan pengaturan, pembuatan akun, dan ekspor.

### `app_settings`

Satu baris `setting_key = 'site_config'` berisi JSON `SiteSettings`: nama acara, URL QR, batas karakter, filter otomatis, kata blokir tambahan, dan prefix nama file export.

### `submission_rate_limits`

Counter pengiriman. Kunci dihitung dari HMAC `IP + id perangkat` (id dibuat browser dan disimpan di localStorage), sehingga banyak ponsel di satu Wi-Fi venue tidak saling memblokir. Tanpa localStorage, batas per IP lebih longgar. Kolom `last_message_hash` mencegah pesan identik beruntun.

## Tabel warisan

Tabel `draw_history` dan `presentation_state` masih ada di database karena dibuat migrasi 001, tetapi tidak lagi dibaca atau ditulis aplikasi. Jangan menambah fitur baru di atasnya. Fungsi `reserve_random_draw`, `confirm_random_draw`, `cancel_random_draw`, dan `mark_draw_as_read` juga warisan.

Satu-satunya fungsi database yang masih dipakai: `check_and_increment_rate_limit(p_key, p_message_hash, p_max, p_window_seconds)`.

## Model otorisasi

- Publik tidak memegang kredensial database. Jalur tulis publik: `POST /api/messages` (pesan utama), `POST /api/messages/[id]/replies` (balasan), dan `POST /api/messages/[id]/report` (laporan). Semuanya memakai validasi, honeypot, rate limit, dan filter moderasi.
- Jalur baca publik: `GET /api/messages` dan `GET /api/messages/[id]`, hanya untuk konten `APPROVED` dengan proyeksi kolom eksplisit. Status, metadata moderasi, dan id perangkat tidak pernah dikirim.
- Semua `/api/admin/*` dan `/admin/*` mewajibkan cookie sesi admin aktif dengan role yang sesuai (`src/lib/auth.ts`, `src/lib/permissions.ts`).
- Pilihan Tayang hanya dapat diubah admin dengan izin moderasi, lewat aksi `curate`/`uncurate`.

## Backup

Gunakan snapshot Neon dan `pg_dump` sebelum acara. Panduan lengkap ada di [BACKUP-RESTORE.md](BACKUP-RESTORE.md).
