import React, { useEffect, useState } from 'react';
import { Check, Lock, RotateCcw, Shuffle } from 'lucide-react';
import { generateRandomBoard } from '../game/bongoEngine.js';
import { NumberBoard } from '../components/NumberBoard.jsx';
import { PlayerAvatar } from '../components/PlayerAvatar.jsx';

export function BoardSetup({
  roomState,
  selfId,
  onUpdateBoard,
  onLockBoard,
  onNotify
}) {
  const selfPlayer = roomState.players.find((p) => p.id === selfId);
  const [localBoard, setLocalBoard] = useState(
    () => selfPlayer?.board || generateRandomBoard()
  );
  const [submitting, setSubmitting] = useState(false);
  const [countdownLeft, setCountdownLeft] = useState(3);

  const isLocked = Boolean(selfPlayer?.boardLocked);
  const isCountdown = roomState.status === 'COUNTDOWN';

  useEffect(() => {
    if (selfPlayer?.board && isLocked) {
      setLocalBoard(selfPlayer.board);
    }
  }, [selfPlayer?.board, isLocked]);

  useEffect(() => {
    if (!isCountdown || !roomState.countdownEndsAt) return;
    const updateTick = () => {
      const remaining = Math.max(
        1,
        Math.ceil((roomState.countdownEndsAt - Date.now()) / 1000)
      );
      setCountdownLeft(remaining);
    };
    updateTick();
    const interval = setInterval(updateTick, 150);
    return () => clearInterval(interval);
  }, [isCountdown, roomState.countdownEndsAt]);

  const applyNewBoard = async (nextBoard) => {
    if (isLocked || isCountdown) return;
    setLocalBoard(nextBoard);
    const res = await onUpdateBoard?.(nextBoard);
    if (res && !res.ok && res.error) {
      onNotify?.(res.error);
    }
  };

  const handleSwapCells = (idxA, idxB) => {
    if (isLocked || isCountdown) return;
    const next = [...localBoard];
    [next[idxA], next[idxB]] = [next[idxB], next[idxA]];
    applyNewBoard(next);
  };

  const handleRandomize = () => {
    applyNewBoard(generateRandomBoard());
  };

  const handleReset = () => {
    applyNewBoard(generateRandomBoard());
    onNotify?.('Board reset to a fresh randomized arrangement.');
  };

  const handleLockReady = async () => {
    if (isLocked || isCountdown) return;
    setSubmitting(true);
    const res = await onLockBoard?.(localBoard);
    setSubmitting(false);
    if (res && !res.ok && res.error) {
      onNotify?.(res.error);
    }
  };

  return (
    <main className="page-wrap">
      {isCountdown && (
        <div
          className="dark-panel"
          style={{
            padding: '16px 22px',
            marginBottom: 18,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12
          }}
        >
          <div>
            <div className="section-label" style={{ color: '#D5D7DA' }}>
              ALL BOARDS LOCKED
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 700, marginTop: 2 }}>
              Match starting in {countdownLeft}...
            </div>
          </div>
          <div
            className="tabular-nums"
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: 'rgba(255, 255, 255, 0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.4rem',
              fontWeight: 800
            }}
          >
            {countdownLeft}
          </div>
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 20,
          alignItems: 'start'
        }}
      >
        <section className="surface-elevated" style={{ padding: 22 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              marginBottom: 14
            }}
          >
            <div>
              <p className="section-label">BOARD SETUP</p>
              <h1 style={{ margin: '4px 0 0', fontSize: '1.35rem', fontWeight: 800 }}>
                Arrange Your 5×5 Grid
              </h1>
            </div>
            <span className={`badge ${isLocked ? 'badge-dark' : ''}`}>
              {isLocked ? (
                <>
                  <Lock size={12} /> LOCKED
                </>
              ) : (
                'EDITING'
              )}
            </span>
          </div>

          <p style={{ margin: '0 0 18px', fontSize: '0.86rem', color: '#707277' }}>
            {isLocked
              ? 'Your board is locked in. Waiting for other players to finish setup.'
              : 'Drag and drop numbers between cells, or click any two cells to swap them.'}
          </p>

          <NumberBoard
            board={localBoard}
            editable={!isLocked && !isCountdown}
            locked={isLocked || isCountdown}
            onSwapCells={handleSwapCells}
          />

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              gap: 10,
              marginTop: 20
            }}
          >
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={isLocked || isCountdown}
                onClick={handleRandomize}
              >
                <Shuffle size={16} />
                <span>Randomize</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={isLocked || isCountdown}
                onClick={handleReset}
              >
                <RotateCcw size={16} />
                <span>Reset</span>
              </button>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={isLocked || isCountdown || submitting}
              onClick={handleLockReady}
            >
              <Check size={16} />
              <span>{isLocked ? 'Ready & Locked' : 'Ready'}</span>
            </button>
          </div>
        </section>

        <section className="surface-card" style={{ padding: 20 }}>
          <h2 className="section-label" style={{ marginBottom: 14 }}>
            PLAYER READINESS
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {roomState.players.map((p) => (
              <div
                key={p.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: '#F7F8F9',
                  border: `1px solid ${p.id === selfId ? '#292A2D' : '#D5D7DA'}`
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <PlayerAvatar name={p.name} size="sm" muted={!p.connected} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                      {p.name}
                      {p.id === selfId ? ' (You)' : ''}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#707277' }}>
                      {!p.connected
                        ? 'Disconnected'
                        : p.boardLocked
                        ? 'Board locked'
                        : 'Arranging numbers...'}
                    </div>
                  </div>
                </div>

                <span className={`badge ${p.boardLocked ? 'badge-dark' : 'badge-muted'}`}>
                  {p.boardLocked ? 'READY' : 'SETTING UP'}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

