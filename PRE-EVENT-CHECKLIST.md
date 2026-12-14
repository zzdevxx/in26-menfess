# CHECKLIST PRA-ACARA: MENFESS NATAL UKK UNNES 2026

Jangan nyatakan siap produksi sebelum poin inti di bawah lulus di environment production.

## 1. Publik (jemaat)

- [ ] `https://ukkunnes.my.id/menfess` menampilkan form langsung, tanpa error console.
- [ ] Form berisi tiga isian: dari siapa, untuk siapa, pesan, lalu tombol Kirim pesan.
- [ ] Tidak ada opsi anonim di form maupun di teks halaman.
- [ ] Validasi menolak nama kosong, penerima kosong, dan pesan terlalu pendek.
- [ ] Pesan benar-benar terkirim dan muncul di menu Messages admin.
- [ ] Halaman sukses menawarkan **Kirim pesan lagi** dan **Selesai**.
- [ ] Form nyaman dipakai di ponsel, tanpa scroll horizontal.
- [ ] QR dari menu Design terbaca kamera iOS dan Android.

## 2. Admin dan autentikasi

- [ ] Pengunjung tanpa sesi yang membuka `/admin/dashboard` diarahkan ke login.
- [ ] Login berhasil untuk `super_admin`, `moderator`, dan `operator`.
- [ ] Logout menghapus sesi.
- [ ] Moderator dan operator tidak dapat membuka Settings.
- [ ] Menu yang tampil: Dashboard, Messages, Design, Settings (Settings hanya Super Admin).
- [ ] Dashboard menampilkan angka nyata dari database dan grafik per tanggal.

## 3. Messages

- [ ] Daftar memuat semua pesan, dengan pencarian, filter status, dan pagination.
- [ ] Pesan FLAGGED menampilkan alasan penandaan.
- [ ] Approve, Reject, hapus sementara, dan restore (Super Admin) bekerja.
- [ ] Checkbox dapat memilih maksimal 5 pesan untuk export.
- [ ] Tombol **Export JPG** merender preview tepat 2400 x 720 px.
- [ ] Unduh satuan menghasilkan `menfess-01.jpg` dan seterusnya.
- [ ] **Unduh semua (ZIP)** menghasilkan arsip berisi semua JPG terpilih.
- [ ] File JPG dapat dibuka di Resolume.

## 4. Design

- [ ] Alamat QR menunjuk ke URL HTTPS production, bukan localhost.
- [ ] Pemilihan tiga sesi mengubah salinan dan nama file unduhan.
- [ ] Pamflet terunduh tepat 1080 x 1920 px dan terbaca saat dicetak.
- [ ] Videotron terunduh tepat 2400 x 720 px, rasio 10:3.
- [ ] QR PNG 1024 dapat diunduh.
- [ ] Logo UKK tampil di semua materi dan tidak pecah.

## 5. Videotron dan Resolume

- [ ] Layar LED menerima resolusi 2400 x 720 tanpa crop.
- [ ] Klip JPG dimasukkan ke Resolume dan tampil utuh.
- [ ] Urutan klip sesuai nama file.
- [ ] Teks terbaca dari jarak penonton terjadi.
- [ ] QR di videotron terbaca kamera ponsel dari jarak wajar.

## 6. Hosting, integrasi, dan keamanan

- [ ] `ukkunnes-web` memproxy `/menfess/*` ke worker `in26-menfess` lewat service binding.
- [ ] Halaman `/menfess`, `/menfess/send`, dan `/menfess/admin/login` membalas 200 dari domain publik.
- [ ] Simulasi 5 sampai 10 ponsel mengirim bersamaan tanpa error 500.
- [ ] Rate limit per perangkat berfungsi dan pesan duplikat dibatasi.
- [ ] Backup database (`pg_dump`) atau salinan JPG awal tersimpan di cloud drive terpisah.
- [ ] Internet cadangan (tethering) tersedia di meja operator.
- [ ] Password Super Admin default sudah diganti.
