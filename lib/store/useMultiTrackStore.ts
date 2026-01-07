import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createEffectInstance, type EffectInstance } from '../effects/EffectDefinitions';
import {
  createDefaultDAWState,
  createDefaultTrackState,
  type DAWState,
  type ReturnId,
  type ReturnTrackState,
  type TempoRatio,
  type TrackId,
  type TrackState,
} from '../engine/types';

// Actions interface
interface DAWActions {
  // Track actions
  setTrackCode: (id: TrackId, code: string) => void;
  setTrackName: (id: TrackId, name: string) => void;
  setTrackPlaying: (id: TrackId, playing: boolean) => void;
  setTrackVolume: (id: TrackId, volume: number) => void;
  setTrackPan: (id: TrackId, pan: number) => void;
  setTrackMute: (id: TrackId, muted: boolean) => void;
  toggleTrackMute: (id: TrackId) => void;
  setTrackSolo: (id: TrackId, solo: boolean) => void;
  toggleTrackSolo: (id: TrackId) => void;
  setTrackCollapsed: (id: TrackId, collapsed: boolean) => void;
  toggleTrackCollapsed: (id: TrackId) => void;
  setTrackTempoRatio: (id: TrackId, ratio: TempoRatio) => void;
  setTrackSend: (id: TrackId, returnId: ReturnId, level: number) => void;
  resetTrack: (id: TrackId) => void;

  // Return track actions
  setReturnVolume: (id: ReturnId, volume: number) => void;
  setReturnMute: (id: ReturnId, muted: boolean) => void;
  toggleReturnMute: (id: ReturnId) => void;
  setReturnBypass: (id: ReturnId, bypassed: boolean) => void;
  toggleReturnBypass: (id: ReturnId) => void;
  setReturnLock: (id: ReturnId, locked: boolean) => void;
  toggleReturnLock: (id: ReturnId) => void;
  setReturnName: (id: ReturnId, name: string) => void;

  // Return effect actions
  setReturnEffects: (id: ReturnId, effects: EffectInstance[]) => void;
  addReturnEffect: (id: ReturnId, effectId: string) => void;
  removeReturnEffect: (id: ReturnId, instanceId: string) => void;
  updateReturnEffect: (id: ReturnId, instanceId: string, paramId: string, value: number) => void;
  toggleReturnEffectBypass: (id: ReturnId, instanceId: string) => void;
  reorderReturnEffects: (id: ReturnId, fromIndex: number, toIndex: number) => void;

  // Master actions
  setMasterBpm: (bpm: number) => void;
  setMasterRunning: (running: boolean) => void;
  setMasterBeat: (beat: number) => void;
  setMasterBar: (bar: number) => void;
  setMasterVolume: (volume: number) => void;

  // Global actions
  startAllTracks: () => void;
  stopAllTracks: () => void;
  setActiveMobileTrack: (id: TrackId) => void;
  resetAllTracks: () => void;

  // Utility
  getTrack: (id: TrackId) => TrackState;
  getReturn: (id: ReturnId) => ReturnTrackState;
}

type DAWStore = DAWState & DAWActions;

