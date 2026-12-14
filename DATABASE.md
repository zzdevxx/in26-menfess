# DOKUMENTASI DATABASE — MENFESS NATAL UKK UNNES 2026

Database menggunakan **Neon PostgreSQL** dengan migrasi di [`db/migrations/001_initial_schema.sql`](db/migrations/001_initial_schema.sql). Aplikasi berbicara SQL langsung melalui driver `@neondatabase/serverless`; tidak ada lapisan PostgREST/RLS.

## 1. Struktur Tabel

### A. `messages`
Menyimpan seluruh pesan Menfess dari jemaat.
- `id` (`UUID`, PK)
- `sender_name` (`TEXT`) — Nama pengirim internal
- `is_anonymous` (`BOOLEAN`) — Jika `true`, tampilan publik & videotron menampilkan `Anonymous`
- `recipient_name` (`TEXT`) — Nama penerima pesan
- `message` (`TEXT`) — Isi pesan
- `status` (`TEXT`) — `PENDING | FLAGGED | APPROVED | REJECTED | DRAWN | READ`
- `moderation_reason` (`TEXT`) — Alasan penandaan filter otomatis / penolakan
- `moderation_metadata` (`JSONB`) — Skor risiko, kategori, dan kata pemicu
- `created_at`, `updated_at`, `drawn_at`, `read_at`, `deleted_at` (`TIMESTAMPTZ`)

### B. `admin_users`
Daftar akun Tim Multimedia yang diizinkan mengakses portal admin.
- `id` (`UUID`, PK)
- `password_hash` (`TEXT`) — Hash PBKDF2-SHA256 (100.000 iterasi, salt per akun)
- `email` (`TEXT`, UNIQUE)
- `full_name` (`TEXT`)
- `role` (`TEXT`) — `super_admin | moderator | operator`
- `is_active` (`BOOLEAN`)
- `created_at` (`TIMESTAMPTZ`)

### C. `draw_history`
Riwayat pengundian dan mekanisme penguncian atomik.
- `id` (`UUID`, PK)
- `message_id` (`UUID`, FK -> `messages.id` `ON DELETE RESTRICT`)
- `drawn_by` (`UUID`, FK -> `admin_users.id`)
- `draw_number` (`INTEGER`) — Nomor urut Draw (`1, 2, 3, ...`), unik per Draw terkonfirmasi
- `drawn_at`, `confirmed_at`, `read_at`, `cancelled_at`, `expires_at` (`TIMESTAMPTZ`)
- **Partial Unique Indexes**:
  - `uq_draw_history_draw_number`: Menjamin nomor urut Draw tidak pernah ganda.
  - `uq_draw_history_active_message`: Menjamin satu pesan tidak dapat direservasi atau dikonfirmasi dua kali secara bersamaan.

### D. `activity_logs`
Audit trail seluruh aktivitas moderasi, Draw, presentasi, ekspor, dan perubahan pengaturan.

### E. `app_settings`
Menyimpan konfigurasi sistem (`setting_key = 'site_config'`, `setting_value` JSONB).

### F. `presentation_state`
Satu baris (`id = 1`) yang dibaca layar Videotron `/presentation` lewat **polling endpoint `/api/presentation/current` setiap 5 detik**. Hanya menyimpan data pesan yang secara eksplisit ditayangkan operator (`sender_display` sudah dimask sebagai `Anonymous` bila anonim).

### G. `submission_rate_limits`
Menyimpan counter rate-limit berdasarkan hash IP (`HMAC-SHA256` dengan `RATE_LIMIT_SALT`) dan hash pesan terakhir untuk mencegah spam beruntun.

## 2. Fungsi Atomik (RPC)

- `reserve_random_draw(p_admin_id)` — Mengambil 1 pesan `APPROVED` yang belum terundi secara acak menggunakan `FOR UPDATE OF m SKIP LOCKED` agar dua operator tidak pernah mendapat pesan yang sama.
- `confirm_random_draw(p_draw_id, p_admin_id)` — Menggunakan `pg_advisory_xact_lock` untuk menetapkan `draw_number` berurutan dan mengubah status pesan menjadi `DRAWN`.
- `cancel_random_draw(p_draw_id, p_admin_id)` — Melepaskan reservasi tanpa menghapus pesan; pesan tetap berstatus `APPROVED`.
- `mark_draw_as_read(p_message_id, p_admin_id)` — Mengubah status pesan menjadi `READ` dan mencatat `read_at`.
- `check_and_increment_rate_limit(...)` — Rate limit dan deteksi duplikasi pesan atomik di sisi database.

## 3. Model Otorisasi

Tidak ada RLS: aplikasi terhubung sebagai owner database dan menegakkan otorisasi di lapisan aplikasi (`src/lib/auth.ts`, `src/lib/permissions.ts`):
- Publik **tidak memiliki kredensial database** dan hanya dapat menulis pesan lewat endpoint server `/api/messages` yang menjalankan validasi, rate limiting, dan filter otomatis.
- Seluruh endpoint `/api/admin/*` dan halaman `/admin/*` mewajibkan cookie sesi admin aktif dengan role yang sesuai.
- Layar `/presentation` hanya menerima data `presentation_state` ketika `is_published = true`.
