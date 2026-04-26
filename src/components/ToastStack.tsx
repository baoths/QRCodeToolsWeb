import type { ToastMessage } from "../types";

interface ToastStackProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
  dismissLabel: string;
}

export const ToastStack = ({ toasts, onDismiss, dismissLabel }: ToastStackProps) => (
  <div className="toast-stack" aria-live="polite" aria-atomic="false">
    {toasts.map((toast) => (
      <div key={toast.id} className={`toast toast-${toast.kind}`} role="status">
        <p>{toast.message}</p>
        <button type="button" onClick={() => onDismiss(toast.id)} aria-label={dismissLabel}>
          x
        </button>
      </div>
    ))}
  </div>
);
