import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToastStore } from '@/src/store/useToastStore';

export function ToastContainer() {
  const { toasts, dismissToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-20 sm:bottom-6 right-4 left-4 sm:left-auto sm:w-96 z-50 flex flex-col gap-2 pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const isError = toast.variant === 'error';
        const isInfo = toast.variant === 'info';
        const Icon = isError ? AlertCircle : isInfo ? Info : CheckCircle2;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium bg-white ${
              isError
                ? 'border-red-300 text-red-800'
                : isInfo
                ? 'border-slate-300 text-slate-800'
                : 'border-primary-border text-slate-900'
            }`}
          >
            <Icon
              size={18}
              strokeWidth={1.75}
              className={
                isError ? 'text-red-600 shrink-0' : isInfo ? 'text-slate-600 shrink-0' : 'text-primary shrink-0'
              }
            />
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Fermer la notification"
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X size={16} strokeWidth={1.75} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
