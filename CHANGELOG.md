# Changelog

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
