// src/pages/Register.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate     = useNavigate();

  const [form, setForm]   = useState({
    business_name: '', owner_name: '', email: '',
    password: '', phone: '', currency: 'USD', tax_rate: '0',
  });
  const [error, setError] = useState('');
  const [busy, setBusy]   = useState(false);

  const handle = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-slate-900 via-primary-950 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative Blur Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[45%] h-[45%] bg-primary-600/20 blur-[120px] rounded-full"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[45%] h-[45%] bg-blue-600/10 blur-[120px] rounded-full"></div>

      <div className="w-full max-w-xl fade-in relative z-10">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex w-16 h-16 bg-gradient-to-tr from-primary-600 to-primary-400 rounded-2xl items-center justify-center mb-6 shadow-2xl shadow-primary-500/40 -rotate-3 hover:rotate-0 transition-transform duration-300">
            <span className="text-white font-black text-2xl tracking-tighter">IF</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Join InvoiceFlow</h1>
          <p className="text-slate-400 font-medium mt-2">Scale your business with professional billing</p>
        </div>

        <div className="glass-card p-10 bg-white/90 border-white shadow-2xl">
          {error && (
            <div className="mb-8 px-4 py-3 bg-rose-100 border border-rose-200 rounded-xl text-rose-700 text-sm font-bold animate-shake">
              {error}
            </div>
          )}
          <form onSubmit={submit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="label text-slate-800 font-bold tracking-wide">Business Name *</label>
                <input name="business_name" required value={form.business_name} onChange={handle}
                  className="input bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white" placeholder="Acme Co." />
              </div>
              <div className="space-y-2">
                <label className="label text-slate-800 font-bold tracking-wide">Your Full Name *</label>
                <input name="owner_name" required value={form.owner_name} onChange={handle}
                  className="input bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white" placeholder="John Smith" />
              </div>
            </div>

            <div className="space-y-2">
              <label className="label text-slate-800 font-bold tracking-wide">Work Email Address *</label>
              <input name="email" type="email" required value={form.email} onChange={handle}
                className="input bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white" placeholder="you@company.com" />
            </div>

            <div className="space-y-2">
              <label className="label text-slate-800 font-bold tracking-wide">Password * <span className="text-slate-500 font-normal ml-1 text-xs">(min 8 characters)</span></label>
              <input name="password" type="password" required minLength={8} value={form.password} onChange={handle}
                className="input bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white" placeholder="••••••••" />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="label text-slate-800 font-bold tracking-wide">Phone</label>
                <input name="phone" value={form.phone} onChange={handle}
                  className="input bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white" placeholder="+1..." />
              </div>
              <div className="space-y-2">
                <label className="label text-slate-800 font-bold tracking-wide">Currency</label>
                <select name="currency" value={form.currency} onChange={handle} 
                  className="input bg-slate-50 border-slate-200 text-slate-900 focus:bg-white appearance-none">
                  <option value="USD" className="bg-white text-slate-900">USD ($)</option>
                  <option value="EUR" className="bg-white text-slate-900">EUR (€)</option>
                  <option value="GBP" className="bg-white text-slate-900">GBP (£)</option>
                  <option value="INR" className="bg-white text-slate-900">INR (₹)</option>
                  <option value="CAD" className="bg-white text-slate-900">CAD (C$)</option>
                  <option value="AUD" className="bg-white text-slate-900">AUD (A$)</option>
                </select>
              </div>
              <div className="space-y-2 col-span-2 md:col-span-1">
                <label className="label text-slate-800 font-bold tracking-wide">Tax Rate %</label>
                <input name="tax_rate" type="number" min="0" max="100" step="0.01"
                  value={form.tax_rate} onChange={handle} 
                  className="input bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white" placeholder="0" />
              </div>
            </div>

            <button type="submit" disabled={busy} className="btn-primary w-full py-4 text-base font-bold mt-4 shadow-primary-600/30">
              {busy ? (
                <span className="flex items-center gap-2 justify-center text-white">
                  <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                  Creating workspace...
                </span>
              ) : 'Get Started Now'}
            </button>
          </form>

          <p className="text-center text-sm text-slate-600 mt-10 font-medium">
            Already have an account?{' '}
            <Link to="/login" className="text-primary-600 font-bold hover:text-primary-700 hover:underline transition-colors underline-offset-4">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
