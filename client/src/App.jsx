import React, { useCallback, useEffect, useState } from 'react';
import { soundEngine } from './game/soundEngine.js';
import { useSocket } from './hooks/useSocket.js';
import { usePracticeGame } from './hooks/usePracticeGame.js';
import { GameHeader } from './components/GameHeader.jsx';
import { ToastNotifications } from './components/ToastNotifications.jsx';
import { CreateRoomModal } from './components/CreateRoomModal.jsx';
import { JoinRoomModal } from './components/JoinRoomModal.jsx';
import { RulesModal } from './components/RulesModal.jsx';
import { SettingsModal } from './components/SettingsModal.jsx';
import { ConfirmLeaveModal } from './components/ConfirmLeaveModal.jsx';
import { MainMenu } from './pages/MainMenu.jsx';
import { RoomLobby } from './pages/RoomLobby.jsx';
import { BoardSetup } from './pages/BoardSetup.jsx';
import { GameDashboard } from './pages/GameDashboard.jsx';

const NAME_STORAGE_KEY = 'bongo_player_name';

function loadPlayerName() {
  try {
    const saved = localStorage.getItem(NAME_STORAGE_KEY);
    if (saved && saved.trim()) return saved.trim().slice(0, 20);
  } catch {
    // Ignore storage error
  }
  return `Player${Math.floor(100 + Math.random() * 900)}`;
}

