# UangKu — Deploy Synology Web Station (PHP + SQLite)

Versi ini dibuat khusus agar bisa di-deploy dengan **copy-paste folder** ke Synology
**Web Station** tanpa Docker. Backend memakai PHP + SQLite (PDO), frontend tetap
HTML + Tailwind + JavaScript murni yang sudah dikompilasi.

## Kebutuhan

- DSM 7.x dengan paket **Web Station** terpasang.
- **PHP 8.0+** (disarankan 8.1/8.2/8.3) dengan ekstensi **`pdo_sqlite`** dan **`sqlite3`**.
- Domain `arifnurrohim.my.id` sudah mengarah ke NAS (DNS A record) dan port 80/443
  dapat dijangkau jika memakai Let's Encrypt.
- Font Awesome Free **7.3.1** sudah disertakan secara lokal di
  `public/assets/fontawesome/`; tidak perlu CDN. Lisensi ada di folder tersebut.

## Fitur terbaru

- **Landing page publik**: halaman awal `/` menampilkan ringkasan fitur,
  ajakan membuat akun, masuk, dan tombol coba demo. Tersedia juga seksi
  aplikasi Android dengan tautan ke repo `arifnurrohim/uangku-mobile` dan
  unduhan APK terbaru dari GitHub Releases. Aplikasi utama dilayani dari
  `app.html`; pengunjung yang sudah login diarahkan otomatis ke aplikasi.
- **Periode anggaran fleksibel**: mulai tanggal **1–31** (custom). Label periode
  mengikuti bulan mulai (contoh: 25 Des–24 Jan = Desember). Untuk tanggal 29–31,
  jika bulan lebih pendek maka mulai otomatis memakai hari terakhir bulan itu.
  Ringkasan, riwayat, anggaran, dan grafik mengikuti periode ini.
- **Fitur opsional**: modul **anggaran** dan **kendaraan** nonaktif secara
  default dan dapat diaktifkan dari halaman Pengaturan. Navigasi dan halaman
  terkait otomatis mengikuti preferensi tersebut.
- **Waktu transaksi opsional**: kolom waktu pada form transaksi baru dapat
  disembunyikan (default nonaktif). Form edit tetap menampilkan waktu.
- **Bahasa antarmuka**: pilih **Indonesia** atau **English** di Pengaturan.
  Preferensi tersimpan per pengguna; nama bulan, hari, dan label tanggal ikut
  berubah.
- **Posisi tombol tambah**: pilih header, floating kanan, atau floating kiri
  dari Pengaturan. Default baru adalah **floating kanan**; tombol floating tetap
  berada di atas navigasi bawah mobile.
- **Logout**: tombol keluar hanya tersedia di halaman Pengaturan dan memakai
  dialog konfirmasi Ya/Tidak.
- **Pengaturan ringkas**: daftar kategori tidak ditampilkan penuh di halaman.
  Gunakan tombol **Kelola kategori** untuk membuka dialog edit/hapus/tambah
  kategori.
- **Nominal cepat**: tombol nominal pada form transaksi dapat diatur per akun
  lewat **Kelola nominal cepat**. Tambah, edit, atau hapus hingga 12 nominal;
  bawaan akun baru adalah Rp 25.000, Rp 50.000, Rp 100.000, dan Rp 250.000.
- **Kalkulator nominal**: tombol kalkulator di samping input nominal membuka
  keypad untuk menghitung `+`, `−`, `×`, `÷`, desimal, dan hasil sebelum
  dimasukkan ke transaksi, anggaran, atau biaya kendaraan.
- **Kendaraan**: catat BBM, konsumsi L/100km, servis, ganti oli, dan biaya lain.
  Tersedia ringkasan biaya, riwayat BBM, serta pengingat oli berdasarkan kilometer
  dan tanggal. Pada transaksi baru dan modal biaya kendaraan, level tangki
  setelah isi diisi dalam liter lewat slider atau input angka manual yang
  saling tersinkron. Nilai liter dikonversi ke persen memakai kapasitas tangki
  kendaraan; atur **Kapasitas tangki (L)** terlebih dahulu di menu Kendaraan.
- **Tema terang/gelap/Catppuccin** dengan preferensi tersimpan di `localStorage`
  per perangkat (default **Catppuccin Mocha**). Semua halaman memakai warna
  semantik yang sama.
