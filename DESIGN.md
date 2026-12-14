# DESIGN.md: Arah Desain Menfess Natal UKK UNNES 2026 (v2, rombak editorial)

Dokumen ini mencatat arah desain produk. Palet dan pasangan font **tidak berubah** dari v1; yang dirombak adalah komposisi, permukaan, dan suara tipografi.

## Pembacaan Desain

- **Publik**: microsite acara satu halaman untuk jemaat (mayoritas membuka dari ponsel), bahasa visual *editorial liturgi*: program Natal cetak yang diterjemahkan ke web. Tinta midnight, serif seremonial hanya untuk judul-judul besar, garis emas tipis sebagai pemisah, komposisi rata kiri yang asimetris. Dial ENERGY 2 / RHYTHM 3 / MOTION 1.
- **Konsol admin**: alat operator Tim Multimedia. Bahasa yang sama tetapi utilitarian: panel tinta datar, hierarki dengan bobot dan ukuran, judul sentence case. Dial ENERGY 1 / RHYTHM 2 / MOTION 1.
- **Layar videotron**: panggung editorial 2400×720. Pesan rata kiri di bawah garis emas, nomor draw sebagai numeral hantu berukuran raksasa di kanan bawah.

## Palet (tetap, token di `globals.css`)

| Token | Nilai | Peran |
|---|---|---|
| midnight-deep | `#131A36` | Latar utama |
| ink | `#101736` | Latar halaman v2 (sedikit lebih gelap dari midnight-deep) |
| midnight | `#24305D` | Permukaan panel terang |
| panel | `#1B244B` | Permukaan kartu datar |
| royal | `#4154A0` | Hover dan aksen sekunder |
| periwinkle | `#7084D9` | Teks/ikon sekunder, border redup |
| ice | `#D6E5E5` | Teks utama di atas navy |
| gold | `#D8CE73` | Aksen utama, CTA, garis pemisah |
| starlight | `#F5F1AD` | Aksen terang, angka penting |

Teks kecil redup memakai ice pada opacity 0.70 ke atas di atas midnight (terukur 7.02:1).

## Tipografi

- **Cinzel** hanya untuk display besar: judul publik, judul layar videotron, numeral hantu. Tidak dipakai untuk judul konsol admin.
- **Plus Jakarta Sans** untuk semua judul konsol, label, body, dan angka data (sentence case, tabular untuk angka).
- Judul tidak selalu kapital: Cinzel memang berglifa kapital, tetapi teks judul ditulis sebagai kalimat ("Kirim pesanmu", "Share your message") bukan SHOUTING.
- Warna aksen pada kata tunggal di judul tidak dipakai; penekanan lewat ukuran dan bobot.

## Permukaan, Radius, dan Bentuk

- Permukaan datar: panel solid `#1B244B` dengan border 1px putih 10 persen. Tanpa blur kaca, tanpa gradien permukaan, tanpa bayangan besar. Blur hanya pada header lengket.
- Latar halaman: midnight datar dengan satu radial sangat halus di atas dan bidang bintang titik datar. Tanpa orb blur berwarna.
- Radius satu sistem: kontrol 10px (didefinisikan `.gold-glow-btn` dan `rounded-xl` di tombol sekunder), panel 18px (`.glass-card`), input 12px (`rounded-xl`).
- CTA utama persegi emas datar `#D8CE73` dengan teks tinta `#161F42`. Bentuk pil tidak dipakai lagi di tombol; lingkaran hanya untuk wadah ikon, titik bintang, dan chip status pesan yang fungsional.

## Gerak

- Bintang berkelap lambat adalah satu-satunya gerak berulang (langit malam), dimatikan total pada `prefers-reduced-motion`.
- Satu animasi masuk singkat di halaman publik. Konsol admin tanpa animasi masuk.

## Keputusan yang Dicat dan Alasannya (R-31)

- Halaman publik rata kiri dengan garis emas: terasa seperti program acara cetak, bukan template hero tengah.
- Informasi acara sebagai baris editorial bernomor dengan hairline: isinya memang dua fakta berurutan (waktu dan anonimitas), bukan kartu fitur.
- Statistik dashboard sebagai satu strip bersekat, bukan tujuh kartu identik: delapan angka dibaca sebagai satu tabel ringkas oleh operator; dua panel sorotan di atasnya tetap membawa keputusan (periksa antrean, buka undian).
- Numeral hantu di videotron dan kartu JPG: nomor draw adalah informasi terpenting bagi jemaat yang mencari gilirannya, diberi ukuran panggung tanpa bersaing dengan teks pesan.
- Bintang titik datar tanpa glow: motif tema Starry Night tetap terbaca sebagai langit malam, tanpa efek neon.
