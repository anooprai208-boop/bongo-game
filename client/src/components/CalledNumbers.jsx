import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export function CalledNumbers({ calledNumbers = [] }) {
  const [expanded, setExpanded] = useState(false);

  const recentTen = [...calledNumbers].reverse().slice(0, 10);
  const allChronological = [...calledNumbers].reverse();
  const displayList = expanded ? allChronological : recentTen;

  return (
    <div className="surface-card" style={{ padding: 16 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 10
        }}
      >
        <h3 className="section-label">
          CALLED NUMBERS ({calledNumbers.length} / 25)
        </h3>
        {calledNumbers.length > 10 && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setExpanded((prev) => !prev)}
            style={{ padding: '4px 8px' }}
          >
            {expanded ? (
              <>
                <span>Show Last 10</span>
                <ChevronUp size={14} />
              </>
            ) : (
              <>
                <span>View All</span>
                <ChevronDown size={14} />
              </>
            )}
          </button>
        )}
      </div>

      {displayList.length === 0 ? (
        <p style={{ margin: 0, fontSize: '0.84rem', color: '#8E9197' }}>
          No numbers called yet. Waiting for the opening call.
        </p>
      ) : (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 6,
            alignItems: 'center'
          }}
        >
          {displayList.map((num, idx) => {
            const isLatest = idx === 0;
            return (
              <span
                key={num}
                className="tabular-nums"
                style={{
                  minWidth: 32,
                  height: 30,
                  padding: '0 8px',
                  borderRadius: 8,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  background: isLatest ? '#292A2D' : '#F1F2F3',
                  color: isLatest ? '#FFFFFF' : '#252629',
                  border: `1px solid ${isLatest ? '#292A2D' : '#D5D7DA'}`
                }}
              >
                {num}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

