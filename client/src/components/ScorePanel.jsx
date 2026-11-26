import React from 'react';
import { getLinesByIds } from '../game/bongoEngine.js';

export function ScorePanel({ players = [], selfId, currentTurnPlayerId }) {
  const sorted = [...players].sort((a, b) => {
    if (b.lineCount !== a.lineCount) return b.lineCount - a.lineCount;
    return a.id === selfId ? -1 : 1;
  });

  const selfPlayer = players.find((p) => p.id === selfId);
  const completedLineDetails = getLinesByIds(selfPlayer?.completedLines || []);

  return (
    <div className="surface-card" style={{ padding: 16 }}>
      <h3 className="section-label" style={{ marginBottom: 12 }}>
        MATCH STANDINGS
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {sorted.map((p, index) => {
          const isTurn = p.id === currentTurnPlayerId;
          const isSelf = p.id === selfId;
          return (
            <div
              key={p.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '9px 12px',
                borderRadius: 10,
                background: isTurn ? '#E7E8EA' : '#F7F8F9',
                border: `1px solid ${isSelf ? '#292A2D' : '#D5D7DA'}`
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <span
                  className="tabular-nums"
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    color: '#707277',
                    width: 18
                  }}
                >
                  #{index + 1}
                </span>
                <span
                  style={{
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    color: '#252629',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {p.name}
                  {isSelf ? ' (You)' : ''}
                </span>
              </div>

              <span className={`badge tabular-nums ${p.lineCount >= 5 ? 'badge-dark' : ''}`}>
                {p.lineCount} / 5
              </span>
            </div>
          );
        })}
      </div>

      {completedLineDetails.length > 0 && (
        <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #E7E8EA' }}>
          <div className="section-label" style={{ marginBottom: 8 }}>
            YOUR COMPLETED LINES
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {completedLineDetails.map((line) => (
              <span key={line.id} className="badge" style={{ fontSize: '0.68rem' }}>
                {line.label}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

