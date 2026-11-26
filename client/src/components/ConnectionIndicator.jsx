import React from 'react';

export function ConnectionIndicator({ status, compact = false }) {
  const label =
    status === 'connected'
      ? 'Connected'
      : status === 'connecting'
      ? 'Connecting'
      : 'Offline';

  const dotClass =
    status === 'connected'
      ? 'status-dot'
      : status === 'connecting'
      ? 'status-dot connecting'
      : 'status-dot offline';

  return (
    <span
      className="badge badge-muted"
      title={`Server connection: ${label}`}
      style={{ gap: 6 }}
    >
      <span className={dotClass} />
      {!compact && <span>{label}</span>}
    </span>
  );
}