- **CRUD kategori** (tambah, ubah nama/ikon/warna, hapus) dengan konfirmasi.
  Menghapus kategori membuat transaksi lama menjadi **Tanpa kategori** dan
  menghapus anggaran kategori tersebut.
- **Riwayat lebih detail**: jam transaksi, edit transaksi, hapus transaksi, serta
  pengelompokan per periode fiskal.
- **Grafik bulanan**: perbandingan pemasukan/pengeluaran 6 atau 12 periode,
  ringkasan total, dan proporsi kategori (donut chart tanpa library eksternal).
- **Ekspor/impor CSV**:
  - Ekspor mengunduh **semua transaksi** pengguna.
  - Impor **mengganti seluruh transaksi** setelah file divalidasi. Kategori yang
    belum ada dibuat otomatis; anggaran dan kategori lama tidak dihapus.
  - Format kolom: `Tanggal,Waktu,Jenis,Kategori,Catatan,Nominal`.
  - `Tanggal` = `YYYY-MM-DD`; `Waktu` = `HH:MM`; `Jenis` = `Pemasukan` atau
    `Pengeluaran`; `Nominal` = angka tanpa pemisah ribuan (boleh `Rp`/titik).
  - Selalu ekspor cadangan sebelum impor; operasi impor tidak bisa dibatalkan.

## Struktur folder (jangan diubah)

```
uangku-web/
├─ public/              <- document root web (satu-satunya folder yang diakses publik)
│  ├─ index.html        <- landing page publik
│  ├─ app.html          <- aplikasi utama (setelah login)
│  ├─ login.html
│  ├─ register.html
│  ├─ css/tailwind.css
│  ├─ assets/fontawesome/  <- CSS + webfonts lokal
│  ├─ js/api.js
│  ├─ js/app.js
│  ├─ api/index.php     <- seluruh API (routing ?r=...)
│  └─ .htaccess
├─ data/                <- database & session (di LUAR document root)
│  ├─ uangku.db         <- akun, token, demo, audit admin
│  ├─ accounts/         <- satu database SQLite per akun
│  ├─ sessions/
│  └─ .gitkeep
├─ bin/remove-demo.php
├─ router.php           <- hanya untuk tes lokal
└─ README-WEBSTATION.md
```

> Penting: document root **harus** diarahkan ke `public/`, bukan ke folder induk.
> Dengan begitu `data/uangku.db`, `data/accounts/*.db`, dan `data/sessions/`
> tidak bisa diunduh dari browser.

## 1. Upload folder

1. Buka **File Station**.
2. Masuk ke shared folder `web` (biasanya `/volume1/web`).
3. Ekstrak `uangku-web-deploy.zip`. Paket selalu menghasilkan folder
   `uangku-web/`, sehingga menjadi `/volume1/web/uangku-web`.
   - Jangan memisahkan isi `public/` dari `data/`.

## 2. Izin tulis folder data

Folder `data/` harus bisa ditulis oleh user web server (biasanya `http`, kadang
`nobody`). Pilih salah satu cara:

**Cara A — File Station**

1. Klik kanan folder `data` → **Properties** → tab **Permission**.
2. **Create** → pilih user `http` (atau `nobody` jika tidak ada `http`).
3. Beri centang **Read** dan **Write**.
4. Terapkan ke **This folder, sub-folders and files**.

**Cara B — SSH (lebih pasti)**

```sh
sudo chown -R http:http /volume1/web/uangku-web/data
sudo chmod -R 775 /volume1/web/uangku-web/data
```

Jika user `http` tidak ada, ganti dengan `nobody`.

## 3. Aktifkan ekstensi PHP

1. **Web Station** → **Script Language Settings** → tab **PHP**.
2. Buat/edit profil PHP (mis. `PHP 8.2`).
3. Pada daftar ekstensi, centang:
   - **`pdo_sqlite`** (wajib)
   - **`sqlite3`** (wajib)
   - `mbstring` (opsional, untuk validasi teks multibyte)
   - `openssl` (opsional)
4. Simpan profil.

## 4. Buat Web Service

1. **Web Station** → **Web Service** → **Create**.
2. Pilih **Native script language website**.
3. Isi:
   - **Name**: `uangku`
   - **Document root**: `/volume1/web/uangku-web/public`
   - **HTTP backend server**: `Apache 2.4` (disarankan; `.htaccess` ikut aktif)
     atau `Nginx` (tetap jalan, `.htaccess` diabaikan).
   - **PHP**: pilih profil dari langkah 3.
4. Simpan.

