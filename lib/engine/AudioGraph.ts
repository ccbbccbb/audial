import type { ReturnAudioNodes, ReturnId, TrackAudioNodes, TrackId } from './types';

/**
 * AudioGraph manages the Web Audio API node routing for the multi-track DAW.
 *
 * Routing structure:
 * Track 1-4 → GainNode (volume) → StereoPannerNode (pan) → Master GainNode
 *           ↘ Send GainNodes (A/B/C/D) → Return Input GainNodes
 *
 * Returns A-D → Return Output GainNode → Master GainNode
 *
 * Master GainNode → AudioContext.destination
 */
export class AudioGraph {
  private audioContext: AudioContext | null = null;
  private masterGainNode: GainNode | null = null;
  private trackNodes: Map<TrackId, TrackAudioNodes> = new Map();
  private returnNodes: Map<ReturnId, ReturnAudioNodes> = new Map();
  private initialized = false;

  /**
   * Initialize the audio graph with a shared AudioContext
   */
  async initialize(audioContext: AudioContext): Promise<void> {
    if (this.initialized) return;

    this.audioContext = audioContext;

    // Create master gain node
    this.masterGainNode = audioContext.createGain();
    this.masterGainNode.gain.value = 0.8;
    this.masterGainNode.connect(audioContext.destination);

    // Create return track nodes (must be created before track nodes for send routing)
    const returnIds: ReturnId[] = ['A', 'B', 'C', 'D'];
    for (const returnId of returnIds) {
      const inputNode = audioContext.createGain();
      const outputNode = audioContext.createGain();

      inputNode.gain.value = 1;
      outputNode.gain.value = 0.8;

      // Simple routing: input → output → master
      // (Effects will be inserted between input and output in Phase 2)
      inputNode.connect(outputNode);
      outputNode.connect(this.masterGainNode);

      this.returnNodes.set(returnId, { inputNode, outputNode });
    }

    // Create track nodes
    const trackIds: TrackId[] = [1, 2, 3, 4];
    for (const trackId of trackIds) {
      await this.createTrackNodes(trackId);
    }

    this.initialized = true;
  }

  /**
   * Create audio nodes for a single track
   */
  private async createTrackNodes(trackId: TrackId): Promise<void> {
    if (!this.audioContext || !this.masterGainNode) {
      throw new Error('AudioGraph not initialized');
    }

    const gainNode = this.audioContext.createGain();
    const panNode = this.audioContext.createStereoPanner();

    gainNode.gain.value = 0.8;
    panNode.pan.value = 0;

    // Create send nodes for each return
    const sendNodes: Record<ReturnId, GainNode> = {} as Record<ReturnId, GainNode>;
    const returnIds: ReturnId[] = ['A', 'B', 'C', 'D'];

    for (const returnId of returnIds) {
      const sendNode = this.audioContext.createGain();
      sendNode.gain.value = 0; // Default: no send

      // Connect gain → send → return input (pre-fader send)
      gainNode.connect(sendNode);
      const returnInput = this.returnNodes.get(returnId)?.inputNode;
      if (returnInput) {
        sendNode.connect(returnInput);
      }

      sendNodes[returnId] = sendNode;
    }

    // Main signal chain: gain → pan → master
    gainNode.connect(panNode);
    panNode.connect(this.masterGainNode);

    this.trackNodes.set(trackId, { gainNode, panNode, sendNodes });
  }

  /**
   * Get the gain node for a track (for Strudel to connect to)
   */
  getTrackDestination(trackId: TrackId): GainNode | null {
    return this.trackNodes.get(trackId)?.gainNode || null;
  }

  /**
   * Get all track audio nodes
   */
  getTrackNodes(trackId: TrackId): TrackAudioNodes | null {
    return this.trackNodes.get(trackId) || null;
  }

  /**
   * Get return track nodes
   */
  getReturnNodes(returnId: ReturnId): ReturnAudioNodes | null {
    return this.returnNodes.get(returnId) || null;
  }

  /**
   * Set track volume (0-1)
   */
  setTrackVolume(trackId: TrackId, volume: number): void {
    const nodes = this.trackNodes.get(trackId);
    if (nodes?.gainNode) {
      nodes.gainNode.gain.setTargetAtTime(
        Math.max(0, Math.min(1, volume)),
        this.audioContext?.currentTime || 0,
        0.01 // 10ms smoothing
      );
    }
  }

  /**
   * Set track pan (-1 to 1)
   */
  setTrackPan(trackId: TrackId, pan: number): void {
    const nodes = this.trackNodes.get(trackId);
    if (nodes?.panNode) {
      nodes.panNode.pan.setTargetAtTime(
        Math.max(-1, Math.min(1, pan)),
        this.audioContext?.currentTime || 0,
        0.01
      );
    }
  }

