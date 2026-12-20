import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export function Toast({ toast, onDismiss }) {
  if (!toast) return null;
  const isError = toast.type === 'error';

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm">
      <div
        role="status"
        className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${
          isError
            ? 'border-rose-200 bg-rose-50 text-rose-900'
            : 'border-emerald-200 bg-white text-slate-900'
        }`}
      >
        {isError ? (
          <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-rose-600" />
        ) : (
          <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-emerald-600" />
        )}
        <p className="flex-1 leading-snug">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label="Dismiss notification"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
