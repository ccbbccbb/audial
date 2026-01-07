/**
 * Effect Definitions for Strudel effects
 *
 * Each effect has:
 * - id: Unique identifier
 * - name: Display name
 * - category: Grouping for UI
 * - description: Brief explanation
 * - params: Parameter definitions with min/max/default
 * - toStrudel: Function to generate Strudel code
 */

export type EffectCategory = 'filter' | 'dynamics' | 'modulation' | 'time' | 'distortion' | 'utility';

export interface EffectParam {
  id: string;
  name: string;
  min: number;
  max: number;
  default: number;
  step: number;
  unit?: string;
}

export interface EffectDefinition {
  id: string;
  name: string;
  category: EffectCategory;
  description: string;
  params: EffectParam[];
  toStrudel: (values: Record<string, number>) => string;
}

export interface EffectInstance {
  id: string; // Unique instance ID
  effectId: string; // Reference to EffectDefinition
  values: Record<string, number>;
  bypassed: boolean;
}

// Filter Effects
export const lowpassFilter: EffectDefinition = {
  id: 'lpf',
  name: 'Low Pass',
  category: 'filter',
  description: 'Cuts frequencies above the cutoff',
  params: [
    { id: 'cutoff', name: 'Cutoff', min: 100, max: 10000, default: 2000, step: 10, unit: 'Hz' },
    { id: 'resonance', name: 'Resonance', min: 0, max: 50, default: 0, step: 1, unit: 'Q' },
  ],
  toStrudel: (values) => `.lpf(${values.cutoff}${values.resonance > 0 ? `, ${values.resonance}` : ''})`,
};

export const highpassFilter: EffectDefinition = {
  id: 'hpf',
  name: 'High Pass',
  category: 'filter',
  description: 'Cuts frequencies below the cutoff',
  params: [
    { id: 'cutoff', name: 'Cutoff', min: 20, max: 5000, default: 200, step: 10, unit: 'Hz' },
    { id: 'resonance', name: 'Resonance', min: 0, max: 50, default: 0, step: 1, unit: 'Q' },
  ],
  toStrudel: (values) => `.hpf(${values.cutoff}${values.resonance > 0 ? `, ${values.resonance}` : ''})`,
};

export const bandpassFilter: EffectDefinition = {
  id: 'bpf',
  name: 'Band Pass',
  category: 'filter',
  description: 'Passes frequencies around the cutoff',
  params: [
    { id: 'cutoff', name: 'Center', min: 100, max: 8000, default: 1000, step: 10, unit: 'Hz' },
    { id: 'resonance', name: 'Width', min: 0.1, max: 20, default: 1, step: 0.1, unit: 'Q' },
  ],
  toStrudel: (values) => `.bpf(${values.cutoff}, ${values.resonance})`,
};

// Dynamics Effects
export const compressor: EffectDefinition = {
  id: 'compress',
  name: 'Compressor',
  category: 'dynamics',
  description: 'Reduces dynamic range',
  params: [
    { id: 'threshold', name: 'Threshold', min: -60, max: 0, default: -20, step: 1, unit: 'dB' },
    { id: 'ratio', name: 'Ratio', min: 1, max: 20, default: 4, step: 0.5, unit: ':1' },
    { id: 'attack', name: 'Attack', min: 0.001, max: 0.5, default: 0.01, step: 0.001, unit: 's' },
    { id: 'release', name: 'Release', min: 0.01, max: 1, default: 0.1, step: 0.01, unit: 's' },
  ],
  toStrudel: (values) => `.compress(${values.threshold}, ${values.ratio}, ${values.attack}, ${values.release})`,
};

export const limiter: EffectDefinition = {
  id: 'limit',
  name: 'Limiter',
  category: 'dynamics',
  description: 'Prevents clipping above threshold',
  params: [
    { id: 'threshold', name: 'Ceiling', min: -20, max: 0, default: -1, step: 0.5, unit: 'dB' },
  ],
  toStrudel: (values) => `.limit(${values.threshold})`,
};

// Modulation Effects
export const vibrato: EffectDefinition = {
  id: 'vibrato',
  name: 'Vibrato',
  category: 'modulation',
  description: 'Pitch modulation',
  params: [
    { id: 'rate', name: 'Rate', min: 0.1, max: 20, default: 5, step: 0.1, unit: 'Hz' },
    { id: 'depth', name: 'Depth', min: 0, max: 1, default: 0.5, step: 0.01 },
  ],
  toStrudel: (values) => `.vibrato(${values.rate}, ${values.depth})`,
};

export const tremolo: EffectDefinition = {
  id: 'tremolo',
  name: 'Tremolo',
  category: 'modulation',
  description: 'Volume modulation',
  params: [
    { id: 'rate', name: 'Rate', min: 0.1, max: 20, default: 4, step: 0.1, unit: 'Hz' },
    { id: 'depth', name: 'Depth', min: 0, max: 1, default: 0.5, step: 0.01 },
  ],
  toStrudel: (values) => `.tremolo(${values.rate}, ${values.depth})`,
};

export const chorus: EffectDefinition = {
  id: 'chorus',
  name: 'Chorus',
  category: 'modulation',
  description: 'Adds multiple detuned copies',
  params: [
    { id: 'rate', name: 'Rate', min: 0.1, max: 10, default: 1.5, step: 0.1, unit: 'Hz' },
    { id: 'depth', name: 'Depth', min: 0, max: 1, default: 0.5, step: 0.01 },
    { id: 'delay', name: 'Delay', min: 0.001, max: 0.05, default: 0.02, step: 0.001, unit: 's' },
  ],
  toStrudel: (values) => `.chorus(${values.rate}, ${values.depth}, ${values.delay})`,
};