export const useMultiTrackStore = create<DAWStore>()(
  persist(
    (set, get) => ({
      // Initial state
      ...createDefaultDAWState(),

      // Track actions
      setTrackCode: (id, code) =>
        set((state) => ({
          tracks: {
            ...state.tracks,
            [id]: { ...state.tracks[id], code },
          },
        })),

      setTrackName: (id, name) =>
        set((state) => ({
          tracks: {
            ...state.tracks,
            [id]: { ...state.tracks[id], name },
          },
        })),

      setTrackPlaying: (id, isPlaying) =>
        set((state) => ({
          tracks: {
            ...state.tracks,
            [id]: { ...state.tracks[id], isPlaying },
          },
        })),

      setTrackVolume: (id, volume) =>
        set((state) => ({
          tracks: {
            ...state.tracks,
            [id]: { ...state.tracks[id], volume: Math.max(0, Math.min(1, volume)) },
          },
        })),

      setTrackPan: (id, pan) =>
        set((state) => ({
          tracks: {
            ...state.tracks,
            [id]: { ...state.tracks[id], pan: Math.max(-1, Math.min(1, pan)) },
          },
        })),

      setTrackMute: (id, isMuted) =>
        set((state) => ({
          tracks: {
            ...state.tracks,
            [id]: { ...state.tracks[id], isMuted },
          },
        })),

      toggleTrackMute: (id) =>
        set((state) => ({
          tracks: {
            ...state.tracks,
            [id]: { ...state.tracks[id], isMuted: !state.tracks[id].isMuted },
          },
        })),

      setTrackSolo: (id, isSolo) =>
        set((state) => ({
          tracks: {
            ...state.tracks,
            [id]: { ...state.tracks[id], isSolo },
          },
        })),

      toggleTrackSolo: (id) =>
        set((state) => ({
          tracks: {
            ...state.tracks,
            [id]: { ...state.tracks[id], isSolo: !state.tracks[id].isSolo },
          },
        })),

      setTrackCollapsed: (id, isCollapsed) =>
        set((state) => ({
          tracks: {
            ...state.tracks,
            [id]: { ...state.tracks[id], isCollapsed },
          },
        })),

      toggleTrackCollapsed: (id) =>
        set((state) => ({
          tracks: {
            ...state.tracks,
            [id]: { ...state.tracks[id], isCollapsed: !state.tracks[id].isCollapsed },
          },
        })),

      setTrackTempoRatio: (id, tempoRatio) =>
        set((state) => ({
          tracks: {
            ...state.tracks,
            [id]: { ...state.tracks[id], tempoRatio },
          },
        })),

      setTrackSend: (id, returnId, level) =>
        set((state) => ({
          tracks: {
            ...state.tracks,
            [id]: {
              ...state.tracks[id],
              sendLevels: {
                ...state.tracks[id].sendLevels,
                [returnId]: Math.max(0, Math.min(1, level)),
              },
            },
          },
        })),

      resetTrack: (id) =>
        set((state) => ({
          tracks: {
            ...state.tracks,
            [id]: createDefaultTrackState(id),
          },
        })),

      // Return track actions
      setReturnVolume: (id, volume) =>
        set((state) => ({
          returns: {
            ...state.returns,
            [id]: { ...state.returns[id], volume: Math.max(0, Math.min(1, volume)) },
          },
        })),

      setReturnMute: (id, isMuted) =>
        set((state) => ({
          returns: {
            ...state.returns,
            [id]: { ...state.returns[id], isMuted },
          },
        })),

      toggleReturnMute: (id) =>
        set((state) => ({
          returns: {
            ...state.returns,
            [id]: { ...state.returns[id], isMuted: !state.returns[id].isMuted },
          },
        })),

      setReturnBypass: (id, isBypassed) =>
        set((state) => ({
          returns: {
            ...state.returns,
            [id]: { ...state.returns[id], isBypassed },
          },
        })),

      toggleReturnBypass: (id) =>
        set((state) => ({
          returns: {
            ...state.returns,
            [id]: { ...state.returns[id], isBypassed: !state.returns[id].isBypassed },
          },
        })),

      setReturnLock: (id, isLocked) =>
        set((state) => ({
          returns: {
            ...state.returns,
            [id]: { ...state.returns[id], isLocked },
          },
        })),

      toggleReturnLock: (id) =>
        set((state) => ({
          returns: {
            ...state.returns,
            [id]: { ...state.returns[id], isLocked: !state.returns[id].isLocked },
          },
        })),

      setReturnName: (id, name) =>
        set((state) => ({
          returns: {
            ...state.returns,
            [id]: { ...state.returns[id], name },
          },
        })),

      // Return effect actions
      setReturnEffects: (id, effects) =>
        set((state) => ({
          returns: {
            ...state.returns,
            [id]: { ...state.returns[id], effects },
          },
        })),

      addReturnEffect: (id, effectId) =>
        set((state) => {
          const instance = createEffectInstance(effectId);
          if (!instance) return state;
          return {
            returns: {
              ...state.returns,
              [id]: {
                ...state.returns[id],
                effects: [...state.returns[id].effects, instance],
              },
            },
          };
        }),

      removeReturnEffect: (id, instanceId) =>
        set((state) => ({
          returns: {
            ...state.returns,
            [id]: {
              ...state.returns[id],
              effects: state.returns[id].effects.filter((e) => e.id !== instanceId),
            },
          },
        })),

      updateReturnEffect: (id, instanceId, paramId, value) =>
        set((state) => ({
          returns: {
            ...state.returns,
            [id]: {
              ...state.returns[id],
              effects: state.returns[id].effects.map((e) =>
                e.id === instanceId ? { ...e, values: { ...e.values, [paramId]: value } } : e
              ),
            },
          },
        })),

      toggleReturnEffectBypass: (id, instanceId) =>
        set((state) => ({
          returns: {
            ...state.returns,
            [id]: {
              ...state.returns[id],
              effects: state.returns[id].effects.map((e) =>
                e.id === instanceId ? { ...e, bypassed: !e.bypassed } : e
              ),
            },
          },
        })),

      reorderReturnEffects: (id, fromIndex, toIndex) =>
        set((state) => {
          const effects = [...state.returns[id].effects];
          const [moved] = effects.splice(fromIndex, 1);
          effects.splice(toIndex, 0, moved);
          return {
            returns: {
              ...state.returns,
              [id]: { ...state.returns[id], effects },
            },
          };
        }),

      // Master actions
      setMasterBpm: (bpm) =>
        set((state) => ({
          master: { ...state.master, bpm: Math.max(20, Math.min(300, bpm)) },
        })),

      setMasterRunning: (isRunning) =>
        set((state) => ({
          master: { ...state.master, isRunning },
        })),

      setMasterBeat: (currentBeat) =>
        set((state) => ({
          master: { ...state.master, currentBeat },
        })),

      setMasterBar: (currentBar) =>
        set((state) => ({
          master: { ...state.master, currentBar },
        })),

      setMasterVolume: (masterVolume) =>
        set(() => ({
          masterVolume: Math.max(0, Math.min(1, masterVolume)),
        })),

      // Global actions
      startAllTracks: () =>
        set((state) => ({
          tracks: Object.fromEntries(
            Object.entries(state.tracks).map(([id, track]) => [id, { ...track, isPlaying: true }])
          ) as Record<TrackId, TrackState>,
          master: { ...state.master, isRunning: true },
        })),

      stopAllTracks: () =>
        set((state) => ({
          tracks: Object.fromEntries(
            Object.entries(state.tracks).map(([id, track]) => [id, { ...track, isPlaying: false }])
          ) as Record<TrackId, TrackState>,
          master: { ...state.master, isRunning: false },
        })),

      setActiveMobileTrack: (activeMobileTrack) =>
        set(() => ({
          activeMobileTrack,
        })),

      resetAllTracks: () => set(() => createDefaultDAWState()),

      // Utility getters
      getTrack: (id) => get().tracks[id],
      getReturn: (id) => get().returns[id],
    }),
    {
      name: 'audial-multitrack-state',
      partialize: (state) => ({
        tracks: state.tracks,
        returns: state.returns,
        master: state.master,
        masterVolume: state.masterVolume,
        activeMobileTrack: state.activeMobileTrack,
      }),
    }
  )
);

// Selectors for optimized re-renders
export const selectTrack = (id: TrackId) => (state: DAWStore) => state.tracks[id];
export const selectReturn = (id: ReturnId) => (state: DAWStore) => state.returns[id];
export const selectMaster = (state: DAWStore) => state.master;
export const selectMasterVolume = (state: DAWStore) => state.masterVolume;
export const selectAllTracks = (state: DAWStore) => state.tracks;
export const selectAllReturns = (state: DAWStore) => state.returns;
export const selectActiveMobileTrack = (state: DAWStore) => state.activeMobileTrack;

// Check if any track is soloed
export const selectHasSoloedTracks = (state: DAWStore) =>
  Object.values(state.tracks).some((t) => t.isSolo);

// Check if any track is playing
export const selectHasPlayingTracks = (state: DAWStore) =>
  Object.values(state.tracks).some((t) => t.isPlaying);
