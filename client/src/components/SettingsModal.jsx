import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';

export function SettingsModal({
  isOpen,
  playerName,
  soundEnabled,
  onSaveName,
  onToggleSound,
  onClose
}) {
  const [nameInput, setNameInput] = useState(playerName || '');

  useEffect(() => {
    if (isOpen) {
      setNameInput(playerName || '');
    }
  }, [isOpen, playerName]);

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    const cleaned = nameInput.trim().slice(0, 20);
    if (cleaned) {
      onSaveName(cleaned);
    }
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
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
            <p className="section-label">PREFERENCES</p>
            <h2 id="settings-title" style={{ margin: '4px 0 0', fontSize: '1.35rem' }}>
              Settings
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close settings"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <label
              htmlFor="settings-name"
              style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, marginBottom: 6 }}
            >
              Player Profile Name
            </label>
            <input
              id="settings-name"
              className="input-field"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={20}
              placeholder="Enter display name"
            />
            <span style={{ display: 'block', fontSize: '0.75rem', color: '#707277', marginTop: 6 }}>
              Saved locally in your browser. Takes effect on your next room join or creation.
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 16px',
              borderRadius: 14,
              background: '#F7F8F9',
              border: '1px solid #D5D7DA'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Sound Effects</div>
                <div style={{ fontSize: '0.76rem', color: '#707277' }}>
                  Subtle cues for calls, lines, and victory
                </div>
              </div>
            </div>

            <button
              type="button"
              className={`btn btn-sm ${soundEnabled ? 'btn-primary' : 'btn-secondary'}`}
              onClick={onToggleSound}
            >
              {soundEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

