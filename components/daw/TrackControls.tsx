'use client';

import { type TempoRatio, TRACK_COLORS, type TrackId } from '@/lib/engine/types';
import {
  selectHasSoloedTracks,
  selectTrack,
  useMultiTrackStore,
} from '@/lib/store/useMultiTrackStore';

interface TrackControlsProps {
  trackId: TrackId;
  onPlay: () => void;
}

export default function TrackControls({ trackId, onPlay }: TrackControlsProps) {
  const track = useMultiTrackStore(selectTrack(trackId));
  const hasSoloedTracks = useMultiTrackStore(selectHasSoloedTracks);
  const toggleMute = useMultiTrackStore((s) => s.toggleTrackMute);
  const toggleSolo = useMultiTrackStore((s) => s.toggleTrackSolo);
  const setTempoRatio = useMultiTrackStore((s) => s.setTrackTempoRatio);

  const trackColor = TRACK_COLORS[trackId];

  // Compute if track is effectively muted (by solo logic)
  const isEffectivelyMuted = track.isMuted || (hasSoloedTracks && !track.isSolo);

  const tempoRatios: TempoRatio[] = [0.5, 1, 2];

  return (
    <div
      className="flex items-center justify-between px-2 py-1.5 border-t gap-2"
      style={{ borderColor: 'var(--border)' }}
    >
      {/* Left: Play/Stop, Mute, Solo */}
      <div className="flex items-center gap-1">
        {/* Play/Stop */}
        <button
          onClick={onPlay}
          className="px-2 py-1 text-xs font-medium rounded transition-all"
          style={{
            background: track.isPlaying ? trackColor.primary : 'transparent',
            color: track.isPlaying ? 'white' : trackColor.primary,
            border: `1px solid ${trackColor.primary}`,
          }}
          title={track.isPlaying ? 'Stop' : 'Play'}
        >
          {track.isPlaying ? '■' : '▶'}
        </button>

        {/* Mute */}
        <button
          onClick={() => toggleMute(trackId)}
          className="px-2 py-1 text-xs font-medium rounded transition-all"
          style={{
            background: track.isMuted
              ? '#ef4444'
              : isEffectivelyMuted
                ? '#ef444440'
                : 'transparent',
            color: track.isMuted || isEffectivelyMuted ? 'white' : 'var(--text-alt)',
            border: `1px solid ${track.isMuted || isEffectivelyMuted ? '#ef4444' : 'var(--border)'}`,
          }}
          title={track.isMuted ? 'Unmute' : 'Mute'}
        >
          M
        </button>

        {/* Solo */}
        <button
          onClick={() => toggleSolo(trackId)}
          className="px-2 py-1 text-xs font-medium rounded transition-all"
          style={{
            background: track.isSolo ? '#eab308' : 'transparent',
            color: track.isSolo ? 'white' : 'var(--text-alt)',
            border: `1px solid ${track.isSolo ? '#eab308' : 'var(--border)'}`,
          }}
          title={track.isSolo ? 'Unsolo' : 'Solo'}
        >
          S
        </button>
      </div>

      {/* Right: Tempo ratio selector */}
      <div className="flex items-center gap-1">
        <span className="text-xs" style={{ color: 'var(--text-alt)' }}>
          Ratio:
        </span>
        <select
          value={track.tempoRatio}
          onChange={(e) => setTempoRatio(trackId, parseFloat(e.target.value) as TempoRatio)}
          className="text-xs px-1 py-0.5 rounded bg-transparent border outline-none cursor-pointer"
          style={{
            borderColor: 'var(--border)',
            color: 'var(--text-alt)',
          }}
        >
          {tempoRatios.map((ratio) => (
            <option key={ratio} value={ratio}>
              {ratio}x
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
