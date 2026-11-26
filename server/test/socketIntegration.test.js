import test from 'node:test';
import assert from 'node:assert/strict';
import { io } from '../../client/node_modules/socket.io-client/build/esm/index.js';
import { createBongoServer } from '../src/index.js';

function emitAck(socket, event, payload = {}) {
  return new Promise((resolve) => {
    socket.emit(event, payload, (res) => resolve(res));
  });
}

function waitForConnect(socket) {
  return new Promise((resolve, reject) => {
    if (socket.connected) return resolve();
    socket.once('connect', resolve);
    socket.once('connect_error', reject);
  });
}

function waitForEvent(socket, event, predicate = () => true, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, handler);
      reject(new Error(`Timed out waiting for ${event}`));
    }, timeoutMs);

    const handler = (data) => {
      if (predicate(data)) {
        clearTimeout(timer);
        socket.off(event, handler);
        resolve(data);
      }
    };
    socket.on(event, handler);
  });
}

test('Full multiplayer lifecycle: create, join, host transfer, setup, play, disconnect/reconnect, win, rematch', async () => {
  const { httpServer, close } = createBongoServer();
  await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  const { port } = httpServer.address();
  const url = `http://127.0.0.1:${port}`;

  const s1 = io(url, { transports: ['websocket'], reconnection: false });
  const s2 = io(url, { transports: ['websocket'], reconnection: false });
  const s3 = io(url, { transports: ['websocket'], reconnection: false });

  try {
    await Promise.all([waitForConnect(s1), waitForConnect(s2), waitForConnect(s3)]);

    // 1. Create room
    const createRes = await emitAck(s1, 'CREATE_ROOM', {
      playerName: 'Alice',
      maxPlayers: 2
    });
    assert.equal(createRes.ok, true);
    assert.equal(createRes.code.length, 5);
    assert.equal(createRes.state.players.length, 1);

    // 2. Join with invalid code fails
    const badJoin = await emitAck(s2, 'JOIN_ROOM', {
      code: 'ZZZZZ',
      playerName: 'Bob'
    });
    assert.equal(badJoin.ok, false);

    // 3. Join valid room
    const joinRes = await emitAck(s2, 'JOIN_ROOM', {
      code: createRes.code,
      playerName: 'Bob'
    });
    assert.equal(joinRes.ok, true);
    assert.equal(joinRes.state.players.length, 2);
    // Verify opponent board is hidden in serialized state
    const oppInS2 = joinRes.state.players.find((p) => p.id === createRes.playerId);
    assert.equal(oppInS2.board, null);

    // 4. Third player rejected because maxPlayers=2
    const fullJoin = await emitAck(s3, 'JOIN_ROOM', {
      code: createRes.code,
      playerName: 'Charlie'
    });
    assert.equal(fullJoin.ok, false);

    // 5. Ready up and start setup
    assert.equal((await emitAck(s1, 'PLAYER_READY', { ready: true })).ok, true);
    assert.equal((await emitAck(s2, 'PLAYER_READY', { ready: true })).ok, true);
    assert.equal((await emitAck(s1, 'START_GAME')).ok, true);

    // 6. Update boards & lock
    const board1 = Array.from({ length: 25 }, (_, i) => i + 1);
    const board2 = [...board1].reverse();
    assert.equal((await emitAck(s1, 'BOARD_UPDATE', { board: board1 })).ok, true);
    assert.equal((await emitAck(s2, 'BOARD_UPDATE', { board: board2 })).ok, true);

    // Invalid board rejected
    assert.equal(
      (await emitAck(s1, 'BOARD_UPDATE', { board: [1, 2, 3] })).ok,
      false
    );

    const playingPromise = waitForEvent(
      s1,
      'GAME_STATE_UPDATE',
      (st) => st.status === 'PLAYING',
      5000
    );

    assert.equal((await emitAck(s1, 'PLAYER_READY', { board: board1 })).ok, true);
    assert.equal((await emitAck(s2, 'PLAYER_READY', { board: board2 })).ok, true);

    const playingState = await playingPromise;
    assert.equal(playingState.status, 'PLAYING');
    assert.equal(playingState.currentTurnPlayerId, createRes.playerId);

    // 7. Out of turn call rejected
    const oot = await emitAck(s2, 'CALL_NUMBER', { number: 1 });
    assert.equal(oot.ok, false);

    // 8. Call numbers and test disconnect/reconnect mid-match
    assert.equal((await emitAck(s1, 'CALL_NUMBER', { number: 1 })).ok, true);

    // Duplicate call rejected
    assert.equal((await emitAck(s2, 'CALL_NUMBER', { number: 1 })).ok, false);

    // Simulate s2 disconnecting and reconnecting on a fresh socket
    const discPromise = waitForEvent(
      s1,
      'PLAYER_DISCONNECTED',
      (info) => info.playerId === joinRes.playerId
    );
    s2.disconnect();
    await discPromise;

    const s2Reconnected = io(url, { transports: ['websocket'], reconnection: false });
    await waitForConnect(s2Reconnected);
    const reconRes = await emitAck(s2Reconnected, 'PLAYER_RECONNECTED', {
      code: createRes.code,
      playerId: joinRes.playerId,
      sessionToken: joinRes.sessionToken
    });
    assert.equal(reconRes.ok, true);
    assert.deepEqual(reconRes.state.calledNumbers, [1]);
    assert.equal(reconRes.state.currentTurnPlayerId, joinRes.playerId);

    // 9. Continue playing until someone reaches 5 lines
    const numbersToCall = [
      2, 3, 4, 5,
      6, 7, 8, 9, 10,
      11, 12, 13, 14, 15,
      16, 17, 18, 19, 20,
      21
    ];
    let gameOverSeen = false;
    s1.once('GAME_OVER', () => {
      gameOverSeen = true;
    });

    for (let i = 0; i < numbersToCall.length; i++) {
      const callerSocket = i % 2 === 0 ? s2Reconnected : s1;
      const callRes = await emitAck(callerSocket, 'CALL_NUMBER', {
        number: numbersToCall[i]
      });
      assert.equal(callRes.ok, true);
      if (gameOverSeen) break;
    }

    // Give a brief tick for GAME_OVER delivery if triggered on last call
    if (!gameOverSeen) {
      await new Promise((r) => setTimeout(r, 80));
    }
    assert.equal(gameOverSeen, true);

    // 10. Rematch over sockets
    const rematchSetupPromise = waitForEvent(
      s1,
      'GAME_STATE_UPDATE',
      (st) => st.status === 'SETUP'
    );
    assert.equal((await emitAck(s1, 'REMATCH')).ok, true);
    assert.equal((await emitAck(s2Reconnected, 'REMATCH')).ok, true);
    const rematchState = await rematchSetupPromise;
    assert.equal(rematchState.status, 'SETUP');
    assert.equal(rematchState.calledNumbers.length, 0);

    // 11. Quick Match matchmaking between s3 and a new socket s4
    const s4 = io(url, { transports: ['websocket'], reconnection: false });
    await waitForConnect(s4);
    const q1 = await emitAck(s3, 'CREATE_ROOM', {
      playerName: 'Quick1',
      isQuickMatch: true
    });
    const q2 = await emitAck(s4, 'CREATE_ROOM', {
      playerName: 'Quick2',
      isQuickMatch: true
    });
    assert.equal(q1.ok, true);
    assert.equal(q2.ok, true);
    assert.equal(q1.code, q2.code);
    assert.equal(q2.state.players.length, 2);

    // Host transfer when Quick1 leaves lobby (attach listener before emitAck!)
    const q2AfterLeavePromise = waitForEvent(
      s4,
      'GAME_STATE_UPDATE',
      (st) => st.players.length === 1
    );
    await emitAck(s3, 'LEAVE_ROOM');
    const q2AfterLeave = await q2AfterLeavePromise;
    assert.equal(q2AfterLeave.hostId, q2.playerId);

    s2Reconnected.disconnect();
    s4.disconnect();
  } finally {
    s1.disconnect();
    s2.disconnect();
    s3.disconnect();
    await close();
  }
});
