import { useCallback, useEffect, useRef, useState } from 'react';
import {
  LINES_TO_WIN,
  debugLogGameEvent,
  generateRandomBoard,
  mergeCompletedLines,
  validateBoard
} from '../game/bongoEngine.js';
import { choosePracticeAINumber } from '../game/practiceAI.js';

const HUMAN_ID = 'practice-human';
const AI_ID = 'practice-ai';

function buildPracticeState({
  playerName,
  status = 'SETUP',
  humanBoard,
  aiBoard,
  humanCompletedLines = [],
  aiCompletedLines = [],
  humanLocked = false,
  aiLocked = true,
  calledNumbers = [],
  currentTurnIndex = 0,
  winnerId = null,
  lastCall = null,
  countdownEndsAt = null,
  startedAt = null,
  endedAt = null
}) {
  const calledSet = new Set(calledNumbers);
  const humanLines = Array.from(
    humanCompletedLines instanceof Set ? humanCompletedLines : new Set(humanCompletedLines)
  );
  const aiLines = Array.from(
    aiCompletedLines instanceof Set ? aiCompletedLines : new Set(aiCompletedLines)
  );
  const revealAll = status === 'FINISHED';

  const players = [
    {
      id: HUMAN_ID,
      name: playerName || 'Player',
      isHost: true,
      lobbyReady: true,
      boardLocked: humanLocked,
      completedLines: humanLines,
      lineCount: humanLines.length,
      connected: true,
      disconnectedAt: null,
      rematchReady: false,
      board: [...humanBoard],
      markedMask: humanBoard.map((n) => calledSet.has(n))
    },
    {
      id: AI_ID,
      name: 'BONGO AI',
      isHost: false,
      lobbyReady: true,
      boardLocked: aiLocked,
      completedLines: aiLines,
      lineCount: aiLines.length,
      connected: true,
      disconnectedAt: null,
      rematchReady: true,
      board: revealAll ? [...aiBoard] : null,
      markedMask: aiBoard.map((n) => calledSet.has(n))
    }
  ];

  const activePlayer = players[currentTurnIndex] || players[0];

  return {
    code: 'PRACTICE',
    hostId: HUMAN_ID,
    maxPlayers: 2,
    isQuickMatch: false,
    isPractice: true,
    status,
    calledNumbers: [...calledNumbers],
    currentTurnIndex,
    currentTurnPlayerId: activePlayer.id,
    round: Math.floor(calledNumbers.length / 2) + 1,
    winnerId,
    winReason: winnerId ? 'FIVE_LINES' : null,
    lastCall,
    countdownEndsAt,
    startedAt,
    endedAt,
    canStart: true,
    players
  };
}

