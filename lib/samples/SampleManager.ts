/**
 * SampleManager - Load, cache, and manage audio samples
 */

export interface SampleMetadata {
  id: string;
  name: string;
  filename: string;
  path: string;
  duration: number;  // seconds
  sampleRate: number;
  channels: number;
  size: number;      // bytes
  createdAt: number;
  tags: string[];
}

export interface LoadedSample {
  metadata: SampleMetadata;
  audioBuffer: AudioBuffer;
  peaks: Float32Array[];  // Waveform peaks for visualization
}

export interface SampleSlice {
  start: number;    // 0-1 normalized position
  end: number;      // 0-1 normalized position
  index: number;
}

// Cache for loaded samples
const sampleCache = new Map<string, LoadedSample>();

// Audio context singleton
let audioContext: AudioContext | null = null;

/**
 * Get or create audio context
 */
export function getAudioContext(): AudioContext {
  if (!audioContext) {
    audioContext = new AudioContext();
  }
  return audioContext;
}

/**
 * Load a sample from URL
 */
export async function loadSample(
  url: string,
  metadata?: Partial<SampleMetadata>
): Promise<LoadedSample> {
  // Check cache first
  const cached = sampleCache.get(url);
  if (cached) return cached;

  const ctx = getAudioContext();

  // Fetch audio data
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load sample: ${response.statusText}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const audioBuffer = await ctx.decodeAudioData(arrayBuffer);

  // Generate waveform peaks for visualization
  const peaks = generatePeaks(audioBuffer, 512);

  // Extract filename from URL
  const urlParts = url.split('/');
  const filename = urlParts[urlParts.length - 1];

  const sample: LoadedSample = {
    metadata: {
      id: metadata?.id || `sample-${Date.now()}`,
      name: metadata?.name || filename.replace(/\.[^.]+$/, ''),
      filename,
      path: url,
      duration: audioBuffer.duration,
      sampleRate: audioBuffer.sampleRate,
      channels: audioBuffer.numberOfChannels,
      size: arrayBuffer.byteLength,
      createdAt: metadata?.createdAt || Date.now(),
      tags: metadata?.tags || [],
    },
    audioBuffer,
    peaks,
  };

  // Cache the loaded sample
  sampleCache.set(url, sample);

  return sample;
}

/**
 * Load sample from File object (for drag-drop uploads)
 */
export async function loadSampleFromFile(file: File): Promise<LoadedSample> {
  const ctx = getAudioContext();

  const arrayBuffer = await file.arrayBuffer();
  const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
  const peaks = generatePeaks(audioBuffer, 512);

  const sample: LoadedSample = {
    metadata: {
      id: `sample-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name.replace(/\.[^.]+$/, ''),
      filename: file.name,
      path: URL.createObjectURL(file),
      duration: audioBuffer.duration,
      sampleRate: audioBuffer.sampleRate,
      channels: audioBuffer.numberOfChannels,
      size: file.size,
      createdAt: Date.now(),
      tags: [],
    },
    audioBuffer,
    peaks,
  };

  // Cache with file URL
  sampleCache.set(sample.metadata.path, sample);

  return sample;
}

/**
 * Generate waveform peaks from audio buffer
 */
export function generatePeaks(
  audioBuffer: AudioBuffer,
  targetLength: number
): Float32Array[] {
  const peaks: Float32Array[] = [];
  const channelCount = audioBuffer.numberOfChannels;
  const samplesPerPixel = Math.floor(audioBuffer.length / targetLength);

  for (let channel = 0; channel < channelCount; channel++) {
    const channelData = audioBuffer.getChannelData(channel);
    const channelPeaks = new Float32Array(targetLength);

    for (let i = 0; i < targetLength; i++) {
      const start = i * samplesPerPixel;
      const end = Math.min(start + samplesPerPixel, channelData.length);

      let max = 0;
      for (let j = start; j < end; j++) {
        const abs = Math.abs(channelData[j]);
        if (abs > max) max = abs;
      }
      channelPeaks[i] = max;
    }

    peaks.push(channelPeaks);
  }

  return peaks;
}

/**
 * Get cached sample by URL
 */
export function getCachedSample(url: string): LoadedSample | undefined {
  return sampleCache.get(url);
}

/**
 * Clear sample from cache
 */
export function clearSampleCache(url?: string): void {
  if (url) {
    sampleCache.delete(url);
  } else {
    sampleCache.clear();
  }
}

/**
 * Get all cached samples
 */
export function getAllCachedSamples(): LoadedSample[] {
  return Array.from(sampleCache.values());
}

/**
 * Generate Strudel code for loading and using a sample
 */
export function generateSampleStrudelCode(
  sample: SampleMetadata,
  slices?: SampleSlice[],
  options?: {
    pattern?: string;
    speed?: number;
    gain?: number;
  }
): string {
  const varName = sample.name.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
  const pattern = options?.pattern || `${varName}`;
  const speed = options?.speed ?? 1;
  const gain = options?.gain ?? 0.8;

  let code = `// Load sample: ${sample.name}\n`;
  code += `samples({ ${varName}: '${sample.path}' })\n\n`;

  if (slices && slices.length > 0) {
    // Generate pattern with slices
    const slicePattern = slices
      .map((s, i) => `${varName}:${i}`)
      .join(' ');
    code += `$: s("${slicePattern}")\n`;
  } else {
    code += `$: s("${pattern}")\n`;
  }

  if (speed !== 1) {
    code += `.speed(${speed})\n`;
  }
  code += `.gain(${gain})\n`;

  return code;
}

/**
 * Play sample preview using Web Audio API
 */
export async function playSamplePreview(
  sample: LoadedSample,
  startTime?: number,
  duration?: number
): Promise<AudioBufferSourceNode> {
  const ctx = getAudioContext();

  // Resume context if suspended
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }

  const source = ctx.createBufferSource();
  source.buffer = sample.audioBuffer;
  source.connect(ctx.destination);

  const start = startTime ?? 0;
  const dur = duration ?? sample.audioBuffer.duration - start;

  source.start(0, start, dur);

  return source;
}

/**
 * Stop sample preview
 */
export function stopSamplePreview(source: AudioBufferSourceNode): void {
  try {
    source.stop();
    source.disconnect();
  } catch {
    // Already stopped
  }
}
