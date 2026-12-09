# UangKu Web

Aplikasi keuangan pribadi berbasis PHP + SQLite untuk Synology Web Station.
Frontend memakai HTML, Tailwind CSS yang sudah dikompilasi, dan JavaScript tanpa
framework. Data disimpan di luar document root dan dapat disinkronkan dengan
aplikasi Android [UangKu Mobile](https://github.com/arifnurrohim/uangku-mobile).

## Fitur

- Ringkasan pemasukan, pengeluaran, saldo, dan anggaran per periode fiskal 1–31.
- CRUD transaksi, kategori, dan anggaran.
- Riwayat dengan pencarian, filter, edit, dan hapus.
- Grafik 6/12 bulan dan proporsi pengeluaran per kategori.
- Ekspor/impor CSV.
- Tema terang/gelap.
- Modul anggaran opsional yang dapat dinonaktifkan dari pengaturan.
- Modul kendaraan opsional: BBM, konsumsi, servis, oli, asuransi, dan pajak.
- Akun demo per perangkat dan autentikasi token untuk aplikasi Android.
- API sinkronisasi `GET sync` untuk mobile offline-first.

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
public/   document root (HTML, CSS, JS, API)
data/     database SQLite dan session, di luar document root
bin/      skrip pemeliharaan
```

## API Mobile

1. `POST api/index.php?r=auth/token` dengan username/password untuk mendapatkan
   Bearer token.
2. `GET api/index.php?r=sync` untuk mengambil snapshot.
3. Kirim perubahan offline sebagai operasi transaksi, kategori, anggaran, dan
   settings.
4. `POST api/index.php?r=auth/logout` untuk mencabut token.

Token disimpan sebagai hash di tabel `api_tokens`, dengan masa berlaku default
180 hari dan maksimal 20 token aktif per pengguna.

## Versi

Lihat [CHANGELOG.md](CHANGELOG.md).
