const api = (() => {
  const API_BASE = 'api/index.php';

  function buildUrl(path) {
    const queryIndex = path.indexOf('?');
    const routePart = queryIndex === -1 ? path : path.slice(0, queryIndex);
    const queryPart = queryIndex === -1 ? '' : path.slice(queryIndex + 1);
    const route = routePart.replace(/^\/?api\/?/, '').replace(/^\/+/, '');
    const params = new URLSearchParams(queryPart);
    params.set('r', route);
    return `${API_BASE}?${params.toString()}`;
  }

  async function request(path, options = {}) {
    const opts = { credentials: 'same-origin', ...options };
    const headers = { ...(options.headers || {}) };
    if (opts.body !== undefined && !(opts.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      if (typeof opts.body !== 'string') opts.body = JSON.stringify(opts.body);
    }
    opts.headers = headers;

    let res;
    try {
      res = await fetch(buildUrl(path), opts);
    } catch {
      const err = new Error('Tidak dapat terhubung ke server. Periksa koneksi Anda.');
      err.status = 0;
      throw err;
    }

    let data = null;
    const text = await res.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }
    }

    if (!res.ok) {
      const err = new Error((data && data.error) || `Permintaan gagal (${res.status}).`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  return {
    request,
    me: () => request('/api/auth/me'),
    demo: () => request('/api/auth/demo', { method: 'POST' }),
    login: (username, password) =>
      request('/api/auth/login', { method: 'POST', body: { username, password } }),
    register: (username, password) =>
      request('/api/auth/register', { method: 'POST', body: { username, password } }),
    logout: () => request('/api/auth/logout', { method: 'POST' }),

    summary: (month) => request(`/api/summary${month ? `?month=${encodeURIComponent(month)}` : ''}`),
    settings: () => request('/api/settings'),
    updateSettings: (payload) => request('/api/settings', { method: 'PUT', body: payload }),
    monthlyStats: (month, months) => {
      const qs = new URLSearchParams();
      if (month) qs.set('month', month);
      if (months) qs.set('months', String(months));
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      return request(`/api/stats/monthly${suffix}`);
    },
    transactions: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') qs.set(key, value);
      });
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      return request(`/api/transactions${suffix}`);
    },
    createTransaction: (payload) => request('/api/transactions', { method: 'POST', body: payload }),
    updateTransaction: (id, payload) => request(`/api/transactions/${id}`, { method: 'PUT', body: payload }),
    deleteTransaction: (id) => request(`/api/transactions/${id}`, { method: 'DELETE' }),
    exportTransactions: () => request('/api/transactions/export'),
    importTransactions: (csv) => request('/api/transactions/import', { method: 'POST', body: { csv } }),

    categories: () => request('/api/categories'),
    createCategory: (payload) => request('/api/categories', { method: 'POST', body: payload }),
    updateCategory: (id, payload) => request(`/api/categories/${id}`, { method: 'PUT', body: payload }),
    deleteCategory: (id) => request(`/api/categories/${id}`, { method: 'DELETE' }),

    budgets: (month) => request(`/api/budgets${month ? `?month=${encodeURIComponent(month)}` : ''}`),
    setBudget: (payload) => request('/api/budgets', { method: 'PUT', body: payload }),

    vehicles: () => request('/api/vehicles'),
    vehicle: (id) => request(`/api/vehicles/${id}`),
    createVehicle: (payload) => request('/api/vehicles', { method: 'POST', body: payload }),
    updateVehicle: (id, payload) => request(`/api/vehicles/${id}`, { method: 'PUT', body: payload }),
    deleteVehicle: (id) => request(`/api/vehicles/${id}`, { method: 'DELETE' }),
    createVehicleExpense: (id, payload) => request(`/api/vehicles/${id}/expenses`, { method: 'POST', body: payload }),
    updateVehicleExpense: (id, expenseId, payload) =>
      request(`/api/vehicles/${id}/expenses/${expenseId}`, { method: 'PUT', body: payload }),
  };
})();