## 5. Pasang domain & HTTPS (Web Portal)

1. **Web Station** → **Web Portal** → **Create**.
2. Pilih **Web service portal**.
3. Pilih service `uangku`.
4. **Hostname**: `arifnurrohim.my.id` (tanpa `https://`).
5. **Port**: `443` + centang **HTTPS**.
6. **Certificate**: pilih sertifikat Let's Encrypt yang sudah ada, atau buat baru
   dari **Control Panel → Security → Certificate → Add**.
7. Simpan, lalu buka `https://arifnurrohim.my.id`.

Jika port 443 sudah dipakai layanan lain, gunakan port alternatif (mis. 8443) atau
atur **Reverse Proxy** di Control Panel, lalu arahkan ke port Web Service tersebut.

## 6. Login pertama

- Buka `https://arifnurrohim.my.id`.
- Klik **Coba akun demo** (tidak perlu username/password).
- Data demo: saldo Rp 6.850.000, pengeluaran bulan ini Rp 3.450.000,
  anggaran Rp 5.000.000 (69%).
- Ingin akun permanen? Klik **Buat akun baru**, lalu daftar username + password.

### Cara kerja akun demo

- Setiap browser/perangkat mendapat akun demo **sendiri** (`demo_<acak>`), terikat
  ke cookie session. Device A dan device B tidak saling melihat/menimpa data.
- Data demo tetap disimpan di server (`data/accounts/`), **bukan** di localStorage.
  Tidak ada data pribadi; semuanya data contoh.
- Akun demo kedaluwarsa **24 jam** sejak dibuat. Saat kedaluwarsa, sesi otomatis
  ditolak dan datanya dihapus; klik tombol demo lagi untuk mendapat sesi baru.
- Aplikasi Android dapat membuat akun demo lewat `POST ?r=auth/demo-token`.
  Endpoint ini mengembalikan Bearer token dengan masa berlaku yang sama dengan
  akun demo. Logout dari aplikasi menghapus akun demo tersebut.
- Pembersihan bersifat *lazy*: akun kedaluwarsa dihapus saat ada akses demo atau
  saat akun itu dipakai kembali. Jumlah akun demo dibatasi maksimal 50 agar
  database tidak membengkak; akun tertua dihapus lebih dulu bila penuh.
- Default dapat diubah di `public/api/index.php`:
  `demo_ttl_seconds()` (durasi, default 24 jam) dan `demo_max_accounts()`
  (batas jumlah, default 50). Jika environment mendukung, bisa juga lewat
  variabel `UANGKU_DEMO_TTL_HOURS` dan `UANGKU_DEMO_MAX`.
- Ingin mematikan demo publik? Set `DISABLE_DEMO=1` pada environment PHP, atau
  kosongkan tombol demo di `public/login.html` dan `public/index.html`.
- Akun lama `demo / demo` dari versi sebelumnya tidak dibuat pada instalasi baru.
  Jika masih ada, dapat dihapus dengan `bin/remove-demo.php`.

## Admin panel

Panel admin hanya dapat dibuka lewat URL langsung, tanpa link dari situs publik:

```
https://domain-anda/admin
```

Kedua bentuk `/admin` dan `/admin/` didukung. `DirectorySlash Off` di
`public/.htaccess` mencegah Synology mengalihkan `/admin` ke URL HTTP dengan
port internal Web Station. Jika Host atau `X-Forwarded-Host` masih membawa
`:1133`, admin mengalihkannya ke origin HTTPS publik tanpa port.

Aturan akses:

- Jika database belum memiliki akun admin, membuka `/admin` menampilkan halaman
  setup untuk membuat akun administrator pertama.
- Setelah ada admin, `/admin` dan `/admin/*` yang belum login diarahkan ke
  `/admin/login`; halaman setup otomatis tidak tersedia.
- Akun regular yang sedang masuk tetap dapat membuka `/admin/login` dan melihat
  form login administrator. Login admin memakai sesi terpisah (`admin_uid`) dan
  tidak mengubah sesi publik (`uid`).
- Login dengan akun non-admin ditolak dengan pesan **Akun ini bukan admin**;
  akun regular tidak memperoleh akses admin.
- Hanya akun dengan `users.is_admin = 1` yang dapat masuk.
- API admin memakai cookie session + token CSRF; token Bearer mobile tidak dapat
  dipakai untuk endpoint admin. Tanpa sesi admin, API admin mengembalikan 401.
