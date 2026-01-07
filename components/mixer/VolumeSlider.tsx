"use client";

import { useState, useCallback, useRef } from "react";

interface VolumeSliderProps {
  value: number;  // 0-1
  onChange: (value: number) => void;
  color?: string;
  height?: number;
  label?: string;
}

export default function VolumeSlider({
  value,
  onChange,
  color = "var(--accent)",
  height = 80,
  label,
}: VolumeSliderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      setIsDragging(true);
      (e.target as HTMLElement).setPointerCapture(e.pointerId);

      // Calculate initial value from click position
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const y = e.clientY - rect.top;
        const newValue = 1 - y / rect.height;
        onChange(Math.max(0, Math.min(1, newValue)));
      }
    },
    [onChange]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging || !containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const y = e.clientY - rect.top;
      const newValue = 1 - y / rect.height;
      onChange(Math.max(0, Math.min(1, newValue)));
    },
    [isDragging, onChange]
  );

  const handlePointerUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleDoubleClick = useCallback(() => {
    // Reset to 0.8 (roughly 0dB reference)
    onChange(0.8);
  }, [onChange]);

  const percentage = Math.round(value * 100);

  return (
    <div className="flex flex-col items-center gap-1">
      {label && (
        <span className="text-[10px]" style={{ color: "var(--text-alt)" }}>
          {label}
        </span>
      )}
      <div
        ref={containerRef}
        className="relative cursor-pointer rounded"
        style={{
          width: 20,
          height,
          background: "var(--border)",
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        title={`${percentage}%`}
      >
        {/* Fill */}
        <div
          className="absolute bottom-0 left-0 right-0 rounded transition-all"
          style={{
            height: `${value * 100}%`,
            background: color,
            opacity: isDragging ? 1 : 0.8,
          }}
        />

        {/* Thumb indicator */}
        <div
          className="absolute left-0 right-0 h-1 rounded"
          style={{
            bottom: `calc(${value * 100}% - 2px)`,
            background: "white",
            boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
          }}
        />
      </div>
      <span className="text-[10px] tabular-nums" style={{ color: "var(--text-alt)" }}>
        {percentage}
      </span>
    </div>
  );
}
