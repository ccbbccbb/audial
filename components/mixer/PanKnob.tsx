'use client';

import { useCallback, useRef, useState } from 'react';

interface PanKnobProps {
  value: number; // -1 to 1
  onChange: (value: number) => void;
  size?: number;
  color?: string;
}

export default function PanKnob({
  value,
  onChange,
  size = 32,
  color = 'var(--accent)',
}: PanKnobProps) {
  const [isDragging, setIsDragging] = useState(false);
  const startYRef = useRef(0);
  const startValueRef = useRef(0);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      setIsDragging(true);
      startYRef.current = e.clientY;
      startValueRef.current = value;
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    },
    [value]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging) return;

      const deltaY = startYRef.current - e.clientY;
      const sensitivity = 0.01;
      const newValue = startValueRef.current + deltaY * sensitivity;
      onChange(Math.max(-1, Math.min(1, newValue)));
    },
    [isDragging, onChange]
  );

  const handlePointerUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleDoubleClick = useCallback(() => {
    onChange(0); // Reset to center
  }, [onChange]);

  // Convert value (-1 to 1) to rotation angle (-135 to 135 degrees)
  const rotation = value * 135;

  // Display label
  const displayLabel =
    value === 0
      ? 'C'
      : value < 0
        ? `L${Math.abs(Math.round(value * 100))}`
        : `R${Math.round(value * 100)}`;

  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className="relative cursor-pointer"
        style={{ width: size, height: size }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        title={`Pan: ${displayLabel}`}
      >
        {/* Outer ring */}
        <svg viewBox="0 0 32 32" width={size} height={size}>
          {/* Background arc */}
          <path
            d="M 6 24 A 12 12 0 1 1 26 24"
            fill="none"
            stroke="var(--border)"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Active arc from center */}
          {value !== 0 && (
            <path
              d={
                value > 0
                  ? `M 16 4 A 12 12 0 0 1 ${16 + Math.sin(value * 2.356) * 12} ${16 - Math.cos(value * 2.356) * 12}`
                  : `M ${16 + Math.sin(value * 2.356) * 12} ${16 - Math.cos(value * 2.356) * 12} A 12 12 0 0 1 16 4`
              }
              fill="none"
              stroke={color}
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}

          {/* Center indicator */}
          <line
            x1="16"
            y1="16"
            x2="16"
            y2="8"
            stroke={isDragging ? color : 'var(--text-alt)'}
            strokeWidth="2"
            strokeLinecap="round"
            transform={`rotate(${rotation} 16 16)`}
          />

          {/* Center dot */}
          <circle
            cx="16"
            cy="16"
            r="3"
            fill="var(--surface)"
            stroke="var(--border)"
            strokeWidth="1"
          />
        </svg>
      </div>

      <span className="text-[10px] tabular-nums" style={{ color: 'var(--text-alt)' }}>
        {displayLabel}
      </span>
    </div>
  );
}
