# PANDUAN DEPLOYMENT PRODUCTION — MENFESS NATAL UKK UNNES 2026

## 1. Persiapan Supabase Production

1. Buat proyek baru di [Supabase Dashboard](https://supabase.com) (pilih region terdekat, misalnya `ap-southeast-1` Singapore).
2. Buka **SQL Editor** dan jalankan seluruh isi file `supabase/migrations/001_initial_schema.sql`.
3. Buka **Project Settings -> API** dan catat:
   - `Project URL` (`NEXT_PUBLIC_SUPABASE_URL`)
   - `anon public` key (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - `service_role` key (`SUPABASE_SERVICE_ROLE_KEY`)
4. **Buat Akun Super Admin Pertama**:
   - Buka **Authentication -> Users -> Add user** di Supabase Dashboard, buat user dengan email & password tim inti.
   - Salin `User UID` dari user tersebut.
   - Jalankan query berikut di SQL Editor:
     ```sql
     INSERT INTO public.admin_users (auth_user_id, email, full_name, role, is_active)
     VALUES ('UUID-DARI-AUTH-USERS', 'email-superadmin@domain.org', 'Super Admin Multimedia', 'super_admin', true);
     ```
5. Pastikan fitur Realtime aktif pada tabel `presentation_state` dan `messages` (sudah disertakan di migrasi SQL).
6. Pada **Authentication -> URL Configuration**, tambahkan URL production ke *Site URL* dan *Redirect URLs* (termasuk `https://DOMAIN-ANDA/admin/reset-password`).

## 2. Repository GitHub

1. Pastikan file `.env.local` **tidak pernah** masuk commit (`.gitignore` sudah memblokir `.env*` dan hanya mengizinkan `.env.example`).
2. Push source code ke repository GitHub organisasi/panitia (disarankan private repository).

## 3. Hosting Vercel & Environment Variables

1. Hubungkan repository GitHub ke Vercel.
2. Konfigurasi di Vercel sudah menyertakan `vercel.json` (region `sin1`, alokasi memory 1024MB untuk `/api/admin/export/**`, dan security headers).
3. Tambahkan Environment Variables di Vercel Project Settings untuk **Production** dan **Preview**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` (isi dengan domain production final, misalnya `https://menfessukk2026.com` atau domain `.vercel.app`)
   - `RATE_LIMIT_SALT` (string acak 32+ karakter)
4. Trigger deploy dan periksa **Build Logs** serta **Runtime Logs** memastikan tidak ada error.

> **Catatan Lisensi & Paket Hosting untuk Acara Publik/Organisasi**:
> Periksa ketentuan layanan (Terms of Service) Vercel dan Supabase terkait penggunaan untuk acara organisasi/publik serta batas concurrency/bandwidth. Untuk acara besar dengan ratusan jemaat mengirim bersamaan atau keperluan komersial/organisasi resmi, gunakan paket berbayar (Vercel Pro / Supabase Pro) agar batas koneksi, edge requests, dan uptime SLA terjamin.

## 4. Custom Domain, HTTPS, dan Verifikasi DNS

1. Sebelum membeli/memakai domain (misalnya `menfessukk2026.com`), periksa ketersediaannya melalui registrar domain resmi.
2. Jika domain belum tersedia, gunakan domain bawaan Vercel (`https://<project>.vercel.app`) terlebih dahulu.
3. Jika domain sudah dimiliki:
   - Buka **Vercel -> Project Settings -> Domains -> Add**.
   - Masukkan domain dan ikuti **persis** DNS record (`A` / `CNAME` / `TXT`) yang diberikan oleh panel Vercel untuk domain tersebut pada DNS provider Anda. Jangan menebak atau mengarang DNS record.
   - Tunggu propagasi DNS dan pastikan status sertifikat **HTTPS (SSL/TLS)** di Vercel aktif (`Valid Configuration`).
4. Setelah domain aktif:
   - Perbarui `NEXT_PUBLIC_SITE_URL` di Vercel dan field **Domain Production** di `/admin/settings`.
   - Buat ulang dan unduh **QR Code** dari `/admin/qr` menggunakan URL HTTPS production tersebut.

## 5. Verifikasi Pasca-Deploy

- Uji buka halaman `/` dan `/send` dari jaringan seluler (non-WiFi panitia) untuk memastikan akses publik berjalan melalui HTTPS.
- Kirim satu pesan uji coba, verifikasi muncul di `/admin/pending`, lakukan Approve, uji Random Draw, Presentation Mode (`/presentation`), Export JPG 2400×720, dan Export PDF/CSV.
