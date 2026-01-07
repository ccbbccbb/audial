'use client';

import {
  selectHasPlayingTracks,
  selectMaster,
  selectMasterVolume,
  useMultiTrackStore,
} from '@/lib/store/useMultiTrackStore';
import BeatIndicator from '../clock/BeatIndicator';
import VolumeSlider from './VolumeSlider';

interface MasterChannelProps {
  compact?: boolean;
}

export default function MasterChannel({ compact = false }: MasterChannelProps) {
  const master = useMultiTrackStore(selectMaster);
  const masterVolume = useMultiTrackStore(selectMasterVolume);
  const hasPlayingTracks = useMultiTrackStore(selectHasPlayingTracks);
  const setMasterVolume = useMultiTrackStore((s) => s.setMasterVolume);
  const setMasterBpm = useMultiTrackStore((s) => s.setMasterBpm);

  if (compact) {
    return (
      <div className="flex flex-col items-center gap-1 p-2">
        <span className="text-[10px] font-medium" style={{ color: 'var(--accent)' }}>
          MST
        </span>
        <VolumeSlider
          value={masterVolume}
          onChange={setMasterVolume}
          color="var(--accent)"
          height={60}
        />
      </div>
    );
  }

  return (
    <div
      className="flex flex-col items-center gap-2 p-2 rounded"
      style={{
        background: hasPlayingTracks ? 'rgba(255, 0, 89, 0.05)' : 'transparent',
        border: `1px solid ${hasPlayingTracks ? 'var(--accent)' : 'var(--border)'}`,
      }}
    >
      {/* Label */}
      <span className="text-xs font-bold" style={{ color: 'var(--accent)' }}>
        MASTER
      </span>

      {/* BPM control */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => setMasterBpm(master.bpm - 1)}
          className="w-5 h-5 text-xs rounded"
          style={{ color: 'var(--text-alt)', border: '1px solid var(--border)' }}
        >
          -
        </button>
        <input
          type="number"
          value={master.bpm}
          onChange={(e) => setMasterBpm(parseInt(e.target.value, 10) || 120)}
          className="w-12 text-center text-xs font-mono bg-transparent border rounded outline-none"
          style={{ borderColor: 'var(--border)', color: 'var(--accent)' }}
          min={20}
          max={300}
        />
        <button
          onClick={() => setMasterBpm(master.bpm + 1)}
          className="w-5 h-5 text-xs rounded"
          style={{ color: 'var(--text-alt)', border: '1px solid var(--border)' }}
        >
          +
        </button>
      </div>

      {/* Beat indicator */}
      <BeatIndicator currentBeat={master.currentBeat} isPlaying={hasPlayingTracks} size="md" />

      {/* Master volume */}
      <VolumeSlider
        value={masterVolume}
        onChange={setMasterVolume}
        color="var(--accent)"
        height={80}
        label="Vol"
      />
    </div>
  );
}
