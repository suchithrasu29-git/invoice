// src/pages/Dashboard.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dashboardApi } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, statusClass, statusLabel } from '../utils/format';

export default function Dashboard() {
  const { user }            = useAuth();
  const [stats, setStats]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState('');

  useEffect(() => {
    dashboardApi.stats()
      .then(res => setStats(res.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const currency = user?.currency || 'USD';

  if (loading) return (
    <div className="p-8 flex justify-center">
      <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
    </div>
  );

  if (error) return (
    <div className="p-8">
      <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">{error}</div>
    </div>
  );

  const maxRevenue = stats?.monthly_revenue?.length
    ? Math.max(...stats.monthly_revenue.map(m => parseFloat(m.revenue || 0)), 1)
    : 1;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6 fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500 text-sm mt-0.5">Welcome back, {user?.owner_name}</p>
        </div>
        <Link to="/invoices/new" className="btn-primary">
          + New Invoice
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Revenue"
          value={formatCurrency(stats?.paid_revenue, currency)}
          sub="Paid invoices"
          color="emerald"
          icon="💰"
        />
        <StatCard
          label="Outstanding"
          value={formatCurrency(stats?.outstanding, currency)}
          sub="Awaiting payment"
          color="blue"
          icon="⏳"
        />
        <StatCard
          label="Overdue"
          value={formatCurrency(stats?.overdue_amount, currency)}
          sub={`${stats?.overdue_count || 0} invoice${stats?.overdue_count !== 1 ? 's' : ''}`}
          color="red"
          icon="⚠"
        />
        <StatCard
          label="Total Clients"
          value={stats?.total_clients || 0}
          sub={`${stats?.total_invoices || 0} total invoices`}
          color="purple"
          icon="👤"
        />
      </div>

      {/* Invoice status overview */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: 'Draft',     count: stats?.draft_count,     cls: 'bg-slate-100 text-slate-700' },
          { label: 'Sent',      count: stats?.sent_count,      cls: 'bg-blue-50 text-blue-700 border border-blue-100' },
          { label: 'Paid',      count: stats?.paid_count,      cls: 'bg-emerald-50 text-emerald-700 border border-emerald-100' },
          { label: 'Overdue',   count: stats?.overdue_count,   cls: 'bg-red-50 text-red-700 border border-red-100' },
          { label: 'Cancelled', count: stats?.cancelled_count, cls: 'bg-slate-100 text-slate-500' },
        ].map(s => (
          <div key={s.label} className={`rounded-xl px-4 py-3 text-center ${s.cls}`}>
            <p className="text-2xl font-bold">{s.count || 0}</p>
            <p className="text-xs font-medium mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Monthly revenue chart */}
        <div className="card p-6 lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-700 mb-5">Revenue — Last 6 Months</h2>
          {stats?.monthly_revenue?.length > 0 ? (
            <div className="flex items-end gap-3 h-40">
              {stats.monthly_revenue.map((m, i) => {
                const pct = Math.max((parseFloat(m.revenue) / maxRevenue) * 100, 2);
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2">
                    <span className="text-xs text-slate-500 font-medium">
                      {formatCurrency(m.revenue, currency).replace(/\.00$/, '')}
                    </span>
                    <div className="w-full bg-slate-100 rounded-t-md relative" style={{ height: '100px' }}>
                      <div
                        className="absolute bottom-0 w-full bg-primary-500 rounded-t-md transition-all"
                        style={{ height: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs text-slate-400 whitespace-nowrap">{m.label.split(' ')[0]}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-40 flex items-center justify-center text-slate-400 text-sm">
              No revenue data yet
            </div>
          )}
        </div>

        {/* Top clients */}
        <div className="card p-6">
          <h2 className="text-sm font-semibold text-slate-700 mb-4">Top Clients</h2>
          {stats?.top_clients?.length > 0 ? (
            <ul className="space-y-3">
              {stats.top_clients.map((c, i) => (
                <li key={i} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-bold flex-shrink-0">
                      {c.name[0].toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{c.name}</p>
                      <p className="text-xs text-slate-400">{c.invoice_count} invoice{c.invoice_count !== 1 ? 's' : ''}</p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-slate-700 flex-shrink-0">
                    {formatCurrency(c.total_paid, currency)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-slate-400 text-sm">No clients yet</p>
          )}
        </div>
      </div>

      {/* Recent invoices */}
      <div className="card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-700">Recent Invoices</h2>
          <Link to="/invoices" className="text-xs text-primary-600 hover:underline font-medium">View all</Link>
        </div>
        {stats?.recent_invoices?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  {['Invoice #', 'Client', 'Date', 'Due', 'Amount', 'Status'].map(h => (
                    <th key={h} className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.recent_invoices.map(inv => (
                  <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-3 font-mono font-medium text-primary-600">
                      <Link to={`/invoices/${inv.id}`} className="hover:underline">{inv.invoice_number}</Link>
                    </td>
                    <td className="px-6 py-3 text-slate-700">{inv.client_name}</td>
                    <td className="px-6 py-3 text-slate-500">{formatDate(inv.issue_date)}</td>
                    <td className="px-6 py-3 text-slate-500">{formatDate(inv.due_date)}</td>
                    <td className="px-6 py-3 font-semibold text-slate-800">{formatCurrency(inv.total, currency)}</td>
                    <td className="px-6 py-3">
                      <span className={statusClass(inv.status)}>{statusLabel(inv.status)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-10 text-center text-slate-400 text-sm">
            No invoices yet.{' '}
            <Link to="/invoices/new" className="text-primary-600 hover:underline">Create your first invoice</Link>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, color, icon }) {
  const colors = {
    emerald: 'bg-emerald-50 text-emerald-600',
    blue:    'bg-blue-50 text-blue-600',
    red:     'bg-red-50 text-red-600',
    purple:  'bg-purple-50 text-purple-600',
  };
  return (
    <div className="stat-card">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">{label}</p>
        <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-base ${colors[color]}`}>
          {icon}
        </span>
      </div>
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className="text-xs text-slate-400">{sub}</p>
    </div>
  );
}
