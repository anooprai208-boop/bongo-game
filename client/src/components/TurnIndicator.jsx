import React from 'react';
import { Clock } from 'lucide-react';
import { formatDuration } from '../game/bongoEngine.js';

export function TurnIndicator({
  isYourTurn,
  activePlayerName,
  round,
  elapsedMs,
  remainingCount
}) {
  return (
    <div
      className={isYourTurn ? 'dark-panel' : 'surface-card'}
      style={{
        padding: '14px 18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12,
        transition: 'background-color 200ms ease, color 200ms ease'
      }}
    >
      <div>
        <div
          style={{
            fontSize: '0.7rem',
            fontWeight: 700,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: isYourTurn ? '#D5D7DA' : '#707277'
          }}
        >
          {isYourTurn ? 'YOUR TURN TO CALL' : 'ACTIVE TURN'}
        </div>
        <div
          style={{
            fontSize: '1.08rem',
            fontWeight: 700,
            marginTop: 2,
            color: isYourTurn ? '#FFFFFF' : '#252629'
          }}
        >
          {isYourTurn
            ? 'Select any remaining number below'
            : `${activePlayerName || 'Opponent'} is choosing...`}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          fontSize: '0.8rem',
          fontWeight: 600,
          color: isYourTurn ? '#E7E8EA' : '#707277'
        }}
      >
        <span className="tabular-nums">Round {round}</span>
        <span className="tabular-nums">{remainingCount} left</span>
        <span
          className="tabular-nums"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
        >
          <Clock size={14} />
          {formatDuration(elapsedMs)}
        </span>
      </div>
    </div>
  );
}

