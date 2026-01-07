"use client";

// Settings types - kept minimal for compatibility
export interface Settings {
  // Empty for now - no API keys needed
}

export function loadSettings(): Settings {
  return {};
}

export function saveSettings(_settings: Settings): void {
  // No-op
}

// SettingsModal is no longer needed - using Claude Code CLI directly
export default function SettingsModal() {
  return null;
}
