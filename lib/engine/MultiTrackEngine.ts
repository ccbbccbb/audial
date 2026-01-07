import { useMultiTrackStore } from '../store/useMultiTrackStore';
import { type AudioGraph, getAudioGraph } from './AudioGraph';
import { getMasterClock, type MasterClock } from './MasterClock';
import {
  computeEffectiveMute,
  type QuantizeMode,
  type ReturnId,
  type TempoRatio,
  type TrackId,
} from './types';

// StrudelMirror instance type (we'll type this loosely since it's dynamically imported)
type StrudelMirrorInstance = {
  code: string;
  setCode: (code: string) => void;
  evaluate: () => Promise<void>;
  stop: () => void;
  destroy?: () => void;
};

interface TrackInstance {
  mirror: StrudelMirrorInstance | null;
  container: HTMLDivElement | null;
}

/**
 * MultiTrackEngine orchestrates the 4-track DAW.
 * It manages Strudel instances, audio routing, and synchronization.
 */
export class MultiTrackEngine {
  private audioGraph: AudioGraph;
  private masterClock: MasterClock;
  private tracks: Map<TrackId, TrackInstance> = new Map();
  private initialized = false;
  private storeUnsubscribe: (() => void) | null = null;

  constructor() {
    this.audioGraph = getAudioGraph();
    this.masterClock = getMasterClock();
  }

  /**
   * Initialize the engine with a shared AudioContext
   */
  async initialize(audioContext: AudioContext): Promise<void> {
    if (this.initialized) return;

    // Initialize audio graph
    await this.audioGraph.initialize(audioContext);

    // Initialize master clock
    this.masterClock.initialize(audioContext);

    // Subscribe to store changes to sync audio parameters
    this.storeUnsubscribe = useMultiTrackStore.subscribe((state, prevState) => {
      this.syncAudioWithState(state, prevState);
    });

    // Initialize track instances (without Strudel yet - that happens in registerTrack)
    const trackIds: TrackId[] = [1, 2, 3, 4];
    for (const id of trackIds) {
      this.tracks.set(id, { mirror: null, container: null });
    }

    this.initialized = true;
  }

  /**
   * Register a track's DOM container and create its Strudel instance
   */
  async registerTrack(
    trackId: TrackId,
    container: HTMLDivElement,
    createMirror: (
      container: HTMLDivElement,
      destination: GainNode
    ) => Promise<StrudelMirrorInstance>
  ): Promise<void> {
    const destination = this.audioGraph.getTrackDestination(trackId);
    if (!destination) {
      throw new Error(`No audio destination for track ${trackId}`);
    }

    const mirror = await createMirror(container, destination);

    this.tracks.set(trackId, { mirror, container });

    // Sync initial code from store
    const state = useMultiTrackStore.getState();
    const trackState = state.tracks[trackId];
    if (trackState.code && mirror) {
      mirror.setCode(trackState.code);
    }
  }

  /**
   * Unregister a track (cleanup)
   */
  unregisterTrack(trackId: TrackId): void {
    const track = this.tracks.get(trackId);
    if (track?.mirror) {
      track.mirror.stop();
      if (track.mirror.destroy) {
        track.mirror.destroy();
      }
    }
    this.tracks.set(trackId, { mirror: null, container: null });
  }

