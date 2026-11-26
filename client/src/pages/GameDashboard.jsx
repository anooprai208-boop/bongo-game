import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Award } from 'lucide-react';
import { NumberBoard } from '../components/NumberBoard.jsx';
import { OpponentBoard } from '../components/OpponentBoard.jsx';
import { CalledNumbers } from '../components/CalledNumbers.jsx';
import { TurnIndicator } from '../components/TurnIndicator.jsx';
import { ScorePanel } from '../components/ScorePanel.jsx';
import { GameControls } from '../components/GameControls.jsx';
import { VictoryScreen } from '../components/VictoryScreen.jsx';
import { PlayerAvatar } from '../components/PlayerAvatar.jsx';
import { soundEngine } from '../game/soundEngine.js';

export function GameDashboard({
  roomState,
  selfId,
  onCallNumber,
  onRematch,
  onReturnLobby,
  onNotify
}) {
  const [mobileTab, setMobileTab] = useState('board'); // 'board' | 'call' | 'opponents'
  const [elapsedMs, setElapsedMs] = useState(0);
  const [calling, setCalling] = useState(false);
  const [lineBanner, setLineBanner] = useState(null);
  const [newlyCompletedIds, setNewlyCompletedIds] = useState([]);

  const prevCallCountRef = useRef(0);
  const prevSelfLinesRef = useRef(new Set());
  const prevTurnIdRef = useRef(null);
  const bannerTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) {
        clearTimeout(bannerTimerRef.current);
      }
    };
  }, []);

  const selfPlayer = useMemo(
    () => roomState.players.find((p) => p.id === selfId),
    [roomState.players, selfId]
  );

  const opponents = useMemo(
    () => roomState.players.filter((p) => p.id !== selfId),
    [roomState.players, selfId]
  );

  const activePlayer = useMemo(
    () => roomState.players.find((p) => p.id === roomState.currentTurnPlayerId),
    [roomState.players, roomState.currentTurnPlayerId]
  );

  const isYourTurn =
    roomState.status === 'PLAYING' && roomState.currentTurnPlayerId === selfId;
  const lastNumber =
    roomState.calledNumbers.length > 0
      ? roomState.calledNumbers[roomState.calledNumbers.length - 1]
      : null;

  // Live match timer
  useEffect(() => {
    if (!roomState.startedAt) return;
    const update = () => {
      const endPoint = roomState.endedAt || Date.now();
      setElapsedMs(Math.max(0, endPoint - roomState.startedAt));
    };
    update();
    if (roomState.status === 'FINISHED') return;
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [roomState.startedAt, roomState.endedAt, roomState.status]);

  // Sound & line completion animations when game state updates
  useEffect(() => {
    const callCount = roomState.calledNumbers.length;
    const currentLines = selfPlayer?.completedLines || [];
    const newlyCompleted = currentLines.filter(
      (id) => !prevSelfLinesRef.current.has(id)
    );

    if (callCount > prevCallCountRef.current) {
      if (newlyCompleted.length > 0) {
        soundEngine.playLineCompleted();
        setNewlyCompletedIds(newlyCompleted);
        setLineBanner({
          title: 'LINE COMPLETED',
          subtitle: `${currentLines.length} / 5 LINES`
        });
        if (bannerTimerRef.current) {
          clearTimeout(bannerTimerRef.current);
        }
        bannerTimerRef.current = setTimeout(() => {
          setLineBanner(null);
          setNewlyCompletedIds([]);
          bannerTimerRef.current = null;
        }, 2600);
      } else {
        soundEngine.playNumberCalled();
        setTimeout(() => soundEngine.playNumberMarked(), 90);
      }
    }

    if (
      roomState.status === 'PLAYING' &&
      prevTurnIdRef.current &&
      prevTurnIdRef.current !== roomState.currentTurnPlayerId &&
      roomState.currentTurnPlayerId === selfId
    ) {
      soundEngine.playTurnChanged();
    }

    if (roomState.status === 'FINISHED' && callCount > prevCallCountRef.current) {
      if (roomState.winnerId === selfId) {
        soundEngine.playVictory();
      } else {
        soundEngine.playDefeat();
      }
    }

    prevCallCountRef.current = callCount;
    prevSelfLinesRef.current = new Set(currentLines);
    prevTurnIdRef.current = roomState.currentTurnPlayerId;
  }, [
    roomState.calledNumbers.length,
    roomState.currentTurnPlayerId,
    roomState.status,
    roomState.winnerId,
    selfId,
    selfPlayer?.completedLines
  ]);

  const handleCall = async (num) => {
    if (!isYourTurn || calling) return;
    setCalling(true);
    const res = await onCallNumber?.(num);
    setCalling(false);
    if (res && !res.ok && res.error) {
      onNotify?.(res.error);
    }
  };

  return (
    <main className="dashboard-wrap">
      {/* Mobile Section Tabs */}
      <div className="mobile-tabs" role="tablist" aria-label="Game view sections">
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'board'}
          className={`mobile-tab-btn ${mobileTab === 'board' ? 'active' : ''}`}
          onClick={() => setMobileTab('board')}
        >
          Your Board ({selfPlayer?.lineCount || 0}/5)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'call'}
          className={`mobile-tab-btn ${mobileTab === 'call' ? 'active' : ''}`}
          onClick={() => setMobileTab('call')}
        >
          Call {isYourTurn ? '• Turn' : ''}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'opponents'}
          className={`mobile-tab-btn ${mobileTab === 'opponents' ? 'active' : ''}`}
          onClick={() => setMobileTab('opponents')}
        >
          Opponents ({opponents.length})
        </button>
      </div>

      <div className="dashboard-grid">
        {/* LEFT COLUMN: Player Info & Personal 5x5 Board */}
        <section
          className={`panel-stack ${mobileTab !== 'board' ? 'mobile-hidden' : ''}`}
          aria-label="Your Board"
        >
          <div className="surface-elevated" style={{ padding: 18 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                marginBottom: 14
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <PlayerAvatar name={selfPlayer?.name} size="md" />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                    {selfPlayer?.name}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#707277' }}>
                    {isYourTurn ? 'Your turn to call' : 'Marked automatically'}
                  </div>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div className="section-label">LINES COMPLETED</div>
                <div
                  className="tabular-nums"
                  style={{ fontSize: '1.25rem', fontWeight: 800, marginTop: 2 }}
                >
                  {selfPlayer?.lineCount || 0} / 5
                </div>
              </div>
            </div>

            <div className="line-segments" style={{ marginBottom: 16 }}>
              {[0, 1, 2, 3, 4].map((slot) => (
                <div
                  key={slot}
                  className={`line-segment ${
                    slot < (selfPlayer?.lineCount || 0) ? 'filled' : ''
                  }`}
                />
              ))}
            </div>

            {lineBanner && (
              <div className="line-banner" style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Award size={18} />
                  <span style={{ fontWeight: 800, fontSize: '0.86rem', letterSpacing: '0.06em' }}>
                    {lineBanner.title}
                  </span>
                </div>
                <span className="tabular-nums" style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                  {lineBanner.subtitle}
                </span>
              </div>
            )}

            {selfPlayer?.board && (
              <NumberBoard
                board={selfPlayer.board}
                calledNumbers={roomState.calledNumbers}
                lastCalledNumber={lastNumber}
                completedLines={selfPlayer.completedLines}
                newlyCompletedLines={newlyCompletedIds}
              />
            )}
          </div>

          <ScorePanel
            players={roomState.players}
            selfId={selfId}
            currentTurnPlayerId={roomState.currentTurnPlayerId}
          />
        </section>

        {/* CENTER COLUMN: Current Number, Turn Indicator, Call Grid, History */}
        <section
          className={`panel-stack ${mobileTab !== 'call' ? 'mobile-hidden' : ''}`}
          aria-label="Number Calling Controls"
        >
          <TurnIndicator
            isYourTurn={isYourTurn}
            activePlayerName={activePlayer?.name}
            round={roomState.round}
            elapsedMs={elapsedMs}
            remainingCount={25 - roomState.calledNumbers.length}
          />

          <div className="surface-card current-number-box">
            <div>
              <div className="section-label">CURRENT NUMBER</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: 4 }}>
                {roomState.lastCall
                  ? `Called by ${
                      roomState.lastCall.calledById === selfId
                        ? 'You'
                        : roomState.lastCall.calledByName
                    }`
                  : 'Waiting for first call'}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#707277', marginTop: 2 }}>
                {roomState.calledNumbers.length} of 25 numbers called
              </div>
            </div>

            <div
              key={lastNumber || 'empty'}
              className={`current-number-badge ${lastNumber ? 'animate-call' : ''}`}
            >
              {lastNumber ?? '—'}
            </div>
          </div>

          <GameControls
            calledNumbers={roomState.calledNumbers}
            isYourTurn={isYourTurn}
            disabled={calling || roomState.status !== 'PLAYING'}
            onCallNumber={handleCall}
          />

          <CalledNumbers calledNumbers={roomState.calledNumbers} />
        </section>

        {/* RIGHT COLUMN: Opponent Boards & Progress */}
        <section
          className={`panel-stack dashboard-opponents-col ${
            mobileTab !== 'opponents' ? 'mobile-hidden' : ''
          }`}
          aria-label="Opponents"
        >
          <div className="surface-card" style={{ padding: '12px 16px' }}>
            <h2 className="section-label">
              OPPONENTS ({opponents.length})
            </h2>
          </div>

          <div className="opponents-responsive-grid">
            {opponents.map((opp) => (
              <OpponentBoard
                key={opp.id}
                opponent={opp}
                isCurrentTurn={roomState.currentTurnPlayerId === opp.id}
              />
            ))}
          </div>
        </section>
      </div>

      {roomState.status === 'FINISHED' && (
        <VictoryScreen
          roomState={roomState}
          selfId={selfId}
          onRematch={onRematch}
          onReturnLobby={onReturnLobby}
        />
      )}
    </main>
  );
}

