"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import StrudelHost from "@/components/StrudelHost";
import type { StrudelAdapter, StrudelEditorHandle } from "@/components/StrudelHost";
import FileBrowser from "@/components/FileBrowser";

const ClaudePanel = dynamic(() => import("@/components/ClaudePanel"), { ssr: false });

// Breakpoint for mobile layout (matches Tailwind's md breakpoint)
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
  const [strudelAdapter, setStrudelAdapter] = useState<StrudelAdapter | null>(null);
  const editorRef = useRef<StrudelEditorHandle | null>(null);
  const [rightPanelWidth, setRightPanelWidth] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isChatCollapsed, setIsChatCollapsed] = useState(false);
  const [isFileBrowserOpen, setIsFileBrowserOpen] = useState(false);
  const [currentLiveEditingId, setCurrentLiveEditingId] = useState<string | null>(null);
  const [currentFile, setCurrentFile] = useState<GenerationMetadata | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    const checkMobile = () => window.innerWidth < MOBILE_BREAKPOINT;
    setIsMobile(checkMobile());
    // Default to 35% of viewport width on desktop
    if (!checkMobile()) {
      setRightPanelWidth(window.innerWidth * 0.35);
    }
  }, []);

  // Dynamically adjust right panel width on window resize
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < MOBILE_BREAKPOINT;
      setIsMobile(mobile);
      // Only update panel width if not mobile and not currently dragging
      if (!mobile && !isDragging) {
        setRightPanelWidth(window.innerWidth * 0.35);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isDragging]);

  const handleStrudelReady = useCallback((adapter: StrudelAdapter) => {
    setStrudelAdapter(adapter);
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const containerRect = containerRef.current.getBoundingClientRect();
      const newWidth = containerRect.right - e.clientX;
      // Allow panel to be as wide as possible, with a minimum of 200px for usability
      const clampedWidth = Math.max(200, newWidth);
      setRightPanelWidth(clampedWidth);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      // trigger resize event so editor can recalculate layout after drag ends
      window.dispatchEvent(new Event("resize"));
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging]);

  // Toast helper
  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 2000);
  }, []);

  // Handle file selection from browser
  const handleSelectFile = useCallback((code: string, metadata: GenerationMetadata) => {
    if (strudelAdapter) {
      strudelAdapter.setCode(code);
      setCurrentFile(metadata);
      if (metadata.isLiveEditing) {
        setCurrentLiveEditingId(metadata.id);
      }
      showToast(`Loaded: ${metadata.prompt || metadata.filename}`);
    }
  }, [strudelAdapter, showToast]);

  // Handle live editing toggle
  const handleSetLiveEditing = useCallback((id: string | null) => {
    setCurrentLiveEditingId(id);
    if (id) {
      showToast("Live editing enabled - Claude Code can now modify this file");
    } else {
      showToast("Live editing disabled");
    }
  }, [showToast]);

  return (
    <div
      ref={containerRef}
      className={`flex flex-col h-screen w-screen min-h-0 min-w-0 bg-surface ${isDragging ? "select-none" : ""}`}
    >
      {/* Toast notification */}
      {toast && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg text-sm font-bold animate-fade-in"
          style={{
            background: '#FF0059',
            color: '#fff',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)'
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

      {/* header - simplified for localhost usage */}
      <header
        className="flex-shrink-0 flex items-center justify-between px-3 md:px-5"
        style={{
          background: 'var(--surface-alt)',
          paddingTop: '2px',
          paddingBottom: '2px',
          borderBottom: '1px solid var(--border)'
        }}
      >
        {/* logo */}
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
          <span className="text-xs font-normal opacity-50 ml-2">localhost</span>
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

        {/* actions */}
        <div className="flex items-center gap-1 md:gap-2">
          {/* File browser toggle */}
          <button
            onClick={() => setIsFileBrowserOpen(true)}
            className="p-2 md:p-3 rounded-lg transition-all"
            style={{ color: 'var(--text-alt)' }}
            title="Browse saved generations"
          >
            <svg className="w-5 h-5 md:w-6 md:h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
            </svg>
          </button>

          {/* Toggle chat panel */}
          <button
            onClick={() => setIsChatCollapsed(!isChatCollapsed)}
            className="p-2 md:p-3 rounded-lg transition-all"
            style={{ color: 'var(--text-alt)' }}
            title={isChatCollapsed ? "Show chat panel" : "Hide chat panel"}
          >
            <svg className="w-5 h-5 md:w-6 md:h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {isChatCollapsed ? (
                <>
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </>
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

      {/* main content */}
      <div className={`flex flex-1 min-h-0 min-w-0 ${isMobile ? 'flex-col' : 'flex-row'}`}>
        {/* editor panel - dominant, no overflow clipping to allow proper wrapping */}
        <div
          className={`min-h-0 min-w-0 overflow-visible ${isMobile ? 'flex-1' : 'flex-1'}`}
          style={isMobile ? { minHeight: '35vh' } : undefined}
        >
          {mounted && <StrudelHost ref={editorRef} onReady={handleStrudelReady} />}
        </div>

        {/* divider - minimal (hidden on mobile or when chat is collapsed) */}
        {!isMobile && !isChatCollapsed && (
          <div
            onMouseDown={handleMouseDown}
            className={`w-px flex-shrink-0 cursor-col-resize transition-colors divider-hover ${
              isDragging ? "bg-accent" : "bg-border"
            }`}
          />
        )}

        {/* claude panel - secondary, collapsible */}
        {!isChatCollapsed && (
          <div
            className={`min-h-0 overflow-hidden flex-shrink-0 bg-surface-alt claude-panel-container ${
              isMobile ? 'w-full' : ''
            }`}
            style={isMobile
              ? { height: '50vh', borderTop: '1px solid var(--border)' }
              : { width: rightPanelWidth ? `${rightPanelWidth}px` : '35%' }
            }
          >
            <ClaudePanel
              strudelAdapter={strudelAdapter}
              isMobile={isMobile}
              showToast={showToast}
              currentFile={currentFile}
              currentLiveEditingId={currentLiveEditingId}
            />
          </div>
        )}
      </div>
    </div>
  );
}
