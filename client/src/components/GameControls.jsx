import React, { useMemo } from 'react';

export function GameControls({
  calledNumbers = [],
  isYourTurn = false,
  disabled = false,
  onCallNumber
}) {
  const calledSet = useMemo(() => new Set(calledNumbers), [calledNumbers]);
  const allNumbers = useMemo(
    () => Array.from({ length: 25 }, (_, i) => i + 1),
    []
  );

  return (
    <div className="surface-card" style={{ padding: 16 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12
        }}
      >
        <h3 className="section-label">CALL A NUMBER</h3>
        <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#707277' }}>
          {isYourTurn ? 'Tap any available number' : 'Locked until your turn'}
        </span>
      </div>

      <div className="call-grid" role="group" aria-label="Numbers 1 to 25">
        {allNumbers.map((num) => {
          const isCalled = calledSet.has(num);
          const canClick = isYourTurn && !isCalled && !disabled;

          return (
            <button
              key={num}
              type="button"
              className={`call-btn ${isCalled ? 'is-called' : ''}`}
              disabled={!canClick}
              onClick={() => canClick && onCallNumber?.(num)}
              aria-label={`Call number ${num}${isCalled ? ', already called' : ''}`}
            >
              {num}
            </button>
          );
        })}
      </div>
    </div>
  );
}

