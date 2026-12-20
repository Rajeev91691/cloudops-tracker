import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  SERVICE_CATEGORIES,
  SERVICE_ENVIRONMENTS,
  SERVICE_STATUSES,
} from '../utils/format.js';

const INITIAL_FORM = {
  name: '',
  description: '',
  category: 'API',
  environment: 'Production',
  ownerTeam: '',
  status: 'Operational',
  uptimeTarget: '99.9',
  region: 'ap-south-1',
};

export function ServiceModal({ open, initialService, onClose, onSubmit, submitting }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialService) {
      setForm({
        name: initialService.name || '',
        description: initialService.description || '',
        category: initialService.category || 'API',
        environment: initialService.environment || 'Production',
        ownerTeam: initialService.ownerTeam || '',
        status: initialService.status || 'Operational',
        uptimeTarget: String(initialService.uptimeTarget ?? 99.9),
        region: initialService.region || 'ap-south-1',
      });
    } else {
      setForm(INITIAL_FORM);
    }
    setError('');
  }, [open, initialService]);

  if (!open) return null;

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Service name must be at least 2 characters.');
      return;
    }
    if (form.ownerTeam.trim().length < 2) {
      setError('Owner team is required.');
      return;
    }
    const target = Number(form.uptimeTarget);
    if (Number.isNaN(target) || target < 90 || target > 100) {
      setError('Uptime target must be between 90 and 100%.');
      return;
    }

    try {
      await onSubmit({
        ...form,
        name: form.name.trim(),
        description: form.description.trim(),
        ownerTeam: form.ownerTeam.trim(),
        region: form.region.trim() || 'ap-south-1',
        uptimeTarget: target,
      });
    } catch (err) {
      setError(err.message || 'Unable to save service.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {initialService ? 'Edit Service' : 'Register Cloud Service'}
            </h2>
            <p className="text-xs text-slate-500">
              Services appear on the dashboard and public status page.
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

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Service Name *</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Payments API"
              value={form.name}
              onChange={update('name')}
              maxLength={80}
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Description</label>
            <textarea
              className="input-field min-h-[72px] resize-y"
              placeholder="What does this service handle?"
              value={form.description}
              onChange={update('description')}
              maxLength={300}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Category</label>
              <select className="input-field" value={form.category} onChange={update('category')}>
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Environment</label>
              <select
                className="input-field"
                value={form.environment}
                onChange={update('environment')}
              >
                {SERVICE_ENVIRONMENTS.map((env) => (
                  <option key={env} value={env}>
                    {env}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Owner Team *</label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Platform Core"
                value={form.ownerTeam}
                onChange={update('ownerTeam')}
                maxLength={60}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Region</label>
              <input
                type="text"
                className="input-field font-mono text-xs"
                placeholder="ap-south-1"
                value={form.region}
                onChange={update('region')}
                maxLength={40}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
              <select className="input-field" value={form.status} onChange={update('status')}>
                {SERVICE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Uptime Target (%)
              </label>
              <input
                type="number"
                step="0.01"
                min="90"
                max="100"
                className="input-field"
                value={form.uptimeTarget}
                onChange={update('uptimeTarget')}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button type="button" onClick={onClose} className="btn-secondary" disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : initialService ? 'Save Changes' : 'Create Service'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
