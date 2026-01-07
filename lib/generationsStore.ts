// Types for the generations storage system
export interface GenerationMetadata {
  id: string;
  filename: string;
  prompt: string;
  createdAt: number;
  updatedAt: number;
  starred: boolean;
  isLiveEditing: boolean;
}

export interface GenerationsIndex {
  files: GenerationMetadata[];
  version: number;
}

// Generate a unique ID for new files
export function generateId(): string {
  return `gen_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Generate a filename from prompt or timestamp
export function generateFilename(prompt: string, id: string): string {
  // Create a slug from the prompt (first 30 chars, sanitized)
  const slug = prompt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 30);

  const timestamp = new Date().toISOString().slice(0, 10);
  return slug ? `${timestamp}-${slug}.js` : `${timestamp}-${id.slice(4, 12)}.js`;
}

// Client-side functions for localStorage fallback (when API not available)
const STORAGE_KEY = 'audial-generations-index';

export function loadGenerationsFromStorage(): GenerationsIndex {
  if (typeof window === 'undefined') {
    return { files: [], version: 1 };
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    // Ignore parse errors
  }

  return { files: [], version: 1 };
}

export function saveGenerationsToStorage(index: GenerationsIndex): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(index));
  } catch {
    // Ignore storage errors
  }
}

// Get the currently live-editing file (if any)
export function getLiveEditingFile(index: GenerationsIndex): GenerationMetadata | null {
  return index.files.find((f) => f.isLiveEditing) || null;
}

// Set a file as live-editing (and unset others)
export function setLiveEditingFile(index: GenerationsIndex, id: string | null): GenerationsIndex {
  return {
    ...index,
    files: index.files.map((f) => ({
      ...f,
      isLiveEditing: f.id === id,
    })),
  };
}
