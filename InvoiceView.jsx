// src/pages/InvoiceView.jsx
import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { invoicesApi, paymentsApi } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, statusClass, statusLabel, todayISO } from '../utils/format';
import Modal from '../components/Modal';
import Toast from '../components/Toast';
import { useToast } from '../hooks/useToast';

export default function InvoiceView() {
  const { id }        = useParams();
  const navigate      = useNavigate();
  const { user }      = useAuth();
  const { toast, showToast, hideToast } = useToast();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [payModal, setPayModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [payForm, setPayForm] = useState({ amount: '', payment_date: todayISO(), method: 'bank_transfer', reference: '', notes: '' });
  const [payBusy, setPayBusy] = useState(false);

  const currency = user?.currency || 'USD';

  const load = useCallback(() => {
    invoicesApi.get(id)
      .then(res => setInvoice(res.data))
      .catch(err => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [id]); // eslint-disable-line

  useEffect(() => { load(); }, [load]);

  const handlePay = (e) => setPayForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submitPayment = async (e) => {
    e.preventDefault();
    setPayBusy(true);
    try {
      await paymentsApi.create({ ...payForm, invoice_id: id });
      showToast('Payment recorded!', 'success');
      setPayModal(false);
      setPayForm({ amount: '', payment_date: todayISO(), method: 'bank_transfer', reference: '', notes: '' });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPayBusy(false);
    }
  };

  const handleDelete = async () => {
    try {
      await invoicesApi.delete(id);
      navigate('/invoices');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return (
    <div className="p-8 flex justify-center">
      <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
    </div>
  );
  if (!invoice) return (
    <div className="p-8 text-center text-slate-500">Invoice not found. <Link to="/invoices" className="text-primary-600">Go back</Link></div>
  );

  const remaining = parseFloat(invoice.total) - parseFloat(invoice.amount_paid);

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto fade-in">
      {toast && <Toast {...toast} onClose={hideToast} />}

      {/* Top bar */}
      <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="btn-ghost px-2 py-1">← Back</button>
          <h1 className="text-xl font-bold text-slate-900 font-mono">{invoice.invoice_number}</h1>
          <span className={statusClass(invoice.status)}>{statusLabel(invoice.status)}</span>
        </div>
        <div className="flex items-center gap-2">
          {invoice.status !== 'paid' && invoice.status !== 'cancelled' && remaining > 0 && (
            <button onClick={() => setPayModal(true)} className="btn-primary">+ Record Payment</button>
          )}
          <Link to={`/invoices/${id}/edit`} className="btn-secondary">Edit</Link>
          <button onClick={() => setDeleteModal(true)} className="btn-ghost text-red-500 hover:bg-red-50">Delete</button>
        </div>
      </div>

      {/* Invoice document */}
      <div className="card p-8 print:shadow-none" id="invoice-doc">
        {/* Header */}
        <div className="flex justify-between items-start gap-6 mb-8">
          <div>
            <div className="w-10 h-10 bg-primary-500 rounded-xl flex items-center justify-center text-white font-black text-sm mb-3">IF</div>
            <h2 className="text-lg font-bold text-slate-900">{user?.business_name}</h2>
            <p className="text-sm text-slate-500 mt-1 whitespace-pre-line">{user?.address}</p>
            <p className="text-sm text-slate-500">{user?.phone}</p>
            <p className="text-sm text-slate-500">{user?.email}</p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-black text-slate-900 font-mono">{invoice.invoice_number}</p>
            <div className="mt-3 space-y-1 text-sm">
              <InfoRow label="Issued" value={formatDate(invoice.issue_date)} />
              <InfoRow label="Due"    value={formatDate(invoice.due_date)} />
            </div>
          </div>
        </div>

        {/* Bill To */}
        <div className="bg-slate-50 rounded-xl p-4 mb-6">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Bill To</p>
          <p className="font-semibold text-slate-900">{invoice.client_name}</p>
          {invoice.client_company && <p className="text-sm text-slate-600">{invoice.client_company}</p>}
          {invoice.client_email   && <p className="text-sm text-slate-500">{invoice.client_email}</p>}
          {invoice.client_phone   && <p className="text-sm text-slate-500">{invoice.client_phone}</p>}
          {invoice.client_address && <p className="text-sm text-slate-500 mt-1">{invoice.client_address}</p>}
        </div>

        {/* Line items */}
        <table className="w-full text-sm mb-6">
          <thead>
            <tr className="border-b-2 border-slate-200">
              <th className="text-left pb-2 font-semibold text-slate-700">Description</th>
              <th className="text-right pb-2 font-semibold text-slate-700 w-16">Qty</th>
              <th className="text-right pb-2 font-semibold text-slate-700 w-28">Unit Price</th>
              <th className="text-right pb-2 font-semibold text-slate-700 w-28">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoice.items.map((item, i) => (
              <tr key={i}>
                <td className="py-2.5 text-slate-700">{item.description}</td>
                <td className="py-2.5 text-right text-slate-500">{item.quantity}</td>
                <td className="py-2.5 text-right text-slate-500">{formatCurrency(item.unit_price, currency)}</td>
                <td className="py-2.5 text-right font-medium text-slate-900">{formatCurrency(item.line_total, currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-64 space-y-2 text-sm border-t border-slate-200 pt-4">
            <TRow label="Subtotal"   value={formatCurrency(invoice.subtotal, currency)} />
            {parseFloat(invoice.discount_amount) > 0 && (
              <TRow label="Discount" value={`-${formatCurrency(invoice.discount_amount, currency)}`} cls="text-emerald-600" />
            )}
            {parseFloat(invoice.tax_rate) > 0 && (
              <TRow label={`Tax (${invoice.tax_rate}%)`} value={formatCurrency(invoice.tax_amount, currency)} />
            )}
            <div className="border-t-2 border-slate-900 pt-2 mt-2">
              <TRow label="Total" value={formatCurrency(invoice.total, currency)} bold />
            </div>
            {parseFloat(invoice.amount_paid) > 0 && <>
              <TRow label="Amount Paid" value={formatCurrency(invoice.amount_paid, currency)} cls="text-emerald-600" />
              <TRow label="Balance Due"  value={formatCurrency(remaining, currency)} bold cls={remaining > 0 ? 'text-red-600' : 'text-emerald-600'} />
            </>}
          </div>
        </div>

        {/* Notes & Terms */}
        {(invoice.notes || invoice.terms) && (
          <div className="grid sm:grid-cols-2 gap-4 mt-8 pt-6 border-t border-slate-100 text-sm">
            {invoice.notes && <div>
              <p className="font-semibold text-slate-700 mb-1">Notes</p>
              <p className="text-slate-500">{invoice.notes}</p>
            </div>}
            {invoice.terms && <div>
              <p className="font-semibold text-slate-700 mb-1">Payment Terms</p>
              <p className="text-slate-500">{invoice.terms}</p>
            </div>}
          </div>
        )}
      </div>

      {/* Payment history */}
      {invoice.payments?.length > 0 && (
        <div className="card p-6 mt-6">
          <h2 className="text-sm font-semibold text-slate-700 mb-4">Payment History</h2>
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200">
              <tr>
                {['Date', 'Amount', 'Method', 'Reference'].map(h => (
                  <th key={h} className="text-left pb-2 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoice.payments.map(p => (
                <tr key={p.id}>
                  <td className="py-2 text-slate-600">{formatDate(p.payment_date)}</td>
                  <td className="py-2 font-semibold text-emerald-700">{formatCurrency(p.amount, currency)}</td>
                  <td className="py-2 text-slate-500 capitalize">{p.method.replace('_', ' ')}</td>
                  <td className="py-2 text-slate-400">{p.reference || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Record payment modal */}
      <Modal isOpen={payModal} onClose={() => setPayModal(false)} title="Record Payment" size="md">
        <form onSubmit={submitPayment} className="space-y-4">
          <div className="bg-slate-50 rounded-lg p-3 text-sm flex justify-between">
            <span className="text-slate-500">Balance Due</span>
            <span className="font-bold text-slate-900">{formatCurrency(remaining, currency)}</span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Amount *</label>
              <input name="amount" type="number" required min="0.01" step="0.01" max={remaining}
                value={payForm.amount} onChange={handlePay}
                className="input" placeholder={remaining.toFixed(2)} />
            </div>
            <div>
              <label className="label">Date *</label>
              <input name="payment_date" type="date" required value={payForm.payment_date} onChange={handlePay} className="input" />
            </div>
            <div>
              <label className="label">Method</label>
              <select name="method" value={payForm.method} onChange={handlePay} className="input">
                <option value="bank_transfer">Bank Transfer</option>
                <option value="cash">Cash</option>
                <option value="credit_card">Credit Card</option>
                <option value="cheque">Cheque</option>
                <option value="upi">UPI</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="label">Reference #</label>
              <input name="reference" value={payForm.reference} onChange={handlePay} className="input" placeholder="TXN123…" />
            </div>
            <div className="col-span-2">
              <label className="label">Notes</label>
              <input name="notes" value={payForm.notes} onChange={handlePay} className="input" placeholder="Optional notes" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setPayModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={payBusy} className="btn-primary">
              {payBusy ? 'Saving…' : 'Record Payment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete modal */}
      <Modal isOpen={deleteModal} onClose={() => setDeleteModal(false)} title="Delete Invoice" size="sm">
        <p className="text-slate-600 text-sm mb-5">Delete this invoice permanently?</p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setDeleteModal(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleDelete} className="btn-danger">Delete</button>
        </div>
      </Modal>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex gap-2 justify-end">
      <span className="text-slate-500">{label}:</span>
      <span className="font-medium text-slate-900">{value}</span>
    </div>
  );
}

function TRow({ label, value, bold, cls = 'text-slate-700' }) {
  return (
    <div className="flex justify-between items-center">
      <span className={`text-slate-500 ${bold ? 'font-semibold' : ''}`}>{label}</span>
      <span className={`${bold ? 'font-bold text-base' : 'font-medium'} ${cls}`}>{value}</span>
    </div>
  );
}
