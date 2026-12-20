import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  Server,
  Globe,
  Menu,
  X,
  Plus,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: Activity, end: true },
  { to: '/incidents', label: 'Incidents', icon: AlertOctagon },
  { to: '/services', label: 'Services', icon: Server },
  { to: '/status', label: 'Public Status', icon: Globe },
];

export function Layout({ children, apiHealthy, onReportIncident }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2.5 border-b border-slate-800/80 px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500 text-white shadow-sm">
          <Activity className="h-4.5 w-4.5" />
        </div>
        <div className="leading-tight">
          <Link to="/" className="text-sm font-semibold tracking-tight text-white">
            CloudOps Tracker
          </Link>
          <p className="text-[11px] text-slate-400">Incident &amp; Status Console</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
              }`
            }
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-800/80 p-4">
        <div className="rounded-lg bg-slate-800/70 px-3 py-2.5">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                apiHealthy === true
                  ? 'bg-emerald-400'
                  : apiHealthy === false
                    ? 'bg-rose-400'
                    : 'bg-slate-400'
              }`}
            />
            <span className="text-xs font-medium text-slate-200">
              {apiHealthy === true
                ? 'API & MongoDB Online'
                : apiHealthy === false
                  ? 'API Offline'
                  : 'Checking API...'}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">MERN • Express • Atlas</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 bg-slate-950 lg:sticky lg:top-0 lg:block lg:h-screen">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-slate-950">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-4.5 w-4.5" />
            </button>
            {navContent}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-medium text-slate-500">Frigga Cloud Labs Assessment</p>
              <p className="text-sm font-semibold text-slate-900">
                Cloud Infrastructure Operations
              </p>
            </div>
          </div>

          <button type="button" onClick={onReportIncident} className="btn-primary">
            <Plus className="h-4 w-4" />
            <span>Report Incident</span>
          </button>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
