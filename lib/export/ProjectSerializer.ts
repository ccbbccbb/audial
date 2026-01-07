/**
 * Project Serializer - Save and load full DAW projects
 */

import type { EffectInstance } from '@/lib/effects/EffectDefinitions';
import type { DAWState, ReturnId, TrackId } from '@/lib/engine/types';

export const PROJECT_VERSION = 2;
export const PROJECT_EXTENSION = '.audial';
export const PROJECT_MIME_TYPE = 'application/json';

export interface ProjectMetadata {
  name: string;
  description: string;
  author: string;
  createdAt: number;
  updatedAt: number;
  version: number;
  tags: string[];
}

export interface ProjectTrack {
  id: TrackId;
  name: string;
  code: string;
  volume: number;
  pan: number;
  isMuted: boolean;
  isSolo: boolean;
  isCollapsed: boolean;
  tempoRatio: number;
  sendLevels: Record<ReturnId, number>;
}

export interface ProjectReturn {
  id: ReturnId;
  name: string;
  volume: number;
  isMuted: boolean;
  isBypassed: boolean;
  isLocked: boolean;
  effects: EffectInstance[];
}

export interface ProjectMaster {
  bpm: number;
  volume: number;
}

export interface ProjectFile {
  metadata: ProjectMetadata;
  tracks: ProjectTrack[];
  returns: ProjectReturn[];
  master: ProjectMaster;
  projectVersion: number;
}

/**
 * Serialize DAW state to project file format
 */
export function serializeProject(
  state: DAWState,
  metadata: Partial<ProjectMetadata> = {}
): ProjectFile {
  const now = Date.now();

  return {
    projectVersion: PROJECT_VERSION,
    metadata: {
      name: metadata.name || 'Untitled Project',
      description: metadata.description || '',
      author: metadata.author || 'Unknown',
      createdAt: metadata.createdAt || now,
      updatedAt: now,
      version: metadata.version || 1,
      tags: metadata.tags || [],
    },
    tracks: Object.values(state.tracks).map((track) => ({
      id: track.id,
      name: track.name,
      code: track.code,
      volume: track.volume,
      pan: track.pan,
      isMuted: track.isMuted,
      isSolo: track.isSolo,
      isCollapsed: track.isCollapsed,
      tempoRatio: track.tempoRatio,
      sendLevels: track.sendLevels,
    })),
    returns: Object.values(state.returns).map((ret) => ({
      id: ret.id,
      name: ret.name,
      volume: ret.volume,
      isMuted: ret.isMuted,
      isBypassed: ret.isBypassed,
      isLocked: ret.isLocked,
      effects: ret.effects,
    })),
    master: {
      bpm: state.master.bpm,
      volume: state.masterVolume,
    },
  };
}

/**
 * Deserialize project file to DAW state
 */
export function deserializeProject(project: ProjectFile): DAWState | null {
  try {
    // Validate version
    if (project.projectVersion > PROJECT_VERSION) {
      console.warn('Project file is from a newer version. Some features may not work.');
    }

    // Build tracks record
    const tracks: DAWState['tracks'] = {} as DAWState['tracks'];
    for (const track of project.tracks) {
      tracks[track.id] = {
        id: track.id,
        name: track.name,
        code: track.code,
        volume: track.volume,
        pan: track.pan,
        isMuted: track.isMuted,
        isSolo: track.isSolo,
        isCollapsed: track.isCollapsed,
        isPlaying: false, // Always start stopped
        tempoRatio: track.tempoRatio as 0.5 | 1 | 2,
        sendLevels: track.sendLevels,
      };
    }

    // Build returns record
    const returns: DAWState['returns'] = {} as DAWState['returns'];
    for (const ret of project.returns) {
      returns[ret.id] = {
        id: ret.id,
        name: ret.name,
        volume: ret.volume,
        isMuted: ret.isMuted,
        isBypassed: ret.isBypassed,
        isLocked: ret.isLocked,
        effectType: 'custom', // Could be inferred from effects
        effectParams: {},
        effects: ret.effects || [],
      };
    }

    return {
      tracks,
      returns,
      master: {
        bpm: project.master.bpm,
        isRunning: false,
        currentBeat: 0,
        currentBar: 0,
      },
      masterVolume: project.master.volume,
      activeMobileTrack: 1,
    };
  } catch (error) {
    console.error('Failed to deserialize project:', error);
    return null;
  }
}

/**
 * Create project file blob for download
 */
export function createProjectBlob(project: ProjectFile): Blob {
  const json = JSON.stringify(project, null, 2);
  return new Blob([json], { type: PROJECT_MIME_TYPE });
}

/**
 * Download project as file
 */
export function downloadProject(project: ProjectFile, filename?: string): void {
  const blob = createProjectBlob(project);
  const name = filename || `${project.metadata.name}${PROJECT_EXTENSION}`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Load project from file
 */
export async function loadProjectFromFile(file: File): Promise<ProjectFile | null> {
  try {
    const text = await file.text();
    const project = JSON.parse(text) as ProjectFile;

    // Basic validation
    if (!project.projectVersion || !project.tracks || !project.master) {
      throw new Error('Invalid project file format');
    }

    return project;
  } catch (error) {
    console.error('Failed to load project file:', error);
    return null;
  }
}

/**
 * Validate project file structure
 */
export function validateProject(project: unknown): project is ProjectFile {
  if (!project || typeof project !== 'object') return false;

  const p = project as Record<string, unknown>;

  if (typeof p.projectVersion !== 'number') return false;
  if (!p.metadata || typeof p.metadata !== 'object') return false;
  if (!Array.isArray(p.tracks)) return false;
  if (!Array.isArray(p.returns)) return false;
  if (!p.master || typeof p.master !== 'object') return false;

  return true;
}

/**
 * Migrate project from older version
 */
export function migrateProject(project: ProjectFile): ProjectFile {
  const currentVersion = project.projectVersion || 1;

  if (currentVersion < 2) {
    // Migration from v1 to v2: Add effects array to returns
    project.returns = project.returns.map((ret) => ({
      ...ret,
      effects: ret.effects || [],
    }));
    project.projectVersion = 2;
  }

  return project;
}

/**
 * Create empty project
 */
export function createEmptyProject(name: string = 'Untitled'): ProjectFile {
  const now = Date.now();

  return {
    projectVersion: PROJECT_VERSION,
    metadata: {
      name,
      description: '',
      author: 'User',
      createdAt: now,
      updatedAt: now,
      version: 1,
      tags: [],
    },
    tracks: [1, 2, 3, 4].map((id) => ({
      id: id as TrackId,
      name: `Track ${id}`,
      code: `setcpm(120)\n\n// Pattern here\n$: s("bd sd").gain(0.5)\n`,
      volume: 0.8,
      pan: 0,
      isMuted: false,
      isSolo: false,
      isCollapsed: false,
      tempoRatio: 1,
      sendLevels: { A: 0, B: 0, C: 0, D: 0 },
    })),
    returns: (['A', 'B', 'C', 'D'] as ReturnId[]).map((id) => ({
      id,
      name: id === 'A' ? 'Reverb' : id === 'B' ? 'Delay' : id === 'C' ? 'Filter' : 'Custom',
      volume: 0.8,
      isMuted: false,
      isBypassed: false,
      isLocked: id === 'A' || id === 'B',
      effects: [],
    })),
    master: {
      bpm: 120,
      volume: 0.8,
    },
  };
}
