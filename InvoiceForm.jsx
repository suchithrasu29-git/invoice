// src/pages/InvoiceForm.jsx
import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { invoicesApi, clientsApi } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { todayISO, addDaysISO, formatCurrency } from '../utils/format';
import Toast from '../components/Toast';
import { useToast } from '../hooks/useToast';

const EMPTY_ITEM = { description: '', quantity: 1, unit_price: '' };

export default function InvoiceForm() {
  const { id }      = useParams();
  const isEdit      = !!id;
  const navigate    = useNavigate();
  const { user }    = useAuth();
  const { toast, showToast, hideToast } = useToast();

  const [clients, setClients] = useState([]);
  const [busy, setBusy]       = useState(false);
  const [loading, setLoading] = useState(isEdit);

  const [form, setForm] = useState({
    client_id:       '',
    invoice_number:  '',
    issue_date:      todayISO(),
    due_date:        addDaysISO(30),
    status:          'draft',
    tax_rate:        user?.tax_rate || 0,
    discount_amount: 0,
    notes:           '',
    terms:           'Payment due within 30 days.',
    items:           [{ ...EMPTY_ITEM }],
  });

  // Load clients
  useEffect(() => {
    clientsApi.list().then(res => setClients(res.data)).catch(() => {});
  }, []);

  // Load invoice if editing
  useEffect(() => {
    if (!isEdit) return;
    invoicesApi.get(id)
      .then(res => {
        const inv = res.data;
        setForm({
          client_id:       inv.client_id,
          invoice_number:  inv.invoice_number,
          issue_date:      inv.issue_date.substring(0, 10),
          due_date:        inv.due_date.substring(0, 10),
          status:          inv.status,
          tax_rate:        inv.tax_rate,
          discount_amount: inv.discount_amount,
          notes:           inv.notes || '',
          terms:           inv.terms || '',
          items:           inv.items.length > 0
            ? inv.items.map(i => ({ description: i.description, quantity: i.quantity, unit_price: i.unit_price }))
            : [{ ...EMPTY_ITEM }],
        });
      })
      .catch(err => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [id, isEdit]); // eslint-disable-line

  const setField = (name, value) => setForm(f => ({ ...f, [name]: value }));

  // Line item helpers
  const setItem = (idx, field, value) => {
    setForm(f => {
      const items = [...f.items];
      items[idx] = { ...items[idx], [field]: value };
      return { ...f, items };
    });
  };
  const addItem    = () => setForm(f => ({ ...f, items: [...f.items, { ...EMPTY_ITEM }] }));
  const removeItem = (idx) => setForm(f => ({ ...f, items: f.items.filter((_, i) => i !== idx) }));

  // Totals
  const subtotal = form.items.reduce((s, it) => s + (parseFloat(it.quantity) || 0) * (parseFloat(it.unit_price) || 0), 0);
  const discount = parseFloat(form.discount_amount) || 0;
  const taxAmt   = (subtotal - discount) * ((parseFloat(form.tax_rate) || 0) / 100);
  const total    = subtotal - discount + taxAmt;
  const currency = user?.currency || 'USD';

  const submit = async (e) => {
    e.preventDefault();
    if (form.items.every(i => !i.description)) {
      showToast('Add at least one line item.', 'error'); return;
    }
    setBusy(true);
    try {
      const payload = {
        ...form,
        items: form.items.filter(i => i.description.trim()),
      };
      if (isEdit) {
        await invoicesApi.update(id, payload);
        showToast('Invoice updated.', 'success');
      } else {
        const res = await invoicesApi.create(payload);
        showToast('Invoice created.', 'success');
        navigate(`/invoices/${res.data.id}`);
        return;
      }
      navigate(`/invoices/${id}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return (
    <div className="p-8 flex justify-center">
      <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto fade-in">
      {toast && <Toast {...toast} onClose={hideToast} />}

      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate(-1)} className="btn-ghost px-2 py-1">← Back</button>
        <h1 className="text-xl font-bold text-slate-900">{isEdit ? 'Edit Invoice' : 'New Invoice'}</h1>
      </div>

      <form onSubmit={submit} className="space-y-6">
        {/* Top info */}
        <div className="card p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="label">Client *</label>
            <select required value={form.client_id} onChange={e => setField('client_id', e.target.value)} className="input">
              <option value="">Select client…</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}{c.company ? ` (${c.company})` : ''}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Invoice Number</label>
            <input value={form.invoice_number} onChange={e => setField('invoice_number', e.target.value)}
              className="input font-mono" placeholder="Auto-generated" />
          </div>
          <div>
            <label className="label">Status</label>
            <select value={form.status} onChange={e => setField('status', e.target.value)} className="input">
              <option value="draft">Draft</option>
              <option value="sent">Sent</option>
              <option value="paid">Paid</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="label">Issue Date *</label>
            <input type="date" required value={form.issue_date} onChange={e => setField('issue_date', e.target.value)} className="input" />
          </div>
          <div>
            <label className="label">Due Date *</label>
            <input type="date" required value={form.due_date} onChange={e => setField('due_date', e.target.value)} className="input" />
          </div>
          <div>
            <label className="label">Tax Rate (%)</label>
            <input type="number" min="0" max="100" step="0.01" value={form.tax_rate}
              onChange={e => setField('tax_rate', e.target.value)} className="input" />
          </div>
        </div>

        {/* Line items */}
        <div className="card p-6">
          <h2 className="text-sm font-semibold text-slate-700 mb-4">Line Items</h2>
          <div className="space-y-3">
            {/* Header */}
            <div className="hidden sm:grid grid-cols-12 gap-3 text-xs font-semibold text-slate-500 uppercase tracking-wide px-1">
              <div className="col-span-6">Description</div>
              <div className="col-span-2 text-right">Qty</div>
              <div className="col-span-2 text-right">Unit Price</div>
              <div className="col-span-2 text-right">Total</div>
            </div>

            {form.items.map((item, idx) => {
              const lineTotal = (parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0);
              return (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-12 sm:col-span-6">
                    <input
                      value={item.description}
                      onChange={e => setItem(idx, 'description', e.target.value)}
                      className="input" placeholder="Item description"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <input
                      type="number" min="0" step="0.01"
                      value={item.quantity}
                      onChange={e => setItem(idx, 'quantity', e.target.value)}
                      className="input text-right" placeholder="Qty"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <input
                      type="number" min="0" step="0.01"
                      value={item.unit_price}
                      onChange={e => setItem(idx, 'unit_price', e.target.value)}
                      className="input text-right" placeholder="0.00"
                    />
                  </div>
                  <div className="col-span-3 sm:col-span-2 flex items-center justify-end gap-2">
                    <span className="text-sm font-medium text-slate-700 text-right flex-1">
                      {formatCurrency(lineTotal, currency)}
                    </span>
                    {form.items.length > 1 && (
                      <button type="button" onClick={() => removeItem(idx)}
                        className="text-slate-300 hover:text-red-500 text-lg leading-none transition-colors">×</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <button type="button" onClick={addItem}
            className="mt-4 text-sm text-primary-600 font-medium hover:text-primary-700 flex items-center gap-1">
            + Add Line Item
          </button>

          {/* Totals */}
          <div className="mt-6 border-t border-slate-100 pt-4 ml-auto max-w-xs space-y-2">
            <TotalRow label="Subtotal" value={formatCurrency(subtotal, currency)} />
            {discount > 0 && <TotalRow label="Discount" value={`-${formatCurrency(discount, currency)}`} cls="text-emerald-600" />}
            {parseFloat(form.tax_rate) > 0 && (
              <TotalRow label={`Tax (${form.tax_rate}%)`} value={formatCurrency(taxAmt, currency)} />
            )}
            <div className="border-t border-slate-200 pt-2 mt-2">
              <TotalRow label="Total" value={formatCurrency(total, currency)} bold />
            </div>
          </div>
        </div>

        {/* Notes / Terms / Discount */}
        <div className="card p-6 grid sm:grid-cols-3 gap-4">
          <div>
            <label className="label">Discount Amount ({currency})</label>
            <input type="number" min="0" step="0.01" value={form.discount_amount}
              onChange={e => setField('discount_amount', e.target.value)} className="input" placeholder="0.00" />
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea value={form.notes} onChange={e => setField('notes', e.target.value)}
              rows={3} className="input resize-none" placeholder="Thank you for your business…" />
          </div>
          <div>
            <label className="label">Payment Terms</label>
            <textarea value={form.terms} onChange={e => setField('terms', e.target.value)}
              rows={3} className="input resize-none" placeholder="Payment due in 30 days…" />
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={busy} className="btn-primary px-6">
            {busy ? 'Saving…' : (isEdit ? 'Save Changes' : 'Create Invoice')}
          </button>
        </div>
      </form>
    </div>
  );
}

function TotalRow({ label, value, cls = 'text-slate-700', bold }) {
  return (
    <div className="flex justify-between items-center text-sm">
      <span className={`text-slate-500 ${bold ? 'font-semibold' : ''}`}>{label}</span>
      <span className={`font-${bold ? 'bold' : 'medium'} ${cls} ${bold ? 'text-base text-slate-900' : ''}`}>{value}</span>
    </div>
  );
}
