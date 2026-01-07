import type { QuantizeMode } from './types';

export type BeatCallback = (beat: number, bar: number) => void;

/**
 * MasterClock provides tempo synchronization and beat tracking for the DAW.
 * All tracks share this clock for synchronized playback.
 */
export class MasterClock {
  private audioContext: AudioContext | null = null;
  private bpm: number = 120;
  private isRunning: boolean = false;
  private startTime: number = 0;
  private animationFrameId: number | null = null;
  private beatCallbacks: Set<BeatCallback> = new Set();
  private lastBeat: number = -1;
  private lastBar: number = -1;

  /**
   * Initialize with an AudioContext
   */
  initialize(audioContext: AudioContext): void {
    this.audioContext = audioContext;
  }

  /**
   * Start the clock
   */
  start(): void {
    if (this.isRunning || !this.audioContext) return;

    this.isRunning = true;
    this.startTime = this.audioContext.currentTime;
    this.lastBeat = -1;
    this.lastBar = -1;
    this.tick();
  }

  /**
   * Stop the clock
   */
  stop(): void {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Set the tempo (BPM)
   */
  setBpm(bpm: number): void {
    this.bpm = Math.max(20, Math.min(300, bpm));
  }

  /**
   * Get current BPM
   */
  getBpm(): number {
    return this.bpm;
  }

  /**
   * Get cycles per minute (Strudel uses cpm)
   */
  getCpm(): number {
    // Assuming 4/4 time: 1 cycle = 1 bar = 4 beats
    return this.bpm / 4;
  }

  /**
   * Get beat duration in seconds
   */
  getBeatDuration(): number {
    return 60 / this.bpm;
  }

  /**
   * Get bar duration in seconds (4 beats per bar)
   */
  getBarDuration(): number {
    return this.getBeatDuration() * 4;
  }

  /**
   * Get current position since clock started
   */
  getPosition(): { beat: number; bar: number; phase: number } {
    if (!this.audioContext || !this.isRunning) {
      return { beat: 0, bar: 0, phase: 0 };
    }

    const elapsed = this.audioContext.currentTime - this.startTime;
    const beatDuration = this.getBeatDuration();
    const totalBeats = elapsed / beatDuration;

    const bar = Math.floor(totalBeats / 4);
    const beat = Math.floor(totalBeats) % 4;
    const phase = totalBeats - Math.floor(totalBeats); // 0-1 within beat

    return { beat, bar, phase };
  }

  /**
   * Calculate when the next quantize point occurs
   */
  getNextQuantizeTime(quantize: QuantizeMode): number {
    if (!this.audioContext) {
      return 0;
    }

    if (quantize === 'immediate') {
      return this.audioContext.currentTime;
    }

    if (!this.isRunning) {
      return this.audioContext.currentTime;
    }

    const currentTime = this.audioContext.currentTime;
    const elapsed = currentTime - this.startTime;
    const beatDuration = this.getBeatDuration();
    const barDuration = this.getBarDuration();

    if (quantize === 'beat') {
      const currentBeatNumber = Math.floor(elapsed / beatDuration);
      const nextBeatTime = this.startTime + (currentBeatNumber + 1) * beatDuration;
      return nextBeatTime;
    }

    if (quantize === 'bar') {
      const currentBarNumber = Math.floor(elapsed / barDuration);
      const nextBarTime = this.startTime + (currentBarNumber + 1) * barDuration;
      return nextBarTime;
    }

    return currentTime;
  }

  /**
   * Get delay in milliseconds until next quantize point
   */
  getQuantizeDelay(quantize: QuantizeMode): number {
    if (!this.audioContext) return 0;

    const nextTime = this.getNextQuantizeTime(quantize);
    const delay = (nextTime - this.audioContext.currentTime) * 1000;
    return Math.max(0, delay);
  }

  /**
   * Subscribe to beat updates
   */
  onBeat(callback: BeatCallback): () => void {
    this.beatCallbacks.add(callback);
    return () => this.beatCallbacks.delete(callback);
  }

  /**
   * Internal tick for beat tracking
   */
  private tick = (): void => {
    if (!this.isRunning) return;

    const { beat, bar } = this.getPosition();

    // Fire callbacks on beat changes
    if (beat !== this.lastBeat || bar !== this.lastBar) {
      this.lastBeat = beat;
      this.lastBar = bar;
      Array.from(this.beatCallbacks).forEach((cb) => {
        cb(beat, bar);
      });
    }

    this.animationFrameId = requestAnimationFrame(this.tick);
  };

  /**
   * Check if clock is running
   */
  getIsRunning(): boolean {
    return this.isRunning;
  }

  /**
   * Get the AudioContext current time
   */
  getCurrentTime(): number {
    return this.audioContext?.currentTime || 0;
  }

  /**
   * Get the AudioContext
   */
  getAudioContext(): AudioContext | null {
    return this.audioContext;
  }

  /**
   * Dispose and clean up
   */
  dispose(): void {
    this.stop();
    this.beatCallbacks.clear();
    this.audioContext = null;
  }
}

// Singleton instance
let masterClockInstance: MasterClock | null = null;

export function getMasterClock(): MasterClock {
  if (!masterClockInstance) {
    masterClockInstance = new MasterClock();
  }
  return masterClockInstance;
}

export function disposeMasterClock(): void {
  if (masterClockInstance) {
    masterClockInstance.dispose();
    masterClockInstance = null;
  }
}
