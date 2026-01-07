"use client";

import { useState, useEffect, useCallback } from "react";

interface GenerationMetadata {
  id: string;
  filename: string;
  prompt: string;
  createdAt: number;
  updatedAt: number;
  starred: boolean;
  isLiveEditing: boolean;
}

interface FileBrowserProps {
  onSelectFile: (code: string, metadata: GenerationMetadata) => void;
  onSetLiveEditing: (id: string | null) => void;
  currentLiveEditingId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

type FilterMode = "all" | "starred" | "history";

export default function FileBrowser({
  onSelectFile,
  onSetLiveEditing,
  currentLiveEditingId,
  isOpen,
  onClose,
}: FileBrowserProps) {
  const [files, setFiles] = useState<GenerationMetadata[]>([]);
  const [filter, setFilter] = useState<FilterMode>("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load files from API
  const loadFiles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/generations");
      if (!res.ok) throw new Error("Failed to load files");
      const data = await res.json();
      setFiles(data.files || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadFiles();
    }
  }, [isOpen, loadFiles]);

  // Toggle star status
  const toggleStar = async (id: string, currentStarred: boolean) => {
    try {
      const res = await fetch("/api/generations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, starred: !currentStarred }),
      });
      if (!res.ok) throw new Error("Failed to update");
      await loadFiles();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update");
    }
  };

  // Toggle live editing
  const toggleLiveEditing = async (id: string, currentlyEditing: boolean) => {
    const newValue = currentlyEditing ? null : id;
    try {
      const res = await fetch("/api/generations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isLiveEditing: !currentlyEditing }),
      });
      if (!res.ok) throw new Error("Failed to update");
      onSetLiveEditing(newValue);
      await loadFiles();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update");
    }
  };

  // Load file content and select it
  const selectFile = async (file: GenerationMetadata) => {
    try {
      const res = await fetch(`/api/generations?id=${file.id}&content=true`);
      if (!res.ok) throw new Error("Failed to load file");
      const data = await res.json();
      onSelectFile(data.code, file);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load file");
    }
  };

  // Filter files based on current filter mode
  const filteredFiles = files.filter((f) => {
    if (filter === "starred") return f.starred;
    if (filter === "history") return !f.starred;
    return true;
  });

  // Format date for display
  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />

      {/* Sidebar */}
      <div
        className="relative w-80 max-w-[85vw] h-full flex flex-col"
        style={{
          background: "var(--surface)",
          borderRight: "1px solid var(--border)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between p-4"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <h2
            className="text-lg font-semibold"
            style={{ color: "var(--text-alt)" }}
          >
            Saved Generations
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg transition-all hover:bg-gray-100"
            style={{ color: "var(--text-alt)" }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Filter tabs */}
        <div
          className="flex gap-1 p-2"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          {(["all", "starred", "history"] as FilterMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => setFilter(mode)}
              className="flex-1 px-3 py-1.5 text-sm rounded-md transition-all"
              style={{
                background: filter === mode ? "var(--accent)" : "transparent",
                color: filter === mode ? "#fff" : "var(--text-alt)",
              }}
            >
              {mode === "starred" && "★ "}
              {mode.charAt(0).toUpperCase() + mode.slice(1)}
            </button>
          ))}
        </div>

        {/* File list */}
        <div className="flex-1 overflow-y-auto p-2">
          {loading && (
            <div
              className="text-center py-8 text-sm"
              style={{ color: "var(--text-alt)", opacity: 0.6 }}
            >
              Loading...
            </div>
          )}

          {error && (
            <div
              className="text-center py-8 text-sm"
              style={{ color: "#ef4444" }}
            >
              {error}
            </div>
          )}

          {!loading && !error && filteredFiles.length === 0 && (
            <div
              className="text-center py-8 text-sm"
              style={{ color: "var(--text-alt)", opacity: 0.6 }}
            >
              {filter === "starred"
                ? "No starred files yet"
                : filter === "history"
                ? "No past generations"
                : "No saved generations"}
            </div>
          )}

          {filteredFiles.map((file) => (
            <div
              key={file.id}
              className="mb-2 p-3 rounded-lg transition-all cursor-pointer hover:bg-gray-50"
              style={{
                background: file.isLiveEditing
                  ? "rgba(255, 0, 89, 0.1)"
                  : "var(--bg)",
                border: file.isLiveEditing
                  ? "1px solid var(--accent)"
                  : "1px solid var(--border)",
              }}
              onClick={() => selectFile(file)}
            >
              {/* File info */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div
                    className="text-sm font-medium truncate"
                    style={{ color: "var(--text-alt)" }}
                  >
                    {file.prompt || file.filename}
                  </div>
                  <div
                    className="text-xs mt-1"
                    style={{ color: "var(--text-alt)", opacity: 0.6 }}
                  >
                    {formatDate(file.createdAt)}
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-1">
                  {/* Live editing toggle */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleLiveEditing(file.id, file.isLiveEditing);
                    }}
                    className="p-1.5 rounded transition-all"
                    style={{
                      color: file.isLiveEditing
                        ? "var(--accent)"
                        : "var(--text-alt)",
                      opacity: file.isLiveEditing ? 1 : 0.4,
                    }}
                    title={
                      file.isLiveEditing
                        ? "Stop live editing"
                        : "Start live editing with Claude Code"
                    }
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill={file.isLiveEditing ? "currentColor" : "none"}
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                    </svg>
                  </button>

                  {/* Star toggle */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleStar(file.id, file.starred);
                    }}
                    className="p-1.5 rounded transition-all"
                    style={{
                      color: file.starred ? "#FFD700" : "var(--text-alt)",
                      opacity: file.starred ? 1 : 0.4,
                    }}
                    title={file.starred ? "Remove star" : "Add star"}
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill={file.starred ? "currentColor" : "none"}
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Live editing indicator */}
              {file.isLiveEditing && (
                <div
                  className="mt-2 text-xs flex items-center gap-1"
                  style={{ color: "var(--accent)" }}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full animate-pulse"
                    style={{ background: "var(--accent)" }}
                  />
                  Live editing with Claude Code
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer with count */}
        <div
          className="p-3 text-xs text-center"
          style={{
            borderTop: "1px solid var(--border)",
            color: "var(--text-alt)",
            opacity: 0.6,
          }}
        >
          {files.length} generation{files.length !== 1 ? "s" : ""} saved
        </div>
      </div>
    </div>
  );
}
