import { Plus, Pencil, Trash2, Server, MapPin, Users } from 'lucide-react';
import { ServiceStatusBadge } from '../components/StatusBadge.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

export function ServicesPage({
  services,
  loading,
  onCreateService,
  onEditService,
  onDeleteService,
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Service Catalog</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage registered cloud services. Health status updates automatically as incidents open
            and resolve.
          </p>
        </div>
        <button type="button" onClick={onCreateService} className="btn-primary">
          <Plus className="h-4 w-4" />
          Add Service
        </button>
      </div>

      {loading && services.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="card h-44 animate-pulse bg-white/70" />
          ))}
        </div>
      ) : services.length === 0 ? (
        <EmptyState
          icon={Server}
          title="No services registered yet"
          description="Add your cloud APIs, databases, or pipelines to monitor their operational health."
          action={
            <button type="button" onClick={onCreateService} className="btn-primary">
              <Plus className="h-4 w-4" />
              Add Service
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {services.map((svc) => (
            <div key={svc.id} className="card flex flex-col p-5 transition hover:border-slate-300">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold text-slate-900">{svc.name}</h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {svc.category} • {svc.environment}
                  </p>
                </div>
                <ServiceStatusBadge status={svc.status} />
              </div>

              <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">
                {svc.description || 'No description provided.'}
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-slate-400" />
                  <span className="truncate">{svc.ownerTeam}</span>
                </span>
                <span className="flex items-center gap-1.5 font-mono">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {svc.region}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                <div className="text-xs">
                  <span className="font-semibold text-slate-900">{svc.uptimeTarget}%</span>{' '}
                  <span className="text-slate-500">SLA</span>
                  <span className="mx-2 text-slate-300">•</span>
                  <span
                    className={`font-medium ${
                      svc.openIncidentsCount > 0 ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    {svc.openIncidentsCount} open
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEditService(svc)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    title="Edit service"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteService(svc)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete service"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
