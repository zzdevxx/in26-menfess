# DESIGN.md: Arah Desain Menfess Natal UKK UNNES 2026

Dokumen ini mencatat arah desain yang hidup di kode, supaya keputusan visual punya alasan tertulis (antislop R-31) dan konsisten antar sesi.

## Pembacaan desain

- **Publik**: satu form acara untuk jemaat, mayoritas membuka dari ponsel. Bahasa visual malam berbintang yang tenang dan sakral, dial **ENERGY 2 / RHYTHM 1 / MOTION 2**.
- **Admin**: alat kerja Tim Multimedia dengan empat menu, bahasa visual sama tetapi ditenangkan, dial **ENERGY 1 / RHYTHM 1 / MOTION 1**.
- **Materi cetak dan videotron**: komposisi poster yang harus terbaca dari jauh, bukan UI.

## Identitas dan motif

- Tema acara adalah *Starry Night*, jadi bintang, langit malam, dan aksen emas adalah motif identitas, bukan dekorasi generik.
- Logo resmi UKK dipakai apa adanya di header, sidebar admin, pamflet, videotron, dan kartu export. Karena logonya indigo di atas putih, logo selalu diletakkan di chip es atau putih agar kontras terjaga.
- Satu aksen emas untuk momen kunci: CTA utama, QR, penanda sesi, dan angka penting. Warna status (emerald, amber, rose) hanya muncul sebagai status fungsional.

## Palet

Sumber: `D:\ANDREAS\COLOR.jpg`, diukur dengan sampling piksel dominan. Nilai ini menggantikan perkiraan lama yang selisihnya kecil.

| Token | Nilai | Peran |
|---|---|---|
| midnight-deep | `#161d39` | Latar utama |
| midnight | `#24315e` | Permukaan kartu dan panel |
| royal | `#4154a0` | Hover dan aksen sekunder |
| periwinkle | `#7084da` | Teks/ikon sekunder, border redup |
| ice | `#d6e6e6` | Teks utama di atas navy |
| gold | `#d8cf74` | Aksen utama, QR, penanda sesi |
| starlight | `#f6f1ad` | Aksen terang, angka penting |

Teks kecil redup memakai ice pada opacity 0.70 ke atas di atas midnight. Pasangan teks dan latar diverifikasi dengan rumus kontras WCAG, bukan dikira-kira.

## Tipografi

- **Cinzel** untuk display: huruf kapital klasik yang seremonial, cocok untuk perayaan Natal formal. Dipakai untuk judul, bukan body.
- **Plus Jakarta Sans** untuk body dan UI: sans humanis berbahasa Indonesia yang terbaca di ponsel.
- Dua keluarga saja. Angka memakai `tabular-nums` di tabel dan metrik.

## Radius dan permukaan

- **Penuh (`rounded-full`)**: hanya CTA utama emas, chip status, dan titik bintang.
- **Kontrol (`rounded-xl`, 12px)**: tombol sekunder, input, dan item nav.
- **Kartu (`rounded-2xl` ke atas)**: panel konten, dialog, dan kartu form.
- Permukaan kartu solid dengan border 1px. Blur kaca hanya untuk header publik dan sidebar admin. Bayangan besar hanya untuk CTA utama dan dialog melayang.

## Gerak

- Bintang berkelap dengan animasi lambat adalah langit malam yang hidup, dimatikan total pada `prefers-reduced-motion`.
- Animasi masuk satu kali (`animate-reveal`) untuk konten. Tidak ada animasi berulang di konsol admin.
- Tidak ada animasi yang menghalangi input atau menggeser fokus.

## Keputusan beralasan

- Latar navy berbintang karena tema acara itu sendiri, dibatasi pada latar halaman, bukan setiap komponen.
- Logo di chip es karena logo indigo tidak akan terbaca di atas navy gelap.
- QR selalu di kartu putih dengan koreksi error level H agar tetap terbaca saat dicetak kecil atau difoto ulang.
- Pamflet dan videotron memakai komposisi berbeda karena jarak baca berbeda: pamflet dibaca di tangan, videotron dari jauh.
- Admin hanya empat menu karena alur acara hanya butuh dashboard, pesan, materi desain, dan pengaturan.
- Tabel pesan memuat kolom yang dipakai mengambil keputusan: pengirim, penerima, isi, tanggal, status, aksi.
