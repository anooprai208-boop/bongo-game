import React from 'react';

export function Logo({ size = 'md', showTagline = false }) {
  const isLarge = size === 'lg';
  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: isLarge ? 'center' : 'flex-start',
        gap: isLarge ? 10 : 2
      }}
    >
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: isLarge ? 12 : 8 }}>
        <div
          aria-hidden="true"
          style={{
            width: isLarge ? 42 : 30,
            height: isLarge ? 42 : 30,
            borderRadius: isLarge ? 12 : 8,
            background: '#292A2D',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: isLarge ? 3 : 2,
            padding: isLarge ? 7 : 5,
            boxShadow: '0 2px 6px rgba(37, 38, 41, 0.14)'
          }}
        >
          {[1, 0, 1, 0, 1, 0, 1, 0, 1].map((filled, idx) => (
            <span
              key={idx}
              style={{
                borderRadius: 2,
                background: filled ? '#FFFFFF' : 'rgba(255, 255, 255, 0.28)'
              }}
            />
          ))}
        </div>
        <span
          style={{
            fontSize: isLarge ? '2.65rem' : '1.25rem',
            fontWeight: 800,
            letterSpacing: isLarge ? '0.16em' : '0.12em',
            color: '#252629',
            lineHeight: 1
          }}
        >
          BONGO
        </span>
      </div>
      {showTagline && (
        <p className="lobby-subtitle">CALL NUMBERS. COMPLETE LINES. WIN.</p>
      )}
    </div>
  );
}

