import { normalizeRoomCode } from './roomManager.js';

function emitRoomStateToAll(io, roomManager, room) {
  if (!room) return;
  for (const player of room.players) {
    if (player.connected && player.socketId) {
      io.to(player.socketId).emit(
        'GAME_STATE_UPDATE',
        roomManager.serializeRoomForPlayer(room, player.id)
      );
    }
  }
}

function replyAck(ack, payload) {
  if (typeof ack === 'function') {
    ack(payload);
  }
}

export function registerSocketHandlers(io, roomManager) {
  io.on('connection', (socket) => {
    socket.on('CREATE_ROOM', (payload = {}, ack) => {
      try {
        // Leave any previous room associated with this socket
        const prev = roomManager.getRoomBySocket(socket.id);
        if (prev) {
          socket.leave(prev.room.code);
          const leaveRes = roomManager.leaveRoom({
            code: prev.room.code,
            playerId: prev.player.id,
            socketId: socket.id
          });
          if (leaveRes && !leaveRes.roomDeleted) {
            emitRoomStateToAll(io, roomManager, leaveRes.room);
          }
        }

        const { playerName, maxPlayers, isQuickMatch } = payload;
        const result = isQuickMatch
          ? roomManager.findOrCreateQuickMatch({
              playerName,
              socketId: socket.id
            })
          : roomManager.createRoom({
              playerName,
              maxPlayers,
              isQuickMatch: false,
              socketId: socket.id
            });

        socket.join(result.room.code);
        emitRoomStateToAll(io, roomManager, result.room);

        replyAck(ack, {
          ok: true,
          code: result.room.code,
          playerId: result.player.id,
          sessionToken: result.player.sessionToken,
          state: roomManager.serializeRoomForPlayer(result.room, result.player.id)
        });
      } catch (err) {
        replyAck(ack, { ok: false, error: err.message || 'Failed to create room.' });
      }
    });

    socket.on('JOIN_ROOM', (payload = {}, ack) => {
      try {
        const { code, playerName } = payload;
        const normalized = normalizeRoomCode(code);
        if (!normalized) {
          return replyAck(ack, { ok: false, error: 'Please enter a valid room code.' });
        }

        const prev = roomManager.getRoomBySocket(socket.id);
        if (prev) {
          socket.leave(prev.room.code);
          const leaveRes = roomManager.leaveRoom({
            code: prev.room.code,
            playerId: prev.player.id,
            socketId: socket.id
          });
          if (leaveRes && !leaveRes.roomDeleted) {
            emitRoomStateToAll(io, roomManager, leaveRes.room);
          }
        }

        const result = roomManager.joinRoom({
          code: normalized,
          playerName,
          socketId: socket.id
        });
        if (result.error) {
          return replyAck(ack, { ok: false, error: result.error });
        }

        socket.join(result.room.code);
        emitRoomStateToAll(io, roomManager, result.room);

        replyAck(ack, {
          ok: true,
          code: result.room.code,
          playerId: result.player.id,
          sessionToken: result.player.sessionToken,
          state: roomManager.serializeRoomForPlayer(result.room, result.player.id)
        });
      } catch (err) {
        replyAck(ack, { ok: false, error: err.message || 'Failed to join room.' });
      }
    });

    socket.on('PLAYER_RECONNECTED', (payload = {}, ack) => {
      try {
        const { code, playerId, sessionToken } = payload;
        const result = roomManager.reconnectPlayer({
          code,
          playerId,
          sessionToken,
          socketId: socket.id
        });
        if (result.error) {
          return replyAck(ack, { ok: false, error: result.error });
        }

        socket.join(result.room.code);
        socket.to(result.room.code).emit('PLAYER_RECONNECTED', {
          playerId: result.player.id,
          playerName: result.player.name
        });
        emitRoomStateToAll(io, roomManager, result.room);

        replyAck(ack, {
          ok: true,
          code: result.room.code,
          playerId: result.player.id,
          state: roomManager.serializeRoomForPlayer(result.room, result.player.id)
        });
      } catch (err) {
        replyAck(ack, { ok: false, error: 'Failed to reconnect.' });
      }
    });

    socket.on('LEAVE_ROOM', (_, ack) => {
      const ref = roomManager.getRoomBySocket(socket.id);
      if (!ref) {
        return replyAck(ack, { ok: true });
      }
      socket.leave(ref.room.code);
      const leaveRes = roomManager.leaveRoom({
        code: ref.room.code,
        playerId: ref.player.id,
        socketId: socket.id
      });
      if (leaveRes && !leaveRes.roomDeleted) {
        if (leaveRes.room.status === 'FINISHED' && leaveRes.room.winnerId) {
          io.to(leaveRes.room.code).emit('GAME_OVER', {
            winnerId: leaveRes.room.winnerId,
            winReason: leaveRes.room.winReason
          });
        }
        emitRoomStateToAll(io, roomManager, leaveRes.room);
      }
      replyAck(ack, { ok: true });
    });

    socket.on('PLAYER_READY', (payload = {}, ack) => {
      const ref = roomManager.getRoomBySocket(socket.id);
      if (!ref) return replyAck(ack, { ok: false, error: 'Not in a room.' });

      if (ref.room.status === 'LOBBY') {
        const result = roomManager.toggleLobbyReady({
          code: ref.room.code,
          playerId: ref.player.id,
          ready: payload.ready
        });
        if (result.error) return replyAck(ack, { ok: false, error: result.error });
        emitRoomStateToAll(io, roomManager, result.room);
        return replyAck(ack, { ok: true });
      }

      if (ref.room.status === 'SETUP') {
        const result = roomManager.lockPlayerBoard(
          {
            code: ref.room.code,
            playerId: ref.player.id,
            board: payload.board
          },
          (startedRoom) => {
            emitRoomStateToAll(io, roomManager, startedRoom);
          }
        );
        if (result.error) return replyAck(ack, { ok: false, error: result.error });
        emitRoomStateToAll(io, roomManager, result.room);
        return replyAck(ack, { ok: true, allLocked: result.allLocked });
      }

      return replyAck(ack, { ok: false, error: 'Cannot ready up in current game phase.' });
    });

    socket.on('START_GAME', (_, ack) => {
      const ref = roomManager.getRoomBySocket(socket.id);
      if (!ref) return replyAck(ack, { ok: false, error: 'Not in a room.' });

      const result = roomManager.startGameSetup({
        code: ref.room.code,
        playerId: ref.player.id
      });
      if (result.error) {
        return replyAck(ack, { ok: false, error: result.error });
      }

      emitRoomStateToAll(io, roomManager, result.room);
      replyAck(ack, { ok: true });
    });

    socket.on('BOARD_UPDATE', (payload = {}, ack) => {
      const ref = roomManager.getRoomBySocket(socket.id);
      if (!ref) return replyAck(ack, { ok: false, error: 'Not in a room.' });

      const result = roomManager.updatePlayerBoard({
        code: ref.room.code,
        playerId: ref.player.id,
        board: payload.board
      });
      if (result.error) {
        return replyAck(ack, { ok: false, error: result.error });
      }

      emitRoomStateToAll(io, roomManager, result.room);
      replyAck(ack, { ok: true });
    });

    socket.on('CALL_NUMBER', (payload = {}, ack) => {
      const ref = roomManager.getRoomBySocket(socket.id);
      if (!ref) return replyAck(ack, { ok: false, error: 'Not in a room.' });

      const result = roomManager.callNumber({
        code: ref.room.code,
        playerId: ref.player.id,
        number: payload.number
      });
      if (result.error) {
        return replyAck(ack, { ok: false, error: result.error });
      }

      emitRoomStateToAll(io, roomManager, result.room);
      if (result.winner) {
        io.to(result.room.code).emit('GAME_OVER', {
          winnerId: result.winner.id,
          winnerName: result.winner.name,
          winReason: result.room.winReason
        });
      }

      replyAck(ack, { ok: true });
    });

    socket.on('REMATCH', (_, ack) => {
      const ref = roomManager.getRoomBySocket(socket.id);
      if (!ref) return replyAck(ack, { ok: false, error: 'Not in a room.' });

      const result = roomManager.requestRematch({
        code: ref.room.code,
        playerId: ref.player.id
      });
      if (result.error) {
        return replyAck(ack, { ok: false, error: result.error });
      }

      emitRoomStateToAll(io, roomManager, result.room);
      replyAck(ack, { ok: true, startedRematch: result.startedRematch });
    });

    socket.on('disconnect', () => {
      const disconnectInfo = roomManager.handleSocketDisconnect(
        socket.id,
        (expiredLeaveResult) => {
          if (!expiredLeaveResult.roomDeleted && expiredLeaveResult.room) {
            if (
              expiredLeaveResult.room.status === 'FINISHED' &&
              expiredLeaveResult.room.winnerId
            ) {
              io.to(expiredLeaveResult.room.code).emit('GAME_OVER', {
                winnerId: expiredLeaveResult.room.winnerId,
                winReason: expiredLeaveResult.room.winReason
              });
            }
            emitRoomStateToAll(io, roomManager, expiredLeaveResult.room);
          }
        }
      );

      if (disconnectInfo) {
        io.to(disconnectInfo.room.code).emit('PLAYER_DISCONNECTED', {
          playerId: disconnectInfo.player.id,
          playerName: disconnectInfo.player.name,
          graceMs: disconnectInfo.graceMs
        });
        emitRoomStateToAll(io, roomManager, disconnectInfo.room);
      }
    });
  });
}

