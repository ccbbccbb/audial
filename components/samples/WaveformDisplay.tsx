'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import WaveSurfer from 'wavesurfer.js';
import type { SampleSlice } from '@/lib/samples/SampleManager';

interface WaveformDisplayProps {
  url?: string;
  audioBuffer?: AudioBuffer;
  slices?: SampleSlice[];
  selectedSlice?: number;
  onSliceClick?: (index: number) => void;
  onSeek?: (position: number) => void;
  height?: number;
  waveColor?: string;
  progressColor?: string;
  cursorColor?: string;
  showTimeline?: boolean;
  interactive?: boolean;
}

export default function WaveformDisplay({
  url,
  audioBuffer,
  slices = [],
  selectedSlice,
  onSliceClick,
  onSeek,
  height = 80,
  waveColor = '#FF0059',
  progressColor = '#FF0059AA',
  cursorColor = '#fff',
  showTimeline: _showTimeline = false,
  interactive = true,
}: WaveformDisplayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wavesurferRef = useRef<WaveSurfer | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Initialize WaveSurfer
  useEffect(() => {
    if (!containerRef.current) return;

    const wavesurfer = WaveSurfer.create({
      container: containerRef.current,
      height,
      waveColor,
      progressColor,
      cursorColor,
      cursorWidth: 1,
      barWidth: 2,
      barGap: 1,
      barRadius: 2,
      normalize: true,
      interact: interactive,
      hideScrollbar: true,
    });

    wavesurferRef.current = wavesurfer;

    wavesurfer.on('ready', () => {
      setIsReady(true);
      setDuration(wavesurfer.getDuration());
    });

    wavesurfer.on('play', () => setIsPlaying(true));
    wavesurfer.on('pause', () => setIsPlaying(false));
    wavesurfer.on('finish', () => setIsPlaying(false));

    wavesurfer.on('audioprocess', (time) => {
      setCurrentTime(time);
    });

    wavesurfer.on('seeking', (progress) => {
      setCurrentTime(progress * wavesurfer.getDuration());
      onSeek?.(progress);
    });

    // Load audio
    if (url) {
      wavesurfer.load(url);
    } else if (audioBuffer) {
      // WaveSurfer expects a Blob or URL, so we need to convert AudioBuffer
      const blob = audioBufferToBlob(audioBuffer);
      wavesurfer.loadBlob(blob);
    }

    return () => {
      wavesurfer.destroy();
    };
  }, [url, height, waveColor, progressColor, cursorColor, interactive, onSeek, audioBuffer]);

  // Update audio buffer when it changes
  useEffect(() => {
    if (audioBuffer && wavesurferRef.current && !url) {
      const blob = audioBufferToBlob(audioBuffer);
      wavesurferRef.current.loadBlob(blob);
    }
  }, [audioBuffer, url]);

  // Play/pause toggle
  const togglePlayPause = useCallback(() => {
    if (wavesurferRef.current) {
      wavesurferRef.current.playPause();
    }
  }, []);

  // Play specific slice
  const playSlice = useCallback(
    (slice: SampleSlice) => {
      if (wavesurferRef.current && isReady) {
        const startTime = slice.start * duration;
        const endTime = slice.end * duration;
        wavesurferRef.current.setTime(startTime);
        wavesurferRef.current.play();

        // Stop at slice end
        const checkInterval = setInterval(() => {
          if (wavesurferRef.current) {
            const current = wavesurferRef.current.getCurrentTime();
            if (current >= endTime) {
              wavesurferRef.current.pause();
              clearInterval(checkInterval);
            }
          }
        }, 50);
      }
    },
    [isReady, duration]
  );

  // Format time display
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col gap-1">
      {/* Waveform container */}
      <div className="relative">
        <div
          ref={containerRef}
          className="rounded overflow-hidden"
          style={{ background: 'var(--surface)' }}
        />

        {/* Slice markers overlay */}
        {slices.length > 0 && isReady && (
          <div className="absolute inset-0 pointer-events-none">
            {slices.map((slice, index) => (
              <div
                key={index}
                className={`absolute top-0 bottom-0 border-l-2 pointer-events-auto cursor-pointer ${
                  selectedSlice === index ? 'bg-white/10' : 'hover:bg-white/5'
                }`}
                style={{
                  left: `${slice.start * 100}%`,
                  width: `${(slice.end - slice.start) * 100}%`,
                  borderColor: selectedSlice === index ? 'var(--accent)' : 'rgba(255,255,255,0.3)',
                }}
                onClick={() => {
                  onSliceClick?.(index);
                  playSlice(slice);
                }}
              >
                {/* Slice number */}
                <span
                  className="absolute top-0.5 left-0.5 text-[8px] px-1 rounded"
                  style={{
                    background: selectedSlice === index ? 'var(--accent)' : 'rgba(0,0,0,0.5)',
                    color: 'white',
                  }}
                >
                  {index + 1}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Loading state */}
        {!isReady && (url || audioBuffer) && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
            <span className="text-xs" style={{ color: 'var(--text-alt)' }}>
              Loading...
            </span>
          </div>
        )}
      </div>

      {/* Controls */}
      {interactive && (
        <div className="flex items-center justify-between px-1">
          {/* Time display */}
          <div className="flex items-center gap-2">
            <button
              onClick={togglePlayPause}
              disabled={!isReady}
              className="w-6 h-6 rounded flex items-center justify-center"
              style={{
                background: isPlaying ? 'var(--accent)' : 'var(--surface)',
                color: isPlaying ? 'white' : 'var(--text-alt)',
              }}
            >
              {isPlaying ? (
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16" />
                  <rect x="14" y="4" width="4" height="16" />
                </svg>
              ) : (
                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>
            <span className="text-[10px] font-mono" style={{ color: 'var(--text-alt)' }}>
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          {/* Slice info */}
          {slices.length > 0 && (
            <span className="text-[9px]" style={{ color: 'var(--text-alt)' }}>
              {slices.length} slice{slices.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Convert AudioBuffer to Blob for WaveSurfer
 */
function audioBufferToBlob(audioBuffer: AudioBuffer): Blob {
  const numChannels = audioBuffer.numberOfChannels;
  const sampleRate = audioBuffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;

  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;

  const buffer = audioBuffer;
  const numSamples = buffer.length;
  const dataSize = numSamples * blockAlign;

  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  // WAV header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  // Interleave channels and write samples
  const channels: Float32Array[] = [];
  for (let i = 0; i < numChannels; i++) {
    channels.push(buffer.getChannelData(i));
  }

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    for (let channel = 0; channel < numChannels; channel++) {
      const sample = Math.max(-1, Math.min(1, channels[channel][i]));
      const intSample = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
      view.setInt16(offset, intSample, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

function writeString(view: DataView, offset: number, string: string): void {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}