export function App() {
  const [playerName, setPlayerName] = useState(loadPlayerName);
  const [soundEnabled, setSoundEnabled] = useState(() => soundEngine.isEnabled());
  const [toasts, setToasts] = useState([]);

  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [quickMatching, setQuickMatching] = useState(false);

  const pushToast = useCallback((message) => {
    if (!message) return;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const multiplayer = useSocket({
    onToast: pushToast,
    onPlayerDisconnected: (info) => {
      pushToast(`${info?.playerName || 'A player'} disconnected. Waiting for reconnection...`);
    },
    onPlayerReconnected: (info) => {
      pushToast(`${info?.playerName || 'A player'} reconnected.`);
    }
  });

  const practice = usePracticeGame();

  const activeRoom = practice.active ? practice.roomState : multiplayer.roomState;
  const activeSelfId = practice.active ? practice.playerId : multiplayer.playerId;

  useEffect(() => {
    try {
      localStorage.setItem(NAME_STORAGE_KEY, playerName);
    } catch {
      // Ignore storage error
    }
  }, [playerName]);

  const handleToggleSound = () => {
    const next = soundEngine.toggle();
    setSoundEnabled(next);
  };

  const handleSaveName = (nextName) => {
    const cleaned = (nextName || '').trim().slice(0, 20);
    if (!cleaned) return;
    setPlayerName(cleaned);
    pushToast(`Profile updated to ${cleaned}.`);
  };

  const handleCreateRoom = async ({ playerName: name, maxPlayers }) => {
    soundEngine.playClick();
    setPlayerName(name);
    setSubmitting(true);
    const res = await multiplayer.createRoom({ playerName: name, maxPlayers });
    setSubmitting(false);
    if (!res.ok) {
      return res.error || 'Could not create room.';
    }
    setCreateOpen(false);
    pushToast(`Room ${res.code} created.`);
    return null;
  };

  const handleJoinRoom = async ({ code, playerName: name }) => {
    soundEngine.playClick();
    setPlayerName(name);
    setSubmitting(true);
    const res = await multiplayer.joinRoom({ code, playerName: name });
    setSubmitting(false);
    if (!res.ok) {
      return res.error || 'Could not join room.';
    }
    setJoinOpen(false);
    pushToast(`Joined room ${res.code}.`);
    return null;
  };

  const handleQuickMatch = async () => {
    soundEngine.playClick();
    setQuickMatching(true);
    const res = await multiplayer.createRoom({
      playerName,
      isQuickMatch: true
    });
    setQuickMatching(false);
    if (!res.ok) {
      pushToast(res.error || 'Quick match failed.');
      return;
    }
    pushToast(`Matched into room ${res.code}.`);
  };

  const handleStartPractice = () => {
    soundEngine.playClick();
    practice.startPractice(playerName);
  };

  const performLeave = async () => {
    setConfirmLeaveOpen(false);
    if (practice.active) {
      practice.exitPractice();
    } else {
      await multiplayer.leaveRoom();
    }
  };

  const handleRequestLeave = () => {
    soundEngine.playClick();
    if (
      activeRoom &&
      (activeRoom.status === 'SETUP' ||
        activeRoom.status === 'COUNTDOWN' ||
        activeRoom.status === 'PLAYING')
    ) {
      setConfirmLeaveOpen(true);
    } else {
      performLeave();
    }
  };

  const renderScreen = () => {
    if (!activeRoom) {
      return (
        <MainMenu
          playerName={playerName}
          onChangeName={handleSaveName}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onOpenCreate={() => {
            soundEngine.playClick();
            setCreateOpen(true);
          }}
          onOpenJoin={() => {
            soundEngine.playClick();
            setJoinOpen(true);
          }}
          onQuickMatch={handleQuickMatch}
          isQuickMatching={quickMatching}
          onStartPractice={handleStartPractice}
          onOpenRules={() => {
            soundEngine.playClick();
            setRulesOpen(true);
          }}
        />
      );
    }

    if (activeRoom.status === 'LOBBY') {
      return (
        <RoomLobby
          roomState={activeRoom}
          selfId={activeSelfId}
          onToggleReady={multiplayer.toggleReady}
          onStartGame={multiplayer.startGame}
          onLeaveRoom={performLeave}
          onNotify={pushToast}
        />
      );
    }

    if (activeRoom.status === 'SETUP' || activeRoom.status === 'COUNTDOWN') {
      return (
        <BoardSetup
          roomState={activeRoom}
          selfId={activeSelfId}
          onUpdateBoard={practice.active ? practice.updateBoard : multiplayer.updateBoard}
          onLockBoard={
            practice.active
              ? practice.lockBoard
              : (board) => multiplayer.toggleReady({ board })
          }
          onNotify={pushToast}
        />
      );
    }

    return (
      <GameDashboard
        roomState={activeRoom}
        selfId={activeSelfId}
        onCallNumber={practice.active ? practice.callNumber : multiplayer.callNumber}
        onRematch={practice.active ? practice.rematch : multiplayer.requestRematch}
        onReturnLobby={performLeave}
        onNotify={pushToast}
      />
    );
  };

  return (
    <div className="app-shell">
      <div className="bg-pattern" aria-hidden="true" />

      <div className="app-content">
        <GameHeader
          playerName={playerName}
          connectionStatus={multiplayer.connectionStatus}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onOpenRules={() => {
            soundEngine.playClick();
            setRulesOpen(true);
          }}
          onOpenSettings={() => {
            soundEngine.playClick();
            setSettingsOpen(true);
          }}
          roomCode={activeRoom?.code}
          isPractice={Boolean(practice.active)}
          onLeave={activeRoom ? handleRequestLeave : null}
        />

        {renderScreen()}
      </div>

      <CreateRoomModal
        isOpen={createOpen}
        defaultName={playerName}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreateRoom}
        isSubmitting={submitting}
      />

      <JoinRoomModal
        isOpen={joinOpen}
        defaultName={playerName}
        onClose={() => setJoinOpen(false)}
        onSubmit={handleJoinRoom}
        isSubmitting={submitting}
      />

      <RulesModal isOpen={rulesOpen} onClose={() => setRulesOpen(false)} />

      <SettingsModal
        isOpen={settingsOpen}
        playerName={playerName}
        soundEnabled={soundEnabled}
        onSaveName={handleSaveName}
        onToggleSound={handleToggleSound}
        onClose={() => setSettingsOpen(false)}
      />

      <ConfirmLeaveModal
        isOpen={confirmLeaveOpen}
        onConfirm={performLeave}
        onCancel={() => setConfirmLeaveOpen(false)}
      />

      <ToastNotifications toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;

