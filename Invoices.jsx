// src/pages/Invoices.jsx
import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { invoicesApi } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, statusClass, statusLabel } from '../utils/format';
import Toast from '../components/Toast';
import Modal from '../components/Modal';
import { useToast } from '../hooks/useToast';

const STATUSES = ['', 'draft', 'sent', 'paid', 'overdue', 'cancelled'];

export default function Invoices() {
  const { user }              = useAuth();
  const navigate              = useNavigate();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus]   = useState('');
  const [search, setSearch]   = useState('');
  const [deleteId, setDeleteId] = useState(null);
  const { toast, showToast, hideToast } = useToast();

  const load = useCallback(() => {
    setLoading(true);
    const params = {};
    if (status) params.status = status;
    if (search) params.search = search;
    invoicesApi.list(params)
      .then(res => setInvoices(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [status, search]);

  useEffect(() => { load(); }, [load]);

  const confirmDelete = async () => {
    try {
      await invoicesApi.delete(deleteId);
      showToast('Invoice deleted.', 'success');
      setDeleteId(null);
      load();
    } catch (err) {
      showToast(err.message, 'error');
      setDeleteId(null);
    }
  };

  const currency = user?.currency || 'USD';

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6 fade-in">
      {toast && <Toast {...toast} onClose={hideToast} />}

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Invoices</h1>
          <p className="text-slate-500 text-sm">{invoices.length} invoice{invoices.length !== 1 ? 's' : ''}</p>
        </div>
        <Link to="/invoices/new" className="btn-primary">+ New Invoice</Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input type="text" placeholder="Search invoices or clients…" value={search}
          onChange={e => setSearch(e.target.value)} className="input max-w-xs" />
        <div className="flex flex-wrap gap-2">
          {STATUSES.map(s => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                status === s
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-primary-300'
              }`}
            >
              {s ? statusLabel(s) : 'All'}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="py-20 flex justify-center">
            <div className="w-7 h-7 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
          </div>
        ) : invoices.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <p className="text-4xl mb-3">🧾</p>
            <p className="font-medium">No invoices found</p>
            <p className="text-sm mt-1">
              <Link to="/invoices/new" className="text-primary-600 hover:underline">Create your first invoice</Link>
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['Invoice #', 'Client', 'Issued', 'Due', 'Total', 'Paid', 'Status', 'Actions'].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map(inv => (
                  <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3">
                      <Link to={`/invoices/${inv.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                        {inv.invoice_number}
                      </Link>
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-800">{inv.client_name}</p>
                      {inv.client_company && <p className="text-xs text-slate-400">{inv.client_company}</p>}
                    </td>
                    <td className="px-5 py-3 text-slate-500 whitespace-nowrap">{formatDate(inv.issue_date)}</td>
                    <td className={`px-5 py-3 whitespace-nowrap ${inv.status === 'overdue' ? 'text-red-600 font-medium' : 'text-slate-500'}`}>
                      {formatDate(inv.due_date)}
                    </td>
                    <td className="px-5 py-3 font-semibold text-slate-900">{formatCurrency(inv.total, currency)}</td>
                    <td className="px-5 py-3 text-slate-500">{formatCurrency(inv.amount_paid, currency)}</td>
                    <td className="px-5 py-3">
                      <span className={statusClass(inv.status)}>{statusLabel(inv.status)}</span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-1">
                        <Link to={`/invoices/${inv.id}`} className="btn-ghost px-2 py-1 text-xs">View</Link>
                        <button onClick={() => navigate(`/invoices/${inv.id}/edit`)} className="btn-ghost px-2 py-1 text-xs">Edit</button>
                        <button onClick={() => setDeleteId(inv.id)} className="btn-ghost px-2 py-1 text-xs text-red-500 hover:bg-red-50">Del</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete confirm */}
      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Delete Invoice" size="sm">
        <p className="text-slate-600 text-sm mb-5">Are you sure? This will permanently delete the invoice and all associated payments.</p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setDeleteId(null)} className="btn-secondary">Cancel</button>
          <button onClick={confirmDelete} className="btn-danger">Delete</button>
        </div>
      </Modal>
    </div>
  );
}
