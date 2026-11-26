import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCompletedLines as serverCalculate,
  mergeCompletedLines as serverMerge,
  generateRandomBoard
} from '../src/gameLogic.js';
import {
  calculateCompletedLines as clientCalculate,
  mergeCompletedLines as clientMerge
} from '../../client/src/game/bongoEngine.js';
import { RoomManager } from '../src/roomManager.js';

const SEQUENTIAL_BOARD = Array.from({ length: 25 }, (_, i) => i + 1);

function assertParity(board, calledNumbers, expectedIds) {
  const s = serverCalculate(board, calledNumbers);
  const c = clientCalculate(board, calledNumbers);
  assert.deepEqual(s, expectedIds);
  assert.deepEqual(c, expectedIds);
}

test('Test 1 — Horizontal row 0 yields 1 completed line', () => {
  const called = [1, 2, 3, 4, 5];
  assertParity(SEQUENTIAL_BOARD, called, ['ROW_0']);
});

test('Test 2 — Second horizontal (row 0 + row 3) yields 2 completed lines', () => {
  const called = [1, 2, 3, 4, 5, 16, 17, 18, 19, 20];
  assertParity(SEQUENTIAL_BOARD, called, ['ROW_0', 'ROW_3']);
});

test('Test 3 — Vertical column 2 yields 1 completed line', () => {
  const called = [3, 8, 13, 18, 23];
  assertParity(SEQUENTIAL_BOARD, called, ['COL_2']);
});

test('Test 4 — Main diagonal (0,0)-(4,4) yields 1 completed line', () => {
  const called = [1, 7, 13, 19, 25];
  assertParity(SEQUENTIAL_BOARD, called, ['DIAG_MAIN']);
});

test('Test 5 — Anti-diagonal (0,4)-(4,0) yields 1 completed line', () => {
  const called = [5, 9, 13, 17, 21];
  assertParity(SEQUENTIAL_BOARD, called, ['DIAG_ANTI']);
});

test('Test 6 — Both diagonals yield 2 completed lines', () => {
  const called = [1, 7, 13, 19, 25, 5, 9, 17, 21];
  assertParity(SEQUENTIAL_BOARD, called, ['DIAG_MAIN', 'DIAG_ANTI']);
});

test('Test 7 — Multiple line intersection through center cell yields 4 distinct lines', () => {
  const called = [
    11, 12, 13, 14, 15, // ROW_2
    3, 8, 18, 23,       // COL_2 (with 13)
    1, 7, 19, 25,       // DIAG_MAIN (with 13)
    5, 9, 17, 21        // DIAG_ANTI (with 13)
  ];
  assertParity(SEQUENTIAL_BOARD, called, [
    'ROW_2',
    'COL_2',
    'DIAG_MAIN',
    'DIAG_ANTI'
  ]);
});

test('Test 8 — Incomplete line (4 of 5 cells) yields 0 completed lines', () => {
  const called = [1, 2, 3, 4];
  assertParity(SEQUENTIAL_BOARD, called, []);
});

test('Test 9 — Duplicate prevention preserves line count across subsequent turns', () => {
  let lineSet = new Set();
  const called = [1, 2, 3, 4, 5];

  let res = serverMerge(lineSet, SEQUENTIAL_BOARD, called);
  assert.equal(res.completedLines.length, 1);
  assert.deepEqual(res.newlyCompleted, ['ROW_0']);
  lineSet = res.lineSet;

  // Additional turns that do not complete any new lines
  called.push(6, 7, 8);
  res = serverMerge(lineSet, SEQUENTIAL_BOARD, called);
  assert.equal(res.completedLines.length, 1);
  assert.deepEqual(res.newlyCompleted, []);

  // Client merge parity check
  const clientRes = clientMerge(new Set(['ROW_0']), SEQUENTIAL_BOARD, called);
  assert.equal(clientRes.completedLines.length, 1);
  assert.deepEqual(clientRes.newlyCompleted, []);
});

