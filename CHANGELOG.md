# Changelog

## [0.4.1] - 2026-12-11

### Added

- Tema **Catppuccin** berbasis Mocha dengan aksen Lavender, tersedia di
  halaman Pengaturan bersama tema terang dan gelap.
- Variabel warna Catppuccin untuk permukaan, teks, tombol, status, dan outline.

## [0.4.0] - 2026-12-10

### Added

- Pengaturan bahasa antarmuka Indonesia/English yang tersimpan per pengguna.
- Pilihan menampilkan atau menyembunyikan kolom waktu saat mencatat transaksi
  baru; default nonaktif.
- Terjemahan label navigasi, ringkasan, transaksi, anggaran, grafik, kendaraan,
  dan pengaturan ke bahasa Inggris.
- Format nama bulan, hari, dan label tanggal mengikuti bahasa aktif.
- Pengaturan posisi tombol tambah transaksi: header, floating kanan, atau
  floating kiri.
- Tombol logout dipindahkan ke halaman Pengaturan dengan dialog konfirmasi
  Ya/Tidak.
- Halaman Pengaturan dibuat lebih ringkas, dan daftar kategori tidak lagi
  ditampilkan penuh di halaman. Kategori dikelola lewat dialog **Kelola
  kategori**.
- Kartu Fitur, Tampilan, dan Tombol tambah transaksi dipadatkan: deskripsi
  fitur menjadi satu baris, pilihan tema horizontal, dan menu posisi tombol
  tambah menjadi satu baris **Header / Kiri / Kanan**. Menambahkan utilitas
  `.grid-cols-3` yang hilang dari CSS precompiled agar ketiga tombol benar-
  benar tampil sejajar.

### Changed

- `GET settings` dan `PUT settings` menyertakan `transactionTimeEnabled` dan
  `language`.
- Migrasi otomatis menambahkan kolom `transaction_time_enabled` dan `language`
  pada tabel `user_settings`.
- Saat kolom waktu disembunyikan, transaksi baru tetap disimpan dengan waktu
  server saat itu.
- Label waktu pada form edit transaksi tetap ditampilkan agar data lama tidak
  berubah.

## [0.3.0] - 2026-12-10

### Added

- Impor/ekspor CSV mendukung kolom kendaraan, tipe biaya, odometer, liter,
  level tangki, dan metadata kendaraan.
- Kendaraan yang belum ada otomatis dibuat saat impor CSV.
- Level tangki setelah pengisian dapat dicatat dan dipakai untuk menghitung
  konsumsi BBM partial-fill seperti Sknerus.
- Migrasi kolom `fuel_level_percent` pada tabel transaksi.
- Pengaturan kategori → kendaraan di tab Kendaraan untuk mengaktifkan
  pencatatan BBM pada transaksi baru.
- Form transaksi baru menampilkan jenis biaya kendaraan, odometer, liter, dan
  level tangki saat kategori terhubung ke kendaraan.
- Pilihan ikon kategori kini mencakup emoji lokal untuk makanan, belanja,
  transportasi, tagihan, rumah, kesehatan, pendidikan, hiburan, perjalanan,
  keluarga, hewan, keuangan, dan pekerjaan.

### Changed

- Perhitungan konsumsi BBM memakai level tangki jika tersedia, lalu fallback ke
  metode full-to-full untuk data lama.
- Form biaya kendaraan menampilkan level tangki setelah isi.
- Kategori pada form biaya kendaraan otomatis mengikuti jenis biaya dan nama
  kendaraan jika kategori yang cocok tersedia.
- Menghapus field jatuh tempo asuransi dan pajak dari kendaraan.
- Memperbaiki padding kartu statistik kendaraan agar teks tidak menempel pada
  border.
- Odometer pada biaya bahan bakar bersifat opsional; liter dan level tangki
  tetap dicatat untuk perhitungan konsumsi.
- Emoji kategori disimpan sebagai teks di database dan dirender lokal tanpa
  koneksi ke layanan emoji eksternal.

## [0.2.0] - 2026-12-09

### Added

- Pengaturan untuk mengaktifkan/menonaktifkan modul anggaran.
- Modul kendaraan opsional dengan CRUD kendaraan dan biaya kendaraan.
- Pencatatan BBM, konsumsi L/100km, servis, oli, asuransi, dan pajak.
- Ringkasan biaya kendaraan, pengingat perawatan, dan riwayat BBM.
- Endpoint API `vehicles`, `vehicles/<id>`, dan `vehicles/<id>/expenses`.

### Changed

- `GET settings` dan `PUT settings` sekarang menyertakan `budgetEnabled` dan
  `vehicleEnabled`.
- Navigasi dan halaman anggaran/kendaraan mengikuti preferensi fitur pengguna.
- Daftar transaksi menampilkan konteks biaya kendaraan.

## [0.1.0] - 2026-12-09

### Added

- Aplikasi web UangKu berbasis PHP + SQLite untuk Synology Web Station.
- Ringkasan, transaksi, anggaran, kategori, riwayat, grafik, dan pengaturan.
- Periode fiskal fleksibel 1–31 dengan clamping akhir bulan.
- Akun demo per perangkat dan autentikasi token untuk aplikasi Android.
- Endpoint `GET sync` untuk sinkronisasi offline-first mobile.
- Ekspor/impor CSV dan tema terang/gelap.

### Changed

- Folder proyek web dinamai `uangku-web`.
- Dokumentasi deploy dan API mobile diperbarui.
