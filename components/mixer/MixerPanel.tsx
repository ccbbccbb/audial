"use client";

import { useState } from "react";
import { TrackId, ReturnId } from "@/lib/engine/types";
import TrackChannel from "./TrackChannel";
import ReturnChannel from "./ReturnChannel";
import MasterChannel from "./MasterChannel";

interface MixerPanelProps {
  compact?: boolean;
}

export default function MixerPanel({ compact = false }: MixerPanelProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const trackIds: TrackId[] = [1, 2, 3, 4];
  const returnIds: ReturnId[] = ['A', 'B', 'C', 'D'];

  if (isCollapsed) {
    return (
      <div
        className="flex items-center justify-center py-2 cursor-pointer hover:bg-opacity-50"
        style={{ background: "var(--surface-alt)", borderTop: "1px solid var(--border)" }}
        onClick={() => setIsCollapsed(false)}
      >
        <span className="text-xs" style={{ color: "var(--text-alt)" }}>
          ▲ Show Mixer
        </span>
      </div>
    );
  }

  return (
    <div
      className="border-t"
      style={{ background: "var(--surface-alt)", borderColor: "var(--border)" }}
    >
      {/* Header with collapse toggle */}
      <div
        className="flex items-center justify-between px-3 py-1 cursor-pointer hover:opacity-80"
        onClick={() => setIsCollapsed(true)}
      >
        <span className="text-xs font-medium" style={{ color: "var(--text-alt)" }}>
          MIXER
        </span>
        <span className="text-xs" style={{ color: "var(--text-alt)" }}>
          ▼
        </span>
      </div>

      {/* Channel strips */}
      <div
        className="flex items-end justify-center gap-1 px-2 pb-2 overflow-x-auto"
        style={{ maxHeight: compact ? "120px" : "200px" }}
      >
        {/* Track channels */}
        {trackIds.map((id) => (
          <TrackChannel key={id} trackId={id} compact={compact} />
        ))}

        {/* Divider */}
        <div
          className="self-stretch mx-2"
          style={{ width: 1, background: "var(--border)" }}
        />

        {/* Return channels */}
        {returnIds.map((id) => (
          <ReturnChannel key={id} returnId={id} compact={compact} />
        ))}

        {/* Divider */}
        <div
          className="self-stretch mx-2"
          style={{ width: 1, background: "var(--border)" }}
        />

        {/* Master channel */}
        <MasterChannel compact={compact} />
      </div>
    </div>
  );
}
