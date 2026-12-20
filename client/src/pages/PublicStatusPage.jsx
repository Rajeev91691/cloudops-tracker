import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import {
  ServiceStatusBadge,
  IncidentStatusBadge,
  SeverityBadge,
} from '../components/StatusBadge.jsx';
import { formatDateTime } from '../utils/format.js';

export function PublicStatusPage({ services, metrics }) {
  const activeIncidents = metrics?.activeIncidents || [];
  const hasMajor = services.some((s) => s.status === 'Major Outage');
  const hasIssue = services.some(
    (s) => s.status === 'Partial Outage' || s.status === 'Degraded'
  );

  const banner = hasMajor
    ? {
        bg: 'bg-rose-600 text-white',
        icon: XCircle,
        title: 'Major Service Disruption',
        desc: 'Engineers are actively responding to a critical outage.',
      }
    : hasIssue
      ? {
          bg: 'bg-amber-500 text-white',
          icon: AlertTriangle,
          title: 'Partial System Degradation',
          desc: 'One or more services are experiencing degraded performance.',
        }
      : {
          bg: 'bg-emerald-600 text-white',
          icon: CheckCircle2,
          title: 'All Systems Operational',
          desc: 'No active outages reported across monitored cloud services.',
        };

  const BannerIcon = banner.icon;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className={`rounded-2xl p-6 shadow-sm ${banner.bg}`}>
        <div className="flex items-start gap-3.5">
          <BannerIcon className="mt-0.5 h-7 w-7 shrink-0" />
          <div>
            <h1 className="text-xl font-semibold tracking-tight">{banner.title}</h1>
            <p className="mt-1 text-sm opacity-90">{banner.desc}</p>
          </div>
        </div>
      </div>

      {/* Component status list */}
      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-sm font-semibold text-slate-900">Service Components</h2>
          <p className="text-xs text-slate-500">
            Live read-only view suitable for sharing with external customers.
          </p>
        </div>

        {services.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">
            No services have been published yet.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {services.map((svc) => (
              <li key={svc.id} className="flex items-center justify-between gap-4 px-6 py-4">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">{svc.name}</p>
                  <p className="text-xs text-slate-500">
                    {svc.region} • Target SLA {svc.uptimeTarget}%
                  </p>
                </div>
                <ServiceStatusBadge status={svc.status} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Active incident announcements */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900">Active Incidents</h2>
        {activeIncidents.length === 0 ? (
          <div className="card px-6 py-6 text-sm text-slate-600">
            No active incidents right now. All services are operating normally.
          </div>
        ) : (
          activeIncidents.map((inc) => (
            <div key={inc.id} className="card p-5">
              <div className="flex flex-wrap items-center gap-2">
                <SeverityBadge severity={inc.severity} />
                <IncidentStatusBadge status={inc.status} />
                <span className="text-xs text-slate-500">
                  {inc.service?.name || 'Service'} • Started {formatDateTime(inc.startedAt)}
                </span>
              </div>
              <h3 className="mt-2 text-base font-semibold text-slate-900">{inc.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{inc.impactSummary || inc.description}</p>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
