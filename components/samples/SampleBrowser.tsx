'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  type LoadedSample,
  loadSample,
  loadSampleFromFile,
  playSamplePreview,
  type SampleMetadata,
  stopSamplePreview,
} from '@/lib/samples/SampleManager';

interface SampleBrowserProps {
  onSelectSample: (sample: LoadedSample) => void;
  onClose?: () => void;
}

// Built-in Strudel sample categories
const BUILTIN_CATEGORIES = [
  { name: 'Drums', samples: ['bd', 'sd', 'hh', 'cp', 'tom', 'rim', 'cb'] },
  { name: 'Perc', samples: ['perc', 'shaker', 'conga', 'tabla'] },
  { name: 'Bass', samples: ['bass', 'bass3', 'jungbass'] },
  { name: 'Synth', samples: ['supersquare', 'supersaw', 'sawtooth', 'triangle', 'sine', 'square'] },
  { name: 'Pads', samples: ['pad', 'string'] },
  { name: 'FX', samples: ['noise', 'metal', 'industrial'] },
];

export default function SampleBrowser({ onSelectSample, onClose }: SampleBrowserProps) {
  const [activeTab, setActiveTab] = useState<'builtin' | 'local' | 'upload'>('builtin');
  const [localSamples, setLocalSamples] = useState<SampleMetadata[]>([]);
  const [selectedCategory, setSelectedCategory] = useState(BUILTIN_CATEGORIES[0].name);
  const [previewSource, setPreviewSource] = useState<AudioBufferSourceNode | null>(null);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  // Fetch local samples function
  const fetchLocalSamples = useCallback(async () => {
    try {
      const response = await fetch('/api/samples');
      if (response.ok) {
        const data = await response.json();
        setLocalSamples(data.samples || []);
      }
    } catch (error) {
      console.error('Failed to fetch local samples:', error);
    }
  }, []);

  // Load local samples on mount
  useEffect(() => {
    fetchLocalSamples();
  }, [fetchLocalSamples]);

  // Handle file upload
  const handleFileUpload = useCallback(
    async (files: FileList) => {
      setLoading(true);
      try {
        for (const file of Array.from(files)) {
          if (!file.type.startsWith('audio/')) {
            console.warn(`Skipping non-audio file: ${file.name}`);
            continue;
          }

          const sample = await loadSampleFromFile(file);
          onSelectSample(sample);
        }
      } catch (error) {
        console.error('Failed to load sample:', error);
      } finally {
        setLoading(false);
      }
    },
    [onSelectSample]
  );

  // Handle drag and drop
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      if (e.dataTransfer.files.length > 0) {
        await handleFileUpload(e.dataTransfer.files);
      }
    },
    [handleFileUpload]
  );

  // Handle built-in sample selection (generates Strudel code pattern)
  const handleBuiltinSelect = useCallback(
    (sampleName: string) => {
      // For built-in samples, we create a synthetic LoadedSample
      // The actual audio comes from Strudel's sample library
      const sample: LoadedSample = {
        metadata: {
          id: `builtin-${sampleName}`,
          name: sampleName,
          filename: `${sampleName}.wav`,
          path: sampleName, // Strudel will resolve this
          duration: 0,
          sampleRate: 44100,
          channels: 2,
          size: 0,
          createdAt: Date.now(),
          tags: ['builtin'],
        },
        audioBuffer: null as unknown as AudioBuffer, // Not needed for Strudel builtins
        peaks: [],
      };
      onSelectSample(sample);
    },
    [onSelectSample]
  );

  // Handle local sample selection
  const handleLocalSelect = useCallback(
    async (metadata: SampleMetadata) => {
      setLoading(true);
      try {
        const sample = await loadSample(metadata.path, metadata);
        onSelectSample(sample);
      } catch (error) {
        console.error('Failed to load sample:', error);
      } finally {
        setLoading(false);
      }
    },
    [onSelectSample]
  );

  // Preview sample on hover
  const _handlePreview = useCallback(
    async (sample: LoadedSample | SampleMetadata) => {
      if (previewSource) {
        stopSamplePreview(previewSource);
        setPreviewSource(null);
      }

      if ('audioBuffer' in sample && sample.audioBuffer) {
        const source = await playSamplePreview(sample);
        setPreviewSource(source);
      }
    },
    [previewSource]
  );

  // Stop preview
  const _handleStopPreview = useCallback(() => {
    if (previewSource) {
      stopSamplePreview(previewSource);
      setPreviewSource(null);
    }
  }, [previewSource]);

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
        <span className="text-sm font-medium" style={{ color: 'var(--text)' }}>
          Sample Browser
        </span>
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

      {/* Tabs */}
      <div className="flex border-b" style={{ borderColor: 'var(--border)' }}>
        {[
          { id: 'builtin', label: 'Built-in' },
          { id: 'local', label: 'Local' },
          { id: 'upload', label: 'Upload' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`flex-1 px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === tab.id ? 'border-b-2' : ''
            }`}
            style={{
              borderColor: activeTab === tab.id ? 'var(--accent)' : 'transparent',
              color: activeTab === tab.id ? 'var(--accent)' : 'var(--text-alt)',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-2">
        {/* Built-in samples */}
        {activeTab === 'builtin' && (
          <div className="space-y-2">
            {/* Category selector */}
            <div className="flex flex-wrap gap-1">
              {BUILTIN_CATEGORIES.map((cat) => (
                <button
                  key={cat.name}
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`px-2 py-0.5 text-[10px] rounded ${
                    selectedCategory === cat.name ? 'font-bold' : ''
                  }`}
                  style={{
                    background: selectedCategory === cat.name ? 'var(--accent)' : 'var(--surface)',
                    color: selectedCategory === cat.name ? 'white' : 'var(--text-alt)',
                  }}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Sample grid */}
            <div className="grid grid-cols-3 gap-1">
              {BUILTIN_CATEGORIES.find((c) => c.name === selectedCategory)?.samples.map(
                (sample) => (
                  <button
                    key={sample}
                    onClick={() => handleBuiltinSelect(sample)}
                    className="px-2 py-1.5 text-xs rounded border text-left hover:border-current transition-colors"
                    style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
                  >
                    {sample}
                  </button>
                )
              )}
            </div>
          </div>
        )}

        {/* Local samples */}
        {activeTab === 'local' && (
          <div className="space-y-1">
            {localSamples.length === 0 ? (
              <div className="text-center py-8 text-xs" style={{ color: 'var(--text-alt)' }}>
                No local samples found.
                <br />
                Upload samples in the Upload tab.
              </div>
            ) : (
              localSamples.map((sample) => (
                <button
                  key={sample.id}
                  onClick={() => handleLocalSelect(sample)}
                  className="w-full px-2 py-1.5 rounded border text-left hover:border-current transition-colors"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div className="text-xs font-medium" style={{ color: 'var(--text)' }}>
                    {sample.name}
                  </div>
                  <div className="text-[10px]" style={{ color: 'var(--text-alt)' }}>
                    {sample.duration.toFixed(2)}s • {(sample.size / 1024).toFixed(0)}KB
                  </div>
                </button>
              ))
            )}
          </div>
        )}

        {/* Upload */}
        {activeTab === 'upload' && (
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              dragOver ? 'border-current bg-white/5' : ''
            }`}
            style={{ borderColor: dragOver ? 'var(--accent)' : 'var(--border)' }}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <input
              type="file"
              accept="audio/*"
              multiple
              onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
              className="hidden"
              id="sample-upload"
            />
            <label htmlFor="sample-upload" className="cursor-pointer">
              {loading ? (
                <span className="text-xs" style={{ color: 'var(--text-alt)' }}>
                  Loading...
                </span>
              ) : (
                <>
                  <svg
                    className="w-8 h-8 mx-auto mb-2"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    style={{ color: 'var(--text-alt)' }}
                  >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17,8 12,3 7,8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  <div className="text-xs" style={{ color: 'var(--text)' }}>
                    Drop audio files here
                  </div>
                  <div className="text-[10px] mt-1" style={{ color: 'var(--text-alt)' }}>
                    or click to browse
                  </div>
                </>
              )}
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
