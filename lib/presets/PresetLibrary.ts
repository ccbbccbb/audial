/**
 * Preset Library - Manages and provides access to presets
 */

import { createPreset, type Preset, type PresetCategory } from './PresetSchema';

// Built-in Synth Presets
const synthPresets: Preset[] = [
  createPreset({
    name: 'Classic Saw',
    category: 'synth',
    tags: ['saw', 'analog', 'classic'],
    description: 'Classic detuned sawtooth with filter',
    author: 'Audial',
    strudelCode: `note("$PATTERN")
  .s("supersaw")
  .cutoff($CUTOFF)
  .resonance($RES)
  .attack($ATK)
  .decay(0.2)
  .sustain(0.5)
  .release($REL)
  .gain($GAIN)`,
    params: [
      { id: 'pattern', name: 'Pattern', type: 'string', default: 'c3 eb3 g3 bb3' },
      { id: 'cutoff', name: 'Cutoff', type: 'number', default: 2000, min: 100, max: 10000 },
      { id: 'res', name: 'Resonance', type: 'number', default: 5, min: 0, max: 30 },
      { id: 'atk', name: 'Attack', type: 'number', default: 0.01, min: 0.001, max: 1, step: 0.01 },
      { id: 'rel', name: 'Release', type: 'number', default: 0.3, min: 0.01, max: 2, step: 0.01 },
      { id: 'gain', name: 'Gain', type: 'number', default: 0.6, min: 0, max: 1, step: 0.05 },
    ],
    defaultValues: {
      pattern: 'c3 eb3 g3 bb3',
      cutoff: 2000,
      res: 5,
      atk: 0.01,
      rel: 0.3,
      gain: 0.6,
    },
  }),
  createPreset({
    name: 'Square Lead',
    category: 'lead',
    tags: ['square', 'lead', '8bit'],
    description: 'Punchy square wave lead',
    author: 'Audial',
    strudelCode: `note("$PATTERN")
  .s("square")
  .cutoff($CUTOFF)
  .attack(0.001)
  .decay($DECAY)
  .sustain(0.3)
  .release(0.1)
  .gain($GAIN)`,
    params: [
      { id: 'pattern', name: 'Pattern', type: 'string', default: 'c4 d4 eb4 f4' },
      { id: 'cutoff', name: 'Cutoff', type: 'number', default: 3000, min: 500, max: 8000 },
      { id: 'decay', name: 'Decay', type: 'number', default: 0.15, min: 0.01, max: 0.5 },
      { id: 'gain', name: 'Gain', type: 'number', default: 0.5, min: 0, max: 1, step: 0.05 },
    ],
    defaultValues: { pattern: 'c4 d4 eb4 f4', cutoff: 3000, decay: 0.15, gain: 0.5 },
  }),
];

// Built-in Bass Presets
const bassPresets: Preset[] = [
  createPreset({
    name: 'Sub Bass',
    category: 'bass',
    tags: ['sub', 'deep', '808'],
    description: 'Deep sub bass with sine wave',
    author: 'Audial',
    strudelCode: `note("$PATTERN")
  .s("sine")
  .attack(0.01)
  .decay($DECAY)
  .sustain(0.8)
  .release(0.2)
  .gain($GAIN)`,
    params: [
      { id: 'pattern', name: 'Pattern', type: 'string', default: 'c1 ~ c1 ~' },
      { id: 'decay', name: 'Decay', type: 'number', default: 0.1, min: 0.01, max: 0.5 },
      { id: 'gain', name: 'Gain', type: 'number', default: 0.8, min: 0, max: 1, step: 0.05 },
    ],
    defaultValues: { pattern: 'c1 ~ c1 ~', decay: 0.1, gain: 0.8 },
  }),
  createPreset({
    name: 'Acid Bass',
    category: 'bass',
    tags: ['acid', '303', 'squelch'],
    description: 'Classic acid bass with resonant filter',
    author: 'Audial',
    strudelCode: `note("$PATTERN")
  .s("sawtooth")
  .cutoff(sine.range($CUTOFF_MIN, $CUTOFF_MAX).slow(4))
  .resonance($RES)
  .attack(0.001)
  .decay(0.2)
  .sustain(0.2)
  .release(0.1)
  .gain($GAIN)`,
    params: [
      { id: 'pattern', name: 'Pattern', type: 'string', default: 'c2 c2 eb2 f2' },
      { id: 'cutoff_min', name: 'Cutoff Min', type: 'number', default: 200, min: 100, max: 2000 },
      { id: 'cutoff_max', name: 'Cutoff Max', type: 'number', default: 2000, min: 500, max: 8000 },
      { id: 'res', name: 'Resonance', type: 'number', default: 20, min: 0, max: 40 },
      { id: 'gain', name: 'Gain', type: 'number', default: 0.6, min: 0, max: 1, step: 0.05 },
    ],
    defaultValues: {
      pattern: 'c2 c2 eb2 f2',
      cutoff_min: 200,
      cutoff_max: 2000,
      res: 20,
      gain: 0.6,
    },
  }),
];

