/**
 * Preset Schema - Defines the structure of Strudel presets
 */

export type PresetCategory =
  | 'synth'
  | 'bass'
  | 'lead'
  | 'pad'
  | 'arp'
  | 'drums'
  | 'perc'
  | 'fx'
  | 'ambient'
  | 'melodic';

export interface PresetParam {
  id: string;
  name: string;
  type: 'number' | 'string' | 'select';
  default: number | string;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
  description?: string;
}

export interface Preset {
  id: string;
  name: string;
  category: PresetCategory;
  tags: string[];
  description: string;
  author: string;
  version: number;
  createdAt: number;
  updatedAt: number;
  strudelCode: string;
  params: PresetParam[];
  defaultValues: Record<string, number | string>;
  preview?: string; // Short audio preview URL
}

// Category display info
export const categoryInfo: Record<PresetCategory, { name: string; color: string; icon: string }> = {
  synth: { name: 'Synth', color: '#8B5CF6', icon: '🎹' },
  bass: { name: 'Bass', color: '#EF4444', icon: '🔊' },
  lead: { name: 'Lead', color: '#F59E0B', icon: '🎸' },
  pad: { name: 'Pad', color: '#10B981', icon: '🌊' },
  arp: { name: 'Arp', color: '#3B82F6', icon: '🔄' },
  drums: { name: 'Drums', color: '#EC4899', icon: '🥁' },
  perc: { name: 'Perc', color: '#F97316', icon: '🪘' },
  fx: { name: 'FX', color: '#6366F1', icon: '✨' },
  ambient: { name: 'Ambient', color: '#06B6D4', icon: '🌙' },
  melodic: { name: 'Melodic', color: '#84CC16', icon: '🎵' },
};

// Generate unique preset ID
export function generatePresetId(): string {
  return `preset-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// Validate preset structure
export function validatePreset(preset: unknown): preset is Preset {
  if (!preset || typeof preset !== 'object') return false;

  const p = preset as Record<string, unknown>;

  // Required fields
  if (typeof p.id !== 'string' || !p.id) return false;
  if (typeof p.name !== 'string' || !p.name) return false;
  if (typeof p.category !== 'string' || !(p.category in categoryInfo)) return false;
  if (!Array.isArray(p.tags)) return false;
  if (typeof p.strudelCode !== 'string' || !p.strudelCode) return false;

  return true;
}

// Create preset from partial data
export function createPreset(
  data: Partial<Preset> & { name: string; strudelCode: string }
): Preset {
  const now = Date.now();
  return {
    id: data.id || generatePresetId(),
    name: data.name,
    category: data.category || 'synth',
    tags: data.tags || [],
    description: data.description || '',
    author: data.author || 'User',
    version: data.version || 1,
    createdAt: data.createdAt || now,
    updatedAt: data.updatedAt || now,
    strudelCode: data.strudelCode,
    params: data.params || [],
    defaultValues: data.defaultValues || {},
    preview: data.preview,
  };
}

// Apply parameter values to preset code
export function applyPresetParams(preset: Preset, values: Record<string, number | string>): string {
  let code = preset.strudelCode;

  // Replace placeholders with values
  for (const param of preset.params) {
    const value = values[param.id] ?? preset.defaultValues[param.id] ?? param.default;
    const placeholder = `$${param.id.toUpperCase()}`;
    code = code.replace(
      new RegExp(placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'),
      String(value)
    );
  }

  return code;
}

// Clone preset with new ID
export function clonePreset(preset: Preset, newName?: string): Preset {
  const now = Date.now();
  return {
    ...preset,
    id: generatePresetId(),
    name: newName || `${preset.name} (Copy)`,
    author: 'User',
    createdAt: now,
    updatedAt: now,
    version: 1,
  };
}

// Search presets by query
export function searchPresets(presets: Preset[], query: string): Preset[] {
  const lowerQuery = query.toLowerCase();
  return presets.filter(
    (p) =>
      p.name.toLowerCase().includes(lowerQuery) ||
      p.description.toLowerCase().includes(lowerQuery) ||
      p.tags.some((t) => t.toLowerCase().includes(lowerQuery)) ||
      p.category.toLowerCase().includes(lowerQuery)
  );
}

// Filter presets by category
export function filterByCategory(presets: Preset[], category: PresetCategory | 'all'): Preset[] {
  if (category === 'all') return presets;
  return presets.filter((p) => p.category === category);
}

// Sort presets
export type PresetSortOption = 'name' | 'date' | 'category';

export function sortPresets(presets: Preset[], sortBy: PresetSortOption): Preset[] {
  return [...presets].sort((a, b) => {
    switch (sortBy) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'date':
        return b.updatedAt - a.updatedAt;
      case 'category':
        return a.category.localeCompare(b.category);
      default:
        return 0;
    }
  });
}
