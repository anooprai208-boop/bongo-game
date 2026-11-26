import React, { useMemo } from 'react';
import { WifiOff } from 'lucide-react';
import { getCompletedCellIndices } from '../game/bongoEngine.js';
import { PlayerAvatar } from './PlayerAvatar.jsx';

export function OpponentBoard({ opponent, isCurrentTurn }) {
  const completedCellSet = useMemo(
    () => getCompletedCellIndices(opponent.completedLines || []),
    [opponent.completedLines]
  );

  const cells = opponent.board
    ? opponent.board
    : opponent.markedMask || Array(25).fill(false);

  return (
    <div
      className="surface-card"
      style={{
        padding: 14,
        borderColor: isCurrentTurn ? '#292A2D' : '#D5D7DA',
        boxShadow: isCurrentTurn ? '0 0 0 2px rgba(41, 42, 45, 0.1)' : undefined
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          marginBottom: 10
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
          <PlayerAvatar
            name={opponent.name}
            size="sm"
            muted={!opponent.connected}
          />
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontWeight: 700,
                fontSize: '0.88rem',
                color: '#252629',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {opponent.name}
            </div>
            <div style={{ fontSize: '0.72rem', color: '#707277' }}>
              {!opponent.connected ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <WifiOff size={11} /> Disconnected
                </span>
              ) : isCurrentTurn ? (
                'Calling number...'
              ) : (
                'Waiting'
              )}
            </div>
          </div>
        </div>

        <span className={`badge tabular-nums ${opponent.lineCount >= 4 ? 'badge-dark' : ''}`}>
          {opponent.lineCount} / 5
        </span>
      </div>

      <div className="line-segments" style={{ marginBottom: 10 }}>
        {[0, 1, 2, 3, 4].map((slot) => (
          <div
            key={slot}
            className={`line-segment ${slot < opponent.lineCount ? 'filled' : ''}`}
          />
        ))}
      </div>

      <div className="opponent-grid" aria-label={`${opponent.name} board progress`}>
        {cells.map((cellVal, idx) => {
          const isMarked = opponent.board
            ? opponent.markedMask?.[idx]
            : Boolean(cellVal);
          const inLine = completedCellSet.has(idx);
          return (
            <div
              key={idx}
              className={`opponent-cell ${isMarked ? 'is-marked' : ''} ${
                inLine ? 'in-line' : ''
              }`}
            >
              {opponent.board ? cellVal : isMarked ? '✓' : '·'}
            </div>
          );
        })}
      </div>
    </div>
  );
}

