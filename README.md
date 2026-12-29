# 3D Simulation Titanic

Model 3D interaktif RMS Titanic dalam pelayar web, dengan simulasi pelanggaran iceberg dari 23:39 hingga kapal tenggelam pada 02:20.

## Cara buka

Buka `index.html` dalam pelayar yang menyokong WebGL, atau jalankan pelayan ringkas:

```sh
python3 -m http.server 8000
```

Kemudian layari `http://localhost:8000`. Tiada pemasangan atau langkah binaan. Semua aset ada dalam repo ini, jadi ia boleh berjalan tanpa internet.

## Kandungan

- **Kaji kapal:** 14 bahagian dengan penerangan, keratan rentas, siang atau malam, dan paparan bawah garis air.
- **Pelanggaran:** garis masa, kelajuan, tujuh pilihan kamera, paras air dalam 16 petak, sudut tunduk dan senget, serta pelancaran 20 bot.

## Struktur

| Laluan | Isi |
|---|---|
| `index.html` | Halaman, gaya dan antara muka |
| `js/ship.js` | Geometri kapal, dalaman, bot dan iceberg, dijana dengan kod |
| `js/data.js` | Penerangan, kronologi, jadual bot, paras air dan rujukan |
| `js/app.js` | Pemaparan, laut, kamera dan simulasi |
| `vendor/three/` | Three.js 0.147.0 |
| `assets/fonts/` | Fon Federo dan Alegreya Sans |

## Ketepatan

Ukuran utama, tinggi dek, panjang petak, masa bot serta sudut kapal hingga 02:15 mengikut sumber. Lengkung badan kapal, susunan kabin, bentuk iceberg dan pergerakan selepas 02:15 ialah anggaran. Sudut ketika kapal patah dan bilangan bilah kipas tengah masih dibahaskan.

Sumber utama:

- [Laporan rasmi siasatan 1912](https://www.gutenberg.org/files/39415/39415-h/39415-h.htm)
- [Pelan sisi Titanic, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Titanic_side_plan_annotated_English.png)
- [Samuel Halpern: Lifeboats, Launch Times, List and Trim](https://www.titanicology.com/Titanica/LifeboatLaunchTimesList%26TrimPart2.pdf)

Senarai penuh ada di butang **Rujukan** dalam halaman.

## Lesen pihak ketiga

Teks lesen Three.js dan kedua-dua fon disertakan dalam folder masing-masing.
