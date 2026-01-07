'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { TRACK_COLORS, type TrackId } from '@/lib/engine/types';
import { selectTrack, useMultiTrackStore } from '@/lib/store/useMultiTrackStore';
import TrackControls from './TrackControls';
import TrackEditor, { type TrackEditorHandle } from './TrackEditor';
import TrackHeader from './TrackHeader';

interface TrackCellProps {
  trackId: TrackId;
}

export default function TrackCell({ trackId }: TrackCellProps) {
  const editorRef = useRef<TrackEditorHandle>(null);
  const track = useMultiTrackStore(selectTrack(trackId));
  const setTrackPlaying = useMultiTrackStore((s) => s.setTrackPlaying);
  const setTrackCode = useMultiTrackStore((s) => s.setTrackCode);
  const [editorReady, setEditorReady] = useState(false);

  const trackColor = TRACK_COLORS[trackId];

  // Handle play/stop
  const handlePlay = useCallback(async () => {
    if (!editorRef.current) return;

    if (track.isPlaying) {
      editorRef.current.stop();
      setTrackPlaying(trackId, false);
    } else {
      try {
        await editorRef.current.evaluate();
        setTrackPlaying(trackId, true);
      } catch (err) {
        console.error(`Track ${trackId} play error:`, err);
      }
    }
  }, [track.isPlaying, trackId, setTrackPlaying]);

  // Handle editor ready
  const handleEditorReady = useCallback(
    (handle: TrackEditorHandle) => {
      setEditorReady(true);
      // Sync initial code from store if different
      if (track.code && track.code !== handle.getCode()) {
        handle.setCode(track.code);
      }
    },
    [track.code]
  );

  // Handle toggle from Strudel (external stop)
  const handleToggle = useCallback(
    (playing: boolean) => {
      setTrackPlaying(trackId, playing);
    },
    [trackId, setTrackPlaying]
  );

  // Handle code changes
  const handleCodeChange = useCallback(
    (code: string) => {
      setTrackCode(trackId, code);
    },
    [trackId, setTrackCode]
  );

  // Sync code from store to editor
  useEffect(() => {
    if (editorReady && editorRef.current) {
      const currentCode = editorRef.current.getCode();
      if (track.code !== currentCode) {
        editorRef.current.setCode(track.code);
      }
    }
  }, [track.code, editorReady]);

  return (
    <div
      className="flex flex-col h-full min-h-0 overflow-hidden"
      style={{
        borderColor: track.isPlaying ? trackColor.primary : 'var(--border)',
        borderWidth: '1px',
        borderStyle: 'solid',
        borderRadius: '4px',
      }}
    >
      {/* Header */}
      <TrackHeader trackId={trackId} />

      {/* Editor (collapsible) */}
      {!track.isCollapsed && (
        <div className="flex-1 min-h-0 overflow-hidden">
          <TrackEditor
            ref={editorRef}
            trackId={trackId}
            initialCode={track.code}
            onReady={handleEditorReady}
            onToggle={handleToggle}
            onCodeChange={handleCodeChange}
          />
        </div>
      )}

      {/* Controls */}
      <TrackControls trackId={trackId} onPlay={handlePlay} />
    </div>
  );
}
