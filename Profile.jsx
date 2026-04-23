// src/pages/Profile.jsx
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../utils/api';
import Toast from '../components/Toast';
import { useToast } from '../hooks/useToast';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const { toast, showToast, hideToast } = useToast();

  const [form, setForm] = useState({
    business_name: user?.business_name || '',
    owner_name:    user?.owner_name || '',
    phone:         user?.phone || '',
    address:       user?.address || '',
    currency:      user?.currency || 'USD',
    tax_rate:      user?.tax_rate || 0,
  });
  const [busy, setBusy] = useState(false);

  const handle = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await authApi.updateProfile(form);
      updateUser(res.data);
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-2xl mx-auto fade-in">
      {toast && <Toast {...toast} onClose={hideToast} />}
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Business Settings</h1>

      <div className="card p-6">
        <form onSubmit={submit} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Business Name</label>
              <input name="business_name" required value={form.business_name} onChange={handle} className="input" />
            </div>
            <div>
              <label className="label">Owner Name</label>
              <input name="owner_name" required value={form.owner_name} onChange={handle} className="input" />
            </div>
            <div>
              <label className="label">Phone</label>
              <input name="phone" value={form.phone} onChange={handle} className="input" placeholder="+1 555 0100" />
            </div>
            <div>
              <label className="label">Currency</label>
              <select name="currency" value={form.currency} onChange={handle} className="input">
                <option value="USD">USD – US Dollar</option>
                <option value="EUR">EUR – Euro</option>
                <option value="GBP">GBP – British Pound</option>
                <option value="INR">INR – Indian Rupee</option>
                <option value="CAD">CAD – Canadian Dollar</option>
                <option value="AUD">AUD – Australian Dollar</option>
                <option value="SGD">SGD – Singapore Dollar</option>
                <option value="AED">AED – UAE Dirham</option>
              </select>
            </div>
            <div>
              <label className="label">Default Tax Rate (%)</label>
              <input name="tax_rate" type="number" min="0" max="100" step="0.01"
                value={form.tax_rate} onChange={handle} className="input" />
            </div>
            <div className="col-span-2">
              <label className="label">Business Address</label>
              <textarea name="address" rows={3} value={form.address} onChange={handle}
                className="input resize-none" placeholder="Your business address" />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <div className="bg-slate-50 rounded-lg p-4 text-sm text-slate-600 mb-4">
              <p className="font-semibold text-slate-700 mb-1">Account Details</p>
              <p>Email: <span className="font-medium text-slate-900">{user?.email}</span></p>
              <p className="text-xs text-slate-400 mt-1">Email cannot be changed. Contact support if needed.</p>
            </div>
            <button type="submit" disabled={busy} className="btn-primary">
              {busy ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