  /**
   * Set track mute state
   */
  setTrackMute(trackId: TrackId, muted: boolean, preservedVolume: number): void {
    const nodes = this.trackNodes.get(trackId);
    if (nodes?.gainNode) {
      const targetVolume = muted ? 0 : preservedVolume;
      nodes.gainNode.gain.setTargetAtTime(
        targetVolume,
        this.audioContext?.currentTime || 0,
        0.02 // 20ms for mute smoothing
      );
    }
  }

  /**
   * Set send level from track to return (0-1)
   */
  setTrackSend(trackId: TrackId, returnId: ReturnId, level: number): void {
    const nodes = this.trackNodes.get(trackId);
    const sendNode = nodes?.sendNodes[returnId];
    if (sendNode) {
      sendNode.gain.setTargetAtTime(
        Math.max(0, Math.min(1, level)),
        this.audioContext?.currentTime || 0,
        0.01
      );
    }
  }

  /**
   * Set return track volume (0-1)
   */
  setReturnVolume(returnId: ReturnId, volume: number): void {
    const nodes = this.returnNodes.get(returnId);
    if (nodes?.outputNode) {
      nodes.outputNode.gain.setTargetAtTime(
        Math.max(0, Math.min(1, volume)),
        this.audioContext?.currentTime || 0,
        0.01
      );
    }
  }

  /**
   * Set return track mute/bypass state
   */
  setReturnMute(returnId: ReturnId, muted: boolean, preservedVolume: number): void {
    const nodes = this.returnNodes.get(returnId);
    if (nodes?.outputNode) {
      const targetVolume = muted ? 0 : preservedVolume;
      nodes.outputNode.gain.setTargetAtTime(
        targetVolume,
        this.audioContext?.currentTime || 0,
        0.02
      );
    }
  }

  /**
   * Set master volume (0-1)
   */
  setMasterVolume(volume: number): void {
    if (this.masterGainNode) {
      this.masterGainNode.gain.setTargetAtTime(
        Math.max(0, Math.min(1, volume)),
        this.audioContext?.currentTime || 0,
        0.01
      );
    }
  }

  /**
   * Get the AudioContext
   */
  getAudioContext(): AudioContext | null {
    return this.audioContext;
  }

  /**
   * Get the master gain node
   */
  getMasterGainNode(): GainNode | null {
    return this.masterGainNode;
  }

  /**
   * Crossfade between two tracks over a duration
   */
  async crossfade(
    fromTrackId: TrackId,
    toTrackId: TrackId,
    durationSeconds: number,
    fromVolume: number,
    toVolume: number
  ): Promise<void> {
    if (!this.audioContext) return;

    const fromNodes = this.trackNodes.get(fromTrackId);
    const toNodes = this.trackNodes.get(toTrackId);

    if (!fromNodes?.gainNode || !toNodes?.gainNode) return;

    const now = this.audioContext.currentTime;

    // Fade out source track
    fromNodes.gainNode.gain.setValueAtTime(fromVolume, now);
    fromNodes.gainNode.gain.linearRampToValueAtTime(0, now + durationSeconds);

    // Fade in destination track
    toNodes.gainNode.gain.setValueAtTime(0, now);
    toNodes.gainNode.gain.linearRampToValueAtTime(toVolume, now + durationSeconds);
  }

  /**
   * Disconnect and clean up all nodes
   */
  dispose(): void {
    // Disconnect all track nodes
    Array.from(this.trackNodes.values()).forEach((nodes) => {
      nodes.gainNode?.disconnect();
      nodes.panNode?.disconnect();
      for (const node of Object.values(nodes.sendNodes)) {
        node?.disconnect();
      }
    });

    // Disconnect all return nodes
    Array.from(this.returnNodes.values()).forEach((nodes) => {
      nodes.inputNode?.disconnect();
      nodes.outputNode?.disconnect();
    });

    // Disconnect master
    this.masterGainNode?.disconnect();

    // Clear maps
    this.trackNodes.clear();
    this.returnNodes.clear();
    this.masterGainNode = null;
    this.audioContext = null;
    this.initialized = false;
  }

  /**
   * Check if initialized
   */
  isInitialized(): boolean {
    return this.initialized;
  }
}

// Singleton instance
let audioGraphInstance: AudioGraph | null = null;

export function getAudioGraph(): AudioGraph {
  if (!audioGraphInstance) {
    audioGraphInstance = new AudioGraph();
  }
  return audioGraphInstance;
}

export function disposeAudioGraph(): void {
  if (audioGraphInstance) {
    audioGraphInstance.dispose();
    audioGraphInstance = null;
  }
}
