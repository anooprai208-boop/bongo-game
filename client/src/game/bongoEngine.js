export const BOARD_SIZE = 5;
export const TOTAL_NUMBERS = 25;
export const LINES_TO_WIN = 5;

export const LINE_DEFINITIONS = [
  { id: 'ROW_0', label: 'Row 1', cells: [0, 1, 2, 3, 4] },
  { id: 'ROW_1', label: 'Row 2', cells: [5, 6, 7, 8, 9] },
  { id: 'ROW_2', label: 'Row 3', cells: [10, 11, 12, 13, 14] },
  { id: 'ROW_3', label: 'Row 4', cells: [15, 16, 17, 18, 19] },
  { id: 'ROW_4', label: 'Row 5', cells: [20, 21, 22, 23, 24] },
  { id: 'COL_0', label: 'Column 1', cells: [0, 5, 10, 15, 20] },
  { id: 'COL_1', label: 'Column 2', cells: [1, 6, 11, 16, 21] },
  { id: 'COL_2', label: 'Column 3', cells: [2, 7, 12, 17, 22] },
  { id: 'COL_3', label: 'Column 4', cells: [3, 8, 13, 18, 23] },
  { id: 'COL_4', label: 'Column 5', cells: [4, 9, 14, 19, 24] },
  { id: 'DIAG_MAIN', label: 'Main Diagonal', cells: [0, 6, 12, 18, 24] },
  { id: 'DIAG_ANTI', label: 'Anti Diagonal', cells: [4, 8, 12, 16, 20] }
];

export function generateRandomBoard() {
  const board = Array.from({ length: TOTAL_NUMBERS }, (_, i) => i + 1);
  for (let i = board.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [board[i], board[j]] = [board[j], board[i]];
  }
  return board;
}

export function validateBoard(board) {
  if (!Array.isArray(board) || board.length !== TOTAL_NUMBERS) {
    return false;
  }
  const seen = new Set();
  for (const val of board) {
    if (!Number.isInteger(val) || val < 1 || val > TOTAL_NUMBERS || seen.has(val)) {
      return false;
    }
    seen.add(val);
  }
  return true;
}

export function calculateCompletedLines(board, calledNumbers) {
  if (!Array.isArray(board) || board.length !== TOTAL_NUMBERS) {
    return [];
  }
  const calledSet = calledNumbers instanceof Set ? calledNumbers : new Set(calledNumbers);
  const completed = [];
  for (const line of LINE_DEFINITIONS) {
    if (line.cells.every((idx) => calledSet.has(board[idx]))) {
      completed.push(line.id);
    }
  }
  return completed;
}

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

export function isBongoDebugEnabled() {
  try {
    if (typeof window !== 'undefined') {
      if (window.__BONGO_DEBUG__ === true) return true;
      if (window.__BONGO_DEBUG__ === false) return false;
      if (window.localStorage?.getItem('bongo_debug') === 'true') return true;
    }
  } catch {
    // Ignore storage access errors
  }
  return Boolean(import.meta?.env?.DEV);
}

export function debugLogGameEvent(details) {
  if (!isBongoDebugEnabled()) return;
  console.debug('[BONGO]', details);
}

export function getCompletedCellIndices(completedLineIds = []) {
  const set = new Set();
  const lineIdSet = new Set(completedLineIds);
  for (const line of LINE_DEFINITIONS) {
    if (lineIdSet.has(line.id)) {
      for (const idx of line.cells) {
        set.add(idx);
      }
    }
  }
  return set;
}

export function getLinesByIds(lineIds = []) {
  const lineIdSet = new Set(lineIds);
  return LINE_DEFINITIONS.filter((line) => lineIdSet.has(line.id));
}

export function getInitials(name) {
  const cleaned = (name || 'P').trim();
  if (!cleaned) return 'P';
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export function formatDuration(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

