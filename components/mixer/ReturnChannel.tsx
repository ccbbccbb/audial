"use client";

import { useState } from "react";
import { ReturnId } from "@/lib/engine/types";
import {
  useMultiTrackStore,
  selectReturn,
} from "@/lib/store/useMultiTrackStore";
import VolumeSlider from "./VolumeSlider";
import EffectChainPanel from "../effects/EffectChainPanel";
import { EffectInstance } from "@/lib/effects/EffectDefinitions";

// Return track colors
const returnColors: Record<ReturnId, string> = {
  A: "#F59E0B", // Amber - Reverb
  B: "#3B82F6", // Blue - Delay
  C: "#10B981", // Emerald - Filter
  D: "#8B5CF6", // Purple - Custom
};

// Default return track names
const returnNames: Record<ReturnId, string> = {
  A: "Reverb",
  B: "Delay",
  C: "Filter",
  D: "Custom",
};

interface ReturnChannelProps {
  returnId: ReturnId;
  compact?: boolean;
}

export default function ReturnChannel({ returnId, compact = false }: ReturnChannelProps) {
  const returnTrack = useMultiTrackStore(selectReturn(returnId));
  const setReturnVolume = useMultiTrackStore((s) => s.setReturnVolume);
  const toggleReturnMute = useMultiTrackStore((s) => s.toggleReturnMute);
  const setReturnEffects = useMultiTrackStore((s) => s.setReturnEffects);
  const addReturnEffect = useMultiTrackStore((s) => s.addReturnEffect);
  const removeReturnEffect = useMultiTrackStore((s) => s.removeReturnEffect);
  const updateReturnEffect = useMultiTrackStore((s) => s.updateReturnEffect);
  const toggleReturnEffectBypass = useMultiTrackStore((s) => s.toggleReturnEffectBypass);
  const toggleReturnLock = useMultiTrackStore((s) => s.toggleReturnLock);

  const [showEffects, setShowEffects] = useState(false);

  const color = returnColors[returnId];

  if (compact) {
    return (
      <div className="flex flex-col items-center gap-1 p-1.5">
        <div className="flex items-center gap-1">
          <span
            className="w-4 h-4 rounded flex items-center justify-center text-[9px] font-bold"
            style={{ background: color, color: "white" }}
          >
            {returnId}
          </span>
          <button
            onClick={() => toggleReturnMute(returnId)}
            className={`w-5 h-5 text-[8px] font-bold rounded ${returnTrack.isMuted ? "opacity-50" : ""}`}
            style={{
              background: returnTrack.isMuted ? "var(--border)" : color,
              color: returnTrack.isMuted ? "var(--text-alt)" : "white",
            }}
          >
            {returnTrack.isMuted ? "M" : returnNames[returnId].charAt(0)}
          </button>
        </div>
        <VolumeSlider
          value={returnTrack.volume}
          onChange={(v) => setReturnVolume(returnId, v)}
          color={color}
          height={50}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-1.5 relative">
      {/* Return label */}
      <div className="flex items-center gap-1">
        <span
          className="w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold"
          style={{ background: color, color: "white" }}
        >
          {returnId}
        </span>
        <span className="text-[10px] font-medium" style={{ color: "var(--text)" }}>
          {returnNames[returnId]}
        </span>
      </div>

      {/* Controls row */}
      <div className="flex items-center gap-1">
        {/* Mute button */}
        <button
          onClick={() => toggleReturnMute(returnId)}
          className={`w-6 h-5 text-[9px] font-bold rounded transition-colors ${
            returnTrack.isMuted ? "opacity-60" : ""
          }`}
          style={{
            background: returnTrack.isMuted ? "var(--accent)" : "var(--surface)",
            color: returnTrack.isMuted ? "white" : "var(--text-alt)",
            border: `1px solid ${returnTrack.isMuted ? "var(--accent)" : "var(--border)"}`,
          }}
          title={returnTrack.isMuted ? "Unmute return" : "Mute return"}
        >
          M
        </button>

        {/* Lock button */}
        <button
          onClick={() => toggleReturnLock(returnId)}
          className="w-6 h-5 text-[9px] rounded transition-colors"
          style={{
            background: returnTrack.isLocked ? color : "var(--surface)",
            color: returnTrack.isLocked ? "white" : "var(--text-alt)",
            border: `1px solid ${returnTrack.isLocked ? color : "var(--border)"}`,
          }}
          title={returnTrack.isLocked ? "Unlock effects" : "Lock effects"}
        >
          {returnTrack.isLocked ? "🔒" : "🔓"}
        </button>

        {/* Effects button */}
        <button
          onClick={() => setShowEffects(!showEffects)}
          className="w-6 h-5 text-[9px] font-bold rounded transition-colors"
          style={{
            background: showEffects ? color : "var(--surface)",
            color: showEffects ? "white" : "var(--text-alt)",
            border: `1px solid ${showEffects ? color : "var(--border)"}`,
          }}
          title="Show/hide effects"
        >
          FX
        </button>
      </div>

      {/* Volume fader */}
      <VolumeSlider
        value={returnTrack.volume}
        onChange={(v) => setReturnVolume(returnId, v)}
        color={color}
        height={70}
        label="Vol"
      />

      {/* Effect chain popup */}
      {showEffects && (
        <div
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-20"
          style={{ width: "200px" }}
        >
          <EffectChainPanel
            effects={returnTrack.effects}
            onAddEffect={(effectId) => addReturnEffect(returnId, effectId)}
            onRemoveEffect={(instanceId) => removeReturnEffect(returnId, instanceId)}
            onUpdateEffect={(instanceId, paramId, value) =>
              updateReturnEffect(returnId, instanceId, paramId, value)
            }
            onToggleBypass={(instanceId) => toggleReturnEffectBypass(returnId, instanceId)}
            onReorderEffects={(effects) => setReturnEffects(returnId, effects)}
            title={`Return ${returnId} Effects`}
            compact
            maxHeight={200}
          />
        </div>
      )}
    </div>
  );
}
