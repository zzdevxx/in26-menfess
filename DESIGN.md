# DESIGN.md: Arah Desain Menfess Natal UKK UNNES 2026

Dokumen ini mencatat arah desain yang hidup di kode, supaya keputusan visual punya alasan tertulis (antislop R-31) dan konsisten antar sesi.

## Pembacaan desain

- **Publik**: satu form acara untuk jemaat, mayoritas dari ponsel. Tenang, hangat, dan cepat dipakai. Dial **ENERGY 1 / RHYTHM 1 / MOTION 1**.
- **Admin**: alat kerja Tim Multimedia. Bahasa visual sama, tanpa hiasan. Dial **ENERGY 1 / RHYTHM 1 / MOTION 1**.
- **Materi cetak dan videotron**: poster navy dengan tipografi krem. Referensi visual: `public/design/references/PAMFLET.jpg`, rasio 9:16, palet navy pekat, krem, dan slate.

## Arah

Editorial cetak, bukan langit malam yang disimulasikan. Tidak ada bintang berkelip, orb glow, kaca buram, atau gradient dekoratif. Identitas datang dari logo UKK, tipografi Cinzel, bidang navy yang lapang, dan satu aksen emas.

Halaman publik memakai logika poster: navy sebagai bingkai, kartu krem sebagai kanvas isi, tinta navy di atasnya. Ini memberi lompatan nilai terang-gelap yang tidak dimiliki bidang navy serba gelap. Admin tetap memakai permukaan gelap karena kepadatan kerja lebih penting daripada drama.

## Palet

Sumber: `public/design/references/COLOR.jpg`, diukur dengan sampling piksel dominan.

| Token | Nilai | Peran |
|---|---|---|
| midnight-deep | `#161d39` | Latar utama, bingkai publik, dan tinta di atas krem |
| midnight | `#24315e` | Permukaan aktif dan panel |
| royal | `#4154a0` | Aksen sekunder dan fokus |
| periwinkle | `#7084da` | Border redup |
| ice | `#d6e6e6` | Teks sekunder terang |
| gold | `#d8cf74` | Satu aksen di atas navy: busur, segel, QR, label sesi, footer |
| starlight | `#f6f1ad` | Teks utama, dan permukaan kartu publik |

Kartu memakai `#1c2450` dengan border 1px `rgba(214,230,230,0.14)`. Tidak ada bayangan, blur, atau glow. Teks redup memakai ice pada opacity 0.65 ke atas di atas navy, dan pasangan kritis dihitung dengan rumus kontras WCAG.

## Tipografi

- **Cinzel** untuk display: judul, angka besar, dan label acara. Kapital klasik yang seremonial.
- **Plus Jakarta Sans** untuk body dan UI.
- Dua keluarga saja. Angka memakai `tabular-nums` di tabel dan metrik.
- Tidak ada label uppercase dengan letter-spacing ekstrem kecuali nama acara.

## Radius dan permukaan

- **Kontrol (`rounded-xl`, 12px)**: tombol, input, item nav.
- **Kartu (`rounded-2xl`, 16px)**: panel, dialog, kartu form.
- Tidak ada tombol pil. Chip status memakai radius kecil, bukan pil dekoratif.
- Permukaan solid. Overlay dialog memakai scrim gelap tanpa blur.

## Bentuk

Bahasa bentuk publik hanya empat: kartu membulat, lingkaran (segel, medali logo, ikon sukses), busur seperempat lingkaran emas yang terpotong tepi, dan hairline. Bentuk digabung dengan tumpang tindih, bukan ditambah ornamen: segel menimpa tepi kartu, busur berada di belakang kartu, hairline memisahkan intro dari form.

Field publik memakai garis bawah, bukan kotak, dengan border navy 50% agar tetap memenuhi kontras non-teks 3:1. Tombol utama publik adalah bidang navy solid dengan teks krem; emas tidak dipakai sebagai teks di atas krem karena kontrasnya rendah.

Dinding pesan memakai kartu yang sama, tanpa bentuk baru: pesan utama, maksimal 3 reply dengan garis vertikal tipis, lalu tautan teks ke thread. Halaman thread memakai satu kartu panjang dengan form balasan di dalamnya.

## Gerak

- Hanya fade masuk singkat 0.35 detik pada konten (`animate-reveal`), dimatikan pada `prefers-reduced-motion`.
- Tidak ada animasi berulang. Tidak ada parallax, float, atau twinkle.
- Fokus keyboard memakai outline emas 2px yang terlihat.

## Materi desain

- **Pamflet 1080 x 1920**: bidang navy datar, frame hairline krem, wordmark di atas, medali logo krem, judul `KIRIM MENFESS`, satu baris sesi, kartu QR krem, URL dan footer.
- **Videotron 2400 x 720**: komposisi dua kolom. Teks di kiri, kartu QR krem di kanan, garis vertikal emas sebagai pemisah.
- **Kartu export 2400 x 720**: navy datar, frame hairline, penerima dan pesan sebagai hierarki utama, pengirim di bawah.
- QR selalu navy di atas krem, koreksi error level H.

## Keputusan beralasan

- Tema gelap dipertahankan karena acara berlangsung malam dan referensi pamflet sendiri navy pekat, bukan karena tren.
- Krem dipilih sebagai warna teks utama karena referensi pamflet memakai krem, dan kontrasnya terhadap navy lebih tinggi daripada emas.
- Emas hanya untuk QR, label sesi, dan aksi utama, supaya tetap menjadi aksen.
- Logo di medali krem karena logo indigo tidak terbaca di atas navy gelap.
- Tidak ada ilustrasi buatan sendiri. Logo UKK adalah aset resmi, dan ruang kosong lebih jujur daripada ilustrasi generik.
- Admin hanya empat menu karena alur acara hanya butuh dashboard, pesan, materi desain, dan pengaturan.
