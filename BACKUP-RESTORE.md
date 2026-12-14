# BACKUP DAN PEMULIHAN

## 1. Lapisan backup

Jangan mengandalkan satu perangkat.

1. **Database Neon**: aktifkan backup harian di dashboard Neon dan ambil `pg_dump` sebelum serta sesudah acara.
2. **File offline**: simpan dump SQL, daftar pesan, dan JPG pilihan di dua tempat (laptop operator dan USB atau cloud drive panitia).
3. **Gambar videotron**: dari menu Messages, pilih pesan lalu Export JPG 2400 x 720. Simpan hasilnya di folder khusus acara.

Contoh dump dengan PowerShell:

```powershell
pg_dump $env:NEON_DATABASE_URL -Fc -f "D:\ANDREAS\TEMP\natal2026\menfess.dump"
```

Untuk membaca data tanpa restore penuh, buka Neon SQL Editor dan jalankan:

```sql
SELECT id, sender_name, recipient_name, message, status, created_at
FROM public.messages
ORDER BY created_at;
```

Tidak ada lagi menu export PDF atau CSV di aplikasi. Backup tabular dilakukan lewat `pg_dump` atau query di atas.

## 2. Pemulihan

### A. Website error atau deploy bermasalah

1. Buka Cloudflare Dashboard, pilih Worker `in26-menfess` atau `ukkunnes-web` jika proxy yang bermasalah.
2. Rollback ke versi stabil terakhir dengan `npx wrangler rollback` atau deploy ulang commit sebelumnya.
3. Selama menunggu, tampilkan JPG offline di Resolume atau laptop videotron.

### B. Database Neon bermasalah

1. Cek status di dashboard Neon.
2. Tampilkan JPG yang sudah diekspor dan bacakan pesan dari salinan yang tersimpan.
3. Setelah pulih, lanjutkan tanpa perlu mengubah aplikasi.

### C. Internet putus di venue

1. Pindah ke tethering 4G atau 5G cadangan, siapkan minimal dua provider.
2. Jika total putus, gunakan JPG offline. Resolume tidak butuh koneksi internet.

### D. Pesan salah terhapus

1. Super Admin membuka Messages.
2. Centang **Tampilkan Pesan Terhapus (Restore)**.
3. Cari pesan, lalu klik **Pulihkan** atau gunakan aksi massal Pulihkan Terpilih.

Soft delete hanya mengisi `deleted_at`, jadi isi pesan masih utuh.

### E. Restore penuh database

1. Buat database Neon baru atau kosongkan yang ada.
2. Jalankan `db/migrations/001_initial_schema.sql` lalu `002_no_anonymous.sql`.
3. Restore dump:

   ```powershell
   pg_restore --clean --no-owner -d $env:NEON_DATABASE_URL "D:\ANDREAS\TEMP\natal2026\menfess.dump"
   ```

4. Pastikan Worker secrets `NEON_DATABASE_URL`, `SESSION_SECRET`, dan `RATE_LIMIT_SALT` tetap benar.
5. Uji login admin, kirim satu pesan, dan buka Design.

## 3. Aturan penting

- Jangan menyimpan `NEON_DATABASE_URL`, `SESSION_SECRET`, atau `RATE_LIMIT_SALT` di dalam file backup yang dibagikan.
- Enkripsi dump bila disimpan di cloud drive bersama.
- Uji restore di database percobaan sebelum acara, bukan pertama kali saat panik.
