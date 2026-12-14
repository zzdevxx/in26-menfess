# PANDUAN OPERATOR & TIM MULTIMEDIA (OPERATOR GUIDE)

Dokumen ini menjadi pegangan praktis saat persiapan dan berlangsungnya acara **Natal UKK UNNES 2026**.

## 1. Cara Login ke Portal Multimedia
1. Buka `/admin/login` (misalnya `https://DOMAIN-ANDA/admin/login`).
2. Masukkan **Email** dan **Password** akun yang telah diberikan oleh Super Admin.
3. Klik **Masuk Dashboard**.
4. Jika lupa password, klik **Lupa password?** pada halaman login untuk menerima tautan reset ke email terdaftar.

## 2. Cara Memoderasi Pesan (Role: Moderator / Super Admin)
1. Buka menu **Pending** (pesan lolos filter otomatis) dan **Flagged** (pesan terdeteksi berpotensi bermasalah oleh filter otomatis).
2. Periksa pengirim, penerima, isi pesan, dan alasan penandaan (jika ada).
3. Klik ikon **Detail (mata)** untuk membaca pesan panjang secara penuh.
4. Klik tombol **Approve (centang hijau)** jika layak dibacakan, atau **Reject (silang kuning)** jika tidak pantas.
5. Gunakan fitur pencarian atau **Bulk Action** (centang beberapa kotak) untuk mempercepat moderasi massal.
6. *Catatan*: Hanya pesan berstatus **APPROVED** yang akan masuk ke pengundian Random Draw.

## 3. Cara Melakukan Random Draw (Role: Operator / Super Admin)
1. Buka menu **Random Draw** (`/admin/draw`).
2. Pastikan angka **Siap Diundi** (`APPROVED`) tersedia (> 0).
3. Klik tombol **DRAW RANDOM**. Sistem memilih satu pesan secara acak dan menampilkannya untuk ditinjau terlebih dahulu.
4. Periksa isi pesan dan nama penerima bersama tim/MC.
5. Jika pesan siap digunakan: klik **CONFIRM DRAW**. Pesan resmi mendapat nomor urut (misal `#001`) dan statusnya berubah menjadi `DRAWN`.

## 4. Cara Membatalkan Pilihan Draw
- Sebelum menekan **CONFIRM DRAW**, jika pesan dirasa belum cocok untuk momen tersebut, klik **CANCEL SELECTION**.
- Pesan **tidak dihapus** dan statusnya tetap `APPROVED` sehingga masih dapat masuk undian berikutnya.

## 5. Cara Menandai Pesan Sudah Dibacakan (Mark as Read)
- Setelah MC selesai membacakan pesan terpilih di panggung:
  - Klik **MARK AS READ** langsung di halaman **Random Draw**, atau
  - Buka menu **Draw History** (`/admin/history`) dan klik ikon centang buku di baris pesan tersebut.
- Status pesan berubah menjadi `READ` dan tercatat di riwayat.

## 6. Cara Export JPG (2400 × 720 px)
1. Setelah konfirmasi Draw, klik **EXPORT JPG** (atau buka menu **Export** `/admin/export`).
2. Pilih pesan yang ingin diekspor dan tentukan mode tampilan pengirim:
   - *Export dengan nama pengirim*
   - *Export anonim*
   - *Export tanpa identitas pengirim*
3. Periksa gambar **Preview** di sebelah kanan.
4. Klik **EXPORT JPG** untuk mengunduh file beresolusi tepat `2400 × 720` (contoh: `menfess-001.jpg`). File ini dapat langsung diputar secara offline.

## 7. Cara Menampilkan ke Videotron (`/presentation`)
1. Pada komputer operator yang terhubung ke controller LED/videotron, buka tab browser ke `/presentation` dan klik tombol **Fullscreen (10:3)** di pojok kanan bawah.
2. Untuk mengontrol apa yang tampil di LED:
   - Buka `/admin/presentation` di layar kontrol operator.
   - Klik salah satu pesan dari daftar kanan untuk **Preview di Layar Operator** (tindakan ini belum menayangkan ke videotron).
   - Jika sudah siap tayang, klik **Tayangkan ke Videotron**. Layar `/presentation` akan otomatis memperbarui tampilan secara real-time.
   - Untuk mengembalikan layar LED ke layar pembuka Starry Night, klik **Mode Standby**.

## 8. Cara Export Laporan PDF & CSV (Role: Super Admin)
1. Buka menu **Export** (`/admin/export`).
2. Pilih kategori pesan (`Semua Pesan`, `Approved`, `Drawn`, atau `Read`) serta rentang tanggal jika diperlukan.
3. Klik **Download Laporan PDF** untuk laporan resmi bertema Starry Night, atau **Download Backup CSV** untuk cadangan data tabular.
