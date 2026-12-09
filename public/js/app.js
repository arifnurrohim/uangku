(function () {
  'use strict';

  const $ = (selector, root) => (root || document).querySelector(selector);
  const view = () => $('#view');

  const MONTHS = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  const MONTHS_SHORT = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];

  const ICON_TONES = {
    primary: 'bg-light-surface-container-low text-light-primary',
    secondary: 'bg-light-secondary-container text-light-on-secondary-container',
    success: 'bg-success-container text-on-success-container',
    warning: 'bg-warning-container text-on-warning-container',
  };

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
    loadToken: 0,
  };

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
    if (dateStr === today) return 'Hari ini';
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const y = `${yesterday.getFullYear()}-${pad2(yesterday.getMonth() + 1)}-${pad2(yesterday.getDate())}`;
    if (dateStr === y) return 'Kemarin';
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return dateStr;
    return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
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
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    const dark = theme === 'dark';
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('uangku-theme', dark ? 'dark' : 'light');
    } catch (err) {
      /* ignore */
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#111318' : '#00367A');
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
      window.location.href = 'login.html';
      return true;
    }
    return false;
  }

  function featureEnabled(name) {
    const settings = state.settings || {};
    if (name === 'budget') return settings.budgetEnabled !== false;
    if (name === 'vehicle') return Boolean(settings.vehicleEnabled);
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

  function numText(value, digits) {
    return Number(value || 0).toLocaleString('id-ID', {
      minimumFractionDigits: digits || 0,
      maximumFractionDigits: digits || 0,
    });
  }

  function vehicleKindLabel(kind) {
    if (kind === 'motorcycle') return 'Motor';
    if (kind === 'other') return 'Lainnya';
    return 'Mobil';
  }

  function vehicleFuelLabel(fuel) {
    if (fuel === 'diesel') return 'Diesel';
    if (fuel === 'electric') return 'Listrik';
    if (fuel === 'hybrid') return 'Hybrid';
    if (fuel === 'other') return 'Lainnya';
    return 'Bensin';
  }

  function vehicleExpenseLabel(type) {
    const labels = {
      fuel: 'Bahan bakar',
      service: 'Servis',
      oil: 'Ganti oli',
      insurance: 'Asuransi',
      tax: 'Pajak',
      purchase: 'Pembelian',
      accessories: 'Aksesori',
      other: 'Lainnya',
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
    if (!info) return 'Belum diatur';
    const date = info.date || info.nextDate;
    const days = Number(info.daysRemaining != null ? info.daysRemaining : info.days);
    if (!date) {
      const km = Number(info.remainingKm);
      if (!Number.isFinite(km)) return 'Belum diatur';
      if (km <= 0) return `Lewat ${numText(Math.abs(km))} km`;
      return `${numText(km)} km lagi`;
    }
    if (!Number.isFinite(days)) return date;
    if (days < 0) return `Lewat ${Math.abs(days)} hari`;
    if (days === 0) return 'Jatuh tempo hari ini';
    return `${days} hari lagi`;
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
        <p class="font-body text-body-md text-light-on-surface">${esc(message || 'Terjadi kesalahan.')}</p>
        <button type="button" data-retry class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md">
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">refresh</span>
          <span>Coba lagi</span>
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
    $('#header-add').classList.toggle('hidden', opts.showAdd === false);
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
    try {
      await api.logout();
    } catch (err) {
      /* ignore */
    }
    window.location.href = 'login.html';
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
    let expenseCaption = 'Belum ada anggaran bulan ini';
    let expenseTone = 'text-light-on-surface-variant';
    if (budget.budget > 0) {
      expenseCaption = `${budget.percent}% dari anggaran ${rupiah(budget.budget)}`;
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
            <span class="font-label text-label-md text-light-on-surface-variant shrink-0">${esc(day.label)}</span>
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
                : `${rupiah(cat.spent)} / belum diatur`;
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
      : `<p class="font-body text-body-md text-light-on-surface-variant">Belum ada aktivitas atau anggaran bulan ini.</p>`;

    const budgetEnabled = featureEnabled('budget');
    const recent = data.recent.length
      ? data.recent
          .map((t) => {
            return `
              <li class="flex items-center justify-between gap-4 p-4">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="w-10 h-10 rounded-full ${iconTone(transactionTone(t))} flex items-center justify-center shrink-0">
                    <span class="material-symbols-outlined text-[20px]" aria-hidden="true">${esc(transactionIcon(t))}</span>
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
          'Belum ada transaksi',
          'Mulai catat pengeluaran atau pemasukan pertamamu.',
          `<a href="#/catat" class="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md">
             <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span><span>Catat sekarang</span>
           </a>`
        );

    return `
      <section aria-label="Metrik utama" class="grid grid-cols-1 sm:grid-cols-3 gap-gutter-lg items-stretch">
        <article class="h-full bg-light-primary text-light-on-primary rounded-xl p-6 flex flex-col justify-between gap-3">
          <span class="font-label text-label-md text-light-on-primary/80">Sisa saldo saat ini</span>
          <p class="font-headline text-display-lg-mobile sm:text-display-lg tabular-nums text-light-on-primary">${balanceText(data.balance)}</p>
          <span class="font-body text-body-md text-light-on-primary/80">Selisih pemasukan dan pengeluaran</span>
        </article>
        <article class="h-full bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col justify-between gap-3">
          <span class="font-label text-label-md text-light-on-surface-variant">Pengeluaran bulan ini</span>
          <p class="font-headline text-display-lg-mobile sm:text-display-lg tabular-nums text-light-on-surface">${rupiah(data.monthExpense)}</p>
          <span class="font-body text-body-md ${expenseTone}">${esc(expenseCaption)}</span>
        </article>
        <article class="h-full bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col justify-between gap-3">
          <span class="font-label text-label-md text-light-on-surface-variant">Pemasukan bulan ini</span>
          <p class="font-headline text-display-lg-mobile sm:text-display-lg tabular-nums text-success">${rupiah(data.monthIncome)}</p>
          <span class="font-body text-body-md text-light-on-surface-variant">Total pemasukan ${esc(data.monthLabel)}</span>
        </article>
      </section>

      <section class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <article class="h-full bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col justify-between gap-6 ${
          budgetEnabled ? 'lg:col-span-7' : 'lg:col-span-12'
        }">
          <header class="flex items-start justify-between gap-2">
            <div>
              <h2 class="font-title text-title-lg text-light-on-surface">Arus keluar 7 hari terakhir</h2>
              <p class="font-body text-body-md text-light-on-surface-variant">Total minggu ini ${rupiah(data.week.total)} · Rata-rata ${rupiah(data.week.average)} / hari</p>
            </div>
            <span class="shrink-0 px-3 py-1 rounded-full bg-light-surface-container-low text-light-primary font-label text-label-md">${esc(range)}</span>
          </header>
          <div class="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-4">${bars}</div>
        </article>

        ${
          budgetEnabled
            ? `<article class="lg:col-span-5 h-full bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col gap-5">
          <header class="flex items-center justify-between">
            <h2 class="font-title text-title-lg text-light-on-surface">Anggaran kategori</h2>
            <a href="#/anggaran" class="font-label text-label-md text-light-primary hover:underline">Kelola</a>
          </header>
          <div class="flex flex-col gap-4">${budgetRows}</div>
        </article>`
            : ''
        }
      </section>

      <section class="flex flex-col gap-3">
        <div class="flex items-center justify-between">
          <h2 class="font-title text-title-lg text-light-on-surface">Transaksi terakhir</h2>
          <a href="#/transaksi" class="font-label text-label-md text-light-primary hover:underline">Lihat semua transaksi</a>
        </div>
        <div class="bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/50">
          <ul class="divide-y divide-light-outline-variant/40">${recent}</ul>
        </div>
      </section>`;
  }

  async function renderRingkasan() {
    const token = ++state.loadToken;
    setHeader(monthLabel(monthNow()), 'Ringkasan keuangan');
    view().innerHTML = loadingView();
    try {
      const data = await api.summary();
      if (token !== state.loadToken) return;
      state.fiscalStartDay = Number(data.fiscalStartDay) || state.fiscalStartDay;
      setHeader(data.monthLabel, 'Ringkasan keuangan');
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
    const chips = [['all', 'Semua']].concat(
      categories.map((c) => [`cat:${c.id}`, c.name]),
      [['income', 'Pemasukan']]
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
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">${esc(transactionIcon(t))}</span>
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
              ${t.vehicleId ? '' : `<button type="button" data-edit="${t.id}" title="Edit transaksi" class="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary transition-colors">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
              </button>`}
              <button type="button" data-delete="${t.id}" title="Hapus transaksi" class="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container transition-colors">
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
        'Tidak ada transaksi',
        state.txQuery || state.txFilter !== 'all'
          ? 'Coba ubah kata kunci atau filter kategori.'
          : 'Belum ada transaksi tercatat.'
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
                <h2 class="font-title text-title-md text-light-on-surface">${esc(monthLabel(month))} (${rows.length} transaksi)</h2>
                ${range ? `<p class="font-body text-label-md text-light-on-surface-variant">${esc(range)}</p>` : ''}
              </div>
              <span class="font-mono text-mono-sm tabular-nums text-light-on-surface-variant">Keluar ${signedRupiah(expense, 'expense')} · Masuk ${signedRupiah(income, 'income')}</span>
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
    setHeader('Semua transaksi', 'Riwayat transaksi');
    view().innerHTML = loadingView();
    try {
      const categories = await getCategories();
      if (token !== state.loadToken) return;
      view().innerHTML = `
        <section class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <label class="w-full lg:max-w-sm">
            <span class="sr-only">Cari transaksi</span>
            <div class="relative flex items-center">
              <span class="material-symbols-outlined text-light-on-surface-variant text-[20px] absolute left-4 pointer-events-none" aria-hidden="true">search</span>
              <input id="tx-search" type="search" value="${esc(state.txQuery)}" placeholder="Cari kopi, ojek, atau tagihan…" class="w-full pl-11 pr-4 py-2.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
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
        if (!window.confirm('Hapus transaksi ini? Tindakan tidak bisa dibatalkan.')) return;
        btn.disabled = true;
        try {
          await api.deleteTransaction(id);
          toast('Transaksi dihapus.');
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
            <p class="font-label text-label-md text-light-on-surface-variant">Ubah transaksi</p>
            <h2 class="font-title text-title-lg text-light-on-surface">Edit transaksi</h2>
          </div>
          <button type="button" data-modal-close class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>
        <form id="tx-edit-form" class="flex flex-col gap-4" novalidate>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">Jenis</span>
            <select id="tx-edit-type" name="type" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
              <option value="expense"${t.type === 'expense' ? ' selected' : ''}>Pengeluaran</option>
              <option value="income"${t.type === 'income' ? ' selected' : ''}>Pemasukan</option>
            </select>
          </label>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">Nominal (IDR)</span>
            <input id="tx-edit-amount" type="text" inputmode="numeric" value="${Number(t.amount).toLocaleString('id-ID')}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-mono text-mono-md tabular-nums focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
          </label>
          <label id="tx-edit-category-wrap" class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">Kategori</span>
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
              <span class="font-label text-label-md text-light-on-surface">Tanggal</span>
              <input id="tx-edit-date" type="date" value="${esc(t.date)}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">Waktu</span>
              <input id="tx-edit-time" type="time" value="${esc(t.time || '')}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
          </div>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">Catatan</span>
            <input id="tx-edit-note" type="text" maxlength="200" value="${esc(t.note || '')}" placeholder="Contoh: Kopi pagi atau bayar parkir" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
          </label>
          <p id="tx-edit-error" class="hidden font-body text-body-md text-light-error bg-light-error-container text-light-on-error-container rounded-md px-3 py-2"></p>
          <div class="flex items-center justify-end gap-2 pt-1">
            <button type="button" data-modal-close class="px-5 py-2.5 rounded-full text-light-on-surface-variant font-label text-label-md hover:bg-light-surface-container-low">Batal</button>
            <button type="submit" class="px-6 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container">Simpan perubahan</button>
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
    typeInput.addEventListener('change', syncType);
    root.querySelectorAll('[data-modal-close]').forEach((btn) => {
      btn.addEventListener('click', closeModal);
    });
    syncType();

    $('#tx-edit-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const amount = Number(digitsOnly(amountInput.value) || 0);
      if (amount <= 0) {
        showError('Masukkan nominal lebih dari 0.');
        return;
      }
      const type = typeInput.value;
      const categoryId = type === 'expense' ? Number($('#tx-edit-category').value || 0) : null;
      if (type === 'expense' && !categoryId) {
        showError('Pilih kategori pengeluaran.');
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
        toast('Transaksi diperbarui.');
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
            ? 'Belum diatur'
            : cat.remaining < 0
              ? `Lewat ${rupiah(cat.remaining)}`
              : `Sisa ${rupiah(cat.remaining)}`;
        return `
          <article class="h-full bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col justify-between gap-4">
            <div class="flex items-start justify-between gap-3">
              <div class="flex items-center gap-3 min-w-0">
                <div class="w-11 h-11 rounded-full ${iconTone(cat.color)} flex items-center justify-center shrink-0">
                  <span class="material-symbols-outlined text-[22px]" aria-hidden="true">${esc(cat.icon)}</span>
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
              <span class="font-mono text-mono-md tabular-nums">Batas ${cat.budget > 0 ? rupiah(cat.budget) : '—'}</span>
            </div>
            <button type="button" data-set-budget="${cat.id}" class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-light-surface-container-low text-light-primary font-label text-label-md hover:bg-light-surface-container transition-colors">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
              <span>Atur anggaran</span>
            </button>
          </article>`;
      })
      .join('');

    return `
      <article class="bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col gap-4">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="flex flex-col gap-1">
            <span class="font-label text-label-md text-light-on-surface-variant">Total sisa anggaran bulan ini</span>
            <p class="font-headline text-display-lg-mobile sm:text-display-lg tabular-nums ${totals.remaining < 0 ? 'text-light-error' : 'text-light-on-surface'}">${balanceText(totals.remaining)}</p>
          </div>
          <div class="flex flex-col items-start sm:items-end gap-1">
            <span class="px-3 py-1 rounded-full ${totalTone} font-label text-label-md">${totals.percent}% terpakai</span>
            <span class="font-mono text-mono-sm tabular-nums text-light-on-surface-variant">${rupiah(totals.spent)} dari ${rupiah(totals.budget)}</span>
          </div>
        </div>
        <div class="w-full h-3 rounded-full bg-light-surface-container overflow-hidden">
          <div class="h-full ${totals.percent >= 100 ? 'bg-light-error' : totals.percent >= 80 ? 'bg-warning' : 'bg-light-primary'} rounded-full" style="width:${cap}%"></div>
        </div>
      </article>
      <section aria-label="Rincian anggaran per kategori" class="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">${cards}</section>`;
  }

  async function loadBudgets(token) {
    const container = $('#budget-content');
    if (container) container.innerHTML = loadingView();
    setHeader(monthLabel(state.budgetMonth), 'Anggaran kategori');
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
    setHeader(monthLabel(state.budgetMonth), 'Anggaran kategori');
    view().innerHTML = `
      <div id="anggaran-page" class="flex flex-col gap-gutter-lg">
        <section class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-col gap-1">
            <div class="inline-flex items-center gap-1 bg-light-surface-container-lowest rounded-full border border-light-outline-variant/60 p-1">
              <button type="button" data-month="-1" title="Periode sebelumnya" class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors">
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_left</span>
              </button>
              <span id="budget-month-label" class="px-2 font-label text-label-lg text-light-on-surface min-w-[7.5rem] text-center">${esc(monthLabel(state.budgetMonth))}</span>
              <button type="button" data-month="1" title="Periode berikutnya" class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors">
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_right</span>
              </button>
            </div>
            <span id="budget-period-range" class="font-body text-label-md text-light-on-surface-variant px-2">${esc(periodRangeLabel(state.budgetMonth, state.fiscalStartDay))}</span>
          </div>
          <button type="button" id="add-category" class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-light-surface-container-low text-light-primary border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container transition-colors">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
            <span>Kategori baru</span>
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
        setHeader(monthLabel(state.budgetMonth), 'Anggaran kategori');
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

  function closeModal() {
    $('#modal-root').innerHTML = '';
    if (modalEscHandler) {
      document.removeEventListener('keydown', modalEscHandler);
      modalEscHandler = null;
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

  function openBudgetModal(cat) {
    openModal(`
      <div class="flex flex-col gap-5">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-label text-label-md text-light-on-surface-variant">${esc(monthLabel(state.budgetMonth))}</p>
            <h2 class="font-title text-title-lg text-light-on-surface">Atur anggaran ${esc(cat.name)}</h2>
          </div>
          <button type="button" data-modal-close class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>
        <form id="budget-form" class="flex flex-col gap-4" novalidate>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">Batas anggaran (IDR)</span>
            <div class="flex items-baseline gap-2 border-b border-light-outline-variant pb-2">
              <span class="font-headline text-headline-md text-light-on-surface-variant">Rp</span>
              <input id="budget-amount" type="text" inputmode="numeric" value="${cat.budget > 0 ? cat.budget.toLocaleString('id-ID') : ''}" placeholder="0" class="w-full bg-transparent border-0 p-0 font-headline text-headline-md tabular-nums text-light-on-surface focus:ring-0 focus:outline-none">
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
          <p class="font-body text-label-sm text-light-on-surface-variant">Isi 0 untuk menghapus anggaran kategori ini.</p>
          <div class="flex items-center justify-end gap-2 pt-1">
            <button type="button" data-modal-close class="px-5 py-2.5 rounded-full text-light-on-surface-variant font-label text-label-md hover:bg-light-surface-container-low">Batal</button>
            <button type="submit" class="px-6 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container">Simpan anggaran</button>
          </div>
        </form>
      </div>`);

    const root = $('#modal-root');
    const input = $('#budget-amount');
    input.addEventListener('input', () => {
      input.value = formatDigitsInput(input.value);
    });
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
        toast('Anggaran disimpan.');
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
    const editing = Boolean(category);
    const initialIcon = category && category.icon ? category.icon : 'category';
    const iconList = Array.from(new Set([initialIcon].concat(icons)));
    openModal(`
      <div class="flex flex-col gap-5">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-label text-label-md text-light-on-surface-variant">Kategori pengeluaran</p>
            <h2 class="font-title text-title-lg text-light-on-surface">${editing ? 'Edit kategori' : 'Tambah kategori baru'}</h2>
          </div>
          <button type="button" data-modal-close class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>
        <form id="category-form" class="flex flex-col gap-4" novalidate>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">Nama kategori</span>
            <input name="name" type="text" maxlength="40" value="${esc(category ? category.name : '')}" placeholder="mis. Kesehatan" required class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
          </label>
          <div class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">Ikon</span>
            <input type="hidden" name="icon" value="${esc(initialIcon)}">
            <div id="category-icons" class="grid grid-cols-8 gap-2">
              ${iconList
                .map(
                  (icon) => `
                <button type="button" data-icon="${esc(icon)}" title="${esc(icon)}" aria-pressed="${icon === initialIcon}" class="w-9 h-9 rounded-full flex items-center justify-center border transition-colors ${
                    icon === initialIcon
                      ? 'bg-light-primary text-light-on-primary border-light-primary'
                      : 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container'
                  }">
                  <span class="material-symbols-outlined text-[19px]" aria-hidden="true">${esc(icon)}</span>
                </button>`
                )
                .join('')}
            </div>
          </div>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">Warna</span>
            <select name="color" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
              <option value="primary"${category && category.color === 'primary' ? ' selected' : ''}>Biru</option>
              <option value="secondary"${category && category.color === 'secondary' ? ' selected' : ''}>Koral</option>
              <option value="success"${category && category.color === 'success' ? ' selected' : ''}>Hijau</option>
              <option value="warning"${category && category.color === 'warning' ? ' selected' : ''}>Kuning</option>
            </select>
          </label>
          <div class="flex items-center justify-end gap-2 pt-1">
            <button type="button" data-modal-close class="px-5 py-2.5 rounded-full text-light-on-surface-variant font-label text-label-md hover:bg-light-surface-container-low">Batal</button>
            <button type="submit" class="px-6 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container">${editing ? 'Simpan perubahan' : 'Tambah kategori'}</button>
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
        toast('Nama kategori wajib diisi.', 'error');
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
        toast(editing ? 'Kategori diperbarui.' : 'Kategori ditambahkan.');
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

  /* ---------------------------------- catat ------------------------------- */

  function catatFormHTML(categories) {
    const chips = categories.length
      ? categories
          .map(
            (cat, index) => `
              <button type="button" data-cat="${cat.id}" aria-pressed="${index === 0}" class="cat-chip ${index === 0 ? CAT_CHIP_ACTIVE : CAT_CHIP_INACTIVE}">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">${esc(cat.icon)}</span>
                <span>${esc(cat.name)}</span>
              </button>`
          )
          .join('')
      : `<p class="font-body text-body-md text-light-on-surface-variant">Belum ada kategori. Tambahkan kategori di halaman pengaturan.</p>`;

    return `
      <div class="max-w-2xl mx-auto w-full flex flex-col gap-gutter-lg">
        <div class="flex items-center justify-between gap-3">
          <div>
            <span class="font-label text-label-md text-light-on-surface-variant">Transaksi baru</span>
            <h1 id="catat-title" class="font-headline text-headline-md sm:text-headline-lg text-light-on-surface mt-1">Catat pengeluaran baru</h1>
          </div>
          <a href="#/ringkasan" class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-light-surface-container-low text-light-primary border border-light-outline-variant font-label text-label-md hover:bg-light-surface-container transition-colors">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_back</span>
            <span class="hidden sm:inline">Kembali</span>
          </a>
        </div>

        <form id="catat-form" class="bg-light-surface-container-lowest rounded-xl p-6 sm:p-8 border border-light-outline-variant/50 flex flex-col gap-6" novalidate>
          <div class="grid grid-cols-2 gap-2 p-1 rounded-full bg-light-surface-container">
            <button type="button" data-type="expense" class="py-2.5 rounded-full bg-light-surface-container-lowest text-light-primary font-label text-label-lg transition-colors duration-state-change">Pengeluaran</button>
            <button type="button" data-type="income" class="py-2.5 rounded-full text-light-on-surface-variant font-label text-label-lg hover:text-light-on-surface transition-colors duration-state-change">Pemasukan</button>
          </div>

          <div class="flex flex-col gap-3">
            <label for="amount-input" class="font-label text-label-md text-light-on-surface">Nominal (IDR)</label>
            <div class="flex items-baseline gap-3 border-b border-light-outline-variant pb-3">
              <span class="font-headline text-headline-lg text-light-on-surface-variant">Rp</span>
              <input id="amount-input" type="text" inputmode="numeric" placeholder="0" class="w-full bg-transparent border-0 p-0 font-headline text-display-lg-mobile sm:text-display-lg tabular-nums text-light-on-surface focus:ring-0 focus:outline-none">
            </div>
            <div class="flex flex-wrap gap-2">
              ${[25000, 50000, 100000, 250000]
                .map(
                  (amount) =>
                    `<button type="button" data-amount="${amount}" class="quick-amount px-4 py-1.5 rounded-full bg-light-surface-container-low text-light-on-surface font-mono text-mono-sm tabular-nums hover:bg-light-surface-container transition-colors duration-state-change">${rupiah(amount)}</button>`
                )
                .join('')}
            </div>
          </div>

          <div id="category-section" class="flex flex-col gap-3">
            <span class="font-label text-label-md text-light-on-surface">Kategori</span>
            <div id="category-chips" class="flex flex-wrap gap-2.5">${chips}</div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label class="sm:col-span-2 flex flex-col gap-1.5">
              <span class="font-label text-label-md text-light-on-surface">Catatan</span>
              <input name="note" type="text" maxlength="200" placeholder="Contoh: Kopi pagi atau bayar parkir" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant/60 focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-1.5">
              <span class="font-label text-label-md text-light-on-surface">Tanggal</span>
              <input name="date" type="date" value="${todayStr()}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-1.5">
              <span class="font-label text-label-md text-light-on-surface">Waktu</span>
              <input name="time" type="time" value="${currentTimeStr()}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
          </div>

          <p id="catat-error" class="hidden font-body text-body-md text-light-error bg-light-error-container text-light-on-error-container rounded-md px-3 py-2"></p>

          <div class="flex items-center justify-end gap-3 pt-1">
            <button id="catat-submit" type="submit" class="inline-flex items-center justify-center gap-2 px-6 sm:px-8 py-3.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container active:scale-95 transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2">
              <span id="catat-submit-label">Simpan pengeluaran</span>
            </button>
          </div>
        </form>
      </div>`;
  }

  async function renderCatat() {
    const token = ++state.loadToken;
    setHeader('Transaksi baru', 'Catat transaksi', { showAdd: false });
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

    function showError(message) {
      errorBox.textContent = message;
      errorBox.classList.remove('hidden');
    }

    amountInput.addEventListener('input', () => {
      amountInput.value = formatDigitsInput(amountInput.value);
    });
    amountInput.focus();

    view().querySelectorAll('.quick-amount').forEach((btn) => {
      btn.addEventListener('click', () => {
        amountInput.value = Number(btn.getAttribute('data-amount')).toLocaleString('id-ID');
      });
    });

    function selectCategory(id) {
      categoryId = id;
      view().querySelectorAll('.cat-chip').forEach((chip) => {
        const active = Number(chip.getAttribute('data-cat')) === id;
        chip.setAttribute('aria-pressed', String(active));
        chip.className = `cat-chip ${active ? CAT_CHIP_ACTIVE : CAT_CHIP_INACTIVE}`;
      });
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
        type === 'income' ? 'Catat pemasukan baru' : 'Catat pengeluaran baru';
      $('#catat-submit-label').textContent =
        type === 'income' ? 'Simpan pemasukan' : 'Simpan pengeluaran';
      errorBox.classList.add('hidden');
    }

    view().querySelectorAll('[data-type]').forEach((btn) => {
      btn.addEventListener('click', () => setType(btn.getAttribute('data-type')));
    });

    $('#catat-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const amount = Number(digitsOnly(amountInput.value) || 0);
      if (amount <= 0) {
        showError('Masukkan nominal lebih dari 0.');
        return;
      }
      if (type === 'expense' && !categoryId) {
        showError('Pilih kategori pengeluaran.');
        return;
      }
      const form = event.target;
      const submit = $('#catat-submit');
      const formData = new FormData(form);
      const body = {
        type,
        amount,
        categoryId: type === 'expense' ? categoryId : null,
        note: String(formData.get('note') || '').trim(),
        date: String(formData.get('date') || todayStr()),
        time: String(formData.get('time') || ''),
      };
      submit.disabled = true;
      $('#catat-submit-label').textContent = 'Menyimpan…';
      try {
        await api.createTransaction(body);
        toast(type === 'income' ? 'Pemasukan tersimpan.' : 'Pengeluaran tersimpan.');
        state.categories = null;
        window.location.hash = '#/ringkasan';
      } catch (err) {
        submit.disabled = false;
        $('#catat-submit-label').textContent =
          type === 'income' ? 'Simpan pemasukan' : 'Simpan pengeluaran';
        if (handleAuthError(err)) return;
        showError(err.message);
      }
    });
  }

  /* -------------------------------- pengaturan ---------------------------- */

  function themeOptionHTML(value, label, icon) {
    const active = currentTheme() === value;
    return `
      <button type="button" data-theme="${value}" aria-pressed="${active}" class="flex flex-col items-center gap-2 px-4 py-4 rounded-xl border transition-colors ${
        active
          ? 'border-light-primary bg-light-primary text-light-on-primary'
          : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
      }">
        <span class="material-symbols-outlined text-[22px]" aria-hidden="true">${icon}</span>
        <span class="font-label text-label-md">${label}</span>
      </button>`;
  }

  function featureToggleHTML(key, label, description, icon, enabled) {
    return `
      <div class="flex items-start justify-between gap-3 rounded-md bg-light-surface-container-low px-4 py-3">
        <div class="flex items-start gap-3 min-w-0">
          <div class="w-9 h-9 rounded-full bg-light-surface-container-lowest text-light-primary flex items-center justify-center shrink-0">
            <span class="material-symbols-outlined text-[19px]" aria-hidden="true">${icon}</span>
          </div>
          <div class="min-w-0">
            <p class="font-title text-title-md text-light-on-surface">${label}</p>
            <p class="font-body text-label-md text-light-on-surface-variant">${description}</p>
          </div>
        </div>
        <button type="button" data-setting-feature="${key}" aria-pressed="${enabled}" class="shrink-0 px-3 py-1.5 rounded-full font-label text-label-md transition-colors ${
          enabled ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container-lowest text-light-on-surface-variant'
        }">${enabled ? 'Aktif' : 'Nonaktif'}</button>
      </div>`;
  }

  function settingsHTML(settings, categories) {
    const startDay = Number(settings.fiscalStartDay) || 1;
    const period = periodKeyForDate(todayStr(), startDay);
    const range = periodRangeLabel(period, startDay);
    const categoryRows = categories.length
      ? categories
          .map(
            (cat) => `
          <li class="flex items-center justify-between gap-3 px-4 py-3">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-10 h-10 rounded-full ${iconTone(cat.color)} flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">${esc(cat.icon)}</span>
              </div>
              <div class="flex flex-col min-w-0">
                <span class="font-title text-title-md text-light-on-surface truncate">${esc(cat.name)}</span>
                <span class="font-body text-label-md text-light-on-surface-variant">${cat.color === 'secondary' ? 'Koral' : cat.color === 'success' ? 'Hijau' : cat.color === 'warning' ? 'Kuning' : 'Biru'}</span>
              </div>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" data-edit-category="${cat.id}" title="Edit kategori" class="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary transition-colors">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
              </button>
              <button type="button" data-delete-category="${cat.id}" title="Hapus kategori" class="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container transition-colors">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
              </button>
            </div>
          </li>`
          )
          .join('')
      : `<li class="px-4 py-8 text-center font-body text-body-md text-light-on-surface-variant">Belum ada kategori. Tambahkan kategori pertamamu.</li>`;

    return `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <div class="lg:col-span-7 flex flex-col gap-gutter-lg">
          <article class="bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col gap-4">
            <header class="flex items-start justify-between gap-4">
              <div>
                <h2 class="font-title text-title-lg text-light-on-surface">Periode anggaran</h2>
                <p class="font-body text-body-md text-light-on-surface-variant">Tentukan tanggal mulai siklus bulanan (1–31). Label periode mengikuti bulan mulai.</p>
              </div>
              <span class="w-10 h-10 rounded-full bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">calendar_month</span>
              </span>
            </header>
            <form id="settings-form" class="flex flex-col gap-4">
              <label class="flex flex-col gap-2">
                <span class="font-label text-label-md text-light-on-surface">Tanggal mulai (1–31)</span>
                <input id="fiscal-start" type="number" min="1" max="31" step="1" value="${startDay}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
                <span class="font-body text-label-sm text-light-on-surface-variant">Tanggal 29–31 otomatis mengikuti akhir bulan bila bulan lebih pendek.</span>
              </label>
              <div class="rounded-md bg-light-surface-container-low px-4 py-3 flex flex-col gap-1">
                <span class="font-label text-label-md text-light-on-surface-variant">Periode saat ini</span>
                <span id="fiscal-preview" class="font-title text-title-md text-light-on-surface">${esc(monthLabel(period))}</span>
                <span id="fiscal-preview-range" class="font-body text-label-md text-light-on-surface-variant">${esc(range)}</span>
              </div>
              <div class="flex justify-end">
                <button type="submit" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors">
                  <span class="material-symbols-outlined text-[18px]" aria-hidden="true">save</span>
                  <span>Simpan periode</span>
                </button>
              </div>
            </form>
          </article>

          <article class="bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col gap-4">
            <header>
              <h2 class="font-title text-title-lg text-light-on-surface">Fitur</h2>
              <p class="font-body text-body-md text-light-on-surface-variant">Aktifkan atau sembunyikan modul sesuai kebutuhanmu.</p>
            </header>
            <div class="flex flex-col gap-3">
              ${featureToggleHTML(
                'budget',
                'Anggaran kategori',
                'Menu anggaran, grafik kategori, dan pengingat batas belanja.',
                'pie_chart',
                settings.budgetEnabled !== false
              )}
              ${featureToggleHTML(
                'vehicle',
                'Kendaraan',
                'Catat bahan bakar, servis, pajak, dan pengingat perawatan kendaraan.',
                'directions_car',
                Boolean(settings.vehicleEnabled)
              )}
            </div>
          </article>

          <article class="bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col gap-4">
            <header>
              <h2 class="font-title text-title-lg text-light-on-surface">Tampilan</h2>
              <p class="font-body text-body-md text-light-on-surface-variant">Preferensi tema disimpan di perangkat ini.</p>
            </header>
            <div class="grid grid-cols-2 gap-3">
              ${themeOptionHTML('light', 'Terang', 'light_mode')}
              ${themeOptionHTML('dark', 'Gelap', 'dark_mode')}
            </div>
          </article>

          <article class="bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col gap-4">
            <header>
              <h2 class="font-title text-title-lg text-light-on-surface">Ekspor &amp; impor CSV</h2>
              <p class="font-body text-body-md text-light-on-surface-variant">Cadangkan seluruh transaksi, atau pulihkan dari file CSV.</p>
            </header>
            <button type="button" id="csv-export" class="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-light-surface-container-low text-light-primary font-label text-label-md hover:bg-light-surface-container transition-colors">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">download</span>
              <span>Ekspor semua transaksi (.csv)</span>
            </button>
            <div class="rounded-md border border-light-outline-variant bg-light-surface-container-low px-4 py-3 flex flex-col gap-3">
              <p class="font-body text-label-md text-light-on-surface-variant">Impor akan <span class="font-label text-light-error">mengganti seluruh transaksi</span> yang ada. Buat ekspor terlebih dahulu sebagai cadangan.</p>
              <input id="csv-file" type="file" accept=".csv,text/csv" class="block w-full font-body text-body-md text-light-on-surface file:mr-3 file:px-4 file:py-2 file:rounded-full file:border-0 file:bg-light-primary file:text-light-on-primary file:font-label file:text-label-md">
              <button type="button" id="csv-import" disabled class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors disabled:cursor-not-allowed disabled:opacity-60">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">upload_file</span>
                <span>Impor dan ganti transaksi</span>
              </button>
            </div>
          </article>
        </div>

        <article class="lg:col-span-5 bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/50 overflow-hidden">
          <header class="px-4 py-4 border-b border-light-outline-variant/40 flex items-center justify-between gap-3">
            <div>
              <h2 class="font-title text-title-lg text-light-on-surface">Kategori</h2>
              <p class="font-body text-label-md text-light-on-surface-variant">${categories.length} kategori pengeluaran</p>
            </div>
            <button type="button" id="settings-add-category" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-light-surface-container-low text-light-primary font-label text-label-md hover:bg-light-surface-container transition-colors">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
              <span>Tambah</span>
            </button>
          </header>
          <ul id="settings-category-list" class="divide-y divide-light-outline-variant/40">${categoryRows}</ul>
        </article>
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
    setHeader('Preferensi', 'Pengaturan', { showAdd: false });
    view().innerHTML = loadingView();
    try {
      const [settings, categories] = await Promise.all([api.settings(), getCategories(true)]);
      if (token !== state.loadToken) return;
      state.settings = settings;
      state.fiscalStartDay = Number(settings.fiscalStartDay) || 1;
      view().innerHTML = settingsHTML(settings, categories);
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
        toast('Tanggal mulai harus antara 1 dan 31.', 'error');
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
        toast('Periode anggaran disimpan.');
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
          item.className = `flex flex-col items-center gap-2 px-4 py-4 rounded-xl border transition-colors ${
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
        const next = key === 'budget' ? !featureEnabled('budget') : !featureEnabled('vehicle');
        const payload = key === 'budget' ? { budgetEnabled: next } : { vehicleEnabled: next };
        btn.disabled = true;
        try {
          const settings = await api.updateSettings(payload);
          state.settings = settings;
          applyFeatureVisibility();
          toast(next ? 'Fitur diaktifkan.' : 'Fitur dinonaktifkan.');
          renderPengaturan();
        } catch (err) {
          btn.disabled = false;
          if (handleAuthError(err)) return;
          toast(err.message, 'error');
        }
      });
    });

    $('#settings-add-category').addEventListener('click', () => openCategoryModal());

    $('#settings-category-list').addEventListener('click', async (event) => {
      const editBtn = event.target.closest('[data-edit-category]');
      if (editBtn) {
        const category = (state.categories || []).find(
          (cat) => String(cat.id) === editBtn.getAttribute('data-edit-category')
        );
        if (category) openCategoryModal(category);
        return;
      }

      const deleteBtn = event.target.closest('[data-delete-category]');
      if (!deleteBtn) return;
      const category = (state.categories || []).find(
        (cat) => String(cat.id) === deleteBtn.getAttribute('data-delete-category')
      );
      if (!category) return;
      const confirmed = window.confirm(
        `Hapus kategori "${category.name}"? Transaksi lama akan menjadi Tanpa kategori dan anggaran kategori ini ikut terhapus.`
      );
      if (!confirmed) return;
      deleteBtn.disabled = true;
      try {
        await api.deleteCategory(category.id);
        state.categories = null;
        toast('Kategori dihapus.');
        renderPengaturan();
      } catch (err) {
        deleteBtn.disabled = false;
        if (handleAuthError(err)) return;
        toast(err.message, 'error');
      }
    });

    $('#csv-export').addEventListener('click', async () => {
      const btn = $('#csv-export');
      btn.disabled = true;
      try {
        const data = await api.exportTransactions();
        downloadCsv(data);
        toast(`${data.count} transaksi diekspor.`);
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
        `Impor "${file.name}" akan MENGGANTI seluruh transaksi saat ini. Lanjutkan?`
      );
      if (!confirmed) return;
      importBtn.disabled = true;
      try {
        const text = await file.text();
        const result = await api.importTransactions(text);
        state.categories = null;
        const created = result.categoriesCreated && result.categoriesCreated.length
          ? ` ${result.categoriesCreated.length} kategori baru dibuat.`
          : '';
        toast(`${result.imported} transaksi diimpor.${created}`);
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
          <div class="flex flex-col items-center gap-2 flex-1 min-w-[48px]" title="${esc(month.label)}: masuk ${rupiah(month.income)}, keluar ${rupiah(month.expense)}">
            <div class="flex items-end justify-center gap-1 h-40 w-full">
              <div class="w-3 sm:w-4 bg-success rounded-t-md" style="height:${incomeHeight}%"></div>
              <div class="w-3 sm:w-4 bg-light-primary rounded-t-md" style="height:${expenseHeight}%"></div>
            </div>
            <span class="font-label text-label-md ${month.month === data.month ? 'text-light-primary' : 'text-light-on-surface-variant'}">${esc(month.shortLabel)}</span>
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
        name: 'Tanpa kategori',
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
             <span class="font-body text-label-sm text-light-on-surface-variant">Pengeluaran</span>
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
      : `<li class="font-body text-body-md text-light-on-surface-variant">Belum ada pengeluaran pada periode ini.</li>`;

    return `
      <div id="grafik-page" class="flex flex-col gap-gutter-lg">
        <section class="flex flex-wrap items-center justify-between gap-3">
          <div class="inline-flex items-center gap-1 bg-light-surface-container-lowest rounded-full border border-light-outline-variant/60 p-1">
            <button type="button" data-month="-1" title="Periode sebelumnya" class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors">
              <span class="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_left</span>
            </button>
            <span class="px-2 font-label text-label-lg text-light-on-surface min-w-[9rem] text-center">${esc(data.monthLabel)}</span>
            <button type="button" data-month="1" title="Periode berikutnya" class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors">
              <span class="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_right</span>
            </button>
          </div>
          <div class="flex items-center gap-2">
            <span class="font-body text-label-md text-light-on-surface-variant hidden sm:inline">${esc(data.periodRange)}</span>
            <div class="inline-flex items-center gap-1 bg-light-surface-container-lowest rounded-full border border-light-outline-variant/60 p-1">
              <button type="button" data-months="6" class="px-3 py-1.5 rounded-full font-label text-label-md transition-colors ${state.graphMonths === 6 ? 'bg-light-primary text-light-on-primary' : 'text-light-on-surface-variant hover:bg-light-surface-container-low'}">6 bulan</button>
              <button type="button" data-months="12" class="px-3 py-1.5 rounded-full font-label text-label-md transition-colors ${state.graphMonths === 12 ? 'bg-light-primary text-light-on-primary' : 'text-light-on-surface-variant hover:bg-light-surface-container-low'}">12 bulan</button>
            </div>
          </div>
        </section>

        <section class="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
          <article class="bg-light-surface-container-lowest rounded-xl p-4 border border-light-outline-variant/50 flex flex-col gap-1">
            <span class="font-label text-label-md text-light-on-surface-variant">Pemasukan</span>
            <span class="font-title text-title-md sm:text-title-lg text-success tabular-nums">${rupiah(selected.income)}</span>
            <span class="font-body text-label-sm text-light-on-surface-variant">${esc(data.monthLabel)}</span>
          </article>
          <article class="bg-light-surface-container-lowest rounded-xl p-4 border border-light-outline-variant/50 flex flex-col gap-1">
            <span class="font-label text-label-md text-light-on-surface-variant">Pengeluaran</span>
            <span class="font-title text-title-md sm:text-title-lg text-light-on-surface tabular-nums">${rupiah(selected.expense)}</span>
            <span class="font-body text-label-sm text-light-on-surface-variant">${esc(data.monthLabel)}</span>
          </article>
          <article class="bg-light-surface-container-lowest rounded-xl p-4 border border-light-outline-variant/50 flex flex-col gap-1">
            <span class="font-label text-label-md text-light-on-surface-variant">Rata-rata / bulan</span>
            <span class="font-title text-title-md sm:text-title-lg text-light-on-surface tabular-nums">${rupiah(data.totals.averageExpense)}</span>
            <span class="font-body text-label-sm text-light-on-surface-variant">${data.months.length} periode</span>
          </article>
          <article class="bg-light-surface-container-lowest rounded-xl p-4 border border-light-outline-variant/50 flex flex-col gap-1">
            <span class="font-label text-label-md text-light-on-surface-variant">Arus kas bersih</span>
            <span class="font-title text-title-md sm:text-title-lg ${selected.net < 0 ? 'text-light-error' : 'text-light-on-surface'} tabular-nums">${balanceText(selected.net)}</span>
            <span class="font-body text-label-sm text-light-on-surface-variant">${esc(data.monthLabel)}</span>
          </article>
        </section>

        <article class="bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col gap-5">
          <header class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 class="font-title text-title-lg text-light-on-surface">Perbandingan per periode</h2>
              <p class="font-body text-body-md text-light-on-surface-variant">${esc(data.periodRange)}</p>
            </div>
            <div class="flex items-center gap-4 font-body text-label-md text-light-on-surface-variant">
              <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-success"></span>Masuk</span>
              <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-light-primary"></span>Keluar</span>
            </div>
          </header>
          <div class="overflow-x-auto no-scrollbar">
            <div class="flex items-end gap-2 min-w-full sm:min-w-0 h-48 pt-3">${bars}</div>
          </div>
        </article>

        <section class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <article class="lg:col-span-5 bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col gap-4">
            <header>
              <h2 class="font-title text-title-lg text-light-on-surface">Proporsi kategori</h2>
              <p class="font-body text-body-md text-light-on-surface-variant">${esc(data.periodRange)}</p>
            </header>
            <div class="flex flex-col sm:flex-row items-center gap-5">
              ${donut}
              <ul class="flex flex-col gap-3 w-full">${categoryRows}</ul>
            </div>
          </article>
          <article class="lg:col-span-7 bg-light-surface-container-lowest rounded-xl p-6 border border-light-outline-variant/50 flex flex-col gap-4">
            <header>
              <h2 class="font-title text-title-lg text-light-on-surface">Ringkasan ${data.months.length} periode</h2>
              <p class="font-body text-body-md text-light-on-surface-variant">Total pemasukan, pengeluaran, dan selisih.</p>
            </header>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div class="rounded-md bg-light-surface-container-low p-4 flex flex-col gap-1">
                <span class="font-label text-label-md text-light-on-surface-variant">Pemasukan</span>
                <span class="font-mono text-mono-md tabular-nums text-success">${rupiah(data.totals.income)}</span>
              </div>
              <div class="rounded-md bg-light-surface-container-low p-4 flex flex-col gap-1">
                <span class="font-label text-label-md text-light-on-surface-variant">Pengeluaran</span>
                <span class="font-mono text-mono-md tabular-nums text-light-on-surface">${rupiah(data.totals.expense)}</span>
              </div>
              <div class="rounded-md bg-light-surface-container-low p-4 flex flex-col gap-1">
                <span class="font-label text-label-md text-light-on-surface-variant">Selisih</span>
                <span class="font-mono text-mono-md tabular-nums ${data.totals.net < 0 ? 'text-light-error' : 'text-light-on-surface'}">${balanceText(data.totals.net)}</span>
              </div>
            </div>
            <p class="font-body text-label-md text-light-on-surface-variant">Rata-rata pengeluaran ${rupiah(data.totals.averageExpense)} per periode.</p>
          </article>
        </section>
      </div>`;
  }

  async function renderGrafik() {
    const token = ++state.loadToken;
    setHeader('Analisis', 'Grafik bulanan', { showAdd: false });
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
          <button type="button" data-edit-vehicle="${vehicle.id}" title="Edit kendaraan" class="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary transition-colors shrink-0">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
          </button>
        </header>
        <div class="grid grid-cols-2 gap-3">
          <div class="rounded-md bg-light-surface-container-low px-3 py-2.5">
            <p class="font-label text-label-sm text-light-on-surface-variant">Total biaya</p>
            <p class="font-mono text-mono-md tabular-nums text-light-on-surface">${rupiah(stats.totalSpent)}</p>
          </div>
          <div class="rounded-md bg-light-surface-container-low px-3 py-2.5">
            <p class="font-label text-label-sm text-light-on-surface-variant">Odometer</p>
            <p class="font-mono text-mono-md tabular-nums text-light-on-surface">${numText(stats.lastOdometer)} km</p>
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label text-label-sm ${stats.oil && stats.oil.status !== 'none' ? statusTone(oil.status) : 'bg-light-surface-container-low text-light-on-surface-variant'}">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">oil_barrel</span>
            Oli: ${esc(dueText(oil))}
          </span>
          <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label text-label-sm ${stats.tax && stats.tax.date ? statusTone(stats.tax.status) : 'bg-light-surface-container-low text-light-on-surface-variant'}">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">receipt_long</span>
            Pajak: ${esc(dueText(stats.tax))}
          </span>
        </div>
        <a href="#/kendaraan/${vehicle.id}" class="inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-full bg-light-surface-container-low text-light-primary font-label text-label-md hover:bg-light-surface-container transition-colors">
          <span>Buka detail</span>
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
        </a>
      </article>`;
  }

  function vehicleListHTML(vehicles) {
    const cards = vehicles.length
      ? vehicles.map(vehicleCardHTML).join('')
      : emptyState(
          'directions_car',
          'Belum ada kendaraan',
          'Tambahkan kendaraan untuk mencatat bahan bakar, servis, pajak, dan biaya perawatan.',
          `<button type="button" data-add-vehicle class="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-md">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span><span>Tambah kendaraan</span>
          </button>`
        );

    return `
      <div class="flex flex-col gap-gutter-lg">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="font-title text-title-lg text-light-on-surface">Garasi</h2>
            <p class="font-body text-body-md text-light-on-surface-variant">Pantau konsumsi BBM dan jadwal perawatan kendaraanmu.</p>
          </div>
          <button type="button" data-add-vehicle class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
            <span>Tambah kendaraan</span>
          </button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg">${cards}</div>
      </div>`;
  }

  function vehicleReminderHTML(label, info) {
    const active = Boolean(info && (info.date || info.nextDate || info.nextOdometer != null));
    const tone = active
      ? statusTone(info.status)
      : 'bg-light-surface-container-low text-light-on-surface-variant';
    let detail = '';
    if (info && info.nextOdometer != null) {
      detail = `Target ${numText(info.nextOdometer)} km`;
      if (info.remainingKm != null) detail += ` · sisa ${numText(info.remainingKm)} km`;
    } else if (info && (info.nextDate || info.date)) {
      detail = info.nextDate || info.date;
    }
    return `
      <div class="flex items-center justify-between gap-3 rounded-md bg-light-surface-container-low px-3 py-2.5">
        <div class="min-w-0">
          <p class="font-label text-label-md text-light-on-surface">${esc(label)}</p>
          <p class="font-body text-label-sm text-light-on-surface-variant truncate">${active ? esc(detail) : 'Belum diatur'}</p>
        </div>
        <span class="shrink-0 px-2.5 py-1 rounded-full font-label text-label-sm ${tone}">${esc(dueText(info))}</span>
      </div>`;
  }

  function vehicleDetailHTML(vehicle) {
    const stats = vehicle.stats || {};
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
              <p class="font-title text-title-md text-light-on-surface">${esc(dateLabel(entry.date))}${entry.fullTank ? ' · full tank' : ''}</p>
              <p class="font-body text-label-md text-light-on-surface-variant">${numText(entry.odometer)} km · ${numText(entry.liters, 2)} L${entry.note ? ` · ${esc(entry.note)}` : ''}</p>
            </div>
            <div class="text-right shrink-0">
              <p class="font-mono text-mono-md tabular-nums text-light-on-surface">${rupiah(entry.amount)}</p>
              <p class="font-body text-label-sm text-light-on-surface-variant">${entry.consumption != null ? `${numText(entry.consumption, 2)} L/100km` : '—'}</p>
            </div>
          </li>`
          )
          .join('')
      : `<li class="px-4 py-6 text-center font-body text-body-md text-light-on-surface-variant">Belum ada catatan bahan bakar.</li>`;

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
              <button type="button" data-edit-expense="${expense.id}" title="Edit biaya" class="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-primary transition-colors">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
              </button>
              <button type="button" data-delete-expense="${expense.id}" title="Hapus biaya" class="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container transition-colors">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
              </button>
            </div>
          </li>`
          )
          .join('')
      : `<li class="px-4 py-6 text-center font-body text-body-md text-light-on-surface-variant">Belum ada biaya kendaraan.</li>`;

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
            <span>Kembali</span>
          </a>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" data-edit-vehicle="${vehicle.id}" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-light-surface-container-low text-light-on-surface font-label text-label-md hover:bg-light-surface-container transition-colors">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">edit</span>
              <span>Edit</span>
            </button>
            <button type="button" data-delete-vehicle="${vehicle.id}" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md hover:opacity-90 transition-opacity">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
              <span>Hapus</span>
            </button>
            <button type="button" data-add-expense="${vehicle.id}" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors">
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
              <span>Catat biaya</span>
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
              <p class="font-label text-label-md text-light-on-primary/80">Odometer saat ini</p>
              <p class="font-headline text-headline-lg tabular-nums text-light-on-primary">${numText(stats.lastOdometer)} km</p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <span class="px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary font-label text-label-md">Total biaya ${rupiah(stats.totalSpent)}</span>
            <span class="px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary font-label text-label-md">${stats.fuelCount || 0} pengisian BBM</span>
          </div>
        </section>

        <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
          <article class="bg-light-surface-container-lowest rounded-xl p-5 border border-light-outline-variant/50">
            <p class="font-label text-label-md text-light-on-surface-variant">Rata-rata konsumsi</p>
            <p class="font-headline text-headline-md tabular-nums text-light-on-surface mt-1">${average}</p>
            <p class="font-body text-label-sm text-light-on-surface-variant">Konsumsi terakhir ${lastConsumption}</p>
          </article>
          <article class="bg-light-surface-container-lowest rounded-xl p-5 border border-light-outline-variant/50">
            <p class="font-label text-label-md text-light-on-surface-variant">Total BBM</p>
            <p class="font-headline text-headline-md tabular-nums text-light-on-surface mt-1">${numText(stats.totalLiters, 2)} L</p>
            <p class="font-body text-label-sm text-light-on-surface-variant">${stats.fuelCount || 0} catatan pengisian</p>
          </article>
          <article class="bg-light-surface-container-lowest rounded-xl p-5 border border-light-outline-variant/50">
            <p class="font-label text-label-md text-light-on-surface-variant">Jadwal oli</p>
            <p class="font-title text-title-lg text-light-on-surface mt-1">${esc(dueText(oil))}</p>
            <p class="font-body text-label-sm text-light-on-surface-variant">${oil.nextOdometer != null ? `Target ${numText(oil.nextOdometer)} km` : 'Atur interval oli'}</p>
          </article>
          <article class="bg-light-surface-container-lowest rounded-xl p-5 border border-light-outline-variant/50">
            <p class="font-label text-label-md text-light-on-surface-variant">Kapasitas tangki</p>
            <p class="font-headline text-headline-md tabular-nums text-light-on-surface mt-1">${numText(vehicle.tankSize, 2)} L</p>
            <p class="font-body text-label-sm text-light-on-surface-variant">Odometer awal ${numText(vehicle.odometerStart)} km</p>
          </article>
        </section>

        <section class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg">
          <article class="bg-light-surface-container-lowest rounded-xl p-5 border border-light-outline-variant/50 flex flex-col gap-3">
            <header>
              <h2 class="font-title text-title-lg text-light-on-surface">Pengingat perawatan</h2>
              <p class="font-body text-label-md text-light-on-surface-variant">Berdasarkan catatan servis dan tanggal kendaraan.</p>
            </header>
            ${vehicleReminderHTML('Ganti oli', oil)}
            ${vehicleReminderHTML('Asuransi', stats.insurance)}
            ${vehicleReminderHTML('Pajak', stats.tax)}
          </article>

          <article class="bg-light-surface-container-lowest rounded-xl p-5 border border-light-outline-variant/50 flex flex-col gap-4">
            <header>
              <h2 class="font-title text-title-lg text-light-on-surface">Biaya 8 minggu</h2>
              <p class="font-body text-label-md text-light-on-surface-variant">Total pengeluaran kendaraan per minggu.</p>
            </header>
            <div class="grid grid-cols-8 gap-1.5 items-end h-40">${weekBars}</div>
          </article>
        </section>

        <section class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <article class="lg:col-span-7 bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/50 overflow-hidden">
            <header class="px-4 py-4 border-b border-light-outline-variant/40">
              <h2 class="font-title text-title-lg text-light-on-surface">Riwayat bahan bakar</h2>
              <p class="font-body text-label-md text-light-on-surface-variant">Konsumsi dihitung antar pengisian full tank.</p>
            </header>
            <ul class="divide-y divide-light-outline-variant/40">${fuelHistory}</ul>
          </article>
          <article class="lg:col-span-5 bg-light-surface-container-lowest rounded-xl border border-light-outline-variant/50 overflow-hidden">
            <header class="px-4 py-4 border-b border-light-outline-variant/40 flex items-center justify-between gap-2">
              <h2 class="font-title text-title-lg text-light-on-surface">Biaya terbaru</h2>
              <button type="button" data-add-expense="${vehicle.id}" class="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-light-surface-container-low text-light-primary font-label text-label-md hover:bg-light-surface-container transition-colors">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
                <span>Tambah</span>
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
            <p class="font-label text-label-md text-light-on-surface-variant">Garasi</p>
            <h2 class="font-title text-title-lg text-light-on-surface">${editing ? 'Edit kendaraan' : 'Tambah kendaraan'}</h2>
          </div>
          <button type="button" data-modal-close class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>
        <form id="vehicle-form" class="flex flex-col gap-4" novalidate>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">Nama kendaraan</span>
            <input name="name" type="text" maxlength="60" required value="${esc(value('name', ''))}" placeholder="mis. Avanza keluarga" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
          </label>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">Jenis</span>
              <select name="kind" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
                <option value="car"${value('kind', 'car') === 'car' ? ' selected' : ''}>Mobil</option>
                <option value="motorcycle"${value('kind', '') === 'motorcycle' ? ' selected' : ''}>Motor</option>
                <option value="other"${value('kind', '') === 'other' ? ' selected' : ''}>Lainnya</option>
              </select>
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">Bahan bakar</span>
              <select name="fuelType" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
                ${['gasoline', 'diesel', 'electric', 'hybrid', 'other']
                  .map((fuel) => `<option value="${fuel}"${value('fuelType', 'gasoline') === fuel ? ' selected' : ''}>${vehicleFuelLabel(fuel)}</option>`)
                  .join('')}
              </select>
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">Nomor polisi</span>
              <input name="plate" type="text" maxlength="30" value="${esc(value('plate', ''))}" placeholder="B 1234 XYZ" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">Kapasitas tangki (L)</span>
              <input name="tankSize" type="number" min="0" max="1000" step="0.01" value="${esc(value('tankSize', ''))}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">Odometer awal (km)</span>
              <input name="odometerStart" type="number" min="0" step="1" value="${esc(value('odometerStart', 0))}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">Interval oli (km)</span>
              <input name="oilIntervalKm" type="number" min="0" step="1" value="${esc(value('oilIntervalKm', 5000))}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">Interval oli (bulan)</span>
              <input name="oilIntervalMonths" type="number" min="0" step="1" value="${esc(value('oilIntervalMonths', 6))}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">Jatuh tempo asuransi</span>
              <input name="insuranceExpiry" type="date" value="${esc(value('insuranceExpiry', ''))}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">Jatuh tempo pajak</span>
              <input name="taxExpiry" type="date" value="${esc(value('taxExpiry', ''))}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
          </div>
          <p id="vehicle-error" class="hidden font-body text-body-md text-light-error bg-light-error-container text-light-on-error-container rounded-md px-3 py-2"></p>
          <div class="flex items-center justify-end gap-2 pt-1">
            <button type="button" data-modal-close class="px-5 py-2.5 rounded-full text-light-on-surface-variant font-label text-label-md hover:bg-light-surface-container-low">Batal</button>
            <button type="submit" class="px-6 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container">${editing ? 'Simpan perubahan' : 'Tambah kendaraan'}</button>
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
        errorBox.textContent = 'Nama kendaraan wajib diisi.';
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
        insuranceExpiry: String(data.get('insuranceExpiry') || ''),
        taxExpiry: String(data.get('taxExpiry') || ''),
      };
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      try {
        if (editing) await api.updateVehicle(vehicle.id, payload);
        else await api.createVehicle(payload);
        closeModal();
        toast(editing ? 'Kendaraan diperbarui.' : 'Kendaraan ditambahkan.');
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
    const initialOdometer = current.odometer != null
      ? current.odometer
      : (stats.lastOdometer != null ? stats.lastOdometer : vehicle.odometerStart);
    openModal(`
      <div class="flex flex-col gap-5">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-label text-label-md text-light-on-surface-variant">${esc(vehicle.name)}</p>
            <h2 class="font-title text-title-lg text-light-on-surface">${editing ? 'Edit biaya kendaraan' : 'Catat biaya kendaraan'}</h2>
          </div>
          <button type="button" data-modal-close class="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>
        <form id="vehicle-expense-form" class="flex flex-col gap-4" novalidate>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">Jenis biaya</span>
            <select name="expenseType" id="vehicle-expense-type" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
              ${['fuel', 'service', 'oil', 'insurance', 'tax', 'purchase', 'accessories', 'other']
                .map((type) => `<option value="${type}"${selectedType === type ? ' selected' : ''}>${vehicleExpenseLabel(type)}</option>`)
                .join('')}
            </select>
          </label>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">Nominal (IDR)</span>
            <div class="flex items-baseline gap-2 border-b border-light-outline-variant pb-2">
              <span class="font-headline text-headline-md text-light-on-surface-variant">Rp</span>
              <input id="vehicle-expense-amount" name="amount" type="text" inputmode="numeric" placeholder="0" required value="${current.amount ? Number(current.amount).toLocaleString('id-ID') : ''}" class="w-full bg-transparent border-0 p-0 font-headline text-headline-md tabular-nums text-light-on-surface focus:ring-0 focus:outline-none">
            </div>
          </label>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">Tanggal</span>
              <input name="date" type="date" value="${esc(current.date || todayStr())}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">Waktu</span>
              <input name="time" type="time" value="${esc(current.time || currentTimeStr())}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">Kategori (opsional)</span>
              <select name="categoryId" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
                <option value="">Tanpa kategori</option>
                ${categories.map((cat) => `<option value="${cat.id}"${String(current.categoryId) === String(cat.id) ? ' selected' : ''}>${esc(cat.name)}</option>`).join('')}
              </select>
            </label>
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">Odometer (km)</span>
              <input name="odometer" type="number" min="0" step="1" value="${initialOdometer != null ? initialOdometer : ''}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
          </div>
          <div id="vehicle-fuel-fields" class="grid grid-cols-1 sm:grid-cols-2 gap-4${selectedType === 'fuel' ? '' : ' hidden'}">
            <label class="flex flex-col gap-2">
              <span class="font-label text-label-md text-light-on-surface">Jumlah liter</span>
              <input name="liters" type="number" min="0" max="10000" step="0.01" placeholder="0" value="${current.liters != null ? current.liters : ''}" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
            </label>
            <label class="flex items-center gap-2 pt-6 sm:pt-8">
              <input name="fullTank" type="checkbox"${current.fullTank === false ? '' : ' checked'} class="w-4 h-4 rounded border-light-outline-variant text-light-primary focus:ring-light-primary">
              <span class="font-body text-body-md text-light-on-surface">Tangki penuh</span>
            </label>
          </div>
          <label class="flex flex-col gap-2">
            <span class="font-label text-label-md text-light-on-surface">Catatan</span>
            <input name="note" type="text" maxlength="200" value="${esc(current.note || '')}" placeholder="mis. Pertamax di SPBU depan" class="w-full px-4 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none">
          </label>
          <p id="vehicle-expense-error" class="hidden font-body text-body-md text-light-error bg-light-error-container text-light-on-error-container rounded-md px-3 py-2"></p>
          <div class="flex items-center justify-end gap-2 pt-1">
            <button type="button" data-modal-close class="px-5 py-2.5 rounded-full text-light-on-surface-variant font-label text-label-md hover:bg-light-surface-container-low">Batal</button>
            <button type="submit" class="px-6 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container">${editing ? 'Simpan perubahan' : 'Simpan biaya'}</button>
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
    const typeSelect = $('#vehicle-expense-type');
    const fuelFields = $('#vehicle-fuel-fields');
    typeSelect.addEventListener('change', () => {
      fuelFields.classList.toggle('hidden', typeSelect.value !== 'fuel');
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const errorBox = $('#vehicle-expense-error');
      const amount = Number(digitsOnly(amountInput.value) || 0);
      const type = String(data.get('expenseType') || 'other');
      if (amount <= 0) {
        errorBox.textContent = 'Nominal harus lebih dari 0.';
        errorBox.classList.remove('hidden');
        return;
      }
      const litersValue = data.get('liters');
      if (type === 'fuel' && !litersValue) {
        errorBox.textContent = 'Jumlah liter wajib diisi untuk bahan bakar.';
        errorBox.classList.remove('hidden');
        return;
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
        fullTank: type === 'fuel' ? data.get('fullTank') === 'on' : true,
      };
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      try {
        if (editing) await api.updateVehicleExpense(vehicle.id, expense.id, payload);
        else await api.createVehicleExpense(vehicle.id, payload);
        closeModal();
        toast(editing ? 'Biaya kendaraan diperbarui.' : 'Biaya kendaraan disimpan.');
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
    if (id) setHeader('Garasi', 'Detail kendaraan', { showAdd: false });
    else setHeader('Garasi', 'Kendaraan', { showAdd: false });
    view().innerHTML = loadingView();
    try {
      if (id) {
        const data = await api.vehicle(id);
        if (token !== state.loadToken) return;
        const vehicle = data.vehicle;
        setHeader('Garasi', vehicle.name, { showAdd: false });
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
              `Hapus kendaraan "${vehicle.name}"? Semua catatan biaya kendaraan ini juga akan dihapus.`
            );
            if (!confirmed) return;
            deleteVehicle.disabled = true;
            try {
              await api.deleteVehicle(vehicle.id);
              toast('Kendaraan dihapus.');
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
            if (!window.confirm('Hapus catatan biaya kendaraan ini?')) return;
            btn.disabled = true;
            try {
              await api.deleteTransaction(Number(btn.getAttribute('data-delete-expense')));
              toast('Biaya kendaraan dihapus.');
              renderKendaraan(vehicle.id);
            } catch (err) {
              btn.disabled = false;
              if (handleAuthError(err)) return;
              toast(err.message, 'error');
            }
          });
        });
      } else {
        const data = await api.vehicles();
        if (token !== state.loadToken) return;
        const vehicles = data.vehicles || [];
        view().innerHTML = vehicleListHTML(vehicles);
        view().querySelectorAll('[data-add-vehicle]').forEach((btn) => {
          btn.addEventListener('click', () => openVehicleModal());
        });
        view().querySelectorAll('[data-edit-vehicle]').forEach((btn) => {
          const vehicle = vehicles.find((item) => String(item.id) === btn.getAttribute('data-edit-vehicle'));
          if (vehicle) btn.addEventListener('click', () => openVehicleModal(vehicle));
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
      window.location.href = 'login.html';
      return;
    }

    try {
      const settings = await api.settings();
      state.settings = settings;
      state.fiscalStartDay = Number(settings.fiscalStartDay) || 1;
      state.budgetMonth = periodKeyForDate(todayStr(), state.fiscalStartDay);
      state.graphMonth = state.budgetMonth;
    } catch (err) {
      if (handleAuthError(err)) return;
    }

    applyTheme(currentTheme());
    applyFeatureVisibility();
    const displayName = state.user.isDemo ? 'Demo' : state.user.username;
    $('#user-name').textContent = displayName;
    $('#user-initial').textContent = displayName.slice(0, 2).toUpperCase() || '?';
    $('#boot').classList.add('hidden');
    $('#shell').classList.remove('hidden');

    ['#logout-btn', '#logout-btn-mobile'].forEach((selector) => {
      const btn = $(selector);
      if (btn) btn.addEventListener('click', logout);
    });

    window.addEventListener('hashchange', renderCurrentRoute);

    renderCurrentRoute();
  }

  init();
})();
