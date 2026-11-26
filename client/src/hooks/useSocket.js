import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

const SESSION_KEY = 'bongo_active_session';

function readStoredSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStoredSession(session) {
  try {
    if (session) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function useSocket({ onToast, onPlayerDisconnected, onPlayerReconnected } = {}) {
  const socketRef = useRef(null);
  const callbacksRef = useRef({ onToast, onPlayerDisconnected, onPlayerReconnected });
  callbacksRef.current = { onToast, onPlayerDisconnected, onPlayerReconnected };

  const [connectionStatus, setConnectionStatus] = useState('connecting'); // 'connected' | 'connecting' | 'disconnected'
  const [roomState, setRoomState] = useState(null);
  const [playerId, setPlayerId] = useState(() => readStoredSession()?.playerId || null);
  const [isReconnecting, setIsReconnecting] = useState(false);

  useEffect(() => {
    const serverUrl = import.meta.env.VITE_SERVER_URL || undefined;
    const socket = io(serverUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 800,
      reconnectionDelayMax: 4000
    });

    socketRef.current = socket;

    const attemptSessionRestore = () => {
      const saved = readStoredSession();
      if (!saved || !saved.code || !saved.playerId || !saved.sessionToken) {
        return;
      }
      setIsReconnecting(true);
      socket.emit(
        'PLAYER_RECONNECTED',
        {
          code: saved.code,
          playerId: saved.playerId,
          sessionToken: saved.sessionToken
        },
        (res) => {
          setIsReconnecting(false);
          if (res?.ok && res.state) {
            setPlayerId(res.playerId);
            setRoomState(res.state);
          } else {
            writeStoredSession(null);
            setPlayerId(null);
            setRoomState(null);
          }
        }
      );
    };

    socket.on('connect', () => {
      setConnectionStatus('connected');
      attemptSessionRestore();
    });

    socket.on('disconnect', () => {
      setConnectionStatus('disconnected');
    });

    socket.io.on('reconnect_attempt', () => {
      setConnectionStatus('connecting');
    });

    socket.on('GAME_STATE_UPDATE', (nextState) => {
      setRoomState(nextState);
    });

    socket.on('PLAYER_DISCONNECTED', (info) => {
      callbacksRef.current.onPlayerDisconnected?.(info);
    });

    socket.on('PLAYER_RECONNECTED', (info) => {
      callbacksRef.current.onPlayerReconnected?.(info);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const emitWithAck = useCallback((event, payload) => {
    return new Promise((resolve) => {
      const socket = socketRef.current;
      if (!socket || !socket.connected) {
        resolve({ ok: false, error: 'Not connected to the multiplayer server.' });
        return;
      }
      socket.emit(event, payload, (response) => {
        resolve(response || { ok: false, error: 'No response from server.' });
      });
    });
  }, []);

  const createRoom = useCallback(
    async ({ playerName, maxPlayers = 4, isQuickMatch = false }) => {
      const res = await emitWithAck('CREATE_ROOM', {
        playerName,
        maxPlayers,
        isQuickMatch
      });
      if (res.ok) {
        writeStoredSession({
          code: res.code,
          playerId: res.playerId,
          sessionToken: res.sessionToken
        });
        setPlayerId(res.playerId);
        setRoomState(res.state);
      }
      return res;
    },
    [emitWithAck]
  );

  const joinRoom = useCallback(
    async ({ code, playerName }) => {
      const res = await emitWithAck('JOIN_ROOM', { code, playerName });
      if (res.ok) {
        writeStoredSession({
          code: res.code,
          playerId: res.playerId,
          sessionToken: res.sessionToken
        });
        setPlayerId(res.playerId);
        setRoomState(res.state);
      }
      return res;
    },
    [emitWithAck]
  );

  const leaveRoom = useCallback(async () => {
    await emitWithAck('LEAVE_ROOM', {});
    writeStoredSession(null);
    setPlayerId(null);
    setRoomState(null);
  }, [emitWithAck]);

  const toggleReady = useCallback(
    async (payload = {}) => {
      return emitWithAck('PLAYER_READY', payload);
    },
    [emitWithAck]
  );

  const startGame = useCallback(async () => {
    return emitWithAck('START_GAME', {});
  }, [emitWithAck]);

  const updateBoard = useCallback(
    async (board) => {
      return emitWithAck('BOARD_UPDATE', { board });
    },
    [emitWithAck]
  );

  const callNumber = useCallback(
    async (number) => {
      return emitWithAck('CALL_NUMBER', { number });
    },
    [emitWithAck]
  );

  const requestRematch = useCallback(async () => {
    return emitWithAck('REMATCH', {});
  }, [emitWithAck]);

  return {
    connectionStatus,
    isReconnecting,
    roomState,
    playerId,
    createRoom,
    joinRoom,
    leaveRoom,
    toggleReady,
    startGame,
    updateBoard,
    callNumber,
    requestRematch
  };
}

