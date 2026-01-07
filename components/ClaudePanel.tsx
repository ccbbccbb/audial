'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_CODE } from '@/lib/sessionStore';
import type { StrudelAdapter, StrudelError } from './StrudelHost';

// format strudel errors for display with line info
function formatStrudelError(err: unknown): string {
  if (!err) return 'unknown error';

  let message = '';

  // check if it's a strudel error with line info
  if (err && typeof err === 'object' && 'line' in err) {
    const se = err as StrudelError;
    message = se.message || 'strudel error';
  } else if (err instanceof Error) {
    message = err.message;
  } else {
    message = String(err);
  }

  // Clean up the error message for better readability
  if (message.includes('[mini] parse error')) {
    const match = message.match(/\[mini\] parse error at line (\d+): (.+)/);
    if (match) {
      return `parse error at line ${match[1]}: ${match[2]}`;
    }
  }

  message = message.replace(/^strudel error: /i, '');
  return message;
}

interface GenerationMetadata {
  id: string;
  filename: string;
  prompt: string;
  createdAt: number;
  updatedAt: number;
  starred: boolean;
  isLiveEditing: boolean;
}

interface ClaudePanelProps {
  strudelAdapter: StrudelAdapter | null;
  isMobile?: boolean;
  showToast?: (message: string) => void;
  currentFile?: GenerationMetadata | null;
  currentLiveEditingId?: string | null;
}

// quick action presets
const QUICK_ACTIONS = [
  { label: 'darker', prompt: 'make it darker and moodier' },
  { label: '+drums', prompt: 'add more interesting drums' },
  { label: 'faster', prompt: 'increase the tempo and energy' },
  { label: 'slower', prompt: 'slow it down, more ambient' },
  { label: '+bass', prompt: 'add a heavier bassline' },
  { label: 'minimal', prompt: 'strip it down to essentials' },
];

