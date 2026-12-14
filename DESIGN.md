# DESIGN.md: Arah Desain Menfess Natal UKK UNNES 2026

Dokumen ini mencatat arah desain yang sudah hidup di kode, supaya keputusan visual punya alasan tertulis (antislop R-31) dan konsisten antar sesi.

## Pembacaan Desain

- **Publik**: microsite acara satu halaman untuk jemaat (mayoritas membuka dari ponsel), bahasa visual *Starry Night* yang sinematik dan sakral, dial ENERGY 2 / RHYTHM 2 / MOTION 2.
- **Konsol admin**: alat operator Tim Multimedia untuk moderasi, undian, dan kontrol layar LED, bahasa visual yang sama tetapi ditenangkan, dial ENERGY 1 / RHYTHM 1 / MOTION 1.

## Identitas dan Motif

- Tema acara resmi adalah *Starry Night*, jadi bintang, langit malam, dan aksen emas adalah motif identitas produk, bukan dekorasi generik. Bintang kecil yang berkelap adalah pola langit malam yang berulang di semua permukaan.
- Latar gradien biru malam dipertahankan karena nama tema acara itu sendiri adalah langit berbintang; porsinya dibatasi pada latar halaman, bukan pada setiap komponen.
- Satu aksen emas (`#D8CE73` / `#F5F1AD`) hanya untuk momen kunci: CTA utama, penanda aktif, dan angka penting. Warna lain (periwinkle `#7084D9`, emerald/amber/rose untuk status) hanya muncul sebagai status fungsional.

## Palet (token di `globals.css`)

| Token | Nilai | Peran |
|---|---|---|
| midnight-deep | `#131A36` | Latar utama |
| midnight | `#24305D` | Permukaan kartu dan panel |
| royal | `#4154A0` | Hover dan aksen sekunder |
| periwinkle | `#7084D9` | Teks/ikon sekunder, border redup |
| ice | `#D6E5E5` | Teks utama di atas navy |
| gold | `#D8CE73` | Aksen utama, CTA, penanda aktif |
| starlight | `#F5F1AD` | Aksen terang, angka penting |

Teks kecil redup memakai ice pada opacity 0.70 ke atas di atas midnight (terukur 7.02:1) dan tidak memakai opacity 0.50.

## Tipografi

- **Cinzel** untuk display: huruf kapital klasik yang terasa seremonial, cocok untuk perayaan Natal formal. Dipakai untuk judul, bukan untuk body.
- **Plus Jakarta Sans** untuk body dan UI: sans humanis berbahasa Indonesia yang terbaca baik di layar ponsel.
- Dua keluarga saja. Angka memakai `tabular-nums`.

## Radius dan Permukaan

Skala radius yang disengaja:

- **Penuh (`rounded-full`)**: hanya CTA utama emas (`gold-glow-btn`) sebagai satu-satunya gesture aksen yang disengaja, lingkaran ikon/logo, titik bintang, dan chip status pesan (label status fungsional).
- **Kontrol (`rounded-xl`, 12px)**: semua tombol sekunder, input, dan nav item.
- **Kartu (`rounded-2xl` ke atas)**: panel konten dan modal.

Permukaan kartu solid (`#1B244B` sampai `#24305D`) dengan border 1px; blur kaca hanya untuk header lengket konsol admin. Bayangan besar hanya untuk CTA utama dan panel melayang (preview ekspor), bukan untuk semua kartu.

## Gerak

- Bintang berkelap dengan animasi lambat adalah langit malam yang hidup (MOTION 2 di halaman publik), dimatikan total pada `prefers-reduced-motion`.
- Animasi masuk satu kali (`animate-reveal`) untuk konten; tidak ada animasi berulang lain di konsol admin (MOTION 1).

## Keputusan yang Dicat dan Alasannya (R-31)

- CTA utama berbentuk pil emas: satu-satunya tombol pil, menandai aksi terpenting di layar (kirim pesan, undi, ekspor).
- Chip status pesan berbentuk pil: label status fungsional, bukan dekorasi.
- Ikon bintang di logo: motif tema Starry Night, bukan ikon AI generik.
- Latar gradien navy + glow bintang: nama tema acara; dibatasi pada latar.
- Kartu statistik dashboard seragam: operator memindai delapan angka dengan bobot sama; dua kartu sorotan di atasnya membawa hierarki.
