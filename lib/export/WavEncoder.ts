/**
 * WAV Encoder - Converts AudioBuffer to WAV format
 */

export interface WavEncoderOptions {
  sampleRate?: number;
  bitDepth?: 8 | 16 | 24 | 32;
  channels?: 1 | 2;
}

/**
 * Encode AudioBuffer to WAV Blob
 */
export function encodeWav(
  audioBuffer: AudioBuffer,
  options: WavEncoderOptions = {}
): Blob {
  const {
    sampleRate = audioBuffer.sampleRate,
    bitDepth = 16,
    channels = audioBuffer.numberOfChannels as 1 | 2,
  } = options;

  // Resample if needed
  let buffer = audioBuffer;
  if (sampleRate !== audioBuffer.sampleRate) {
    buffer = resampleBuffer(audioBuffer, sampleRate);
  }

  const bytesPerSample = bitDepth / 8;
  const blockAlign = channels * bytesPerSample;
  const numSamples = buffer.length;
  const dataSize = numSamples * blockAlign;

  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  // RIFF header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');

  // fmt sub-chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size
  view.setUint16(20, 1, true); // AudioFormat (PCM)
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true); // ByteRate
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);

  // data sub-chunk
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  // Interleave and write samples
  const channelData: Float32Array[] = [];
  for (let ch = 0; ch < channels; ch++) {
    if (ch < buffer.numberOfChannels) {
      channelData.push(buffer.getChannelData(ch));
    } else {
      // Duplicate first channel for mono source to stereo output
      channelData.push(buffer.getChannelData(0));
    }
  }

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    for (let ch = 0; ch < channels; ch++) {
      const sample = clamp(channelData[ch][i], -1, 1);
      writeSample(view, offset, sample, bitDepth);
      offset += bytesPerSample;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

/**
 * Write string to DataView
 */
function writeString(view: DataView, offset: number, str: string): void {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

/**
 * Write sample to DataView based on bit depth
 */
function writeSample(
  view: DataView,
  offset: number,
  sample: number,
  bitDepth: number
): void {
  switch (bitDepth) {
    case 8:
      // 8-bit unsigned
      view.setUint8(offset, Math.floor((sample + 1) * 127.5));
      break;
    case 16:
      // 16-bit signed
      view.setInt16(offset, Math.floor(sample * 32767), true);
      break;
    case 24:
      // 24-bit signed (stored in 3 bytes)
      const val24 = Math.floor(sample * 8388607);
      view.setUint8(offset, val24 & 0xff);
      view.setUint8(offset + 1, (val24 >> 8) & 0xff);
      view.setUint8(offset + 2, (val24 >> 16) & 0xff);
      break;
    case 32:
      // 32-bit float
      view.setFloat32(offset, sample, true);
      break;
  }
}

/**
 * Clamp value between min and max
 */
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Simple resample (linear interpolation)
 * For better quality, use Web Audio API OfflineAudioContext
 */
function resampleBuffer(buffer: AudioBuffer, targetSampleRate: number): AudioBuffer {
  const ratio = buffer.sampleRate / targetSampleRate;
  const newLength = Math.floor(buffer.length / ratio);

  // Create offline context for resampling
  const offlineCtx = new OfflineAudioContext(
    buffer.numberOfChannels,
    newLength,
    targetSampleRate
  );

  const source = offlineCtx.createBufferSource();
  source.buffer = buffer;
  source.connect(offlineCtx.destination);
  source.start(0);

  // Note: This is synchronous in the sense that we return a buffer
  // In practice, you'd need to await offlineCtx.startRendering()
  // For now, use simple linear interpolation

  const result = new AudioBuffer({
    numberOfChannels: buffer.numberOfChannels,
    length: newLength,
    sampleRate: targetSampleRate,
  });

  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    const inputData = buffer.getChannelData(ch);
    const outputData = result.getChannelData(ch);

    for (let i = 0; i < newLength; i++) {
      const srcIndex = i * ratio;
      const srcIndexFloor = Math.floor(srcIndex);
      const srcIndexCeil = Math.min(srcIndexFloor + 1, inputData.length - 1);
      const t = srcIndex - srcIndexFloor;

      outputData[i] = inputData[srcIndexFloor] * (1 - t) + inputData[srcIndexCeil] * t;
    }
  }

  return result;
}

/**
 * Merge multiple AudioBuffers (for stem mixing)
 */
export function mergeBuffers(
  buffers: AudioBuffer[],
  volumes?: number[]
): AudioBuffer | null {
  if (buffers.length === 0) return null;

  const maxLength = Math.max(...buffers.map((b) => b.length));
  const sampleRate = buffers[0].sampleRate;
  const channels = Math.max(...buffers.map((b) => b.numberOfChannels));

  const result = new AudioBuffer({
    numberOfChannels: channels,
    length: maxLength,
    sampleRate,
  });

  for (let ch = 0; ch < channels; ch++) {
    const outputData = result.getChannelData(ch);

    for (let bufIndex = 0; bufIndex < buffers.length; bufIndex++) {
      const buffer = buffers[bufIndex];
      const volume = volumes ? volumes[bufIndex] : 1;

      if (ch < buffer.numberOfChannels) {
        const inputData = buffer.getChannelData(ch);
        for (let i = 0; i < inputData.length; i++) {
          outputData[i] += inputData[i] * volume;
        }
      }
    }

    // Normalize to prevent clipping
    let max = 0;
    for (let i = 0; i < outputData.length; i++) {
      max = Math.max(max, Math.abs(outputData[i]));
    }
    if (max > 1) {
      for (let i = 0; i < outputData.length; i++) {
        outputData[i] /= max;
      }
    }
  }

  return result;
}

/**
 * Create download link and trigger download
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