- Logout admin hanya menghapus sesi admin; sesi publik regular tetap aktif.

Fitur admin: ringkasan sistem, kelola akun (cari/filter/pagination, buat, edit,
hapus, reset password, atur akses admin), kategori, transaksi, kendaraan,
anggaran, urutan menu pengaturan global, toggle global urutan menu untuk semua
akun, dan audit log aktivitas admin.

Tidak ada username atau password admin default. Saat instalasi baru belum
memiliki admin:

1. Buka `/admin` di browser.
2. Isi username (3–30 karakter: huruf, angka, titik, garis bawah, atau strip)
   dan kata sandi minimal 6 karakter pada halaman **Setup Admin**.
3. Setelah akun admin pertama dibuat, kamu langsung masuk ke panel admin.
   Halaman setup otomatis ditolak jika sudah ada akun admin.

Opsi otomatis tetap tersedia bila diperlukan: set `UANGKU_ADMIN_USER` sebelum
database pertama kali dibuat untuk membuat admin dari environment. Jika
`UANGKU_ADMIN_PASSWORD` juga diisi, password itu yang dipakai; jika kosong,
server membuat password acak dan menulisnya ke `data/admin-initial-password.txt`
(di luar document root, permission 0600). Baca file tersebut lalu ganti password
lewat **Akun → Edit** dan hapus file tersebut. Tanpa `UANGKU_ADMIN_USER`, seed
otomatis tidak membuat akun admin.

Aset admin memakai versi `?v=20270102b` di `public/admin/index.php`. Jika
`admin.css` atau `admin.js` diubah, naikkan versi tersebut agar browser tidak
memakai file lama.

## Update aplikasi (versi baru)

1. Backup `data/uangku.db*` dan seluruh `data/accounts/*.db*` terlebih dahulu.
2. Timpa folder `public/`, `bin/`, dan `README-WEBSTATION.md` dengan versi baru.
   **Jangan menghapus atau menimpa folder `data/`**.
3. Jika memakai Cloudflare, buka dashboard Cloudflare → **Caching → Purge Cache**
   (Purge Everything), minimal untuk `/`, `/app.html`, `/js/*`, `/css/*`,
   `/login.html`, `/register.html`, dan `/admin/*`.
4. Buka situs, lalu **hard reload**: `Ctrl+Shift+R` (desktop) atau hapus data situs
   di browser mobile.
5. File HTML publik versi ini memakai `?v=20270102a` pada CSS/JS, aset admin
   memakai `?v=20270102b`, dan Font Awesome memakai `?v=7.3.1` untuk membantu
   menghindari cache lama. Jika mengubah file JS/CSS
   lagi, naikkan nilai `v`.

Gejala seperti `api.demo is not a function` berarti browser/Cloudflare masih
memakai `js/api.js` lama. Pastikan file baru sudah ter-upload, lalu purge cache.

## Data, backup, dan reset

- Database pusat: `data/uangku.db` (SQLite, mode WAL) untuk akun, token,
  demo, dan audit admin.
- Database akun: `data/accounts/{user_id}_{username}.db` (SQLite, mode WAL)
  untuk kategori, transaksi, kendaraan, anggaran, dan pengaturan pengguna.
- Session PHP: `data/sessions/`.
- Folder `data/` **di luar** document root, jadi tidak bisa diakses lewat URL.

**Backup aman (SSH):**

```sh
STAMP=$(date +%Y%m%d-%H%M)
mkdir -p "/volume1/backup/uangku-$STAMP"
sudo sqlite3 /volume1/web/uangku-web/data/uangku.db \
  ".backup '/volume1/backup/uangku-$STAMP/uangku.db'"
sudo mkdir -p "/volume1/backup/uangku-$STAMP/accounts"
for f in /volume1/web/uangku-web/data/accounts/*.db; do
  [ -e "$f" ] || continue
  sudo sqlite3 "$f" ".backup '/volume1/backup/uangku-$STAMP/accounts/$(basename "$f")'"
done
```

**Backup manual:** hentikan akses aplikasi lalu salin `uangku.db*`,
seluruh `data/accounts/*.db*`, dan `data/sessions/*` bersamaan (jangan hanya
`.db` saat WAL aktif).

**Reset total:** hapus `data/uangku.db*`, `data/accounts/*`, dan
`data/sessions/*`, lalu akses ulang.
Akun demo **tidak** dibuat otomatis; demo baru hanya muncul saat tombol
**Coba akun demo** ditekan. Akun pengguna permanen juga ikut terhapus.

