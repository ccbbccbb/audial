'use client';

import { TRACK_COLORS, type TrackId } from '@/lib/engine/types';
import { selectMaster, selectTrack, useMultiTrackStore } from '@/lib/store/useMultiTrackStore';
import BeatIndicator from '../clock/BeatIndicator';

interface TrackHeaderProps {
  trackId: TrackId;
}

export default function TrackHeader({ trackId }: TrackHeaderProps) {
  const track = useMultiTrackStore(selectTrack(trackId));
  const master = useMultiTrackStore(selectMaster);
  const toggleCollapsed = useMultiTrackStore((s) => s.toggleTrackCollapsed);
  const setTrackName = useMultiTrackStore((s) => s.setTrackName);

  const trackColor = TRACK_COLORS[trackId];

  return (
    <div
      className="flex items-center justify-between px-2 py-1.5 border-b select-none"
      style={{
        borderColor: 'var(--border)',
        background: track.isPlaying ? `${trackColor.primary}0d` : 'transparent',
      }}
    >
      {/* Left: Track name (editable) */}
      <div className="flex items-center gap-2 min-w-0">
        <span
          className="w-2 h-2 rounded-full flex-shrink-0"
          style={{
            background: track.isPlaying ? trackColor.primary : 'var(--border)',
          }}
        />
        <input
          type="text"
          value={track.name}
          onChange={(e) => setTrackName(trackId, e.target.value)}
          className="text-xs font-medium bg-transparent border-none outline-none min-w-0 w-full"
          style={{ color: trackColor.primary }}
          title="Click to rename track"
        />
      </div>

      {/* Center: Beat indicator */}
      <div className="flex-shrink-0 mx-2">
        <BeatIndicator
          currentBeat={master.currentBeat}
          isPlaying={track.isPlaying}
          color={trackColor.primary}
          size="sm"
        />
      </div>

      {/* Right: Collapse toggle */}
      <button
        onClick={() => toggleCollapsed(trackId)}
        className="p-1 hover:opacity-80 transition-opacity text-xs"
        style={{ color: 'var(--text-alt)' }}
        title={track.isCollapsed ? 'Expand editor' : 'Collapse editor'}
      >
        {track.isCollapsed ? '▼' : '▲'}
      </button>
    </div>
  );
}
