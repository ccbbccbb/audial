"use client";

import { useState, useCallback, useRef, useEffect } from "react";

interface SendKnobProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  color?: string;
  size?: number;
  disabled?: boolean;
}

export default function SendKnob({
  label,
  value,
  onChange,
  color = "var(--accent)",
  size = 28,
  disabled = false,
}: SendKnobProps) {
  const [isDragging, setIsDragging] = useState(false);
  const knobRef = useRef<HTMLDivElement>(null);
  const startY = useRef(0);
  const startValue = useRef(0);

  // Convert value (0-1) to rotation angle (-135 to 135 degrees)
  const valueToAngle = (v: number) => -135 + v * 270;
  const angle = valueToAngle(value);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (disabled) return;
      e.preventDefault();
      setIsDragging(true);
      startY.current = e.clientY;
      startValue.current = value;
    },
    [disabled, value]
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging) return;

      const deltaY = startY.current - e.clientY;
      const sensitivity = 0.005; // Lower = more sensitive
      const newValue = Math.max(0, Math.min(1, startValue.current + deltaY * sensitivity));
      onChange(newValue);
    },
    [isDragging, onChange]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Double-click to reset to 0
  const handleDoubleClick = useCallback(() => {
    if (!disabled) {
      onChange(0);
    }
  }, [disabled, onChange]);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      return () => {
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  return (
    <div
      className="flex flex-col items-center gap-0.5"
      style={{ opacity: disabled ? 0.4 : 1 }}
    >
      {/* Knob container */}
      <div
        ref={knobRef}
        className={`relative rounded-full cursor-${disabled ? "default" : "ns-resize"} select-none`}
        style={{
          width: size,
          height: size,
          background: "var(--surface)",
          border: `2px solid ${value > 0 ? color : "var(--border)"}`,
        }}
        onMouseDown={handleMouseDown}
        onDoubleClick={handleDoubleClick}
        title={`${label}: ${Math.round(value * 100)}%`}
      >
        {/* Indicator line */}
        <div
          className="absolute w-0.5 rounded-full"
          style={{
            height: size * 0.35,
            background: value > 0 ? color : "var(--text-alt)",
            left: "50%",
            top: "15%",
            transformOrigin: "center bottom",
            transform: `translateX(-50%) rotate(${angle}deg)`,
            transition: isDragging ? "none" : "transform 0.1s",
          }}
        />

        {/* Center dot */}
        <div
          className="absolute rounded-full"
          style={{
            width: size * 0.2,
            height: size * 0.2,
            background: value > 0 ? color : "var(--border)",
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%)",
          }}
        />

        {/* Value arc (visual feedback) */}
        <svg
          className="absolute inset-0"
          style={{ width: size, height: size }}
          viewBox="0 0 100 100"
        >
          <circle
            cx="50"
            cy="50"
            r="46"
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeDasharray={`${value * 230} 290`}
            strokeDashoffset="-37"
            strokeLinecap="round"
            opacity={value > 0 ? 0.3 : 0}
          />
        </svg>
      </div>

      {/* Label */}
      <span
        className="text-[8px] font-medium"
        style={{ color: value > 0 ? color : "var(--text-alt)" }}
      >
        {label}
      </span>
    </div>
  );
}
