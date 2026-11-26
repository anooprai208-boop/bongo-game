import crypto from 'node:crypto';
import {
  LINES_TO_WIN,
  computeMarkedMask,
  debugLogServerCall,
  generateRandomBoard,
  mergeCompletedLines,
  validateBoard,
  validateCalledNumber
} from './gameLogic.js';

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_LENGTH = 5;
const LOBBY_DISCONNECT_GRACE_MS = 15000;
const MATCH_DISCONNECT_GRACE_MS = 90000;
const COUNTDOWN_DURATION_MS = 3000;
const ROOM_IDLE_TTL_MS = 30 * 60 * 1000;

export function sanitizePlayerName(name) {
  if (typeof name !== 'string') return 'Player';
  const cleaned = name.trim().replace(/\s+/g, ' ').slice(0, 20);
  return cleaned.length > 0 ? cleaned : 'Player';
}

export function normalizeRoomCode(code) {
  if (typeof code !== 'string') return '';
  return code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export class RoomManager {
  constructor() {
    this.rooms = new Map();
    this.socketToPlayer = new Map(); // socketId -> { code, playerId }
    this.disconnectTimers = new Map(); // `${code}:${playerId}` -> timeoutId
    this.countdownTimers = new Map(); // code -> timeoutId
  }

  generateUniqueRoomCode() {
    for (let attempt = 0; attempt < 500; attempt++) {
      let code = '';
      for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
        code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
      }
      if (!this.rooms.has(code)) {
        return code;
      }
    }
    throw new Error('Failed to generate unique room code.');
  }

  createPlayer({ name, socketId }) {
    return {
      id: crypto.randomUUID(),
      sessionToken: crypto.randomBytes(24).toString('hex'),
      socketId,
      name: sanitizePlayerName(name),
      lobbyReady: false,
      board: generateRandomBoard(),
      boardLocked: false,
      completedLines: [],
      connected: true,
      disconnectedAt: null,
      rematchReady: false
    };
  }

  createRoom({ playerName, maxPlayers = 4, isQuickMatch = false, socketId }) {
    const parsedMax = Number.isInteger(maxPlayers)
      ? Math.min(4, Math.max(2, maxPlayers))
      : 4;
    const code = this.generateUniqueRoomCode();
    const host = this.createPlayer({ name: playerName, socketId });

    const room = {
      code,
      hostId: host.id,
      maxPlayers: parsedMax,
      isQuickMatch: Boolean(isQuickMatch),
      status: 'LOBBY',
      players: [host],
      calledNumbers: [],
      currentTurnIndex: 0,
      winnerId: null,
      winReason: null,
      lastCall: null,
      countdownEndsAt: null,
      startedAt: null,
      endedAt: null,
      createdAt: Date.now(),
      lastActivityAt: Date.now()
    };

    this.rooms.set(code, room);
    this.socketToPlayer.set(socketId, { code, playerId: host.id });

    return {
      room,
      player: host
    };
  }

  joinRoom({ code, playerName, socketId }) {
    const normalized = normalizeRoomCode(code);
    const room = this.rooms.get(normalized);
    if (!room) {
      return { error: 'Room not found. Check the room code and try again.' };
    }
    if (room.status !== 'LOBBY') {
      return { error: 'Cannot join: this match has already started.' };
    }
    if (room.players.length >= room.maxPlayers) {
      return { error: 'Room is full.' };
    }

    const player = this.createPlayer({ name: playerName, socketId });
    room.players.push(player);
    room.lastActivityAt = Date.now();
    this.socketToPlayer.set(socketId, { code: room.code, playerId: player.id });

    return { room, player };
  }

  findOrCreateQuickMatch({ playerName, socketId }) {
    for (const room of this.rooms.values()) {
      if (
        room.isQuickMatch &&
        room.status === 'LOBBY' &&
        room.players.length < room.maxPlayers &&
        room.players.some((p) => p.connected)
      ) {
        const joined = this.joinRoom({
          code: room.code,
          playerName,
          socketId
        });
        if (!joined.error) {
          return { ...joined, created: false };
        }
      }
    }

    const created = this.createRoom({
      playerName,
      maxPlayers: 4,
      isQuickMatch: true,
      socketId
    });
    return { ...created, created: true };
  }

  getRoomBySocket(socketId) {
    const ref = this.socketToPlayer.get(socketId);
    if (!ref) return null;
    const room = this.rooms.get(ref.code);
    if (!room) {
      this.socketToPlayer.delete(socketId);
      return null;
    }
    const player = room.players.find((p) => p.id === ref.playerId);
    if (!player) {
      this.socketToPlayer.delete(socketId);
      return null;
    }
    return { room, player };
  }

  toggleLobbyReady({ code, playerId, ready }) {
    const room = this.rooms.get(code);
    if (!room) return { error: 'Room not found.' };
    if (room.status !== 'LOBBY') return { error: 'Not in lobby phase.' };

    const player = room.players.find((p) => p.id === playerId);
    if (!player) return { error: 'Player not found.' };

    player.lobbyReady = typeof ready === 'boolean' ? ready : !player.lobbyReady;
    room.lastActivityAt = Date.now();
    return { room, player };
  }

  canStartGame(room) {
    if (!room || room.status !== 'LOBBY') return false;
    if (room.players.length < 2) return false;
    return room.players.every((p) => p.connected && p.lobbyReady);
  }

  startGameSetup({ code, playerId }) {
    const room = this.rooms.get(code);
    if (!room) return { error: 'Room not found.' };
    if (room.hostId !== playerId) {
      return { error: 'Only the room host can start the game.' };
    }
    if (room.status !== 'LOBBY') {
      return { error: 'Match has already started.' };
    }
    if (room.players.length < 2) {
      return { error: 'At least 2 players are required to start.' };
    }
    if (!room.players.every((p) => p.connected && p.lobbyReady)) {
      return { error: 'All connected players must be ready before starting.' };
    }

    room.status = 'SETUP';
    room.calledNumbers = [];
    room.currentTurnIndex = 0;
    room.winnerId = null;
    room.winReason = null;
    room.lastCall = null;
    room.countdownEndsAt = null;
    room.startedAt = null;
    room.endedAt = null;
    room.lastActivityAt = Date.now();

    for (const player of room.players) {
      player.board = generateRandomBoard();
      player.boardLocked = false;
      player.completedLines = [];
      player.rematchReady = false;
    }

    return { room };
  }

  updatePlayerBoard({ code, playerId, board }) {
    const room = this.rooms.get(code);
    if (!room) return { error: 'Room not found.' };
    if (room.status !== 'SETUP') {
      return { error: 'Board can only be edited during setup.' };
    }
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return { error: 'Player not found.' };
    if (player.boardLocked) {
      return { error: 'Your board is locked and cannot be modified.' };
    }

    const validation = validateBoard(board);
    if (!validation.valid) {
      return { error: validation.error };
    }

    player.board = [...board];
    room.lastActivityAt = Date.now();
    return { room, player };
  }

  lockPlayerBoard({ code, playerId, board }, onCountdownComplete) {
    const room = this.rooms.get(code);
    if (!room) return { error: 'Room not found.' };
    if (room.status !== 'SETUP') {
      return { error: 'Boards can only be locked during setup.' };
    }
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return { error: 'Player not found.' };

    if (!player.boardLocked && board !== undefined) {
      const validation = validateBoard(board);
      if (!validation.valid) {
        return { error: validation.error };
      }
      player.board = [...board];
    }

    const currentValidation = validateBoard(player.board);
    if (!currentValidation.valid) {
      return { error: currentValidation.error };
    }

    player.boardLocked = true;
    room.lastActivityAt = Date.now();

    const allLocked = room.players.length >= 2 && room.players.every((p) => p.boardLocked);
    if (allLocked) {
      room.status = 'COUNTDOWN';
      room.countdownEndsAt = Date.now() + COUNTDOWN_DURATION_MS;
      this.clearCountdownTimer(room.code);
      const timer = setTimeout(() => {
        this.countdownTimers.delete(room.code);
        const currentRoom = this.rooms.get(room.code);
        if (!currentRoom || currentRoom.status !== 'COUNTDOWN') return;
        currentRoom.status = 'PLAYING';
        currentRoom.countdownEndsAt = null;
        currentRoom.startedAt = Date.now();
        currentRoom.currentTurnIndex = 0;
        currentRoom.lastActivityAt = Date.now();
        if (typeof onCountdownComplete === 'function') {
          onCountdownComplete(currentRoom);
        }
      }, COUNTDOWN_DURATION_MS);
      this.countdownTimers.set(room.code, timer);
    }

    return { room, player, allLocked };
  }

  callNumber({ code, playerId, number }) {
    const room = this.rooms.get(code);
    if (!room) return { error: 'Room not found.' };
    if (room.status !== 'PLAYING') {
      return { error: 'Match is not currently active.' };
    }
    if (room.winnerId) {
      return { error: 'Match has already ended.' };
    }

    const activePlayer = room.players[room.currentTurnIndex];
    if (!activePlayer || activePlayer.id !== playerId) {
      return { error: 'It is not your turn.' };
    }

    const parsedNumber = Number(number);
    const numValidation = validateCalledNumber(parsedNumber, room.calledNumbers);
    if (!numValidation.valid) {
      return { error: numValidation.error };
    }

    room.calledNumbers.push(parsedNumber);
    room.lastActivityAt = Date.now();

    const calledSet = new Set(room.calledNumbers);
    const lineChanges = [];

    for (const player of room.players) {
      const { lineSet, completedLines, newlyCompleted } = mergeCompletedLines(
        player.completedLines,
        player.board,
        calledSet
      );
      player.completedLines = completedLines;
      if (newlyCompleted.length > 0) {
        lineChanges.push({
          playerId: player.id,
          playerName: player.name,
          newlyCompleted,
          totalLines: lineSet.size
        });
      }
      debugLogServerCall({
        roomCode: room.code,
        playerId: player.id,
        playerName: player.name,
        calledNumber: parsedNumber,
        board: player.board,
        calledNumbers: room.calledNumbers,
        newlyCompleted,
        totalLines: lineSet.size
      });
    }

    // Check winning condition: prioritize caller if they hit 5+ lines,
    // otherwise check remaining players in turn order from caller.
    let winner = null;
    if (activePlayer.completedLines.length >= LINES_TO_WIN) {
      winner = activePlayer;
    } else {
      for (let offset = 1; offset < room.players.length; offset++) {
        const idx = (room.currentTurnIndex + offset) % room.players.length;
        const candidate = room.players[idx];
        if (candidate.completedLines.length >= LINES_TO_WIN) {
          winner = candidate;
          break;
        }
      }
    }

    if (winner) {
      debugLogServerCall({
        roomCode: room.code,
        event: 'WINNER_DETERMINED',
        winnerId: winner.id,
        winnerName: winner.name,
        totalLines: winner.completedLines.length
      });
    }

    room.lastCall = {
      number: parsedNumber,
      calledById: activePlayer.id,
      calledByName: activePlayer.name,
      timestamp: Date.now(),
      lineChanges
    };

    if (winner) {
      room.status = 'FINISHED';
      room.winnerId = winner.id;
      room.winReason = 'FIVE_LINES';
      room.endedAt = Date.now();
    } else {
      room.currentTurnIndex = (room.currentTurnIndex + 1) % room.players.length;
    }

    return { room, winner, lineChanges };
  }

  requestRematch({ code, playerId }) {
    const room = this.rooms.get(code);
    if (!room) return { error: 'Room not found.' };
    if (room.status !== 'FINISHED') {
      return { error: 'Rematch is only available after a match ends.' };
    }
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return { error: 'Player not found.' };

    player.rematchReady = true;
    room.lastActivityAt = Date.now();

    const connectedPlayers = room.players.filter((p) => p.connected);
    const allReady =
      connectedPlayers.length >= 2 && connectedPlayers.every((p) => p.rematchReady);

    if (allReady) {
      // Remove any permanently disconnected players before starting rematch
      room.players = connectedPlayers;
      if (!room.players.some((p) => p.id === room.hostId) && room.players.length > 0) {
        room.hostId = room.players[0].id;
      }

      room.status = 'SETUP';
      room.calledNumbers = [];
      room.currentTurnIndex = 0;
      room.winnerId = null;
      room.winReason = null;
      room.lastCall = null;
      room.countdownEndsAt = null;
      room.startedAt = null;
      room.endedAt = null;

      for (const p of room.players) {
        p.board = generateRandomBoard();
        p.boardLocked = false;
        p.completedLines = [];
        p.rematchReady = false;
      }
    }

    return { room, startedRematch: allReady };
  }

  reconnectPlayer({ code, playerId, sessionToken, socketId }) {
    const normalized = normalizeRoomCode(code);
    const room = this.rooms.get(normalized);
    if (!room) {
      return { error: 'Room no longer exists.' };
    }
    const player = room.players.find((p) => p.id === playerId);
    if (!player) {
      return { error: 'Player session is no longer in this room.' };
    }
    if (!sessionToken || player.sessionToken !== sessionToken) {
      return { error: 'Invalid session credentials.' };
    }

    this.clearDisconnectTimer(room.code, player.id);

    if (player.socketId && player.socketId !== socketId) {
      this.socketToPlayer.delete(player.socketId);
    }

    player.connected = true;
    player.socketId = socketId;
    player.disconnectedAt = null;
    room.lastActivityAt = Date.now();
    this.socketToPlayer.set(socketId, { code: room.code, playerId: player.id });

    return { room, player };
  }

  leaveRoom({ code, playerId, socketId }) {
    const room = this.rooms.get(code);
    if (!room) return null;

    this.clearDisconnectTimer(code, playerId);
    if (socketId) {
      this.socketToPlayer.delete(socketId);
    }

    const leavingIdx = room.players.findIndex((p) => p.id === playerId);
    if (leavingIdx === -1) return null;

    const [removedPlayer] = room.players.splice(leavingIdx, 1);
    if (removedPlayer.socketId) {
      this.socketToPlayer.delete(removedPlayer.socketId);
    }
    room.lastActivityAt = Date.now();

    if (room.players.length === 0) {
      this.destroyRoom(code);
      return { roomDeleted: true, code, removedPlayer };
    }

    if (room.hostId === playerId) {
      const nextHost = room.players.find((p) => p.connected) || room.players[0];
      room.hostId = nextHost.id;
    }

    if (room.status === 'SETUP' || room.status === 'COUNTDOWN') {
      if (room.players.length < 2) {
        this.clearCountdownTimer(code);
        room.status = 'LOBBY';
        room.countdownEndsAt = null;
        for (const p of room.players) {
          p.lobbyReady = false;
          p.boardLocked = false;
        }
      } else if (room.status === 'SETUP' && room.players.every((p) => p.boardLocked)) {
        // Remaining players are all locked; handled cleanly on next check or let them stay in setup
      }
    } else if (room.status === 'PLAYING') {
      if (leavingIdx < room.currentTurnIndex) {
        room.currentTurnIndex -= 1;
      } else if (room.currentTurnIndex >= room.players.length) {
        room.currentTurnIndex = 0;
      }

      if (room.players.length === 1) {
        room.status = 'FINISHED';
        room.winnerId = room.players[0].id;
        room.winReason = 'OPPONENT_LEFT';
        room.endedAt = Date.now();
      }
    } else if (room.status === 'FINISHED') {
      if (room.players.length < 2) {
        room.players.forEach((p) => {
          p.rematchReady = false;
        });
      }
    }

    return { roomDeleted: false, room, removedPlayer };
  }

  handleSocketDisconnect(socketId, onGraceExpired) {
    const ref = this.socketToPlayer.get(socketId);
    if (!ref) return null;
    this.socketToPlayer.delete(socketId);

    const room = this.rooms.get(ref.code);
    if (!room) return null;
    const player = room.players.find((p) => p.id === ref.playerId);
    if (!player) return null;

    // Ignore stale socket disconnect if player already reconnected on a newer socket
    if (player.socketId && player.socketId !== socketId) {
      return null;
    }

    player.connected = false;
    player.socketId = null;
    player.disconnectedAt = Date.now();
    room.lastActivityAt = Date.now();

    // Transfer host immediately in LOBBY if host disconnected and another connected player exists
    let hostTransferredTo = null;
    if (room.status === 'LOBBY' && room.hostId === player.id) {
      const nextHost = room.players.find((p) => p.id !== player.id && p.connected);
      if (nextHost) {
        room.hostId = nextHost.id;
        hostTransferredTo = nextHost;
      }
    }

    const graceMs =
      room.status === 'LOBBY' || room.status === 'FINISHED'
        ? LOBBY_DISCONNECT_GRACE_MS
        : MATCH_DISCONNECT_GRACE_MS;

    this.clearDisconnectTimer(room.code, player.id);
    const timer = setTimeout(() => {
      this.disconnectTimers.delete(`${room.code}:${player.id}`);
      const currentRoom = this.rooms.get(room.code);
      if (!currentRoom) return;
      const target = currentRoom.players.find((p) => p.id === player.id);
      if (!target || target.connected) return;

      const leaveResult = this.leaveRoom({
        code: room.code,
        playerId: player.id
      });
      if (typeof onGraceExpired === 'function' && leaveResult) {
        onGraceExpired(leaveResult);
      }
    }, graceMs);

    this.disconnectTimers.set(`${room.code}:${player.id}`, timer);

    return {
      room,
      player,
      hostTransferredTo,
      graceMs
    };
  }

  clearDisconnectTimer(code, playerId) {
    const key = `${code}:${playerId}`;
    const timer = this.disconnectTimers.get(key);
    if (timer) {
      clearTimeout(timer);
      this.disconnectTimers.delete(key);
    }
  }

  clearCountdownTimer(code) {
    const timer = this.countdownTimers.get(code);
    if (timer) {
      clearTimeout(timer);
      this.countdownTimers.delete(code);
    }
  }

  destroyRoom(code) {
    this.clearCountdownTimer(code);
    const room = this.rooms.get(code);
    if (room) {
      for (const p of room.players) {
        this.clearDisconnectTimer(code, p.id);
        if (p.socketId) {
          this.socketToPlayer.delete(p.socketId);
        }
      }
      this.rooms.delete(code);
    }
  }

  cleanupStaleRooms() {
    const now = Date.now();
    for (const [code, room] of this.rooms.entries()) {
      const anyConnected = room.players.some((p) => p.connected);
      if (!anyConnected && now - room.lastActivityAt > MATCH_DISCONNECT_GRACE_MS + 10000) {
        this.destroyRoom(code);
      } else if (now - room.lastActivityAt > ROOM_IDLE_TTL_MS) {
        this.destroyRoom(code);
      }
    }
  }

  serializeRoomForPlayer(room, viewerPlayerId) {
    const calledSet = new Set(room.calledNumbers);
    const revealAllBoards = room.status === 'FINISHED';
    const activePlayer = room.players[room.currentTurnIndex] || null;
    const round =
      room.players.length > 0
        ? Math.floor(room.calledNumbers.length / room.players.length) + 1
        : 1;

    return {
      code: room.code,
      hostId: room.hostId,
      maxPlayers: room.maxPlayers,
      isQuickMatch: room.isQuickMatch,
      status: room.status,
      calledNumbers: [...room.calledNumbers],
      currentTurnIndex: room.currentTurnIndex,
      currentTurnPlayerId: activePlayer ? activePlayer.id : null,
      round,
      winnerId: room.winnerId,
      winReason: room.winReason,
      lastCall: room.lastCall,
      countdownEndsAt: room.countdownEndsAt,
      startedAt: room.startedAt,
      endedAt: room.endedAt,
      canStart: this.canStartGame(room),
      players: room.players.map((p) => {
        const isSelf = p.id === viewerPlayerId;
        const shouldSendBoard = isSelf || revealAllBoards;
        return {
          id: p.id,
          name: p.name,
          isHost: p.id === room.hostId,
          lobbyReady: p.lobbyReady,
          boardLocked: p.boardLocked,
          completedLines: [...p.completedLines],
          lineCount: p.completedLines.length,
          connected: p.connected,
          disconnectedAt: p.disconnectedAt,
          rematchReady: p.rematchReady,
          board: shouldSendBoard ? [...p.board] : null,
          markedMask: computeMarkedMask(p.board, calledSet)
        };
      })
    };
  }
}

