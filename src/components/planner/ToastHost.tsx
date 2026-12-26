import { CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../../types/planner';

interface ToastHostProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastHost({ toasts, onDismiss }: ToastHostProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="animate-toast-in pointer-events-auto flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg bg-[#242424] border border-white/[0.14] shadow-xl text-xs text-[#F2EFE9]"
        >
          <div className="flex items-center gap-2 min-w-0">
            {toast.tone === 'sage' ? (
              <CheckCircle2 className="w-4 h-4 text-[#A7C99C] shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-[#F3E1B4] shrink-0" />
            )}
            <span className="truncate">{toast.text}</span>
          </div>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => onDismiss(toast.id)}
            className="text-[#8E8A82] hover:text-[#F2EFE9] cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
