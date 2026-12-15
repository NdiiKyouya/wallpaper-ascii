# ASCII Drift

ASCII Drift mengubah foto atau video lokal menjadi wallpaper ASCII berwarna. Proses berlangsung di browser; file sumber tidak diunggah ke server.

## Persyaratan

- Python 3 untuk menjalankan server lokal.
- Browser modern yang dapat membuka format foto/video sumber.
- Untuk merekam WebM, browser harus mendukung `MediaRecorder` dan `HTMLCanvasElement.captureStream()`.

Tidak ada paket atau dependensi proyek yang perlu dipasang.

## Menjalankan aplikasi

Dari folder proyek, jalankan:

```bash
python3 -m http.server 8080
```

Buka [http://localhost:8080](http://localhost:8080). Hentikan server dengan `Ctrl+C` di terminal.

## Membuat wallpaper

1. Klik **UPLOAD**, lalu pilih foto atau video. File diproses di perangkat Anda.
2. Untuk memotong sumber, klik **POTONG SUMBER**. Seret pada foto/video untuk memilih area, lalu pilih **TERAPKAN CROP**. Gunakan **RESET** untuk kembali ke area penuh atau **BATAL** untuk membuang pilihan.
3. Atur **PENYESUAIAN GAMBAR**:
   - **SESUAIKAN (TANPA POTONG)** menampilkan seluruh sumber; area kosong diisi latar gelap.
   - **PENUHI (POTONG)** memenuhi bingkai dan dapat memotong sisi sumber.
   - **RENTANGKAN** memaksa sumber memenuhi bingkai, sehingga bentuknya dapat berubah.
4. Pilih **UKURAN OUTPUT**. Ukuran awal adalah **1920×1080**. Pilihan lain: **SESUAI JENDELA**, 1280×720, 2560×1440, 3840×2160, atau **UKURAN KHUSUS**. Ukuran khusus menerima lebar 320–7680 px dan tinggi 200–4320 px, dengan batas total 16,7 megapiksel.
   - **SESUAI JENDELA** mengikuti ukuran area halaman browser. Tekan `F11` agar area tersebut mendekati ukuran layar sebelum mengekspor.
5. Atur **UKURAN KARAKTER** dari 5–24 px. Ukuran lebih kecil menampilkan lebih banyak karakter dan detail, tetapi membutuhkan lebih banyak proses. Tombol **DENSE/SPARSE** beralih antara karakter lebih rapat dan lebih jarang.
6. Klik **PREVIEW LAYAR PENUH** untuk menyembunyikan panel dan memeriksa hasil. Tekan `Esc` atau klik **KELUAR PREVIEW** untuk kembali ke kontrol.
7. Ekspor hasil:
   - **PNG** mengunduh satu frame dari preview saat ini. Jika sumbernya video, PNG hanya berisi frame yang sedang tampil.
   - **WEBM** merekam preview selama 10 detik. Untuk sumber video, rekaman dimulai dari awal video; audio sumber tidak disertakan. Sumber foto dapat direkam sebagai WebM, tetapi tidak bergerak kecuali ada animasi pada preview.

Hasil unduhan disimpan oleh browser, biasanya di folder **Downloads**. Ukuran WebM bergantung pada resolusi output dan dapat cukup besar.

## Memasang di Linux

### Wallpaper gambar (PNG)

Pilih PNG yang diunduh melalui pengaturan wallpaper desktop, misalnya **Settings → Background/Wallpaper** pada GNOME atau **System Settings → Wallpaper** pada KDE Plasma.

### Wallpaper video (WebM)

Desktop Linux tidak semuanya mendukung wallpaper video secara bawaan. Pada sesi Wayland, salah satu pilihan adalah `mpvpaper` jika tersedia untuk distribusi Anda:

```bash
mpvpaper -o "no-audio --loop-file=inf" '*' ~/Downloads/nama-file-ascii.webm
```

Ganti nama file sesuai hasil unduhan. `'*'` meminta pemutaran pada semua output; hentikan proses dengan `Ctrl+C`. Periksa dokumentasi desktop/kompositor Anda untuk opsi lain. `mpvpaper` ditujukan untuk Wayland dan bukan solusi umum untuk sesi X11.

## Jika ada masalah

- **Video tidak dapat dimuat:** format video dan codec yang bisa dibuka bergantung pada browser. Coba format/codec lain yang didukung browser Anda.
- **Tombol WEBM gagal:** gunakan browser modern yang mendukung WebM dan `MediaRecorder`.
- **Video tidak bergerak:** klik **PLAY** jika preview sedang dijeda.
- **Sumber terpotong:** pastikan mode **SESUAIKAN (TANPA POTONG)** dipilih dan crop sumber sudah di-reset atau diatur ulang.
- **Preview tampak kecil:** gunakan mode layar penuh browser (`F11`) atau atur resolusi output yang sesuai.
- **Ekspor terlalu berat/lambat:** pilih resolusi lebih rendah atau naikkan ukuran karakter.
