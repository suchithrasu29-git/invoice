// src/utils/api.js
import axios from 'axios';

const BASE_URL = process.env.REACT_APP_API_URL || '/api';

const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,      // send session cookies
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// Response interceptor — unwrap data or throw message
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const msg = err.response?.data?.message || err.message || 'Network error';
    return Promise.reject(new Error(msg));
  }
);

// ── Auth ──────────────────────────────────────────────────
export const authApi = {
  register: (data)  => api.post('auth.php?action=register', data),
  login:    (data)  => api.post('auth.php?action=login', data),
  logout:   ()      => api.post('auth.php?action=logout'),
  me:       ()      => api.get('auth.php?action=me'),
  updateProfile: (data) => api.put('auth.php?action=profile', data),
};

// ── Clients ───────────────────────────────────────────────
export const clientsApi = {
  list:   (search = '') => api.get(`clients.php${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  get:    (id)          => api.get(`clients.php?id=${id}`),
  create: (data)        => api.post('clients.php', data),
  update: (id, data)    => api.put(`clients.php?id=${id}`, data),
  delete: (id)          => api.delete(`clients.php?id=${id}`),
};

// ── Invoices ──────────────────────────────────────────────
export const invoicesApi = {
  list:   (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return api.get(`invoices.php${q ? `?${q}` : ''}`);
  },
  get:    (id)          => api.get(`invoices.php?id=${id}`),
  create: (data)        => api.post('invoices.php', data),
  update: (id, data)    => api.put(`invoices.php?id=${id}`, data),
  delete: (id)          => api.delete(`invoices.php?id=${id}`),
};

// ── Payments ──────────────────────────────────────────────
export const paymentsApi = {
  list:   (invoiceId)  => api.get(`payments.php?invoice_id=${invoiceId}`),
  create: (data)       => api.post('payments.php', data),
  delete: (id)         => api.delete(`payments.php?id=${id}`),
};

// ── Dashboard ─────────────────────────────────────────────
export const dashboardApi = {
  stats: () => api.get('dashboard.php'),
};

export default api;
