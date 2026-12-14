# PANDUAN BACKUP & PEMULIHAN (BACKUP & RECOVERY)

## 1. Strategi Backup Berlapis

Jangan mengandalkan satu perangkat saja. Terapkan 3 lapisan backup sebelum dan selama acara:

1. **Backup Database Supabase (Cloud)**:
   - Aktifkan backup harian otomatis pada dashboard Supabase (atau lakukan `pg_dump` berkala sebelum acara).
   - Simpan snapshot SQL sebelum acara dimulai dan setelah acara selesai.
2. **Backup Data CSV & Laporan PDF (Penyimpanan Terpisah)**:
   - Setiap 1–2 jam sebelum acara dan sesudah sesi acara, Super Admin membuka `/admin/export` dan mengunduh **Backup CSV (Semua Pesan)** serta **Laporan PDF**.
   - Unggah file hasil ekspor ke Google Drive panitia / USB Flashdisk cadangan (jangan hanya di laptop operator).
3. **Backup Riwayat Draw & File JPG Offline**:
   - Setelah sesi Random Draw atau secara berkala saat jeda acara, unduh file JPG 2400 × 720 (`menfess-001.jpg`, dst.) untuk pesan terpilih dan simpan ke folder lokal PC Videotron agar tetap siap tampil walau koneksi internet terputus.

## 2. Prosedur Pemulihan (Disaster Recovery)

### Skenario A: Website Tidak Dapat Diakses / Error Deployment Vercel
1. Buka **Vercel Dashboard -> Deployments**.
2. Pilih deployment stabil terakhir yang berstatus **Ready** dan klik **Promote to Production (Instant Rollback)**.
3. Jika Vercel mengalami gangguan global, buka file JPG offline yang sudah diekspor di PC Videotron menggunakan image viewer / software presentasi (Resolusi & Proclaim / vMix / PowerPoint) dalam mode fullscreen 10:3.

### Skenario B: Database Supabase Mengalami Gangguan / Koneksi Lambat
1. Periksa status layanan di `status.supabase.com`.
2. Untuk kebutuhan layar LED saat acara berlangsung, tampilkan file JPG `menfess-xxx.jpg` yang sudah diunduh secara offline, sementara MC tetap membacakan dari daftar PDF/CSV backup terakhir.

### Skenario C: Internet Putus di Lokasi Acara
1. Alihkan laptop Operator & PC Videotron ke jaringan cadangan (tethering 4G/5G hotspot khusus tim Multimedia, siapkan minimal 2 provider berbeda).
2. Jika internet putus total di venue, layar `/presentation` yang sudah terbuka akan tetap menampilkan pesan terakhir di layar tanpa blank; untuk pesan berikutnya, tampilkan file JPG `menfess-xxx.jpg` yang telah diekspor sebelumnya secara offline.

### Skenario D: Operator / Moderator Salah Menghapus Pesan
1. Karena sistem menggunakan **Soft Delete** (`deleted_at`), data pesan tidak langsung hilang.
2. Minta **Super Admin** membuka `/admin/messages`.
3. Centang opsi **Tampilkan Pesan Terhapus (Restore)**.
4. Cari pesan yang terhapus dan klik tombol **Pulihkan Pesan** (atau gunakan aksi massal *Pulihkan Terpilih*).

### Skenario E: Pemulihan Penuh Database dari Backup SQL/CSV
1. Buat project Supabase baru atau reset database target.
2. Jalankan migrasi `supabase/migrations/001_initial_schema.sql`.
3. Pulihkan data dari dump `pg_dump` Supabase (`psql` restore) atau impor ulang tabel `messages` dan `draw_history` dari file backup CSV melalui Supabase Table Editor / skrip import.
