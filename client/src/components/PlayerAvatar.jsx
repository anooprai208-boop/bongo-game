import React from 'react';
import { getInitials } from '../game/bongoEngine.js';

export function PlayerAvatar({ name, size = 'md', muted = false }) {
  const sizeClass =
    size === 'sm' ? 'avatar-sm' : size === 'lg' ? 'avatar-lg' : 'avatar-md';

  return (
    <span
      className={`avatar ${sizeClass}`}
      style={
        muted
          ? { background: '#C8C9CC', color: '#252629', borderColor: '#B8BCC2' }
          : undefined
      }
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}

