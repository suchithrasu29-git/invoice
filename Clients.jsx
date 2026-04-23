// src/pages/Clients.jsx
import { useState, useEffect, useCallback } from 'react';
import { clientsApi } from '../utils/api';
import Modal from '../components/Modal';
import Toast from '../components/Toast';
import { useToast } from '../hooks/useToast';

const EMPTY = { name: '', email: '', phone: '', company: '', address: '', city: '', country: '', notes: '' };

export default function Clients() {
  const [clients, setClients]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [modal, setModal]       = useState(null); // null | 'create' | 'edit'
  const [editing, setEditing]   = useState(null);
  const [form, setForm]         = useState(EMPTY);
  const [busy, setBusy]         = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const { toast, showToast, hideToast } = useToast();

  const load = useCallback((q = '') => {
    setLoading(true);
    clientsApi.list(q)
      .then(res => setClients(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const t = setTimeout(() => load(search), 350);
    return () => clearTimeout(t);
  }, [search, load]);

  const openCreate = () => { setForm(EMPTY); setEditing(null); setModal('form'); };
  const openEdit   = (c) => { setForm({ ...c }); setEditing(c); setModal('form'); };
  const closeModal = () => { setModal(null); setEditing(null); };

  const handle = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editing) {
        await clientsApi.update(editing.id, form);
        showToast('Client updated.', 'success');
      } else {
        await clientsApi.create(form);
        showToast('Client added.', 'success');
      }
      closeModal();
      load(search);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    try {
      await clientsApi.delete(deleteId);
      showToast('Client deleted.', 'success');
      setDeleteId(null);
      load(search);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6 fade-in">
      {toast && <Toast {...toast} onClose={hideToast} />}

      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Clients</h1>
          <p className="text-slate-500 text-sm">{clients.length} client{clients.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={openCreate} className="btn-primary">+ Add Client</button>
      </div>

      {/* Search */}
      <input
        type="text" placeholder="Search clients…"
        value={search} onChange={e => setSearch(e.target.value)}
        className="input max-w-sm"
      />

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="py-20 flex justify-center">
            <div className="w-7 h-7 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
          </div>
        ) : clients.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <p className="text-4xl mb-3">👤</p>
            <p className="font-medium">No clients found</p>
            <p className="text-sm mt-1">Add your first client to get started</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['Name', 'Company', 'Email', 'Phone', 'City', 'Actions'].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clients.map(c => (
                  <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3 font-medium text-slate-900">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-bold flex-shrink-0">
                          {c.name[0].toUpperCase()}
                        </div>
                        {c.name}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-slate-500">{c.company || '—'}</td>
                    <td className="px-5 py-3 text-slate-500">{c.email || '—'}</td>
                    <td className="px-5 py-3 text-slate-500">{c.phone || '—'}</td>
                    <td className="px-5 py-3 text-slate-500">{c.city || '—'}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(c)} className="btn-ghost px-2 py-1 text-xs">Edit</button>
                        <button onClick={() => setDeleteId(c.id)} className="btn-ghost px-2 py-1 text-xs text-red-500 hover:text-red-700 hover:bg-red-50">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Modal isOpen={modal === 'form'} onClose={closeModal} title={editing ? 'Edit Client' : 'Add Client'} size="lg">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name *</label>
              <input name="name" required value={form.name} onChange={handle} className="input" placeholder="Jane Doe" />
            </div>
            <div>
              <label className="label">Company</label>
              <input name="company" value={form.company} onChange={handle} className="input" placeholder="Acme Inc." />
            </div>
            <div>
              <label className="label">Email</label>
              <input name="email" type="email" value={form.email} onChange={handle} className="input" placeholder="jane@acme.com" />
            </div>
            <div>
              <label className="label">Phone</label>
              <input name="phone" value={form.phone} onChange={handle} className="input" placeholder="+1 555 0100" />
            </div>
            <div className="col-span-2">
              <label className="label">Address</label>
              <input name="address" value={form.address} onChange={handle} className="input" placeholder="Street address" />
            </div>
            <div>
              <label className="label">City</label>
              <input name="city" value={form.city} onChange={handle} className="input" placeholder="New York" />
            </div>
            <div>
              <label className="label">Country</label>
              <input name="country" value={form.country} onChange={handle} className="input" placeholder="United States" />
            </div>
            <div className="col-span-2">
              <label className="label">Notes</label>
              <textarea name="notes" value={form.notes} onChange={handle} rows={2}
                className="input resize-none" placeholder="Any additional notes…" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={busy} className="btn-primary">
              {busy ? 'Saving…' : (editing ? 'Save Changes' : 'Add Client')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete confirm */}
      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Delete Client" size="sm">
        <p className="text-slate-600 text-sm mb-5">Are you sure you want to delete this client? This action cannot be undone.</p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setDeleteId(null)} className="btn-secondary">Cancel</button>
          <button onClick={confirmDelete} className="btn-danger">Delete</button>
        </div>
      </Modal>
    </div>
  );
}
