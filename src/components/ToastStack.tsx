import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function ToastStack() {
  const { toasts, dismissToast } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-20 end-4 z-50 space-y-2 max-w-sm w-full pointer-events-none no-print">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`pointer-events-auto flex items-start gap-2.5 p-3.5 rounded-lg border shadow-lg text-[13px] bg-white ${
            t.type === 'error'
              ? 'border-red-200 text-red-900'
              : t.type === 'info'
              ? 'border-slate-200 text-[#0B1F3A]'
              : 'border-emerald-200 text-emerald-950'
          }`}
        >
          {t.type === 'error' ? (
            <AlertCircle className="w-4 h-4 mt-0.5 text-red-600 shrink-0" />
          ) : t.type === 'info' ? (
            <Info className="w-4 h-4 mt-0.5 text-[#2563EB] shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 mt-0.5 text-emerald-600 shrink-0" />
          )}
          <span className="flex-1 leading-snug">{t.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="text-slate-400 hover:text-slate-700"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
