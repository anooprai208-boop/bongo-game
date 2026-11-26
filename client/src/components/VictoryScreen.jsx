import React, { useMemo } from 'react';
import { RotateCcw, Home, Trophy } from 'lucide-react';
import { getLinesByIds } from '../game/bongoEngine.js';
import { NumberBoard } from './NumberBoard.jsx';

const PARTICLE_DATA = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: `${(i * 3.7) % 100}%`,
  size: 6 + (i % 5) * 2,
  delay: `${(i % 7) * 0.22}s`,
  duration: `${2.8 + (i % 4) * 0.65}s`,
  shade: i % 3 === 0 ? '#FFFFFF' : i % 3 === 1 ? '#D5D7DA' : '#8E9197'
}));

export function VictoryScreen({
  roomState,
  selfId,
  onRematch,
  onReturnLobby
}) {
  const winner = useMemo(
    () => roomState.players.find((p) => p.id === roomState.winnerId),
    [roomState]
  );
  const selfPlayer = useMemo(
    () => roomState.players.find((p) => p.id === selfId),
    [roomState, selfId]
  );

  const isWinner = winner?.id === selfId;
  const sortedPlayers = useMemo(
    () => [...roomState.players].sort((a, b) => b.lineCount - a.lineCount),
    [roomState.players]
  );

  const winnerLines = getLinesByIds(winner?.completedLines || []);
  const rematchRequested = Boolean(selfPlayer?.rematchReady);
  const connectedCount = roomState.players.filter((p) => p.connected).length;
  const rematchVotes = roomState.players.filter((p) => p.rematchReady).length;

  return (
    <>
      {isWinner && (
        <div className="victory-particles" aria-hidden="true">
          {PARTICLE_DATA.map((p) => (
            <span
              key={p.id}
              className="victory-particle"
              style={{
                left: p.left,
                width: p.size,
                height: p.size,
                backgroundColor: p.shade,
                animationDelay: p.delay,
                animationDuration: p.duration
              }}
            />
          ))}
        </div>
      )}

      <div className="modal-backdrop">
        <div
          className="modal-card wide"
          role="dialog"
          aria-modal="true"
          aria-labelledby="victory-heading"
        >
          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 14,
                background: '#292A2D',
                color: '#FFFFFF',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12
              }}
            >
              <Trophy size={26} />
            </div>

            <div
              style={{
                fontSize: '0.78rem',
                fontWeight: 800,
                letterSpacing: '0.2em',
                color: '#707277',
                textTransform: 'uppercase'
              }}
            >
              {isWinner ? 'BONGO!' : 'MATCH COMPLETE'}
            </div>
            <h2
              id="victory-heading"
              style={{ margin: '6px 0 6px', fontSize: '1.9rem', fontWeight: 800 }}
            >
              {isWinner ? 'YOU WON' : `${winner?.name || 'Opponent'} Won`}
            </h2>
            <p style={{ margin: 0, fontSize: '0.9rem', color: '#707277' }}>
              {roomState.winReason === 'OPPONENT_LEFT'
                ? 'Victory by opponent forfeit'
                : `${winner?.lineCount || 5} LINES COMPLETED · ${roomState.calledNumbers.length} NUMBERS CALLED`}
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: 18,
              alignItems: 'start',
              marginBottom: 22
            }}
          >
            <div
              style={{
                padding: 14,
                borderRadius: 16,
                background: '#F7F8F9',
                border: '1px solid #D5D7DA'
              }}
            >
              <div className="section-label" style={{ marginBottom: 10 }}>
                FINAL SCORES
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {sortedPlayers.map((p, idx) => (
                  <div
                    key={p.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: p.id === winner?.id ? '#292A2D' : '#FFFFFF',
                      color: p.id === winner?.id ? '#FFFFFF' : '#252629',
                      border: '1px solid #D5D7DA'
                    }}
                  >
                    <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                      #{idx + 1} {p.name}
                      {p.id === selfId ? ' (You)' : ''}
                    </span>
                    <span className="tabular-nums" style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                      {p.lineCount} / 5
                    </span>
                  </div>
                ))}
              </div>

              {winnerLines.length > 0 && (
                <div style={{ marginTop: 12 }}>
                  <div className="section-label" style={{ marginBottom: 6 }}>
                    WINNING LINES
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {winnerLines.map((line) => (
                      <span key={line.id} className="badge" style={{ fontSize: '0.68rem' }}>
                        {line.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {winner?.board && (
              <div
                style={{
                  padding: 14,
                  borderRadius: 16,
                  background: '#F7F8F9',
                  border: '1px solid #D5D7DA'
                }}
              >
                <div className="section-label" style={{ marginBottom: 10 }}>
                  {isWinner ? 'YOUR WINNING BOARD' : `${winner.name.toUpperCase()}'S BOARD`}
                </div>
                <NumberBoard
                  board={winner.board}
                  calledNumbers={roomState.calledNumbers}
                  completedLines={winner.completedLines}
                  compact
                />
              </div>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              paddingTop: 14,
              borderTop: '1px solid #E7E8EA'
            }}
          >
            <button type="button" className="btn btn-secondary" onClick={onReturnLobby}>
              <Home size={16} />
              <span>Return to Lobby</span>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {!roomState.isPractice && rematchVotes > 0 && (
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#707277' }}>
                  Rematch ready: {rematchVotes} / {connectedCount}
                </span>
              )}
              <button
                type="button"
                className="btn btn-primary"
                disabled={rematchRequested || (!roomState.isPractice && connectedCount < 2)}
                onClick={onRematch}
              >
                <RotateCcw size={16} />
                <span>{rematchRequested ? 'Waiting for Opponents...' : 'Rematch'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