  /**
   * Sync audio graph with store state changes
   */
  private syncAudioWithState(
    state: ReturnType<typeof useMultiTrackStore.getState>,
    prevState: ReturnType<typeof useMultiTrackStore.getState> | undefined
  ): void {
    // Sync track volumes, pans, mutes
    for (const trackId of [1, 2, 3, 4] as TrackId[]) {
      const track = state.tracks[trackId];
      const prevTrack = prevState?.tracks[trackId];

      // Compute effective mute (considering solo state)
      const effectiveMute = computeEffectiveMute(track, state.tracks);
      const prevEffectiveMute = prevTrack
        ? computeEffectiveMute(prevTrack, prevState?.tracks || state.tracks)
        : false;

      // Volume changed
      if (track.volume !== prevTrack?.volume) {
        if (!effectiveMute) {
          this.audioGraph.setTrackVolume(trackId, track.volume);
        }
      }

      // Pan changed
      if (track.pan !== prevTrack?.pan) {
        this.audioGraph.setTrackPan(trackId, track.pan);
      }

      // Mute state changed (including solo logic)
      if (effectiveMute !== prevEffectiveMute) {
        this.audioGraph.setTrackMute(trackId, effectiveMute, track.volume);
      }

      // Send levels changed
      for (const returnId of ['A', 'B', 'C', 'D'] as ReturnId[]) {
        if (track.sendLevels[returnId] !== prevTrack?.sendLevels[returnId]) {
          this.audioGraph.setTrackSend(trackId, returnId, track.sendLevels[returnId]);
        }
      }
    }

    // Sync return volumes and mutes
    for (const returnId of ['A', 'B', 'C', 'D'] as ReturnId[]) {
      const ret = state.returns[returnId];
      const prevRet = prevState?.returns[returnId];

      if (ret.volume !== prevRet?.volume) {
        if (!ret.isMuted) {
          this.audioGraph.setReturnVolume(returnId, ret.volume);
        }
      }

      if (ret.isMuted !== prevRet?.isMuted) {
        this.audioGraph.setReturnMute(returnId, ret.isMuted, ret.volume);
      }
    }

    // Sync master volume
    if (state.masterVolume !== prevState?.masterVolume) {
      this.audioGraph.setMasterVolume(state.masterVolume);
    }

    // Sync BPM
    if (state.master.bpm !== prevState?.master.bpm) {
      this.masterClock.setBpm(state.master.bpm);
    }
  }

  /**
   * Get a track's Strudel mirror instance
   */
  getTrackMirror(trackId: TrackId): StrudelMirrorInstance | null {
    return this.tracks.get(trackId)?.mirror || null;
  }

  /**
   * Set track code
   */
  setTrackCode(trackId: TrackId, code: string): void {
    const track = this.tracks.get(trackId);
    if (track?.mirror) {
      track.mirror.setCode(code);
    }
    useMultiTrackStore.getState().setTrackCode(trackId, code);
  }

  /**
   * Get track code
   */
  getTrackCode(trackId: TrackId): string {
    const track = this.tracks.get(trackId);
    return track?.mirror?.code || useMultiTrackStore.getState().tracks[trackId].code;
  }

  /**
   * Start a single track (optionally quantized)
   */
  async startTrack(trackId: TrackId, quantize: QuantizeMode = 'immediate'): Promise<void> {
    const track = this.tracks.get(trackId);
    if (!track?.mirror) return;

    const delay = this.masterClock.getQuantizeDelay(quantize);

    if (delay > 0) {
      setTimeout(() => {
        track.mirror?.evaluate();
        useMultiTrackStore.getState().setTrackPlaying(trackId, true);
      }, delay);
    } else {
      await track.mirror.evaluate();
      useMultiTrackStore.getState().setTrackPlaying(trackId, true);
    }

    // Start master clock if not running
    if (!this.masterClock.getIsRunning()) {
      this.masterClock.start();
      useMultiTrackStore.getState().setMasterRunning(true);
    }
  }

  /**
   * Stop a single track
   */
  stopTrack(trackId: TrackId): void {
    const track = this.tracks.get(trackId);
    if (track?.mirror) {
      track.mirror.stop();
    }
    useMultiTrackStore.getState().setTrackPlaying(trackId, false);

    // Check if any tracks are still playing
    const state = useMultiTrackStore.getState();
    const anyPlaying = Object.values(state.tracks).some((t) => t.isPlaying);
    if (!anyPlaying) {
      this.masterClock.stop();
      useMultiTrackStore.getState().setMasterRunning(false);
    }
  }

  /**
   * Start all tracks (optionally quantized)
   */
  async startAllTracks(quantize: QuantizeMode = 'immediate'): Promise<void> {
    const trackIds: TrackId[] = [1, 2, 3, 4];
    const delay = this.masterClock.getQuantizeDelay(quantize);

    if (!this.masterClock.getIsRunning()) {
      this.masterClock.start();
    }

    const startAll = async () => {
      for (const trackId of trackIds) {
        const track = this.tracks.get(trackId);
        if (track?.mirror) {
          await track.mirror.evaluate();
        }
      }
      useMultiTrackStore.getState().startAllTracks();
    };

    if (delay > 0) {
      setTimeout(startAll, delay);
    } else {
      await startAll();
    }
  }

