'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import BeatIndicator from '@/components/clock/BeatIndicator';
import QuadrantGrid from '@/components/daw/QuadrantGrid';
import FileBrowser from '@/components/FileBrowser';
import MixerPanel from '@/components/mixer/MixerPanel';
import {
  selectHasPlayingTracks,
  selectMaster,
  useMultiTrackStore,
} from '@/lib/store/useMultiTrackStore';

const ClaudePanel = dynamic(() => import('@/components/ClaudePanel'), { ssr: false });

// Breakpoint for mobile layout
const MOBILE_BREAKPOINT = 768;

interface GenerationMetadata {
  id: string;
  filename: string;
  prompt: string;
  createdAt: number;
  updatedAt: number;
  starred: boolean;
  isLiveEditing: boolean;
}

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isChatCollapsed, setIsChatCollapsed] = useState(false);
  const [isFileBrowserOpen, setIsFileBrowserOpen] = useState(false);
  const [currentLiveEditingId, setCurrentLiveEditingId] = useState<string | null>(null);
  const [currentFile, setCurrentFile] = useState<GenerationMetadata | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Store selectors
  const master = useMultiTrackStore(selectMaster);
  const hasPlayingTracks = useMultiTrackStore(selectHasPlayingTracks);
  const setMasterBpm = useMultiTrackStore((s) => s.setMasterBpm);
  const stopAllTracks = useMultiTrackStore((s) => s.stopAllTracks);

  useEffect(() => {
    setMounted(true);
    const checkMobile = () => window.innerWidth < MOBILE_BREAKPOINT;
    setIsMobile(checkMobile());
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Toast helper
  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 2000);
  }, []);

  // Handle file selection from browser (legacy support)
  const handleSelectFile = useCallback(
    (code: string, metadata: GenerationMetadata) => {
      // For now, load into track 1
      const _track = useMultiTrackStore.getState().tracks[1];
      useMultiTrackStore.getState().setTrackCode(1, code);
      setCurrentFile(metadata);
      if (metadata.isLiveEditing) {
        setCurrentLiveEditingId(metadata.id);
      }
      showToast(`Loaded into Track 1: ${metadata.prompt || metadata.filename}`);
    },
    [showToast]
  );

  // Handle live editing toggle
  const handleSetLiveEditing = useCallback(
    (id: string | null) => {
      setCurrentLiveEditingId(id);
      if (id) {
        showToast('Live editing enabled');
      } else {
        showToast('Live editing disabled');
      }
    },
    [showToast]
  );

  return (
    <div ref={containerRef} className="flex flex-col h-screen w-screen min-h-0 min-w-0 bg-surface">
      {/* Toast notification */}
      {toast && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg text-sm font-bold animate-fade-in"
          style={{
            background: '#FF0059',
            color: '#fff',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          }}
        >
          {toast}
        </div>
      )}

      {/* File Browser Sidebar */}
      <FileBrowser
        isOpen={isFileBrowserOpen}
        onClose={() => setIsFileBrowserOpen(false)}
        onSelectFile={handleSelectFile}
        onSetLiveEditing={handleSetLiveEditing}
        currentLiveEditingId={currentLiveEditingId}
      />

      {/* Header */}
      <header
        className="flex-shrink-0 flex items-center justify-between px-3 md:px-5"
        style={{
          background: 'var(--surface-alt)',
          paddingTop: '2px',
          paddingBottom: '2px',
          borderBottom: '1px solid var(--border)',
        }}
      >
        {/* Logo */}
        <div
          className="flex items-center gap-1.5 md:gap-2 text-base md:text-lg font-semibold tracking-tight"
          style={{ color: 'var(--title)' }}
        >
          <img
            src="/assets/logo.png"
            alt="Audial logo"
            width={18}
            height={18}
            className="flex-shrink-0 md:w-5 md:h-5"
            style={{ display: 'block' }}
          />
          audial
          <span className="text-xs font-normal opacity-50 ml-1">multi-track</span>
          {currentLiveEditingId && (
            <span
              className="ml-2 px-2 py-0.5 text-xs rounded-full flex items-center gap-1"
              style={{ background: 'rgba(255, 0, 89, 0.15)', color: 'var(--accent)' }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full animate-pulse"
                style={{ background: 'var(--accent)' }}
              />
              live
            </span>
          )}
        </div>

        {/* Master Clock Display */}
        <div className="flex items-center gap-3">
          {/* BPM control */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setMasterBpm(master.bpm - 1)}
              className="w-5 h-5 text-xs rounded hover:opacity-80"
              style={{ color: 'var(--text-alt)', border: '1px solid var(--border)' }}
            >
              -
            </button>
            <input
              type="number"
              value={master.bpm}
              onChange={(e) => setMasterBpm(parseInt(e.target.value, 10) || 120)}
              className="w-12 text-center text-xs font-mono bg-transparent border rounded outline-none"
              style={{ borderColor: 'var(--border)', color: 'var(--accent)' }}
              min={20}
              max={300}
            />
            <button
              onClick={() => setMasterBpm(master.bpm + 1)}
              className="w-5 h-5 text-xs rounded hover:opacity-80"
              style={{ color: 'var(--text-alt)', border: '1px solid var(--border)' }}
            >
              +
            </button>
            <span className="text-[10px] ml-1" style={{ color: 'var(--text-alt)' }}>
              BPM
            </span>
          </div>

          {/* Beat indicator */}
          <BeatIndicator currentBeat={master.currentBeat} isPlaying={hasPlayingTracks} />

          {/* Stop all button */}
          {hasPlayingTracks && (
            <button
              onClick={stopAllTracks}
              className="px-2 py-1 text-xs font-bold rounded"
              style={{
                background: '#ef4444',
                color: 'white',
              }}
            >
              STOP ALL
            </button>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 md:gap-2">
          {/* File browser toggle */}
          <button
            onClick={() => setIsFileBrowserOpen(true)}
            className="p-2 md:p-3 rounded-lg transition-all"
            style={{ color: 'var(--text-alt)' }}
            title="Browse saved generations"
          >
            <svg
              className="w-5 h-5 md:w-6 md:h-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
            </svg>
          </button>

          {/* Toggle chat panel */}
          <button
            onClick={() => setIsChatCollapsed(!isChatCollapsed)}
            className="p-2 md:p-3 rounded-lg transition-all"
            style={{ color: 'var(--text-alt)' }}
            title={isChatCollapsed ? 'Show chat panel' : 'Hide chat panel'}
          >
            <svg
              className="w-5 h-5 md:w-6 md:h-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {isChatCollapsed ? (
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              ) : (
                <>
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  <line x1="9" y1="10" x2="15" y2="10" />
                </>
              )}
            </svg>
          </button>
        </div>
      </header>

      {/* Main content - DAW layout */}
      <div className="flex flex-1 min-h-0 min-w-0">
        {/* DAW area: Quadrant Grid + Mixer */}
        <div className="flex flex-col flex-1 min-h-0 min-w-0">
          {/* Quadrant Grid */}
          <div className="flex-1 min-h-0">{mounted && <QuadrantGrid isMobile={isMobile} />}</div>

          {/* Mixer Panel */}
          <MixerPanel compact={isMobile} />
        </div>

        {/* Claude Panel (sidebar) */}
        {!isChatCollapsed && !isMobile && (
          <div
            className="min-h-0 overflow-hidden flex-shrink-0 bg-surface-alt claude-panel-container border-l"
            style={{ width: '380px', borderColor: 'var(--border)' }}
          >
            <ClaudePanel
              strudelAdapter={null}
              isMobile={isMobile}
              showToast={showToast}
              currentFile={currentFile}
              currentLiveEditingId={currentLiveEditingId}
            />
          </div>
        )}
      </div>

      {/* Mobile Claude Panel - bottom sheet style */}
      {!isChatCollapsed && isMobile && (
        <div
          className="flex-shrink-0 bg-surface-alt border-t"
          style={{ height: '40vh', borderColor: 'var(--border)' }}
        >
          <ClaudePanel
            strudelAdapter={null}
            isMobile={isMobile}
            showToast={showToast}
            currentFile={currentFile}
            currentLiveEditingId={currentLiveEditingId}
          />
        </div>
      )}
    </div>
  );
}
