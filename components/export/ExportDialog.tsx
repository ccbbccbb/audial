"use client";

import { useState, useCallback } from "react";
import { useMultiTrackStore } from "@/lib/store/useMultiTrackStore";
import { encodeWav, downloadBlob } from "@/lib/export/WavEncoder";
import { exportStrudelToMidi, downloadMidi } from "@/lib/export/MidiConverter";
import {
  serializeProject,
  downloadProject,
  loadProjectFromFile,
  deserializeProject,
  createEmptyProject,
  ProjectFile,
} from "@/lib/export/ProjectSerializer";

type ExportType = "project" | "midi" | "master" | "stems";

interface ExportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadProject?: (state: ReturnType<typeof deserializeProject>) => void;
}

export default function ExportDialog({
  isOpen,
  onClose,
  onLoadProject,
}: ExportDialogProps) {
  const [exportType, setExportType] = useState<ExportType>("project");
  const [projectName, setProjectName] = useState("My Project");
  const [durationBars, setDurationBars] = useState(8);
  const [isExporting, setIsExporting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const tracks = useMultiTrackStore((s) => s.tracks);
  const returns = useMultiTrackStore((s) => s.returns);
  const master = useMultiTrackStore((s) => s.master);
  const masterVolume = useMultiTrackStore((s) => s.masterVolume);

  const showMessage = useCallback((msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(null), 3000);
  }, []);

  // Export project file
  const handleExportProject = useCallback(() => {
    const state = {
      tracks,
      returns,
      master,
      masterVolume,
      activeMobileTrack: 1 as const,
    };

    const project = serializeProject(state, {
      name: projectName,
      author: "User",
    });

    downloadProject(project, `${projectName}.audial`);
    showMessage("Project exported successfully!");
    onClose();
  }, [tracks, returns, master, masterVolume, projectName, showMessage, onClose]);

  // Export MIDI
  const handleExportMidi = useCallback(() => {
    setIsExporting(true);
    try {
      const trackCodes = Object.values(tracks).map((track) => ({
        name: track.name,
        code: track.code,
      }));

      const midiBlob = exportStrudelToMidi(trackCodes, master.bpm, durationBars);
      downloadMidi(midiBlob, `${projectName}.mid`);
      showMessage("MIDI exported successfully!");
      onClose();
    } catch (error) {
      console.error("MIDI export failed:", error);
      showMessage("MIDI export failed. Check console for details.");
    } finally {
      setIsExporting(false);
    }
  }, [tracks, master.bpm, durationBars, projectName, showMessage, onClose]);

  // Load project from file
  const handleLoadProject = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      try {
        const project = await loadProjectFromFile(file);
        if (project) {
          const state = deserializeProject(project);
          if (state && onLoadProject) {
            onLoadProject(state);
            showMessage("Project loaded successfully!");
            onClose();
          } else {
            showMessage("Failed to parse project file.");
          }
        } else {
          showMessage("Invalid project file.");
        }
      } catch (error) {
        console.error("Failed to load project:", error);
        showMessage("Failed to load project file.");
      }
    },
    [onLoadProject, showMessage, onClose]
  );

  // New project
  const handleNewProject = useCallback(() => {
    if (onLoadProject) {
      const emptyProject = createEmptyProject(projectName);
      const state = deserializeProject(emptyProject);
      if (state) {
        onLoadProject(state);
        showMessage("New project created!");
        onClose();
      }
    }
  }, [projectName, onLoadProject, showMessage, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div
        className="w-full max-w-md rounded-lg border overflow-hidden"
        style={{ background: "var(--surface-alt)", borderColor: "var(--border)" }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-4 py-3 border-b"
          style={{ borderColor: "var(--border)" }}
        >
          <span className="text-sm font-medium" style={{ color: "var(--text)" }}>
            Export / Import
          </span>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-white/10"
            style={{ color: "var(--text-alt)" }}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Message */}
        {message && (
          <div
            className="px-4 py-2 text-xs text-center"
            style={{ background: "var(--accent)", color: "white" }}
          >
            {message}
          </div>
        )}

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Project name */}
          <div>
            <label className="block text-xs mb-1" style={{ color: "var(--text-alt)" }}>
              Project Name
            </label>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded border bg-transparent"
              style={{ borderColor: "var(--border)", color: "var(--text)" }}
            />
          </div>

          {/* Export type selector */}
          <div>
            <label className="block text-xs mb-1" style={{ color: "var(--text-alt)" }}>
              Export Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: "project", label: "Project", icon: "📁", desc: "Full session file" },
                { id: "midi", label: "MIDI", icon: "🎹", desc: "Note patterns" },
              ].map((type) => (
                <button
                  key={type.id}
                  onClick={() => setExportType(type.id as ExportType)}
                  className={`p-3 rounded border text-left transition-colors ${
                    exportType === type.id ? "border-current" : ""
                  }`}
                  style={{
                    borderColor:
                      exportType === type.id ? "var(--accent)" : "var(--border)",
                    background:
                      exportType === type.id ? "rgba(255,0,89,0.1)" : "transparent",
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{type.icon}</span>
                    <div>
                      <div className="text-sm font-medium" style={{ color: "var(--text)" }}>
                        {type.label}
                      </div>
                      <div className="text-[10px]" style={{ color: "var(--text-alt)" }}>
                        {type.desc}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* MIDI-specific options */}
          {exportType === "midi" && (
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-alt)" }}>
                Duration (bars)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={1}
                  max={64}
                  value={durationBars}
                  onChange={(e) => setDurationBars(parseInt(e.target.value))}
                  className="flex-1"
                  style={{ accentColor: "var(--accent)" }}
                />
                <span className="text-sm w-8 text-center" style={{ color: "var(--text)" }}>
                  {durationBars}
                </span>
              </div>
            </div>
          )}

          {/* Export button */}
          <button
            onClick={exportType === "project" ? handleExportProject : handleExportMidi}
            disabled={isExporting}
            className="w-full px-4 py-2 text-sm font-medium rounded transition-colors disabled:opacity-50"
            style={{ background: "var(--accent)", color: "white" }}
          >
            {isExporting ? "Exporting..." : `Export ${exportType === "project" ? "Project" : "MIDI"}`}
          </button>

          {/* Divider */}
          <div className="relative py-2">
            <div
              className="absolute inset-0 flex items-center"
              style={{ top: "50%" }}
            >
              <div className="w-full border-t" style={{ borderColor: "var(--border)" }} />
            </div>
            <div className="relative flex justify-center">
              <span
                className="px-2 text-xs"
                style={{ background: "var(--surface-alt)", color: "var(--text-alt)" }}
              >
                or
              </span>
            </div>
          </div>

          {/* Import section */}
          <div className="space-y-2">
            <label
              className="block w-full px-4 py-2 text-sm font-medium text-center rounded border cursor-pointer transition-colors hover:bg-white/5"
              style={{ borderColor: "var(--border)", color: "var(--text)" }}
            >
              <input
                type="file"
                accept=".audial,.json"
                onChange={handleLoadProject}
                className="hidden"
              />
              Load Project File
            </label>

            <button
              onClick={handleNewProject}
              className="w-full px-4 py-2 text-sm font-medium rounded border transition-colors hover:bg-white/5"
              style={{ borderColor: "var(--border)", color: "var(--text-alt)" }}
            >
              New Empty Project
            </button>
          </div>

          {/* Info */}
          <div className="text-[10px] text-center" style={{ color: "var(--text-alt)" }}>
            Project files (.audial) contain all tracks, effects, and settings.
            <br />
            MIDI files contain note data only.
          </div>
        </div>
      </div>
    </div>
  );
}
