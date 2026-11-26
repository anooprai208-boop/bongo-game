import React from 'react';
import { X } from 'lucide-react';

const STEPS = [
  {
    step: 'STEP 1',
    text: 'Arrange numbers 1–25 in your 5×5 board. Each number appears exactly once.'
  },
  {
    step: 'STEP 2',
    text: 'Players take turns calling numbers from 1 to 25. Each number can only be called once per match.'
  },
  {
    step: 'STEP 3',
    text: 'Everyone marks the called number on their own personal 5×5 board simultaneously.'
  },
  {
    step: 'STEP 4',
    text: 'Complete horizontal rows, vertical columns, or either diagonal. A completed line counts only once.'
  },
  {
    step: 'STEP 5',
    text: 'Complete 5 distinct lines before your opponents.'
  },
  {
    step: 'WIN',
    text: 'The first player to complete 5 distinct lines wins immediately.'
  }
];

const EXAMPLE_BOARD = [
  14, 3, 22, 9, 17,
  8, 19, 1, 25, 11,
  6, 12, 20, 4, 15,
  24, 10, 7, 16, 2,
  5, 21, 13, 18, 23
];
// Highlight Row 1 (indices 0..4) + Main Diagonal (0, 6, 12, 18, 24)
const EXAMPLE_MARKED = new Set([0, 1, 2, 3, 4, 6, 12, 18, 24, 10, 15]);

export function RulesModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card wide"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="rules-title"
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
            <p className="section-label">GAME RULES</p>
            <h2 id="rules-title" style={{ margin: '4px 0 0', fontSize: '1.4rem' }}>
              How to Play BONGO
            </h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close rules"
          >
            <X size={18} />
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: 20,
            alignItems: 'start'
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {STEPS.map((item) => (
              <div
                key={item.step}
                style={{
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: item.step === 'WIN' ? '#292A2D' : '#F7F8F9',
                  color: item.step === 'WIN' ? '#FFFFFF' : '#252629',
                  border: `1px solid ${item.step === 'WIN' ? '#292A2D' : '#E7E8EA'}`
                }}
              >
                <div
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    letterSpacing: '0.12em',
                    color: item.step === 'WIN' ? '#D5D7DA' : '#707277',
                    marginBottom: 2
                  }}
                >
                  {item.step}
                </div>
                <div style={{ fontSize: '0.86rem', lineHeight: 1.4 }}>{item.text}</div>
              </div>
            ))}
          </div>

          <div
            style={{
              padding: 16,
              borderRadius: 16,
              background: '#F7F8F9',
              border: '1px solid #D5D7DA'
            }}
          >
            <div className="section-label" style={{ marginBottom: 10 }}>
              VISUAL BOARD EXAMPLE
            </div>
            <div className="number-board compact" style={{ maxWidth: 230 }}>
              {EXAMPLE_BOARD.map((num, idx) => {
                const marked = EXAMPLE_MARKED.has(idx);
                const inLine = idx < 5 || idx % 6 === 0;
                return (
                  <div
                    key={num}
                    className={`number-cell ${marked ? 'is-called' : ''} ${
                      inLine ? 'in-completed-line' : ''
                    }`}
                    style={{ fontSize: '0.8rem', borderRadius: 7 }}
                  >
                    {num}
                  </div>
                );
              })}
            </div>
            <div
              style={{
                marginTop: 12,
                fontSize: '0.78rem',
                color: '#707277',
                lineHeight: 1.45
              }}
            >
              <strong>12 Possible Lines:</strong> 5 horizontal rows, 5 vertical columns, and 2
              diagonals. The center cell can belong to up to 4 different lines simultaneously.
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}

