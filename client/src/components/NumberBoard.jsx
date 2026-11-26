import React, { useMemo, useState } from 'react';
import { getCompletedCellIndices } from '../game/bongoEngine.js';
import { NumberCell } from './NumberCell.jsx';

export function NumberBoard({
  board,
  calledNumbers = [],
  lastCalledNumber = null,
  completedLines = [],
  newlyCompletedLines = [],
  editable = false,
  locked = false,
  compact = false,
  onSwapCells
}) {
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  const calledSet = useMemo(() => new Set(calledNumbers), [calledNumbers]);
  const completedCellSet = useMemo(
    () => getCompletedCellIndices(completedLines),
    [completedLines]
  );
  const newLineCellSet = useMemo(
    () => getCompletedCellIndices(newlyCompletedLines),
    [newlyCompletedLines]
  );

  const handleCellClick = (index) => {
    if (!editable || locked) return;
    if (selectedIndex === null) {
      setSelectedIndex(index);
      return;
    }
    if (selectedIndex === index) {
      setSelectedIndex(null);
      return;
    }
    onSwapCells?.(selectedIndex, index);
    setSelectedIndex(null);
  };

  const handleDragStart = (e, index) => {
    if (!editable || locked) return;
    setDragIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
  };

  const handleDragOver = (e, index) => {
    if (!editable || locked) return;
    e.preventDefault();
    if (dragOverIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDragLeave = (index) => {
    if (dragOverIndex === index) {
      setDragOverIndex(null);
    }
  };

  const handleDrop = (e, targetIndex) => {
    if (!editable || locked) return;
    e.preventDefault();
    const raw = e.dataTransfer.getData('text/plain');
    const sourceIndex = dragIndex !== null ? dragIndex : Number(raw);
    setDragIndex(null);
    setDragOverIndex(null);
    setSelectedIndex(null);
    if (Number.isInteger(sourceIndex) && sourceIndex !== targetIndex) {
      onSwapCells?.(sourceIndex, targetIndex);
    }
  };

  const handleDragEnd = () => {
    setDragIndex(null);
    setDragOverIndex(null);
  };

  return (
    <div
      className={`number-board ${compact ? 'compact' : ''}`}
      role="grid"
      aria-label="5 by 5 BONGO board"
    >
      {(board || []).map((num, idx) => (
        <NumberCell
          key={idx}
          number={num}
          index={idx}
          isCalled={calledSet.has(num)}
          isJustCalled={lastCalledNumber === num}
          inCompletedLine={completedCellSet.has(idx)}
          inNewLine={newLineCellSet.has(idx)}
          interactive={editable}
          locked={locked}
          selected={selectedIndex === idx}
          dragOver={dragOverIndex === idx}
          compact={compact}
          onClick={editable ? handleCellClick : undefined}
          onDragStart={editable ? handleDragStart : undefined}
          onDragOver={editable ? handleDragOver : undefined}
          onDragLeave={editable ? handleDragLeave : undefined}
          onDrop={editable ? handleDrop : undefined}
          onDragEnd={editable ? handleDragEnd : undefined}
        />
      ))}
    </div>
  );
}

