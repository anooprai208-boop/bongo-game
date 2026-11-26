import React, { useState } from 'react';
import {
  BookOpen,
  Bot,
  Check,
  Edit3,
  Hash,
  PlusSquare,
  Volume2,
  VolumeX,
  Zap
} from 'lucide-react';
import { Logo } from '../components/Logo.jsx';
import { PlayerAvatar } from '../components/PlayerAvatar.jsx';

export function MainMenu({
  playerName,
  onChangeName,
  soundEnabled,
  onToggleSound,
  onOpenCreate,
  onOpenJoin,
  onQuickMatch,
  isQuickMatching,
  onStartPractice,
  onOpenRules
}) {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(playerName);

  const commitName = (e) => {
    e?.preventDefault();
    const cleaned = draftName.trim().slice(0, 20);
    if (cleaned) {
      onChangeName(cleaned);
    } else {
      setDraftName(playerName);
    }
    setEditingName(false);
  };

  return (
    <main className="lobby-page">
      <div className="lobby-container">
        <div className="lobby-hero">
          <Logo size="lg" showTagline />
        </div>

        {/* Player Profile Bar */}
        <section className="surface-card lobby-profile-bar" aria-label="Player Profile">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <PlayerAvatar name={playerName} size="md" />
            <div style={{ minWidth: 0 }}>
              <div className="section-label">PLAYER PROFILE</div>
              {editingName ? (
                <form
                  onSubmit={commitName}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}
                >
                  <input
                    className="input-field"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    maxLength={20}
                    autoFocus
                    style={{ padding: '6px 10px', fontSize: '0.88rem', width: 175 }}
                  />
                  <button
                    type="submit"
                    className="icon-btn"
                    style={{ width: 32, height: 32 }}
                    aria-label="Save player name"
                  >
                    <Check size={15} />
                  </button>
                </form>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    marginTop: 2
                  }}
                >
                  <span style={{ fontWeight: 700, fontSize: '1.02rem' }}>{playerName}</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setDraftName(playerName);
                      setEditingName(true);
                    }}
                    style={{ padding: '3px 7px' }}
                    aria-label="Edit player name"
                  >
                    <Edit3 size={13} />
                    <span>Edit</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onToggleSound}
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            <span>Sound: {soundEnabled ? 'On' : 'Off'}</span>
          </button>
        </section>

        {/* Three Main Multiplayer Options */}
        <section className="lobby-actions-grid" aria-label="Multiplayer Modes">
          <button
            type="button"
            className="mode-card featured"
            onClick={onOpenCreate}
          >
            <div className="mode-icon-wrap">
              <PlusSquare size={20} />
            </div>
            <div>
              <h2 className="mode-title">CREATE ROOM</h2>
              <p className="mode-desc">
                Host a private 2–4 player match and invite friends with a room code.
              </p>
            </div>
          </button>

          <button
            type="button"
            className="mode-card"
            onClick={onOpenJoin}
          >
            <div className="mode-icon-wrap">
              <Hash size={20} />
            </div>
            <div>
              <h2 className="mode-title">JOIN ROOM</h2>
              <p className="mode-desc">
                Enter an existing 5-character room code to join a waiting lobby.
              </p>
            </div>
          </button>

          <button
            type="button"
            className="mode-card"
            disabled={isQuickMatching}
            onClick={onQuickMatch}
          >
            <div className="mode-icon-wrap">
              <Zap size={20} />
            </div>
            <div>
              <h2 className="mode-title">
                {isQuickMatching ? 'MATCHING...' : 'QUICK MATCH'}
              </h2>
              <p className="mode-desc">
                {isQuickMatching
                  ? 'Searching for an available waiting room...'
                  : 'Automatically join an open lobby or start a public room.'}
              </p>
            </div>
          </button>
        </section>

        {/* Practice Mode, Rules, Sound */}
        <section className="lobby-secondary-row" aria-label="Additional Options">
          <button
            type="button"
            className="btn btn-secondary btn-lg"
            onClick={onStartPractice}
            style={{ justifyContent: 'flex-start' }}
          >
            <Bot size={18} />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.9rem', fontWeight: 700 }}>PRACTICE MODE</div>
              <div style={{ fontSize: '0.74rem', color: '#707277', fontWeight: 500 }}>
                Offline 1v1 vs strategic AI
              </div>
            </div>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-lg"
            onClick={onOpenRules}
          >
            <BookOpen size={17} />
            <span>How to Play</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-lg"
            onClick={onToggleSound}
          >
            {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
            <span>{soundEnabled ? 'Audio Enabled' : 'Audio Muted'}</span>
          </button>
        </section>
      </div>
    </main>
  );
}

