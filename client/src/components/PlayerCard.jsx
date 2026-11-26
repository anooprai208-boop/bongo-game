import React from 'react';
import { Crown, Check, WifiOff } from 'lucide-react';
import { PlayerAvatar } from './PlayerAvatar.jsx';

export function PlayerCard({ player, isSelf, slotNumber }) {
  if (!player) {
    return (
      <div className="player-card is-empty">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <PlayerAvatar name={`P${slotNumber}`} size="md" muted />
          <div>
            <div style={{ fontWeight: 600, fontSize: '0.94rem', color: '#707277' }}>
              Player {slotNumber}
            </div>
            <div style={{ fontSize: '0.78rem', color: '#8E9197' }}>
              Waiting for player to join
            </div>
          </div>
        </div>
        <span className="badge badge-muted">EMPTY</span>
      </div>
    );
  }

  return (
    <div className={`player-card ${isSelf ? 'is-self' : ''}`}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
        <PlayerAvatar name={player.name} size="md" muted={!player.connected} />
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontWeight: 700,
              fontSize: '0.96rem',
              color: '#252629'
            }}
          >
            <span
              style={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {player.name}
            </span>
            {isSelf && (
              <span style={{ fontSize: '0.74rem', fontWeight: 600, color: '#707277' }}>
                (You)
              </span>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
            {player.isHost && (
              <span className="badge" style={{ padding: '2px 8px', fontSize: '0.68rem' }}>
                <Crown size={11} />
                HOST
              </span>
            )}
            {!player.connected && (
              <span className="badge badge-muted" style={{ padding: '2px 8px', fontSize: '0.68rem' }}>
                <WifiOff size={11} />
                DISCONNECTED
              </span>
            )}
          </div>
        </div>
      </div>

      <div>
        {!player.connected ? (
          <span className="badge badge-muted">OFFLINE</span>
        ) : player.lobbyReady ? (
          <span className="badge badge-dark">
            <Check size={12} />
            READY
          </span>
        ) : (
          <span className="badge badge-muted">WAITING</span>
        )}
      </div>
    </div>
  );
}

