# UangKu Web

<p align="center">
  <img src="docs/screenshots/og.png" alt="UangKu Web — Personal finance tracker berbasis PHP + SQLite" width="720">
</p>

Aplikasi keuangan pribadi berbasis PHP + SQLite untuk Synology Web Station.
Frontend memakai HTML, Tailwind CSS yang sudah dikompilasi, dan JavaScript tanpa
framework. Data disimpan di luar document root dan dapat disinkronkan dengan
aplikasi Android [UangKu Mobile](https://github.com/arifnurrohim/uangku-mobile).

## Fitur

- Landing page publik sebelum login dengan akses ke fitur, pendaftaran, masuk,
  dan akun demo, serta seksi aplikasi Android dengan tautan repo dan unduhan
  APK terbaru.
- Nominal cepat yang dapat diatur per akun serta kalkulator nominal pada form
  transaksi, anggaran, dan kendaraan.
- Ringkasan pemasukan, pengeluaran, saldo, dan anggaran per periode fiskal 1–31.
- CRUD transaksi, kategori, dan anggaran.
- Riwayat dengan pencarian, filter, edit, dan hapus.
- Grafik 6/12 bulan dan proporsi pengeluaran per kategori.
- Ekspor/impor CSV.
- Bahasa antarmuka Indonesia/English dan tema terang/gelap/Catppuccin Mocha
  dengan aksen Lavender.
- Kolom waktu transaksi baru dapat disembunyikan dari pengaturan.
- Posisi tombol tambah transaksi dapat dipilih: header, floating kanan, atau
  floating kiri.
- Logout dilakukan dari halaman Pengaturan dengan konfirmasi.
- Halaman Pengaturan ringkas; kategori dikelola lewat dialog, bukan daftar
  panjang di halaman.
- Urutan kartu Pengaturan dapat diatur per pengguna jika toggle global di
  **Admin → Pengaturan** aktif. Urutan default global juga diatur di sana;
  saat toggle nonaktif, semua akun mengikuti urutan admin.
- Modul anggaran opsional yang dapat dinonaktifkan dari pengaturan.
- Modul kendaraan opsional: BBM, konsumsi, servis, ganti oli, dan biaya lain.
- Penghubung kategori ke kendaraan; transaksi baru pada kategori terhubung
  dapat mencatat tipe biaya, odometer, liter, dan level tangki. Level tangki
  setelah isi diisi dalam liter lewat slider atau input angka manual yang
  tersinkron, lalu dikonversi memakai kapasitas tangki kendaraan.
- Ikon kategori mendukung ikon dasar dan emoji lokal tanpa dependensi layanan
  eksternal.
- Impor CSV kendaraan lengkap dengan odometer, liter, level tangki, dan
  pembuatan kendaraan otomatis.
- Akun demo per perangkat/web atau sekali klik dari aplikasi Android, plus autentikasi token.
- API sinkronisasi `GET sync` untuk mobile offline-first.
- Panel admin tersembunyi di `/admin` (tanpa link publik) untuk mengelola akun,
  kategori, transaksi, kendaraan, anggaran, dan audit log dengan proteksi
  server-side serta CSRF. Tanpa akun admin default, instalasi baru menampilkan
  halaman setup di `/admin` untuk membuat administrator pertama. Login admin
  memakai sesi terpisah; akun regular yang membuka `/admin` diarahkan ke form
  login administrator tanpa kehilangan sesi publiknya.

## Kebutuhan

- Synology DSM 7.x dengan Web Station.
- PHP 8.0+ dengan ekstensi `pdo_sqlite` dan `sqlite3`.
- Document root diarahkan ke `public/`.
- Folder `data/` dapat ditulis oleh user web server (`http` atau `nobody`).

## Deploy

Panduan lengkap ada di [README-WEBSTATION.md](README-WEBSTATION.md). Ringkasnya:

1. Salin folder proyek ke NAS.
2. Arahkan document root Web Service ke `public/`.
3. Beri izin tulis pada `data/`.
4. Aktifkan ekstensi PHP `pdo_sqlite` dan `sqlite3`.
5. Pasang domain dan HTTPS melalui Web Portal.

Jangan pernah mengarahkan document root ke folder induk karena database berada
di `data/` dan tidak boleh dapat diunduh dari browser.

## Struktur

```text
public/   document root (HTML, CSS, JS, API, admin panel)
data/     database SQLite dan session, di luar document root
bin/      skrip pemeliharaan
```

## API Mobile

1. `POST api/index.php?r=auth/token` dengan username/password untuk mendapatkan
   Bearer token.
2. `GET api/index.php?r=sync` untuk mengambil snapshot.
3. Kirim perubahan offline sebagai operasi transaksi, kategori, anggaran, dan
   settings.
4. `POST api/index.php?r=auth/demo-token` untuk membuat akun demo dan token dari aplikasi Android.
5. `POST api/index.php?r=auth/logout` untuk mencabut token atau menghapus akun demo.

Token disimpan sebagai hash di tabel `api_tokens`, dengan masa berlaku default
180 hari dan maksimal 20 token aktif per pengguna.

## Versi

Lihat [CHANGELOG.md](CHANGELOG.md).