## Membersihkan akun demo

Akun demo per-browser memang dirancang untuk publik dan akan kedaluwarsa sendiri.
Jika ingin membersihkan semuanya sekarang (termasuk akun lama `demo`):

```sh
sudo php /volume1/web/uangku-web/bin/remove-demo.php
```

Script menghapus semua user yang terdaftar di `demo_accounts` plus username `demo`.
Transaksi, kategori, dan anggaran ikut terhapus (ON DELETE CASCADE), sedangkan akun
pengguna permanen tidak tersentuh. Demo baru hanya dibuat saat tombol demo ditekan.

Alternatif via sqlite3:

```sh
sudo sqlite3 /volume1/web/uangku-web/data/uangku.db \
  "PRAGMA foreign_keys=ON;
   DELETE FROM users WHERE id IN (SELECT user_id FROM demo_accounts);
   DELETE FROM users WHERE username='demo';"
```

## Uji cepat setelah deploy

Buka:

```
https://arifnurrohim.my.id/api/index.php?r=health
```

Harus muncul JSON:

```json
{"ok":true,"service":"uangku-php"}
```

Lalu cek login, ringkasan, tambah transaksi, anggaran, grafik, pengaturan,
kategori, serta ekspor/impor CSV dari UI. Cek juga panel admin:

- Instalasi baru tanpa admin: buka `/admin` → tampil halaman **Setup Admin**,
  lalu buat akun admin pertama dan pastikan halaman setup tidak bisa dipakai
  lagi setelahnya.
- Buka `/admin` tanpa login setelah ada admin → harus diarahkan ke
  `/admin/login`.
- Buka `/admin` saat masuk sebagai akun biasa → diarahkan ke form login admin;
  mencoba login dengan akun biasa → pesan **Akun ini bukan admin**.
- Login sebagai admin → dashboard admin tampil.
- Setelah login admin, buka situs publik → sesi akun regular sebelumnya tetap
  aktif. Logout admin juga tidak menghapus sesi regular tersebut.
- **Admin → Pengaturan** → toggle urutan menu nonaktif: akun lama dan baru
  mengikuti urutan admin; toggle aktif: urutan custom pengguna dapat dipakai.

Endpoint tambahan:

```
?r=settings
?r=stats/monthly&month=2026-12&months=6
?r=transactions/export
?r=vehicles
?r=vehicles/1
POST ?r=vehicles/1/expenses
PUT ?r=vehicles/1/expenses/6
```

`GET/PUT ?r=settings` juga menerima `transactionTimeEnabled` (boolean),
`language` (`id` atau `en`), dan `addButtonPosition` (`header`, `right`, atau
`left`). Nilai yang tidak valid ditolak dengan HTTP 400.

Kategori dapat dihubungkan ke kendaraan lewat `POST ?r=categories` atau
`PUT ?r=categories/1` dengan field `vehicleId`. Kirim `vehicleId: null` untuk
melepas hubungan. Saat kategori sudah terhubung, `POST ?r=transactions` menerima
field tambahan `vehicleExpenseType`, `odometer`, `liters`, `fuelLevelPercent`,
dan `fullTank`; kendaraan mengikuti kategori tersebut. Antarmuka web mengisi
level tangki dalam liter lalu mengirim hasil konversinya sebagai
`fuelLevelPercent`.

Impor CSV memakai `POST ?r=transactions/import` dengan body JSON `{ "csv": "..." }`.
Kolom dasar yang wajib: `Tanggal`, `Jenis`, `Nominal`. Kolom kendaraan opsional:
`Kendaraan`, `JenisKendaraan`, `TipeBiaya`, `Odometer`, `Liter`, `LevelTangki`,
`FullTank`, `Tangki`, `OdometerAwal`, `IntervalOliKm`, dan `IntervalOliBulan`.
Kendaraan baru otomatis dibuat dari kolom metadata. Kolom `LevelTangki` pada
CSV tetap memakai persen (0–100).

## API aplikasi Android (token)

Aplikasi mobile memakai Bearer token, bukan cookie session. Ambil token:

```http
POST ?r=auth/token
Content-Type: application/json

{"username":"nama","password":"rahasia","deviceName":"Android"}
```

Simpan `token` dari respons, lalu kirim pada setiap request mobile:

```http
Authorization: Bearer <token>
```

Endpoint mobile:

