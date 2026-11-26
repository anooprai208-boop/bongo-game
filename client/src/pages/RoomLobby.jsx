import React, { useState } from 'react';
import { Check, Copy, LogOut, Play } from 'lucide-react';
import { PlayerCard } from '../components/PlayerCard.jsx';

export function RoomLobby({
  roomState,
  selfId,
  onToggleReady,
  onStartGame,
  onLeaveRoom,
  onNotify
}) {
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  const selfPlayer = roomState.players.find((p) => p.id === selfId);
  const isHost = roomState.hostId === selfId;
  const connectedCount = roomState.players.filter((p) => p.connected).length;
  const allReady =
    roomState.players.length >= 2 &&
    roomState.players.every((p) => p.connected && p.lobbyReady);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomState.code);
      setCopied(true);
      onNotify?.(`Room code ${roomState.code} copied.`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify?.(`Room code: ${roomState.code}`);
    }
  };

  const handleReadyToggle = async () => {
    setBusy(true);
    const res = await onToggleReady({ ready: !selfPlayer?.lobbyReady });
    setBusy(false);
    if (res && !res.ok && res.error) {
      onNotify?.(res.error);
    }
  };

  const handleStart = async () => {
    setBusy(true);
    const res = await onStartGame();
    setBusy(false);
    if (res && !res.ok && res.error) {
      onNotify?.(res.error);
    }
  };

  const slots = Array.from({ length: roomState.maxPlayers }, (_, idx) => {
    return roomState.players[idx] || null;
  });

  return (
    <main className="page-wrap">
      <div className="surface-elevated room-code-banner">
        <div>
          <p className="section-label">
            {roomState.isQuickMatch ? 'QUICK MATCH LOBBY' : 'ROOM CODE'}
          </p>
          <div className="room-code-value tabular-nums">{roomState.code}</div>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#707277' }}>
            {roomState.players.length} of {roomState.maxPlayers} players joined ·{' '}
            {roomState.players.length < 2
              ? 'Waiting for at least 1 more player...'
              : allReady
              ? 'All players ready — host can start the match'
              : 'Waiting for all players to ready up'}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={handleCopyCode}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            <span>{copied ? 'Copied' : 'Copy Code'}</span>
          </button>

          <button type="button" className="btn btn-ghost" onClick={onLeaveRoom}>
            <LogOut size={16} />
            <span>Leave Room</span>
          </button>
        </div>
      </div>

      <section aria-label="Room Players">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 12
          }}
        >
          <h2 className="section-label">PLAYERS ({connectedCount} ONLINE)</h2>
        </div>

        <div className="players-grid">
          {slots.map((player, idx) => (
            <PlayerCard
              key={player ? player.id : `empty-${idx}`}
              player={player}
              isSelf={player?.id === selfId}
              slotNumber={idx + 1}
            />
          ))}
        </div>
      </section>

      <div
        className="surface-card"
        style={{
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        <div style={{ fontSize: '0.88rem', color: '#707277' }}>
          {isHost
            ? 'Ready up and start once 2–4 players are ready.'
            : 'Ready up and wait for the host to launch board setup.'}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className={`btn ${selfPlayer?.lobbyReady ? 'btn-secondary' : 'btn-primary'}`}
            disabled={busy}
            onClick={handleReadyToggle}
          >
            <Check size={16} />
            <span>{selfPlayer?.lobbyReady ? 'Unready' : 'Ready Up'}</span>
          </button>

          {isHost && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || !roomState.canStart}
              onClick={handleStart}
            >
              <Play size={16} />
              <span>Start Game</span>
            </button>
          )}
        </div>
      </div>
    </main>
  );
}

