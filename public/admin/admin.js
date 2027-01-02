(() => {
  const body = document.body;
  const boot = window.ADMIN_BOOT || null;
  const pageMode = body.dataset.page || 'app';
  const API_BASE = body.dataset.api || '/api/index.php';
  const LOGIN_URL = body.dataset.loginUrl || '/admin/login';
  const ADMIN_URL = body.dataset.adminUrl || '/admin/';
  const ADMIN_BASE = body.dataset.adminBase || '/admin';
  const view = document.getElementById('admin-view');
  const titleEl = document.getElementById('admin-page-title');
  const modalRoot = document.getElementById('modal-root');
  const toastRoot = document.getElementById('toast-root');
  const sidebar = document.getElementById('admin-sidebar');
  const backdrop = document.getElementById('mobile-backdrop');
  const state = {
    csrf: boot ? boot.csrfToken : (body.dataset.setupCsrf || ''),
    user: boot ? boot.user : null,
    options: null,
  };
  const pageTitles = {
    dashboard: 'Ringkasan',
    accounts: 'Akun',
    categories: 'Kategori',
    transactions: 'Transaksi',
    vehicles: 'Kendaraan',
    budgets: 'Anggaran',
    settings: 'Pengaturan',
  };
  const accountState = { q: '', filter: 'all', page: 1 };
  const categoryState = { q: '', userId: '', page: 1 };
  const transactionState = { q: '', type: '', userId: '', from: '', to: '', page: 1 };
  const vehicleState = { q: '', userId: '', page: 1 };
  const budgetState = { userId: '', month: '', page: 1 };

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function money(value) {
    const n = Number(value) || 0;
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(n);
  }

  function formatDate(value) {
    if (!value) return '—';
    const d = new Date(String(value) + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function formatDateTime(value) {
    if (!value) return '—';
    let raw = String(value).trim().replace(' ', 'T');
    if (!/[zZ]$|[+-]\d{2}:?\d{2}$/.test(raw)) raw += 'Z';
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function localDateISO() {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }

  function localMonthISO() {
    return localDateISO().slice(0, 7);
  }

  function toast(message, type = 'success') {
    const el = document.createElement('div');
    el.className = 'toast' + (type === 'error' ? ' error' : '');
    el.textContent = message;
    toastRoot.appendChild(el);
    setTimeout(() => el.remove(), 3600);
  }

  function setView(html) {
    if (view) view.innerHTML = html;
  }

  function setLoading() {
    setView('<div class="loading-state">Memuat data…</div>');
  }

  async function api(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const url = new URL(API_BASE, window.location.origin);
    url.searchParams.set('r', 'admin/' + path.replace(/^\/+/, ''));
    if (options.query) {
      Object.entries(options.query).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          url.searchParams.set(key, String(value));
        }
      });
    }
    const headers = new Headers(options.headers || {});
    headers.set('Accept', 'application/json');
    let requestBody = options.body;
    if (requestBody !== undefined && !(requestBody instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
      if (typeof requestBody !== 'string') requestBody = JSON.stringify(requestBody);
    }
    if (state.csrf && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      headers.set('X-CSRF-Token', state.csrf);
    }
    let res;
    try {
      res = await fetch(url.toString(), {
        credentials: 'same-origin',
        ...options,
        method,
        headers,
        body: requestBody,
      });
    } catch (err) {
      throw new Error('Tidak dapat terhubung ke server admin.');
    }
    const text = await res.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); } catch (err) { data = null; }
    }
    if (res.status === 401 && !path.startsWith('auth/login')) {
      window.location.href = LOGIN_URL;
      throw new Error('Sesi admin berakhir.');
    }
    if (!res.ok) {
      const error = new Error((data && data.error) || 'Permintaan admin gagal (' + res.status + ').');
      error.status = res.status;
      throw error;
    }
    return data;
  }

  async function loadOptions(force = false) {
    if (state.options && !force) return state.options;
    state.options = await api('options');
    return state.options;
  }

  function optionsHTML(items, selected, label) {
    return items.map((item) => {
      const value = String(item.id);
      return '<option value="' + esc(value) + '"' + (String(selected) === value ? ' selected' : '') + '>' +
        esc(label(item)) + '</option>';
    }).join('');
  }

  function closeModal() {
    if (modalRoot) modalRoot.innerHTML = '';
  }

  function openModal(options) {
    const {
      title,
      subtitle = '',
      bodyHTML,
      submitLabel = 'Simpan',
      danger = false,
      wide = false,
      onSubmit,
    } = options;
    modalRoot.innerHTML = `
      <div class="modal-backdrop">
        <form class="modal" ${wide ? 'style="width:min(760px,100%)"' : ''}>
          <div class="modal-head">
            <div>
              <h3>${esc(title)}</h3>
              ${subtitle ? `<p>${esc(subtitle)}</p>` : ''}
            </div>
            <button type="button" class="btn btn-ghost icon-btn" data-modal-close aria-label="Tutup">×</button>
          </div>
          <div data-modal-body>${bodyHTML}</div>
          <p class="error-text" data-modal-error style="margin-top:12px;display:none"></p>
          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" data-modal-close>Batal</button>
            <button type="submit" class="btn ${danger ? 'btn-danger' : 'btn-primary'}">${esc(submitLabel)}</button>
          </div>
        </form>
      </div>`;
    const form = modalRoot.querySelector('form');
    const errorEl = modalRoot.querySelector('[data-modal-error]');
    modalRoot.querySelectorAll('[data-modal-close]').forEach((btn) => {
      btn.addEventListener('click', closeModal);
    });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const submit = form.querySelector('button[type="submit"]');
      errorEl.style.display = 'none';
      submit.disabled = true;
      try {
        await onSubmit(form);
      } catch (err) {
        errorEl.textContent = err.message;
        errorEl.style.display = 'block';
        submit.disabled = false;
      }
    });
    const first = form.querySelector('input:not([type="hidden"]), select, textarea');
    if (first) setTimeout(() => first.focus(), 30);
    return form;
  }

  function confirmAction(title, message, confirmLabel = 'Hapus') {
    return new Promise((resolve) => {
      modalRoot.innerHTML = `
        <div class="modal-backdrop">
          <div class="modal" style="width:min(430px,100%)">
            <div class="modal-head">
              <div>
                <h3>${esc(title)}</h3>
                <p>${esc(message)}</p>
              </div>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn btn-ghost" data-confirm-no>Batal</button>
              <button type="button" class="btn btn-danger" data-confirm-yes>${esc(confirmLabel)}</button>
            </div>
          </div>
        </div>`;
      modalRoot.querySelector('[data-confirm-no]').addEventListener('click', () => {
        closeModal();
        resolve(false);
      });
      modalRoot.querySelector('[data-confirm-yes]').addEventListener('click', () => {
        closeModal();
        resolve(true);
      });
    });
  }

  function pagerHTML(data) {
    return `
      <div class="pagination">
        <span>${esc(data.total)} data · halaman ${esc(data.page)} dari ${esc(data.pages)}</span>
        <div class="pagination-controls">
          <button type="button" class="btn btn-ghost btn-sm" data-page-prev ${data.page <= 1 ? 'disabled' : ''}>Sebelumnya</button>
          <button type="button" class="btn btn-ghost btn-sm" data-page-next ${data.page >= data.pages ? 'disabled' : ''}>Berikutnya</button>
        </div>
      </div>`;
  }

  function bindPager(targetState, renderFn) {
    const prev = view.querySelector('[data-page-prev]');
    const next = view.querySelector('[data-page-next]');
    if (prev) prev.addEventListener('click', () => { targetState.page = Math.max(1, targetState.page - 1); renderFn(); });
    if (next) next.addEventListener('click', () => { targetState.page += 1; renderFn(); });
  }

  function roleBadge(isAdmin, isDemo) {
    if (isAdmin) return '<span class="badge badge-primary">Admin</span>';
    if (isDemo) return '<span class="badge badge-warning">Demo</span>';
    return '<span class="badge">Reguler</span>';
  }

  function typeBadge(type) {
    return type === 'income'
      ? '<span class="badge badge-success">Masuk</span>'
      : '<span class="badge badge-danger">Keluar</span>';
  }

  function currentPathPage() {
    const path = window.location.pathname;
    let relative = path.startsWith(ADMIN_BASE) ? path.slice(ADMIN_BASE.length) : path;
    relative = relative.replace(/^\/+/, '').split('/')[0];
    return relative && Object.prototype.hasOwnProperty.call(pageTitles, relative) ? relative : 'dashboard';
  }

  function updateNav(page) {
    document.querySelectorAll('[data-nav]').forEach((link) => {
      link.classList.toggle('active', link.dataset.nav === page);
    });
    document.title = (pageTitles[page] || 'Admin') + ' — UangKu';
    if (titleEl) titleEl.textContent = pageTitles[page] || 'Admin';
  }

  function closeSidebar() {
    if (sidebar) sidebar.classList.remove('open');
    if (backdrop) backdrop.classList.remove('show');
  }

  async function renderDashboard() {
    setLoading();
    try {
      const data = await api('dashboard');
      const c = data.counts;
      setView(`
        <div class="section-head">
          <div>
            <h2>Ringkasan sistem</h2>
            <p>Data agregat seluruh akun UangKu.</p>
          </div>
          <button type="button" class="btn btn-ghost" data-refresh>Muat ulang</button>
        </div>
        <div class="stat-grid">
          <div class="stat-card"><span>Akun</span><strong>${esc(c.users)}</strong><small>${esc(c.admins)} admin · ${esc(c.demos)} demo</small></div>
          <div class="stat-card"><span>Transaksi</span><strong>${esc(c.transactions)}</strong><small>${money(c.income)} masuk</small></div>
          <div class="stat-card"><span>Pengeluaran</span><strong>${money(c.expense)}</strong><small>Total seluruh transaksi keluar</small></div>
          <div class="stat-card"><span>Data lain</span><strong>${esc(c.categories + c.vehicles + c.budgets)}</strong><small>${esc(c.categories)} kategori · ${esc(c.vehicles)} kendaraan · ${esc(c.budgets)} anggaran</small></div>
        </div>
        <div class="dashboard-grid">
          <section class="card">
            <div class="section-head" style="margin-bottom:8px"><div><h2 style="font-size:17px">Akun terbaru</h2></div></div>
            <div class="list">
              ${data.recentUsers.length ? data.recentUsers.map((u) => `
                <div class="list-row">
                  <div><strong>${esc(u.username)}</strong><small>${formatDateTime(u.createdAt)}</small></div>
                  ${roleBadge(u.isAdmin, u.isDemo)}
                </div>`).join('') : '<div class="empty-state">Belum ada akun.</div>'}
            </div>
          </section>
          <section class="card">
            <div class="section-head" style="margin-bottom:8px"><div><h2 style="font-size:17px">Transaksi terbaru</h2></div></div>
            <div class="list">
              ${data.recentTransactions.length ? data.recentTransactions.map((t) => `
                <div class="list-row">
                  <div><strong>${esc(t.username)}</strong><small>${esc(t.categoryName || t.note || 'Tanpa catatan')} · ${formatDate(t.date)} ${esc(t.time)}</small></div>
                  <div style="text-align:right">${typeBadge(t.type)}<small>${money(t.amount)}</small></div>
                </div>`).join('') : '<div class="empty-state">Belum ada transaksi.</div>'}
            </div>
          </section>
          <section class="card" style="grid-column:1/-1">
            <div class="section-head" style="margin-bottom:8px"><div><h2 style="font-size:17px">Aktivitas admin</h2></div></div>
            <div class="list">
              ${data.recentAudit.length ? data.recentAudit.map((a) => `
                <div class="list-row">
                  <div><strong>${esc(a.username || 'Sistem')} · ${esc(a.action)} ${esc(a.entity)}</strong><small>${esc(a.detail || '—')}</small></div>
                  <small>${formatDateTime(a.createdAt)}</small>
                </div>`).join('') : '<div class="empty-state">Belum ada aktivitas.</div>'}
            </div>
          </section>
        </div>`);
      const refresh = view.querySelector('[data-refresh]');
      if (refresh) refresh.addEventListener('click', renderDashboard);
    } catch (err) {
      setView('<div class="card"><p class="error-text">' + esc(err.message) + '</p></div>');
    }
  }

  async function renderAccounts() {
    setLoading();
    try {
      const data = await api('users', {
        query: { q: accountState.q, filter: accountState.filter, page: accountState.page },
      });
      setView(`
        <div class="section-head">
          <div><h2>Akun pengguna</h2><p>Kelola akun, akses admin, dan reset kata sandi.</p></div>
          <button type="button" class="btn btn-primary" data-add>+ Tambah akun</button>
        </div>
        <form class="toolbar" data-filter-form>
          <div class="field grow"><label>Cari username</label><input class="input" name="q" value="${esc(accountState.q)}" placeholder="Cari akun…"></div>
          <div class="field"><label>Filter</label>
            <select class="select" name="filter">
              ${[['all', 'Semua akun'], ['admin', 'Admin'], ['demo', 'Demo'], ['regular', 'Reguler']].map(([v, l]) => `<option value="${v}" ${accountState.filter === v ? 'selected' : ''}>${l}</option>`).join('')}
            </select>
          </div>
          <div class="field" style="justify-content:flex-end"><label>&nbsp;</label><button class="btn btn-ghost" type="submit">Terapkan</button></div>
        </form>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Akun</th><th>Peran</th><th>Transaksi</th><th>Kategori</th><th>Kendaraan</th><th>Dibuat</th><th></th></tr></thead>
            <tbody>
              ${data.items.length ? data.items.map((u) => `
                <tr>
                  <td><span class="cell-title">${esc(u.username)}</span><span class="cell-sub">ID ${esc(u.id)}</span></td>
                  <td>${roleBadge(u.isAdmin, u.isDemo)}</td>
                  <td>${esc(u.transactionCount)}</td>
                  <td>${esc(u.categoryCount)}</td>
                  <td>${esc(u.vehicleCount)}</td>
                  <td>${formatDateTime(u.createdAt)}</td>
                  <td><div class="actions">
                    <button class="btn btn-ghost btn-sm" data-edit="${esc(u.id)}">Edit</button>
                    <button class="btn btn-danger btn-sm" data-delete="${esc(u.id)}" data-name="${esc(u.username)}">Hapus</button>
                  </div></td>
                </tr>`).join('') : '<tr><td colspan="7"><div class="empty-state">Tidak ada akun yang cocok.</div></td></tr>'}
            </tbody>
          </table>
        </div>
        ${pagerHTML(data)}`);
      view.querySelector('[data-filter-form]').addEventListener('submit', (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        accountState.q = String(form.elements.q.value || '').trim();
        accountState.filter = String(form.elements.filter.value || 'all');
        accountState.page = 1;
        renderAccounts();
      });
      const add = view.querySelector('[data-add]');
      if (add) add.addEventListener('click', () => openAccountModal(null));
      view.querySelectorAll('[data-edit]').forEach((btn) => {
        const user = data.items.find((u) => String(u.id) === btn.dataset.edit);
        if (user) btn.addEventListener('click', () => openAccountModal(user));
      });
      view.querySelectorAll('[data-delete]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!(await confirmAction('Hapus akun?', 'Akun ' + btn.dataset.name + ' beserta seluruh datanya akan dihapus permanen.', 'Hapus akun'))) return;
          try {
            await api('users/' + btn.dataset.delete, { method: 'DELETE' });
            state.options = null;
            toast('Akun dihapus.');
            if (data.items.length === 1 && accountState.page > 1) accountState.page -= 1;
            renderAccounts();
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      });
      bindPager(accountState, renderAccounts);
    } catch (err) {
      setView('<div class="card"><p class="error-text">' + esc(err.message) + '</p></div>');
    }
  }

  function openAccountModal(user) {
    const editing = Boolean(user);
    openModal({
      title: editing ? 'Edit akun' : 'Tambah akun',
      subtitle: editing ? 'Kosongkan kata sandi jika tidak ingin menggantinya.' : 'Akun baru akan mendapat kategori default.',
      submitLabel: editing ? 'Simpan perubahan' : 'Tambah akun',
      bodyHTML: `
        <div class="form-grid">
          <div class="field span-2"><label>Username</label><input class="input" name="username" value="${esc(user ? user.username : '')}" required></div>
          <div class="field span-2"><label>${editing ? 'Kata sandi baru' : 'Kata sandi'}</label><input class="input" name="password" type="password" ${editing ? '' : 'required'} placeholder="${editing ? 'Biarkan kosong untuk tidak mengubah' : 'Minimal 6 karakter'}"></div>
          <label class="check-row span-2"><input type="checkbox" name="isAdmin" ${user && user.isAdmin ? 'checked' : ''}> Beri akses administrator</label>
        </div>`,
      onSubmit: async (form) => {
        const payload = {
          username: String(form.elements.username.value || '').trim(),
          isAdmin: Boolean(form.elements.isAdmin.checked),
        };
        const password = String(form.elements.password.value || '');
        if (password !== '') payload.password = password;
        await api(editing ? 'users/' + user.id : 'users', {
          method: editing ? 'PUT' : 'POST',
          body: payload,
        });
        closeModal();
        state.options = null;
        toast(editing ? 'Akun diperbarui.' : 'Akun ditambahkan.');
        renderAccounts();
      },
    });
  }

  function vehicleOptionsForUser(userId, selectedId) {
    const options = state.options || { vehicles: [] };
    return optionsHTML(
      options.vehicles.filter((v) => String(v.userId) === String(userId)),
      selectedId,
      (v) => v.name + ' · ' + v.username
    );
  }

  function refreshVehicleSelect(form) {
    const userSelect = form.querySelector('[name="userId"]');
    const vehicleSelect = form.querySelector('[name="vehicleId"]');
    if (!userSelect || !vehicleSelect) return;
    const selected = vehicleSelect.value;
    const options = state.options || { vehicles: [] };
    const list = options.vehicles.filter((v) => String(v.userId) === String(userSelect.value));
    vehicleSelect.innerHTML = '<option value="">Tanpa kendaraan</option>' + optionsHTML(list, selected, (v) => v.name);
  }

  async function openCategoryModal(cat) {
    await loadOptions();
    const editing = Boolean(cat);
    const form = openModal({
      title: editing ? 'Edit kategori' : 'Tambah kategori',
      subtitle: editing ? 'Pemilik kategori tidak dapat dipindahkan.' : 'Pilih akun pemilik kategori.',
      submitLabel: editing ? 'Simpan perubahan' : 'Tambah kategori',
      bodyHTML: `
        <div class="form-grid">
          <div class="field span-2"><label>Pemilik</label>
            <select class="select" name="userId" ${editing ? 'disabled' : ''}>
              ${optionsHTML(state.options.users, cat ? cat.userId : '', (u) => u.username + (u.isAdmin ? ' (admin)' : u.isDemo ? ' (demo)' : ''))}
            </select>
            ${editing ? `<input type="hidden" name="userIdHidden" value="${esc(cat.userId)}">` : ''}
          </div>
          <div class="field"><label>Nama</label><input class="input" name="name" value="${esc(cat ? cat.name : '')}" required></div>
          <div class="field"><label>Ikon</label><input class="input" name="icon" value="${esc(cat ? cat.icon : 'category')}"></div>
          <div class="field"><label>Warna</label>
            <select class="select" name="color">
              ${[['primary', 'Biru'], ['secondary', 'Koral'], ['success', 'Hijau'], ['warning', 'Kuning']].map(([v, l]) => `<option value="${v}" ${cat && cat.color === v ? 'selected' : ''}>${l}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Kendaraan</label><select class="select" name="vehicleId"><option value="">Tanpa kendaraan</option>${vehicleOptionsForUser(cat ? cat.userId : '', cat ? cat.vehicleId : '')}</select></div>
        </div>`,
      onSubmit: async (formEl) => {
        const userSelect = formEl.querySelector('[name="userId"]');
        const userId = editing ? cat.userId : userSelect.value;
        const payload = {
          userId,
          name: String(formEl.elements.name.value || '').trim(),
          icon: String(formEl.elements.icon.value || '').trim() || 'category',
          color: String(formEl.elements.color.value || 'primary'),
          vehicleId: String(formEl.elements.vehicleId.value || ''),
        };
        await api(editing ? 'categories/' + cat.id : 'categories', {
          method: editing ? 'PUT' : 'POST',
          body: payload,
        });
        closeModal();
        state.options = null;
        toast(editing ? 'Kategori diperbarui.' : 'Kategori ditambahkan.');
        renderCategories();
      },
    });
    const userSelect = form.querySelector('[name="userId"]');
    if (userSelect && !editing) {
      userSelect.addEventListener('change', () => refreshVehicleSelect(form));
      refreshVehicleSelect(form);
    }
  }

  async function renderCategories() {
    setLoading();
    try {
      const [options, data] = await Promise.all([
        loadOptions(),
        api('categories', { query: { q: categoryState.q, userId: categoryState.userId, page: categoryState.page } }),
      ]);
      setView(`
        <div class="section-head">
          <div><h2>Kategori</h2><p>Kelola kategori seluruh akun.</p></div>
          <button type="button" class="btn btn-primary" data-add>+ Tambah kategori</button>
        </div>
        <form class="toolbar" data-filter-form>
          <div class="field grow"><label>Cari kategori / pemilik</label><input class="input" name="q" value="${esc(categoryState.q)}" placeholder="Cari kategori…"></div>
          <div class="field"><label>Pemilik</label><select class="select" name="userId"><option value="">Semua akun</option>${optionsHTML(options.users, categoryState.userId, (u) => u.username)}</select></div>
          <div class="field" style="justify-content:flex-end"><label>&nbsp;</label><button class="btn btn-ghost" type="submit">Terapkan</button></div>
        </form>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Kategori</th><th>Pemilik</th><th>Warna</th><th>Kendaraan</th><th>Urutan</th><th></th></tr></thead>
            <tbody>
              ${data.items.length ? data.items.map((c) => `
                <tr>
                  <td><span class="cell-title">${esc(c.name)}</span><span class="cell-sub">${esc(c.icon)}</span></td>
                  <td>${esc(c.username)}</td>
                  <td><span class="badge">${esc(c.color)}</span></td>
                  <td>${esc(c.vehicleName || '—')}</td>
                  <td>${esc(c.sortOrder)}</td>
                  <td><div class="actions">
                    <button class="btn btn-ghost btn-sm" data-edit="${esc(c.id)}">Edit</button>
                    <button class="btn btn-danger btn-sm" data-delete="${esc(c.id)}" data-name="${esc(c.name)}">Hapus</button>
                  </div></td>
                </tr>`).join('') : '<tr><td colspan="6"><div class="empty-state">Tidak ada kategori yang cocok.</div></td></tr>'}
            </tbody>
          </table>
        </div>
        ${pagerHTML(data)}`);
      view.querySelector('[data-filter-form]').addEventListener('submit', (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        categoryState.q = String(form.elements.q.value || '').trim();
        categoryState.userId = String(form.elements.userId.value || '');
        categoryState.page = 1;
        renderCategories();
      });
      const add = view.querySelector('[data-add]');
      if (add) add.addEventListener('click', () => openCategoryModal(null));
      view.querySelectorAll('[data-edit]').forEach((btn) => {
        const cat = data.items.find((c) => String(c.id) === btn.dataset.edit);
        if (cat) btn.addEventListener('click', () => openCategoryModal(cat));
      });
      view.querySelectorAll('[data-delete]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!(await confirmAction('Hapus kategori?', 'Kategori ' + btn.dataset.name + ' akan dihapus. Transaksi terkait menjadi tanpa kategori.', 'Hapus kategori'))) return;
          try {
            const cat = data.items.find((item) => String(item.id) === btn.dataset.delete);
            await api('categories/' + btn.dataset.delete, { method: 'DELETE', query: { userId: cat ? cat.userId : '' } });
            state.options = null;
            toast('Kategori dihapus.');
            if (data.items.length === 1 && categoryState.page > 1) categoryState.page -= 1;
            renderCategories();
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      });
      bindPager(categoryState, renderCategories);
    } catch (err) {
      setView('<div class="card"><p class="error-text">' + esc(err.message) + '</p></div>');
    }
  }

  function categoryOptionsForUser(userId, selectedId) {
    const options = state.options || { categories: [] };
    return optionsHTML(
      options.categories.filter((c) => String(c.userId) === String(userId)),
      selectedId,
      (c) => c.name
    );
  }

  function refreshTransactionCategory(form, selectedId = '') {
    const userSelect = form.querySelector('[name="userId"]');
    const typeSelect = form.querySelector('[name="type"]');
    const categorySelect = form.querySelector('[name="categoryId"]');
    const categoryField = form.querySelector('[data-category-field]');
    if (!userSelect || !typeSelect || !categorySelect) return;
    categorySelect.innerHTML = '<option value="">Pilih kategori</option>' + categoryOptionsForUser(userSelect.value, selectedId);
    if (categoryField) categoryField.style.display = typeSelect.value === 'expense' ? '' : 'none';
  }

  function refreshTransactionVehicle(form, selectedId = '') {
    const userSelect = form.querySelector('[name="userId"]');
    const vehicleSelect = form.querySelector('[name="vehicleId"]');
    if (!userSelect || !vehicleSelect) return;
    const keep = selectedId || vehicleSelect.value;
    vehicleSelect.innerHTML = '<option value="">Tanpa kendaraan</option>' + vehicleOptionsForUser(userSelect.value, keep);
  }

  async function openTransactionModal(tx) {
    await loadOptions();
    const editing = Boolean(tx);
    const form = openModal({
      title: editing ? 'Edit transaksi' : 'Tambah transaksi',
      subtitle: 'Gunakan nominal positif; jenis menentukan pemasukan atau pengeluaran.',
      wide: true,
      submitLabel: editing ? 'Simpan perubahan' : 'Tambah transaksi',
      bodyHTML: `
        <div class="form-grid">
          <div class="field"><label>Pemilik</label>
            <select class="select" name="userId" ${editing ? 'disabled' : ''}>
              ${optionsHTML(state.options.users, tx ? tx.userId : '', (u) => u.username)}
            </select>
            ${editing ? `<input type="hidden" name="userIdHidden" value="${esc(tx.userId)}">` : ''}
          </div>
          <div class="field"><label>Jenis</label><select class="select" name="type"><option value="expense" ${!tx || tx.type === 'expense' ? 'selected' : ''}>Pengeluaran</option><option value="income" ${tx && tx.type === 'income' ? 'selected' : ''}>Pemasukan</option></select></div>
          <div class="field"><label>Nominal (Rp)</label><input class="input" name="amount" type="number" min="1" step="1" value="${esc(tx ? tx.amount : '')}" required></div>
          <div class="field"><label>Tanggal</label><input class="input" name="date" type="date" value="${esc(tx ? tx.date : localDateISO())}" required></div>
          <div class="field"><label>Waktu</label><input class="input" name="time" type="time" value="${esc(tx ? tx.time : '')}"></div>
          <div class="field" data-category-field><label>Kategori pengeluaran</label><select class="select" name="categoryId"><option value="">Pilih kategori</option></select></div>
          <div class="field"><label>Kendaraan (opsional)</label><select class="select" name="vehicleId"><option value="">Tanpa kendaraan</option></select></div>
          <div class="field span-2"><label>Catatan</label><input class="input" name="note" value="${esc(tx ? tx.note : '')}" maxlength="200"></div>
        </div>`,
      onSubmit: async (formEl) => {
        const userSelect = formEl.querySelector('[name="userId"]');
        const userId = editing ? tx.userId : userSelect.value;
        const type = String(formEl.elements.type.value || 'expense');
        const payload = {
          userId,
          type,
          amount: Number(formEl.elements.amount.value || 0),
          date: String(formEl.elements.date.value || ''),
          time: String(formEl.elements.time.value || ''),
          note: String(formEl.elements.note.value || '').trim(),
          categoryId: type === 'expense' ? String(formEl.elements.categoryId.value || '') : null,
          vehicleId: String(formEl.elements.vehicleId.value || ''),
        };
        await api(editing ? 'transactions/' + tx.id : 'transactions', {
          method: editing ? 'PUT' : 'POST',
          body: payload,
        });
        closeModal();
        state.options = null;
        toast(editing ? 'Transaksi diperbarui.' : 'Transaksi ditambahkan.');
        renderTransactions();
      },
    });
    const userSelect = form.querySelector('[name="userId"]');
    const typeSelect = form.querySelector('[name="type"]');
    refreshTransactionCategory(form, tx ? tx.categoryId : '');
    refreshTransactionVehicle(form, tx ? tx.vehicleId : '');
    if (userSelect && !editing) {
      userSelect.addEventListener('change', () => {
        refreshTransactionCategory(form);
        refreshTransactionVehicle(form);
      });
    }
    typeSelect.addEventListener('change', () => refreshTransactionCategory(form));
  }

  async function renderTransactions() {
    setLoading();
    try {
      const [options, data] = await Promise.all([
        loadOptions(),
        api('transactions', {
          query: {
            q: transactionState.q,
            type: transactionState.type,
            userId: transactionState.userId,
            from: transactionState.from,
            to: transactionState.to,
            page: transactionState.page,
          },
        }),
      ]);
      setView(`
        <div class="section-head">
          <div><h2>Transaksi</h2><p>Cari, filter, dan kelola transaksi seluruh akun.</p></div>
          <button type="button" class="btn btn-primary" data-add>+ Tambah transaksi</button>
        </div>
        <form class="toolbar" data-filter-form>
          <div class="field grow"><label>Cari</label><input class="input" name="q" value="${esc(transactionState.q)}" placeholder="Catatan, kategori, pemilik…"></div>
          <div class="field"><label>Jenis</label><select class="select" name="type"><option value="">Semua</option><option value="expense" ${transactionState.type === 'expense' ? 'selected' : ''}>Pengeluaran</option><option value="income" ${transactionState.type === 'income' ? 'selected' : ''}>Pemasukan</option></select></div>
          <div class="field"><label>Pemilik</label><select class="select" name="userId"><option value="">Semua akun</option>${optionsHTML(options.users, transactionState.userId, (u) => u.username)}</select></div>
          <div class="field"><label>Dari</label><input class="input" name="from" type="date" value="${esc(transactionState.from)}"></div>
          <div class="field"><label>Sampai</label><input class="input" name="to" type="date" value="${esc(transactionState.to)}"></div>
          <div class="field" style="justify-content:flex-end"><label>&nbsp;</label><button class="btn btn-ghost" type="submit">Terapkan</button></div>
        </form>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Tanggal</th><th>Pemilik</th><th>Jenis</th><th>Kategori</th><th>Catatan</th><th>Nominal</th><th></th></tr></thead>
            <tbody>
              ${data.items.length ? data.items.map((t) => `
                <tr>
                  <td><span class="cell-title">${formatDate(t.date)}</span><span class="cell-sub">${esc(t.time || '—')}</span></td>
                  <td>${esc(t.username)}</td>
                  <td>${typeBadge(t.type)}</td>
                  <td>${esc(t.categoryName || '—')}</td>
                  <td><span class="cell-title">${esc(t.note || '—')}</span>${t.vehicleName ? `<span class="cell-sub">${esc(t.vehicleName)}</span>` : ''}</td>
                  <td>${money(t.amount)}</td>
                  <td><div class="actions">
                    <button class="btn btn-ghost btn-sm" data-edit="${esc(t.id)}">Edit</button>
                    <button class="btn btn-danger btn-sm" data-delete="${esc(t.id)}">Hapus</button>
                  </div></td>
                </tr>`).join('') : '<tr><td colspan="7"><div class="empty-state">Tidak ada transaksi yang cocok.</div></td></tr>'}
            </tbody>
          </table>
        </div>
        ${pagerHTML(data)}`);
      view.querySelector('[data-filter-form]').addEventListener('submit', (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        transactionState.q = String(form.elements.q.value || '').trim();
        transactionState.type = String(form.elements.type.value || '');
        transactionState.userId = String(form.elements.userId.value || '');
        transactionState.from = String(form.elements.from.value || '');
        transactionState.to = String(form.elements.to.value || '');
        transactionState.page = 1;
        renderTransactions();
      });
      const add = view.querySelector('[data-add]');
      if (add) add.addEventListener('click', () => openTransactionModal(null));
      view.querySelectorAll('[data-edit]').forEach((btn) => {
        const tx = data.items.find((t) => String(t.id) === btn.dataset.edit);
        if (tx) btn.addEventListener('click', () => openTransactionModal(tx));
      });
      view.querySelectorAll('[data-delete]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!(await confirmAction('Hapus transaksi?', 'Transaksi ini akan dihapus permanen.', 'Hapus transaksi'))) return;
          try {
            const tx = data.items.find((item) => String(item.id) === btn.dataset.delete);
            await api('transactions/' + btn.dataset.delete, { method: 'DELETE', query: { userId: tx ? tx.userId : '' } });
            state.options = null;
            toast('Transaksi dihapus.');
            if (data.items.length === 1 && transactionState.page > 1) transactionState.page -= 1;
            renderTransactions();
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      });
      bindPager(transactionState, renderTransactions);
    } catch (err) {
      setView('<div class="card"><p class="error-text">' + esc(err.message) + '</p></div>');
    }
  }

  async function openVehicleModal(vehicle) {
    await loadOptions();
    const editing = Boolean(vehicle);
    openModal({
      title: editing ? 'Edit kendaraan' : 'Tambah kendaraan',
      subtitle: editing ? 'Pemilik kendaraan tidak dapat dipindahkan.' : 'Pilih akun pemilik kendaraan.',
      wide: true,
      submitLabel: editing ? 'Simpan perubahan' : 'Tambah kendaraan',
      bodyHTML: `
        <div class="form-grid">
          <div class="field span-2"><label>Pemilik</label>
            <select class="select" name="userId" ${editing ? 'disabled' : ''}>
              ${optionsHTML(state.options.users, vehicle ? vehicle.userId : '', (u) => u.username)}
            </select>
            ${editing ? `<input type="hidden" name="userIdHidden" value="${esc(vehicle.userId)}">` : ''}
          </div>
          <div class="field"><label>Nama</label><input class="input" name="name" value="${esc(vehicle ? vehicle.name : '')}" required></div>
          <div class="field"><label>Jenis</label><select class="select" name="kind">
            ${[['car', 'Mobil'], ['motorcycle', 'Motor'], ['other', 'Lainnya']].map(([v, l]) => `<option value="${v}" ${vehicle && vehicle.kind === v ? 'selected' : ''}>${l}</option>`).join('')}
          </select></div>
          <div class="field"><label>Pelat</label><input class="input" name="plate" value="${esc(vehicle ? vehicle.plate : '')}"></div>
          <div class="field"><label>Bahan bakar</label><select class="select" name="fuelType">
            ${[['gasoline', 'Bensin'], ['diesel', 'Diesel'], ['electric', 'Listrik'], ['hybrid', 'Hybrid'], ['other', 'Lainnya']].map(([v, l]) => `<option value="${v}" ${vehicle && vehicle.fuelType === v ? 'selected' : ''}>${l}</option>`).join('')}
          </select></div>
          <div class="field"><label>Kapasitas tangki (L)</label><input class="input" name="tankSize" type="number" min="0" step="0.01" value="${esc(vehicle ? vehicle.tankSize : 0)}"></div>
          <div class="field"><label>Odometer awal (km)</label><input class="input" name="odometerStart" type="number" min="0" step="1" value="${esc(vehicle ? vehicle.odometerStart : 0)}"></div>
          <div class="field"><label>Interval oli (km)</label><input class="input" name="oilIntervalKm" type="number" min="0" step="1" value="${esc(vehicle ? vehicle.oilIntervalKm : 5000)}"></div>
          <div class="field"><label>Interval oli (bulan)</label><input class="input" name="oilIntervalMonths" type="number" min="0" step="1" value="${esc(vehicle ? vehicle.oilIntervalMonths : 6)}"></div>
        </div>`,
      onSubmit: async (form) => {
        const userSelect = form.querySelector('[name="userId"]');
        const payload = {
          userId: editing ? vehicle.userId : userSelect.value,
          name: String(form.elements.name.value || '').trim(),
          kind: String(form.elements.kind.value || 'car'),
          plate: String(form.elements.plate.value || '').trim(),
          fuelType: String(form.elements.fuelType.value || 'gasoline'),
          tankSize: Number(form.elements.tankSize.value || 0),
          odometerStart: Number(form.elements.odometerStart.value || 0),
          oilIntervalKm: Number(form.elements.oilIntervalKm.value || 0),
          oilIntervalMonths: Number(form.elements.oilIntervalMonths.value || 0),
        };
        await api(editing ? 'vehicles/' + vehicle.id : 'vehicles', {
          method: editing ? 'PUT' : 'POST',
          body: payload,
        });
        closeModal();
        state.options = null;
        toast(editing ? 'Kendaraan diperbarui.' : 'Kendaraan ditambahkan.');
        renderVehicles();
      },
    });
  }

  async function renderVehicles() {
    setLoading();
    try {
      const [options, data] = await Promise.all([
        loadOptions(),
        api('vehicles', { query: { q: vehicleState.q, userId: vehicleState.userId, page: vehicleState.page } }),
      ]);
      setView(`
        <div class="section-head">
          <div><h2>Kendaraan</h2><p>Kelola kendaraan seluruh akun.</p></div>
          <button type="button" class="btn btn-primary" data-add>+ Tambah kendaraan</button>
        </div>
        <form class="toolbar" data-filter-form>
          <div class="field grow"><label>Cari kendaraan / pemilik</label><input class="input" name="q" value="${esc(vehicleState.q)}" placeholder="Nama, pelat, pemilik…"></div>
          <div class="field"><label>Pemilik</label><select class="select" name="userId"><option value="">Semua akun</option>${optionsHTML(options.users, vehicleState.userId, (u) => u.username)}</select></div>
          <div class="field" style="justify-content:flex-end"><label>&nbsp;</label><button class="btn btn-ghost" type="submit">Terapkan</button></div>
        </form>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Kendaraan</th><th>Pemilik</th><th>Jenis</th><th>Bahan bakar</th><th>Odometer</th><th>Transaksi</th><th></th></tr></thead>
            <tbody>
              ${data.items.length ? data.items.map((v) => `
                <tr>
                  <td><span class="cell-title">${esc(v.name)}</span><span class="cell-sub">${esc(v.plate || 'Tanpa pelat')}</span></td>
                  <td>${esc(v.username)}</td>
                  <td>${esc(v.kind)}</td>
                  <td>${esc(v.fuelType)}</td>
                  <td>${esc(v.odometerStart)} km</td>
                  <td>${esc(v.transactionCount)}</td>
                  <td><div class="actions">
                    <button class="btn btn-ghost btn-sm" data-edit="${esc(v.id)}">Edit</button>
                    <button class="btn btn-danger btn-sm" data-delete="${esc(v.id)}" data-name="${esc(v.name)}">Hapus</button>
                  </div></td>
                </tr>`).join('') : '<tr><td colspan="7"><div class="empty-state">Tidak ada kendaraan yang cocok.</div></td></tr>'}
            </tbody>
          </table>
        </div>
        ${pagerHTML(data)}`);
      view.querySelector('[data-filter-form]').addEventListener('submit', (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        vehicleState.q = String(form.elements.q.value || '').trim();
        vehicleState.userId = String(form.elements.userId.value || '');
        vehicleState.page = 1;
        renderVehicles();
      });
      const add = view.querySelector('[data-add]');
      if (add) add.addEventListener('click', () => openVehicleModal(null));
      view.querySelectorAll('[data-edit]').forEach((btn) => {
        const vehicle = data.items.find((v) => String(v.id) === btn.dataset.edit);
        if (vehicle) btn.addEventListener('click', () => openVehicleModal(vehicle));
      });
      view.querySelectorAll('[data-delete]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!(await confirmAction('Hapus kendaraan?', 'Kendaraan ' + btn.dataset.name + ' akan dihapus. Transaksi tetap tersimpan tanpa tautan kendaraan.', 'Hapus kendaraan'))) return;
          try {
            const vehicle = data.items.find((item) => String(item.id) === btn.dataset.delete);
            await api('vehicles/' + btn.dataset.delete, { method: 'DELETE', query: { userId: vehicle ? vehicle.userId : '' } });
            state.options = null;
            toast('Kendaraan dihapus.');
            if (data.items.length === 1 && vehicleState.page > 1) vehicleState.page -= 1;
            renderVehicles();
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      });
      bindPager(vehicleState, renderVehicles);
    } catch (err) {
      setView('<div class="card"><p class="error-text">' + esc(err.message) + '</p></div>');
    }
  }

  function refreshBudgetCategory(form, selectedId = '') {
    const userSelect = form.querySelector('[name="userId"]');
    const categorySelect = form.querySelector('[name="categoryId"]');
    if (!userSelect || !categorySelect) return;
    categorySelect.innerHTML = '<option value="">Pilih kategori</option>' + categoryOptionsForUser(userSelect.value, selectedId);
  }

  async function openBudgetModal(budget) {
    await loadOptions();
    const editing = Boolean(budget);
    const form = openModal({
      title: editing ? 'Edit anggaran' : 'Tambah anggaran',
      subtitle: editing ? 'Hanya nominal yang dapat diubah.' : 'Pilih akun, kategori, dan bulan anggaran.',
      submitLabel: editing ? 'Simpan nominal' : 'Tambah anggaran',
      bodyHTML: `
        <div class="form-grid">
          <div class="field"><label>Pemilik</label>
            <select class="select" name="userId" ${editing ? 'disabled' : ''}>${optionsHTML(state.options.users, budget ? budget.userId : '', (u) => u.username)}</select>
          </div>
          <div class="field"><label>Bulan</label><input class="input" name="month" type="month" value="${esc(budget ? budget.month : localMonthISO())}" ${editing ? 'disabled' : ''} required></div>
          <div class="field span-2"><label>Kategori</label><select class="select" name="categoryId" ${editing ? 'disabled' : ''}><option value="">Pilih kategori</option></select></div>
          <div class="field span-2"><label>Nominal (Rp)</label><input class="input" name="amount" type="number" min="0" step="1" value="${esc(budget ? budget.amount : '')}" required></div>
        </div>`,
      onSubmit: async (formEl) => {
        if (editing) {
          await api('budgets/' + budget.id, {
            method: 'PUT',
            query: { userId: budget.userId },
            body: { amount: Number(formEl.elements.amount.value || 0) },
          });
        } else {
          await api('budgets', {
            method: 'POST',
            body: {
              userId: formEl.elements.userId.value,
              categoryId: formEl.elements.categoryId.value,
              month: formEl.elements.month.value,
              amount: Number(formEl.elements.amount.value || 0),
            },
          });
        }
        closeModal();
        state.options = null;
        toast(editing ? 'Anggaran diperbarui.' : 'Anggaran ditambahkan.');
        renderBudgets();
      },
    });
    refreshBudgetCategory(form, budget ? budget.categoryId : '');
    const userSelect = form.querySelector('[name="userId"]');
    if (userSelect && !editing) userSelect.addEventListener('change', () => refreshBudgetCategory(form));
  }

  async function renderBudgets() {
    setLoading();
    try {
      const [options, data] = await Promise.all([
        loadOptions(),
        api('budgets', { query: { userId: budgetState.userId, month: budgetState.month, page: budgetState.page } }),
      ]);
      setView(`
        <div class="section-head">
          <div><h2>Anggaran</h2><p>Pantau dan kelola anggaran kategori seluruh akun.</p></div>
          <button type="button" class="btn btn-primary" data-add>+ Tambah anggaran</button>
        </div>
        <form class="toolbar" data-filter-form>
          <div class="field"><label>Pemilik</label><select class="select" name="userId"><option value="">Semua akun</option>${optionsHTML(options.users, budgetState.userId, (u) => u.username)}</select></div>
          <div class="field"><label>Bulan</label><input class="input" name="month" type="month" value="${esc(budgetState.month)}"></div>
          <div class="field" style="justify-content:flex-end"><label>&nbsp;</label><button class="btn btn-ghost" type="submit">Terapkan</button></div>
        </form>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Bulan</th><th>Pemilik</th><th>Kategori</th><th>Nominal</th><th></th></tr></thead>
            <tbody>
              ${data.items.length ? data.items.map((b) => `
                <tr>
                  <td>${esc(b.month)}</td>
                  <td>${esc(b.username)}</td>
                  <td>${esc(b.categoryName)}</td>
                  <td>${money(b.amount)}</td>
                  <td><div class="actions">
                    <button class="btn btn-ghost btn-sm" data-edit="${esc(b.id)}">Edit</button>
                    <button class="btn btn-danger btn-sm" data-delete="${esc(b.id)}">Hapus</button>
                  </div></td>
                </tr>`).join('') : '<tr><td colspan="5"><div class="empty-state">Tidak ada anggaran yang cocok.</div></td></tr>'}
            </tbody>
          </table>
        </div>
        ${pagerHTML(data)}`);
      view.querySelector('[data-filter-form]').addEventListener('submit', (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        budgetState.userId = String(form.elements.userId.value || '');
        budgetState.month = String(form.elements.month.value || '');
        budgetState.page = 1;
        renderBudgets();
      });
      const add = view.querySelector('[data-add]');
      if (add) add.addEventListener('click', () => openBudgetModal(null));
      view.querySelectorAll('[data-edit]').forEach((btn) => {
        const budget = data.items.find((b) => String(b.id) === btn.dataset.edit);
        if (budget) btn.addEventListener('click', () => openBudgetModal(budget));
      });
      view.querySelectorAll('[data-delete]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!(await confirmAction('Hapus anggaran?', 'Anggaran ini akan dihapus permanen.', 'Hapus anggaran'))) return;
          try {
            const budget = data.items.find((item) => String(item.id) === btn.dataset.delete);
            await api('budgets/' + btn.dataset.delete, { method: 'DELETE', query: { userId: budget ? budget.userId : '' } });
            state.options = null;
            toast('Anggaran dihapus.');
            if (data.items.length === 1 && budgetState.page > 1) budgetState.page -= 1;
            renderBudgets();
          } catch (err) {
            toast(err.message, 'error');
          }
        });
      });
      bindPager(budgetState, renderBudgets);
    } catch (err) {
      setView('<div class="card"><p class="error-text">' + esc(err.message) + '</p></div>');
    }
  }

  const settingsOrderLabels = {
    budgetPeriod: ['Periode anggaran', 'Tanggal mulai siklus dan pratinjau periode.'],
    features: ['Fitur', 'Aktifkan atau nonaktifkan anggaran, kendaraan, dan waktu transaksi.'],
    appearance: ['Tampilan', 'Pilihan tema terang, gelap, dan Catppuccin.'],
    addButton: ['Tombol tambah transaksi', 'Posisi tombol tambah transaksi.'],
    language: ['Bahasa', 'Bahasa antarmuka pengguna.'],
    csv: ['Ekspor & impor CSV', 'Cadangan dan pemulihan seluruh transaksi.'],
    session: ['Sesi', 'Tombol logout dari akun.'],
    categories: ['Kategori', 'Kelola kategori pengeluaran.'],
    quickAmounts: ['Nominal cepat', 'Kelola nominal cepat transaksi.'],
  };
  const settingsOrderKeys = Object.keys(settingsOrderLabels);

  function normalizeSettingsOrder(value) {
    const result = [];
    (Array.isArray(value) ? value : []).forEach((key) => {
      if (settingsOrderLabels[key] && !result.includes(key)) result.push(key);
    });
    settingsOrderKeys.forEach((key) => {
      if (!result.includes(key)) result.push(key);
    });
    return result;
  }

  async function renderSettings() {
    setLoading();
    try {
      const data = await api('settings');
      let order = normalizeSettingsOrder(data.settingsOrder);
      const defaultOrder = normalizeSettingsOrder(data.defaultOrder);
      const enabled = Boolean(data.settingsOrderEnabled);

      setView(`
        <div class="section-head">
          <div><h2>Urutan menu pengaturan</h2><p>Atur urutan kartu halaman Pengaturan sebagai default global. Toggle di bawah berlaku untuk semua akun, termasuk akun baru.</p></div>
        </div>
        <section class="card" style="margin-bottom:16px">
          <label class="check-row"><input type="checkbox" data-settings-enabled ${enabled ? 'checked' : ''}> Aktifkan urutan menu Pengaturan untuk semua akun</label>
          <p class="form-note">Jika nonaktif, semua akun mengikuti urutan default admin dan tidak dapat mengubah urutan sendiri.</p>
        </section>
        <section class="card">
          <div id="admin-settings-order-list" class="list"></div>
          <div class="actions" style="margin-top:18px">
            <button type="button" class="btn btn-ghost" data-settings-reset>Kembalikan default</button>
            <button type="button" class="btn btn-primary" data-settings-save>Simpan pengaturan</button>
          </div>
        </section>`);

      const list = view.querySelector('#admin-settings-order-list');
      const save = view.querySelector('[data-settings-save]');
      const enabledInput = view.querySelector('[data-settings-enabled]');
      const paint = () => {
        list.innerHTML = order.map((key, index) => {
          const [label, description] = settingsOrderLabels[key];
          return `
            <div class="list-row">
              <div><strong>${esc(index + 1)}. ${esc(label)}</strong><small>${esc(description)}</small></div>
              <div class="actions">
                <button type="button" class="btn btn-ghost btn-sm" data-order-up="${key}" ${index === 0 ? 'disabled' : ''} aria-label="Naikkan ${esc(label)}">↑</button>
                <button type="button" class="btn btn-ghost btn-sm" data-order-down="${key}" ${index === order.length - 1 ? 'disabled' : ''} aria-label="Turunkan ${esc(label)}">↓</button>
              </div>
            </div>`;
        }).join('');
      };
      paint();

      list.addEventListener('click', (event) => {
        const up = event.target.closest('[data-order-up]');
        const down = event.target.closest('[data-order-down]');
        const button = up || down;
        if (!button || button.disabled) return;
        const key = up ? button.dataset.orderUp : button.dataset.orderDown;
        const index = order.indexOf(key);
        const nextIndex = index + (up ? -1 : 1);
        if (index < 0 || nextIndex < 0 || nextIndex >= order.length) return;
        [order[index], order[nextIndex]] = [order[nextIndex], order[index]];
        paint();
      });

      view.querySelector('[data-settings-reset]').addEventListener('click', () => {
        order = defaultOrder.slice();
        paint();
      });

      save.addEventListener('click', async () => {
        save.disabled = true;
        try {
          const next = await api('settings', { method: 'PUT', body: { settingsOrder: order, settingsOrderEnabled: enabledInput.checked } });
          order = normalizeSettingsOrder(next.settingsOrder);
          enabledInput.checked = Boolean(next.settingsOrderEnabled);
          paint();
          toast('Pengaturan urutan menu disimpan.');
        } catch (err) {
          toast(err.message, 'error');
        } finally {
          save.disabled = false;
        }
      });
    } catch (err) {
      setView('<div class="card"><p class="error-text">' + esc(err.message) + '</p></div>');
    }
  }

  const pageRenderers = {
    dashboard: renderDashboard,
    accounts: renderAccounts,
    categories: renderCategories,
    transactions: renderTransactions,
    vehicles: renderVehicles,
    budgets: renderBudgets,
    settings: renderSettings,
  };

  function navigate(page, push = true) {
    const target = pageRenderers[page] ? page : 'dashboard';
    if (push) history.pushState({ page: target }, '', ADMIN_BASE + '/' + target);
    updateNav(target);
    closeSidebar();
    pageRenderers[target]();
  }

  function setupLogin() {
    const form = document.getElementById('admin-login-form');
    const errorEl = document.getElementById('admin-login-error');
    const submit = document.getElementById('admin-login-submit');
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      errorEl.classList.remove('show');
      submit.disabled = true;
      try {
        const username = String(form.elements.username.value || '').trim();
        const password = String(form.elements.password.value || '');
        await api('auth/login', { method: 'POST', body: { username, password } });
        window.location.href = ADMIN_URL;
      } catch (err) {
        errorEl.textContent = err.message;
        errorEl.classList.add('show');
        submit.disabled = false;
      }
    });
  }

  function setupSetup() {
    const form = document.getElementById('admin-setup-form');
    const errorEl = document.getElementById('admin-setup-error');
    const submit = document.getElementById('admin-setup-submit');
    if (!form || !errorEl || !submit) return;
    function showError(message) {
      errorEl.textContent = message;
      errorEl.classList.add('show');
    }
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      errorEl.classList.remove('show');
      const username = String(form.elements.username.value || '').trim();
      const password = String(form.elements.password.value || '');
      const confirmPassword = String(form.elements.confirmPassword.value || '');
      if (!/^[A-Za-z0-9._-]{3,30}$/.test(username)) {
        showError('Username 3–30 karakter, hanya huruf, angka, titik, garis bawah, atau strip.');
        return;
      }
      if (password.length < 6) {
        showError('Kata sandi minimal 6 karakter.');
        return;
      }
      if (password !== confirmPassword) {
        showError('Konfirmasi kata sandi tidak sesuai.');
        return;
      }
      const original = submit.textContent;
      submit.disabled = true;
      submit.textContent = 'Membuat akun…';
      try {
        await api('auth/setup', { method: 'POST', body: { username, password, confirmPassword } });
        window.location.href = ADMIN_URL;
      } catch (err) {
        showError(err.message);
        submit.disabled = false;
        submit.textContent = original;
      }
    });
  }

  function setupApp() {
    document.querySelectorAll('[data-nav]').forEach((link) => {
      link.addEventListener('click', (event) => {
        event.preventDefault();
        navigate(link.dataset.nav);
      });
    });
    const menuToggle = document.getElementById('menu-toggle');
    if (menuToggle) {
      menuToggle.addEventListener('click', () => {
        if (!sidebar) return;
        sidebar.classList.toggle('open');
        if (backdrop) backdrop.classList.toggle('show', sidebar.classList.contains('open'));
      });
    }
    if (backdrop) {
      backdrop.addEventListener('click', closeSidebar);
    }
    const logout = document.getElementById('admin-logout');
    if (logout) {
      logout.addEventListener('click', async () => {
        if (!(await confirmAction('Keluar dari admin?', 'Sesi admin di perangkat ini akan diakhiri.', 'Keluar'))) return;
        try {
          await api('auth/logout', { method: 'POST' });
        } catch (err) {
          // ignore
        }
        window.location.href = LOGIN_URL;
      });
    }
    window.addEventListener('popstate', () => navigate(currentPathPage(), false));
    navigate(currentPathPage(), false);
  }

  if (pageMode === 'setup') {
    setupSetup();
  } else if (pageMode === 'login') {
    setupLogin();
  } else {
    setupApp();
  }
})();
