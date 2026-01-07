// Core type definitions for multi-track DAW engine

import { EffectInstance } from '@/lib/effects/EffectDefinitions';

export type TrackId = 1 | 2 | 3 | 4;
export type ReturnId = 'A' | 'B' | 'C' | 'D';
export type TempoRatio = 0.5 | 1 | 2;
export type QuantizeMode = 'bar' | 'beat' | 'immediate';

// Send levels to return tracks
export interface SendLevels {
  A: number;  // 0-1, reverb send
  B: number;  // 0-1, delay send
  C: number;  // 0-1, filter send
  D: number;  // 0-1, custom send
}

// Track state (serializable)
export interface TrackState {
  id: TrackId;
  name: string;
  code: string;
  isPlaying: boolean;
  isMuted: boolean;
  isSolo: boolean;
  isCollapsed: boolean;
  volume: number;         // 0-1
  pan: number;            // -1 to 1
  tempoRatio: TempoRatio;
  sendLevels: SendLevels;
}

// Return track state
export interface ReturnTrackState {
  id: ReturnId;
  name: string;
  isLocked: boolean;
  isMuted: boolean;
  isBypassed: boolean;
  volume: number;         // 0-1
  effectType: 'reverb' | 'delay' | 'filter' | 'custom' | 'none';
  effectParams: Record<string, number>;
  effects: EffectInstance[];  // Effect chain for this return
}

// Master clock state
export interface MasterClockState {
  bpm: number;            // 20-300
  isRunning: boolean;
  currentBeat: number;    // 0-3
  currentBar: number;
}

// Full DAW state
export interface DAWState {
  tracks: Record<TrackId, TrackState>;
  returns: Record<ReturnId, ReturnTrackState>;
  master: MasterClockState;
  masterVolume: number;
  activeMobileTrack: TrackId;  // For mobile tab selection
}

// Audio node references (non-serializable, runtime only)
export interface TrackAudioNodes {
  gainNode: GainNode | null;
  panNode: StereoPannerNode | null;
  sendNodes: Record<ReturnId, GainNode>;
}

export interface ReturnAudioNodes {
  inputNode: GainNode | null;
  outputNode: GainNode | null;
}

// Track colors for visual distinction
export const TRACK_COLORS: Record<TrackId, { primary: string; bg: string }> = {
  1: { primary: '#FF0059', bg: 'rgba(255, 0, 89, 0.05)' },   // Pink (default accent)
  2: { primary: '#00C2FF', bg: 'rgba(0, 194, 255, 0.05)' },  // Cyan
  3: { primary: '#FFB800', bg: 'rgba(255, 184, 0, 0.05)' },  // Amber
  4: { primary: '#00FF88', bg: 'rgba(0, 255, 136, 0.05)' },  // Green
};

// Return track labels
export const RETURN_LABELS: Record<ReturnId, string> = {
  A: 'Reverb',
  B: 'Delay',
  C: 'Filter',
  D: 'Custom',
};

// Default track code template
export const DEFAULT_TRACK_CODE = `setcpm(120)

// Pattern here
$: s("bd sd").gain(0.5)
`;

// Create default track state
export function createDefaultTrackState(id: TrackId): TrackState {
  return {
    id,
    name: `Track ${id}`,
    code: DEFAULT_TRACK_CODE,
    isPlaying: false,
    isMuted: false,
    isSolo: false,
    isCollapsed: false,
    volume: 0.8,
    pan: 0,
    tempoRatio: 1,
    sendLevels: { A: 0, B: 0, C: 0, D: 0 },
  };
}

// Default return track configurations
export const DEFAULT_RETURN_CONFIGS: Record<ReturnId, Partial<ReturnTrackState>> = {
  A: {
    name: 'Reverb',
    effectType: 'reverb',
    effectParams: { room: 0.6, decay: 2, damping: 0.5 }
  },
  B: {
    name: 'Delay',
    effectType: 'delay',
    effectParams: { time: 0.25, feedback: 0.4, mix: 0.5 }
  },
  C: {
    name: 'Filter',
    effectType: 'filter',
    effectParams: { type: 0, cutoff: 2000, resonance: 5 }
  },
  D: {
    name: 'Custom',
    effectType: 'none',
    effectParams: {}
  },
};

// Create default return track state
export function createDefaultReturnState(id: ReturnId): ReturnTrackState {
  const config = DEFAULT_RETURN_CONFIGS[id];
  return {
    id,
    name: config.name || id,
    isLocked: id === 'A' || id === 'B',  // Lock default effects
    isMuted: false,
    isBypassed: false,
    volume: 0.8,
    effectType: config.effectType || 'none',
    effectParams: config.effectParams || {},
    effects: [],  // Initially empty, effects added via UI
  };
}

// Create default master clock state
export function createDefaultMasterState(): MasterClockState {
  return {
    bpm: 120,
    isRunning: false,
    currentBeat: 0,
    currentBar: 0,
  };
}

// Create full default DAW state
export function createDefaultDAWState(): DAWState {
  return {
    tracks: {
      1: createDefaultTrackState(1),
      2: createDefaultTrackState(2),
      3: createDefaultTrackState(3),
      4: createDefaultTrackState(4),
    },
    returns: {
      A: createDefaultReturnState('A'),
      B: createDefaultReturnState('B'),
      C: createDefaultReturnState('C'),
      D: createDefaultReturnState('D'),
    },
    master: createDefaultMasterState(),
    masterVolume: 0.8,
    activeMobileTrack: 1,
  };
}

// Orbit mapping for send/return routing
export const ORBIT_TO_RETURN: Record<number, ReturnId | 'dry'> = {
  0: 'dry',
  1: 'A',
  2: 'B',
  3: 'C',
  4: 'D',
};

export const RETURN_TO_ORBIT: Record<ReturnId, number> = {
  A: 1,
  B: 2,
  C: 3,
  D: 4,
};

// Compute effective mute state considering solo
export function computeEffectiveMute(
  track: TrackState,
  allTracks: Record<TrackId, TrackState>
): boolean {
  if (track.isMuted) return true;

  // Check if any track is soloed
  const soloedTracks = Object.values(allTracks).filter(t => t.isSolo);
  if (soloedTracks.length === 0) return false;

  // If there are soloed tracks, mute non-soloed tracks
  return !track.isSolo;
}
