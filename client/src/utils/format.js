export function formatRelativeTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDuration(minutes) {
  if (minutes === null || minutes === undefined || Number.isNaN(minutes)) return '—';
  if (minutes === 0) return '0m';
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export const SERVICE_CATEGORIES = [
  'Compute',
  'API',
  'Database',
  'Storage',
  'Networking',
  'Auth',
  'CI/CD',
  'Observability',
];

export const SERVICE_ENVIRONMENTS = ['Production', 'Staging', 'Development'];

export const SERVICE_STATUSES = [
  'Operational',
  'Degraded',
  'Partial Outage',
  'Major Outage',
  'Maintenance',
];

export const INCIDENT_SEVERITIES = ['P1', 'P2', 'P3', 'P4'];

export const INCIDENT_STATUSES = [
  'Investigating',
  'Identified',
  'Monitoring',
  'Resolved',
];

export const SEVERITY_META = {
  P1: { label: 'P1 Critical', short: 'Critical' },
  P2: { label: 'P2 High', short: 'High' },
  P3: { label: 'P3 Medium', short: 'Medium' },
  P4: { label: 'P4 Low', short: 'Low' },
};
