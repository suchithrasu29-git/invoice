// src/utils/format.js

export const formatCurrency = (amount, currency = 'USD') => {
  const num = parseFloat(amount) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(num);
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

export const formatDateInput = (dateStr) => {
  if (!dateStr) return '';
  return dateStr.substring(0, 10);
};

export const todayISO = () => new Date().toISOString().split('T')[0];

export const addDaysISO = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

export const statusLabel = (status) => {
  const map = {
    draft:     'Draft',
    sent:      'Sent',
    paid:      'Paid',
    overdue:   'Overdue',
    cancelled: 'Cancelled',
  };
  return map[status] || status;
};

export const statusClass = (status) => {
  const map = {
    draft:     'badge-draft',
    sent:      'badge-sent',
    paid:      'badge-paid',
    overdue:   'badge-overdue',
    cancelled: 'badge-cancelled',
  };
  return map[status] || 'badge-draft';
};

export const generateInvoiceNumber = (count) => {
  return `INV-${String(count + 1).padStart(4, '0')}`;
};
