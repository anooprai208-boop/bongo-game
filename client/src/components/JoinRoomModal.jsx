import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

export function JoinRoomModal({
  isOpen,
  defaultName,
  onClose,
  onSubmit,
  isSubmitting
}) {
  const [name, setName] = useState(defaultName || '');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName(defaultName || '');
      setCode('');
      setError('');
    }
  }, [isOpen, defaultName]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanedName = name.trim();
    const cleanedCode = code.trim().toUpperCase();
    if (!cleanedName) {
      setError('Please enter a display name.');
      return;
    }
    if (!cleanedCode) {
      setError('Please enter a room code.');
      return;
    }
    setError('');
    const errMsg = await onSubmit({ code: cleanedCode, playerName: cleanedName });
    if (errMsg) {
      setError(errMsg);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="join-room-title"
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 18
          }}
        >
          <div>
            <p className="section-label">ENTER CODE</p>
            <h2 id="join-room-title" style={{ margin: '4px 0 0', fontSize: '1.35rem' }}>
              Join Room
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label
              htmlFor="join-name"
              style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}
            >
              Username
            </label>
            <input
              id="join-name"
              className="input-field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              placeholder="Enter your name"
            />
          </div>

          <div>
            <label
              htmlFor="join-code"
              style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}
            >
              Room Code
            </label>
            <input
              id="join-code"
              className="input-field tabular-nums"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              maxLength={8}
              placeholder="e.g. B7K92"
              style={{ letterSpacing: '0.16em', fontWeight: 700, textTransform: 'uppercase' }}
              autoFocus
            />
          </div>

          {error && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: '#E7E8EA',
                border: '1px solid #B8BCC2',
                fontSize: '0.84rem',
                fontWeight: 600,
                color: '#252629'
              }}
            >
              {error}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Joining...' : 'Join Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