export function usePracticeGame() {
  const [active, setActive] = useState(false);
  const [roomState, setRoomState] = useState(null);
  const internalRef = useRef({
    playerName: 'Player',
    humanBoard: generateRandomBoard(),
    aiBoard: generateRandomBoard(),
    humanCompletedLines: new Set(),
    aiCompletedLines: new Set(),
    calledNumbers: [],
    currentTurnIndex: 0,
    status: 'SETUP',
    winnerId: null,
    startedAt: null,
    endedAt: null
  });
  const timersRef = useRef([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const startPractice = useCallback(
    (playerName) => {
      clearTimers();
      const resolvedName = playerName || 'Player';
      const humanBoard = generateRandomBoard();
      const aiBoard = generateRandomBoard();
      internalRef.current = {
        playerName: resolvedName,
        humanBoard,
        aiBoard,
        humanCompletedLines: new Set(),
        aiCompletedLines: new Set(),
        calledNumbers: [],
        currentTurnIndex: 0,
        status: 'SETUP',
        winnerId: null,
        startedAt: null,
        endedAt: null
      };
      setActive(true);
      setRoomState(
        buildPracticeState({
          playerName: resolvedName,
          status: 'SETUP',
          humanBoard,
          aiBoard,
          humanLocked: false,
          aiLocked: true
        })
      );
    },
    [clearTimers]
  );

  const exitPractice = useCallback(() => {
    clearTimers();
    setActive(false);
    setRoomState(null);
  }, [clearTimers]);

  const updateBoard = useCallback((board) => {
    const state = internalRef.current;
    if (state.status !== 'SETUP') {
      return { ok: false, error: 'Board is locked.' };
    }
    if (!validateBoard(board)) {
      return { ok: false, error: 'Invalid board layout.' };
    }
    state.humanBoard = [...board];
    setRoomState(
      buildPracticeState({
        playerName: state.playerName,
        status: 'SETUP',
        humanBoard: state.humanBoard,
        aiBoard: state.aiBoard,
        humanLocked: false,
        aiLocked: true
      })
    );
    return { ok: true };
  }, []);

  const lockBoard = useCallback(
    (board) => {
      const state = internalRef.current;
      if (state.status !== 'SETUP') {
        return { ok: false, error: 'Not in setup phase.' };
      }
      if (board && validateBoard(board)) {
        state.humanBoard = [...board];
      }
      state.status = 'COUNTDOWN';
      const countdownEndsAt = Date.now() + 2400;
      setRoomState(
        buildPracticeState({
          playerName: state.playerName,
          status: 'COUNTDOWN',
          humanBoard: state.humanBoard,
          aiBoard: state.aiBoard,
          humanLocked: true,
          aiLocked: true,
          countdownEndsAt
        })
      );

      const timer = setTimeout(() => {
        const cur = internalRef.current;
        if (cur.status !== 'COUNTDOWN') return;
        cur.status = 'PLAYING';
        cur.startedAt = Date.now();
        cur.currentTurnIndex = 0;
        setRoomState(
          buildPracticeState({
            playerName: cur.playerName,
            status: 'PLAYING',
            humanBoard: cur.humanBoard,
            aiBoard: cur.aiBoard,
            humanLocked: true,
            aiLocked: true,
            calledNumbers: cur.calledNumbers,
            currentTurnIndex: 0,
            startedAt: cur.startedAt
          })
        );
      }, 2400);
      timersRef.current.push(timer);
      return { ok: true };
    },
    []
  );

  const processNumberCall = useCallback((callerId, num) => {
    const state = internalRef.current;
    if (state.status !== 'PLAYING' || state.winnerId) {
      return { ok: false, error: 'Match is not active.' };
    }
    if (!Number.isInteger(num) || num < 1 || num > 25) {
      return { ok: false, error: 'Invalid number.' };
    }
    if (state.calledNumbers.includes(num)) {
      return { ok: false, error: 'Number already called.' };
    }

    state.calledNumbers = [...state.calledNumbers, num];
    const calledSet = new Set(state.calledNumbers);

    const humanRes = mergeCompletedLines(
      state.humanCompletedLines,
      state.humanBoard,
      calledSet
    );
    const aiRes = mergeCompletedLines(
      state.aiCompletedLines,
      state.aiBoard,
      calledSet
    );

    state.humanCompletedLines = humanRes.lineSet;
    state.aiCompletedLines = aiRes.lineSet;

    const lineChanges = [];
    if (humanRes.newlyCompleted.length > 0) {
      lineChanges.push({
        playerId: HUMAN_ID,
        playerName: state.playerName,
        newlyCompleted: humanRes.newlyCompleted,
        totalLines: state.humanCompletedLines.size
      });
    }
    if (aiRes.newlyCompleted.length > 0) {
      lineChanges.push({
        playerId: AI_ID,
        playerName: 'BONGO AI',
        newlyCompleted: aiRes.newlyCompleted,
        totalLines: state.aiCompletedLines.size
      });
    }

    let winnerId = null;
    if (callerId === HUMAN_ID) {
      if (state.humanCompletedLines.size >= LINES_TO_WIN) winnerId = HUMAN_ID;
      else if (state.aiCompletedLines.size >= LINES_TO_WIN) winnerId = AI_ID;
    } else {
      if (state.aiCompletedLines.size >= LINES_TO_WIN) winnerId = AI_ID;
      else if (state.humanCompletedLines.size >= LINES_TO_WIN) winnerId = HUMAN_ID;
    }

    debugLogGameEvent({
      mode: 'PRACTICE',
      callerId,
      calledNumber: num,
      calledNumbers: state.calledNumbers,
      human: {
        id: HUMAN_ID,
        name: state.playerName,
        board: state.humanBoard,
        newlyCompleted: humanRes.newlyCompleted,
        totalLines: state.humanCompletedLines.size
      },
      ai: {
        id: AI_ID,
        name: 'BONGO AI',
        board: state.aiBoard,
        newlyCompleted: aiRes.newlyCompleted,
        totalLines: state.aiCompletedLines.size
      },
      winnerId
    });

    if (winnerId) {
      state.status = 'FINISHED';
      state.winnerId = winnerId;
      state.endedAt = Date.now();
    } else {
      state.currentTurnIndex = callerId === HUMAN_ID ? 1 : 0;
    }

    const lastCall = {
      number: num,
      calledById: callerId,
      calledByName: callerId === HUMAN_ID ? state.playerName : 'BONGO AI',
      timestamp: Date.now(),
      lineChanges
    };

    setRoomState(
      buildPracticeState({
        playerName: state.playerName,
        status: state.status,
        humanBoard: state.humanBoard,
        aiBoard: state.aiBoard,
        humanCompletedLines: state.humanCompletedLines,
        aiCompletedLines: state.aiCompletedLines,
        humanLocked: true,
        aiLocked: true,
        calledNumbers: state.calledNumbers,
        currentTurnIndex: state.currentTurnIndex,
        winnerId: state.winnerId,
        lastCall,
        startedAt: state.startedAt,
        endedAt: state.endedAt
      })
    );

    return {
      ok: true,
      finished: Boolean(winnerId),
      humanLineCount: state.humanCompletedLines.size
    };
  }, []);

  const callNumber = useCallback(
    (num) => {
      const state = internalRef.current;
      if (state.status !== 'PLAYING' || state.currentTurnIndex !== 0) {
        return { ok: false, error: 'It is not your turn.' };
      }

      const res = processNumberCall(HUMAN_ID, Number(num));
      if (!res.ok || res.finished) {
        return res;
      }

      // Schedule AI turn cleanly
      const aiDelay = 750 + Math.floor(Math.random() * 450);
      const timer = setTimeout(() => {
        const cur = internalRef.current;
        if (cur.status !== 'PLAYING' || cur.currentTurnIndex !== 1) return;
        const aiPick = choosePracticeAINumber(
          cur.aiBoard,
          cur.calledNumbers,
          res.humanLineCount
        );
        if (aiPick !== null) {
          processNumberCall(AI_ID, aiPick);
        }
      }, aiDelay);
      timersRef.current.push(timer);

      return res;
    },
    [processNumberCall]
  );

  const rematch = useCallback(() => {
    startPractice(internalRef.current.playerName);
    return { ok: true };
  }, [startPractice]);

  return {
    active,
    playerId: HUMAN_ID,
    roomState,
    startPractice,
    exitPractice,
    updateBoard,
    lockBoard,
    callNumber,
    rematch
  };
}