export const phaser: EffectDefinition = {
  id: 'phaser',
  name: 'Phaser',
  category: 'modulation',
  description: 'Phase shifting effect',
  params: [
    { id: 'rate', name: 'Rate', min: 0.1, max: 10, default: 0.5, step: 0.1, unit: 'Hz' },
    { id: 'depth', name: 'Depth', min: 0, max: 1, default: 0.8, step: 0.01 },
    { id: 'centerFreq', name: 'Center', min: 200, max: 4000, default: 1000, step: 10, unit: 'Hz' },
  ],
  toStrudel: (values) => `.phaser(${values.rate}, ${values.depth}, ${values.centerFreq})`,
};

// Time Effects
export const delay: EffectDefinition = {
  id: 'delay',
  name: 'Delay',
  category: 'time',
  description: 'Echo effect',
  params: [
    { id: 'time', name: 'Time', min: 0.01, max: 2, default: 0.25, step: 0.01, unit: 's' },
    { id: 'feedback', name: 'Feedback', min: 0, max: 0.95, default: 0.5, step: 0.01 },
    { id: 'mix', name: 'Mix', min: 0, max: 1, default: 0.5, step: 0.01 },
  ],
  toStrudel: (values) => `.delay(${values.time}, ${values.feedback}, ${values.mix})`,
};

export const reverb: EffectDefinition = {
  id: 'room',
  name: 'Reverb',
  category: 'time',
  description: 'Room simulation',
  params: [
    { id: 'size', name: 'Size', min: 0, max: 1, default: 0.6, step: 0.01 },
    { id: 'mix', name: 'Mix', min: 0, max: 1, default: 0.5, step: 0.01 },
  ],
  toStrudel: (values) => `.room(${values.size}).roomsize(${values.mix})`,
};

// Distortion Effects
export const distortion: EffectDefinition = {
  id: 'distort',
  name: 'Distortion',
  category: 'distortion',
  description: 'Harmonic distortion',
  params: [
    { id: 'amount', name: 'Amount', min: 0, max: 10, default: 2, step: 0.1 },
  ],
  toStrudel: (values) => `.distort(${values.amount})`,
};

export const bitcrusher: EffectDefinition = {
  id: 'crush',
  name: 'Bit Crusher',
  category: 'distortion',
  description: 'Reduces bit depth',
  params: [
    { id: 'bits', name: 'Bits', min: 1, max: 16, default: 8, step: 1 },
  ],
  toStrudel: (values) => `.crush(${values.bits})`,
};

// Utility Effects
export const gain: EffectDefinition = {
  id: 'gain',
  name: 'Gain',
  category: 'utility',
  description: 'Volume adjustment',
  params: [
    { id: 'level', name: 'Level', min: 0, max: 2, default: 1, step: 0.01 },
  ],
  toStrudel: (values) => `.gain(${values.level})`,
};

export const pan: EffectDefinition = {
  id: 'pan',
  name: 'Pan',
  category: 'utility',
  description: 'Stereo positioning',
  params: [
    { id: 'position', name: 'Position', min: -1, max: 1, default: 0, step: 0.01 },
  ],
  toStrudel: (values) => `.pan(${values.position})`,
};

// All effects registry
export const effectDefinitions: Record<string, EffectDefinition> = {
  lpf: lowpassFilter,
  hpf: highpassFilter,
  bpf: bandpassFilter,
  compress: compressor,
  limit: limiter,
  vibrato,
  tremolo,
  chorus,
  phaser,
  delay,
  room: reverb,
  distort: distortion,
  crush: bitcrusher,
  gain,
  pan,
};

// Effects grouped by category
export const effectsByCategory: Record<EffectCategory, EffectDefinition[]> = {
  filter: [lowpassFilter, highpassFilter, bandpassFilter],
  dynamics: [compressor, limiter],
  modulation: [vibrato, tremolo, chorus, phaser],
  time: [delay, reverb],
  distortion: [distortion, bitcrusher],
  utility: [gain, pan],
};

// Category display names and colors
export const categoryInfo: Record<EffectCategory, { name: string; color: string }> = {
  filter: { name: 'Filter', color: '#3B82F6' },
  dynamics: { name: 'Dynamics', color: '#10B981' },
  modulation: { name: 'Modulation', color: '#8B5CF6' },
  time: { name: 'Time', color: '#F59E0B' },
  distortion: { name: 'Distortion', color: '#EF4444' },
  utility: { name: 'Utility', color: '#6B7280' },
};

// Helper to create a new effect instance
export function createEffectInstance(effectId: string): EffectInstance | null {
  const definition = effectDefinitions[effectId];
  if (!definition) return null;

  const values: Record<string, number> = {};
  for (const param of definition.params) {
    values[param.id] = param.default;
  }

  return {
    id: `${effectId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    effectId,
    values,
    bypassed: false,
  };
}

// Generate Strudel code from an effect instance
export function instanceToStrudel(instance: EffectInstance): string {
  if (instance.bypassed) return '';
  const definition = effectDefinitions[instance.effectId];
  if (!definition) return '';
  return definition.toStrudel(instance.values);
}
