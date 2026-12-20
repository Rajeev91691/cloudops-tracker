import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  SEVERITY_META,
} from '../utils/format.js';

const INITIAL_FORM = {
  title: '',
  description: '',
  service: '',
  severity: 'P2',
  status: 'Investigating',
  assignee: '',
  impactSummary: '',
  author: 'Rajeev Nandan',
};

export function IncidentModal({
  open,
  services,
  initialIncident,
  onClose,
  onSubmit,
  submitting,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialIncident) {
      setForm({
        title: initialIncident.title || '',
        description: initialIncident.description || '',
        service: initialIncident.service?.id || initialIncident.service || '',
        severity: initialIncident.severity || 'P2',
        status: initialIncident.status || 'Investigating',
        assignee: initialIncident.assignee || '',
        impactSummary: initialIncident.impactSummary || '',
        author: 'Rajeev Nandan',
      });
    } else {
      setForm({
        ...INITIAL_FORM,
        service: services[0]?.id || '',
      });
    }
    setError('');
  }, [open, initialIncident, services]);

  if (!open) return null;

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.title.trim().length < 4) {
      setError('Incident title must be at least 4 characters.');
      return;
    }
    if (!form.service) {
      setError('Please select an affected service (create one under Services first if empty).');
      return;
    }
    if (form.description.trim().length < 10) {
      setError('Description must be at least 10 characters.');
      return;
    }

    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        service: form.service,
        severity: form.severity,
        status: form.status,
        assignee: form.assignee.trim() || 'Unassigned',
        impactSummary: form.impactSummary.trim(),
      };
      if (!initialIncident) {
        payload.author = form.author.trim() || 'On-Call Engineer';
      }
      await onSubmit(payload);
    } catch (err) {
      setError(err.message || 'Unable to save incident.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {initialIncident ? `Edit ${initialIncident.code}` : 'Report New Incident'}
            </h2>
            <p className="text-xs text-slate-500">
              Affected service status updates automatically based on open incident severity.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          {services.length === 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              No services registered yet. Add a cloud service first before logging an incident.
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Incident Title *
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Elevated 502 errors on API Gateway"
              value={form.title}
              onChange={update('title')}
              maxLength={120}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Service *</label>
              <select
                className="input-field"
                value={form.service}
                onChange={update('service')}
                required
              >
                <option value="" disabled>
                  Select service
                </option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Severity</label>
              <select className="input-field" value={form.severity} onChange={update('severity')}>
                {INCIDENT_SEVERITIES.map((sev) => (
                  <option key={sev} value={sev}>
                    {SEVERITY_META[sev].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
              <select className="input-field" value={form.status} onChange={update('status')}>
                {INCIDENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Description *</label>
            <textarea
              className="input-field min-h-[88px] resize-y"
              placeholder="Describe symptoms, affected endpoints, and initial observations..."
              value={form.description}
              onChange={update('description')}
              maxLength={2000}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Assignee</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Rajeev Nandan"
                value={form.assignee}
                onChange={update('assignee')}
                maxLength={60}
              />
            </div>
            {!initialIncident && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Reported By</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="On-Call Engineer"
                  value={form.author}
                  onChange={update('author')}
                  maxLength={60}
                />
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Customer / System Impact
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. ~12% of checkout requests delayed in ap-south-1"
              value={form.impactSummary}
              onChange={update('impactSummary')}
              maxLength={500}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button type="button" onClick={onClose} className="btn-secondary" disabled={submitting}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={submitting || services.length === 0}
            >
              {submitting ? 'Saving...' : initialIncident ? 'Save Changes' : 'Create Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
