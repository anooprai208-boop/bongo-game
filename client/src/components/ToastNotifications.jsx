import React from 'react';
import { X } from 'lucide-react';

export function ToastNotifications({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className="toast-item">
          <span style={{ flex: 1 }}>{toast.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#D5D7DA',
              cursor: 'pointer',
              padding: 2,
              display: 'inline-flex'
            }}
          >
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}

