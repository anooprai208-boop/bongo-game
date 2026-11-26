import { LINE_DEFINITIONS, TOTAL_NUMBERS } from './bongoEngine.js';

/**
 * Selects the next number for the Practice AI opponent without accessing
 * any hidden information from the human player's board.
 *
 * Strategy:
 * - Only considers uncalled numbers 1..25.
 * - Evaluates each candidate number across the AI's own 12 lines:
 *   - Strongly prioritizes lines with 4/5 marked (immediate line completion).
 *   - Weights lines with 3/5, 2/5, 1/5 marked exponentially to build intersections.
 *   - Considers how many distinct lines a cell contributes to (e.g. center/diagonals).
 *   - Slightly avoids giving away obvious pattern symmetry when tied, with small tie-break noise.
 */
export function choosePracticeAINumber(aiBoard, calledNumbers, humanCompletedCount = 0) {
  const calledSet = calledNumbers instanceof Set ? calledNumbers : new Set(calledNumbers);
  const uncalled = [];

  for (let num = 1; num <= TOTAL_NUMBERS; num++) {
    if (!calledSet.has(num)) {
      uncalled.push(num);
    }
  }

  if (uncalled.length === 0) return null;

  // Map each number to its cell index on AI's own board
  const numToIndex = new Map();
  for (let i = 0; i < aiBoard.length; i++) {
    numToIndex.set(aiBoard[i], i);
  }

  // Precompute how many marked cells each of the AI's 12 lines currently has
  const lineMarkedCounts = LINE_DEFINITIONS.map((line) => {
    let marked = 0;
    for (const idx of line.cells) {
      if (calledSet.has(aiBoard[idx])) {
        marked += 1;
      }
    }
    return {
      id: line.id,
      cells: new Set(line.cells),
      marked
    };
  });

  // If the opponent is close to winning (3 or 4 lines), AI focuses maximally on finishing lines immediately
  const urgencyMultiplier = humanCompletedCount >= 3 ? 1.35 : 1.0;

  let bestScore = -Infinity;
  let bestCandidates = [];

  for (const num of uncalled) {
    const cellIdx = numToIndex.get(num);
    let score = 0;

    for (const line of lineMarkedCounts) {
      if (!line.cells.has(cellIdx)) continue;
      if (line.marked === 5) continue; // Already complete

      if (line.marked === 4) {
        score += 1000 * urgencyMultiplier;
      } else if (line.marked === 3) {
        score += 140 * urgencyMultiplier;
      } else if (line.marked === 2) {
        score += 28;
      } else if (line.marked === 1) {
        score += 7;
      } else {
        score += 2;
      }
    }

    // Center & diagonal intersection bonus (purely positional on AI's own board)
    if (cellIdx === 12) {
      score += 4;
    } else if (cellIdx % 6 === 0 || cellIdx % 4 === 0) {
      score += 1.5;
    }

    // Small deterministic-feeling variety among equally strong moves
    score += Math.random() * 0.6;

    if (score > bestScore + 0.001) {
      bestScore = score;
      bestCandidates = [num];
    } else if (Math.abs(score - bestScore) <= 0.001) {
      bestCandidates.push(num);
    }
  }

  return bestCandidates[Math.floor(Math.random() * bestCandidates.length)];
}

