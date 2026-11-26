import React from 'react';
import { AlertCircle } from 'lucide-react';

export function ConfirmLeaveModal({ isOpen, onConfirm, onCancel }) {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="leave-confirm-title"
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <AlertCircle size={20} />
          <h2 id="leave-confirm-title" style={{ margin: 0, fontSize: '1.2rem' }}>
            Leave Active Match?
          </h2>
        </div>
        <p style={{ margin: '0 0 20px', fontSize: '0.9rem', color: '#707277', lineHeight: 1.5 }}>
          Your current match is still in progress. Leaving now will forfeit your seat in this room.
        </p>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Stay in Match
          </button>
          <button type="button" className="btn btn-primary" onClick={onConfirm}>
            Leave Match
          </button>
        </div>
      </div>
    </div>
  );
}

