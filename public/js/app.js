(function () {
  'use strict';

  const $ = (selector, root) => (root || document).querySelector(selector);
  const view = () => $('#view');

  const MONTHS_ID = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  const MONTHS_SHORT_ID = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];
  const MONTHS_EN = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const MONTHS_SHORT_EN = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  let MONTHS = MONTHS_ID;
  let MONTHS_SHORT = MONTHS_SHORT_ID;

  const DAYS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const DAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const ICON_TONES = {
    primary: 'bg-light-surface-container-low text-light-primary',
    secondary: 'bg-light-secondary-container text-light-on-secondary-container',
    success: 'bg-success-container text-on-success-container',
    warning: 'bg-warning-container text-on-warning-container',
  };

  const DEFAULT_QUICK_AMOUNTS = [25000, 50000, 100000, 250000];
  const MAX_QUICK_AMOUNTS = 12;
  const SETTINGS_SECTION_META = {
    budgetPeriod: { label: 'Periode anggaran', icon: 'calendar_month' },
    features: { label: 'Fitur', icon: 'toggle_on' },
    appearance: { label: 'Tampilan', icon: 'palette' },
    addButton: { label: 'Tombol tambah transaksi', icon: 'add_circle' },
    language: { label: 'Bahasa', icon: 'translate' },
    csv: { label: 'Ekspor & impor CSV', icon: 'swap_vert' },
    session: { label: 'Sesi', icon: 'logout' },
    categories: { label: 'Kategori', icon: 'category' },
    quickAmounts: { label: 'Nominal cepat', icon: 'payments' },
  };
  const SETTINGS_SECTION_KEYS = Object.keys(SETTINGS_SECTION_META);

  const CHIP_ACTIVE =
    'inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md transition-colors duration-state-change';
  const CHIP_INACTIVE =
    'inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low transition-colors duration-state-change';

  const CAT_CHIP_ACTIVE =
    'inline-flex items-center gap-2 px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md transition-colors duration-state-change';
  const CAT_CHIP_INACTIVE =
    'inline-flex items-center gap-2 px-4 py-2 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low transition-colors duration-state-change';

  const state = {
    user: null,
    categories: null,
    route: 'ringkasan',
    txFilter: 'all',
    txQuery: '',
    txData: null,
    budgetMonth: monthNow(),
    budgetData: null,
    graphMonth: monthNow(),
    graphMonths: 6,
    graphData: null,
    fiscalStartDay: 1,
    settings: null,
    language: 'id',
    showAdd: true,
    loadToken: 0,
  };

  const TRANSLATIONS = {
    en: {
      "UangKu — Pencatat Pengeluaran": "UangKu — Expense Tracker",
      "Memuat UangKu…": "Loading UangKu…",
      "Navigasi utama": "Main navigation",
      "Navigasi bawah": "Bottom navigation",
      "Keuangan pribadi": "Personal finance",
      "Logout": "Log out",
      "Ringkasan": "Overview",
      "Riwayat transaksi": "Transaction history",
      "Riwayat": "History",
      "Anggaran kategori": "Category budgets",
      "Anggaran": "Budgets",
      "Grafik bulanan": "Monthly chart",
      "Grafik": "Chart",
      "Kendaraan": "Vehicles",
      "Pengaturan": "Settings",
      "Atur": "Settings",
      "Catat pengeluaran": "Add expense",
      "Metrik utama": "Key metrics",
      "Navigasi": "Navigation",
      "Terjadi kesalahan.": "Something went wrong.",
      "Coba lagi": "Try again",
      "Batal": "Cancel",
      "Tambah": "Add",
      "Edit": "Edit",
      "Hapus": "Delete",
      "Kembali": "Back",
      "Simpan perubahan": "Save changes",
      "Simpan pengeluaran": "Save expense",
      "Simpan pemasukan": "Save income",
      "Simpan anggaran": "Save budget",
      "Simpan periode": "Save period",
      "Simpan biaya": "Save cost",
      "Menyimpan…": "Saving…",
      "Pengeluaran": "Expense",
      "Pemasukan": "Income",
      "Masuk": "In",
      "Keluar": "Out",
      "Semua": "All",
      "Hari ini": "Today",
      "Kemarin": "Yesterday",
      "Belum diatur": "Not set",
      "Tanpa kategori": "Uncategorized",
      "Tanpa kendaraan": "No vehicle",
      "Lainnya": "Other",
      "Mobil": "Car",
      "Motor": "Motorcycle",
      "Bensin": "Gasoline",
      "Diesel": "Diesel",
      "Listrik": "Electric",
      "Hybrid": "Hybrid",
      "Bahan bakar": "Fuel",
      "Servis": "Service",
      "Ganti oli": "Oil change",
      "Asuransi": "Insurance",
      "Pajak": "Tax",
      "Pembelian": "Purchase",
      "Aksesori": "Accessories",
      "Biru": "Blue",
      "Koral": "Coral",
      "Hijau": "Green",
      "Kuning": "Yellow",
      "Terang": "Light",
      "Gelap": "Dark",
      "Aktif": "On",
      "Nonaktif": "Off",
      "Opsional": "Optional",
      "Ringkasan keuangan": "Financial overview",
      "Belum ada anggaran bulan ini": "No budget this month",
      "{percent}% dari anggaran {amount}": "{percent}% of {amount} budget",
      "Sisa saldo saat ini": "Current balance",
      "Selisih pemasukan dan pengeluaran": "Income minus expenses",
      "Pengeluaran bulan ini": "Expenses this month",
      "Pemasukan bulan ini": "Income this month",
      "Total pemasukan {month}": "Total income for {month}",
      "Arus keluar 7 hari terakhir": "Outflow in the last 7 days",
      "Total minggu ini {total} · Rata-rata {average} / hari": "This week total {total} · Average {average} / day",
      "Kelola": "Manage",
      "Belum ada aktivitas atau anggaran bulan ini.": "No activity or budget this month.",
      "{spent} / belum diatur": "{spent} / not set",
      "Belum ada transaksi": "No transactions yet",
      "Mulai catat pengeluaran atau pemasukan pertamamu.": "Start recording your first expense or income.",
      "Catat sekarang": "Record now",
      "Transaksi terakhir": "Recent transactions",
      "Lihat semua transaksi": "View all transactions",
      "Semua transaksi": "All transactions",
      "Cari transaksi": "Search transactions",
      "Cari kopi, ojek, atau tagihan…": "Search coffee, rides, or bills…",
      "Tidak ada transaksi": "No transactions",
      "Coba ubah kata kunci atau filter kategori.": "Try changing the keyword or category filter.",
      "Belum ada transaksi tercatat.": "No transactions recorded yet.",
      "{count} transaksi": "{count} transactions",
      "Keluar {expense} · Masuk {income}": "Out {expense} · In {income}",
      "Periode sebelumnya": "Previous period",
      "Periode berikutnya": "Next period",
      "Hapus transaksi ini? Tindakan tidak bisa dibatalkan.": "Delete this transaction? This cannot be undone.",
      "Transaksi dihapus.": "Transaction deleted.",
      "Ubah transaksi": "Edit transaction",
      "Edit transaksi": "Edit transaction",
      "Jenis": "Type",
      "Nominal (IDR)": "Amount (IDR)",
      "Kategori": "Category",
      "Tanggal": "Date",
      "Waktu": "Time",
      "Catatan": "Note",
      "Contoh: Kopi pagi atau bayar parkir": "Example: Morning coffee or parking",
      "Masukkan nominal lebih dari 0.": "Enter an amount greater than 0.",
      "Pilih kategori pengeluaran.": "Choose an expense category.",
      "Transaksi diperbarui.": "Transaction updated.",
      "Total sisa anggaran bulan ini": "Remaining budget this month",
      "{percent}% terpakai": "{percent}% used",
      "{spent} dari {budget}": "{spent} of {budget}",
      "Rincian anggaran per kategori": "Budget details by category",
      "Lewat {amount}": "Over {amount}",
      "Sisa {amount}": "Remaining {amount}",
      "Batas {amount}": "Limit {amount}",
      "Atur anggaran": "Set budget",
      "Kategori baru": "New category",
      "Batas anggaran (IDR)": "Budget limit (IDR)",
      "Isi 0 untuk menghapus anggaran kategori ini.": "Enter 0 to remove this category budget.",
      "Anggaran disimpan.": "Budget saved.",
      "Atur anggaran {name}": "Set {name} budget",
      "Kategori pengeluaran": "Expense category",
      "Edit kategori": "Edit category",
      "Tambah kategori baru": "Add new category",
      "Nama kategori": "Category name",
      "mis. Kesehatan": "e.g. Health",
      "Ikon": "Icon",
      "Ikon dasar": "Basic icons",
      "Emoji kategori": "Category emojis",
      "Warna": "Color",
      "Tambah kategori": "Add category",
      "Kelola kategori": "Manage categories",
      "Kelola nama, ikon, dan warna kategori dari dialog.": "Manage category names, icons, and colors from a dialog.",
      "Nama kategori wajib diisi.": "Category name is required.",
      "Kategori diperbarui.": "Category updated.",
      "Kategori ditambahkan.": "Category added.",
      "Hapus kategori \"{name}\"? Transaksi lama akan menjadi Tanpa kategori dan anggaran kategori ini ikut terhapus.": "Delete category \"{name}\"? Old transactions will become Uncategorized and this category budget will also be deleted.",
      "Kategori dihapus.": "Category deleted.",
      "Belum ada kategori. Tambahkan kategori pertamamu.": "No categories yet. Add your first category.",
      "Belum ada kategori. Tambahkan kategori di halaman pengaturan.": "No categories yet. Add a category on the settings page.",
      "Belum ada kategori pengeluaran.": "No expense categories yet.",
      "{count} kategori pengeluaran": "{count} expense categories",
      "Catat transaksi": "Record transaction",
      "Transaksi baru": "New transaction",
      "Catat pengeluaran baru": "Record new expense",
      "Catat pemasukan baru": "Record new income",
      "Kendaraan terhubung": "Linked vehicle",
      "Jenis biaya kendaraan": "Vehicle expense type",
      "Odometer (km, opsional)": "Odometer (km, optional)",
      "Bahan bakar (liter)": "Fuel (liters)",
      "Level tangki setelah isi": "Tank level after refueling",
      "Pemasukan tersimpan.": "Income saved.",
      "Pengeluaran tersimpan.": "Expense saved.",
      "Odometer kendaraan tidak valid.": "Vehicle odometer is invalid.",
      "Jumlah liter wajib diisi untuk bahan bakar.": "Liters are required for fuel.",
      "Level tangki harus antara 0 dan 100 persen.": "Tank level must be between 0 and 100 percent.",
      "Level tangki harus antara 0 dan {max} liter.": "Tank level must be between 0 and {max} liters.",
      "Atur kapasitas tangki kendaraan di menu Kendaraan untuk mencatat level tangki dalam liter.": "Set the vehicle's tank capacity in the Vehicles menu to record tank level in liters.",
      "Level tangki setelah isi (L)": "Tank level after refueling (L)",
      "Preferensi": "Preferences",
      "Periode anggaran": "Budget period",
      "Tentukan tanggal mulai siklus bulanan (1–31). Label periode mengikuti bulan mulai.": "Set the monthly cycle start date (1–31). Period labels follow the start month.",
      "Tanggal mulai (1–31)": "Start date (1–31)",
      "Tanggal 29–31 otomatis mengikuti akhir bulan bila bulan lebih pendek.": "Dates 29–31 automatically follow the end of shorter months.",
      "Periode saat ini": "Current period",
      "Fitur": "Features",
      "Aktifkan atau sembunyikan modul sesuai kebutuhanmu.": "Enable or hide modules as needed.",
      "Menu anggaran, grafik kategori, dan pengingat batas belanja.": "Budget menu, category chart, and spending-limit reminders.",
      "Catat bahan bakar, servis, dan pengingat perawatan kendaraan.": "Track fuel, service, and vehicle maintenance reminders.",
      "Input waktu transaksi": "Transaction time input",
      "Tampilkan kolom waktu saat mencatat transaksi baru.": "Show the time field when recording new transactions.",
      "Tampilan": "Appearance",
      "Preferensi tema disimpan di perangkat ini.": "Theme preference is saved on this device.",
      "Bahasa": "Language",
      "Pilih bahasa antarmuka.": "Choose the interface language.",
      "Urutan menu": "Menu order",
      "Ubah urutan tampilan kartu pengaturan.": "Change the display order of settings cards.",
      "Atur urutan": "Arrange order",
      "Urutan menu Pengaturan": "Settings menu order",
      "Atur urutan kartu di halaman Pengaturan sesuai kebutuhanmu.": "Arrange the cards on the Settings page to suit your needs.",
      "Urutan default mengikuti pengaturan admin.": "The default order follows the admin settings.",
      "Naik": "Move up",
      "Turun": "Move down",
      "Naikkan {name}": "Move {name} up",
      "Turunkan {name}": "Move {name} down",
      "Kembalikan default": "Reset to default",
      "Simpan urutan": "Save order",
      "Urutan menu disimpan.": "Menu order saved.",
      "Indonesia": "Indonesian",
      "Ekspor &amp; impor CSV": "Export &amp; import CSV",
      "Ekspor & impor CSV": "Export & import CSV",
      "Cadangkan seluruh transaksi, atau pulihkan dari file CSV.": "Back up all transactions or restore from a CSV file.",
      "Ekspor semua transaksi (.csv)": "Export all transactions (.csv)",
      "Impor akan": "Import will",
      "mengganti seluruh transaksi": "replace all transactions",
      "yang ada. Buat ekspor terlebih dahulu sebagai cadangan.": "that exist. Create an export first as a backup.",
      "Impor dan ganti transaksi": "Import and replace transactions",
      "Periode anggaran disimpan.": "Budget period saved.",
      "Tanggal mulai harus antara 1 dan 31.": "Start date must be between 1 and 31.",
      "Fitur diaktifkan.": "Feature enabled.",
      "Fitur dinonaktifkan.": "Feature disabled.",
      "Bahasa disimpan.": "Language saved.",
      "{count} transaksi diekspor.": "{count} transactions exported.",
      "Impor \"{name}\" akan MENGGANTI seluruh transaksi saat ini. Lanjutkan?": "Import \"{name}\" will REPLACE all current transactions. Continue?",
      "{count} transaksi diimpor.{created}": "{count} transactions imported.{created}",
      "{count} kategori baru dibuat.": "{count} new categories created.",
      "Analisis": "Analysis",
      "Perbandingan per periode": "Comparison by period",
      "Proporsi kategori": "Category proportion",
      "Ringkasan {count} periode": "Summary of {count} periods",
      "Total pemasukan, pengeluaran, dan selisih.": "Total income, expenses, and net.",
      "Rata-rata / bulan": "Average / month",
      "Arus kas bersih": "Net cash flow",
      "{count} periode": "{count} periods",
      "Rata-rata pengeluaran {amount} per periode.": "Average expense {amount} per period.",
      "Belum ada pengeluaran pada periode ini.": "No expenses in this period.",
      "Selisih": "Net",
      "6 bulan": "6 months",
      "12 bulan": "12 months",
      "Garasi": "Garage",
      "Detail kendaraan": "Vehicle details",
      "Pantau konsumsi BBM dan jadwal perawatan kendaraanmu.": "Track fuel consumption and vehicle maintenance schedules.",
      "Tambah kendaraan": "Add vehicle",
      "Belum ada kendaraan": "No vehicles yet",
      "Tambahkan kendaraan untuk mencatat bahan bakar, servis, dan biaya perawatan.": "Add a vehicle to track fuel, service, and maintenance costs.",
      "Kategori → Kendaraan": "Category → Vehicle",
      "Hubungkan kendaraan ke kategori agar transaksi baru di kategori itu bisa mencatat BBM dan odometer.": "Link a vehicle to a category so new transactions in that category can record fuel and odometer.",
      "Transaksi baru di kategori ini terhubung ke kendaraan.": "New transactions in this category are linked to a vehicle.",
      "Belum terhubung ke kendaraan.": "Not linked to a vehicle yet.",
      "Total biaya": "Total cost",
      "Odometer": "Odometer",
      "Oli: {due}": "Oil: {due}",
      "Buka detail": "Open details",
      "Edit kendaraan": "Edit vehicle",
      "Target {km} km": "Target {km} km",
      "{km} km lagi": "{km} km to go",
      "Lewat {km} km": "Over {km} km",
      "{days} hari lagi": "{days} days left",
      "Lewat {days} hari": "{days} days overdue",
      "Jatuh tempo hari ini": "Due today",
      "Hapus kendaraan \"{name}\"? Semua catatan biaya kendaraan ini juga akan dihapus.": "Delete vehicle \"{name}\"? All cost records for this vehicle will also be deleted.",
      "Kendaraan dihapus.": "Vehicle deleted.",
      "Hapus catatan biaya kendaraan ini?": "Delete this vehicle cost record?",
      "Biaya kendaraan dihapus.": "Vehicle cost deleted.",
      "Kategori {name} terhubung ke {vehicle}.": "Category {name} linked to {vehicle}.",
      "Kendaraan dilepas dari kategori {name}.": "Vehicle unlinked from category {name}.",
      "Nama kendaraan": "Vehicle name",
      "mis. Avanza keluarga": "e.g. Family Avanza",
      "Nomor polisi": "License plate",
      "Kapasitas tangki (L)": "Tank capacity (L)",
      "Odometer awal (km)": "Starting odometer (km)",
      "Interval oli (km)": "Oil interval (km)",
      "Interval oli (bulan)": "Oil interval (months)",
      "Nama kendaraan wajib diisi.": "Vehicle name is required.",
      "Kendaraan diperbarui.": "Vehicle updated.",
      "Kendaraan ditambahkan.": "Vehicle added.",
      "Edit biaya kendaraan": "Edit vehicle cost",
      "Catat biaya kendaraan": "Record vehicle cost",
      "Jenis biaya": "Cost type",
      "Kategori (opsional)": "Category (optional)",
      "Jumlah liter": "Liters",
      "Tangki penuh": "Full tank",
      "mis. Pertamax di SPBU depan": "e.g. Fuel at the station",
      "Nominal harus lebih dari 0.": "Amount must be greater than 0.",
      "Biaya kendaraan diperbarui.": "Vehicle cost updated.",
      "Biaya kendaraan disimpan.": "Vehicle cost saved.",
      "Rata-rata konsumsi": "Average consumption",
      "Konsumsi terakhir {value}": "Last consumption {value}",
      "Total BBM": "Total fuel",
      "{count} pengisian BBM": "{count} refuels",
      "{count} catatan pengisian": "{count} refuel records",
      "Jadwal oli": "Oil schedule",
      "Atur interval oli": "Set oil interval",
      "Kapasitas tangki": "Tank capacity",
      "Odometer awal {km} km": "Starting odometer {km} km",
      "Pengingat perawatan": "Maintenance reminders",
      "Berdasarkan catatan servis kendaraan.": "Based on vehicle service records.",
      "Biaya 8 minggu": "8-week costs",
      "Total pengeluaran kendaraan per minggu.": "Total vehicle expenses per week.",
      "Riwayat bahan bakar": "Fuel history",
      "Konsumsi dihitung antar pengisian full tank.": "Consumption is calculated between full-tank refuels.",
      "Belum ada catatan bahan bakar.": "No fuel records yet.",
      "Biaya terbaru": "Recent costs",
      "Belum ada biaya kendaraan.": "No vehicle costs yet.",
      "Catat biaya": "Record cost",
      "Edit biaya": "Edit cost",
      "Hapus biaya": "Delete cost",
      "setelah": "after",
      "tangki penuh": "full tank",
      "Baris": "Row",
      "Hapus transaksi": "Delete transaction",
      "Tombol tambah transaksi": "Add transaction button",
      "Pilih posisi tombol tambah transaksi baru.": "Choose where the new transaction button appears.",
      "Header": "Header",
      "Floating kanan": "Floating right",
      "Floating kiri": "Floating left",
      "Kanan": "Right",
      "Kiri": "Left",
      "Sesi": "Session",
      "Keluar dari akun ini di perangkat ini.": "Log out of this account on this device.",
      "Keluar dari akun ini?": "Log out of this account?",
      "Konfirmasi": "Confirmation",
      "Ya": "Yes",
      "Tidak": "No",
      "Posisi tombol disimpan.": "Button position saved.",
      "Hapus kategori": "Delete category",
      "{month}: masuk {income}, keluar {expense}": "{month}: in {income}, out {expense}",
      "sisa {km} km": "{km} km remaining",
      "Total biaya {amount}": "Total cost {amount}",
      "Terbakar {burned} L · {distance} km": "Burned {burned} L · {distance} km",
      "Odometer saat ini": "Current odometer",
      "Odometer (km)": "Odometer (km)",
      "Nominal cepat": "Quick amounts",
      "Atur nominal yang tampil sebagai tombol cepat saat mencatat transaksi.": "Set the amounts shown as quick buttons when recording transactions.",
      "{count} nominal cepat": "{count} quick amounts",
      "Kelola nominal cepat": "Manage quick amounts",
      "Tambah nominal": "Add amount",
      "Tambah nominal cepat": "Add quick amount",
      "Edit nominal cepat": "Edit quick amount",
      "Nominal cepat wajib lebih dari 0.": "Quick amount must be greater than 0.",
      "Nominal cepat sudah ada.": "Quick amount already exists.",
      "Maksimal {count} nominal cepat.": "Maximum {count} quick amounts.",
      "Nominal cepat ditambahkan.": "Quick amount added.",
      "Nominal cepat diperbarui.": "Quick amount updated.",
      "Nominal cepat dihapus.": "Quick amount deleted.",
      "Hapus nominal cepat": "Delete quick amount",
      "Hapus nominal cepat {amount}?": "Delete quick amount {amount}?",
      "Belum ada nominal cepat. Tambahkan nominal pertamamu.": "No quick amounts yet. Add your first amount.",
      "Nominal cepat akan tampil sebagai tombol di formulir transaksi.": "Quick amounts appear as buttons in the transaction form.",
      "Kalkulator": "Calculator",
      "Buka kalkulator": "Open calculator",
      "Nominal pada kalkulator harus lebih dari 0.": "Calculator amount must be greater than 0.",
      "Tidak bisa membagi dengan 0.": "Cannot divide by zero."
},
  };

  function tr(text, vars) {
    const source = String(text == null ? '' : text);
    let out = state.language === 'en' && TRANSLATIONS.en[source]
      ? TRANSLATIONS.en[source]
      : source;
    if (vars) {
      out = out.replace(/\{(\w+)\}/g, (match, key) => (
        vars[key] != null ? String(vars[key]) : match
      ));
    }
    return out;
  }

  function applyLanguage(language) {
    state.language = language === 'en' ? 'en' : 'id';
    MONTHS = state.language === 'en' ? MONTHS_EN : MONTHS_ID;
    MONTHS_SHORT = state.language === 'en' ? MONTHS_SHORT_EN : MONTHS_SHORT_ID;
    document.documentElement.lang = state.language;
    applyShellLanguage();
  }

  function applyShellLanguage() {
    document.title = tr('UangKu — Pencatat Pengeluaran');
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = tr(key);
    });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const key = el.getAttribute('data-i18n-title');
      if (key) el.setAttribute('title', tr(key));
    });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const key = el.getAttribute('data-i18n-aria');
      if (key) el.setAttribute('aria-label', tr(key));
    });
  }

  /* ------------------------------- utilities ------------------------------ */

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => {
      switch (ch) {
        case '&': return '&amp;';
        case '<': return '&lt;';
        case '>': return '&gt;';
        case '"': return '&quot;';
        default: return '&#39;';
      }
    });
  }

  function isEmojiIcon(icon) {
    return /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(String(icon || ''));
  }

  function iconHTML(icon, sizeClass) {
    const safe = esc(icon);
    if (isEmojiIcon(icon)) {
      return `<span class="${sizeClass}" style="font-family:'Noto Color Emoji','Apple Color Emoji','Segoe UI Emoji',sans-serif;line-height:1" aria-hidden="true">${safe}</span>`;
    }
    return `<span class="material-symbols-outlined ${sizeClass}" aria-hidden="true">${safe}</span>`;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function monthNow() {
    return todayStr().slice(0, 7);
  }

  function shiftMonth(month, delta) {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  }

  function monthLabel(month) {
    const [y, m] = month.split('-').map(Number);
    if (!y || !m) return month;
    return `${MONTHS[m - 1]} ${y}`;
  }

  function dateLabel(dateStr) {
    const today = todayStr();
    if (dateStr === today) return tr('Hari ini');
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const y = `${yesterday.getFullYear()}-${pad2(yesterday.getMonth() + 1)}-${pad2(yesterday.getDate())}`;
    if (dateStr === y) return tr('Kemarin');
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return dateStr;
    return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
  }

  function dayLabel(dateStr) {
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return '';
    return (state.language === 'en' ? DAYS_EN : DAYS_ID)[d.getDay()];
  }

  function currentTimeStr() {
    const d = new Date();
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function periodKeyForDate(dateStr, startDay) {
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return String(dateStr).slice(0, 7);
    const day = Math.max(1, Math.min(31, Number(startDay) || 1));
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const lastDay = new Date(year, month, 0).getDate();
    const startDate = Math.min(day, lastDay);
    if (d.getDate() >= startDate) {
      return `${year}-${pad2(month)}`;
    }
    return month === 1 ? `${year - 1}-12` : `${year}-${pad2(month - 1)}`;
  }

  function periodRangeLabel(month, startDay) {
    const [year, m] = month.split('-').map(Number);
    if (!year || !m) return month;
    const day = Math.max(1, Math.min(31, Number(startDay) || 1));

    const monthStart = new Date(year, m - 1, 1);
    const lastDay = new Date(year, m, 0).getDate();
    const start = new Date(year, m - 1, Math.min(day, lastDay));

    const nextMonthStart = new Date(year, m, 1);
    const nextLastDay = new Date(year, m + 1, 0).getDate();
    const nextStart = new Date(year, m, Math.min(day, nextLastDay));
    const end = new Date(nextStart);
    end.setDate(end.getDate() - 1);

    if (start.getDate() === 1 && end.getDate() === new Date(year, m, 0).getDate()) {
      return monthLabel(month);
    }
    const startText = `${start.getDate()} ${MONTHS_SHORT[start.getMonth()]}`;
    const endYear = end.getFullYear() !== year ? ` ${end.getFullYear()}` : '';
    return `${startText} – ${end.getDate()} ${MONTHS_SHORT[end.getMonth()]}${endYear}`;
  }

  function currentTheme() {
    try {
      const stored = localStorage.getItem('uangku-theme');
      if (stored) return ['light', 'dark', 'catppuccin'].includes(stored) ? stored : 'catppuccin';
    } catch (err) {
      /* ignore */
    }
    if (document.documentElement.classList.contains('catppuccin')) return 'catppuccin';
    return document.documentElement.classList.contains('dark') ? 'dark' : 'catppuccin';
  }

  function applyTheme(theme) {
    const value = ['light', 'dark', 'catppuccin'].includes(theme) ? theme : 'catppuccin';
    const dark = value !== 'light';
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.classList.toggle('catppuccin', value === 'catppuccin');
    try {
      localStorage.setItem('uangku-theme', value);
    } catch (err) {
      /* ignore */
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', value === 'catppuccin' ? '#1e1e2e' : dark ? '#111318' : '#00367A');
    }
  }

  function colorToken(color) {
    if (color === 'secondary') return 'secondary';
    if (color === 'success') return 'success';
    if (color === 'warning') return 'warning';
    return 'primary';
  }

  function rupiah(value) {
    const n = Math.round(Math.abs(Number(value) || 0));
    return `Rp ${n.toLocaleString('id-ID')}`;
  }

  function signedRupiah(value, type) {
    const n = Math.round(Math.abs(Number(value) || 0));
    return `${type === 'income' ? '+' : '-'}Rp ${n.toLocaleString('id-ID')}`;
  }

  function balanceText(value) {
    const n = Math.round(Number(value) || 0);
    return `${n < 0 ? '-' : ''}Rp ${Math.abs(n).toLocaleString('id-ID')}`;
  }

  function digitsOnly(value) {
    return String(value || '').replace(/\D/g, '').slice(0, 15);
  }

  function formatDigitsInput(value) {
    const digits = digitsOnly(value);
    if (!digits) return '';
    return Number(digits).toLocaleString('id-ID');
  }

  function quickAmounts() {
    const raw = state.settings && state.settings.quickAmounts;
    const source = Array.isArray(raw) ? raw : DEFAULT_QUICK_AMOUNTS;
    const amounts = [];
    source.forEach((value) => {
      const amount = Number(value);
      if (Number.isSafeInteger(amount) && amount > 0 && i18nSafeAmount(amount) && !amounts.includes(amount)) {
        amounts.push(amount);
      }
    });
    return amounts.slice(0, MAX_QUICK_AMOUNTS);
  }

  function i18nSafeAmount(amount) {
    return amount <= 999999999999999;
  }

  function quickAmountsHTML() {
    return quickAmounts()
      .map(
        (amount) =>
          `<button type="button" data-quick-amount="${amount}" class="quick-amount px-4 py-1.5 rounded-full bg-light-surface-container-low text-light-on-surface font-mono text-mono-sm tabular-nums hover:bg-light-surface-container transition-colors duration-state-change">${rupiah(amount)}</button>`
      )
      .join('');
  }

  function updateQuickAmountSettingCount() {
    const count = $('#settings-quick-amount-count');
    if (count) count.textContent = tr('{count} nominal cepat', { count: quickAmounts().length });
  }

  function calculatorButtonHTML(inputId) {
    return `
      <button type="button" data-calc-target="#${inputId}" title="${tr('Buka kalkulator')}" aria-label="${tr('Buka kalkulator')}" class="w-10 h-10 rounded-full bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0 hover:bg-light-surface-container transition-colors">
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">calculate</span>
      </button>`;
  }

  function bindQuickAmountButtons(root, input) {
    root.querySelectorAll('[data-quick-amount]').forEach((btn) => {
      btn.addEventListener('click', () => {
        input.value = Number(btn.getAttribute('data-quick-amount')).toLocaleString('id-ID');
        input.focus();
      });
    });
  }

  function bindCalculatorButtons(root) {
    root.querySelectorAll('[data-calc-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = $(btn.getAttribute('data-calc-target'));
        if (!input) return;
        openCalculator({
          value: digitsOnly(input.value),
          onApply: (value) => {
            input.value = formatDigitsInput(value);
            input.focus();
          },
        });
      });
    });
  }

  function iconTone(color) {
    return ICON_TONES[color] || ICON_TONES.primary;
  }

  function barColor(status) {
    if (status === 'over') return 'bg-light-error';
    if (status === 'warning') return 'bg-warning';
    return 'bg-light-primary';
  }

  function badgeClass(status) {
    if (status === 'over') return 'bg-light-error-container text-light-on-error-container';
    if (status === 'warning') return 'bg-warning-container text-on-warning-container';
    return 'bg-success-container text-on-success-container';
  }

  function toast(message, type) {
    const root = $('#toast-root');
    if (!root) return;
    const el = document.createElement('div');
    const tone =
      type === 'error'
        ? 'bg-light-error-container text-light-on-error-container'
        : 'bg-light-inverse-surface text-light-inverse-on-surface';
    el.className = `${tone} pointer-events-auto px-4 py-2.5 rounded-full font-label text-label-md transition-all duration-200 opacity-0 translate-y-2`;
    el.textContent = message;
    root.appendChild(el);
    requestAnimationFrame(() => {
      el.classList.remove('opacity-0', 'translate-y-2');
    });
    setTimeout(() => {
      el.classList.add('opacity-0', 'translate-y-2');
      setTimeout(() => el.remove(), 220);
    }, 2800);
  }

  function handleAuthError(err) {
    if (err && err.status === 401) {
      window.location.href = './';
      return true;
    }
    return false;
  }

  function featureEnabled(name) {
    const settings = state.settings || {};
    if (name === 'budget') return settings.budgetEnabled !== false;
    if (name === 'vehicle') return Boolean(settings.vehicleEnabled);
    if (name === 'time') return Boolean(settings.transactionTimeEnabled);
    return true;
  }

  function applyFeatureVisibility() {
    document.querySelectorAll('[data-feature="budget"]').forEach((el) => {
      el.classList.toggle('hidden', !featureEnabled('budget'));
    });
    document.querySelectorAll('[data-feature="vehicle"]').forEach((el) => {
      el.classList.toggle('hidden', !featureEnabled('vehicle'));
    });
  }

  function addButtonPosition() {
    const position = state.settings && state.settings.addButtonPosition;
    return position === 'right' || position === 'left' ? position : 'right';
  }

  function applyAddButtonPosition() {
    const position = addButtonPosition();
    const visible = state.showAdd !== false;
    const headerButton = $('#header-add');
    if (headerButton) {
      headerButton.classList.toggle('hidden', !visible || position !== 'header');
    }
    const floating = $('#floating-add');
    if (!floating) return;
    const floatingVisible = visible && position !== 'header';
    floating.classList.toggle('hidden', !floatingVisible);
    floating.classList.toggle('flex', floatingVisible);
    floating.classList.toggle('floating-add--right', position === 'right');
    floating.classList.toggle('floating-add--left', position === 'left');
  }

  function numText(value, digits) {
    return Number(value || 0).toLocaleString('id-ID', {
      minimumFractionDigits: digits || 0,
      maximumFractionDigits: digits || 0,
    });
  }

  function tankText(value) {
    return Number(value || 0).toLocaleString('id-ID', { maximumFractionDigits: 2 });
  }

  function vehicleKindLabel(kind) {
    if (kind === 'motorcycle') return tr('Motor');
    if (kind === 'other') return tr('Lainnya');
    return tr('Mobil');
  }

  function vehicleFuelLabel(fuel) {
    if (fuel === 'diesel') return tr('Diesel');
    if (fuel === 'electric') return tr('Listrik');
    if (fuel === 'hybrid') return tr('Hybrid');
    if (fuel === 'other') return tr('Lainnya');
    return tr('Bensin');
  }

  function vehicleExpenseLabel(type) {
    const labels = {
      fuel: tr('Bahan bakar'),
      service: tr('Servis'),
      oil: tr('Ganti oli'),
      insurance: tr('Asuransi'),
      tax: tr('Pajak'),
      purchase: tr('Pembelian'),
      accessories: tr('Aksesori'),
      other: tr('Lainnya'),
    };
    return labels[type] || labels.other;
  }

  function vehicleExpenseIcon(type) {
    const icons = {
      fuel: 'local_gas_station',
      service: 'build',
      oil: 'oil_barrel',
      insurance: 'verified_user',
      tax: 'receipt_long',
      purchase: 'directions_car',
      accessories: 'handyman',
      other: 'more_horiz',
    };
    return icons[type] || icons.other;
  }

  function normalizedCategoryName(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  function autoVehicleCategoryId(vehicle, type, categories) {
    const vehicleName = normalizedCategoryName(vehicle.name);
    const byName = (...names) => {
      const wanted = names.map(normalizedCategoryName);
      return categories.find((cat) => wanted.includes(normalizedCategoryName(cat.name)));
    };
    const has = (...parts) => (cat) => {
      const name = normalizedCategoryName(cat.name);
      return parts.every((part) => name.includes(normalizedCategoryName(part)));
    };

    if (type === 'fuel') {
      if (vehicle.kind === 'car') {
        return byName('FuelCar') || byName('Fuel') || categories.find(has('fuel')) || null;
      }
      return byName('Fuel') || categories.find((cat) => {
        const name = normalizedCategoryName(cat.name);
        return name.includes('fuel') && !name.includes('car');
      }) || byName('FuelCar') || null;
    }
    if (type === 'oil') {
      return categories.find(has('oil', vehicleName))
        || categories.find(has('oli', vehicleName))
        || null;
    }
    if (type === 'insurance' || type === 'tax') {
      return byName('Tax & Bills') || byName(tr('Pajak')) || byName(tr('Asuransi')) || byName('Insurance') || null;
    }
    if (type === 'other') {
      return byName('Other') || byName(tr('Lainnya')) || null;
    }
    return null;
  }

  function vehicleExpenseTypeFromCategoryName(name) {
    const key = normalizedCategoryName(name);
    if (key.includes('fuel')) return 'fuel';
    if (key.includes('oil') || key.includes('oli')) return 'oil';
    if (key.includes('insurance') || key.includes('asuransi')) return 'insurance';
    if (key.includes('tax') || key.includes('pajak')) return 'tax';
    if (key.includes('service') || key.includes('servis')) return 'service';
    if (key.includes('accessor') || key.includes('aksesori')) return 'accessories';
    if (key.includes('purchase') || key.includes('pembelian')) return 'purchase';
    return 'other';
  }

  function transactionTitle(t) {
    if (t.note) return t.note;
    if (t.vehicleId) return vehicleExpenseLabel(t.vehicleExpenseType);
    return t.categoryName;
  }

  function transactionSubtitle(t) {
    if (t.vehicleId) {
      return t.vehicleName
        ? `${vehicleExpenseLabel(t.vehicleExpenseType)} · ${t.vehicleName}`
        : vehicleExpenseLabel(t.vehicleExpenseType);
    }
    return t.categoryName;
  }

  function transactionIcon(t) {
    return t.vehicleId ? vehicleExpenseIcon(t.vehicleExpenseType) : t.icon;
  }

  function transactionTone(t) {
    if (t.type === 'income') return 'success';
    return t.vehicleId ? 'primary' : t.color;
  }

  function statusTone(status) {
    if (status === 'over' || status === 'critical') {
      return 'bg-light-error-container text-light-on-error-container';
    }
    if (status === 'warning') return 'bg-warning-container text-on-warning-container';
    return 'bg-success-container text-on-success-container';
  }

  function dueText(info) {
    if (!info) return tr('Belum diatur');
    const date = info.date || info.nextDate;
    const days = Number(info.daysRemaining != null ? info.daysRemaining : info.days);
    if (!date) {
      const km = Number(info.remainingKm);
      if (!Number.isFinite(km)) return tr('Belum diatur');
      if (km <= 0) return tr('Lewat {km} km', { km: numText(Math.abs(km)) });
      return tr('{km} km lagi', { km: numText(km) });
    }
    if (!Number.isFinite(days)) return date;
    if (days < 0) return tr('Lewat {days} hari', { days: Math.abs(days) });
    if (days === 0) return tr('Jatuh tempo hari ini');
    return tr('{days} hari lagi', { days });
  }

  function loadingView() {
    return `
      <div class="animate-pulse flex flex-col gap-gutter-lg" aria-hidden="true">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-gutter-lg">
          <div class="h-36 rounded-xl bg-light-surface-container"></div>
          <div class="h-36 rounded-xl bg-light-surface-container"></div>
          <div class="h-36 rounded-xl bg-light-surface-container"></div>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
          <div class="lg:col-span-7 h-64 rounded-xl bg-light-surface-container"></div>
          <div class="lg:col-span-5 h-64 rounded-xl bg-light-surface-container"></div>
        </div>
      </div>`;
  }

  function errorView(message) {
    return `
      <div class="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/50 p-8 flex flex-col items-center gap-3 text-center">
        <div class="w-12 h-12 rounded-full bg-light-error-container text-light-on-error-container flex items-center justify-center">
          <span class="material-symbols-outlined text-[24px]" aria-hidden="true">error</span>
        </div>
        <p class="font-body text-body-md text-light-on-surface">${esc(message || tr('Terjadi kesalahan.'))}</p>
        <button type="button" data-retry class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">refresh</span>
          <span>${tr('Coba lagi')}</span>
        </button>
      </div>`;
  }

  function emptyState(icon, title, description, action) {
    return `
      <div class="flex flex-col items-center gap-2 text-center py-10 px-4">
        <div class="w-12 h-12 rounded-full bg-light-surface-container-low text-light-primary flex items-center justify-center">
          <span class="material-symbols-outlined text-[24px]" aria-hidden="true">${icon}</span>
        </div>
        <p class="font-title text-title-md text-light-on-surface">${esc(title)}</p>
        <p class="font-body text-body-md text-light-on-surface-variant max-w-sm">${esc(description)}</p>
        ${action || ''}
      </div>`;
  }

  /* --------------------------------- shell -------------------------------- */

  function setHeader(eyebrow, title, options) {
    const opts = options || {};
    $('#header-eyebrow').textContent = eyebrow;
    $('#header-title').textContent = title;
    state.showAdd = opts.showAdd !== false;
    applyAddButtonPosition();
  }

  function setActiveNav(route) {
    document.querySelectorAll('[data-nav]').forEach((el) => {
      const active = el.getAttribute('data-nav') === route;
      const isSidebar = Boolean(el.closest('aside'));
      if (isSidebar) {
        el.classList.toggle('bg-light-primary', active);
        el.classList.toggle('text-light-on-primary', active);
        el.classList.toggle('text-light-on-surface-variant', !active);
        el.classList.toggle('hover:bg-light-surface-container-low', !active);
        el.classList.toggle('hover:text-light-on-surface', !active);
      } else {
        el.classList.toggle('text-light-primary', active);
        el.classList.toggle('text-light-on-surface-variant', !active);
      }
      if (active) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    });
  }

  async function logout() {
    const confirmed = await confirmDialog(
      tr('Keluar dari akun ini?'),
      { title: tr('Logout'), confirmLabel: tr('Ya'), cancelLabel: tr('Tidak') }
    );
    if (!confirmed) return;
    try {
      await api.logout();
    } catch (err) {
      /* ignore */
    }
    window.location.href = './';
  }

  async function getCategories(force) {
    if (state.categories && !force) return state.categories;
    const data = await api.categories();
    state.categories = data.categories;
    return state.categories;
  }

  /* ------------------------------- dashboard ------------------------------ */

  function dashboardHTML(data) {
    const budget = data.budget;
    let expenseCaption = tr('Belum ada anggaran bulan ini');
    let expenseTone = 'text-light-on-surface-variant';
    if (budget.budget > 0) {
      expenseCaption = tr('{percent}% dari anggaran {amount}', { percent: budget.percent, amount: rupiah(budget.budget) });
      expenseTone =
        budget.percent >= 100
          ? 'text-light-error'
          : budget.percent >= 80
            ? 'text-warning'
            : 'text-light-secondary';
    }

    const maxDay = Math.max(1, ...data.week.days.map((d) => d.total));
    const bars = data.week.days
      .map((day) => {
        const pct = day.total > 0 ? Math.max(Math.round((day.total / maxDay) * 100), 6) : 3;
        const color =
          day.total > 0 && day.total === maxDay ? 'bg-light-secondary' : 'bg-light-primary-container';
        return `
          <div class="flex flex-col items-center gap-2 h-full justify-end" title="${rupiah(day.total)}">
            <div class="w-full ${color} rounded-t-md" style="height:${pct}%"></div>
            <span class="font-label text-label-md text-light-on-surface-variant shrink-0">${esc(dayLabel(day.date))}</span>
          </div>`;
      })
      .join('');

    const first = data.week.days[0];
    const last = data.week.days[data.week.days.length - 1];
    const fd = new Date(`${first.date}T00:00:00`);
    const ld = new Date(`${last.date}T00:00:00`);
    const range =
      fd.getMonth() === ld.getMonth()
        ? `${fd.getDate()} – ${ld.getDate()} ${MONTHS_SHORT[fd.getMonth()]}`
        : `${fd.getDate()} ${MONTHS_SHORT[fd.getMonth()]} – ${ld.getDate()} ${MONTHS_SHORT[ld.getMonth()]}`;

    const budgetRows = data.categories.length
      ? data.categories
          .map((cat) => {
            const cap = Math.min(cat.percent, 100);
            const amountText =
              cat.budget > 0
                ? `${rupiah(cat.spent)} / ${rupiah(cat.budget)}`
                : tr('{spent} / belum diatur', { spent: rupiah(cat.spent) });
            const amountTone =
              cat.status === 'over'
                ? 'text-light-error'
                : cat.status === 'warning'
                  ? 'text-warning'
                  : 'text-light-on-surface-variant';
            return `
              <div class="flex flex-col gap-1.5">
                <div class="flex items-center justify-between gap-3">
                  <span class="font-body text-body-md text-light-on-surface truncate">${esc(cat.name)}</span>
                  <span class="font-mono text-mono-sm tabular-nums ${amountTone} shrink-0">${amountText}</span>
                </div>
                <div class="w-full h-2 rounded-full bg-light-surface-container overflow-hidden">
                  <div class="h-full ${barColor(cat.status)} rounded-full" style="width:${cap}%"></div>
                </div>
              </div>`;
          })
          .join('')
      : `<p class="font-body text-body-md text-light-on-surface-variant">${tr('Belum ada aktivitas atau anggaran bulan ini.')}</p>`;

    const budgetEnabled = featureEnabled('budget');
    const recent = data.recent.length
      ? data.recent
          .map((t) => {
            return `
              <li class="flex items-center justify-between gap-4 p-4">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="w-10 h-10 rounded-full ${iconTone(transactionTone(t))} flex items-center justify-center shrink-0">
                    ${iconHTML(transactionIcon(t), 'text-[20px]')}
                  </div>
                  <div class="flex flex-col min-w-0">
                    <span class="font-title text-title-md text-light-on-surface truncate">${esc(transactionTitle(t))}</span>
                    <span class="font-body text-label-md text-light-on-surface-variant truncate">${esc(transactionSubtitle(t))} · ${esc(dateLabel(t.date))}${t.time ? ` · ${esc(t.time)}` : ''}</span>
                  </div>
                </div>
                <span class="font-mono text-mono-md tabular-nums ${t.type === 'income' ? 'text-success' : 'text-light-on-surface'} shrink-0">${signedRupiah(t.amount, t.type)}</span>
              </li>`;
          })
          .join('')
      : emptyState(
          'receipt_long',
          tr('Belum ada transaksi'),
          tr('Mulai catat pengeluaran atau pemasukan pertamamu.'),
          `<a href="#/catat" class="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md">
             <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span><span>${tr('Catat sekarang')}</span>
           </a>`
        );

    return `
      <section aria-label="${tr('Metrik utama')}" class="grid grid-cols-1 sm:grid-cols-3 gap-gutter-lg items-stretch">
        <article class="h-full bg-light-primary text-light-on-primary rounded-xl p-6 flex flex-col justify-between gap-3">
          <span class="font-label text-label-md text-light-on-primary/80">${tr('Sisa saldo saat ini')}</span>
          <p class="font-headline text-display-lg-mobile sm:text-display-lg tabular-nums text-light-on-primary">${balanceText(data.balance)}</p>
          <span class="font-body text-body-md text-light-on-primary/80">${tr('Selisih pemasukan dan pengeluaran')}</span>
        </article>
        <article class="h-full bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col justify-between gap-3">
          <span class="font-label text-label-md text-light-on-surface-variant">${tr('Pengeluaran bulan ini')}</span>
          <p class="font-headline text-display-lg-mobile sm:text-display-lg tabular-nums text-light-on-surface">${rupiah(data.monthExpense)}</p>
          <span class="font-body text-body-md ${expenseTone}">${esc(expenseCaption)}</span>
        </article>
        <article class="h-full bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col justify-between gap-3">
          <span class="font-label text-label-md text-light-on-surface-variant">${tr('Pemasukan bulan ini')}</span>
          <p class="font-headline text-display-lg-mobile sm:text-display-lg tabular-nums text-success">${rupiah(data.monthIncome)}</p>
          <span class="font-body text-body-md text-light-on-surface-variant">${esc(tr('Total pemasukan {month}', { month: monthLabel(data.month) }))}</span>
        </article>
      </section>

      <section class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <article class="h-full bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col justify-between gap-6 ${
          budgetEnabled ? 'lg:col-span-7' : 'lg:col-span-12'
        }">
          <header class="flex items-start justify-between gap-2">
            <div>
              <h2 class="font-title text-title-lg text-light-on-surface">${tr('Arus keluar 7 hari terakhir')}</h2>
              <p class="font-body text-body-md text-light-on-surface-variant">${esc(tr('Total minggu ini {total} · Rata-rata {average} / hari', { total: rupiah(data.week.total), average: rupiah(data.week.average) }))}</p>
            </div>
            <span class="shrink-0 px-3 py-1 rounded-full bg-light-surface-container-low text-light-primary font-label text-label-md">${esc(range)}</span>
          </header>
          <div class="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-4">${bars}</div>
        </article>

        ${
          budgetEnabled
            ? `<article class="lg:col-span-5 h-full bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col gap-5">
          <header class="flex items-center justify-between">
            <h2 class="font-title text-title-lg text-light-on-surface">${tr('Anggaran kategori')}</h2>
            <a href="#/anggaran" class="font-label text-label-md text-light-primary hover:underline">${tr('Kelola')}</a>
          </header>
          <div class="flex flex-col gap-4">${budgetRows}</div>
        </article>`
            : ''
        }
      </section>

      <section class="flex flex-col gap-3">
        <div class="flex items-center justify-between">
          <h2 class="font-title text-title-lg text-light-on-surface">${tr('Transaksi terakhir')}</h2>
          <a href="#/transaksi" class="font-label text-label-md text-light-primary hover:underline">${tr('Lihat semua transaksi')}</a>
        </div>
        <div class="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/50">
          <ul class="divide-y divide-light-outline-variant/40">${recent}</ul>
        </div>
      </section>`;
  }

  async function renderRingkasan() {
    const token = ++state.loadToken;
    setHeader(monthLabel(monthNow()), tr('Ringkasan keuangan'));
    view().innerHTML = loadingView();
    try {
      const data = await api.summary();
      if (token !== state.loadToken) return;
      state.fiscalStartDay = Number(data.fiscalStartDay) || state.fiscalStartDay;
      setHeader(monthLabel(data.month), tr('Ringkasan keuangan'));
      view().innerHTML = dashboardHTML(data);
    } catch (err) {
      if (token !== state.loadToken || handleAuthError(err)) return;
      view().innerHTML = errorView(err.message);
      bindRetry();
    }
  }

  function bindRetry() {
    const btn = view().querySelector('[data-retry]');
    if (btn) btn.addEventListener('click', renderCurrentRoute);
  }

  /* ------------------------------- transaksi ------------------------------ */

  function filterChipsHTML(categories) {
    const chips = [['all', tr('Semua')]].concat(
      categories.map((c) => [`cat:${c.id}`, c.name]),
      [['income', tr('Pemasukan')]]
    );
    return chips
      .map(([value, label]) => {
        const active = state.txFilter === value;
        return `<button type="button" data-filter="${value}" aria-pressed="${active}" class="${active ? CHIP_ACTIVE : CHIP_INACTIVE}">${esc(label)}</button>`;
      })
      .join('');
  }

  function txRowsHTML(transactions) {
    return transactions
      .map((t) => {
        return `
          <li class="grid grid-cols-12 items-center gap-3 px-4 sm:px-6 py-3.5 sm:py-4">
            <div class="col-span-7 sm:col-span-4 flex items-center gap-3 min-w-0">
              <div class="w-10 h-10 rounded-full ${iconTone(transactionTone(t))} flex items-center justify-center shrink-0">
                ${iconHTML(transactionIcon(t), 'text-[20px]')}
              </div>
              <div class="flex flex-col min-w-0">
                <span class="font-title text-title-md text-light-on-surface truncate">${esc(transactionTitle(t))}</span>
                <span class="sm:hidden font-body text-label-md text-light-on-surface-variant truncate">${esc(transactionSubtitle(t))} · ${esc(dateLabel(t.date))}${t.time ? ` · ${esc(t.time)}` : ''}</span>
              </div>
            </div>
            <span class="hidden sm:block col-span-3 font-body text-body-md text-light-on-surface-variant truncate">${esc(transactionSubtitle(t))}</span>
            <span class="hidden sm:block col-span-2 font-body text-body-md text-light-on-surface-variant">${esc(dateLabel(t.date))}${t.time ? ` · ${esc(t.time)}` : ''}</span>
            <span class="col-span-2 sm:col-span-1 text-right font-mono text-mono-sm sm:text-mono-md tabular-nums ${t.type === 'income' ? 'text-success' : 'text-light-on-surface'}">${signedRupiah(t.amount, t.type)}</span>
            <div class="col-span-3 sm:col-span-2 flex justify-end gap-1">
              ${t.vehicleId ? '' : `<button type="button" data-edit="${t.id}" title="${tr('Edit transaksi')}" class="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary transition-colors">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
              </button>`}
              <button type="button" data-delete="${t.id}" title="${tr('Hapus transaksi')}" class="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container transition-colors">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
              </button>
            </div>
          </li>`;
      })
      .join('');
  }

  function renderTxResults(data) {
    const container = $('#tx-results');
    if (!container) return;
    if (!data.transactions.length) {
      container.innerHTML = `<div class="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/50">${emptyState(
        'search_off',
        tr('Tidak ada transaksi'),
        state.txQuery || state.txFilter !== 'all'
          ? tr('Coba ubah kata kunci atau filter kategori.')
          : tr('Belum ada transaksi tercatat.')
      )}</div>`;
      return;
    }

    const groups = new Map();
    for (const t of data.transactions) {
      const month = periodKeyForDate(t.date, state.fiscalStartDay);
      if (!groups.has(month)) groups.set(month, []);
      groups.get(month).push(t);
    }

    container.innerHTML = Array.from(groups.entries())
      .map(([month, rows]) => {
        const expense = rows.filter((r) => r.type === 'expense').reduce((s, r) => s + r.amount, 0);
        const income = rows.filter((r) => r.type === 'income').reduce((s, r) => s + r.amount, 0);
        const range = state.fiscalStartDay > 1 ? periodRangeLabel(month, state.fiscalStartDay) : '';
        return `
          <section class="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/50 overflow-hidden">
            <div class="px-4 sm:px-6 py-4 border-b border-light-outline-variant/40 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 class="font-title text-title-md text-light-on-surface">${esc(monthLabel(month))} (${tr('{count} transaksi', { count: rows.length })})</h2>
                ${range ? `<p class="font-body text-label-md text-light-on-surface-variant">${esc(range)}</p>` : ''}
              </div>
              <span class="font-mono text-mono-sm tabular-nums text-light-on-surface-variant">${tr('Keluar {expense} · Masuk {income}', { expense: signedRupiah(expense, 'expense'), income: signedRupiah(income, 'income') })}</span>
            </div>
            <ul class="divide-y divide-light-outline-variant/40">${txRowsHTML(rows)}</ul>
          </section>`;
      })
      .join('');
  }

  async function loadTransactions(token) {
    const container = $('#tx-results');
    if (container) container.innerHTML = loadingView();
    const params = {};
    if (state.txQuery) params.q = state.txQuery;
    if (state.txFilter === 'income') params.type = 'income';
    else if (state.txFilter.indexOf('cat:') === 0) params.categoryId = state.txFilter.slice(4);
    try {
      const data = await api.transactions(params);
      if (token !== state.loadToken) return;
      state.txData = data.transactions;
      renderTxResults(data);
    } catch (err) {
      if (token !== state.loadToken || handleAuthError(err)) return;
      if (container) container.innerHTML = errorView(err.message);
      bindRetry();
    }
  }

  async function renderTransaksi() {
    const token = ++state.loadToken;
    setHeader(tr('Semua transaksi'), tr('Riwayat transaksi'));
    view().innerHTML = loadingView();
    try {
      const categories = await getCategories();
      if (token !== state.loadToken) return;
      view().innerHTML = `
        <section class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <label class="w-full lg:max-w-sm">
            <span class="sr-only">${tr('Cari transaksi')}</span>
            <div class="relative flex items-center">
              <span class="material-symbols-outlined text-light-on-surface-variant text-[20px] absolute left-4 pointer-events-none" aria-hidden="true">search</span>
              <input id="tx-search" type="search" value="${esc(state.txQuery)}" placeholder="${tr('Cari kopi, ojek, atau tagihan…')}" class="w-full pl-11 pr-4 py-2.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </div>
          </label>
          <div id="tx-chips" class="flex flex-wrap items-center gap-2">${filterChipsHTML(categories)}</div>
        </section>
        <div id="tx-results" class="flex flex-col gap-gutter-lg"></div>`;

      const search = $('#tx-search');
      let timer = null;
      search.addEventListener('input', () => {
        state.txQuery = search.value.trim();
        clearTimeout(timer);
        timer = setTimeout(() => {
          loadTransactions(++state.loadToken);
        }, 250);
      });

      $('#tx-chips').addEventListener('click', (event) => {
        const chip = event.target.closest('[data-filter]');
        if (!chip) return;
        state.txFilter = chip.getAttribute('data-filter');
        $('#tx-chips').innerHTML = filterChipsHTML(categories);
        loadTransactions(++state.loadToken);
      });

      $('#tx-results').addEventListener('click', async (event) => {
        const editBtn = event.target.closest('[data-edit]');
        if (editBtn) {
          const tx = (state.txData || []).find((row) => String(row.id) === editBtn.getAttribute('data-edit'));
          if (tx) openTransactionModal(tx);
          return;
        }

        const btn = event.target.closest('[data-delete]');
        if (!btn) return;
        const id = btn.getAttribute('data-delete');
        if (!window.confirm(tr('Hapus transaksi ini? Tindakan tidak bisa dibatalkan.'))) return;
        btn.disabled = true;
        try {
          await api.deleteTransaction(id);
          toast(tr('Transaksi dihapus.'));
          loadTransactions(++state.loadToken);
        } catch (err) {
          btn.disabled = false;
          if (handleAuthError(err)) return;
          toast(err.message, 'error');
        }
      });

      await loadTransactions(token);
    } catch (err) {
      if (token !== state.loadToken || handleAuthError(err)) return;
      view().innerHTML = errorView(err.message);
      bindRetry();
    }
  }

  async function openTransactionModal(t) {
    let categories = [];
    try {
      categories = await getCategories();
    } catch (err) {
      if (handleAuthError(err)) return;
      toast(err.message, 'error');
      return;
    }
    openModal(`
      <div class="flex flex-col gap-5">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-label text-label-md text-light-on-surface-variant">${tr('Ubah transaksi')}</p>
            <h2 class="font-title text-title-lg text-light-on-surface">${tr('Edit transaksi')}</h2>
          </div>
          <button type="button" data-modal-close class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>
        <form id="tx-edit-form" class="flex flex-col gap-4" novalidate>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">${tr('Jenis')}</span>
            <select id="tx-edit-type" name="type" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
              <option value="expense"${t.type === 'expense' ? ' selected' : ''}>${tr('Pengeluaran')}</option>
              <option value="income"${t.type === 'income' ? ' selected' : ''}>${tr('Pemasukan')}</option>
            </select>
          </label>
          <div class="flex flex-col gap-2">
            <label for="tx-edit-amount" class="font-label text-label-md text-light-on-surface">${tr('Nominal (IDR)')}</label>
            <div class="flex items-center gap-2">
              <input id="tx-edit-amount" type="text" inputmode="numeric" value="${Number(t.amount).toLocaleString('id-ID')}" class="w-full min-w-0 px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-mono text-mono-md tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
              ${calculatorButtonHTML('tx-edit-amount')}
            </div>
            <div class="flex flex-wrap gap-2">${quickAmountsHTML()}</div>
          </div>
          <label id="tx-edit-category-wrap" class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">${tr('Kategori')}</span>
            <select id="tx-edit-category" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
              ${categories
                .map(
                  (cat) =>
                    `<option value="${cat.id}"${String(cat.id) === String(t.categoryId) ? ' selected' : ''}>${esc(cat.name)}</option>`
                )
                .join('')}
            </select>
          </label>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">${tr('Tanggal')}</span>
              <input id="tx-edit-date" type="date" value="${esc(t.date)}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">${tr('Waktu')}</span>
              <input id="tx-edit-time" type="time" value="${esc(t.time || '')}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
          </div>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">${tr('Catatan')}</span>
            <input id="tx-edit-note" type="text" maxlength="200" value="${esc(t.note || '')}" placeholder="${tr('Contoh: Kopi pagi atau bayar parkir')}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
          </label>
          <p id="tx-edit-error" class="hidden font-body text-body-md text-light-error bg-light-error-container text-light-on-error-container rounded-md px-3 py-2"></p>
          <div class="flex items-center justify-end gap-2 pt-1">
            <button type="button" data-modal-close class="px-5 py-2.5 rounded-full text-light-on-surface-variant font-label text-label-md hover:bg-light-surface-container-low">${tr('Batal')}</button>
            <button type="submit" class="px-6 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container">${tr('Simpan perubahan')}</button>
          </div>
        </form>
      </div>`);

    const root = $('#modal-root');
    const typeInput = $('#tx-edit-type');
    const amountInput = $('#tx-edit-amount');
    const categoryWrap = $('#tx-edit-category-wrap');
    const errorBox = $('#tx-edit-error');

    function syncType() {
      categoryWrap.classList.toggle('hidden', typeInput.value === 'income');
    }
    function showError(message) {
      errorBox.textContent = message;
      errorBox.classList.remove('hidden');
    }

    amountInput.addEventListener('input', () => {
      amountInput.value = formatDigitsInput(amountInput.value);
    });
    bindQuickAmountButtons(root, amountInput);
    bindCalculatorButtons(root);
    typeInput.addEventListener('change', syncType);
    root.querySelectorAll('[data-modal-close]').forEach((btn) => {
      btn.addEventListener('click', closeModal);
    });
    syncType();

    $('#tx-edit-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const amount = Number(digitsOnly(amountInput.value) || 0);
      if (amount <= 0) {
        showError(tr('Masukkan nominal lebih dari 0.'));
        return;
      }
      const type = typeInput.value;
      const categoryId = type === 'expense' ? Number($('#tx-edit-category').value || 0) : null;
      if (type === 'expense' && !categoryId) {
        showError(tr('Pilih kategori pengeluaran.'));
        return;
      }
      const body = {
        type,
        amount,
        categoryId,
        note: String($('#tx-edit-note').value || '').trim(),
        date: String($('#tx-edit-date').value || todayStr()),
        time: String($('#tx-edit-time').value || ''),
      };
      const submit = event.target.querySelector('button[type="submit"]');
      submit.disabled = true;
      try {
        await api.updateTransaction(t.id, body);
        closeModal();
        toast(tr('Transaksi diperbarui.'));
        loadTransactions(++state.loadToken);
      } catch (err) {
        submit.disabled = false;
        if (handleAuthError(err)) return;
        showError(err.message);
      }
    });
  }

  /* -------------------------------- anggaran ------------------------------ */

  function budgetContentHTML(data) {
    const totals = data.totals;
    const cap = Math.min(totals.percent, 100);
    const totalTone =
      totals.percent >= 100
        ? 'bg-light-error-container text-light-on-error-container'
        : totals.percent >= 80
          ? 'bg-warning-container text-on-warning-container'
          : 'bg-success-container text-on-success-container';

    const cards = data.categories
      .map((cat) => {
        const c = Math.min(cat.percent, 100);
        const remainingTone = cat.remaining < 0 ? 'text-light-error' : 'text-light-on-surface-variant';
        const remainingText =
          cat.budget <= 0
            ? tr('Belum diatur')
            : cat.remaining < 0
              ? tr('Lewat {amount}', { amount: rupiah(cat.remaining) })
              : tr('Sisa {amount}', { amount: rupiah(cat.remaining) });
        return `
          <article class="h-full bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col justify-between gap-4">
            <div class="flex items-start justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <div class="w-11 h-11 rounded-full ${iconTone(cat.color)} flex items-center justify-center shrink-0">
                  ${iconHTML(cat.icon, 'text-[22px]')}
                </div>
                <div class="flex flex-col min-w-0">
                  <h2 class="font-title text-title-lg text-light-on-surface truncate">${esc(cat.name)}</h2>
                  <span class="font-body text-body-md ${remainingTone}">${esc(remainingText)}</span>
                </div>
              </div>
              <span class="px-3 py-1 rounded-full ${badgeClass(cat.status)} font-mono text-mono-sm tabular-nums shrink-0">${cat.percent}%</span>
            </div>
            <div class="w-full h-2.5 rounded-full bg-light-surface-container overflow-hidden">
              <div class="h-full ${barColor(cat.status)} rounded-full" style="width:${c}%"></div>
            </div>
            <div class="flex items-center justify-between gap-3 text-light-on-surface-variant">
              <span class="font-mono text-mono-md tabular-nums">${rupiah(cat.spent)}</span>
              <span class="font-mono text-mono-md tabular-nums">${tr('Batas {amount}', { amount: cat.budget > 0 ? rupiah(cat.budget) : '—' })}</span>
            </div>
            <button type="button" data-set-budget="${cat.id}" class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-light-surface-container-low text-light-primary font-label text-label-md hover:bg-light-surface-container transition-colors">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
              <span>${tr('Atur anggaran')}</span>
            </button>
          </article>`;
      })
      .join('');

    return `
      <article class="bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col gap-4">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="flex flex-col gap-1">
            <span class="font-label text-label-md text-light-on-surface-variant">${tr('Total sisa anggaran bulan ini')}</span>
            <p class="font-headline text-display-lg-mobile sm:text-display-lg tabular-nums ${totals.remaining < 0 ? 'text-light-error' : 'text-light-on-surface'}">${balanceText(totals.remaining)}</p>
          </div>
          <div class="flex flex-col items-start sm:items-end gap-1">
            <span class="px-3 py-1 rounded-full ${totalTone} font-label text-label-md">${tr('{percent}% terpakai', { percent: totals.percent })}</span>
            <span class="font-mono text-mono-sm tabular-nums text-light-on-surface-variant">${tr('{spent} dari {budget}', { spent: rupiah(totals.spent), budget: rupiah(totals.budget) })}</span>
          </div>
        </div>
        <div class="w-full h-3 rounded-full bg-light-surface-container overflow-hidden">
          <div class="h-full ${totals.percent >= 100 ? 'bg-light-error' : totals.percent >= 80 ? 'bg-warning' : 'bg-light-primary'} rounded-full" style="width:${cap}%"></div>
        </div>
      </article>
      <section aria-label="${tr('Rincian anggaran per kategori')}" class="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">${cards}</section>`;
  }

  async function loadBudgets(token) {
    const container = $('#budget-content');
    if (container) container.innerHTML = loadingView();
    setHeader(monthLabel(state.budgetMonth), tr('Anggaran kategori'));
    try {
      const data = await api.budgets(state.budgetMonth);
      if (token !== state.loadToken) return;
      state.budgetData = data;
      state.fiscalStartDay = Number(data.fiscalStartDay) || state.fiscalStartDay;
      if (container) container.innerHTML = budgetContentHTML(data);
    } catch (err) {
      if (token !== state.loadToken || handleAuthError(err)) return;
      if (container) {
        container.innerHTML = errorView(err.message);
        bindRetry();
      }
    }
  }

  async function renderAnggaran() {
    const token = ++state.loadToken;
    setHeader(monthLabel(state.budgetMonth), tr('Anggaran kategori'));
    view().innerHTML = `
      <div id="anggaran-page" class="flex flex-col gap-gutter-lg">
        <section class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-col gap-1">
            <div class="inline-flex items-center gap-1 bg-light-surface-container-lowest rounded-full border border-light-outline-variant/60 p-1">
              <button type="button" data-month="-1" title="${tr('Periode sebelumnya')}" class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors">
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_left</span>
              </button>
              <span id="budget-month-label" class="px-2 font-label text-label-lg text-light-on-surface min-w-[7.5rem] text-center">${esc(monthLabel(state.budgetMonth))}</span>
              <button type="button" data-month="1" title="${tr('Periode berikutnya')}" class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors">
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_right</span>
              </button>
            </div>
            <span id="budget-period-range" class="font-body text-label-md text-light-on-surface-variant px-2">${esc(periodRangeLabel(state.budgetMonth, state.fiscalStartDay))}</span>
          </div>
          <button type="button" id="add-category" class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-light-surface-container-low text-light-primary border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container transition-colors">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
            <span>${tr('Kategori baru')}</span>
          </button>
        </section>
        <div id="budget-content" class="flex flex-col gap-gutter-lg"></div>
      </div>`;

    $('#anggaran-page').addEventListener('click', (event) => {
      const monthBtn = event.target.closest('[data-month]');
      if (monthBtn) {
        state.budgetMonth = shiftMonth(state.budgetMonth, Number(monthBtn.getAttribute('data-month')));
        const label = $('#budget-month-label');
        if (label) label.textContent = monthLabel(state.budgetMonth);
        const rangeLabel = $('#budget-period-range');
        if (rangeLabel) rangeLabel.textContent = periodRangeLabel(state.budgetMonth, state.fiscalStartDay);
        setHeader(monthLabel(state.budgetMonth), tr('Anggaran kategori'));
        loadBudgets(++state.loadToken);
        return;
      }
      if (event.target.closest('#add-category')) {
        openCategoryModal();
        return;
      }
      const budgetBtn = event.target.closest('[data-set-budget]');
      if (budgetBtn && state.budgetData) {
        const cat = state.budgetData.categories.find(
          (c) => String(c.id) === budgetBtn.getAttribute('data-set-budget')
        );
        if (cat) openBudgetModal(cat);
      }
    });

    await loadBudgets(token);
  }

  /* --------------------------------- modal -------------------------------- */

  let modalEscHandler = null;
  let modalCloseHandler = null;

  function closeModal() {
    $('#modal-root').innerHTML = '';
    if (modalEscHandler) {
      document.removeEventListener('keydown', modalEscHandler);
      modalEscHandler = null;
    }
    if (modalCloseHandler) {
      const handler = modalCloseHandler;
      modalCloseHandler = null;
      handler();
    }
  }

  function openModal(innerHTML) {
    const root = $('#modal-root');
    root.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true">
        <div class="absolute inset-0 bg-light-inverse-surface/40" data-modal-overlay></div>
        <div class="relative w-full sm:max-w-md bg-light-surface-container-lowest rounded-t-xl sm:rounded-xl border border-light-outline-variant/50 p-6 max-h-[90vh] overflow-y-auto">
          ${innerHTML}
        </div>
      </div>`;
    root.querySelector('[data-modal-overlay]').addEventListener('click', closeModal);
    modalEscHandler = (event) => {
      if (event.key === 'Escape') closeModal();
    };
    document.addEventListener('keydown', modalEscHandler);
    const firstInput = root.querySelector('input,select,button');
    if (firstInput) firstInput.focus();
  }

  let calculatorCleanup = null;

  function closeCalculator() {
    if (!calculatorCleanup) return;
    const cleanup = calculatorCleanup;
    calculatorCleanup = null;
    cleanup();
  }

  function openCalculator(options) {
    closeCalculator();
    const opts = options || {};
    const root = document.createElement('div');
    root.innerHTML = `
      <div class="fixed inset-0 z-[60] flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label="${tr('Kalkulator')}">
        <div class="absolute inset-0 bg-light-inverse-surface/40" data-calculator-overlay></div>
        <div class="relative w-full sm:max-w-md bg-light-surface-container-lowest rounded-t-xl sm:rounded-xl border border-light-outline-variant/50 p-5 sm:px-6 sm:py-6 max-h-[90vh] overflow-y-auto" data-calculator-sheet>
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="font-label text-label-md text-light-on-surface-variant">${tr('Nominal (IDR)')}</p>
              <h2 class="font-title text-title-lg text-light-on-surface">${tr('Kalkulator')}</h2>
            </div>
            <button type="button" data-calculator-close class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low">
              <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
            </button>
          </div>
          <div class="mt-3 rounded-xl bg-light-surface-container-low px-4 py-4 text-right">
            <p id="calc-expression" class="font-body text-label-sm text-light-on-surface-variant h-4">&nbsp;</p>
            <p id="calc-display" class="font-headline text-headline-lg text-light-on-surface tabular-nums truncate">0</p>
            <p id="calc-error" class="hidden font-body text-label-sm text-light-error mt-1"></p>
          </div>
          <div class="grid grid-cols-4 gap-2 mt-4">
            ${[7, 8, 9]
              .map((digit) => `<button type="button" data-calc-digit="${digit}" class="h-12 rounded-full bg-light-surface-container-lowest border border-light-outline-variant/50 font-headline text-[22px] text-light-on-surface hover:bg-light-surface-container-low transition-colors">${digit}</button>`)
              .join('')}
            <button type="button" data-calc-op="/" class="h-12 rounded-full bg-light-surface-container-low font-headline text-[22px] text-light-primary hover:bg-light-surface-container transition-colors">÷</button>
            ${[4, 5, 6]
              .map((digit) => `<button type="button" data-calc-digit="${digit}" class="h-12 rounded-full bg-light-surface-container-lowest border border-light-outline-variant/50 font-headline text-[22px] text-light-on-surface hover:bg-light-surface-container-low transition-colors">${digit}</button>`)
              .join('')}
            <button type="button" data-calc-op="*" class="h-12 rounded-full bg-light-surface-container-low font-headline text-[22px] text-light-primary hover:bg-light-surface-container transition-colors">×</button>
            ${[1, 2, 3]
              .map((digit) => `<button type="button" data-calc-digit="${digit}" class="h-12 rounded-full bg-light-surface-container-lowest border border-light-outline-variant/50 font-headline text-[22px] text-light-on-surface hover:bg-light-surface-container-low transition-colors">${digit}</button>`)
              .join('')}
            <button type="button" data-calc-op="-" class="h-12 rounded-full bg-light-surface-container-low font-headline text-[22px] text-light-primary hover:bg-light-surface-container transition-colors">−</button>
            <button type="button" data-calc-decimal class="h-12 rounded-full bg-light-surface-container-lowest border border-light-outline-variant/50 font-headline text-[22px] text-light-on-surface hover:bg-light-surface-container-low transition-colors">.</button>
            <button type="button" data-calc-digit="0" class="h-12 rounded-full bg-light-surface-container-lowest border border-light-outline-variant/50 font-headline text-[22px] text-light-on-surface hover:bg-light-surface-container-low transition-colors">0</button>
            <button type="button" data-calc-negate class="h-12 rounded-full bg-light-surface-container-lowest border border-light-outline-variant/50 font-headline text-[22px] text-light-on-surface hover:bg-light-surface-container-low transition-colors">±</button>
            <button type="button" data-calc-op="+" class="h-12 rounded-full bg-light-surface-container-low font-headline text-[22px] text-light-primary hover:bg-light-surface-container transition-colors">+</button>
            <span class="h-12"></span><span class="h-12"></span><span class="h-12"></span>
            <button type="button" data-calc-equals class="h-12 rounded-full bg-light-primary text-light-on-primary font-headline text-[22px] hover:bg-light-primary-container transition-colors">=</button>
          </div>
          <div class="flex items-center justify-between gap-2 pt-3">
            <button type="button" data-calc-clear class="px-3 py-2.5 rounded-full font-label text-label-md text-light-on-surface-variant hover:bg-light-surface-container-low">CLEAR</button>
            <div class="flex items-center gap-1">
              <button type="button" data-calculator-close class="px-4 py-2.5 rounded-full font-label text-label-md text-light-on-surface-variant hover:bg-light-surface-container-low">CANCEL</button>
              <button type="button" data-calc-apply class="px-5 py-2.5 rounded-full font-label text-label-md text-light-primary hover:bg-light-surface-container-low">OK</button>
            </div>
          </div>
        </div>
      </div>`;
    document.body.appendChild(root);

    const display = $('#calc-display', root);
    const expression = $('#calc-expression', root);
    const errorBox = $('#calc-error', root);
    const symbols = { '+': '+', '-': '−', '*': '×', '/': '÷' };
    const initial = digitsOnly(opts.value);
    let entry = initial;
    let accumulator = null;
    let operator = null;
    let waiting = false;
    let errorText = '';

    function entryNumber() {
      const value = Number(entry || 0);
      return Number.isFinite(value) ? value : 0;
    }

    function cleanNumber(value) {
      return String(Math.round(value * 1e6) / 1e6);
    }

    function formatCalcNumber(value) {
      const text = String(value == null || value === '' ? '0' : value);
      const negative = text.startsWith('-');
      const unsigned = negative ? text.slice(1) : text;
      const parts = unsigned.split('.');
      const whole = Number(parts[0] || 0).toLocaleString('id-ID');
      const decimal = parts.length > 1 ? `,${parts[1]}` : '';
      return `${negative ? '-' : ''}${whole}${decimal}`;
    }

    function render() {
      display.textContent = formatCalcNumber(entry || '0');
      expression.textContent = operator && accumulator !== null
        ? `${formatCalcNumber(cleanNumber(accumulator))} ${symbols[operator]}`
        : '\u00a0';
      errorBox.textContent = errorText;
      errorBox.classList.toggle('hidden', !errorText);
    }

    function calculate(a, b, op) {
      if (op === '+') return a + b;
      if (op === '-') return a - b;
      if (op === '*') return a * b;
      if (op === '/' && b === 0) return null;
      if (op === '/') return a / b;
      return b;
    }

    function reset() {
      entry = '';
      accumulator = null;
      operator = null;
      waiting = false;
      errorText = '';
      render();
    }

    function appendDigit(digit) {
      errorText = '';
      if (waiting) {
        entry = digit;
        waiting = false;
      } else {
        if (entry.replace(/\D/g, '').length >= 15) return;
        entry = entry === '0' ? digit : `${entry}${digit}`;
      }
      render();
    }

    function appendDecimal() {
      errorText = '';
      if (waiting) {
        entry = '0.';
        waiting = false;
      } else if (!entry.includes('.')) {
        entry = `${entry || '0'}.`;
      }
      render();
    }

    function negate() {
      errorText = '';
      entry = !entry || entry === '0' ? '0' : entry.startsWith('-') ? entry.slice(1) : `-${entry}`;
      waiting = false;
      render();
    }

    function backspace() {
      if (waiting) return;
      errorText = '';
      entry = entry.slice(0, -1);
      render();
    }

    function chooseOperator(nextOperator) {
      const value = entryNumber();
      if (accumulator === null) {
        accumulator = value;
      } else if (operator !== null && !waiting) {
        const result = calculate(accumulator, value, operator);
        if (result === null) {
          errorText = tr('Tidak bisa membagi dengan 0.');
          render();
          return;
        }
        accumulator = result;
        entry = cleanNumber(result);
      }
      operator = nextOperator;
      waiting = true;
      errorText = '';
      render();
    }

    function equals() {
      if (operator === null || accumulator === null) {
        entry = cleanNumber(entryNumber());
        waiting = true;
        render();
        return;
      }
      const result = calculate(accumulator, waiting ? accumulator : entryNumber(), operator);
      if (result === null) {
        errorText = tr('Tidak bisa membagi dengan 0.');
        render();
        return;
      }
      entry = cleanNumber(result);
      accumulator = null;
      operator = null;
      waiting = true;
      errorText = '';
      render();
    }

    function apply() {
      let result;
      if (operator !== null && accumulator !== null) {
        result = calculate(accumulator, waiting ? accumulator : entryNumber(), operator);
      } else {
        result = entryNumber();
      }
      if (result === null) {
        errorText = tr('Tidak bisa membagi dengan 0.');
        render();
        return;
      }
      const rounded = Math.round(result);
      if (!Number.isFinite(rounded) || rounded <= 0) {
        errorText = tr('Nominal pada kalkulator harus lebih dari 0.');
        render();
        return;
      }
      closeCalculator();
      if (typeof opts.onApply === 'function') opts.onApply(rounded);
    }

    root.querySelectorAll('[data-calc-digit]').forEach((btn) => {
      btn.addEventListener('click', () => appendDigit(btn.getAttribute('data-calc-digit')));
    });
    root.querySelectorAll('[data-calc-op]').forEach((btn) => {
      btn.addEventListener('click', () => chooseOperator(btn.getAttribute('data-calc-op')));
    });
    root.querySelector('[data-calc-decimal]').addEventListener('click', appendDecimal);
    root.querySelector('[data-calc-negate]').addEventListener('click', negate);
    root.querySelector('[data-calc-equals]').addEventListener('click', equals);
    root.querySelector('[data-calc-clear]').addEventListener('click', reset);
    root.querySelector('[data-calc-apply]').addEventListener('click', apply);
    root.querySelectorAll('[data-calculator-close], [data-calculator-overlay]').forEach((btn) => {
      btn.addEventListener('click', closeCalculator);
    });

    const keyHandler = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeCalculator();
      } else if (/^\d$/.test(event.key)) {
        appendDigit(event.key);
      } else if (event.key === '.') {
        appendDecimal();
      } else if (['+', '-', '*', '/'].includes(event.key)) {
        chooseOperator(event.key);
      } else if (event.key === 'Enter' || event.key === '=') {
        event.preventDefault();
        apply();
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        backspace();
      }
    };
    document.addEventListener('keydown', keyHandler, true);
    calculatorCleanup = () => {
      document.removeEventListener('keydown', keyHandler, true);
      root.remove();
    };
    render();
  }

  function confirmDialog(message, options) {
    const opts = options || {};
    const title = opts.title || tr('Konfirmasi');
    const confirmLabel = opts.confirmLabel || tr('Ya');
    const cancelLabel = opts.cancelLabel || tr('Tidak');
    return new Promise((resolve) => {
      openModal(`
        <div class="flex flex-col gap-5">
          <div>
            <h2 class="font-title text-title-lg text-light-on-surface">${esc(title)}</h2>
            <p class="font-body text-body-md text-light-on-surface-variant mt-1">${esc(message)}</p>
          </div>
          <div class="flex items-center justify-end gap-3">
            <button type="button" data-confirm-cancel class="px-5 py-2.5 rounded-full bg-light-surface-container-low text-light-on-surface font-label text-label-md hover:bg-light-surface-container transition-colors">${esc(cancelLabel)}</button>
            <button type="button" data-confirm-ok class="px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors">${esc(confirmLabel)}</button>
          </div>
        </div>`);
      const root = $('#modal-root');
      let settled = false;
      const finish = (value) => {
        if (settled) return;
        settled = true;
        modalCloseHandler = null;
        closeModal();
        resolve(value);
      };
      modalCloseHandler = () => {
        if (!settled) {
          settled = true;
          resolve(false);
        }
      };
      root.querySelector('[data-confirm-cancel]').addEventListener('click', () => finish(false));
      root.querySelector('[data-confirm-ok]').addEventListener('click', () => finish(true));
    });
  }

  function openBudgetModal(cat) {
    openModal(`
      <div class="flex flex-col gap-5">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-label text-label-md text-light-on-surface-variant">${esc(monthLabel(state.budgetMonth))}</p>
            <h2 class="font-title text-title-lg text-light-on-surface">${esc(tr('Atur anggaran {name}', { name: cat.name }))}</h2>
          </div>
          <button type="button" data-modal-close class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>
        <form id="budget-form" class="flex flex-col gap-4" novalidate>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">${tr('Batas anggaran (IDR)')}</span>
            <div class="flex items-center gap-2 border-b border-light-outline-variant pb-2">
              <span class="font-headline text-headline-md text-light-on-surface-variant">Rp</span>
              <input id="budget-amount" type="text" inputmode="numeric" value="${cat.budget > 0 ? cat.budget.toLocaleString('id-ID') : ''}" placeholder="0" class="w-full min-w-0 bg-transparent border-0 p-0 font-headline text-headline-md tabular-nums text-light-on-surface focus:ring-0 focus:outline-none">
              ${calculatorButtonHTML('budget-amount')}
            </div>
          </label>
          <div class="flex flex-wrap gap-2">
            ${[500000, 1000000, 2000000, 5000000]
              .map(
                (amount) =>
                  `<button type="button" data-quick="${amount}" class="px-4 py-1.5 rounded-full bg-light-surface-container-low text-light-on-surface font-mono text-mono-sm tabular-nums hover:bg-light-surface-container transition-colors">${rupiah(amount)}</button>`
              )
              .join('')}
          </div>
          <p class="font-body text-label-sm text-light-on-surface-variant">${tr('Isi 0 untuk menghapus anggaran kategori ini.')}</p>
          <div class="flex items-center justify-end gap-2 pt-1">
            <button type="button" data-modal-close class="px-5 py-2.5 rounded-full text-light-on-surface-variant font-label text-label-md hover:bg-light-surface-container-low">${tr('Batal')}</button>
            <button type="submit" class="px-6 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container">${tr('Simpan anggaran')}</button>
          </div>
        </form>
      </div>`);

    const root = $('#modal-root');
    const input = $('#budget-amount');
    input.addEventListener('input', () => {
      input.value = formatDigitsInput(input.value);
    });
    bindCalculatorButtons(root);
    root.querySelectorAll('[data-quick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        input.value = Number(btn.getAttribute('data-quick')).toLocaleString('id-ID');
      });
    });
    root.querySelectorAll('[data-modal-close]').forEach((btn) => {
      btn.addEventListener('click', closeModal);
    });
    $('#budget-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const amount = Number(digitsOnly(input.value) || 0);
      try {
        await api.setBudget({ month: state.budgetMonth, categoryId: cat.id, amount });
        closeModal();
        toast(tr('Anggaran disimpan.'));
        loadBudgets(++state.loadToken);
      } catch (err) {
        if (handleAuthError(err)) return;
        toast(err.message, 'error');
      }
    });
  }

  function openCategoryModal(category) {
    const icons = [
      'category', 'restaurant', 'directions_car', 'receipt_long', 'shopping_bag',
      'home', 'health_and_safety', 'school', 'savings', 'pets', 'flight',
      'movie', 'phone_iphone', 'sports_esports', 'local_cafe', 'fitness_center',
      'payments', 'work', 'child_care', 'local_gas_station', 'wifi', 'water_drop',
      'shopping_cart', 'redeem',
    ];
    const emojis = [
      '🍚', '🍜', '🍔', '🍕', '🍟', '🍱', '🥗', '🍎', '🥦', '☕️', '🥤', '🍰',
      '🛒', '🛍️', '👕', '👟', '👜', '🎁',
      '⛽️', '🚗', '🏍️', '🚌', '🚕', '🅿️', '🎫', '🚲️',
      '💡', '💧', '🔥', '📱', '🌐', '🔋',
      '🏠', '🛋️', '🧹', '🧰',
      '🏥', '💊', '🩺', '🦷', '🧼',
      '🏋️', '🚴', '🧘',
      '🎓️', '📚️', '✏️', '🎒', '🏫',
      '🎬', '🎮️', '🎵', '🎟️',
      '✈️', '🏨', '🧳', '🏖️', '⛺️',
      '👶', '🧸', '🐶', '🐱',
      '🏦', '💳️', '💰️', '🪙', '🧾', '📈', '💼', '💻️',
      '🤝', '❤️', '🎉', '🛡️',
    ];
    const editing = Boolean(category);
    const initialIcon = category && category.icon ? category.icon : 'category';
    const materialIcons = Array.from(new Set(
      [initialIcon].concat(icons).filter((icon) => !isEmojiIcon(icon))
    ));
    const emojiIcons = Array.from(new Set(
      (isEmojiIcon(initialIcon) ? [initialIcon] : []).concat(emojis)
    ));
    const iconButton = (icon) => `
      <button type="button" data-icon="${esc(icon)}" title="${esc(icon)}" aria-pressed="${icon === initialIcon}" class="w-9 h-9 rounded-full flex items-center justify-center border transition-colors ${
        icon === initialIcon
          ? 'bg-light-primary text-light-on-primary border-light-primary'
          : 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container'
      }">
        ${iconHTML(icon, 'text-[19px]')}
      </button>`;
    openModal(`
      <div class="flex flex-col gap-5">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-label text-label-md text-light-on-surface-variant">${tr('Kategori pengeluaran')}</p>
            <h2 class="font-title text-title-lg text-light-on-surface">${editing ? tr('Edit kategori') : tr('Tambah kategori baru')}</h2>
          </div>
          <button type="button" data-modal-close class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>
        <form id="category-form" class="flex flex-col gap-4" novalidate>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">${tr('Nama kategori')}</span>
            <input name="name" type="text" maxlength="40" value="${esc(category ? category.name : '')}" placeholder="${tr('mis. Kesehatan')}" required class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
          </label>
          <div class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">${tr('Ikon')}</span>
            <input type="hidden" name="icon" value="${esc(initialIcon)}">
            <div id="category-icons" class="flex flex-col gap-3">
              <div class="flex flex-col gap-2">
                <span class="font-body text-label-sm text-light-on-surface-variant">${tr('Ikon dasar')}</span>
                <div class="grid grid-cols-8 gap-2">${materialIcons.map(iconButton).join('')}</div>
              </div>
              <div class="flex flex-col gap-2">
                <span class="font-body text-label-sm text-light-on-surface-variant">${tr('Emoji kategori')}</span>
                <div class="grid grid-cols-8 gap-2">${emojiIcons.map(iconButton).join('')}</div>
              </div>
            </div>
          </div>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">${tr('Warna')}</span>
            <select name="color" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
              <option value="primary"${category && category.color === 'primary' ? ' selected' : ''}>${tr('Biru')}</option>
              <option value="secondary"${category && category.color === 'secondary' ? ' selected' : ''}>${tr('Koral')}</option>
              <option value="success"${category && category.color === 'success' ? ' selected' : ''}>${tr('Hijau')}</option>
              <option value="warning"${category && category.color === 'warning' ? ' selected' : ''}>${tr('Kuning')}</option>
            </select>
          </label>
          <div class="flex items-center justify-end gap-2 pt-1">
            <button type="button" data-modal-close class="px-5 py-2.5 rounded-full text-light-on-surface-variant font-label text-label-md hover:bg-light-surface-container-low">${tr('Batal')}</button>
            <button type="submit" class="px-6 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container">${editing ? tr('Simpan perubahan') : tr('Tambah kategori')}</button>
          </div>
        </form>
      </div>`);

    const root = $('#modal-root');
    const form = $('#category-form');
    const iconInput = form.querySelector('input[name="icon"]');
    const iconBox = $('#category-icons');

    iconBox.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-icon]');
      if (!btn) return;
      iconInput.value = btn.getAttribute('data-icon');
      iconBox.querySelectorAll('[data-icon]').forEach((item) => {
        const active = item === btn;
        item.setAttribute('aria-pressed', String(active));
        item.className = `w-9 h-9 rounded-full flex items-center justify-center border transition-colors ${
          active
            ? 'bg-light-primary text-light-on-primary border-light-primary'
            : 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container'
        }`;
      });
    });

    root.querySelectorAll('[data-modal-close]').forEach((btn) => {
      btn.addEventListener('click', closeModal);
    });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const name = String(data.get('name') || '').trim();
      if (!name) {
        toast(tr('Nama kategori wajib diisi.'), 'error');
        return;
      }
      const payload = {
        name,
        icon: String(data.get('icon') || 'category'),
        color: String(data.get('color') || 'primary'),
      };
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      try {
        if (editing) await api.updateCategory(category.id, payload);
        else await api.createCategory(payload);
        state.categories = null;
        closeModal();
        toast(editing ? tr('Kategori diperbarui.') : tr('Kategori ditambahkan.'));
        if (state.route === 'pengaturan') renderPengaturan();
        else if (state.route === 'anggaran') loadBudgets(++state.loadToken);
        else renderCurrentRoute();
      } catch (err) {
        submit.disabled = false;
        if (handleAuthError(err)) return;
        toast(err.message, 'error');
      }
    });
  }

  function openCategoryManager() {
    const categories = state.categories || [];
    const rows = categories.length
      ? categories.map(categoryManageRowHTML).join('')
      : `<li class="px-3 py-8 text-center font-body text-body-md text-light-on-surface-variant">${tr('Belum ada kategori. Tambahkan kategori pertamamu.')}</li>`;
    openModal(`
      <div class="flex flex-col gap-4">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-label text-label-md text-light-on-surface-variant">${tr('Kategori pengeluaran')}</p>
            <h2 class="font-title text-title-lg text-light-on-surface">${tr('Kelola kategori')}</h2>
            <p class="font-body text-label-sm text-light-on-surface-variant">${tr('{count} kategori pengeluaran', { count: categories.length })}</p>
          </div>
          <button type="button" data-modal-close class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>
        <button type="button" id="category-manager-add" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
          <span>${tr('Tambah kategori')}</span>
        </button>
        <ul id="category-manager-list" class="divide-y divide-light-outline-variant/40 overflow-y-auto" style="max-height:50vh">${rows}</ul>
      </div>`);

    const root = $('#modal-root');
    root.querySelectorAll('[data-modal-close]').forEach((btn) => btn.addEventListener('click', closeModal));
    $('#category-manager-add').addEventListener('click', () => { closeModal(); openCategoryModal(); });
    $('#category-manager-list').addEventListener('click', async (event) => {
      const editBtn = event.target.closest('[data-edit-category]');
      if (editBtn) {
        const category = (state.categories || []).find(
          (cat) => String(cat.id) === editBtn.getAttribute('data-edit-category')
        );
        if (category) { closeModal(); openCategoryModal(category); }
        return;
      }

      const deleteBtn = event.target.closest('[data-delete-category]');
      if (!deleteBtn) return;
      const category = (state.categories || []).find(
        (cat) => String(cat.id) === deleteBtn.getAttribute('data-delete-category')
      );
      if (!category) return;
      const confirmed = window.confirm(
        tr('Hapus kategori "{name}"? Transaksi lama akan menjadi Tanpa kategori dan anggaran kategori ini ikut terhapus.', { name: category.name })
      );
      if (!confirmed) return;
      deleteBtn.disabled = true;
      try {
        await api.deleteCategory(category.id);
        state.categories = null;
        toast(tr('Kategori dihapus.'));
        await getCategories(true);
        closeModal();
        openCategoryManager();
      } catch (err) {
        deleteBtn.disabled = false;
        if (handleAuthError(err)) return;
        toast(err.message, 'error');
      }
    });
  }

  function quickAmountManageRowHTML(amount, index) {
    return `
      <li class="flex items-center justify-between gap-3 px-3 py-2.5">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-9 h-9 rounded-full bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0">
            <span class="material-symbols-outlined text-[19px]" aria-hidden="true">payments</span>
          </div>
          <span class="font-title text-title-md text-light-on-surface tabular-nums truncate">${rupiah(amount)}</span>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button type="button" data-edit-quick-amount="${index}" title="${tr('Edit nominal cepat')}" class="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary transition-colors">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
          </button>
          <button type="button" data-delete-quick-amount="${index}" title="${tr('Hapus nominal cepat')}" class="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container transition-colors">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
          </button>
        </div>
      </li>`;
  }

  function openQuickAmountManager() {
    const amounts = quickAmounts();
    const rows = amounts.length
      ? amounts.map(quickAmountManageRowHTML).join('')
      : `<li class="px-3 py-8 text-center font-body text-body-md text-light-on-surface-variant">${tr('Belum ada nominal cepat. Tambahkan nominal pertamamu.')}</li>`;
    openModal(`
      <div class="flex flex-col gap-4">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-label text-label-md text-light-on-surface-variant">${tr('Nominal (IDR)')}</p>
            <h2 class="font-title text-title-lg text-light-on-surface">${tr('Kelola nominal cepat')}</h2>
            <p class="font-body text-label-sm text-light-on-surface-variant">${tr('{count} nominal cepat', { count: amounts.length })}</p>
          </div>
          <button type="button" data-modal-close class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>
        <button type="button" id="quick-amount-manager-add" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
          <span>${tr('Tambah nominal cepat')}</span>
        </button>
        <ul id="quick-amount-manager-list" class="divide-y divide-light-outline-variant/40 overflow-y-auto" style="max-height:50vh">${rows}</ul>
      </div>`);

    const root = $('#modal-root');
    root.querySelectorAll('[data-modal-close]').forEach((btn) => btn.addEventListener('click', closeModal));
    $('#quick-amount-manager-add').addEventListener('click', () => {
      closeModal();
      openQuickAmountModal();
    });
    $('#quick-amount-manager-list').addEventListener('click', async (event) => {
      const editBtn = event.target.closest('[data-edit-quick-amount]');
      if (editBtn) {
        closeModal();
        openQuickAmountModal(Number(editBtn.getAttribute('data-edit-quick-amount')));
        return;
      }

      const deleteBtn = event.target.closest('[data-delete-quick-amount]');
      if (!deleteBtn) return;
      const index = Number(deleteBtn.getAttribute('data-delete-quick-amount'));
      const amount = amounts[index];
      if (amount == null) return;
      if (!window.confirm(tr('Hapus nominal cepat {amount}?', { amount: rupiah(amount) }))) return;
      deleteBtn.disabled = true;
      try {
        const settings = await api.updateSettings({
          quickAmounts: amounts.filter((_, itemIndex) => itemIndex !== index),
        });
        state.settings = settings;
        updateQuickAmountSettingCount();
        toast(tr('Nominal cepat dihapus.'));
        closeModal();
        openQuickAmountManager();
      } catch (err) {
        deleteBtn.disabled = false;
        if (handleAuthError(err)) return;
        toast(err.message, 'error');
      }
    });
  }

  function openQuickAmountModal(index) {
    const amounts = quickAmounts();
    const editing = Number.isInteger(index) && index >= 0 && index < amounts.length;
    const current = editing ? amounts[index] : 0;
    openModal(`
      <div class="flex flex-col gap-5">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-label text-label-md text-light-on-surface-variant">${tr('Nominal cepat')}</p>
            <h2 class="font-title text-title-lg text-light-on-surface">${editing ? tr('Edit nominal cepat') : tr('Tambah nominal cepat')}</h2>
          </div>
          <button type="button" data-modal-close class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>
        <form id="quick-amount-form" class="flex flex-col gap-4" novalidate>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">${tr('Nominal (IDR)')}</span>
            <div class="flex items-center gap-2">
              <input id="quick-amount-input" type="text" inputmode="numeric" value="${current > 0 ? Number(current).toLocaleString('id-ID') : ''}" placeholder="0" class="w-full min-w-0 px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-mono text-mono-md tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
              ${calculatorButtonHTML('quick-amount-input')}
            </div>
          </label>
          <p class="font-body text-label-sm text-light-on-surface-variant">${tr('Nominal cepat akan tampil sebagai tombol di formulir transaksi.')} ${tr('Maksimal {count} nominal cepat.', { count: MAX_QUICK_AMOUNTS })}</p>
          <p id="quick-amount-error" class="hidden font-body text-body-md text-light-error bg-light-error-container text-light-on-error-container rounded-md px-3 py-2"></p>
          <div class="flex items-center justify-end gap-2 pt-1">
            <button type="button" data-modal-close class="px-5 py-2.5 rounded-full text-light-on-surface-variant font-label text-label-md hover:bg-light-surface-container-low">${tr('Batal')}</button>
            <button type="submit" class="px-6 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container">${tr('Simpan perubahan')}</button>
          </div>
        </form>
      </div>`);

    const root = $('#modal-root');
    const input = $('#quick-amount-input');
    const errorBox = $('#quick-amount-error');
    const showError = (message) => {
      errorBox.textContent = message;
      errorBox.classList.remove('hidden');
    };
    input.addEventListener('input', () => {
      input.value = formatDigitsInput(input.value);
    });
    bindCalculatorButtons(root);
    root.querySelectorAll('[data-modal-close]').forEach((btn) => {
      btn.addEventListener('click', closeModal);
    });

    $('#quick-amount-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const amount = Number(digitsOnly(input.value) || 0);
      if (!Number.isSafeInteger(amount) || amount <= 0) {
        showError(tr('Nominal cepat wajib lebih dari 0.'));
        return;
      }
      const others = amounts.filter((_, itemIndex) => itemIndex !== index);
      if (others.includes(amount)) {
        showError(tr('Nominal cepat sudah ada.'));
        return;
      }
      if (!editing && amounts.length >= MAX_QUICK_AMOUNTS) {
        showError(tr('Maksimal {count} nominal cepat.', { count: MAX_QUICK_AMOUNTS }));
        return;
      }
      const next = amounts.slice();
      if (editing) next[index] = amount;
      else next.push(amount);
      const submit = event.target.querySelector('button[type="submit"]');
      submit.disabled = true;
      try {
        const settings = await api.updateSettings({ quickAmounts: next });
        state.settings = settings;
        updateQuickAmountSettingCount();
        closeModal();
        toast(editing ? tr('Nominal cepat diperbarui.') : tr('Nominal cepat ditambahkan.'));
        openQuickAmountManager();
      } catch (err) {
        submit.disabled = false;
        if (handleAuthError(err)) return;
        showError(err.message);
      }
    });
  }

  /* ---------------------------------- catat ------------------------------- */

  function catatFormHTML(categories) {
    const timeEnabled = featureEnabled('time');
    const chips = categories.length
      ? categories
          .map(
            (cat, index) => `
              <button type="button" data-cat="${cat.id}" aria-pressed="${index === 0}" class="cat-chip ${index === 0 ? CAT_CHIP_ACTIVE : CAT_CHIP_INACTIVE}">
                ${iconHTML(cat.icon, 'text-[18px]')}
                <span>${esc(cat.name)}</span>
              </button>`
          )
          .join('')
      : `<p class="font-body text-body-md text-light-on-surface-variant">${tr('Belum ada kategori. Tambahkan kategori di halaman pengaturan.')}</p>`;

    return `
      <div class="max-w-2xl mx-auto w-full flex flex-col gap-gutter-lg">
        <div class="flex items-center justify-between gap-3">
          <div>
            <span class="font-label text-label-md text-light-on-surface-variant">${tr('Transaksi baru')}</span>
            <h1 id="catat-title" class="font-headline text-headline-md sm:text-headline-lg text-light-on-surface mt-1">${tr('Catat pengeluaran baru')}</h1>
          </div>
          <a href="#/ringkasan" class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-light-surface-container-low text-light-primary border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container transition-colors">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
            <span class="hidden sm:inline">${tr('Kembali')}</span>
          </a>
        </div>

        <form id="catat-form" class="bg-light-surface-container-lowest rounded-xl p-6 sm:p-8 border border-light-outline-variant/50 flex flex-col gap-6" novalidate>
          <div class="grid grid-cols-2 gap-2 p-1 rounded-full bg-light-surface-container">
            <button type="button" data-type="expense" class="py-2.5 rounded-full bg-light-surface-container-lowest text-light-primary font-label text-label-lg transition-colors duration-state-change">${tr('Pengeluaran')}</button>
            <button type="button" data-type="income" class="py-2.5 rounded-full text-light-on-surface-variant font-label text-label-lg hover:text-light-on-surface transition-colors duration-state-change">${tr('Pemasukan')}</button>
          </div>

          <div class="flex flex-col gap-3">
            <label for="amount-input" class="font-label text-label-md text-light-on-surface">${tr('Nominal (IDR)')}</label>
            <div class="flex items-center gap-3 border-b border-light-outline-variant pb-3">
              <span class="font-headline text-headline-lg text-light-on-surface-variant">Rp</span>
              <input id="amount-input" type="text" inputmode="numeric" placeholder="0" class="w-full min-w-0 bg-transparent border-0 p-0 font-headline text-display-lg-mobile sm:text-display-lg tabular-nums text-light-on-surface focus:ring-0 focus:outline-none">
              ${calculatorButtonHTML('amount-input')}
            </div>
            <div class="flex flex-wrap gap-2">${quickAmountsHTML()}</div>
          </div>

          <div id="category-section" class="flex flex-col gap-3">
            <span class="font-label text-label-md text-light-on-surface">${tr('Kategori')}</span>
            <div id="category-chips" class="flex flex-wrap gap-2.5">${chips}</div>
          </div>

          <div id="catat-vehicle-section" class="hidden flex flex-col gap-4 rounded-xl border border-light-outline-variant bg-light-surface-container-low p-5">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full bg-light-surface-container-lowest text-light-primary flex items-center justify-center shrink-0">
                <span id="catat-vehicle-icon" class="material-symbols-outlined text-[20px]" aria-hidden="true">directions_car</span>
              </div>
              <div class="min-w-0">
                <p class="font-label text-label-md text-light-on-surface-variant">${tr('Kendaraan terhubung')}</p>
                <p id="catat-vehicle-name" class="font-title text-title-md text-light-on-surface truncate"></p>
              </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label class="flex flex-col gap-1.5">
                <span class="font-label text-label-md text-light-on-surface">${tr('Jenis biaya kendaraan')}</span>
                <select id="catat-vehicle-type" name="vehicleExpenseType" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
                  ${['fuel', 'service', 'oil', 'insurance', 'tax', 'purchase', 'accessories', 'other']
                    .map((type) => `<option value="${type}">${vehicleExpenseLabel(type)}</option>`)
                    .join('')}
                </select>
              </label>
              <label class="flex flex-col gap-1.5">
                <span class="font-label text-label-md text-light-on-surface">${tr('Odometer (km, opsional)')}</span>
                <input id="catat-vehicle-odometer" name="odometer" type="number" min="0" step="1" placeholder="${tr('Opsional')}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
              </label>
            </div>
            <div id="catat-fuel-fields" class="hidden grid grid-cols-1 gap-4">
              <label class="flex flex-col gap-1.5">
                <span class="font-label text-label-md text-light-on-surface">${tr('Bahan bakar (liter)')}</span>
                <input id="catat-fuel-liters" name="liters" type="number" min="0" max="10000" step="0.01" placeholder="0" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
              </label>
              <div class="flex flex-col gap-2" role="group" aria-labelledby="catat-fuel-level-label">
                <div class="flex items-center justify-between gap-3">
                  <label id="catat-fuel-level-label" for="catat-tank-level" class="font-label text-label-md text-light-on-surface">${tr('Level tangki setelah isi')}</label>
                  <span id="catat-fuel-hint" class="font-label text-label-md text-light-primary"></span>
                </div>
                <div id="catat-tank-controls" class="flex items-center gap-3">
                  <div class="flex-1 min-w-0 flex flex-col gap-1.5">
                    <input id="catat-tank-level" name="tankLevelLiters" type="range" min="0" max="100" step="0.01" value="100" class="w-full cursor-pointer" style="accent-color: rgb(var(--u-primary));">
                    <span class="flex justify-between font-body text-label-sm text-light-on-surface-variant">
                      <span id="catat-tank-min">0 L</span><span id="catat-tank-mid">50 L</span><span id="catat-tank-max">100 L</span>
                    </span>
                  </div>
                  <span class="flex items-center gap-1.5 shrink-0">
                    <input id="catat-tank-input" type="number" min="0" max="100" step="0.01" inputmode="decimal" value="100" aria-label="${tr('Level tangki setelah isi (L)')}" class="px-3 py-2 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md tabular-nums text-right focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none" style="width:5.5rem;">
                    <span class="font-label text-label-md text-light-on-surface-variant">L</span>
                  </span>
                </div>
                <p id="catat-tank-note" class="hidden font-body text-label-md text-light-on-surface-variant">${tr('Atur kapasitas tangki kendaraan di menu Kendaraan untuk mencatat level tangki dalam liter.')}</p>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label class="sm:col-span-2 flex flex-col gap-1.5">
              <span class="font-label text-label-md text-light-on-surface">${tr('Catatan')}</span>
              <input name="note" type="text" maxlength="200" placeholder="${tr('Contoh: Kopi pagi atau bayar parkir')}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-1.5${timeEnabled ? '' : ' sm:col-span-2'}">
              <span class="font-label text-label-md text-light-on-surface">${tr('Tanggal')}</span>
              <input name="date" type="date" value="${todayStr()}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            ${timeEnabled ? `<label class="flex flex-col gap-1.5">
              <span class="font-label text-label-md text-light-on-surface">${tr('Waktu')}</span>
              <input name="time" type="time" value="${currentTimeStr()}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>` : ''}
          </div>

          <p id="catat-error" class="hidden font-body text-body-md text-light-error bg-light-error-container text-light-on-error-container rounded-md px-3 py-2"></p>

          <div class="flex items-center justify-end gap-3 pt-1">
            <button id="catat-submit" type="submit" class="inline-flex items-center justify-center gap-2 px-6 sm:px-8 py-3.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container active:scale-95 transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2">
              <span id="catat-submit-label">${tr('Simpan pengeluaran')}</span>
            </button>
          </div>
        </form>
      </div>`;
  }

  async function renderCatat() {
    const token = ++state.loadToken;
    setHeader(tr('Transaksi baru'), tr('Catat transaksi'), { showAdd: false });
    view().innerHTML = loadingView();
    let categories;
    try {
      categories = await getCategories();
    } catch (err) {
      if (token !== state.loadToken || handleAuthError(err)) return;
      view().innerHTML = errorView(err.message);
      bindRetry();
      return;
    }
    if (token !== state.loadToken) return;
    view().innerHTML = catatFormHTML(categories);

    let type = 'expense';
    let categoryId = categories.length ? categories[0].id : null;

    const amountInput = $('#amount-input');
    const errorBox = $('#catat-error');
    const vehicleSection = $('#catat-vehicle-section');
    const vehicleName = $('#catat-vehicle-name');
    const vehicleIcon = $('#catat-vehicle-icon');
    const vehicleTypeSelect = $('#catat-vehicle-type');
    const vehicleOdometer = $('#catat-vehicle-odometer');
    const fuelFields = $('#catat-fuel-fields');
    const fuelLiters = $('#catat-fuel-liters');
    const tankRange = $('#catat-tank-level');
    const tankInput = $('#catat-tank-input');
    const tankControls = $('#catat-tank-controls');
    const tankNote = $('#catat-tank-note');
    const tankMinLabel = $('#catat-tank-min');
    const tankMidLabel = $('#catat-tank-mid');
    const tankMaxLabel = $('#catat-tank-max');
    const fuelHint = $('#catat-fuel-hint');
    let vehicleTankSize = 0;

    function showError(message) {
      errorBox.textContent = message;
      errorBox.classList.remove('hidden');
    }

    function currentCategory() {
      return categories.find((cat) => Number(cat.id) === Number(categoryId)) || null;
    }

    function updateFuelHint() {
      if (!(vehicleTankSize > 0)) {
        fuelHint.textContent = '';
        return;
      }
      const liters = Number(tankRange.value);
      if (!Number.isFinite(liters)) {
        fuelHint.textContent = '';
        return;
      }
      const percent = Math.max(0, Math.min(100, Math.round((liters / vehicleTankSize) * 100)));
      fuelHint.textContent = `${percent}%`;
    }

    function configureTankLevel(reset) {
      const hasCapacity = vehicleTankSize > 0;
      tankControls.classList.toggle('hidden', !hasCapacity);
      tankNote.classList.toggle('hidden', hasCapacity);
      if (!hasCapacity) {
        fuelHint.textContent = '';
        return;
      }
      const max = String(vehicleTankSize);
      tankRange.min = '0';
      tankRange.max = max;
      tankRange.step = '0.01';
      tankInput.min = '0';
      tankInput.max = max;
      tankInput.step = '0.01';
      tankMinLabel.textContent = '0 L';
      tankMidLabel.textContent = `${tankText(vehicleTankSize / 2)} L`;
      tankMaxLabel.textContent = `${tankText(vehicleTankSize)} L`;
      if (reset) {
        tankRange.value = max;
        tankInput.value = max;
      } else {
        const current = Math.max(0, Math.min(vehicleTankSize, Number(tankRange.value) || 0));
        tankRange.value = String(current);
        tankInput.value = String(current);
      }
      updateFuelHint();
    }

    function toggleFuelFields() {
      const fuel = vehicleTypeSelect.value === 'fuel';
      fuelFields.classList.toggle('hidden', !fuel);
      if (fuel) updateFuelHint();
    }

    function updateVehicleSection(resetType) {
      const category = currentCategory();
      const active = featureEnabled('vehicle') && type === 'expense' && category && category.vehicleId;
      vehicleSection.classList.toggle('hidden', !active);
      if (!active) {
        vehicleTankSize = 0;
        return;
      }
      vehicleName.textContent = category.vehicleName || '';
      vehicleIcon.textContent = category.vehicleKind === 'motorcycle' ? 'two_wheeler' : 'directions_car';
      vehicleTankSize = Number(category.vehicleTankSize) || 0;
      if (resetType) {
        vehicleTypeSelect.value = vehicleExpenseTypeFromCategoryName(category.name);
      }
      configureTankLevel(resetType);
      toggleFuelFields();
    }

    amountInput.addEventListener('input', () => {
      amountInput.value = formatDigitsInput(amountInput.value);
    });
    amountInput.focus();
    bindQuickAmountButtons(view(), amountInput);
    bindCalculatorButtons(view());

    vehicleTypeSelect.addEventListener('change', toggleFuelFields);
    tankRange.addEventListener('input', () => {
      tankInput.value = tankRange.value;
      updateFuelHint();
    });
    tankInput.addEventListener('input', () => {
      if (tankInput.value === '') return;
      const value = Number(tankInput.value);
      if (!Number.isFinite(value)) return;
      tankRange.value = String(Math.max(0, Math.min(vehicleTankSize, value)));
      updateFuelHint();
    });
    tankInput.addEventListener('change', () => {
      const raw = tankInput.value.trim();
      if (raw === '') {
        tankInput.value = tankRange.value;
        return;
      }
      const value = Number(raw);
      if (!Number.isFinite(value)) {
        tankInput.value = tankRange.value;
        return;
      }
      const clamped = Math.max(0, Math.min(vehicleTankSize, Math.round(value * 100) / 100));
      tankRange.value = String(clamped);
      tankInput.value = String(clamped);
      updateFuelHint();
    });

    function selectCategory(id) {
      categoryId = id;
      view().querySelectorAll('.cat-chip').forEach((chip) => {
        const active = Number(chip.getAttribute('data-cat')) === id;
        chip.setAttribute('aria-pressed', String(active));
        chip.className = `cat-chip ${active ? CAT_CHIP_ACTIVE : CAT_CHIP_INACTIVE}`;
      });
      updateVehicleSection(true);
    }

    view().querySelectorAll('.cat-chip').forEach((chip) => {
      chip.addEventListener('click', () => selectCategory(Number(chip.getAttribute('data-cat'))));
    });

    function setType(nextType) {
      type = nextType;
      view().querySelectorAll('[data-type]').forEach((btn) => {
        const active = btn.getAttribute('data-type') === type;
        btn.className = active
          ? 'py-2.5 rounded-full bg-light-surface-container-lowest text-light-primary font-label text-label-lg transition-colors duration-state-change'
          : 'py-2.5 rounded-full text-light-on-surface-variant font-label text-label-lg hover:text-light-on-surface transition-colors duration-state-change';
      });
      $('#category-section').classList.toggle('hidden', type === 'income');
      $('#catat-title').textContent =
        type === 'income' ? tr('Catat pemasukan baru') : tr('Catat pengeluaran baru');
      $('#catat-submit-label').textContent =
        type === 'income' ? tr('Simpan pemasukan') : tr('Simpan pengeluaran');
      errorBox.classList.add('hidden');
      updateVehicleSection(true);
    }

    view().querySelectorAll('[data-type]').forEach((btn) => {
      btn.addEventListener('click', () => setType(btn.getAttribute('data-type')));
    });

    updateVehicleSection(true);

    $('#catat-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const amount = Number(digitsOnly(amountInput.value) || 0);
      if (amount <= 0) {
        showError(tr('Masukkan nominal lebih dari 0.'));
        return;
      }
      if (type === 'expense' && !categoryId) {
        showError(tr('Pilih kategori pengeluaran.'));
        return;
      }
      const form = event.target;
      const category = currentCategory();
      const timeField = form.querySelector('[name="time"]');
      const body = {
        type,
        amount,
        categoryId: type === 'expense' ? categoryId : null,
        note: String(form.querySelector('[name="note"]').value || '').trim(),
        date: String(form.querySelector('[name="date"]').value || todayStr()),
        time: featureEnabled('time') && timeField ? String(timeField.value || '') : '',
      };

      if (featureEnabled('vehicle') && type === 'expense' && category && category.vehicleId) {
        const expenseType = vehicleTypeSelect.value;
        body.vehicleExpenseType = expenseType;
        if (vehicleOdometer.value !== '') {
          const odometer = Number(vehicleOdometer.value);
          if (!Number.isFinite(odometer) || odometer < 0) {
            showError(tr('Odometer kendaraan tidak valid.'));
            return;
          }
          body.odometer = odometer;
        }
        if (expenseType === 'fuel') {
          const liters = Number(fuelLiters.value);
          if (!Number.isFinite(liters) || liters <= 0) {
            showError(tr('Jumlah liter wajib diisi untuk bahan bakar.'));
            return;
          }
          if (!(vehicleTankSize > 0)) {
            showError(tr('Atur kapasitas tangki kendaraan di menu Kendaraan untuk mencatat level tangki dalam liter.'));
            return;
          }
          const rawLevel = tankInput.value.trim();
          const levelLiters = Number(rawLevel);
          if (rawLevel === '' || !Number.isFinite(levelLiters)
            || levelLiters < 0 || levelLiters > vehicleTankSize) {
            showError(tr('Level tangki harus antara 0 dan {max} liter.', { max: tankText(vehicleTankSize) }));
            return;
          }
          const percent = Math.max(0, Math.min(100, (levelLiters / vehicleTankSize) * 100));
          body.liters = liters;
          body.fuelLevelPercent = Math.round(percent * 100) / 100;
          body.fullTank = levelLiters >= vehicleTankSize - 0.005;
        }
      }

      const submit = $('#catat-submit');
      submit.disabled = true;
      $('#catat-submit-label').textContent = tr('Menyimpan…');
      try {
        await api.createTransaction(body);
        toast(type === 'income' ? tr('Pemasukan tersimpan.') : tr('Pengeluaran tersimpan.'));
        state.categories = null;
        window.location.hash = '#/ringkasan';
      } catch (err) {
        submit.disabled = false;
        $('#catat-submit-label').textContent =
          type === 'income' ? tr('Simpan pemasukan') : tr('Simpan pengeluaran');
        if (handleAuthError(err)) return;
        showError(err.message);
      }
    });
  }

  /* -------------------------------- pengaturan ---------------------------- */

  function themeOptionHTML(value, label, icon) {
    const active = currentTheme() === value;
    return `
      <button type="button" data-theme="${value}" aria-pressed="${active}" class="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border transition-colors ${
        active
          ? 'border-light-primary bg-light-primary text-light-on-primary'
          : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
      }">
        <span class="material-symbols-outlined text-[19px]" aria-hidden="true">${icon}</span>
        <span class="font-label text-label-md">${label}</span>
      </button>`;
  }

  function languageOptionHTML(value, label) {
    const active = state.language === value;
    return `
      <button type="button" data-language="${value}" aria-pressed="${active}" class="flex items-center justify-between gap-3 px-4 py-4 rounded-xl border transition-colors ${
        active
          ? 'border-light-primary bg-light-primary text-light-on-primary'
          : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
      }">
        <span class="font-label text-label-md">${label}</span>
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">${active ? 'check_circle' : 'translate'}</span>
      </button>`;
  }

  function addPositionOptionHTML(value, label, icon) {
    const active = addButtonPosition() === value;
    return `
      <button type="button" data-add-position="${value}" aria-pressed="${active}" class="flex items-center justify-center gap-2 px-2 py-2.5 rounded-xl border transition-colors ${
        active
          ? 'border-light-primary bg-light-primary text-light-on-primary'
          : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
      }">
        <span class="material-symbols-outlined text-[19px]" aria-hidden="true">${icon}</span>
        <span class="font-label text-label-sm">${label}</span>
      </button>`;
  }

  function featureToggleHTML(key, label, description, icon, enabled) {
    return `
      <div class="flex items-center justify-between gap-3 rounded-md bg-light-surface-container-low px-3 py-2.5">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-8 h-8 rounded-full bg-light-surface-container-lowest text-light-primary flex items-center justify-center shrink-0">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">${icon}</span>
          </div>
          <div class="min-w-0">
            <p class="font-title text-label-lg text-light-on-surface">${label}</p>
            <p class="font-body text-label-sm text-light-on-surface-variant truncate">${description}</p>
          </div>
        </div>
        <button type="button" data-setting-feature="${key}" aria-pressed="${enabled}" class="shrink-0 px-2 py-1 rounded-full font-label text-label-sm transition-colors ${
          enabled ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container-lowest text-light-on-surface-variant'
        }">${enabled ? tr('Aktif') : tr('Nonaktif')}</button>
      </div>`;
  }

  function categoryManageRowHTML(cat) {
    return `
      <li class="flex items-center justify-between gap-3 px-3 py-2.5">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-9 h-9 rounded-full ${iconTone(cat.color)} flex items-center justify-center shrink-0">
            ${iconHTML(cat.icon, 'text-[19px]')}
          </div>
          <div class="flex flex-col min-w-0">
            <span class="font-title text-title-md text-light-on-surface truncate">${esc(cat.name)}</span>
            <span class="font-body text-label-sm text-light-on-surface-variant">${cat.color === 'secondary' ? tr('Koral') : cat.color === 'success' ? tr('Hijau') : cat.color === 'warning' ? tr('Kuning') : tr('Biru')}</span>
          </div>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button type="button" data-edit-category="${cat.id}" title="${tr('Edit kategori')}" class="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary transition-colors">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
          </button>
          <button type="button" data-delete-category="${cat.id}" title="${tr('Hapus kategori')}" class="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container transition-colors">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
          </button>
        </div>
      </li>`;
  }

  function normalizeSettingsOrder(order) {
    const result = [];
    (Array.isArray(order) ? order : []).forEach((key) => {
      if (SETTINGS_SECTION_META[key] && !result.includes(key)) result.push(key);
    });
    SETTINGS_SECTION_KEYS.forEach((key) => {
      if (!result.includes(key)) result.push(key);
    });
    return result;
  }

  function applySettingsCardOrder(settings) {
    const grid = $('#settings-grid');
    if (!grid) return;
    const cards = Array.from(grid.querySelectorAll('article'));
    cards.forEach((card, index) => {
      const key = SETTINGS_SECTION_KEYS[index];
      if (key) card.setAttribute('data-settings-card', key);
    });
    normalizeSettingsOrder(settings.settingsOrder).forEach((key) => {
      const card = cards.find((item) => item.getAttribute('data-settings-card') === key);
      if (card) grid.appendChild(card);
    });
    grid.querySelectorAll('[data-settings-column]').forEach((column) => column.remove());
  }

  function openSettingsOrderModal(settings) {
    const defaultOrder = normalizeSettingsOrder(settings.settingsOrderDefault);
    let order = normalizeSettingsOrder(settings.settingsOrder);

    openModal(`
      <div class="flex flex-col gap-4">
        <div>
          <h2 class="font-title text-title-lg text-light-on-surface">${tr('Urutan menu Pengaturan')}</h2>
          <p class="font-body text-label-md text-light-on-surface-variant mt-1">${tr('Atur urutan kartu di halaman Pengaturan sesuai kebutuhanmu.')}</p>
          <p class="font-body text-label-sm text-light-on-surface-variant mt-1">${tr('Urutan default mengikuti pengaturan admin.')}</p>
        </div>
        <div id="settings-order-list" class="flex flex-col gap-2"></div>
        <div class="flex flex-col sm:flex-row sm:justify-between gap-2">
          <button type="button" id="settings-order-reset" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-surface-container-low text-light-primary font-label text-label-md hover:bg-light-surface-container transition-colors">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">restart_alt</span>
            <span>${tr('Kembalikan default')}</span>
          </button>
          <button type="button" id="settings-order-save" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">save</span>
            <span>${tr('Simpan urutan')}</span>
          </button>
        </div>
      </div>`);

    const root = $('#modal-root');
    const list = root.querySelector('#settings-order-list');
    const buttonClass = 'w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary transition-colors disabled:opacity-60 disabled:cursor-not-allowed';

    const paint = () => {
      list.innerHTML = order.map((key, index) => {
        const meta = SETTINGS_SECTION_META[key] || { label: key, icon: 'drag_indicator' };
        const label = tr(meta.label);
        return `
          <div class="flex items-center justify-between gap-3 rounded-lg border border-light-outline-variant/60 bg-light-surface-container-lowest px-3 py-2">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">${meta.icon}</span>
              <span class="font-label text-label-md text-light-on-surface truncate">${esc(label)}</span>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" data-order-up="${key}" title="${tr('Naikkan {name}', { name: label })}" aria-label="${tr('Naikkan {name}', { name: label })}" class="${buttonClass}" ${index === 0 ? 'disabled' : ''}>
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_upward</span>
              </button>
              <button type="button" data-order-down="${key}" title="${tr('Turunkan {name}', { name: label })}" aria-label="${tr('Turunkan {name}', { name: label })}" class="${buttonClass}" ${index === order.length - 1 ? 'disabled' : ''}>
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_downward</span>
              </button>
            </div>
          </div>`;
      }).join('');
    };

    list.addEventListener('click', (event) => {
      const up = event.target.closest('[data-order-up]');
      const down = event.target.closest('[data-order-down]');
      const button = up || down;
      if (!button || button.disabled) return;
      const key = up ? button.getAttribute('data-order-up') : button.getAttribute('data-order-down');
      const index = order.indexOf(key);
      const nextIndex = index + (up ? -1 : 1);
      if (index < 0 || nextIndex < 0 || nextIndex >= order.length) return;
      [order[index], order[nextIndex]] = [order[nextIndex], order[index]];
      paint();
    });

    root.querySelector('#settings-order-reset').addEventListener('click', () => {
      order = defaultOrder.slice();
      paint();
    });

    root.querySelector('#settings-order-save').addEventListener('click', async (event) => {
      const button = event.currentTarget;
      button.disabled = true;
      try {
        const nextSettings = await api.updateSettings({ settingsOrder: order });
        state.settings = nextSettings;
        closeModal();
        toast(tr('Urutan menu disimpan.'));
        renderPengaturan();
      } catch (err) {
        button.disabled = false;
        if (handleAuthError(err)) return;
        toast(err.message, 'error');
      }
    });

    paint();
  }

  function settingsHTML(settings, categories) {
    const startDay = Number(settings.fiscalStartDay) || 1;
    const period = periodKeyForDate(todayStr(), startDay);
    const range = periodRangeLabel(period, startDay);
    const orderEnabled = settings.settingsOrderEnabled === true;

    return `
      <div class="flex flex-col gap-gutter-md">
        ${orderEnabled ? `
        <div class="bg-light-surface-container-lowest rounded-xl p-4 border border-light-outline-variant/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="min-w-0">
            <h2 class="font-title text-title-md text-light-on-surface">${tr('Urutan menu')}</h2>
            <p class="font-body text-label-md text-light-on-surface-variant">${tr('Ubah urutan tampilan kartu pengaturan.')}</p>
          </div>
          <button type="button" id="settings-order-open" class="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-surface-container-low text-light-primary font-label text-label-md hover:bg-light-surface-container transition-colors">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">swap_vert</span>
            <span>${tr('Atur urutan')}</span>
          </button>
        </div>` : ''}

      <div id="settings-grid" class="grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-start">
        <div data-settings-column style="display:contents">
          <article class="bg-light-surface-container-lowest rounded-xl p-4 border border-light-outline-variant/50 flex flex-col gap-3">
            <header class="flex items-start justify-between gap-4">
              <div>
                <h2 class="font-title text-title-md text-light-on-surface">${tr('Periode anggaran')}</h2>
                <p class="font-body text-label-md text-light-on-surface-variant">${tr('Tentukan tanggal mulai siklus bulanan (1–31). Label periode mengikuti bulan mulai.')}</p>
              </div>
              <span class="w-10 h-10 rounded-full bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">calendar_month</span>
              </span>
            </header>
            <form id="settings-form" class="flex flex-col gap-3">
              <label class="flex flex-col gap-2">
                <span class="font-label text-label-md text-light-on-surface">${tr('Tanggal mulai (1–31)')}</span>
                <input id="fiscal-start" type="number" min="1" max="31" step="1" value="${startDay}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-label-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
                <span class="font-body text-label-sm text-light-on-surface-variant">${tr('Tanggal 29–31 otomatis mengikuti akhir bulan bila bulan lebih pendek.')}</span>
              </label>
              <div class="rounded-md bg-light-surface-container-low px-4 py-3 flex flex-col gap-1">
                <span class="font-label text-label-md text-light-on-surface-variant">${tr('Periode saat ini')}</span>
                <span id="fiscal-preview" class="font-title text-title-md text-light-on-surface">${esc(monthLabel(period))}</span>
                <span id="fiscal-preview-range" class="font-body text-label-md text-light-on-surface-variant">${esc(range)}</span>
              </div>
              <div class="flex justify-end">
                <button type="submit" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors">
                  <span class="material-symbols-outlined text-[18px]" aria-hidden="true">save</span>
                  <span>${tr('Simpan periode')}</span>
                </button>
              </div>
            </form>
          </article>

          <article class="bg-light-surface-container-lowest rounded-xl p-4 border border-light-outline-variant/50 flex flex-col gap-3">
            <header>
              <h2 class="font-title text-title-md text-light-on-surface">${tr('Fitur')}</h2>
              <p class="font-body text-label-md text-light-on-surface-variant">${tr('Aktifkan atau sembunyikan modul sesuai kebutuhanmu.')}</p>
            </header>
            <div class="flex flex-col gap-2">
              ${featureToggleHTML(
                'budget',
                tr('Anggaran kategori'),
                tr('Menu anggaran, grafik kategori, dan pengingat batas belanja.'),
                'pie_chart',
                settings.budgetEnabled !== false
              )}
              ${featureToggleHTML(
                'vehicle',
                tr('Kendaraan'),
                tr('Catat bahan bakar, servis, dan pengingat perawatan kendaraan.'),
                'directions_car',
                Boolean(settings.vehicleEnabled)
              )}
              ${featureToggleHTML(
                'time',
                tr('Input waktu transaksi'),
                tr('Tampilkan kolom waktu saat mencatat transaksi baru.'),
                'schedule',
                Boolean(settings.transactionTimeEnabled)
              )}
            </div>
          </article>

          <article class="bg-light-surface-container-lowest rounded-xl p-4 border border-light-outline-variant/50 flex flex-col gap-3">
            <header>
              <h2 class="font-title text-title-md text-light-on-surface">${tr('Tampilan')}</h2>
              <p class="font-body text-label-md text-light-on-surface-variant">${tr('Preferensi tema disimpan di perangkat ini.')}</p>
            </header>
            <div class="grid grid-cols-3 gap-2">
              ${themeOptionHTML('light', tr('Terang'), 'light_mode')}
              ${themeOptionHTML('dark', tr('Gelap'), 'dark_mode')}
              ${themeOptionHTML('catppuccin', 'Catppuccin', 'palette')}
            </div>
          </article>

          <article class="bg-light-surface-container-lowest rounded-xl p-4 border border-light-outline-variant/50 flex flex-col gap-3">
            <header>
              <h2 class="font-title text-title-md text-light-on-surface">${tr('Tombol tambah transaksi')}</h2>
              <p class="font-body text-label-md text-light-on-surface-variant">${tr('Pilih posisi tombol tambah transaksi baru.')}</p>
            </header>
            <div class="grid grid-cols-3 gap-2">
              ${addPositionOptionHTML('header', tr('Header'), 'view_headline')}
              ${addPositionOptionHTML('left', tr('Kiri'), 'arrow_back')}
              ${addPositionOptionHTML('right', tr('Kanan'), 'arrow_forward')}
            </div>
          </article>

          <article class="bg-light-surface-container-lowest rounded-xl p-4 border border-light-outline-variant/50 flex flex-col gap-3">
            <header>
              <h2 class="font-title text-title-md text-light-on-surface">${tr('Bahasa')}</h2>
              <p class="font-body text-label-md text-light-on-surface-variant">${tr('Pilih bahasa antarmuka.')}</p>
            </header>
            <div class="grid grid-cols-2 gap-3">
              ${languageOptionHTML('id', tr('Indonesia'))}
              ${languageOptionHTML('en', 'English')}
            </div>
          </article>

          <article class="bg-light-surface-container-lowest rounded-xl p-4 border border-light-outline-variant/50 flex flex-col gap-3">
            <header>
              <h2 class="font-title text-title-md text-light-on-surface">${tr('Ekspor &amp; impor CSV')}</h2>
              <p class="font-body text-label-md text-light-on-surface-variant">${tr('Cadangkan seluruh transaksi, atau pulihkan dari file CSV.')}</p>
            </header>
            <button type="button" id="csv-export" class="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-light-surface-container-low text-light-primary font-label text-label-md hover:bg-light-surface-container transition-colors">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
              <span>${tr('Ekspor semua transaksi (.csv)')}</span>
            </button>
            <div class="rounded-md border border-light-outline-variant bg-light-surface-container-low px-4 py-3 flex flex-col gap-3">
              <p class="font-body text-label-md text-light-on-surface-variant">${tr('Impor akan')} <span class="font-label text-light-error">${tr('mengganti seluruh transaksi')}</span> ${tr('yang ada. Buat ekspor terlebih dahulu sebagai cadangan.')}</p>
              <input id="csv-file" type="file" accept=".csv,text/csv" class="block w-full font-body text-label-md text-light-on-surface file:mr-3 file:px-4 file:py-2 file:rounded-full file:border-0 file:bg-light-primary file:text-light-on-primary file:font-label file:text-label-md">
              <button type="button" id="csv-import" disabled class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors disabled:cursor-not-allowed disabled:opacity-60">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">upload_file</span>
                <span>${tr('Impor dan ganti transaksi')}</span>
              </button>
            </div>
          </article>

          <article class="bg-light-surface-container-lowest rounded-xl p-4 border border-light-outline-variant/50 flex flex-col gap-3">
            <header>
              <h2 class="font-title text-title-md text-light-on-surface">${tr('Sesi')}</h2>
              <p class="font-body text-label-md text-light-on-surface-variant">${tr('Keluar dari akun ini di perangkat ini.')}</p>
            </header>
            <button type="button" id="settings-logout" class="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md hover:opacity-90 transition-colors">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">logout</span>
              <span>${tr('Logout')}</span>
            </button>
          </article>
        </div>

        <div data-settings-column style="display:contents">
        <article class="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/50 p-4 flex flex-col gap-3">
          <header class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h2 class="font-title text-title-md text-light-on-surface">${tr('Kategori')}</h2>
              <p class="font-body text-label-md text-light-on-surface-variant">${tr('{count} kategori pengeluaran', { count: categories.length })}</p>
            </div>
            <div class="w-10 h-10 rounded-full bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0">
              <span class="material-symbols-outlined text-[20px]" aria-hidden="true">category</span>
            </div>
          </header>
          <p class="font-body text-label-md text-light-on-surface-variant">${tr('Kelola nama, ikon, dan warna kategori dari dialog.')}</p>
          <div class="flex flex-col gap-2">
            <button type="button" id="settings-manage-categories" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">tune</span>
              <span>${tr('Kelola kategori')}</span>
            </button>
            <button type="button" id="settings-add-category" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-surface-container-low text-light-primary font-label text-label-md hover:bg-light-surface-container transition-colors">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
              <span>${tr('Tambah kategori')}</span>
            </button>
          </div>
        </article>

        <article class="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/50 p-4 flex flex-col gap-3">
          <header class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h2 class="font-title text-title-md text-light-on-surface">${tr('Nominal cepat')}</h2>
              <p id="settings-quick-amount-count" class="font-body text-label-md text-light-on-surface-variant">${tr('{count} nominal cepat', { count: quickAmounts().length })}</p>
            </div>
            <div class="w-10 h-10 rounded-full bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0">
              <span class="material-symbols-outlined text-[20px]" aria-hidden="true">payments</span>
            </div>
          </header>
          <p class="font-body text-label-md text-light-on-surface-variant">${tr('Atur nominal yang tampil sebagai tombol cepat saat mencatat transaksi.')}</p>
          <div class="flex flex-col gap-2">
            <button type="button" id="settings-manage-quick-amounts" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">tune</span>
              <span>${tr('Kelola nominal cepat')}</span>
            </button>
            <button type="button" id="settings-add-quick-amount" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-surface-container-low text-light-primary font-label text-label-md hover:bg-light-surface-container transition-colors">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
              <span>${tr('Tambah nominal')}</span>
            </button>
          </div>
        </article>
        </div>
      </div>
      </div>`;
  }

  function downloadCsv(data) {
    const blob = new Blob([data.csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = data.filename || 'uangku-transaksi.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function renderPengaturan() {
    const token = ++state.loadToken;
    setHeader(tr('Preferensi'), tr('Pengaturan'), { showAdd: false });
    view().innerHTML = loadingView();
    try {
      const [settings, categories] = await Promise.all([api.settings(), getCategories(true)]);
      if (token !== state.loadToken) return;
      state.settings = settings;
      state.fiscalStartDay = Number(settings.fiscalStartDay) || 1;
      applyLanguage(settings.language || state.language);
      view().innerHTML = settingsHTML(settings, categories);
      applySettingsCardOrder(settings);
    } catch (err) {
      if (token !== state.loadToken || handleAuthError(err)) return;
      view().innerHTML = errorView(err.message);
      bindRetry();
      return;
    }

    const fiscalInput = $('#fiscal-start');
    fiscalInput.addEventListener('input', () => {
      const day = Math.max(1, Math.min(31, Number(fiscalInput.value) || 1));
      const period = periodKeyForDate(todayStr(), day);
      $('#fiscal-preview').textContent = monthLabel(period);
      $('#fiscal-preview-range').textContent = periodRangeLabel(period, day);
    });

    $('#settings-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const day = Number(fiscalInput.value);
      if (!Number.isInteger(day) || day < 1 || day > 31) {
        toast(tr('Tanggal mulai harus antara 1 dan 31.'), 'error');
        fiscalInput.focus();
        return;
      }
      const submit = event.target.querySelector('button[type="submit"]');
      submit.disabled = true;
      try {
        const settings = await api.updateSettings({ fiscalStartDay: day });
        state.settings = settings;
        state.fiscalStartDay = Number(settings.fiscalStartDay) || 1;
        state.budgetMonth = periodKeyForDate(todayStr(), state.fiscalStartDay);
        state.graphMonth = state.budgetMonth;
        toast(tr('Periode anggaran disimpan.'));
        renderPengaturan();
      } catch (err) {
        submit.disabled = false;
        if (handleAuthError(err)) return;
        toast(err.message, 'error');
      }
    });

    view().querySelectorAll('[data-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyTheme(btn.getAttribute('data-theme'));
        view().querySelectorAll('[data-theme]').forEach((item) => {
          const active = item === btn;
          item.setAttribute('aria-pressed', String(active));
          item.className = `flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border transition-colors ${
            active
              ? 'border-light-primary bg-light-primary text-light-on-primary'
              : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
          }`;
        });
      });
    });

    view().querySelectorAll('[data-setting-feature]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const key = btn.getAttribute('data-setting-feature');
        const next = key === 'budget'
          ? !featureEnabled('budget')
          : key === 'vehicle'
            ? !featureEnabled('vehicle')
            : !featureEnabled('time');
        const payload = key === 'budget'
          ? { budgetEnabled: next }
          : key === 'vehicle'
            ? { vehicleEnabled: next }
            : { transactionTimeEnabled: next };
        btn.disabled = true;
        try {
          const settings = await api.updateSettings(payload);
          state.settings = settings;
          applyFeatureVisibility();
          toast(next ? tr('Fitur diaktifkan.') : tr('Fitur dinonaktifkan.'));
          renderPengaturan();
        } catch (err) {
          btn.disabled = false;
          if (handleAuthError(err)) return;
          toast(err.message, 'error');
        }
      });
    });

    view().querySelectorAll('[data-language]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const language = btn.getAttribute('data-language') === 'en' ? 'en' : 'id';
        if (language === state.language) return;
        btn.disabled = true;
        try {
          const settings = await api.updateSettings({ language });
          state.settings = settings;
          applyLanguage(settings.language || language);
          toast(tr('Bahasa disimpan.'));
          renderPengaturan();
        } catch (err) {
          btn.disabled = false;
          if (handleAuthError(err)) return;
          toast(err.message, 'error');
        }
      });
    });

    view().querySelectorAll('[data-add-position]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const position = btn.getAttribute('data-add-position');
        if (!['header', 'right', 'left'].includes(position) || position === addButtonPosition()) return;
        btn.disabled = true;
        try {
          const settings = await api.updateSettings({ addButtonPosition: position });
          state.settings = settings;
          applyAddButtonPosition();
          toast(tr('Posisi tombol disimpan.'));
          renderPengaturan();
        } catch (err) {
          btn.disabled = false;
          if (handleAuthError(err)) return;
          toast(err.message, 'error');
        }
      });
    });

    const settingsOrderOpen = $('#settings-order-open');
    if (settingsOrderOpen) settingsOrderOpen.addEventListener('click', () => openSettingsOrderModal(state.settings));
    $('#settings-logout').addEventListener('click', logout);

    $('#settings-add-category').addEventListener('click', () => openCategoryModal());
    $('#settings-manage-categories').addEventListener('click', openCategoryManager);
    $('#settings-add-quick-amount').addEventListener('click', () => openQuickAmountModal());
    $('#settings-manage-quick-amounts').addEventListener('click', openQuickAmountManager);

    $('#csv-export').addEventListener('click', async () => {
      const btn = $('#csv-export');
      btn.disabled = true;
      try {
        const data = await api.exportTransactions();
        downloadCsv(data);
        toast(tr('{count} transaksi diekspor.', { count: data.count }));
      } catch (err) {
        if (handleAuthError(err)) return;
        toast(err.message, 'error');
      } finally {
        btn.disabled = false;
      }
    });

    const fileInput = $('#csv-file');
    const importBtn = $('#csv-import');
    fileInput.addEventListener('change', () => {
      const file = fileInput.files && fileInput.files[0];
      importBtn.disabled = !file;
    });

    importBtn.addEventListener('click', async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      const confirmed = window.confirm(
        tr('Impor "{name}" akan MENGGANTI seluruh transaksi saat ini. Lanjutkan?', { name: file.name })
      );
      if (!confirmed) return;
      importBtn.disabled = true;
      try {
        const text = await file.text();
        const result = await api.importTransactions(text);
        state.categories = null;
        const created = result.categoriesCreated && result.categoriesCreated.length
          ? ` ${tr('{count} kategori baru dibuat.', { count: result.categoriesCreated.length })}`
          : '';
        toast(tr('{count} transaksi diimpor.{created}', { count: result.imported, created }));
        renderPengaturan();
      } catch (err) {
        importBtn.disabled = false;
        if (handleAuthError(err)) return;
        toast(err.message, 'error');
      }
    });
  }

  /* --------------------------------- grafik -------------------------------- */

  function grafikHTML(data) {
    const selected = data.months.find((month) => month.month === data.month) || {
      income: 0,
      expense: 0,
      net: 0,
    };
    const maxValue = Math.max(1, ...data.months.map((month) => Math.max(month.income, month.expense)));
    const bars = data.months
      .map((month) => {
        const incomeHeight = month.income > 0 ? Math.max(2, Math.round((month.income / maxValue) * 100)) : 2;
        const expenseHeight = month.expense > 0 ? Math.max(2, Math.round((month.expense / maxValue) * 100)) : 2;
        return `
          <div class="flex flex-col items-center gap-2 flex-1 min-w-[48px]" title="${esc(tr('{month}: masuk {income}, keluar {expense}', { month: monthLabel(month.month), income: rupiah(month.income), expense: rupiah(month.expense) }))}">
            <div class="flex items-end justify-center gap-1 h-40 w-full">
              <div class="w-3 sm:w-4 bg-success rounded-t-md" style="height:${incomeHeight}%"></div>
              <div class="w-3 sm:w-4 bg-light-primary rounded-t-md" style="height:${expenseHeight}%"></div>
            </div>
            <span class="font-label text-label-md ${month.month === data.month ? 'text-light-primary' : 'text-light-on-surface-variant'}">${esc(MONTHS_SHORT[Number(month.month.slice(5, 7)) - 1])}</span>
          </div>`;
      })
      .join('');

    let categorized = 0;
    for (const cat of data.categories) categorized += cat.spent;
    const uncategorized = Math.max(0, selected.expense - categorized);
    const parts = data.categories.map((cat) => ({
      name: cat.name,
      amount: cat.spent,
      color: `rgb(var(--u-${colorToken(cat.color)}))`,
      icon: cat.icon,
    }));
    if (uncategorized > 0) {
      parts.push({
        name: tr('Tanpa kategori'),
        amount: uncategorized,
        color: 'rgb(var(--u-outline))',
        icon: 'category',
      });
    }

    let accumulated = 0;
    const stops = [];
    for (const part of parts) {
      if (selected.expense <= 0) break;
      const start = (accumulated / selected.expense) * 100;
      accumulated += part.amount;
      const end = (accumulated / selected.expense) * 100;
      stops.push(`${part.color} ${start.toFixed(1)}% ${end.toFixed(1)}%`);
    }

    const donut = parts.length && selected.expense > 0
      ? `<div class="relative w-40 h-40 shrink-0 rounded-full" style="background: conic-gradient(${stops.join(', ')})">
           <div class="absolute inset-6 rounded-full bg-light-surface-container-lowest flex flex-col items-center justify-center text-center">
             <span class="font-body text-label-sm text-light-on-surface-variant">${tr('Pengeluaran')}</span>
             <span class="font-mono text-mono-sm tabular-nums text-light-on-surface">${rupiah(selected.expense)}</span>
           </div>
         </div>`
      : `<div class="w-40 h-40 shrink-0 rounded-full bg-light-surface-container-low flex items-center justify-center">
           <span class="material-symbols-outlined text-[32px] text-light-on-surface-variant" aria-hidden="true">donut_large</span>
         </div>`;

    const categoryRows = parts.length
      ? parts
          .map((part) => {
            const percent = selected.expense > 0 ? Math.round((part.amount / selected.expense) * 100) : 0;
            return `
              <li class="flex items-center justify-between gap-3">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${part.color}"></span>
                  <span class="font-body text-body-md text-light-on-surface truncate">${esc(part.name)}</span>
                </div>
                <div class="text-right shrink-0">
                  <span class="font-mono text-mono-sm tabular-nums text-light-on-surface">${rupiah(part.amount)}</span>
                  <span class="font-body text-label-sm text-light-on-surface-variant ml-2">${percent}%</span>
                </div>
              </li>`;
          })
          .join('')
      : `<li class="font-body text-body-md text-light-on-surface-variant">${tr('Belum ada pengeluaran pada periode ini.')}</li>`;

    return `
      <div id="grafik-page" class="flex flex-col gap-gutter-lg">
        <section class="flex flex-wrap items-center justify-between gap-3">
          <div class="inline-flex items-center gap-1 bg-light-surface-container-lowest rounded-full border border-light-outline-variant/60 p-1">
            <button type="button" data-month="-1" title="${tr('Periode sebelumnya')}" class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors">
              <span class="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_left</span>
            </button>
            <span class="px-2 font-label text-label-lg text-light-on-surface min-w-[9rem] text-center">${esc(monthLabel(data.month))}</span>
            <button type="button" data-month="1" title="${tr('Periode berikutnya')}" class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors">
              <span class="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_right</span>
            </button>
          </div>
          <div class="flex items-center gap-2">
            <span class="font-body text-label-md text-light-on-surface-variant hidden sm:inline">${esc(periodRangeLabel(data.month, state.fiscalStartDay))}</span>
            <div class="inline-flex items-center gap-1 bg-light-surface-container-lowest rounded-full border border-light-outline-variant/60 p-1">
              <button type="button" data-months="6" class="px-3 py-1.5 rounded-full font-label text-label-md transition-colors ${state.graphMonths === 6 ? 'bg-light-primary text-light-on-primary' : 'text-light-on-surface-variant hover:bg-light-surface-container-low'}">${tr('6 bulan')}</button>
              <button type="button" data-months="12" class="px-3 py-1.5 rounded-full font-label text-label-md transition-colors ${state.graphMonths === 12 ? 'bg-light-primary text-light-on-primary' : 'text-light-on-surface-variant hover:bg-light-surface-container-low'}">${tr('12 bulan')}</button>
            </div>
          </div>
        </section>

        <section class="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
          <article class="bg-light-surface-container-lowest rounded-xl p-4 border border-light-outline-variant/50 flex flex-col gap-1">
            <span class="font-label text-label-md text-light-on-surface-variant">${tr('Pemasukan')}</span>
            <span class="font-title text-title-md sm:text-title-lg text-success tabular-nums">${rupiah(selected.income)}</span>
            <span class="font-body text-label-sm text-light-on-surface-variant">${esc(monthLabel(data.month))}</span>
          </article>
          <article class="bg-light-surface-container-lowest rounded-xl p-4 border border-light-outline-variant/50 flex flex-col gap-1">
            <span class="font-label text-label-md text-light-on-surface-variant">${tr('Pengeluaran')}</span>
            <span class="font-title text-title-md sm:text-title-lg text-light-on-surface tabular-nums">${rupiah(selected.expense)}</span>
            <span class="font-body text-label-sm text-light-on-surface-variant">${esc(monthLabel(data.month))}</span>
          </article>
          <article class="bg-light-surface-container-lowest rounded-xl p-4 border border-light-outline-variant/50 flex flex-col gap-1">
            <span class="font-label text-label-md text-light-on-surface-variant">${tr('Rata-rata / bulan')}</span>
            <span class="font-title text-title-md sm:text-title-lg text-light-on-surface tabular-nums">${rupiah(data.totals.averageExpense)}</span>
            <span class="font-body text-label-sm text-light-on-surface-variant">${tr('{count} periode', { count: data.months.length })}</span>
          </article>
          <article class="bg-light-surface-container-lowest rounded-xl p-4 border border-light-outline-variant/50 flex flex-col gap-1">
            <span class="font-label text-label-md text-light-on-surface-variant">${tr('Arus kas bersih')}</span>
            <span class="font-title text-title-md sm:text-title-lg ${selected.net < 0 ? 'text-light-error' : 'text-light-on-surface'} tabular-nums">${balanceText(selected.net)}</span>
            <span class="font-body text-label-sm text-light-on-surface-variant">${esc(monthLabel(data.month))}</span>
          </article>
        </section>

        <article class="bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col gap-5">
          <header class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 class="font-title text-title-lg text-light-on-surface">${tr('Perbandingan per periode')}</h2>
              <p class="font-body text-body-md text-light-on-surface-variant">${esc(periodRangeLabel(data.month, state.fiscalStartDay))}</p>
            </div>
            <div class="flex items-center gap-4 font-body text-label-md text-light-on-surface-variant">
              <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-success"></span>${tr('Masuk')}</span>
              <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-light-primary"></span>${tr('Keluar')}</span>
            </div>
          </header>
          <div class="overflow-x-auto no-scrollbar">
            <div class="flex items-end gap-2 min-w-full sm:min-w-0 h-48 pt-3">${bars}</div>
          </div>
        </article>

        <section class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <article class="lg:col-span-5 bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col gap-4">
            <header>
              <h2 class="font-title text-title-lg text-light-on-surface">${tr('Proporsi kategori')}</h2>
              <p class="font-body text-body-md text-light-on-surface-variant">${esc(periodRangeLabel(data.month, state.fiscalStartDay))}</p>
            </header>
            <div class="flex flex-col sm:flex-row items-center gap-5">
              ${donut}
              <ul class="flex flex-col gap-3 w-full">${categoryRows}</ul>
            </div>
          </article>
          <article class="lg:col-span-7 bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col gap-4">
            <header>
              <h2 class="font-title text-title-lg text-light-on-surface">${tr('Ringkasan {count} periode', { count: data.months.length })}</h2>
              <p class="font-body text-body-md text-light-on-surface-variant">${tr('Total pemasukan, pengeluaran, dan selisih.')}</p>
            </header>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div class="rounded-md bg-light-surface-container-low p-4 flex flex-col gap-1">
                <span class="font-label text-label-md text-light-on-surface-variant">${tr('Pemasukan')}</span>
                <span class="font-mono text-mono-md tabular-nums text-success">${rupiah(data.totals.income)}</span>
              </div>
              <div class="rounded-md bg-light-surface-container-low p-4 flex flex-col gap-1">
                <span class="font-label text-label-md text-light-on-surface-variant">${tr('Pengeluaran')}</span>
                <span class="font-mono text-mono-md tabular-nums text-light-on-surface">${rupiah(data.totals.expense)}</span>
              </div>
              <div class="rounded-md bg-light-surface-container-low p-4 flex flex-col gap-1">
                <span class="font-label text-label-md text-light-on-surface-variant">${tr('Selisih')}</span>
                <span class="font-mono text-mono-md tabular-nums ${data.totals.net < 0 ? 'text-light-error' : 'text-light-on-surface'}">${balanceText(data.totals.net)}</span>
              </div>
            </div>
            <p class="font-body text-label-md text-light-on-surface-variant">${tr('Rata-rata pengeluaran {amount} per periode.', { amount: rupiah(data.totals.averageExpense) })}</p>
          </article>
        </section>
      </div>`;
  }

  async function renderGrafik() {
    const token = ++state.loadToken;
    setHeader(tr('Analisis'), tr('Grafik bulanan'), { showAdd: false });
    view().innerHTML = loadingView();
    try {
      const data = await api.monthlyStats(state.graphMonth, state.graphMonths);
      if (token !== state.loadToken) return;
      state.graphData = data;
      state.graphMonth = data.month;
      state.fiscalStartDay = Number(data.fiscalStartDay) || 1;
      view().innerHTML = grafikHTML(data);
    } catch (err) {
      if (token !== state.loadToken || handleAuthError(err)) return;
      view().innerHTML = errorView(err.message);
      bindRetry();
      return;
    }

    $('#grafik-page').addEventListener('click', (event) => {
      const monthBtn = event.target.closest('[data-month]');
      if (monthBtn) {
        state.graphMonth = shiftMonth(state.graphMonth, Number(monthBtn.getAttribute('data-month')));
        renderGrafik();
        return;
      }
      const rangeBtn = event.target.closest('[data-months]');
      if (rangeBtn) {
        state.graphMonths = Number(rangeBtn.getAttribute('data-months')) === 12 ? 12 : 6;
        renderGrafik();
      }
    });
  }

  /* -------------------------------- kendaraan ----------------------------- */

  function vehicleCardHTML(vehicle) {
    const stats = vehicle.stats || {};
    const oil = stats.oil || {};
    const plate = vehicle.plate ? ` · ${esc(vehicle.plate)}` : '';
    return `
      <article class="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/50 p-5 flex flex-col gap-4">
        <header class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-11 h-11 rounded-full bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0">
              <span class="material-symbols-outlined text-[22px]" aria-hidden="true">${vehicle.kind === 'motorcycle' ? 'two_wheeler' : 'directions_car'}</span>
            </div>
            <div class="min-w-0">
              <h2 class="font-title text-title-lg text-light-on-surface truncate">${esc(vehicle.name)}</h2>
              <p class="font-body text-label-md text-light-on-surface-variant truncate">${esc(vehicleKindLabel(vehicle.kind))} · ${esc(vehicleFuelLabel(vehicle.fuelType))}${plate}</p>
            </div>
          </div>
          <button type="button" data-edit-vehicle="${vehicle.id}" title="${tr('Edit kendaraan')}" class="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary transition-colors shrink-0">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
          </button>
        </header>
        <div class="grid grid-cols-2 gap-3">
          <div class="rounded-md bg-light-surface-container-low px-3 py-2.5">
            <p class="font-label text-label-sm text-light-on-surface-variant">${tr('Total biaya')}</p>
            <p class="font-mono text-mono-md tabular-nums text-light-on-surface">${rupiah(stats.totalSpent)}</p>
          </div>
          <div class="rounded-md bg-light-surface-container-low px-3 py-2.5">
            <p class="font-label text-label-sm text-light-on-surface-variant">${tr('Odometer')}</p>
            <p class="font-mono text-mono-md tabular-nums text-light-on-surface">${numText(stats.lastOdometer)} km</p>
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label text-label-sm ${stats.oil && stats.oil.status !== 'none' ? statusTone(oil.status) : 'bg-light-surface-container-low text-light-on-surface-variant'}">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">oil_barrel</span>
            ${tr('Oli: {due}', { due: dueText(oil) })}
          </span>
        </div>
        <a href="#/kendaraan/${vehicle.id}" class="inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-full bg-light-surface-container-low text-light-primary font-label text-label-md hover:bg-light-surface-container transition-colors">
          <span>${tr('Buka detail')}</span>
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
        </a>
      </article>`;
  }

  function vehicleListHTML(vehicles, categories) {
    const cards = vehicles.length
      ? vehicles.map(vehicleCardHTML).join('')
      : emptyState(
          'directions_car',
          tr('Belum ada kendaraan'),
          tr('Tambahkan kendaraan untuk mencatat bahan bakar, servis, dan biaya perawatan.'),
          `<button type="button" data-add-vehicle class="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span><span>${tr('Tambah kendaraan')}</span>
          </button>`
        );

    const categoryRows = categories.length
      ? categories
          .map((cat) => {
            const options = vehicles
              .map(
                (vehicle) =>
                  `<option value="${vehicle.id}"${String(vehicle.id) === String(cat.vehicleId) ? ' selected' : ''}>${esc(vehicle.name)}</option>`
              )
              .join('');
            return `
              <div class="flex items-center justify-between gap-3 py-3">
                <div class="min-w-0">
                  <p class="font-title text-title-md text-light-on-surface truncate">${esc(cat.name)}</p>
                  <p class="font-body text-label-sm text-light-on-surface-variant truncate">${cat.vehicleId ? tr('Transaksi baru di kategori ini terhubung ke kendaraan.') : tr('Belum terhubung ke kendaraan.')}</p>
                </div>
                <select data-category-vehicle="${cat.id}" class="w-40 shrink-0 px-3 py-2 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
                  <option value="">${tr('Tanpa kendaraan')}</option>
                  ${options}
                </select>
              </div>`;
          })
          .join('')
      : `<p class="py-4 font-body text-body-md text-light-on-surface-variant">${tr('Belum ada kategori pengeluaran.')}</p>`;

    return `
      <div class="flex flex-col gap-gutter-lg">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="font-title text-title-lg text-light-on-surface">${tr('Garasi')}</h2>
            <p class="font-body text-body-md text-light-on-surface-variant">${tr('Pantau konsumsi BBM dan jadwal perawatan kendaraanmu.')}</p>
          </div>
          <button type="button" data-add-vehicle class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
            <span>${tr('Tambah kendaraan')}</span>
          </button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg">${cards}</div>
        <article class="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/50 p-5 flex flex-col gap-4">
          <header>
            <h2 class="font-title text-title-lg text-light-on-surface">${tr('Kategori → Kendaraan')}</h2>
            <p class="font-body text-body-md text-light-on-surface-variant">${tr('Hubungkan kendaraan ke kategori agar transaksi baru di kategori itu bisa mencatat BBM dan odometer.')}</p>
          </header>
          <div class="flex flex-col divide-y divide-light-outline-variant/40">${categoryRows}</div>
        </article>
      </div>`;
  }

  function vehicleReminderHTML(label, info) {
    const active = Boolean(info && (info.date || info.nextDate || info.nextOdometer != null));
    const tone = active
      ? statusTone(info.status)
      : 'bg-light-surface-container-low text-light-on-surface-variant';
    let detail = '';
    if (info && info.nextOdometer != null) {
      detail = tr('Target {km} km', { km: numText(info.nextOdometer) });
      if (info.remainingKm != null) detail += ` · ${tr('sisa {km} km', { km: numText(info.remainingKm) })}`;
    } else if (info && (info.nextDate || info.date)) {
      detail = info.nextDate || info.date;
    }
    return `
      <div class="flex items-center justify-between gap-3 rounded-md bg-light-surface-container-low px-3 py-2.5">
        <div class="min-w-0">
          <p class="font-label text-label-md text-light-on-surface">${esc(label)}</p>
          <p class="font-body text-label-sm text-light-on-surface-variant truncate">${active ? esc(detail) : tr('Belum diatur')}</p>
        </div>
        <span class="shrink-0 px-2.5 py-1 rounded-full font-label text-label-sm ${tone}">${esc(dueText(info))}</span>
      </div>`;
  }

  function vehicleDetailHTML(vehicle) {
    const stats = vehicle.stats || {};
    const tankSize = Number(vehicle.tankSize) || 0;
    const oil = stats.oil || {};
    const weekly = stats.weekly || [];
    const maxWeek = Math.max(1, ...weekly.map((week) => week.total));
    const weekBars = weekly
      .map((week) => {
        const pct = week.total > 0 ? Math.max(Math.round((week.total / maxWeek) * 100), 6) : 3;
        return `
          <div class="flex flex-col items-center gap-1.5 h-full justify-end" title="${rupiah(week.total)}">
            <div class="w-full ${week.total === maxWeek && week.total > 0 ? 'bg-light-secondary' : 'bg-light-primary-container'} rounded-t-md" style="height:${pct}%"></div>
            <span class="font-label text-label-sm text-light-on-surface-variant shrink-0">${esc(week.label)}</span>
          </div>`;
      })
      .join('');

    const fuelHistory = stats.fuelHistory && stats.fuelHistory.length
      ? stats.fuelHistory
          .map(
            (entry) => `
          <li class="flex items-center justify-between gap-3 px-4 py-3">
            <div class="min-w-0">
              <p class="font-title text-title-md text-light-on-surface">${esc(dateLabel(entry.date))}${entry.fuelLevelPercent != null ? (tankSize > 0 ? ` · ${tankText((tankSize * Number(entry.fuelLevelPercent)) / 100)} L ${tr('setelah')}` : ` · ${numText(entry.fuelLevelPercent, 0)}% ${tr('setelah')}`) : entry.fullTank ? ` · ${tr('tangki penuh')}` : ''}</p>
              <p class="font-body text-label-md text-light-on-surface-variant">${numText(entry.odometer)} km · ${numText(entry.liters, 2)} L${entry.note ? ` · ${esc(entry.note)}` : ''}</p>
            </div>
            <div class="text-right shrink-0">
              <p class="font-mono text-mono-md tabular-nums text-light-on-surface">${rupiah(entry.amount)}</p>
              <p class="font-body text-label-sm text-light-on-surface-variant">${entry.consumption != null ? `${numText(entry.consumption, 2)} L/100km` : '—'}</p>
            </div>
          </li>`
          )
          .join('')
      : `<li class="px-4 py-6 text-center font-body text-body-md text-light-on-surface-variant">${tr('Belum ada catatan bahan bakar.')}</li>`;

    const expenses = stats.expenses && stats.expenses.length
      ? stats.expenses
          .map(
            (expense) => `
          <li class="flex items-center justify-between gap-3 px-4 py-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-9 h-9 rounded-full bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">${vehicleExpenseIcon(expense.vehicleExpenseType)}</span>
              </div>
              <div class="min-w-0">
                <p class="font-title text-title-md text-light-on-surface truncate">${esc(vehicleExpenseLabel(expense.vehicleExpenseType))}</p>
                <p class="font-body text-label-md text-light-on-surface-variant truncate">${esc(dateLabel(expense.date))}${expense.note ? ` · ${esc(expense.note)}` : ''}</p>
              </div>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <span class="font-mono text-mono-md tabular-nums text-light-on-surface">${rupiah(expense.amount)}</span>
              <button type="button" data-edit-expense="${expense.id}" title="${tr('Edit biaya')}" class="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary transition-colors">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
              </button>
              <button type="button" data-delete-expense="${expense.id}" title="${tr('Hapus biaya')}" class="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container transition-colors">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
              </button>
            </div>
          </li>`
          )
          .join('')
      : `<li class="px-4 py-6 text-center font-body text-body-md text-light-on-surface-variant">${tr('Belum ada biaya kendaraan.')}</li>`;

    const lastConsumption = stats.lastConsumption != null
      ? `${numText(stats.lastConsumption, 2)} L/100km`
      : '—';
    const average = stats.averageConsumption != null
      ? `${numText(stats.averageConsumption, 2)} L/100km`
      : '—';

    return `
      <div class="flex flex-col gap-gutter-lg">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <a href="#/kendaraan" class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-light-surface-container-low text-light-primary border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container transition-colors">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
            <span>${tr('Kembali')}</span>
          </a>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" data-edit-vehicle="${vehicle.id}" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-light-surface-container-low text-light-on-surface font-label text-label-md hover:bg-light-surface-container transition-colors">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
              <span>${tr('Edit')}</span>
            </button>
            <button type="button" data-delete-vehicle="${vehicle.id}" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md hover:opacity-90 transition-opacity">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
              <span>${tr('Hapus')}</span>
            </button>
            <button type="button" data-add-expense="${vehicle.id}" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
              <span>${tr('Catat biaya')}</span>
            </button>
          </div>
        </div>

        <section class="bg-light-primary text-light-on-primary rounded-xl p-6 flex flex-col gap-4">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p class="font-label text-label-md text-light-on-primary/80">${esc(vehicleKindLabel(vehicle.kind))} · ${esc(vehicleFuelLabel(vehicle.fuelType))}${vehicle.plate ? ` · ${esc(vehicle.plate)}` : ''}</p>
              <h2 class="font-headline text-headline-lg text-light-on-primary mt-1">${esc(vehicle.name)}</h2>
            </div>
            <div class="text-right">
              <p class="font-label text-label-md text-light-on-primary/80">${tr('Odometer saat ini')}</p>
              <p class="font-headline text-headline-lg tabular-nums text-light-on-primary">${numText(stats.lastOdometer)} km</p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <span class="px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary font-label text-label-md">${tr('Total biaya {amount}', { amount: rupiah(stats.totalSpent) })}</span>
            <span class="px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary font-label text-label-md">${tr('{count} pengisian BBM', { count: stats.fuelCount || 0 })}</span>
          </div>
        </section>

        <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
          <article class="bg-light-surface-container-lowest rounded-xl p-5 border border-light-outline-variant/50">
            <p class="font-label text-label-md text-light-on-surface-variant">${tr('Rata-rata konsumsi')}</p>
            <p class="font-headline text-headline-md tabular-nums text-light-on-surface mt-1">${average}</p>
            <p class="font-body text-label-sm text-light-on-surface-variant">${tr('Konsumsi terakhir {value}', { value: lastConsumption })}</p>
          </article>
          <article class="bg-light-surface-container-lowest rounded-xl p-5 border border-light-outline-variant/50">
            <p class="font-label text-label-md text-light-on-surface-variant">${tr('Total BBM')}</p>
            <p class="font-headline text-headline-md tabular-nums text-light-on-surface mt-1">${numText(stats.totalLiters, 2)} L</p>
            <p class="font-body text-label-sm text-light-on-surface-variant">${stats.totalBurned != null ? tr('Terbakar {burned} L · {distance} km', { burned: numText(stats.totalBurned, 2), distance: numText(stats.distanceTracked) }) : tr('{count} catatan pengisian', { count: stats.fuelCount || 0 })}</p>
          </article>
          <article class="bg-light-surface-container-lowest rounded-xl p-5 border border-light-outline-variant/50">
            <p class="font-label text-label-md text-light-on-surface-variant">${tr('Jadwal oli')}</p>
            <p class="font-title text-title-lg text-light-on-surface mt-1">${esc(dueText(oil))}</p>
            <p class="font-body text-label-sm text-light-on-surface-variant">${oil.nextOdometer != null ? tr('Target {km} km', { km: numText(oil.nextOdometer) }) : tr('Atur interval oli')}</p>
          </article>
          <article class="bg-light-surface-container-lowest rounded-xl p-5 border border-light-outline-variant/50">
            <p class="font-label text-label-md text-light-on-surface-variant">${tr('Kapasitas tangki')}</p>
            <p class="font-headline text-headline-md tabular-nums text-light-on-surface mt-1">${numText(vehicle.tankSize, 2)} L</p>
            <p class="font-body text-label-sm text-light-on-surface-variant">${tr('Odometer awal {km} km', { km: numText(vehicle.odometerStart) })}</p>
          </article>
        </section>

        <section class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg">
          <article class="bg-light-surface-container-lowest rounded-xl p-5 border border-light-outline-variant/50 flex flex-col gap-3">
            <header>
              <h2 class="font-title text-title-lg text-light-on-surface">${tr('Pengingat perawatan')}</h2>
              <p class="font-body text-label-md text-light-on-surface-variant">${tr('Berdasarkan catatan servis kendaraan.')}</p>
            </header>
            ${vehicleReminderHTML(tr('Ganti oli'), oil)}
          </article>

          <article class="bg-light-surface-container-lowest rounded-xl p-5 border border-light-outline-variant/50 flex flex-col gap-4">
            <header>
              <h2 class="font-title text-title-lg text-light-on-surface">${tr('Biaya 8 minggu')}</h2>
              <p class="font-body text-label-md text-light-on-surface-variant">${tr('Total pengeluaran kendaraan per minggu.')}</p>
            </header>
            <div class="grid grid-cols-8 gap-1.5 items-end h-40">${weekBars}</div>
          </article>
        </section>

        <section class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <article class="lg:col-span-7 bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/50 overflow-hidden">
            <header class="px-4 py-4 border-b border-light-outline-variant/40">
              <h2 class="font-title text-title-lg text-light-on-surface">${tr('Riwayat bahan bakar')}</h2>
              <p class="font-body text-label-md text-light-on-surface-variant">${tr('Konsumsi dihitung antar pengisian full tank.')}</p>
            </header>
            <ul class="divide-y divide-light-outline-variant/40">${fuelHistory}</ul>
          </article>
          <article class="lg:col-span-5 bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/50 overflow-hidden">
            <header class="px-4 py-4 border-b border-light-outline-variant/40 flex items-center justify-between gap-2">
              <h2 class="font-title text-title-lg text-light-on-surface">${tr('Biaya terbaru')}</h2>
              <button type="button" data-add-expense="${vehicle.id}" class="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-light-surface-container-low text-light-primary font-label text-label-md hover:bg-light-surface-container transition-colors">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
                <span>${tr('Tambah')}</span>
              </button>
            </header>
            <ul class="divide-y divide-light-outline-variant/40">${expenses}</ul>
          </article>
        </section>
      </div>`;
  }

  function openVehicleModal(vehicle) {
    const editing = Boolean(vehicle);
    const value = (key, fallback) => (vehicle && vehicle[key] != null ? vehicle[key] : fallback);
    openModal(`
      <div class="flex flex-col gap-5">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-label text-label-md text-light-on-surface-variant">${tr('Garasi')}</p>
            <h2 class="font-title text-title-lg text-light-on-surface">${editing ? tr('Edit kendaraan') : tr('Tambah kendaraan')}</h2>
          </div>
          <button type="button" data-modal-close class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>
        <form id="vehicle-form" class="flex flex-col gap-4" novalidate>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">${tr('Nama kendaraan')}</span>
            <input name="name" type="text" maxlength="60" required value="${esc(value('name', ''))}" placeholder="${tr('mis. Avanza keluarga')}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
          </label>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">${tr('Jenis')}</span>
              <select name="kind" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
                <option value="car"${value('kind', 'car') === 'car' ? ' selected' : ''}>${tr('Mobil')}</option>
                <option value="motorcycle"${value('kind', '') === 'motorcycle' ? ' selected' : ''}>${tr('Motor')}</option>
                <option value="other"${value('kind', '') === 'other' ? ' selected' : ''}>${tr('Lainnya')}</option>
              </select>
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">${tr('Bahan bakar')}</span>
              <select name="fuelType" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
                ${['gasoline', 'diesel', 'electric', 'hybrid', 'other']
                  .map((fuel) => `<option value="${fuel}"${value('fuelType', 'gasoline') === fuel ? ' selected' : ''}>${vehicleFuelLabel(fuel)}</option>`)
                  .join('')}
              </select>
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">${tr('Nomor polisi')}</span>
              <input name="plate" type="text" maxlength="30" value="${esc(value('plate', ''))}" placeholder="B 1234 XYZ" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">${tr('Kapasitas tangki (L)')}</span>
              <input name="tankSize" type="number" min="0" max="1000" step="0.01" value="${esc(value('tankSize', ''))}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">${tr('Odometer awal (km)')}</span>
              <input name="odometerStart" type="number" min="0" step="1" value="${esc(value('odometerStart', 0))}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">${tr('Interval oli (km)')}</span>
              <input name="oilIntervalKm" type="number" min="0" step="1" value="${esc(value('oilIntervalKm', 5000))}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">${tr('Interval oli (bulan)')}</span>
              <input name="oilIntervalMonths" type="number" min="0" step="1" value="${esc(value('oilIntervalMonths', 6))}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
          </div>
          <p id="vehicle-error" class="hidden font-body text-body-md text-light-error bg-light-error-container text-light-on-error-container rounded-md px-3 py-2"></p>
          <div class="flex items-center justify-end gap-2 pt-1">
            <button type="button" data-modal-close class="px-5 py-2.5 rounded-full text-light-on-surface-variant font-label text-label-md hover:bg-light-surface-container-low">${tr('Batal')}</button>
            <button type="submit" class="px-6 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container">${editing ? tr('Simpan perubahan') : tr('Tambah kendaraan')}</button>
          </div>
        </form>
      </div>`);

    const root = $('#modal-root');
    root.querySelectorAll('[data-modal-close]').forEach((btn) => btn.addEventListener('click', closeModal));
    const form = $('#vehicle-form');
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const errorBox = $('#vehicle-error');
      const name = String(data.get('name') || '').trim();
      if (!name) {
        errorBox.textContent = tr('Nama kendaraan wajib diisi.');
        errorBox.classList.remove('hidden');
        return;
      }
      const payload = {
        name,
        kind: String(data.get('kind') || 'car'),
        plate: String(data.get('plate') || '').trim(),
        fuelType: String(data.get('fuelType') || 'gasoline'),
        tankSize: Number(data.get('tankSize') || 0),
        odometerStart: Number(data.get('odometerStart') || 0),
        oilIntervalKm: Number(data.get('oilIntervalKm') || 0),
        oilIntervalMonths: Number(data.get('oilIntervalMonths') || 0),
      };
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      try {
        if (editing) await api.updateVehicle(vehicle.id, payload);
        else await api.createVehicle(payload);
        closeModal();
        toast(editing ? tr('Kendaraan diperbarui.') : tr('Kendaraan ditambahkan.'));
        const detailId = parseRoute().parts[1];
        renderKendaraan(editing && detailId ? vehicle.id : null);
      } catch (err) {
        submit.disabled = false;
        if (handleAuthError(err)) return;
        errorBox.textContent = err.message;
        errorBox.classList.remove('hidden');
      }
    });
  }

  async function openVehicleExpenseModal(vehicle, expense) {
    let categories = [];
    try {
      categories = await getCategories();
    } catch (err) {
      if (handleAuthError(err)) return;
      toast(err.message, 'error');
      return;
    }
    const editing = Boolean(expense);
    const current = expense || {};
    const selectedType = current.vehicleExpenseType || 'fuel';
    const stats = vehicle.stats || {};
    const tankSize = Number(vehicle.tankSize) || 0;
    const currentPercent = current.fuelLevelPercent != null ? Number(current.fuelLevelPercent) : null;
    const initialLevelLiters = tankSize > 0
      ? (currentPercent != null
          ? Math.max(0, Math.min(tankSize, Math.round((tankSize * currentPercent / 100) * 100) / 100))
          : (current.fullTank === false ? null : Math.round(tankSize * 100) / 100))
      : null;
    const initialOdometer = current.odometer != null
      ? current.odometer
      : (stats.lastOdometer != null ? stats.lastOdometer : vehicle.odometerStart);
    openModal(`
      <div class="flex flex-col gap-5">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-label text-label-md text-light-on-surface-variant">${esc(vehicle.name)}</p>
            <h2 class="font-title text-title-lg text-light-on-surface">${editing ? tr('Edit biaya kendaraan') : tr('Catat biaya kendaraan')}</h2>
          </div>
          <button type="button" data-modal-close class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>
        <form id="vehicle-expense-form" class="flex flex-col gap-4" novalidate>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">${tr('Jenis biaya')}</span>
            <select name="expenseType" id="vehicle-expense-type" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
              ${['fuel', 'service', 'oil', 'insurance', 'tax', 'purchase', 'accessories', 'other']
                .map((type) => `<option value="${type}"${selectedType === type ? ' selected' : ''}>${vehicleExpenseLabel(type)}</option>`)
                .join('')}
            </select>
          </label>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">${tr('Nominal (IDR)')}</span>
            <div class="flex items-center gap-2 border-b border-light-outline-variant pb-2">
              <span class="font-headline text-headline-md text-light-on-surface-variant">Rp</span>
              <input id="vehicle-expense-amount" name="amount" type="text" inputmode="numeric" placeholder="0" required value="${current.amount ? Number(current.amount).toLocaleString('id-ID') : ''}" class="w-full min-w-0 bg-transparent border-0 p-0 font-headline text-headline-md tabular-nums text-light-on-surface focus:ring-0 focus:outline-none">
              ${calculatorButtonHTML('vehicle-expense-amount')}
            </div>
          </label>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">${tr('Tanggal')}</span>
              <input name="date" type="date" value="${esc(current.date || todayStr())}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">${tr('Waktu')}</span>
              <input name="time" type="time" value="${esc(current.time || currentTimeStr())}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">${tr('Kategori (opsional)')}</span>
              <select name="categoryId" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
                <option value="">${tr('Tanpa kategori')}</option>
                ${categories.map((cat) => `<option value="${cat.id}"${String(current.categoryId) === String(cat.id) ? ' selected' : ''}>${esc(cat.name)}</option>`).join('')}
              </select>
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">${tr('Odometer (km)')}</span>
              <input name="odometer" type="number" min="0" step="1" value="${initialOdometer != null ? initialOdometer : ''}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
          </div>
          <div id="vehicle-fuel-fields" class="grid grid-cols-1 sm:grid-cols-3 gap-4${selectedType === 'fuel' ? '' : ' hidden'}">
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">${tr('Jumlah liter')}</span>
              <input name="liters" type="number" min="0" max="10000" step="0.01" placeholder="0" value="${current.liters != null ? current.liters : ''}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">${tr('Level tangki setelah isi (L)')}</span>
              <input id="vehicle-fuel-level" name="fuelLevelLiters" type="number" min="0" max="${tankSize > 0 ? tankSize : ''}" step="0.01" placeholder="${tankSize > 0 ? tankSize : '—'}" value="${initialLevelLiters != null ? initialLevelLiters : ''}"${tankSize > 0 ? '' : ' disabled'} class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none disabled:opacity-60">
            </label>
            <label class="flex items-center gap-2 pt-6 sm:pt-8">
              <input id="vehicle-full-tank" name="fullTank" type="checkbox"${current.fullTank === false ? '' : ' checked'} class="w-4 h-4 rounded border-light-outline-variant text-light-primary focus:ring-light-primary">
              <span class="font-body text-body-md text-light-on-surface">${tr('Tangki penuh')}</span>
            </label>
            <p id="vehicle-fuel-level-note" class="${tankSize > 0 ? 'hidden ' : ''}sm:col-span-3 font-body text-label-md text-light-on-surface-variant">${tr('Atur kapasitas tangki kendaraan di menu Kendaraan untuk mencatat level tangki dalam liter.')}</p>
          </div>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">${tr('Catatan')}</span>
            <input name="note" type="text" maxlength="200" value="${esc(current.note || '')}" placeholder="${tr('mis. Pertamax di SPBU depan')}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
          </label>
          <p id="vehicle-expense-error" class="hidden font-body text-body-md text-light-error bg-light-error-container text-light-on-error-container rounded-md px-3 py-2"></p>
          <div class="flex items-center justify-end gap-2 pt-1">
            <button type="button" data-modal-close class="px-5 py-2.5 rounded-full text-light-on-surface-variant font-label text-label-md hover:bg-light-surface-container-low">${tr('Batal')}</button>
            <button type="submit" class="px-6 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container">${editing ? tr('Simpan perubahan') : tr('Simpan biaya')}</button>
          </div>
        </form>
      </div>`);

    const root = $('#modal-root');
    root.querySelectorAll('[data-modal-close]').forEach((btn) => btn.addEventListener('click', closeModal));
    const form = $('#vehicle-expense-form');
    const amountInput = $('#vehicle-expense-amount');
    amountInput.addEventListener('input', () => {
      amountInput.value = formatDigitsInput(amountInput.value);
    });
    bindCalculatorButtons(root);
    const typeSelect = $('#vehicle-expense-type');
    const fuelFields = $('#vehicle-fuel-fields');
    const categorySelect = form.querySelector('select[name="categoryId"]');
    let categoryTouched = Boolean(current.categoryId);
    const applyAutoCategory = () => {
      if (categoryTouched) return;
      const id = autoVehicleCategoryId(vehicle, typeSelect.value, categories);
      categorySelect.value = id ? String(id) : '';
    };
    if (!editing) applyAutoCategory();
    categorySelect.addEventListener('change', () => {
      categoryTouched = true;
    });
    typeSelect.addEventListener('change', () => {
      fuelFields.classList.toggle('hidden', typeSelect.value !== 'fuel');
      applyAutoCategory();
    });
    const levelInput = $('#vehicle-fuel-level');
    const fullTankInput = $('#vehicle-full-tank');
    if (tankSize > 0) {
      levelInput.addEventListener('input', () => {
        if (levelInput.value !== '') {
          fullTankInput.checked = Number(levelInput.value) >= tankSize - 0.005;
        }
      });
      levelInput.addEventListener('change', () => {
        const raw = levelInput.value.trim();
        if (raw === '') return;
        const value = Number(raw);
        if (!Number.isFinite(value)) {
          levelInput.value = '';
          return;
        }
        const clamped = Math.max(0, Math.min(tankSize, Math.round(value * 100) / 100));
        levelInput.value = String(clamped);
        fullTankInput.checked = clamped >= tankSize - 0.005;
      });
      fullTankInput.addEventListener('change', () => {
        if (fullTankInput.checked) {
          levelInput.value = String(tankSize);
        } else if (levelInput.value !== '' && Number(levelInput.value) >= tankSize - 0.005) {
          levelInput.value = '';
        }
      });
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const errorBox = $('#vehicle-expense-error');
      const amount = Number(digitsOnly(amountInput.value) || 0);
      const type = String(data.get('expenseType') || 'other');
      if (amount <= 0) {
        errorBox.textContent = tr('Nominal harus lebih dari 0.');
        errorBox.classList.remove('hidden');
        return;
      }
      const litersValue = data.get('liters');
      if (type === 'fuel' && !litersValue) {
        errorBox.textContent = tr('Jumlah liter wajib diisi untuk bahan bakar.');
        errorBox.classList.remove('hidden');
        return;
      }
      let percentValue = null;
      let fullTankValue = data.get('fullTank') === 'on';
      if (type === 'fuel') {
        if (!(tankSize > 0)) {
          errorBox.textContent = tr('Atur kapasitas tangki kendaraan di menu Kendaraan untuk mencatat level tangki dalam liter.');
          errorBox.classList.remove('hidden');
          return;
        }
        const levelRaw = String(data.get('fuelLevelLiters') || '').trim();
        if (levelRaw !== '') {
          const levelLiters = Number(levelRaw);
          if (!Number.isFinite(levelLiters) || levelLiters < 0 || levelLiters > tankSize) {
            errorBox.textContent = tr('Level tangki harus antara 0 dan {max} liter.', { max: tankText(tankSize) });
            errorBox.classList.remove('hidden');
            return;
          }
          percentValue = Math.round(Math.max(0, Math.min(100, (levelLiters / tankSize) * 100)) * 100) / 100;
          if (levelLiters >= tankSize - 0.005) fullTankValue = true;
        } else if (fullTankValue) {
          percentValue = 100;
        }
      }
      const payload = {
        expenseType: type,
        amount,
        date: String(data.get('date') || todayStr()),
        time: String(data.get('time') || currentTimeStr()),
        note: String(data.get('note') || '').trim(),
        categoryId: data.get('categoryId') ? Number(data.get('categoryId')) : null,
        odometer: data.get('odometer') ? Number(data.get('odometer')) : null,
        liters: type === 'fuel' && litersValue ? Number(litersValue) : null,
        fullTank: type === 'fuel' ? fullTankValue : true,
        fuelLevelPercent: type === 'fuel' ? percentValue : null,
      };
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      try {
        if (editing) await api.updateVehicleExpense(vehicle.id, expense.id, payload);
        else await api.createVehicleExpense(vehicle.id, payload);
        closeModal();
        toast(editing ? tr('Biaya kendaraan diperbarui.') : tr('Biaya kendaraan disimpan.'));
        renderKendaraan(vehicle.id);
      } catch (err) {
        submit.disabled = false;
        if (handleAuthError(err)) return;
        errorBox.textContent = err.message;
        errorBox.classList.remove('hidden');
      }
    });
  }

  async function renderKendaraan(vehicleId) {
    const token = ++state.loadToken;
    const id = Number(vehicleId);
    if (id) setHeader(tr('Garasi'), tr('Detail kendaraan'), { showAdd: false });
    else setHeader(tr('Garasi'), tr('Kendaraan'), { showAdd: false });
    view().innerHTML = loadingView();
    try {
      if (id) {
        const data = await api.vehicle(id);
        if (token !== state.loadToken) return;
        const vehicle = data.vehicle;
        setHeader(tr('Garasi'), vehicle.name, { showAdd: false });
        view().innerHTML = vehicleDetailHTML(vehicle);

        view().querySelectorAll('[data-edit-vehicle]').forEach((btn) => {
          btn.addEventListener('click', () => openVehicleModal(vehicle));
        });
        view().querySelectorAll('[data-add-expense]').forEach((btn) => {
          btn.addEventListener('click', () => openVehicleExpenseModal(vehicle));
        });
        const deleteVehicle = view().querySelector('[data-delete-vehicle]');
        if (deleteVehicle) {
          deleteVehicle.addEventListener('click', async () => {
            const confirmed = window.confirm(
              tr('Hapus kendaraan "{name}"? Semua catatan biaya kendaraan ini juga akan dihapus.', { name: vehicle.name })
            );
            if (!confirmed) return;
            deleteVehicle.disabled = true;
            try {
              await api.deleteVehicle(vehicle.id);
              toast(tr('Kendaraan dihapus.'));
              window.location.hash = '#/kendaraan';
            } catch (err) {
              deleteVehicle.disabled = false;
              if (handleAuthError(err)) return;
              toast(err.message, 'error');
            }
          });
        }
        view().querySelectorAll('[data-edit-expense]').forEach((btn) => {
          const expense = (vehicle.stats.expenses || []).find(
            (item) => String(item.id) === btn.getAttribute('data-edit-expense')
          );
          if (expense) {
            btn.addEventListener('click', () => openVehicleExpenseModal(vehicle, expense));
          }
        });
        view().querySelectorAll('[data-delete-expense]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            if (!window.confirm(tr('Hapus catatan biaya kendaraan ini?'))) return;
            btn.disabled = true;
            try {
              await api.deleteTransaction(Number(btn.getAttribute('data-delete-expense')));
              toast(tr('Biaya kendaraan dihapus.'));
              renderKendaraan(vehicle.id);
            } catch (err) {
              btn.disabled = false;
              if (handleAuthError(err)) return;
              toast(err.message, 'error');
            }
          });
        });
      } else {
        const [data, categories] = await Promise.all([api.vehicles(), getCategories(true)]);
        if (token !== state.loadToken) return;
        const vehicles = data.vehicles || [];
        view().innerHTML = vehicleListHTML(vehicles, categories);
        view().querySelectorAll('[data-add-vehicle]').forEach((btn) => {
          btn.addEventListener('click', () => openVehicleModal());
        });
        view().querySelectorAll('[data-edit-vehicle]').forEach((btn) => {
          const vehicle = vehicles.find((item) => String(item.id) === btn.getAttribute('data-edit-vehicle'));
          if (vehicle) btn.addEventListener('click', () => openVehicleModal(vehicle));
        });
        view().querySelectorAll('[data-category-vehicle]').forEach((select) => {
          select.addEventListener('change', async () => {
            const category = categories.find(
              (cat) => String(cat.id) === select.getAttribute('data-category-vehicle')
            );
            if (!category) return;
            const previous = category.vehicleId;
            const vehicleId = select.value ? Number(select.value) : null;
            select.disabled = true;
            try {
              await api.updateCategory(category.id, {
                name: category.name,
                icon: category.icon,
                color: category.color,
                vehicleId,
              });
              state.categories = null;
              const vehicle = vehicles.find((item) => String(item.id) === String(vehicleId));
              category.vehicleId = vehicleId;
              category.vehicleName = vehicle ? vehicle.name : '';
              category.vehicleKind = vehicle ? vehicle.kind : '';
              category.vehicleTankSize = vehicle ? vehicle.tankSize : 0;
              category.vehicleFuelType = vehicle ? vehicle.fuelType : '';
              toast(
                vehicle
                  ? tr('Kategori {name} terhubung ke {vehicle}.', { name: category.name, vehicle: vehicle.name })
                  : tr('Kendaraan dilepas dari kategori {name}.', { name: category.name })
              );
            } catch (err) {
              select.value = previous ? String(previous) : '';
              if (handleAuthError(err)) return;
              toast(err.message, 'error');
            } finally {
              select.disabled = false;
            }
          });
        });
      }
    } catch (err) {
      if (token !== state.loadToken || handleAuthError(err)) return;
      view().innerHTML = errorView(err.message);
      bindRetry();
    }
  }

  /* --------------------------------- router ------------------------------- */

  const ROUTES = {
    ringkasan: renderRingkasan,
    transaksi: renderTransaksi,
    anggaran: renderAnggaran,
    kendaraan: renderKendaraan,
    grafik: renderGrafik,
    pengaturan: renderPengaturan,
    catat: renderCatat,
  };

  function parseRoute() {
    const raw = String(window.location.hash || '').replace(/^#\/?/, '').trim();
    const path = raw.split('?')[0];
    const parts = path.split('/').filter(Boolean);
    return { name: parts[0] || 'ringkasan', parts };
  }

  function currentRoute() {
    const { name } = parseRoute();
    return ROUTES[name] ? name : 'ringkasan';
  }

  function renderCurrentRoute() {
    const parsed = parseRoute();
    const route = ROUTES[parsed.name] ? parsed.name : 'ringkasan';
    state.route = route;
    setActiveNav(route);
    applyFeatureVisibility();
    window.scrollTo(0, 0);

    if ((route === 'anggaran' && !featureEnabled('budget'))
      || (route === 'kendaraan' && !featureEnabled('vehicle'))) {
      window.location.hash = '#/ringkasan';
      return;
    }

    const render = ROUTES[route] || renderRingkasan;
    render(parsed.parts[1]);
  }

  async function init() {
    try {
      const data = await api.me();
      state.user = data.user;
    } catch (err) {
      window.location.href = './';
      return;
    }

    try {
      const settings = await api.settings();
      state.settings = settings;
      state.fiscalStartDay = Number(settings.fiscalStartDay) || 1;
      state.budgetMonth = periodKeyForDate(todayStr(), state.fiscalStartDay);
      state.graphMonth = state.budgetMonth;
      applyLanguage(settings.language || 'id');
    } catch (err) {
      if (handleAuthError(err)) return;
    }

    applyTheme(currentTheme());
    applyFeatureVisibility();
    applyAddButtonPosition();
    const displayName = state.user.isDemo ? 'Demo' : state.user.username;
    $('#user-name').textContent = displayName;
    $('#user-initial').textContent = displayName.slice(0, 2).toUpperCase() || '?';
    $('#boot').classList.add('hidden');
    $('#shell').classList.remove('hidden');

    window.addEventListener('hashchange', renderCurrentRoute);

    renderCurrentRoute();
  }

  init();
})();
