import React from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ExternalLink, X } from 'lucide-react';

export interface ToastAction {
  label: string;
  to?: string;
  onClick?: () => void;
}

export interface ToastMessage {
  id: string;
  text: string;
  action?: ToastAction;
}

export type NotifyPayload =
  | string
  | {
      text: string;
      action?: ToastAction;
      durationMs?: number;
    };

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  return (
    <div
      aria-live="polite"
      className="fixed top-4 right-4 sm:top-6 sm:right-6 z-50 flex flex-col gap-2 max-w-[calc(100vw-2rem)] sm:max-w-md pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            role="status"
            initial={{ opacity: 0, x: 24, scale: 0.98 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, scale: 0.98 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="pointer-events-auto flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-[var(--text-primary)] text-[var(--bg-primary)] shadow-xl text-xs font-medium tracking-tight border border-[var(--border-strong)]/30"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Check className="w-3.5 h-3.5 shrink-0 text-[var(--accent-brand)]" strokeWidth={2.25} />
              <span className="break-words">{toast.text}</span>
            </span>

            <div className="flex items-center gap-2.5 shrink-0">
              {toast.action?.to ? (
                <Link
                  to={toast.action.to}
                  onClick={() => onDismiss(toast.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm bg-[var(--bg-primary)] text-[var(--text-primary)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 text-[11px] font-semibold"
                >
                  <span>{toast.action.label}</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              ) : toast.action?.onClick ? (
                <button
                  type="button"
                  onClick={() => {
                    toast.action?.onClick?.();
                    onDismiss(toast.id);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm bg-[var(--bg-primary)] text-[var(--text-primary)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 text-[11px] font-semibold cursor-pointer"
                >
                  <span>{toast.action.label}</span>
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss notification"
                className="p-1 opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
