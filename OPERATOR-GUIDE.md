# PANDUAN OPERATOR DAN TIM MULTIMEDIA

Pegangan praktis untuk persiapan dan berlangsungnya **Natal UKK UNNES 2026**. Semua halaman admin ada di bawah `https://ukkunnes.my.id/menfess/admin`.

## 1. Login

1. Buka `/menfess/admin`. Jika belum login, halaman login muncul otomatis.
2. Masukkan email dan password akun Tim Multimedia.
3. Klik **Masuk Dashboard**.
4. Jika password hilang, hubungi Super Admin. Reset dilakukan dari menu Settings, tidak ada email otomatis.

## 2. Tiga sesi QR

QR yang sama dipakai di tiga momen. Yang berubah hanya salinan di layar atau cetakan.

| Sesi | Kapan | Materi |
|---|---|---|
| Sesi 1 · Pintu masuk | Jemaat datang, usher membagikan brosur | Pamflet cetak 1080 x 1920 |
| Sesi 2 · Awal acara | Sebelum ibadah dimulai | Videotron 2400 x 720 |
| Sesi 3 · Sesi Menfess | Saat sesi Menfess berlangsung | Videotron 2400 x 720 |

QR mengarah ke `https://ukkunnes.my.id/menfess`. Jemaat langsung melihat form.

## 3. Menyiapkan dan mengunduh materi desain

1. Buka menu **Design**.
2. Pastikan kolom alamat berisi `https://ukkunnes.my.id/menfess`. QR di preview harus menunjuk ke alamat itu.
3. Pilih sesi penayangan.
4. Klik **Pamflet PNG** untuk brosur pintu masuk, ukuran 1080 x 1920 px.
5. Klik **Videotron PNG** untuk layar LED, ukuran 2400 x 720 px.
6. Klik **QR PNG 1024** jika butuh QR mentah untuk materi lain.

Pamflet dicetak portrait. Videotron dimasukkan ke Resolume sebagai klip 2400 x 720.

## 4. Memilih dan mengekspor 5 pesan terbaik

1. Buka menu **Messages**.
2. Gunakan pencarian atau filter status jika perlu.
3. Centang maksimal 5 pesan. Pilihan tetap tersimpan saat pindah halaman atau mengganti filter. Tombol export akan menolak lebih dari 5.
4. Klik **Export JPG**.
5. Tunggu preview dirender. Setiap kartu berukuran tepat 2400 x 720 px.
6. Unduh satu per satu dengan **Unduh JPG**, atau semuanya sekaligus dengan **Unduh semua (ZIP)**.
7. Ekstrak ZIP, lalu drag and drop file JPG ke Resolume.

Nama file berurutan (`menfess-01.jpg`, `menfess-02.jpg`, dan seterusnya) agar mudah disusun.

## 5. Memoderasi pesan

1. Di menu **Messages**, perhatikan pesan berstatus **FLAGGED** (ditandai filter otomatis) dan **PENDING**.
2. Klik ikon mata untuk membaca detail.
3. Klik **Approve** jika layak ditampilkan, atau **Reject** jika tidak.
4. Untuk banyak pesan sekaligus, centang beberapa baris lalu gunakan tombol aksi massal.
5. Hanya Super Admin yang dapat memulihkan pesan yang sudah dihapus.

Filter otomatis menandai kata kasar, spam tautan, ancaman, dan kata blokir tambahan. Filter ini alat bantu, keputusan akhir tetap di moderator.

## 6. Pengaturan (Super Admin)

Menu **Settings** hanya muncul untuk Super Admin. Isinya:

- Nama acara
- Alamat production untuk QR
- Batas maksimum karakter pesan
- Prefix nama file JPG
- Kata tambahan yang diblokir
- Saklar filter otomatis
- Pembuatan dan penonaktifan akun Tim Multimedia

Tidak ada registrasi publik.

## 7. Jika ada masalah

- **QR tidak terbaca**: pastikan alamat HTTPS, bukan localhost, dan cetak dengan kontras cukup. QR memakai koreksi error level H.
- **Preview desain gagal**: klik **Coba lagi**. Jika tetap gagal, muat ulang halaman.
- **Export gagal**: pastikan browser mengizinkan canvas dan unduhan. Coba satu pesan dulu sebelum lima.
- **Jemaat tidak bisa mengirim**: cek koneksi venue, lalu lihat apakah pesan masuk di menu Messages. Rate limit membatasi 10 pengiriman per 5 menit per perangkat.
- **Lupa password admin**: hubungi Super Admin.