export default function ClaudePanel({
  strudelAdapter,
  isMobile = false,
  showToast,
  currentFile,
  currentLiveEditingId,
}: ClaudePanelProps) {
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [logs, setLogs] = useState<
    Array<{ type: 'prompt' | 'save' | 'info'; text: string; timestamp: number }>
  >([]);
  const logContainerRef = useRef<HTMLDivElement>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedCodeRef = useRef<string>('');

  // Add log entry
  const addLog = useCallback((type: 'prompt' | 'save' | 'info', text: string) => {
    setLogs((prev) => [...prev.slice(-50), { type, text, timestamp: Date.now() }]);
  }, []);

  // Save code to API
  const saveCode = useCallback(
    async (code: string, promptText: string = '') => {
      if (!code || code === DEFAULT_CODE) return;
      if (code === lastSavedCodeRef.current) return;

      setIsSaving(true);
      try {
        // If we have a live editing file, update it
        if (currentLiveEditingId) {
          await fetch('/api/generations', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: currentLiveEditingId,
              code,
            }),
          });
          addLog('save', `Updated: ${currentFile?.filename || 'live file'}`);
        } else {
          // Create a new file
          const res = await fetch('/api/generations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              code,
              prompt: promptText || 'Manual edit',
            }),
          });
          if (res.ok) {
            const data = await res.json();
            addLog('save', `Saved: ${data.filename}`);
          }
        }
        lastSavedCodeRef.current = code;
      } catch (err) {
        console.error('Failed to save:', err);
      } finally {
        setIsSaving(false);
      }
    },
    [currentLiveEditingId, currentFile, addLog]
  );

  // Debounced auto-save when code changes
  const scheduleAutoSave = useCallback(
    (code: string) => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      saveTimeoutRef.current = setTimeout(() => {
        saveCode(code);
      }, 2000); // 2 second debounce
    },
    [saveCode]
  );

  // Listen for code changes in the editor (for auto-save)
  useEffect(() => {
    if (!strudelAdapter) return;

    // Poll for code changes (since we don't have direct onChange)
    const interval = setInterval(() => {
      const code = strudelAdapter.getCode();
      if (code && code !== lastSavedCodeRef.current && code !== DEFAULT_CODE) {
        scheduleAutoSave(code);
      }
    }, 3000); // Check every 3 seconds

    return () => clearInterval(interval);
  }, [strudelAdapter, scheduleAutoSave]);

  // Copy prompt to clipboard for use with Claude Code
  const handleCopyPrompt = useCallback(async () => {
    if (!prompt.trim()) return;

    const currentCode = strudelAdapter?.getCode() || '';
    const fullPrompt =
      currentCode && currentCode !== DEFAULT_CODE
        ? `Here is my current Strudel music code:\n\n\`\`\`javascript\n${currentCode}\n\`\`\`\n\nPlease modify it: ${prompt}`
        : `Please write Strudel music code for: ${prompt}`;

    try {
      await navigator.clipboard.writeText(fullPrompt);
      addLog('prompt', prompt);
      showToast?.('Prompt copied! Paste it in Claude Code');
      setPrompt('');
    } catch {
      showToast?.('Failed to copy to clipboard');
    }
  }, [prompt, strudelAdapter, showToast, addLog]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleCopyPrompt();
    }
  };

  const handleQuickAction = (actionPrompt: string) => {
    setPrompt(actionPrompt);
  };

  const handleRun = async () => {
    if (!strudelAdapter) return;
    try {
      await strudelAdapter.run();
      setIsPlaying(true);
      setError(null);
    } catch (runErr) {
      const errorMsg = formatStrudelError(runErr);
      setError(errorMsg);
    }
  };

  const handleStop = async () => {
    if (!strudelAdapter) return;
    try {
      await strudelAdapter.stop();
      setIsPlaying(false);
      setError(null);
    } catch {
      // Stop error silently handled
    }
  };

  const handlePlayToggle = async () => {
    if (isPlaying) {
      await handleStop();
    } else {
      await handleRun();
    }
  };

  // Save current code manually
  const handleManualSave = useCallback(async () => {
    if (!strudelAdapter) return;
    const code = strudelAdapter.getCode();
    if (!code || code === DEFAULT_CODE) {
      showToast?.('Nothing to save');
      return;
    }
    await saveCode(code, prompt || 'Manual save');
    showToast?.('Saved!');
  }, [strudelAdapter, prompt, saveCode, showToast]);

  // Clear and start fresh
  const handleStartFresh = useCallback(() => {
    if (!strudelAdapter) return;
    strudelAdapter.stop();
    setIsPlaying(false);
    strudelAdapter.setCode(DEFAULT_CODE);
    setError(null);
    lastSavedCodeRef.current = '';
    addLog('info', 'Started fresh session');
    setStatus('started fresh');
    setTimeout(() => setStatus(null), 1500);
  }, [strudelAdapter, addLog]);

  // Scroll logs to bottom
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, []);

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div
      className="flex flex-col h-full min-h-0 min-w-0"
      style={{ fontSize: 'var(--panel-font-size)' }}
    >
      {/* Header with mode indicator */}
      <div
        className="flex-shrink-0 px-3 md:px-4 py-2 flex items-center justify-between"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium" style={{ color: 'var(--text-alt)' }}>
            Claude Code Mode
          </span>
          {isSaving && (
            <span className="text-xs" style={{ color: 'var(--text-alt)', opacity: 0.6 }}>
              saving...
            </span>
          )}
        </div>
        {currentLiveEditingId && (
          <span
            className="text-xs px-2 py-0.5 rounded-full"
            style={{ background: 'rgba(255, 0, 89, 0.15)', color: 'var(--accent)' }}
          >
            live editing
          </span>
        )}
      </div>

      {/* Activity log */}
      <div
        ref={logContainerRef}
        className={`flex-1 overflow-y-auto px-3 md:px-4 min-h-0 ${isMobile ? 'text-sm' : ''}`}
        style={{ paddingTop: isMobile ? '12px' : '24px', paddingBottom: isMobile ? '8px' : '16px' }}
      >
        {logs.length === 0 ? (
          <div
            className={`text-dim text-center break-words ${isMobile ? 'pt-4' : 'pt-8'}`}
            style={{ color: 'var(--text-alt)', opacity: 0.6 }}
          >
            <div className="mb-4">Use Claude Code to generate Strudel music</div>
            <div className="text-xs space-y-2" style={{ opacity: 0.8 }}>
              <p>1. Type a prompt below and press Enter to copy</p>
              <p>2. Paste the prompt in Claude Code CLI</p>
              <p>3. Copy the generated code back here</p>
              <p>4. Code auto-saves after changes</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2 md:gap-3 min-w-0">
            {logs.map((log, idx) => (
              <div
                key={`${log.timestamp}-${idx}`}
                className="break-words flex items-start gap-2 text-sm"
                style={{ color: 'var(--text-alt)', opacity: 0.8 }}
              >
                <span className="text-xs opacity-50 flex-shrink-0">
                  {formatTime(log.timestamp)}
                </span>
                <span
                  className={`flex-shrink-0 w-1.5 h-1.5 rounded-full mt-1.5`}
                  style={{
                    background:
                      log.type === 'prompt'
                        ? 'var(--accent)'
                        : log.type === 'save'
                          ? '#22c55e'
                          : 'var(--text-alt)',
                  }}
                />
                <span>{log.text}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* quick actions */}
      <div className="flex-shrink-0 px-2 md:px-4 py-1 md:py-2 flex flex-wrap gap-1 md:gap-1.5 justify-center">
        {QUICK_ACTIONS.map((action) => (
          <button
            key={action.label}
            onClick={() => handleQuickAction(action.prompt)}
            className="px-2 md:px-2.5 py-0.5 md:py-1 text-xs rounded-full transition-all"
            style={{
              color: 'var(--text-alt)',
              background: 'var(--bg)',
              border: '1px solid var(--border-right-panel)',
              opacity: 0.7,
            }}
          >
            {action.label}
          </button>
        ))}
      </div>

      {/* status and error display */}
      <div className="px-2 md:px-4 py-1 flex-shrink-0 min-h-[20px] md:min-h-[24px]">
        {status && !error && (
          <div
            className="text-xs flex items-center justify-center gap-2"
            style={{ color: 'var(--text-alt)', opacity: 0.6 }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full animate-pulse"
              style={{ background: 'var(--accent)' }}
            />
            {status}
          </div>
        )}
        {error && (
          <div
            className="text-xs px-2 md:px-3 py-2 md:py-2.5 rounded-md font-mono break-words relative"
            style={{
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              color: '#ef4444',
            }}
          >
            <button
              onClick={() => setError(null)}
              className="absolute top-1 right-1 p-1 opacity-60 hover:opacity-100 transition-opacity"
              style={{ color: '#ef4444' }}
              title="Dismiss error"
            >
              <svg
                className="w-3 h-3"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
            <div className="pr-5">
              <span className="font-bold">error: </span>
              {error}
            </div>
          </div>
        )}
      </div>

      {/* controls */}
      <div
        className={`flex-shrink-0 flex items-center justify-center gap-2 md:gap-4 py-2 md:py-4 ${isMobile ? 'px-2' : ''}`}
      >
        {/* play/stop toggle - prominent */}
        <button
          onClick={handlePlayToggle}
          className="play-button rounded-xl md:rounded-2xl flex items-center justify-center gap-2"
          style={{
            minWidth: isMobile ? '80px' : '100px',
            height: isMobile ? '56px' : '72px',
            paddingLeft: isMobile ? '16px' : '20px',
            paddingRight: isMobile ? '20px' : '24px',
            background: isPlaying ? 'var(--text-alt)' : 'var(--surface)',
            color: isPlaying ? 'var(--surface)' : 'var(--text-alt)',
            border: isPlaying ? 'none' : '1px solid var(--border-right-panel)',
            boxShadow: 'none',
            transition: 'background-color 0.2s, color 0.2s, border 0.2s, box-shadow 0.2s',
            transform: 'none',
            WebkitTapHighlightColor: 'transparent',
          }}
          onMouseDown={(e) => e.preventDefault()}
          title={isPlaying ? 'Stop' : 'Play'}
        >
          {isPlaying ? (
            <svg className="w-6 h-6 md:w-8 md:h-8" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="6" width="12" height="12" rx="2" />
            </svg>
          ) : (
            <svg className="w-6 h-6 md:w-8 md:h-8" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="8,5 19,12 8,19" />
            </svg>
          )}
          <span className="text-sm md:text-base font-medium">{isPlaying ? 'stop' : 'play'}</span>
        </button>

        {/* Save button */}
        <button
          onClick={handleManualSave}
          className="rounded-md flex items-center justify-center gap-1 h-7 md:h-8 px-2 md:px-2.5 transition-all text-xs"
          style={{
            color: 'var(--text-alt)',
            border: '1px solid var(--border-right-panel)',
            opacity: 0.7,
          }}
          title="Save Now"
        >
          <svg
            className="w-3.5 h-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
            <polyline points="17 21 17 13 7 13 7 21" />
            <polyline points="7 3 7 8 15 8" />
          </svg>
          <span>save</span>
        </button>

        {/* New button */}
        <button
          onClick={handleStartFresh}
          className="rounded-md flex items-center justify-center gap-1 h-7 md:h-8 px-2 md:px-2.5 transition-all text-xs"
          style={{
            color: 'var(--text-alt)',
            border: '1px solid var(--border-right-panel)',
            opacity: 0.7,
          }}
          title="New Song"
        >
          <svg
            className="w-3.5 h-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          <span>{isMobile ? 'new' : 'new song'}</span>
        </button>
      </div>

      {/* input - for copying prompts to Claude Code */}
      <div className="flex-shrink-0 p-2 md:p-4 pt-0">
        <div
          className="flex items-center gap-2 md:gap-3 rounded-lg px-3 md:px-4 py-2 md:py-3"
          style={{
            background: 'var(--bg)',
            border: '1px solid var(--border-right-panel)',
          }}
        >
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isMobile
                ? 'describe music...'
                : 'describe music, press Enter to copy for Claude Code...'
            }
            className={`flex-1 bg-transparent focus:outline-none break-words ${isMobile ? 'text-sm' : ''}`}
            style={{
              color: 'var(--text-alt)',
            }}
          />
          <button
            onClick={handleCopyPrompt}
            disabled={!prompt.trim()}
            className="p-1.5 rounded transition-all"
            style={{
              color: prompt.trim() ? 'var(--accent)' : 'var(--text-alt)',
              opacity: prompt.trim() ? 1 : 0.3,
            }}
            title="Copy prompt for Claude Code"
          >
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          </button>
        </div>
        <div
          className="text-xs text-center mt-2"
          style={{ color: 'var(--text-alt)', opacity: 0.5 }}
        >
          Press Enter to copy prompt, then paste in Claude Code CLI
        </div>
      </div>
    </div>
  );
}
