"use client";

interface BeatIndicatorProps {
  currentBeat: number;  // 0-3
  isPlaying: boolean;
  color?: string;
  size?: "sm" | "md";
}

export default function BeatIndicator({
  currentBeat,
  isPlaying,
  color = "var(--accent)",
  size = "md",
}: BeatIndicatorProps) {
  const dotSize = size === "sm" ? "w-1.5 h-1.5" : "w-2 h-2";
  const gap = size === "sm" ? "gap-1" : "gap-1.5";

  return (
    <div className={`flex items-center ${gap}`}>
      {[0, 1, 2, 3].map((beat) => {
        const isActive = isPlaying && currentBeat === beat;
        return (
          <span
            key={beat}
            className={`${dotSize} rounded-full transition-all duration-75`}
            style={{
              background: isActive ? color : `${color}33`,
              transform: isActive ? "scale(1.2)" : "scale(1)",
            }}
          />
        );
      })}
    </div>
  );
}
