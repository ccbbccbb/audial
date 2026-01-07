"use client";

import { useRef, useEffect, useState, useImperativeHandle, forwardRef, useCallback } from "react";
import { TrackId, TRACK_COLORS, DEFAULT_TRACK_CODE } from "@/lib/engine/types";

export interface TrackEditorHandle {
  getCode: () => string;
  setCode: (code: string) => void;
  evaluate: () => Promise<void>;
  stop: () => void;
  isPlaying: () => boolean;
}

interface TrackEditorProps {
  trackId: TrackId;
  initialCode?: string;
  onReady?: (handle: TrackEditorHandle) => void;
  onError?: (error: Error) => void;
  onToggle?: (playing: boolean) => void;
  onCodeChange?: (code: string) => void;
}

/**
 * TrackEditor - A Strudel editor component designed for multi-track use.
 * Each instance manages its own StrudelMirror but shares the global AudioContext.
 */
const TrackEditor = forwardRef<TrackEditorHandle, TrackEditorProps>(
  function TrackEditor({ trackId, initialCode, onReady, onError, onToggle, onCodeChange }, ref) {
    const containerRef = useRef<HTMLDivElement>(null);
    const strudelRef = useRef<any>(null);
    const [mounted, setMounted] = useState(false);
    const [loading, setLoading] = useState(true);
    const [playing, setPlaying] = useState(false);
    const onReadyCalledRef = useRef(false);
    const codeRef = useRef(initialCode || DEFAULT_TRACK_CODE);

    // Track color
    const trackColor = TRACK_COLORS[trackId];

    // Imperative handle for parent control
    useImperativeHandle(ref, () => ({
      getCode: () => strudelRef.current?.code || codeRef.current,
      setCode: (code: string) => {
        codeRef.current = code;
        if (strudelRef.current) {
          strudelRef.current.setCode(code);
          strudelRef.current.code = code;
        }
      },
      evaluate: async () => {
        if (strudelRef.current) {
          await strudelRef.current.evaluate();
        }
      },
      stop: () => {
        if (strudelRef.current) {
          strudelRef.current.stop();
        }
      },
      isPlaying: () => playing,
    }), [playing]);

    useEffect(() => {
      setMounted(true);
    }, []);

    // Handle resize
    useEffect(() => {
      if (!containerRef.current || !strudelRef.current) return;

      const triggerLayout = () => {
        if (strudelRef.current?.editor) {
          strudelRef.current.editor.requestMeasure();
        }
      };

      const resizeObserver = new ResizeObserver(triggerLayout);
      resizeObserver.observe(containerRef.current);

      window.addEventListener("resize", triggerLayout);

      return () => {
        resizeObserver.disconnect();
        window.removeEventListener("resize", triggerLayout);
      };
    }, [loading]);

    // Initialize Strudel
    useEffect(() => {
      if (!mounted || !containerRef.current) return;
      if (strudelRef.current) return;

      let isCleanedUp = false;

      const init = async () => {
        try {
          const { StrudelMirror } = await import("@strudel/codemirror");
          const { transpiler } = await import("@strudel/transpiler");
          const {
            getAudioContext,
            webaudioOutput,
            initAudioOnFirstClick,
            registerSynthSounds,
            samples,
          } = await import("@strudel/webaudio");
          const { evalScope, silence } = await import("@strudel/core");
          const { registerSoundfonts } = await import("@strudel/soundfonts");
          const { setTheme } = await import("@strudel/draw");

          if (isCleanedUp) return;
          if (containerRef.current) containerRef.current.innerHTML = "";

          const mirror = new (StrudelMirror as any)({
            defaultOutput: webaudioOutput,
            getTime: () => getAudioContext().currentTime,
            transpiler,
            root: containerRef.current,
            initialCode: codeRef.current,
            pattern: silence,
            drawTime: [-2, 2],
            autodraw: true,
            bgFill: false,
            prebake: async () => {
              initAudioOnFirstClick();

              await evalScope(
                import("@strudel/core"),
                import("@strudel/codemirror"),
                import("@strudel/webaudio"),
                import("@strudel/draw"),
                import("@strudel/mini"),
                import("@strudel/tonal"),
              );

              // Set theme with track-specific accent color
              setTheme({
                background: "transparent",
                foreground: trackColor.primary,
                caret: "#3b82f6",
                selection: `${trackColor.primary}26`,
                selectionMatch: `${trackColor.primary}14`,
                lineHighlight: `${trackColor.primary}08`,
                gutterBackground: "transparent",
                gutterForeground: "#9a9a9a",
              });

              // Load samples
              const ds = "https://raw.githubusercontent.com/felixroos/dough-samples/main";
              const tc = "https://raw.githubusercontent.com/tidalcycles/uzu-drumkit/main";
              const dirtSamples = "https://raw.githubusercontent.com/tidalcycles/Dirt-Samples/master/strudel.json";

              await Promise.all([
                registerSynthSounds(),
                registerSoundfonts(),
                samples(`${ds}/tidal-drum-machines.json`),
                samples(`${dirtSamples}?v=${Date.now()}`),
                samples(`${tc}/strudel.json`),
              ]);

              // Suppress noisy errors
              const webaudioMod = await import("@strudel/webaudio") as any;
              if (webaudioMod.setLogger) {
                webaudioMod.setLogger((msg: string) => {
                  if (msg.includes("duck target orbit") || msg.includes("not found")) {
                    return;
                  }
                });
              }
            },
            onToggle: (started: boolean) => {
              if (!isCleanedUp) {
                setPlaying(started);
                onToggle?.(started);
              }
            },
          });

          if (isCleanedUp) {
            mirror.stop?.();
            return;
          }

          strudelRef.current = mirror;

          // Configure editor
          if (mirror.setFontFamily) mirror.setFontFamily("'IBM Plex Mono', ui-monospace, monospace");
          if (mirror.setLineNumbersDisplayed) mirror.setLineNumbersDisplayed(true);
          if (mirror.setLineWrappingEnabled) mirror.setLineWrappingEnabled(true);
          if (mirror.reconfigureExtension) mirror.reconfigureExtension("isPatternHighlightingEnabled", true);
          if (mirror.reconfigureExtension) mirror.reconfigureExtension("isFlashEnabled", true);

          if (!isCleanedUp) setLoading(false);
        } catch (err) {
          console.error(`[TrackEditor ${trackId}] init error:`, err);
          onError?.(err instanceof Error ? err : new Error(String(err)));
          if (!isCleanedUp) setLoading(false);
        }
      };

      init();

      return () => {
        isCleanedUp = true;
        if (strudelRef.current) {
          strudelRef.current.stop?.();
          strudelRef.current = null;
        }
        onReadyCalledRef.current = false;
      };
    }, [mounted, trackId, trackColor.primary, onError, onToggle]);

    // Call onReady when loaded
    useEffect(() => {
      if (!loading && strudelRef.current && onReady && !onReadyCalledRef.current) {
        onReadyCalledRef.current = true;

        const handle: TrackEditorHandle = {
          getCode: () => strudelRef.current?.code || codeRef.current,
          setCode: (code: string) => {
            codeRef.current = code;
            if (strudelRef.current) {
              strudelRef.current.setCode(code);
              strudelRef.current.code = code;
            }
            onCodeChange?.(code);
          },
          evaluate: async () => {
            if (strudelRef.current) {
              await strudelRef.current.evaluate();
            }
          },
          stop: () => {
            if (strudelRef.current) {
              strudelRef.current.stop();
            }
          },
          isPlaying: () => playing,
        };

        onReady(handle);
      }
    }, [loading, onReady, playing, onCodeChange]);

    return (
      <div className="h-full w-full min-h-0 min-w-0 relative flex flex-col">
        {/* Loading state */}
        {(!mounted || loading) && (
          <div className="absolute inset-0 flex items-center justify-center z-10" style={{ background: trackColor.bg }}>
            <div className="text-dim text-sm flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full animate-pulse"
                style={{ background: trackColor.primary }}
              />
              loading...
            </div>
          </div>
        )}

        {/* Editor container */}
        <div
          ref={containerRef}
          className="flex-1 min-h-0 min-w-0 strudel-host"
          style={{
            visibility: loading ? "hidden" : "visible",
            background: trackColor.bg,
          }}
        />
      </div>
    );
  }
);

export default TrackEditor;