```
GET  ?r=sync                 snapshot settings, kategori, transaksi, anggaran
POST ?r=auth/demo-token      buat akun demo + Bearer token (TTL mengikuti demo)
POST ?r=auth/logout          revoke token / hapus akun demo
```

Akun demo tidak dapat memakai `auth/token` dengan username/password, tetapi dapat
membuat sesi mobile lewat `auth/demo-token`. Token akun permanen kedaluwarsa
default 180 hari dan dapat diatur lewat environment `UANGKU_TOKEN_TTL_DAYS`
(1–3650).
Pastikan `public/.htaccess` tetap meneruskan header `Authorization`.

## Troubleshooting

| Gejala | Penyebab & solusi |
|---|---|
| `Folder data/ tidak dapat ditulis` | Perbaiki owner/izin `data/` (langkah 2). Pastikan user `http`/`nobody` punya Write. |
| HTTP 500 | Ekstensi `pdo_sqlite`/`sqlite3` belum aktif di profil PHP. Cek log Web Station / Apache. |
| Halaman putih atau CSS tidak muncul | Document root salah. Harus `.../public`, bukan folder induk. |
| `api/index.php?r=health` 404 | PHP belum aktif untuk service, atau document root bukan `public`. |
| Login berhasil tapi kembali ke login | Cookie/session gagal. Pastikan HTTPS aktif, folder `data/sessions` bisa ditulis, dan jam server benar. |
| Data hilang setelah restart | `data/` terhapus/tertimpa saat update. Backup sebelum update; jangan hapus folder `data`, `data/accounts/`, atau `data/sessions/`. |
| Demo tiba-tiba logout / data kosong | Sudah lewat 24 jam sejak demo dibuat. Klik **Coba akun demo** lagi untuk sesi baru. |
| Demo device lain berbeda | Normal. Tiap browser punya akun demo terpisah lewat cookie session; bukan satu akun global. |
| Ingin demo tidak reset | Ubah `demo_ttl_seconds()` di `public/api/index.php` menjadi durasi lebih panjang (maksimal 168 jam pada implementasi ini). |
| `api.demo is not a function` | `js/api.js` lama masih di-cache browser atau Cloudflare. Upload file terbaru, hard reload, lalu purge cache Cloudflare. |
| Ikon Font Awesome tidak tampil | Pastikan folder `public/assets/fontawesome/` ikut ter-upload (CSS + `webfonts/*.woff2`). Cek URL `/assets/fontawesome/css/all.min.css`. |
| Impor CSV ditolak | Baca pesan baris yang error. Wajib ada kolom Tanggal, Jenis, Nominal; tanggal `YYYY-MM-DD`; waktu `HH:MM`; jenis Pemasukan/Pengeluaran. Untuk baris kendaraan, isi `Kendaraan`, `TipeBiaya`, dan untuk BBM isi `Odometer`, `Liter`, serta `LevelTangki`. |

## Pengembangan lokal (opsional)

Dari folder `uangku-web`:

```sh
php -S 127.0.0.1:8080 -t public router.php
```

Lalu buka `http://127.0.0.1:8080`. Jika folder data tidak writable di lingkungan
tertentu, arahkan ke lokasi lain:

```sh
UANGKU_DATA_DIR=/tmp/uangku-data \
UANGKU_SESSION_DIR=/tmp/uangku-sessions \
php -S 127.0.0.1:8080 -t public router.php
```

Zona waktu default `Asia/Jakarta`. Ubah baris `date_default_timezone_set(...)` di
`public/api/index.php` bila perlu.

## Catatan keamanan

- Jangan pernah menaruh `data/` di dalam `public/`.
- Wajib HTTPS agar cookie session tidak dikirim lewat koneksi terbuka.
- Gunakan kata sandi admin yang kuat dan jangan membagikan URL `/admin`.
  Segera klaim akun admin pertama setelah instalasi baru agar halaman setup
  tidak terbuka untuk orang lain. Panel admin memakai session server-side dan
  CSRF; jangan menonaktifkan `public/.htaccess` karena header `Authorization`
  mobile juga bergantung padanya.
- Akun admin memiliki akses penuh ke seluruh data pengguna. Berikan akses admin
  hanya ke akun tepercaya.
- Demo publik otomatis kedaluwarsa (24 jam) dan dibatasi 50 akun. Jika tidak
  ingin ada demo sama sekali, nonaktifkan lewat `DISABLE_DEMO=1`.
- Simpan backup database di lokasi lain dan batasi aksesnya.
