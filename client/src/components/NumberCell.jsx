import React from 'react';
import { Check } from 'lucide-react';

export const NumberCell = React.memo(function NumberCell({
  number,
  index,
  isCalled = false,
  isJustCalled = false,
  inCompletedLine = false,
  inNewLine = false,
  interactive = false,
  locked = false,
  selected = false,
  dragOver = false,
  compact = false,
  onClick,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd
}) {
  const classNames = [
    'number-cell',
    interactive ? 'interactive' : '',
    locked ? 'is-locked' : '',
    selected ? 'is-selected' : '',
    dragOver ? 'is-drag-over' : '',
    isCalled ? 'is-called' : '',
    isJustCalled ? 'just-called' : '',
    inCompletedLine ? 'in-completed-line' : '',
    inNewLine ? 'in-new-line' : ''
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={classNames}
      style={compact ? { fontSize: '0.88rem', borderRadius: 8 } : undefined}
      disabled={!interactive && !onClick}
      draggable={interactive && !locked}
      onClick={onClick ? () => onClick(index) : undefined}
      onDragStart={onDragStart ? (e) => onDragStart(e, index) : undefined}
      onDragOver={onDragOver ? (e) => onDragOver(e, index) : undefined}
      onDragLeave={onDragLeave ? () => onDragLeave(index) : undefined}
      onDrop={onDrop ? (e) => onDrop(e, index) : undefined}
      onDragEnd={onDragEnd || undefined}
      aria-label={`Cell ${index + 1}, number ${number}${isCalled ? ', marked' : ''}`}
    >
      <span>{number}</span>
      {isCalled && !compact && (
        <Check className="cell-check" size={11} strokeWidth={3} aria-hidden="true" />
      )}
    </button>
  );
});

