export const BOARD_SIZE = 5;
export const TOTAL_NUMBERS = 25;
export const LINES_TO_WIN = 5;

export const LINE_DEFINITIONS = [
  // Horizontal rows
  { id: 'ROW_0', label: 'Row 1', cells: [0, 1, 2, 3, 4] },
  { id: 'ROW_1', label: 'Row 2', cells: [5, 6, 7, 8, 9] },
  { id: 'ROW_2', label: 'Row 3', cells: [10, 11, 12, 13, 14] },
  { id: 'ROW_3', label: 'Row 4', cells: [15, 16, 17, 18, 19] },
  { id: 'ROW_4', label: 'Row 5', cells: [20, 21, 22, 23, 24] },
  // Vertical columns
  { id: 'COL_0', label: 'Column 1', cells: [0, 5, 10, 15, 20] },
  { id: 'COL_1', label: 'Column 2', cells: [1, 6, 11, 16, 21] },
  { id: 'COL_2', label: 'Column 3', cells: [2, 7, 12, 17, 22] },
  { id: 'COL_3', label: 'Column 4', cells: [3, 8, 13, 18, 23] },
  { id: 'COL_4', label: 'Column 5', cells: [4, 9, 14, 19, 24] },
  // Diagonals
  { id: 'DIAG_MAIN', label: 'Main Diagonal', cells: [0, 6, 12, 18, 24] },
  { id: 'DIAG_ANTI', label: 'Anti Diagonal', cells: [4, 8, 12, 16, 20] }
];

/**
 * Generates a uniform random permutation of numbers 1..25.
 */
export function generateRandomBoard() {
  const board = Array.from({ length: TOTAL_NUMBERS }, (_, i) => i + 1);
  for (let i = board.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [board[i], board[j]] = [board[j], board[i]];
  }
  return board;
}

/**
 * Validates that a board contains integers 1..25 exactly once.
 */
export function validateBoard(board) {
  if (!Array.isArray(board)) {
    return { valid: false, error: 'Board must be an array.' };
  }
  if (board.length !== TOTAL_NUMBERS) {
    return { valid: false, error: `Board must contain exactly ${TOTAL_NUMBERS} numbers.` };
  }

  const seen = new Set();
  for (let i = 0; i < board.length; i++) {
    const value = board[i];
    if (!Number.isInteger(value) || value < 1 || value > TOTAL_NUMBERS) {
      return { valid: false, error: `Invalid board value at index ${i}: ${value}.` };
    }
    if (seen.has(value)) {
      return { valid: false, error: `Duplicate number ${value} on board.` };
    }
    seen.add(value);
  }

  return { valid: true };
}

/**
 * Validates a called number against 1..25 and existing called numbers.
 */
export function validateCalledNumber(num, calledNumbers) {
  if (!Number.isInteger(num) || num < 1 || num > TOTAL_NUMBERS) {
    return { valid: false, error: 'Number must be an integer between 1 and 25.' };
  }
  const calledSet = calledNumbers instanceof Set ? calledNumbers : new Set(calledNumbers);
  if (calledSet.has(num)) {
    return { valid: false, error: `Number ${num} has already been called.` };
  }
  return { valid: true };
}

/**
 * Returns distinct completed line IDs for a player's 5x5 board.
 * Each line ID is counted at most once.
 */
export function calculateCompletedLines(board, calledNumbers) {
  if (!Array.isArray(board) || board.length !== TOTAL_NUMBERS) {
    return [];
  }
  const calledSet = calledNumbers instanceof Set ? calledNumbers : new Set(calledNumbers);
  const completedIds = [];

  for (const line of LINE_DEFINITIONS) {
    const isComplete = line.cells.every((cellIdx) => calledSet.has(board[cellIdx]));
    if (isComplete) {
      completedIds.push(line.id);
    }
  }

  return completedIds;
}

/**
 * Merges newly detected completed line IDs into a persistent Set so
 * previously completed lines are preserved and never counted twice.
 */
export function mergeCompletedLines(existingLines, board, calledNumbers) {
  const lineSet =
    existingLines instanceof Set ? new Set(existingLines) : new Set(existingLines || []);
  const detected = calculateCompletedLines(board, calledNumbers);
  const newlyCompleted = [];

  for (const id of detected) {
    if (!lineSet.has(id)) {
      lineSet.add(id);
      newlyCompleted.push(id);
    }
  }

  return {
    lineSet,
    completedLines: Array.from(lineSet),
    newlyCompleted
  };
}

export function isServerDebugEnabled() {
  return process.env.BONGO_DEBUG === 'true';
}

export function debugLogServerCall(payload) {
  if (!isServerDebugEnabled()) return;
  console.log('[BONGO][SERVER]', JSON.stringify(payload));
}

/**
 * Computes marked cell boolean mask for a board.
 */
export function computeMarkedMask(board, calledNumbers) {
  const calledSet = calledNumbers instanceof Set ? calledNumbers : new Set(calledNumbers);
  return board.map((num) => calledSet.has(num));
}

