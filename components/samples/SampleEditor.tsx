'use client';

import { useCallback, useState } from 'react';
import {
  generateSampleStrudelCode,
  type LoadedSample,
  type SampleSlice,
} from '@/lib/samples/SampleManager';
import {
  beatSlice,
  detectTransients,
  type GridDivision,
  gridSlice,
  slicesToStrudelPattern,
} from '@/lib/samples/Slicer';
import WaveformDisplay from './WaveformDisplay';

type SliceMode = 'grid' | 'transient' | 'beat' | 'manual';

interface SampleEditorProps {
  sample: LoadedSample;
  onGenerateCode: (code: string) => void;
  onClose?: () => void;
}

export default function SampleEditor({ sample, onGenerateCode, onClose }: SampleEditorProps) {
  const [sliceMode, setSliceMode] = useState<SliceMode>('grid');
  const [gridDivision, setGridDivision] = useState<GridDivision>(8);
  const [transientSensitivity, setTransientSensitivity] = useState(0.3);
  const [targetBpm, setTargetBpm] = useState(120);
  const [slices, setSlices] = useState<SampleSlice[]>([]);
  const [selectedSlice, setSelectedSlice] = useState<number | undefined>();
  const [speed, setSpeed] = useState(1);
  const [gain, setGain] = useState(0.8);

  // Apply grid slicing
  const applyGridSlice = useCallback(() => {
    const newSlices = gridSlice(sample, gridDivision);
    setSlices(newSlices);
    setSelectedSlice(undefined);
  }, [sample, gridDivision]);

  // Apply transient detection
  const applyTransientSlice = useCallback(() => {
    const newSlices = detectTransients(sample, transientSensitivity);
    setSlices(newSlices);
    setSelectedSlice(undefined);
  }, [sample, transientSensitivity]);

  // Apply beat slicing
  const applyBeatSlice = useCallback(() => {
    const newSlices = beatSlice(sample, targetBpm);
    setSlices(newSlices);
    setSelectedSlice(undefined);
  }, [sample, targetBpm]);

  // Clear slices
  const clearSlices = useCallback(() => {
    setSlices([]);
    setSelectedSlice(undefined);
  }, []);

  // Generate Strudel code
  const handleGenerateCode = useCallback(() => {
    const code = generateSampleStrudelCode(sample.metadata, slices, {
      speed,
      gain,
    });
    onGenerateCode(code);
  }, [sample.metadata, slices, speed, gain, onGenerateCode]);

  // Generate pattern only
  const handleCopyPattern = useCallback(() => {
    const varName = sample.metadata.name.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
    const pattern = slicesToStrudelPattern(slices, varName);
    navigator.clipboard.writeText(pattern);
  }, [sample.metadata.name, slices]);

  return (
    <div
      className="flex flex-col h-full overflow-hidden rounded border"
      style={{ background: 'var(--surface-alt)', borderColor: 'var(--border)' }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-3 py-2 border-b"
        style={{ borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium" style={{ color: 'var(--text)' }}>
            {sample.metadata.name}
          </span>
          <span className="text-[10px]" style={{ color: 'var(--text-alt)' }}>
            {sample.metadata.duration.toFixed(2)}s
          </span>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-white/10"
            style={{ color: 'var(--text-alt)' }}
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Waveform */}
      <div className="p-2">
        <WaveformDisplay
          audioBuffer={sample.audioBuffer}
          slices={slices}
          selectedSlice={selectedSlice}
          onSliceClick={setSelectedSlice}
          height={100}
        />
      </div>

      {/* Slicing Controls */}
      <div className="px-3 py-2 border-t space-y-3" style={{ borderColor: 'var(--border)' }}>
        {/* Slice mode tabs */}
        <div className="flex gap-1">
          {(['grid', 'transient', 'beat', 'manual'] as SliceMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => setSliceMode(mode)}
              className={`flex-1 px-2 py-1 text-[10px] font-medium rounded transition-colors ${
                sliceMode === mode ? '' : 'opacity-60'
              }`}
              style={{
                background: sliceMode === mode ? 'var(--accent)' : 'var(--surface)',
                color: sliceMode === mode ? 'white' : 'var(--text)',
              }}
            >
              {mode.charAt(0).toUpperCase() + mode.slice(1)}
            </button>
          ))}
        </div>

        {/* Mode-specific controls */}
        {sliceMode === 'grid' && (
          <div className="flex items-center gap-2">
            <span className="text-[10px]" style={{ color: 'var(--text-alt)' }}>
              Divisions:
            </span>
            <div className="flex gap-1">
              {([2, 4, 8, 16, 32] as GridDivision[]).map((div) => (
                <button
                  key={div}
                  onClick={() => setGridDivision(div)}
                  className={`px-2 py-0.5 text-[10px] rounded ${
                    gridDivision === div ? 'font-bold' : ''
                  }`}
                  style={{
                    background: gridDivision === div ? 'var(--accent)' : 'var(--surface)',
                    color: gridDivision === div ? 'white' : 'var(--text-alt)',
                  }}
                >
                  {div}
                </button>
              ))}
            </div>
            <button
              onClick={applyGridSlice}
              className="ml-auto px-2 py-0.5 text-[10px] rounded"
              style={{ background: 'var(--accent)', color: 'white' }}
            >
              Apply
            </button>
          </div>
        )}

        {sliceMode === 'transient' && (
          <div className="flex items-center gap-2">
            <span className="text-[10px]" style={{ color: 'var(--text-alt)' }}>
              Sensitivity:
            </span>
            <input
              type="range"
              min={0.1}
              max={0.9}
              step={0.1}
              value={transientSensitivity}
              onChange={(e) => setTransientSensitivity(parseFloat(e.target.value))}
              className="flex-1 h-1.5"
              style={{ accentColor: 'var(--accent)' }}
            />
            <span className="text-[10px] w-8" style={{ color: 'var(--text-alt)' }}>
              {transientSensitivity.toFixed(1)}
            </span>
            <button
              onClick={applyTransientSlice}
              className="px-2 py-0.5 text-[10px] rounded"
              style={{ background: 'var(--accent)', color: 'white' }}
            >
              Detect
            </button>
          </div>
        )}

        {sliceMode === 'beat' && (
          <div className="flex items-center gap-2">
            <span className="text-[10px]" style={{ color: 'var(--text-alt)' }}>
              BPM:
            </span>
            <input
              type="number"
              min={60}
              max={200}
              value={targetBpm}
              onChange={(e) => setTargetBpm(parseInt(e.target.value, 10) || 120)}
              className="w-16 px-1 py-0.5 text-[10px] text-center rounded border bg-transparent"
              style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
            />
            <button
              onClick={applyBeatSlice}
              className="ml-auto px-2 py-0.5 text-[10px] rounded"
              style={{ background: 'var(--accent)', color: 'white' }}
            >
              Slice
            </button>
          </div>
        )}

        {sliceMode === 'manual' && (
          <div className="text-[10px] text-center py-2" style={{ color: 'var(--text-alt)' }}>
            Click on the waveform to add slice markers manually.
          </div>
        )}

        {/* Slice info */}
        {slices.length > 0 && (
          <div className="flex items-center justify-between">
            <span className="text-[10px]" style={{ color: 'var(--text-alt)' }}>
              {slices.length} slice{slices.length !== 1 ? 's' : ''}
              {selectedSlice !== undefined && ` (selected: ${selectedSlice + 1})`}
            </span>
            <button
              onClick={clearSlices}
              className="text-[10px] px-1.5 py-0.5 rounded hover:bg-white/10"
              style={{ color: 'var(--text-alt)' }}
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Output Controls */}
      <div className="px-3 py-2 border-t space-y-2" style={{ borderColor: 'var(--border)' }}>
        {/* Speed and Gain */}
        <div className="flex gap-4">
          <div className="flex items-center gap-2 flex-1">
            <span className="text-[10px]" style={{ color: 'var(--text-alt)' }}>
              Speed:
            </span>
            <input
              type="range"
              min={0.25}
              max={2}
              step={0.05}
              value={speed}
              onChange={(e) => setSpeed(parseFloat(e.target.value))}
              className="flex-1 h-1.5"
              style={{ accentColor: 'var(--accent)' }}
            />
            <span className="text-[10px] w-8" style={{ color: 'var(--text-alt)' }}>
              {speed.toFixed(2)}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-1">
            <span className="text-[10px]" style={{ color: 'var(--text-alt)' }}>
              Gain:
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={gain}
              onChange={(e) => setGain(parseFloat(e.target.value))}
              className="flex-1 h-1.5"
              style={{ accentColor: 'var(--accent)' }}
            />
            <span className="text-[10px] w-8" style={{ color: 'var(--text-alt)' }}>
              {gain.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-2">
          <button
            onClick={handleCopyPattern}
            disabled={slices.length === 0}
            className="flex-1 px-3 py-1.5 text-xs font-medium rounded border transition-colors disabled:opacity-40"
            style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
          >
            Copy Pattern
          </button>
          <button
            onClick={handleGenerateCode}
            className="flex-1 px-3 py-1.5 text-xs font-medium rounded transition-colors"
            style={{ background: 'var(--accent)', color: 'white' }}
          >
            Insert Code
          </button>
        </div>
      </div>
    </div>
  );
}
