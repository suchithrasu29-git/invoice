// src/pages/Login.jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate  = useNavigate();

  const [form, setForm]   = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy]   = useState(false);

  const handle = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(form.email, form.password);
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
      <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-primary-600/20 blur-[120px] rounded-full"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full"></div>

      <div className="w-full max-w-md fade-in relative z-10">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex w-16 h-16 bg-gradient-to-tr from-primary-600 to-primary-400 rounded-2xl items-center justify-center mb-6 shadow-2xl shadow-primary-500/40 rotate-3 hover:rotate-0 transition-transform duration-300">
            <span className="text-white font-black text-2xl tracking-tighter">IF</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">InvoiceFlow</h1>
          <p className="text-slate-400 font-medium mt-2">Sign in to your business dashboard</p>
        </div>

        <div className="glass-card p-8 bg-white/90 border-white shadow-2xl">
          {error && (
            <div className="mb-6 px-4 py-3 bg-rose-100 border border-rose-200 rounded-xl text-rose-700 text-sm font-bold animate-shake">
              {error}
            </div>
          )}
          <form onSubmit={submit} className="space-y-5">
            <div>
              <label className="label text-slate-800 font-bold tracking-wide">Email Address</label>
              <input
                name="email" type="email" required
                value={form.email} onChange={handle}
                className="input bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white focus:ring-primary-500/20" placeholder="name@company.com"
              />
            </div>
            <div>
              <label className="label text-slate-800 font-bold tracking-wide">Password</label>
              <input
                name="password" type="password" required
                value={form.password} onChange={handle}
                className="input bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white focus:ring-primary-500/20" placeholder="••••••••"
              />
            </div>
            <button type="submit" disabled={busy} className="btn-primary w-full mt-4 py-3 text-base font-bold shadow-primary-600/30">
              {busy ? (
                <span className="flex items-center gap-2 justify-center text-white">
                  <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                  Authenticating...
                </span>
              ) : 'Sign in to Account'}
            </button>
          </form>
          
          <p className="text-center text-sm text-slate-600 mt-8 font-medium">
            Don't have an account?{' '}
            <Link to="/register" className="text-primary-600 font-bold hover:text-primary-700 hover:underline transition-colors underline-offset-4">
              Create one for free
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
