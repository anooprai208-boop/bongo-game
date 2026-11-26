import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCompletedLines,
  generateRandomBoard,
  validateBoard,
  validateCalledNumber
} from '../src/gameLogic.js';
import { RoomManager } from '../src/roomManager.js';

test('generateRandomBoard produces numbers 1..25 exactly once', () => {
  const board = generateRandomBoard();
  assert.equal(board.length, 25);
  assert.deepEqual(validateBoard(board), { valid: true });
  const sorted = [...board].sort((a, b) => a - b);
  assert.deepEqual(
    sorted,
    Array.from({ length: 25 }, (_, i) => i + 1)
  );
});

test('validateBoard rejects duplicates, missing values, wrong length, and out of range', () => {
  assert.equal(validateBoard('not-array').valid, false);
  assert.equal(validateBoard([1, 2, 3]).valid, false);
  const dup = Array.from({ length: 25 }, (_, i) => (i === 24 ? 1 : i + 1));
  assert.equal(validateBoard(dup).valid, false);
  const outOfRange = Array.from({ length: 25 }, (_, i) => (i === 0 ? 26 : i + 1));
  assert.equal(validateBoard(outOfRange).valid, false);
});

test('calculateCompletedLines detects horizontal, vertical, and both diagonals without double-counting', () => {
  const orderedBoard = Array.from({ length: 25 }, (_, i) => i + 1);
  // Complete Row 0 (1..5), Col 2 (3,8,13,18,23), Main Diag (1,7,13,19,25), Anti Diag (5,9,13,17,21)
  const called = new Set([1, 2, 3, 4, 5, 8, 13, 18, 23, 7, 19, 25, 9, 17, 21]);
  const lines = calculateCompletedLines(orderedBoard, called);
  assert.deepEqual(lines, ['ROW_0', 'COL_2', 'DIAG_MAIN', 'DIAG_ANTI']);

  // Calling another number unrelated doesn't duplicate existing lines
  called.add(6);
  const linesAgain = calculateCompletedLines(orderedBoard, called);
  assert.deepEqual(linesAgain, ['ROW_0', 'COL_2', 'DIAG_MAIN', 'DIAG_ANTI']);
});

test('validateCalledNumber rejects duplicates and out of bounds', () => {
  const called = new Set([5, 12]);
  assert.equal(validateCalledNumber(5, called).valid, false);
  assert.equal(validateCalledNumber(0, called).valid, false);
  assert.equal(validateCalledNumber(26, called).valid, false);
  assert.equal(validateCalledNumber(7.5, called).valid, false);
  assert.equal(validateCalledNumber(7, called).valid, true);
});

test('RoomManager enforces turn order, prevents double calls, handles win, and supports rematch', () => {
  const rm = new RoomManager();
  const { room, player: p1 } = rm.createRoom({
    playerName: 'Alice',
    maxPlayers: 2,
    socketId: 'sock-1'
  });
  const joinRes = rm.joinRoom({
    code: room.code,
    playerName: 'Bob',
    socketId: 'sock-2'
  });
  const p2 = joinRes.player;

  // Cannot start until all ready
  assert.ok(rm.startGameSetup({ code: room.code, playerId: p1.id }).error);

  rm.toggleLobbyReady({ code: room.code, playerId: p1.id, ready: true });
  rm.toggleLobbyReady({ code: room.code, playerId: p2.id, ready: true });

  // Non-host cannot start
  assert.ok(rm.startGameSetup({ code: room.code, playerId: p2.id }).error);
  assert.ok(!rm.startGameSetup({ code: room.code, playerId: p1.id }).error);

  // Set deterministic boards for test
  const ordered = Array.from({ length: 25 }, (_, i) => i + 1);
  const reversed = [...ordered].reverse();
  assert.ok(!rm.updatePlayerBoard({ code: room.code, playerId: p1.id, board: ordered }).error);
  assert.ok(!rm.updatePlayerBoard({ code: room.code, playerId: p2.id, board: reversed }).error);

  rm.lockPlayerBoard({ code: room.code, playerId: p1.id });
  // Locked board cannot be modified
  assert.ok(rm.updatePlayerBoard({ code: room.code, playerId: p1.id, board: reversed }).error);
  rm.lockPlayerBoard({ code: room.code, playerId: p2.id });

  // Force transition out of countdown for unit test
  rm.clearCountdownTimer(room.code);
  room.status = 'PLAYING';
  room.currentTurnIndex = 0;

  // Out-of-turn call rejected
  assert.ok(rm.callNumber({ code: room.code, playerId: p2.id, number: 1 }).error);

  // Call numbers to give p1 5 rows (1..25 in order -> rows 0..4)
  // Actually let's alternate turns cleanly until p1 completes 5 lines
  const p1WinningOrder = [
    1, 2, 3, 4, 5, // row 0
    6, 7, 8, 9, 10, // row 1 -> also col 0 partial
    11, 12, 13, 14, 15, // row 2
    16, 17, 18, 19, 20, // row 3
    21 // completes col 0 too -> 5th line!
  ];
  // Wait: row 0..3 is 4 lines, plus 21 completes COL_0 (1,6,11,16,21) -> 5 lines!
  for (let i = 0; i < p1WinningOrder.length; i++) {
    const caller = i % 2 === 0 ? p1 : p2;
    const res = rm.callNumber({
      code: room.code,
      playerId: caller.id,
      number: p1WinningOrder[i]
    });
    assert.ok(!res.error, res.error);
    if (res.winner) {
      assert.equal(room.status, 'FINISHED');
      break;
    }
  }

  assert.equal(room.status, 'FINISHED');
  assert.ok(room.winnerId);
  // Cannot call after game ends
  assert.ok(rm.callNumber({ code: room.code, playerId: p1.id, number: 22 }).error);

  // Rematch requires both players
  const r1 = rm.requestRematch({ code: room.code, playerId: p1.id });
  assert.equal(r1.startedRematch, false);
  const r2 = rm.requestRematch({ code: room.code, playerId: p2.id });
  assert.equal(r2.startedRematch, true);
  assert.equal(room.status, 'SETUP');
});

