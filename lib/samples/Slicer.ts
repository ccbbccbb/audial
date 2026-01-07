/**
 * Slicer - Grid and transient-based audio slicing
 */

import { SampleSlice, LoadedSample } from './SampleManager';

export type GridDivision = 2 | 4 | 8 | 16 | 32;

/**
 * Slice sample into equal grid divisions
 */
export function gridSlice(
  sample: LoadedSample,
  divisions: GridDivision
): SampleSlice[] {
  const slices: SampleSlice[] = [];
  const sliceLength = 1 / divisions;

  for (let i = 0; i < divisions; i++) {
    slices.push({
      index: i,
      start: i * sliceLength,
      end: (i + 1) * sliceLength,
    });
  }

  return slices;
}

/**
 * Detect transients in audio for automatic slicing
 * Uses simple onset detection based on amplitude changes
 */
export function detectTransients(
  sample: LoadedSample,
  sensitivity: number = 0.3,
  minSliceDuration: number = 0.05 // minimum slice duration in seconds
): SampleSlice[] {
  const { audioBuffer } = sample;
  const channelData = audioBuffer.getChannelData(0); // Use first channel
  const sampleRate = audioBuffer.sampleRate;
  const minSamples = Math.floor(minSliceDuration * sampleRate);

  // Calculate RMS energy in windows
  const windowSize = Math.floor(sampleRate * 0.01); // 10ms windows
  const hopSize = Math.floor(windowSize / 2);
  const energies: number[] = [];

  for (let i = 0; i < channelData.length - windowSize; i += hopSize) {
    let sum = 0;
    for (let j = 0; j < windowSize; j++) {
      const sample = channelData[i + j];
      sum += sample * sample;
    }
    energies.push(Math.sqrt(sum / windowSize));
  }

  // Normalize energies
  const maxEnergy = Math.max(...energies);
  if (maxEnergy === 0) return [];
  const normalizedEnergies = energies.map((e) => e / maxEnergy);

  // Detect onsets (significant increases in energy)
  const threshold = sensitivity;
  const onsetIndices: number[] = [0]; // Always start with slice at 0
  let lastOnset = 0;

  for (let i = 1; i < normalizedEnergies.length; i++) {
    const diff = normalizedEnergies[i] - normalizedEnergies[i - 1];
    const sampleIndex = i * hopSize;

    if (diff > threshold && sampleIndex - lastOnset > minSamples) {
      onsetIndices.push(sampleIndex);
      lastOnset = sampleIndex;
    }
  }

  // Convert onset indices to slices
  const slices: SampleSlice[] = [];
  const totalSamples = channelData.length;

  for (let i = 0; i < onsetIndices.length; i++) {
    const start = onsetIndices[i] / totalSamples;
    const end =
      i < onsetIndices.length - 1
        ? onsetIndices[i + 1] / totalSamples
        : 1;

    slices.push({
      index: i,
      start,
      end,
    });
  }

  return slices;
}

/**
 * Slice by beats using BPM detection
 * Attempts to detect tempo and slice on beat boundaries
 */
export function beatSlice(
  sample: LoadedSample,
  targetBpm?: number,
  beatsPerSlice: number = 1
): SampleSlice[] {
  const { audioBuffer } = sample;
  const duration = audioBuffer.duration;

  // If BPM is provided, use it; otherwise try to detect
  let bpm = targetBpm;

  if (!bpm) {
    // Simple BPM estimation based on dominant frequency in RMS energy
    bpm = estimateBpm(sample);
  }

  // Calculate beat duration
  const beatDuration = 60 / bpm;
  const sliceDuration = beatDuration * beatsPerSlice;
  const numSlices = Math.floor(duration / sliceDuration);

  const slices: SampleSlice[] = [];

  for (let i = 0; i < numSlices; i++) {
    const startTime = i * sliceDuration;
    const endTime = Math.min((i + 1) * sliceDuration, duration);

    slices.push({
      index: i,
      start: startTime / duration,
      end: endTime / duration,
    });
  }

  return slices;
}

/**
 * Simple BPM estimation using autocorrelation
 */