  /**
   * Stop all tracks
   */
  stopAllTracks(): void {
    const trackIds: TrackId[] = [1, 2, 3, 4];
    for (const trackId of trackIds) {
      const track = this.tracks.get(trackId);
      if (track?.mirror) {
        track.mirror.stop();
      }
    }
    this.masterClock.stop();
    useMultiTrackStore.getState().stopAllTracks();
  }

  /**
   * Crossfade between two tracks
   */
  async crossfade(fromTrackId: TrackId, toTrackId: TrackId, durationBars: number): Promise<void> {
    const state = useMultiTrackStore.getState();
    const fromVolume = state.tracks[fromTrackId].volume;
    const toVolume = state.tracks[toTrackId].volume;

    const durationSeconds = durationBars * this.masterClock.getBarDuration();

    // Start the destination track if not playing
    const toTrack = this.tracks.get(toTrackId);
    if (toTrack?.mirror && !state.tracks[toTrackId].isPlaying) {
      await toTrack.mirror.evaluate();
      useMultiTrackStore.getState().setTrackPlaying(toTrackId, true);
    }

    // Perform crossfade
    await this.audioGraph.crossfade(fromTrackId, toTrackId, durationSeconds, fromVolume, toVolume);

    // After crossfade, stop the source track
    setTimeout(() => {
      this.stopTrack(fromTrackId);
    }, durationSeconds * 1000);
  }

  /**
   * Apply tempo ratio to track code
   * This modifies patterns to run at different speeds relative to master
   */
  applyTempoRatio(code: string, ratio: TempoRatio): string {
    if (ratio === 1) return code;

    // For now, we'll inject a global tempo modifier
    // A more sophisticated approach would parse and modify each pattern
    const modifier = ratio < 1 ? `.slow(${1 / ratio})` : `.fast(${ratio})`;

    // Simple approach: wrap each pattern line
    return code.replace(
      /^(\$:\s*)(.+)$/gm,
      (_, prefix, pattern) => `${prefix}(${pattern})${modifier}`
    );
  }

  /**
   * Subscribe to beat updates
   */
  onBeat(callback: (beat: number, bar: number) => void): () => void {
    return this.masterClock.onBeat(callback);
  }

  /**
   * Get current tempo
   */
  getBpm(): number {
    return this.masterClock.getBpm();
  }

  /**
   * Set tempo
   */
  setBpm(bpm: number): void {
    this.masterClock.setBpm(bpm);
    useMultiTrackStore.getState().setMasterBpm(bpm);
  }

  /**
   * Get the AudioContext
   */
  getAudioContext(): AudioContext | null {
    return this.audioGraph.getAudioContext();
  }

  /**
   * Check if initialized
   */
  isInitialized(): boolean {
    return this.initialized;
  }

  /**
   * Dispose and clean up everything
   */
  dispose(): void {
    // Stop all playback
    this.stopAllTracks();

    // Unregister all tracks
    for (const trackId of [1, 2, 3, 4] as TrackId[]) {
      this.unregisterTrack(trackId);
    }

    // Unsubscribe from store
    if (this.storeUnsubscribe) {
      this.storeUnsubscribe();
      this.storeUnsubscribe = null;
    }

    // Dispose master clock
    this.masterClock.dispose();

    // Dispose audio graph
    this.audioGraph.dispose();

    this.initialized = false;
  }
}

// Singleton instance
let engineInstance: MultiTrackEngine | null = null;

export function getMultiTrackEngine(): MultiTrackEngine {
  if (!engineInstance) {
    engineInstance = new MultiTrackEngine();
  }
  return engineInstance;
}

export function disposeMultiTrackEngine(): void {
  if (engineInstance) {
    engineInstance.dispose();
    engineInstance = null;
  }
}