// Built-in Pad Presets
const padPresets: Preset[] = [
  createPreset({
    name: 'Soft Pad',
    category: 'pad',
    tags: ['soft', 'warm', 'ambient'],
    description: 'Warm ambient pad with slow attack',
    author: 'Audial',
    strudelCode: `note("$PATTERN")
  .s("triangle")
  .cutoff($CUTOFF)
  .attack($ATK)
  .decay(0.5)
  .sustain(0.7)
  .release($REL)
  .gain($GAIN)
  .room(0.5)`,
    params: [
      { id: 'pattern', name: 'Pattern', type: 'string', default: '<c3 eb3 g3> <bb2 d3 f3>' },
      { id: 'cutoff', name: 'Cutoff', type: 'number', default: 1500, min: 200, max: 5000 },
      { id: 'atk', name: 'Attack', type: 'number', default: 0.5, min: 0.1, max: 2 },
      { id: 'rel', name: 'Release', type: 'number', default: 1, min: 0.1, max: 4 },
      { id: 'gain', name: 'Gain', type: 'number', default: 0.4, min: 0, max: 1, step: 0.05 },
    ],
    defaultValues: {
      pattern: '<c3 eb3 g3> <bb2 d3 f3>',
      cutoff: 1500,
      atk: 0.5,
      rel: 1,
      gain: 0.4,
    },
  }),
];

// Built-in Arp Presets
const arpPresets: Preset[] = [
  createPreset({
    name: 'Basic Arp',
    category: 'arp',
    tags: ['arp', 'sequence', 'basic'],
    description: 'Simple ascending arpeggio',
    author: 'Audial',
    strudelCode: `note("$PATTERN".arp("$ARP_MODE"))
  .s("$SOUND")
  .cutoff($CUTOFF)
  .attack(0.001)
  .decay(0.1)
  .sustain(0.3)
  .release(0.1)
  .gain($GAIN)`,
    params: [
      { id: 'pattern', name: 'Chord', type: 'string', default: '<c3 e3 g3 b3>' },
      {
        id: 'arp_mode',
        name: 'Arp Mode',
        type: 'select',
        default: 'up',
        options: ['up', 'down', 'updown', 'random'],
      },
      {
        id: 'sound',
        name: 'Sound',
        type: 'select',
        default: 'sawtooth',
        options: ['sawtooth', 'square', 'triangle', 'sine'],
      },
      { id: 'cutoff', name: 'Cutoff', type: 'number', default: 2500, min: 500, max: 8000 },
      { id: 'gain', name: 'Gain', type: 'number', default: 0.5, min: 0, max: 1, step: 0.05 },
    ],
    defaultValues: {
      pattern: '<c3 e3 g3 b3>',
      arp_mode: 'up',
      sound: 'sawtooth',
      cutoff: 2500,
      gain: 0.5,
    },
  }),
  createPreset({
    name: 'Plucky Arp',
    category: 'arp',
    tags: ['arp', 'pluck', 'fast'],
    description: 'Fast plucky arpeggio pattern',
    author: 'Audial',
    strudelCode: `note("$PATTERN".fast($SPEED))
  .s("pluck")
  .attack(0.001)
  .decay($DECAY)
  .sustain(0)
  .release(0.1)
  .gain($GAIN)`,
    params: [
      { id: 'pattern', name: 'Pattern', type: 'string', default: 'c4 e4 g4 b4 c5 b4 g4 e4' },
      { id: 'speed', name: 'Speed', type: 'number', default: 2, min: 0.5, max: 4, step: 0.5 },
      { id: 'decay', name: 'Decay', type: 'number', default: 0.2, min: 0.05, max: 0.5 },
      { id: 'gain', name: 'Gain', type: 'number', default: 0.5, min: 0, max: 1, step: 0.05 },
    ],
    defaultValues: { pattern: 'c4 e4 g4 b4 c5 b4 g4 e4', speed: 2, decay: 0.2, gain: 0.5 },
  }),
];

