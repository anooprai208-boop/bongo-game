import React, { useEffect, useState } from 'react';
import { X, Users } from 'lucide-react';

export function CreateRoomModal({
  isOpen,
  defaultName,
  onClose,
  onSubmit,
  isSubmitting
}) {
  const [name, setName] = useState(defaultName || '');
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName(defaultName || '');
      setError('');
    }
  }, [isOpen, defaultName]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) {
      setError('Please enter a display name.');
      return;
    }
    setError('');
    const errMsg = await onSubmit({ playerName: cleaned, maxPlayers });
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
        aria-labelledby="create-room-title"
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
            <p className="section-label">PRIVATE MATCH</p>
            <h2 id="create-room-title" style={{ margin: '4px 0 0', fontSize: '1.35rem' }}>
              Create Room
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
              htmlFor="create-name"
              style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}
            >
              Username
            </label>
            <input
              id="create-name"
              className="input-field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              placeholder="Enter your name"
              autoFocus
            />
          </div>

          <div>
            <span
              style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 8 }}
            >
              Maximum Players
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {[2, 3, 4].map((count) => (
                <button
                  key={count}
                  type="button"
                  className={`btn ${maxPlayers === count ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setMaxPlayers(count)}
                >
                  <Users size={15} />
                  <span>{count} Players</span>
                </button>
              ))}
            </div>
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
              {isSubmitting ? 'Creating...' : 'Create Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

