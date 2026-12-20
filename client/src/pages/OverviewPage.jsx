import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ShieldCheck,
  AlertOctagon,
  Timer,
  Flame,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { MetricCard } from '../components/MetricCard.jsx';
import {
  ServiceStatusBadge,
  IncidentStatusBadge,
  SeverityBadge,
} from '../components/StatusBadge.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { formatDuration, formatRelativeTime } from '../utils/format.js';

export function OverviewPage({
  metrics,
  services,
  loading,
  error,
  onRefresh,
  onSelectIncident,
}) {
  if (loading && !metrics) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card h-28 animate-pulse bg-white/70" />
          ))}
        </div>
        <div className="card h-80 animate-pulse bg-white/70" />
      </div>
    );
  }

  if (error && !metrics) {
    return (
      <EmptyState
        icon={AlertOctagon}
        title="Could not load dashboard metrics"
        description={error}
        action={
          <button type="button" onClick={onRefresh} className="btn-primary">
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        }
      />
    );
  }

  const summary = metrics?.summary || {
    totalServices: 0,
    operationalServices: 0,
    operationalPct: 100,
    openIncidents: 0,
    resolvedIncidents: 0,
    criticalOpen: 0,
    mttrMinutes: 0,
  };

  const openBySeverity = metrics?.openBySeverity || { P1: 0, P2: 0, P3: 0, P4: 0 };
  const activeIncidents = metrics?.activeIncidents || [];
  const dailyTrend = metrics?.dailyTrend || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Operations Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Live health, active incident queue, and resolution velocity across your cloud services.
          </p>
        </div>
        <button type="button" onClick={onRefresh} className="btn-secondary">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Services Operational"
          value={`${summary.operationalServices} / ${summary.totalServices}`}
          subtitle={`${summary.operationalPct}% healthy across registered services`}
          icon={ShieldCheck}
          tone="emerald"
        />
        <MetricCard
          title="Open Incidents"
          value={summary.openIncidents}
          subtitle={`${summary.resolvedIncidents} resolved historically`}
          icon={AlertOctagon}
          tone={summary.openIncidents > 0 ? 'amber' : 'emerald'}
        />
        <MetricCard
          title="P1 Critical Active"
          value={summary.criticalOpen}
          subtitle={summary.criticalOpen > 0 ? 'Immediate response required' : 'No active P1 outages'}
          icon={Flame}
          tone={summary.criticalOpen > 0 ? 'rose' : 'slate'}
        />
        <MetricCard
          title="Mean Time to Resolve"
          value={formatDuration(summary.mttrMinutes)}
          subtitle="Average across all resolved incidents"
          icon={Timer}
          tone="indigo"
        />
      </div>

      {/* Charts & Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">14-Day Incident Volume</h2>
              <p className="text-xs text-slate-500">Opened vs. resolved incidents per day</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-slate-900" /> Opened
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Resolved
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyTrend} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#f1f5f9' }}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                    boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                  }}
                />
                <Bar dataKey="total" name="Opened" fill="#0f172a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card flex flex-col p-5">
          <h2 className="text-sm font-semibold text-slate-900">Open Incidents by Severity</h2>
          <p className="text-xs text-slate-500">Current unresolved workload distribution</p>

          <div className="mt-5 flex-1 space-y-4">
            {['P1', 'P2', 'P3', 'P4'].map((sev) => {
              const count = openBySeverity[sev] || 0;
              const pct =
                summary.openIncidents > 0
                  ? Math.round((count / summary.openIncidents) * 100)
                  : 0;
              const barColor = {
                P1: 'bg-rose-600',
                P2: 'bg-orange-500',
                P3: 'bg-amber-400',
                P4: 'bg-slate-400',
              }[sev];
              return (
                <div key={sev}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <SeverityBadge severity={sev} />
                    <span className="font-medium text-slate-700">
                      {count} <span className="text-slate-400">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <Link
            to="/incidents"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            View all incidents
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Active Incidents + Service Health */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Active Incidents</h2>
              <p className="text-xs text-slate-500">Click an incident to post updates</p>
            </div>
            <Link to="/incidents" className="text-xs font-medium text-indigo-600 hover:underline">
              Manage all
            </Link>
          </div>

          {activeIncidents.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <ShieldCheck className="mx-auto h-8 w-8 text-emerald-500" />
              <p className="mt-2 text-sm font-medium text-slate-900">All clear</p>
              <p className="text-xs text-slate-500">No open incidents across your cloud stack.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {activeIncidents.map((inc) => (
                <li key={inc.id}>
                  <button
                    type="button"
                    onClick={() => onSelectIncident(inc.id)}
                    className="flex w-full items-start justify-between gap-3 px-5 py-3.5 text-left transition hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <SeverityBadge severity={inc.severity} />
                        <span className="font-mono text-[11px] text-slate-500">{inc.code}</span>
                        <span className="text-xs text-slate-400">
                          {formatRelativeTime(inc.startedAt)}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm font-medium text-slate-900">
                        {inc.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {inc.service?.name || 'Unknown service'} • {inc.assignee || 'Unassigned'}
                      </p>
                    </div>
                    <IncidentStatusBadge status={inc.status} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Service Health</h2>
              <p className="text-xs text-slate-500">Auto-synced from open incident severities</p>
            </div>
            <Link to="/services" className="text-xs font-medium text-indigo-600 hover:underline">
              Service catalog
            </Link>
          </div>

          {services.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-slate-500">
              No services registered yet. Add your first service in the Services tab.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {services.slice(0, 6).map((svc) => (
                <li key={svc.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{svc.name}</p>
                    <p className="text-xs text-slate-500">
                      {svc.category} • <span className="font-mono">{svc.region}</span> •{' '}
                      {svc.openIncidentsCount} open
                    </p>
                  </div>
                  <ServiceStatusBadge status={svc.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
