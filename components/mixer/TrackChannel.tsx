'use client';

import { useState } from 'react';
import { type ReturnId, TRACK_COLORS, type TrackId } from '@/lib/engine/types';
import {
  selectHasSoloedTracks,
  selectTrack,
  useMultiTrackStore,
} from '@/lib/store/useMultiTrackStore';
import PanKnob from './PanKnob';
import SendKnob from './SendKnob';
import VolumeSlider from './VolumeSlider';

// Return track colors (matching ReturnChannel)
const returnColors: Record<ReturnId, string> = {
  A: '#F59E0B',
  B: '#3B82F6',
  C: '#10B981',
  D: '#8B5CF6',
};

interface TrackChannelProps {
  trackId: TrackId;
  compact?: boolean;
}

export default function TrackChannel({ trackId, compact = false }: TrackChannelProps) {
  const [showSends, setShowSends] = useState(false);
  const track = useMultiTrackStore(selectTrack(trackId));
  const hasSoloedTracks = useMultiTrackStore(selectHasSoloedTracks);
  const setVolume = useMultiTrackStore((s) => s.setTrackVolume);
  const setPan = useMultiTrackStore((s) => s.setTrackPan);
  const toggleMute = useMultiTrackStore((s) => s.toggleTrackMute);
  const toggleSolo = useMultiTrackStore((s) => s.toggleTrackSolo);
  const setTrackSend = useMultiTrackStore((s) => s.setTrackSend);

  const trackColor = TRACK_COLORS[trackId];
  const isEffectivelyMuted = track.isMuted || (hasSoloedTracks && !track.isSolo);
  const hasSends = Object.values(track.sendLevels).some((v) => v > 0);

  if (compact) {
    // Compact view: just fader and buttons
    return (
      <div className="flex flex-col items-center gap-1 p-2">
        <span className="text-[10px] font-medium" style={{ color: trackColor.primary }}>
          T{trackId}
        </span>
        <VolumeSlider
          value={track.volume}
          onChange={(v) => setVolume(trackId, v)}
          color={trackColor.primary}
          height={60}
        />
        <div className="flex gap-0.5">
          <button
            onClick={() => toggleMute(trackId)}
            className="w-5 h-5 text-[9px] font-bold rounded"
            style={{
              background: track.isMuted
                ? '#ef4444'
                : isEffectivelyMuted
                  ? '#ef444440'
                  : 'transparent',
              color: track.isMuted || isEffectivelyMuted ? 'white' : 'var(--text-alt)',
              border: `1px solid ${track.isMuted || isEffectivelyMuted ? '#ef4444' : 'var(--border)'}`,
            }}
          >
            M
          </button>
          <button
            onClick={() => toggleSolo(trackId)}
            className="w-5 h-5 text-[9px] font-bold rounded"
            style={{
              background: track.isSolo ? '#eab308' : 'transparent',
              color: track.isSolo ? 'white' : 'var(--text-alt)',
              border: `1px solid ${track.isSolo ? '#eab308' : 'var(--border)'}`,
            }}
          >
            S
          </button>
        </div>
      </div>
    );
  }

  // Full view with pan, sends, and labels
  return (
    <div
      className="flex flex-col items-center gap-2 p-2 rounded relative"
      style={{
        background: track.isPlaying ? `${trackColor.primary}0d` : 'transparent',
        border: `1px solid ${track.isPlaying ? trackColor.primary : 'var(--border)'}`,
      }}
    >
      {/* Track name */}
      <span
        className="text-xs font-medium truncate max-w-full"
        style={{ color: trackColor.primary }}
      >
        {track.name}
      </span>

      {/* Volume slider */}
      <VolumeSlider
        value={track.volume}
        onChange={(v) => setVolume(trackId, v)}
        color={trackColor.primary}
        height={80}
      />

      {/* Pan knob */}
      <PanKnob
        value={track.pan}
        onChange={(v) => setPan(trackId, v)}
        color={trackColor.primary}
        size={28}
      />

      {/* Sends toggle button */}
      <button
        onClick={() => setShowSends(!showSends)}
        className="w-full text-[9px] py-0.5 rounded transition-colors"
        style={{
          background: showSends || hasSends ? 'var(--surface)' : 'transparent',
          color: hasSends ? 'var(--accent)' : 'var(--text-alt)',
          border: `1px solid ${hasSends ? 'var(--accent)' : 'var(--border)'}`,
        }}
        title={showSends ? 'Hide sends' : 'Show sends'}
      >
        SENDS {hasSends && '•'}
      </button>

      {/* Send knobs popup */}
      {showSends && (
        <div
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 p-2 rounded border z-20"
          style={{ background: 'var(--surface-alt)', borderColor: 'var(--border)' }}
        >
          <div className="grid grid-cols-2 gap-2">
            {(['A', 'B', 'C', 'D'] as ReturnId[]).map((returnId) => (
              <SendKnob
                key={returnId}
                label={returnId}
                value={track.sendLevels[returnId]}
                onChange={(v) => setTrackSend(trackId, returnId, v)}
                color={returnColors[returnId]}
                size={24}
              />
            ))}
          </div>
        </div>
      )}

      {/* Mute/Solo buttons */}
      <div className="flex gap-1">
        <button
          onClick={() => toggleMute(trackId)}
          className="px-2 py-1 text-[10px] font-bold rounded transition-all"
          style={{
            background: track.isMuted
              ? '#ef4444'
              : isEffectivelyMuted
                ? '#ef444440'
                : 'transparent',
            color: track.isMuted || isEffectivelyMuted ? 'white' : 'var(--text-alt)',
            border: `1px solid ${track.isMuted || isEffectivelyMuted ? '#ef4444' : 'var(--border)'}`,
          }}
        >
          M
        </button>
        <button
          onClick={() => toggleSolo(trackId)}
          className="px-2 py-1 text-[10px] font-bold rounded transition-all"
          style={{
            background: track.isSolo ? '#eab308' : 'transparent',
            color: track.isSolo ? 'white' : 'var(--text-alt)',
            border: `1px solid ${track.isSolo ? '#eab308' : 'var(--border)'}`,
          }}
        >
          S
        </button>
      </div>
    </div>
  );
}
