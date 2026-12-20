const SERVICE_STYLES = {
  Operational: {
    pill: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    dot: 'bg-emerald-500',
  },
  Degraded: {
    pill: 'bg-amber-50 text-amber-700 ring-amber-200',
    dot: 'bg-amber-500',
  },
  'Partial Outage': {
    pill: 'bg-orange-50 text-orange-700 ring-orange-200',
    dot: 'bg-orange-500',
  },
  'Major Outage': {
    pill: 'bg-rose-50 text-rose-700 ring-rose-200',
    dot: 'bg-rose-500',
  },
  Maintenance: {
    pill: 'bg-sky-50 text-sky-700 ring-sky-200',
    dot: 'bg-sky-500',
  },
};

const INCIDENT_STATUS_STYLES = {
  Investigating: {
    pill: 'bg-rose-50 text-rose-700 ring-rose-200',
    dot: 'bg-rose-500',
  },
  Identified: {
    pill: 'bg-amber-50 text-amber-700 ring-amber-200',
    dot: 'bg-amber-500',
  },
  Monitoring: {
    pill: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    dot: 'bg-indigo-500',
  },
  Resolved: {
    pill: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    dot: 'bg-emerald-500',
  },
};

const SEVERITY_STYLES = {
  P1: 'bg-rose-600 text-white ring-rose-700/20',
  P2: 'bg-orange-100 text-orange-800 ring-orange-200',
  P3: 'bg-amber-100 text-amber-800 ring-amber-200',
  P4: 'bg-slate-100 text-slate-700 ring-slate-200',
};

export function ServiceStatusBadge({ status }) {
  const style = SERVICE_STYLES[status] || SERVICE_STYLES.Operational;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}

export function IncidentStatusBadge({ status }) {
  const style = INCIDENT_STATUS_STYLES[status] || INCIDENT_STATUS_STYLES.Investigating;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}

export function SeverityBadge({ severity }) {
  const style = SEVERITY_STYLES[severity] || SEVERITY_STYLES.P4;
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ring-1 ring-inset ${style}`}
    >
      {severity}
    </span>
  );
}
