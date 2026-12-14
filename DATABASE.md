# DATABASE

Database: **Neon PostgreSQL**, project `in26_menfess`, diakses lewat `@neondatabase/serverless` dengan SQL langsung. Tidak ada PostgREST dan tidak ada RLS. Migrasi ada di `db/migrations/`.

- `001_initial_schema.sql`: skema awal, indeks, trigger, seed `site_config`, dan fungsi atomik.
- `002_no_anonymous.sql`: menyelaraskan `allow_anonymous` menjadi `false` pada JSON pengaturan. Aplikasi sendiri sudah tidak membaca opsi anonim.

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
| `status` | TEXT | `PENDING`, `FLAGGED`, `APPROVED`, `REJECTED`, `DRAWN`, `READ` |
| `moderation_reason` | TEXT | Alasan filter atau penolakan |
| `moderation_metadata` | JSONB | Skor, kategori, dan kata pemicu |
| `created_at`, `updated_at` | TIMESTAMPTZ | |
| `drawn_at`, `read_at` | TIMESTAMPTZ | Warisan alur undian, hanya untuk riwayat |
| `deleted_at` | TIMESTAMPTZ | Soft delete, dapat dipulihkan Super Admin |

`DRAWN` dan `READ` dipertahankan agar data lama tetap terbaca. Alur acara 2026 tidak memakai undian; pemilihan 5 pesan terbaik dilakukan manual di menu Messages.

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

- Publik tidak memegang kredensial database. Satu-satunya jalur tulis publik adalah `POST /api/messages`, yang menjalankan validasi, honeypot, rate limit, dan filter moderasi.
- Semua `/api/admin/*` dan `/admin/*` mewajibkan cookie sesi admin aktif dengan role yang sesuai (`src/lib/auth.ts`, `src/lib/permissions.ts`).
- Tidak ada endpoint publik yang membaca isi pesan.

## Backup

Gunakan snapshot Neon dan `pg_dump` sebelum acara. Panduan lengkap ada di [BACKUP-RESTORE.md](BACKUP-RESTORE.md).