// Built-in Drum Presets
const drumPresets: Preset[] = [
  createPreset({
    name: 'Basic Beat',
    category: 'drums',
    tags: ['drums', 'basic', '4x4'],
    description: 'Simple 4/4 drum pattern',
    author: 'Audial',
    strudelCode: `stack(
  s("bd").struct("$KICK"),
  s("sd").struct("$SNARE"),
  s("hh").struct("$HIHAT")
).gain($GAIN)`,
    params: [
      { id: 'kick', name: 'Kick', type: 'string', default: 'x ~ ~ ~ x ~ ~ ~' },
      { id: 'snare', name: 'Snare', type: 'string', default: '~ ~ x ~ ~ ~ x ~' },
      { id: 'hihat', name: 'HiHat', type: 'string', default: 'x x x x x x x x' },
      { id: 'gain', name: 'Gain', type: 'number', default: 0.7, min: 0, max: 1, step: 0.05 },
    ],
    defaultValues: {
      kick: 'x ~ ~ ~ x ~ ~ ~',
      snare: '~ ~ x ~ ~ ~ x ~',
      hihat: 'x x x x x x x x',
      gain: 0.7,
    },
  }),
  createPreset({
    name: 'Breakbeat',
    category: 'drums',
    tags: ['drums', 'break', 'jungle'],
    description: 'Syncopated breakbeat pattern',
    author: 'Audial',
    strudelCode: `stack(
  s("bd").struct("$KICK"),
  s("sd").struct("$SNARE"),
  s("hh").struct("$HIHAT"),
  s("perc").struct("$PERC")
).gain($GAIN)`,
    params: [
      { id: 'kick', name: 'Kick', type: 'string', default: 'x ~ x ~ ~ x ~ ~' },
      { id: 'snare', name: 'Snare', type: 'string', default: '~ ~ x ~ ~ ~ x x' },
      { id: 'hihat', name: 'HiHat', type: 'string', default: 'x x x x x x [x x] x' },
      { id: 'perc', name: 'Perc', type: 'string', default: '~ ~ ~ x ~ ~ ~ ~' },
      { id: 'gain', name: 'Gain', type: 'number', default: 0.7, min: 0, max: 1, step: 0.05 },
    ],
    defaultValues: {
      kick: 'x ~ x ~ ~ x ~ ~',
      snare: '~ ~ x ~ ~ ~ x x',
      hihat: 'x x x x x x [x x] x',
      perc: '~ ~ ~ x ~ ~ ~ ~',
      gain: 0.7,
    },
  }),
];

// Built-in FX Presets
const fxPresets: Preset[] = [
  createPreset({
    name: 'Noise Sweep',
    category: 'fx',
    tags: ['noise', 'sweep', 'riser'],
    description: 'Filtered noise sweep for transitions',
    author: 'Audial',
    strudelCode: `s("noise")
  .cutoff(sine.range($CUTOFF_MIN, $CUTOFF_MAX).slow($SPEED))
  .resonance($RES)
  .gain($GAIN)`,
    params: [
      { id: 'cutoff_min', name: 'Cutoff Min', type: 'number', default: 200, min: 100, max: 2000 },
      {
        id: 'cutoff_max',
        name: 'Cutoff Max',
        type: 'number',
        default: 8000,
        min: 2000,
        max: 15000,
      },
      { id: 'speed', name: 'Speed', type: 'number', default: 8, min: 1, max: 32 },
      { id: 'res', name: 'Resonance', type: 'number', default: 10, min: 0, max: 30 },
      { id: 'gain', name: 'Gain', type: 'number', default: 0.3, min: 0, max: 1, step: 0.05 },
    ],
    defaultValues: { cutoff_min: 200, cutoff_max: 8000, speed: 8, res: 10, gain: 0.3 },
  }),
];

// All built-in presets
export const builtInPresets: Preset[] = [
  ...synthPresets,
  ...bassPresets,
  ...padPresets,
  ...arpPresets,
  ...drumPresets,
  ...fxPresets,
];

// Get presets by category
export function getPresetsByCategory(category: PresetCategory): Preset[] {
  return builtInPresets.filter((p) => p.category === category);
}

// Get all categories with counts
export function getCategoryCounts(): Record<PresetCategory, number> {
  const counts: Record<PresetCategory, number> = {
    synth: 0,
    bass: 0,
    lead: 0,
    pad: 0,
    arp: 0,
    drums: 0,
    perc: 0,
    fx: 0,
    ambient: 0,
    melodic: 0,
  };

  for (const preset of builtInPresets) {
    counts[preset.category]++;
  }

  return counts;
}

// Get preset by ID
export function getPresetById(id: string): Preset | undefined {
  return builtInPresets.find((p) => p.id === id);
}

// Get all tags with counts
export function getAllTags(): Record<string, number> {
  const tags: Record<string, number> = {};

  for (const preset of builtInPresets) {
    for (const tag of preset.tags) {
      tags[tag] = (tags[tag] || 0) + 1;
    }
  }

  return tags;
}
