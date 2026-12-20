import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Plus,
  AlertOctagon,
  ChevronLeft,
  ChevronRight,
  X,
  Download,
} from 'lucide-react';
import { api } from '../api/client.js';
import { IncidentStatusBadge, SeverityBadge } from '../components/StatusBadge.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import {
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  formatDuration,
  formatRelativeTime,
} from '../utils/format.js';

const CSV_COLUMNS = [
  'Code',
  'Title',
  'Service',
  'Severity',
  'Status',
  'Assignee',
  'Started At',
  'MTTR (minutes)',
];

const escapeCsvValue = (value) => {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const incidentToCsvRow = (incident) => [
  incident.code,
  incident.title,
  incident.service?.name || 'Unknown',
  incident.severity,
  incident.status,
  incident.assignee || 'Unassigned',
  incident.startedAt ? new Date(incident.startedAt).toISOString() : '',
  incident.resolutionMinutes,
];

export function IncidentsPage({
  services,
  refreshToken,
  onReportIncident,
  onSelectIncident,
}) {
  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [severity, setSeverity] = useState('');
  const [service, setService] = useState('');
  const [sort, setSort] = useState('-createdAt');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const id = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(id);
  }, [search]);

  const loadIncidents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.listIncidents({
        search: debouncedSearch,
        status,
        severity,
        service,
        sort,
        page,
        limit: 10,
      });
      setIncidents(res.data || []);
      setPagination(res.pagination || { page: 1, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message || 'Failed to load incidents.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, status, severity, service, sort, page]);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents, refreshToken]);

  const hasFilters = Boolean(search || status || severity || service);
  const exportCsv = async () => {
    setExporting(true);
    setExportError('');

    try {
      const params = {
        search: search.trim(),
        status,
        severity,
        service,
        sort,
        page: 1,
        limit: 100,
      };
      const firstPage = await api.listIncidents(params);
      const allIncidents = [...(firstPage.data || [])];

      for (let nextPage = 2; nextPage <= (firstPage.pagination?.totalPages || 1); nextPage += 1) {
        const result = await api.listIncidents({ ...params, page: nextPage });
        allIncidents.push(...(result.data || []));
      }

      if (allIncidents.length === 0) {
        setExportError('There are no matching incidents to export.');
        return;
      }

      const rows = [
        CSV_COLUMNS,
        ...allIncidents.map(incidentToCsvRow),
      ];
      const csv = rows.map((row) => row.map(escapeCsvValue).join(',')).join('\r\n');
      const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'incidents.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(err.message || 'Failed to export incidents.');
    } finally {
      setExporting(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setStatus('');
    setSeverity('');
    setService('');
    setSort('-createdAt');
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Incidents</h1>
          <p className="mt-1 text-sm text-slate-500">
            Search, triage, and track every operational incident from detection to resolution.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="btn-secondary"
            disabled={exporting || loading || pagination.total === 0}
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
          <button type="button" onClick={onReportIncident} className="btn-primary">
            <Plus className="h-4 w-4" />
            Report Incident
          </button>
        </div>
      </div>
      {exportError && (
        <p role="alert" className="text-sm text-rose-600">
          {exportError}
        </p>
      )}

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              className="input-field pl-9"
              placeholder="Search title, code, or assignee..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="input-field"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            {INCIDENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            className="input-field"
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Severities</option>
            {INCIDENT_SEVERITIES.map((sev) => (
              <option key={sev} value={sev}>
                {sev}
              </option>
            ))}
          </select>

          <select
            className="input-field"
            value={service}
            onChange={(e) => {
              setService(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Services</option>
            {services.map((svc) => (
              <option key={svc.id} value={svc.id}>
                {svc.name}
              </option>
            ))}
          </select>

          <select
            className="input-field"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="-createdAt">Newest First</option>
            <option value="createdAt">Oldest First</option>
            <option value="severity">Highest Severity</option>
            <option value="-updatedAt">Recently Updated</option>
          </select>
        </div>

        {hasFilters && (
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
            <span>Showing {pagination.total} matching incident(s)</span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:text-indigo-700"
            >
              <X className="h-3.5 w-3.5" /> Clear filters
            </button>
          </div>
        )}
      </div>

      {error ? (
        <EmptyState
          icon={AlertOctagon}
          title="Unable to load incidents"
          description={error}
          action={
            <button type="button" onClick={loadIncidents} className="btn-primary">
              Try again
            </button>
          }
        />
      ) : loading ? (
        <div className="card space-y-3 p-5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-12 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      ) : incidents.length === 0 ? (
        <EmptyState
          icon={AlertOctagon}
          title="No incidents found"
          description={
            hasFilters
              ? 'Try adjusting or clearing your filters.'
              : 'Report an incident to begin tracking response timelines and MTTR.'
          }
          action={
            hasFilters ? (
              <button type="button" onClick={resetFilters} className="btn-secondary">
                Clear filters
              </button>
            ) : (
              <button type="button" onClick={onReportIncident} className="btn-primary">
                <Plus className="h-4 w-4" />
                Report Incident
              </button>
            )
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Incident</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Assignee</th>
                  <th className="px-4 py-3 text-right">MTTR / Opened</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {incidents.map((inc) => (
                  <tr
                    key={inc.id}
                    onClick={() => onSelectIncident(inc.id)}
                    className="cursor-pointer transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{inc.title}</p>
                      <p className="font-mono text-xs text-slate-500">{inc.code}</p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {inc.service?.name || 'Unknown'}
                    </td>
                    <td className="px-4 py-3.5">
                      <SeverityBadge severity={inc.severity} />
                    </td>
                    <td className="px-4 py-3.5">
                      <IncidentStatusBadge status={inc.status} />
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {inc.assignee || 'Unassigned'}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs text-slate-500">
                      {inc.status === 'Resolved' ? (
                        <span className="font-medium text-emerald-700">
                          {formatDuration(inc.resolutionMinutes)} MTTR
                        </span>
                      ) : (
                        formatRelativeTime(inc.startedAt)
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-600">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
