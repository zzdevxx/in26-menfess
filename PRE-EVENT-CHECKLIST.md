# PRE-EVENT TESTING CHECKLIST — MENFESS NATAL UKK UNNES 2026

Jangan nyatakan aplikasi siap produksi sebelum seluruh poin inti di bawah ini diuji dan lulus pada environment production.

## 1. PUBLIC (Jemaat)
- [ ] Halaman utama `/` tampil dengan tema Starry Night, tidak ada error console, tombol `SEND A MESSAGE` menuju `/send`.
- [ ] QR Code hasil download dari `/admin/qr` mengarah ke URL HTTPS production (`https://DOMAIN/send`) dan terbaca cepat oleh kamera iOS & Android.
- [ ] Form `/send` nyaman diisi di layar smartphone (mobile-first).
- [ ] Centang `Send Anonymously` menyimpan pesan dengan flag anonim dan dapat mengirim walau nama pengirim dikosongkan.
- [ ] Validasi menolak pesan kosong dan pesan melebihi batas karakter.
- [ ] Pesan terkirim masuk ke database dan mengarahkan ke halaman `/success`.

## 2. ADMIN & AUTHENTICATION
- [ ] Pengunjung publik yang membuka `/admin/dashboard` otomatis diarahkan ke `/admin/login`.
- [ ] Login berhasil untuk masing-masing role (`super_admin`, `moderator`, `operator`).
- [ ] Logout menghapus sesi dan mengembalikan ke halaman login.
- [ ] Role permission teruji: Moderator tidak bisa membuka `/admin/settings` atau `/admin/draw`; Operator tidak bisa mengubah `/admin/settings` atau menghapus pesan.
- [ ] Dashboard menampilkan angka statistik nyata sesuai isi database dan grafik per tanggal muncul.
- [ ] Fitur search, filter status, filter tanggal, pagination, Approve, Reject, Soft Delete, dan Restore (Super Admin) bekerja normal.

## 3. MODERATION (Dua Lapis)
- [ ] Kata kasar, leetspeak (`b4j1ng4n`), spasi tersamar (`k o n t o l`), tautan spam, dan ancaman otomatis berstatus `FLAGGED` beserta alasan yang jelas.
- [ ] Pesan normal dan sopan berstatus `PENDING` dan tidak otomatis masuk ke Random Draw sebelum disetujui moderator.
- [ ] Perubahan status oleh moderator tercatat di `activity_logs`.

## 4. RANDOM DRAW & HISTORY
- [ ] Hanya pesan berstatus `APPROVED` yang muncul pada hitungan *Siap Diundi* dan terpilih oleh `DRAW RANDOM`.
- [ ] Satu kali tekan `DRAW RANDOM` hanya memilih 1 pesan.
- [ ] Simulasi klik bersamaan oleh 2 operator tidak menghasilkan pesan yang sama (atomic lock bekerja).
- [ ] `CANCEL SELECTION` mengembalikan pesan ke pool `APPROVED` tanpa menghapusnya.
- [ ] `CONFIRM DRAW` menetapkan nomor urut unik (`#001`, `#002`, ...) dan status berubah menjadi `DRAWN`.
- [ ] `MARK AS READ` mengubah status menjadi `READ` dan tersimpan di `/admin/history` meski halaman di-refresh.

## 5. PRESENTATION MODE (Videotron)
- [ ] Halaman `/presentation` tampil bersih tanpa sidebar, tombol admin, maupun scrollbar.
- [ ] Rasio 10:3 (2400 × 720) proporsional tanpa ada teks panjang yang terpotong.
- [ ] Tombol Fullscreen bekerja baik di layar operator/LED.
- [ ] Preview di `/admin/presentation` tidak langsung mengubah layar LED sebelum tombol `Tayangkan ke Videotron` ditekan.
- [ ] Sinkronisasi Realtime memperbarui layar `/presentation` saat operator menayangkan pesan atau kembali ke Mode Standby.

## 6. EXPORT & QR CODE
- [ ] Export JPG menghasilkan file resolusi tepat `2400 × 720` piksel dengan nama `menfess-001.jpg`, dst., dan dapat dibuka offline.
- [ ] Ketiga mode pengirim JPG (*nama pengirim*, *anonim*, *tanpa identitas*) menghasilkan gambar sesuai pilihan.
- [ ] Export PDF menghasilkan cover Starry Night dan tabel rapi tanpa teks terpotong atau kebocoran credential.
- [ ] Export CSV terbuka rapi di Microsoft Excel / Google Sheets.

## 7. HOSTING, KEAMANAN & MULTI-DEVICE SIMULATION
- [ ] URL HTTPS production aktif dan dapat diakses dari internet luar (jaringan seluler).
- [ ] Simulasi pengiriman bersamaan dari minimal 5–10 perangkat smartphone berjalan lancar tanpa error 500.
- [ ] Backup CSV/PDF awal tersimpan di cloud drive terpisah + internet cadangan (tethering) tersedia di meja operator.