test('Test 10 — Randomized board detects horizontal line regardless of values', () => {
  const randomBoard = generateRandomBoard();
  // Row 2 is indices 10..14
  const row2Numbers = [
    randomBoard[10],
    randomBoard[11],
    randomBoard[12],
    randomBoard[13],
    randomBoard[14]
  ];
  const lines = serverCalculate(randomBoard, row2Numbers);
  assert.ok(lines.includes('ROW_2'));
  assert.equal(lines.length, 1);
  assert.deepEqual(clientCalculate(randomBoard, row2Numbers), lines);
});

test('Test 11 — Five-line victory immediately ends match and declares winner', () => {
  const rm = new RoomManager();
  const { room, player: p1 } = rm.createRoom({
    playerName: 'Winner',
    maxPlayers: 2,
    socketId: 's1'
  });
  const { player: p2 } = rm.joinRoom({
    code: room.code,
    playerName: 'Opponent',
    socketId: 's2'
  });

  rm.toggleLobbyReady({ code: room.code, playerId: p1.id, ready: true });
  rm.toggleLobbyReady({ code: room.code, playerId: p2.id, ready: true });
  rm.startGameSetup({ code: room.code, playerId: p1.id });

  const b1 = [...SEQUENTIAL_BOARD];
  const b2 = [...SEQUENTIAL_BOARD].reverse();
  rm.updatePlayerBoard({ code: room.code, playerId: p1.id, board: b1 });
  rm.updatePlayerBoard({ code: room.code, playerId: p2.id, board: b2 });
  rm.lockPlayerBoard({ code: room.code, playerId: p1.id });
  rm.lockPlayerBoard({ code: room.code, playerId: p2.id });
  rm.clearCountdownTimer(room.code);
  room.status = 'PLAYING';
  room.currentTurnIndex = 0;

  // Give p1 4 lines (ROW_0, ROW_1, ROW_2, ROW_3) and 4/5 of COL_0 (1,6,11,16 -> missing 21)
  // Note: p2 has reversed board so check p2 doesn't finish first
  const setupCalls = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
  for (let i = 0; i < setupCalls.length; i++) {
    const actor = i % 2 === 0 ? p1 : p2;
    const stepRes = rm.callNumber({
      code: room.code,
      playerId: actor.id,
      number: setupCalls[i]
    });
    assert.ok(!stepRes.error);
    assert.equal(room.status, 'PLAYING');
  }

  assert.equal(p1.completedLines.length, 4);

  // 22 completes COL_1 (2,7,12,17,22) -> 5th line for p1!
  const winCall = rm.callNumber({
    code: room.code,
    playerId: p1.id,
    number: 22
  });
  assert.ok(!winCall.error);
  assert.equal(winCall.winner?.id, p1.id);
  assert.equal(room.status, 'FINISHED');
  assert.equal(room.winnerId, p1.id);
  assert.equal(p1.completedLines.length, 5);
});

test('Test 12 — AI and human parity on distinct boards with shared called numbers', () => {
  const humanBoard = [
    1, 2, 3, 4, 5,
    6, 7, 8, 9, 10,
    11, 12, 13, 14, 15,
    16, 17, 18, 19, 20,
    21, 22, 23, 24, 25
  ];
  const aiBoard = [
    25, 24, 23, 22, 21,
    20, 19, 18, 17, 16,
    15, 14, 13, 12, 11,
    10, 9, 8, 7, 6,
    5, 4, 3, 2, 1
  ];

  // Shared numbers: complete ROW_0 for human (1..5 -> ROW_4 for AI), plus COL_0 for human (6,11,16,21 -> COL_4 for AI)
  // Wait: on aiBoard, 1..5 is ROW_4 (indices 20..24); 1,6,11,16,21 are indices 24,19,14,9,4 = COL_4!
  // Let's also complete ROW_1 for human (6..10) -> ROW_3 for AI (indices 15..19 = 10,9,8,7,6).
  const called = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 16, 21];

  const humanLines = clientCalculate(humanBoard, called);
  const aiLines = clientCalculate(aiBoard, called);

  assert.deepEqual(humanLines, ['ROW_0', 'ROW_1', 'COL_0']);
  assert.deepEqual(aiLines, ['ROW_3', 'ROW_4', 'COL_4']);
  assert.deepEqual(serverCalculate(humanBoard, called), humanLines);
  assert.deepEqual(serverCalculate(aiBoard, called), aiLines);
});
