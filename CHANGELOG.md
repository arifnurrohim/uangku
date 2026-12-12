# Changelog

## [0.6.1] - 2026-12-12

### Changed

- Default pengaturan akun baru: tombol tambah transaksi **floating kanan**,
  modul anggaran **nonaktif**, waktu transaksi **nonaktif**, kendaraan
  **nonaktif**, periode anggaran tanggal **1**, dan bahasa **Indonesia**.
- Tema bawaan perangkat baru kini **Catppuccin Mocha**; pilihan tema yang sudah
  tersimpan di `localStorage` tetap dipertahankan.
- Cache aset publik dinaikkan ke `20261212b`.

### Security

- Seed admin tidak lagi memakai password default hardcoded. Password diambil
  dari `UANGKU_ADMIN_PASSWORD`, atau dibuat acak dan ditulis ke
  `data/admin-initial-password.txt` (permission 0600) untuk diganti setelah
  login pertama.

## [0.6.0] - 2026-12-12

### Changed

- Data per akun kini disimpan di database SQLite terpisah:
  `data/accounts/{user_id}_{username}.db`. Database pusat `data/uangku.db`
  hanya menyimpan akun, token API, akun demo, dan audit admin.
- Migrasi otomatis memindahkan kategori, transaksi, kendaraan, anggaran, dan
  pengaturan pengguna lama ke database masing-masing akun, lalu mengosongkan
  tabel data lama di database pusat.
- Panel admin membaca dan menulis lintas database akun; aksi edit/hapus item
  menyertakan `userId` karena ID lokal dapat sama antar akun.
- Rename dan hapus akun ikut memindahkan/menghapus file database akun.
- `bin/remove-demo.php` menghapus file database akun demo sekaligus.

### Security

- Satu file database per akun mengurangi risiko seluruh data pengguna terbaca
  dari satu file saat backup atau insiden kebocoran file.
- Folder `data/accounts/` tetap berada di luar document root dan tidak dapat
  diakses lewat URL.

### Fixed

- Cache aset admin dinaikkan ke `20261212c`.

## [0.5.3] - 2026-12-12

### Added

- Endpoint `POST auth/demo-token` agar aplikasi Android dapat membuat akun demo
  dan langsung memperoleh Bearer token.
- Token demo mengikuti masa berlaku akun demo; token dan data demo dihapus saat
  logout atau saat demo kedaluwarsa.

### Changed

- `auth/me` dan Bearer token sekarang melaporkan status `isDemo` serta
  `demoExpiresAt`.
- Versi aset CSS/JS menjadi `20261212a`.

## [0.5.2] - 2026-12-12

### Changed

- Akun demo kini kedaluwarsa setelah **24 jam** (sebelumnya 12 jam), baik pada
  default backend maupun teks di halaman login dan dokumentasi.

### Fixed

- Cache-buster CSS/JS pada `login.html` dan `register.html` disamakan dengan
  versi terbaru untuk menghindari aset lama.


## [0.5.1] - 2026-12-12

### Fixed

- `/admin` tanpa garis miring tidak lagi dialihkan ke URL HTTP dengan port
  internal Web Station. `DirectorySlash Off` membuat rewrite `/admin` langsung
  menuju halaman admin, sehingga akses lewat HTTPS tetap bekerja.

## [0.5.0] - 2026-12-12

### Added

- Panel admin tersembunyi di `/admin` tanpa link dari situs publik.
- Login admin terpisah di `/admin/login` dengan proteksi session server-side.
- Dashboard admin berisi hitungan akun, transaksi, kategori, kendaraan,
  anggaran, serta aktivitas admin terbaru.
- CRUD akun dengan pencarian, filter, pagination, pengaturan akses admin, dan
  reset kata sandi.
- CRUD kategori, transaksi, kendaraan, dan anggaran lintas akun.
- Audit log untuk login, logout, dan aksi perubahan data admin.

### Security

- Pengguna non-admin mendapat HTTP 403 pada halaman dan API admin.
- API admin memakai session admin + token CSRF; endpoint mutasi menolak request
  tanpa token yang valid.
- Admin pertama di-seed otomatis dengan `is_admin = 1`; password disimpan sebagai
  hash dan dapat diganti dari panel admin.
- `is_admin` tidak diekspos melalui API publik.

### Changed

- Migrasi database menambahkan kolom `users.is_admin` dan tabel
  `admin_audit_log`.
- Routing menambahkan `/admin` dan seluruh `/admin/*` ke halaman admin yang
  dilindungi.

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
