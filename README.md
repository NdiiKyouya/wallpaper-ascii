# ASCII Drift

Ubah foto atau video menjadi wallpaper ASCII bergerak dengan warna sumber dan gradasi lembut langsung di browser. File diproses secara lokal dan tidak diunggah.

## Menggunakan

1. Jalankan server lokal dari folder proyek:

   ```bash
   python3 -m http.server 8080
   ```

2. Buka `http://localhost:8080`, lalu pilih **UPLOAD** untuk memuat foto atau video.
3. Pilih **POTONG SUMBER**, lalu seret pada media untuk memilih area crop. Klik **TERAPKAN CROP**.
4. Kecilkan **UKURAN KARAKTER** untuk menambah detail; nilai yang lebih kecil membutuhkan lebih banyak proses.
5. Ukuran output awal **1920×1080**. Sesuaikan dengan resolusi layar bila perlu; mode awal menampilkan seluruh gambar tanpa memotong.
6. Pilih **PREVIEW LAYAR PENUH** untuk memeriksa hasil tanpa panel. Tekan `Esc` atau pilih **KELUAR PREVIEW** untuk kembali.
7. Pilih **PNG** untuk menyimpan satu frame, atau **WEBM** untuk merekam animasi selama 10 detik. Rekaman video dimulai dari awal video sumber. Untuk mode **SESUAI JENDELA**, gunakan layar penuh browser (`F11`) sebelum mengekspor. Ukuran khusus dibatasi hingga 16,7 megapiksel.

## Memasang di Linux

- **PNG:** pilih file hasil ekspor melalui pengaturan wallpaper desktop.
- **WebM:** gunakan pemutar wallpaper video yang sesuai dengan desktop/kompositor Anda. Pada Wayland dengan `mpvpaper`, contoh perintahnya:

  ```bash
  mpvpaper -o "no-audio --loop-file=inf" '*' ./nama-file-ascii.webm
  ```

Ekspor WebM memerlukan browser dengan dukungan `MediaRecorder` dan `canvas.captureStream()`.
