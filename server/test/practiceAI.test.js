import test from 'node:test';
import assert from 'node:assert/strict';
import { choosePracticeAINumber } from '../../client/src/game/practiceAI.js';
import {
  calculateCompletedLines,
  generateRandomBoard,
  LINES_TO_WIN
} from '../../client/src/game/bongoEngine.js';

test('Practice AI never picks already called numbers and completes a game fairly', () => {
  const humanBoard = generateRandomBoard();
  const aiBoard = generateRandomBoard();
  const called = [];

  let winner = null;
  for (let turn = 0; turn < 25; turn++) {
    const calledSet = new Set(called);
    const humanLines = calculateCompletedLines(humanBoard, calledSet);
    const aiPick = choosePracticeAINumber(aiBoard, called, humanLines.length);

    assert.ok(Number.isInteger(aiPick) && aiPick >= 1 && aiPick <= 25);
    assert.equal(calledSet.has(aiPick), false);

    called.push(aiPick);
    const updatedSet = new Set(called);
    if (calculateCompletedLines(aiBoard, updatedSet).length >= LINES_TO_WIN) {
      winner = 'AI';
      break;
    }
    if (calculateCompletedLines(humanBoard, updatedSet).length >= LINES_TO_WIN) {
      winner = 'HUMAN';
      break;
    }
  }

  assert.ok(winner !== null, 'Game must terminate by 25 calls');
});

