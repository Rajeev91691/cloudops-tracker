import { useEffect, useState } from 'react';
import { X, Clock, User, Server, Pencil, Trash2, Send } from 'lucide-react';
import { IncidentStatusBadge, SeverityBadge } from './StatusBadge.jsx';
import {
  INCIDENT_STATUSES,
  formatDateTime,
  formatDuration,
  formatRelativeTime,
} from '../utils/format.js';

export function IncidentDrawer({
  incident,
  onClose,
  onAddUpdate,
  onEdit,
  onDelete,
  updating,
}) {
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('Monitoring');
  const [author, setAuthor] = useState('Rajeev Nandan');
  const [rootCause, setRootCause] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!incident) return;
    setStatus(incident.status);
    setRootCause(incident.rootCause || '');
    setMessage('');
    setError('');
  }, [incident]);

  if (!incident) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (message.trim().length < 3) {
      setError('Please enter at least 3 characters for the update message.');
      return;
    }

    try {
      await onAddUpdate(incident.id, {
        message: message.trim(),
        status,
        author: author.trim() || 'On-Call Engineer',
        rootCause: rootCause.trim(),
      });
      setMessage('');
    } catch (err) {
      setError(err.message || 'Failed to post update.');
    }
  };

  const timeline = [...(incident.timeline || [])].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/40 backdrop-blur-[2px]">
      <div className="fixed inset-0" onClick={onClose} />
      <aside className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-medium text-slate-500">
                {incident.code}
              </span>
              <SeverityBadge severity={incident.severity} />
              <IncidentStatusBadge status={incident.status} />
            </div>
            <h2 className="mt-1.5 text-lg font-semibold leading-snug text-slate-900">
              {incident.title}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onEdit(incident)}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              title="Edit incident"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(incident)}
              className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
              title="Delete incident"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close drawer"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Meta grid */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200/80 bg-slate-50 p-4 text-xs sm:grid-cols-3">
            <div>
              <p className="flex items-center gap-1 text-slate-500">
                <Server className="h-3.5 w-3.5" /> Service
              </p>
              <p className="mt-1 font-medium text-slate-900">
                {incident.service?.name || 'Unknown'}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-slate-500">
                <User className="h-3.5 w-3.5" /> Assignee
              </p>
              <p className="mt-1 font-medium text-slate-900">
                {incident.assignee || 'Unassigned'}
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-slate-500">
                <Clock className="h-3.5 w-3.5" />
                {incident.status === 'Resolved' ? 'MTTR' : 'Started'}
              </p>
              <p className="mt-1 font-medium text-slate-900">
                {incident.status === 'Resolved'
                  ? formatDuration(incident.resolutionMinutes)
                  : formatRelativeTime(incident.startedAt)}
              </p>
            </div>
          </div>

          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Description
            </h3>
            <p className="text-sm leading-relaxed text-slate-700">{incident.description}</p>
          </section>

          {incident.impactSummary && (
            <section className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Impact
              </h3>
              <p className="rounded-lg border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-sm text-amber-900">
                {incident.impactSummary}
              </p>
            </section>
          )}

          {incident.rootCause && (
            <section className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Root Cause
              </h3>
              <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800">
                {incident.rootCause}
              </p>
            </section>
          )}

          {/* Post Timeline Update */}
          <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <h3 className="text-sm font-semibold text-slate-900">Post Status Update</h3>
            <form onSubmit={handleSubmit} className="mt-3 space-y-3">
              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    New Status
                  </label>
                  <select
                    className="input-field"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    {INCIDENT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Author</label>
                  <input
                    type="text"
                    className="input-field"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    maxLength={60}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Message *</label>
                <textarea
                  className="input-field min-h-[72px] resize-y"
                  placeholder="Share investigation progress, mitigation, or resolution notes..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={1000}
                  required
                />
              </div>

              {status === 'Resolved' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Root Cause (optional postmortem note)
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Summarize what caused the incident"
                    value={rootCause}
                    onChange={(e) => setRootCause(e.target.value)}
                    maxLength={1000}
                  />
                </div>
              )}

              <div className="flex justify-end">
                <button type="submit" className="btn-primary" disabled={updating}>
                  <Send className="h-3.5 w-3.5" />
                  <span>{updating ? 'Posting...' : 'Post Update'}</span>
                </button>
              </div>
            </form>
          </section>

          {/* Timeline */}
          <section>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Timeline ({timeline.length})
            </h3>
            <ol className="relative space-y-4 border-l border-slate-200 pl-5">
              {timeline.map((entry) => (
                <li key={entry.id || entry._id || entry.createdAt} className="relative">
                  <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-slate-400" />
                  <div className="flex flex-wrap items-center gap-2">
                    <IncidentStatusBadge status={entry.status} />
                    <span className="text-xs font-medium text-slate-700">{entry.author}</span>
                    <span className="text-xs text-slate-400">
                      {formatDateTime(entry.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{entry.message}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </aside>
    </div>
  );
}