function estimateBpm(sample: LoadedSample): number {
  const { audioBuffer } = sample;
  const channelData = audioBuffer.getChannelData(0);
  const sampleRate = audioBuffer.sampleRate;

  // Calculate envelope (RMS in windows)
  const windowSize = Math.floor(sampleRate * 0.01);
  const hopSize = windowSize;
  const envelope: number[] = [];

  for (let i = 0; i < channelData.length - windowSize; i += hopSize) {
    let sum = 0;
    for (let j = 0; j < windowSize; j++) {
      const sample = channelData[i + j];
      sum += sample * sample;
    }
    envelope.push(Math.sqrt(sum / windowSize));
  }

  // Autocorrelation to find periodicity
  const minLag = Math.floor((60 / 200) * (sampleRate / hopSize)); // 200 BPM max
  const maxLag = Math.floor((60 / 60) * (sampleRate / hopSize)); // 60 BPM min
  let bestLag = minLag;
  let bestCorr = -Infinity;

  for (let lag = minLag; lag <= maxLag; lag++) {
    let correlation = 0;
    const numSamples = envelope.length - lag;

    for (let i = 0; i < numSamples; i++) {
      correlation += envelope[i] * envelope[i + lag];
    }

    if (correlation > bestCorr) {
      bestCorr = correlation;
      bestLag = lag;
    }
  }

  // Convert lag to BPM
  const beatPeriod = (bestLag * hopSize) / sampleRate;
  const bpm = 60 / beatPeriod;

  // Clamp to reasonable range and round
  return Math.round(Math.max(60, Math.min(200, bpm)));
}

/**
 * Merge adjacent slices
 */
export function mergeSlices(slices: SampleSlice[], indices: number[]): SampleSlice[] {
  if (indices.length < 2) return slices;

  const sortedIndices = [...indices].sort((a, b) => a - b);
  const result: SampleSlice[] = [];
  let skipUntil = -1;

  for (let i = 0; i < slices.length; i++) {
    if (i === skipUntil) continue;

    if (sortedIndices.includes(i)) {
      // Find consecutive indices to merge
      let mergeEnd = i;
      for (let j = 1; j < sortedIndices.length; j++) {
        if (sortedIndices[j] === sortedIndices[j - 1] + 1) {
          mergeEnd = sortedIndices[j];
        } else {
          break;
        }
      }

      result.push({
        index: result.length,
        start: slices[i].start,
        end: slices[mergeEnd].end,
      });

      skipUntil = mergeEnd + 1;
    } else if (i >= skipUntil) {
      result.push({
        ...slices[i],
        index: result.length,
      });
    }
  }

  return result;
}

/**
 * Split a slice at a specific position
 */
export function splitSlice(
  slices: SampleSlice[],
  sliceIndex: number,
  splitPosition: number // 0-1 within the slice
): SampleSlice[] {
  const slice = slices[sliceIndex];
  if (!slice) return slices;

  const splitPoint = slice.start + (slice.end - slice.start) * splitPosition;

  const result: SampleSlice[] = [];

  for (let i = 0; i < slices.length; i++) {
    if (i === sliceIndex) {
      // Split into two
      result.push({
        index: result.length,
        start: slice.start,
        end: splitPoint,
      });
      result.push({
        index: result.length,
        start: splitPoint,
        end: slice.end,
      });
    } else {
      result.push({
        ...slices[i],
        index: result.length,
      });
    }
  }

  return result;
}

/**
 * Adjust slice boundaries
 */
export function adjustSlice(
  slices: SampleSlice[],
  sliceIndex: number,
  newStart?: number,
  newEnd?: number
): SampleSlice[] {
  return slices.map((slice, i) => {
    if (i !== sliceIndex) return slice;

    return {
      ...slice,
      start: newStart ?? slice.start,
      end: newEnd ?? slice.end,
    };
  });
}

/**
 * Remove a slice
 */
export function removeSlice(slices: SampleSlice[], sliceIndex: number): SampleSlice[] {
  return slices
    .filter((_, i) => i !== sliceIndex)
    .map((slice, i) => ({ ...slice, index: i }));
}

/**
 * Generate Strudel pattern from slices
 */
export function slicesToStrudelPattern(
  slices: SampleSlice[],
  sampleVarName: string
): string {
  return slices
    .map((_, i) => `${sampleVarName}:${i}`)
    .join(' ');
}
