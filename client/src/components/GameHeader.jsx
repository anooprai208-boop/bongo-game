import React from 'react';
import { BookOpen, LogOut, Settings, Volume2, VolumeX } from 'lucide-react';
import { Logo } from './Logo.jsx';
import { ConnectionIndicator } from './ConnectionIndicator.jsx';
import { PlayerAvatar } from './PlayerAvatar.jsx';

export function GameHeader({
  playerName,
  connectionStatus,
  soundEnabled,
  onToggleSound,
  onOpenRules,
  onOpenSettings,
  roomCode,
  isPractice,
  onLeave
}) {
  return (
    <header className="game-header">
      <div className="header-left">
        <Logo size="sm" />
        {roomCode && (
          <span className="badge">
            {isPractice ? 'PRACTICE' : `ROOM ${roomCode}`}
          </span>
        )}
      </div>

      <div className="header-right">
        {!isPractice && <ConnectionIndicator status={connectionStatus} />}

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '4px 10px 4px 4px',
            borderRadius: 999,
            background: '#F7F8F9',
            border: '1px solid #D5D7DA'
          }}
        >
          <PlayerAvatar name={playerName} size="sm" />
          <span
            style={{
              fontSize: '0.84rem',
              fontWeight: 600,
              color: '#252629',
              maxWidth: 120,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {playerName}
          </span>
        </div>

        <button
          type="button"
          className="icon-btn"
          onClick={onToggleSound}
          title={soundEnabled ? 'Mute sound' : 'Enable sound'}
          aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
        >
          {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onOpenRules}
          title="How to Play"
          aria-label="How to Play"
        >
          <BookOpen size={17} />
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onOpenSettings}
          title="Settings"
          aria-label="Settings"
        >
          <Settings size={17} />
        </button>

        {onLeave && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onLeave}
          >
            <LogOut size={15} />
            <span>Leave</span>
          </button>
        )}
      </div>
    </header>
  );
}

