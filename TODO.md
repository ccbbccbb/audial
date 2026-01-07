# Audial - Future Development Roadmap

> Comprehensive scope for transforming Audial into a full multi-track live-coding DAW built on Strudel.

---

## Table of Contents

1. [Multi-Track System](#1-multi-track-system)
2. [Clock & BPM Sync](#2-clock--bpm-sync)
3. [Return Tracks & Effects Routing](#3-return-tracks--effects-routing)
4. [Preset Effect Plugins](#4-preset-effect-plugins)
5. [Sample Workflow](#5-sample-workflow)
6. [Synth & Arp Presets](#6-synth--arp-presets)
7. [Export System](#7-export-system)
8. [Claude Code Integration](#8-claude-code-integration)
9. [Technical Architecture](#9-technical-architecture)

---

## 1. Multi-Track System

### Overview
4-track quadrant grid layout allowing simultaneous playback with independent Strudel editors, unified mixing, and DJ-style transitions.

### UI Layout
```
┌─────────────────────┬─────────────────────┐
│      TRACK 1        │      TRACK 2        │
│   [Strudel Editor]  │   [Strudel Editor]  │
│   ▶ ⏹ 🔇 Solo      │   ▶ ⏹ 🔇 Solo      │
├─────────────────────┼─────────────────────┤
│      TRACK 3        │      TRACK 4        │
│   [Strudel Editor]  │   [Strudel Editor]  │
│   ▶ ⏹ 🔇 Solo      │   ▶ ⏹ 🔇 Solo      │
└─────────────────────┴─────────────────────┘
         [========= MIXER PANEL =========]
```

### Pseudocode Concepts

```typescript
// Track state management
interface Track {
  id: 1 | 2 | 3 | 4;
  code: string;
  isPlaying: boolean;
  isMuted: boolean;
  isSolo: boolean;
  volume: number;        // 0-1
  pan: number;           // -1 to 1
  tempoRatio: 0.5 | 1 | 2;  // relative to master
  sendLevels: {
    A: number;  // reverb send
    B: number;  // delay send
    C: number;  // filter send
    D: number;  // custom send
  };
  effectChain: Effect[];
}

// Multi-track orchestrator
class MultiTrackEngine {
  tracks: Track[];
  masterClock: MasterClock;
  mixer: Mixer;

  // Start all tracks in sync
  startAll(quantize: 'bar' | 'beat' | 'immediate');

  // Stop specific track (others continue)
  stopTrack(trackId: number);

  // Crossfade between tracks
  crossfade(fromTrack: number, toTrack: number, durationBars: number);
}
```

### Strudel Integration
```javascript
// Each track runs in isolated Strudel context
// but shares the master AudioContext

// Track 1 - runs at master tempo
$: s("bd sd bd sd").gain(track1.volume)

// Track 2 - runs at half tempo (ratio 0.5)
$: note("c2 eb2").slow(2).gain(track2.volume)

// Tracks route to shared return buses
$: s("hh*8").gain(0.3).orbit(1)  // orbit = send routing
```

### Features
- [ ] Independent play/stop per track
- [ ] Mute/Solo per track
- [ ] Visual beat indicator per track
- [ ] Drag tracks to reorder in grid
- [ ] Collapse/expand individual track editors
- [ ] Track color coding

---

## 2. Clock & BPM Sync

### Overview
Master clock with ratio-based sync allowing tracks to run at different but related tempos.

### Tempo Ratios
| Ratio | Relationship | Use Case |
|-------|--------------|----------|
| 0.5x  | Half-time    | Ambient layers, breakdowns |
| 1x    | Master tempo | Main groove |
| 2x    | Double-time  | Drum fills, energy builds |

### Pseudocode Concepts

```typescript
interface MasterClock {
  bpm: number;           // 20-300
  isRunning: boolean;
  syncEnabled: boolean;  // global on/off
  currentBar: number;
  currentBeat: number;

  // Quantized start - waits for next bar/beat
  scheduleStart(trackId: number, quantize: 'bar' | 'beat');

  // Tempo change with transition
  changeTempo(newBpm: number, transitionBars: number);
}

// Clock sync toggle per track
interface TrackClockSettings {
  syncToMaster: boolean;   // if false, track has own tempo
  ratio: 0.5 | 1 | 2;      // multiplier of master
  phase: number;           // 0-1, phase offset within bar
}
```

### UI Components
```
┌─────────────────────────────────────────┐
│  MASTER CLOCK                           │
│  [120] BPM  [TAP]  [SYNC: ON/OFF]       │
│  ● ○ ○ ○  (beat indicator)             │
│                                         │
│  Track Ratios:                          │
│  T1: [1x]  T2: [0.5x]  T3: [1x]  T4: [2x] │
└─────────────────────────────────────────┘
```

### Strudel Integration
```javascript
// Master tempo set once, tracks multiply
setcpm(120)  // Master

// Track at half-time (effectively 60 cpm)
$: note("c2 ~ eb2 ~").s("sawtooth").slow(2)

// Track at double-time (effectively 240 cpm)
$: s("hh*16").fast(2)

// Clock sync happens at Web Audio scheduler level
// Strudel's internal clock syncs to shared AudioContext.currentTime
```

### Features
- [ ] Tap tempo
- [ ] Tempo ramp/transition (gradual BPM change)
- [ ] Per-track sync toggle
- [ ] Phase alignment controls
- [ ] Visual metronome option
- [ ] MIDI clock output (future)

---

## 3. Return Tracks & Effects Routing

### Overview
4 return tracks (A/B/C/D) for shared effects processing. Tracks send to returns via send levels. Returns are lockable to prevent accidental edits.

### Routing Architecture
```
Track 1 ──┬──► Send A (Reverb) ──┐
Track 2 ──┼──► Send B (Delay)  ──┼──► Master
Track 3 ──┼──► Send C (Filter) ──┤
Track 4 ──┴──► Send D (Custom) ──┘
              │
              └── [LOCKED EFFECTS]
```

### Pseudocode Concepts

```typescript
interface ReturnTrack {
  id: 'A' | 'B' | 'C' | 'D';
  name: string;           // "Reverb", "Delay", etc.
  isLocked: boolean;      // prevent editing when true
  effectChain: Effect[];
  volume: number;
  isMuted: boolean;
}

interface SendLevel {
  trackId: number;
  returnId: 'A' | 'B' | 'C' | 'D';
  level: number;  // 0-1, pre-fader send
}

// Routing matrix
class RoutingMatrix {
  sends: Map<string, SendLevel>;  // "track1-A" -> level

  setSend(trackId: number, returnId: string, level: number);
  getReturnInput(returnId: string): AudioNode;
}
```

### Default Return Configuration
| Return | Default Effect | Purpose |
|--------|---------------|---------|
| A | Reverb (Hall) | Space/depth |
| B | Delay (Sync) | Rhythmic echoes |
| C | Filter (LP) | Frequency shaping |
| D | Empty | User-defined |

### Strudel Integration
```javascript
// Strudel uses 'orbit' for routing to effect buses
// We map orbits to our return system:

// orbit(0) = dry/main
// orbit(1) = Return A (reverb)
// orbit(2) = Return B (delay)
// orbit(3) = Return C (filter)
// orbit(4) = Return D (custom)

$: s("bd sd").orbit(0)                    // Dry
$: note("c3 e3 g3").orbit(1).room(0.8)   // Heavy reverb
$: s("hh*8").orbit(2).delay(0.5)         // Delay send
```

### UI Components
```
┌─────────────────────────────────────────┐
│  RETURN TRACKS              [LOCK ALL]  │
├─────────────────────────────────────────┤
│  A: Reverb    [🔒] ████████░░ Vol       │
│     Room: 0.6  Decay: 2s  Mix: 100%     │
├─────────────────────────────────────────┤
│  B: Delay     [🔒] ██████░░░░ Vol       │
│     Time: 1/4  Feedback: 40%  Mix: 80%  │
├─────────────────────────────────────────┤
│  C: Filter    [🔓] ████░░░░░░ Vol       │
│     Type: LP  Cutoff: 2kHz  Res: 30%    │
├─────────────────────────────────────────┤
│  D: [Empty]   [🔓] ░░░░░░░░░░ Vol       │
│     [+ Add Effect]                      │
└─────────────────────────────────────────┘
```

### Features
- [ ] Lock/unlock toggle per return
- [ ] Rename returns
- [ ] Bypass per return
- [ ] Send level knobs in mixer view
- [ ] Pre/post fader send option
- [ ] Return solo (hear only that return)

---

## 4. Preset Effect Plugins

### Overview
Drag-to-reorder effect chain per track with preset plugins for common effects.

### Available Effects

| Effect | Parameters | Range |
|--------|-----------|-------|
| **EQ** | Low, Mid, High, LowFreq, HighFreq | -12 to +12 dB |
| **Compressor** | Threshold, Ratio, Attack, Release, Makeup | Standard ranges |
| **Reverb** | Room Size, Decay, Damping, Mix | 0-1 |
| **Delay** | Time, Feedback, Mix, Sync | ms or beat division |
| **Saturation** | Drive, Mix, Tone | 0-1 |
| **Filter** | Type, Cutoff, Resonance, Envelope | LP/HP/BP, 20-20kHz |
| **Bit Crusher** | Bit Depth, Sample Rate | 1-16 bits, rate |
| **Compression** | Threshold, Knee, Ratio | dB values |

### Pseudocode Concepts

```typescript
interface Effect {
  id: string;
  type: EffectType;
  params: Record<string, number>;
  isEnabled: boolean;
  presets: Preset[];
}

type EffectType =
  | 'eq'
  | 'compressor'
  | 'reverb'
  | 'delay'
  | 'saturation'
  | 'filter'
  | 'bitcrusher';

interface EffectChain {
  effects: Effect[];

  // Drag-to-reorder
  moveEffect(fromIndex: number, toIndex: number);

  // Add/remove
  addEffect(type: EffectType, position?: number);
  removeEffect(index: number);

  // Presets
  loadPreset(effectIndex: number, presetName: string);
  savePreset(effectIndex: number, name: string);
}

// Effect presets examples
const REVERB_PRESETS = {
  'Small Room': { room: 0.2, decay: 0.5, damping: 0.8 },
  'Large Hall': { room: 0.8, decay: 2.0, damping: 0.3 },
  'Plate': { room: 0.5, decay: 1.5, damping: 0.5 },
  'Infinite': { room: 1.0, decay: 10.0, damping: 0.1 },
};

const DELAY_PRESETS = {
  'Slapback': { time: '1/16', feedback: 0.1, mix: 0.3 },
  'Dub': { time: '1/4', feedback: 0.6, mix: 0.5 },
  'Ping Pong': { time: '1/8', feedback: 0.4, mix: 0.4, pingPong: true },
};
```

### Strudel Mapping
```javascript
// Strudel effect methods map to our plugin parameters

// EQ (using Strudel's built-in filters)
.lpf(freq).hpf(freq)  // We wrap these in EQ plugin

// Compressor (Web Audio native)
.compressor(threshold, ratio, attack, release)

// Reverb
.room(size).roomdecay(time).roomlp(damping)

// Delay
.delay(mix).delaytime(time).delayfeedback(fb)

// Saturation/Distortion
.distort(amount).shape(curve)

// Filter
.lpf(cutoff).lpq(resonance).lpenv(envelope)

// Bit Crusher
.crush(bits).coarse(sampleRate)
```

### UI Components
```
┌─────────────────────────────────────────┐
│  TRACK 1 EFFECTS              [+ ADD]   │
├─────────────────────────────────────────┤
│  ≡ 1. EQ           [ON] [⚙] [×]        │
│      Low: +3dB  Mid: 0dB  High: -2dB   │
├─────────────────────────────────────────┤
│  ≡ 2. Compressor   [ON] [⚙] [×]        │
│      Preset: [Gentle Glue ▼]           │
├─────────────────────────────────────────┤
│  ≡ 3. Saturation   [OFF] [⚙] [×]       │
│      Drive: 30%  Tone: Warm            │
├─────────────────────────────────────────┤
│  [Drag effects to reorder]              │
└─────────────────────────────────────────┘
```

### Features
- [ ] Drag-to-reorder effect chain
- [ ] Enable/disable per effect
- [ ] Preset dropdown per effect
- [ ] Save custom presets
- [ ] Copy effect chain between tracks
- [ ] A/B comparison toggle

---

## 5. Sample Workflow

### Overview
Drag-and-drop samples from local files or Strudel's built-in library with chopping, repitching, and looping capabilities.

### Sample Sources
1. **Local files** - Drag from filesystem
2. **Strudel library** - Built-in samples (bd, sd, hh, etc.)
3. **Project samples** - Saved in `./samples/` folder

### Pseudocode Concepts

```typescript
interface Sample {
  id: string;
  name: string;
  source: 'local' | 'strudel' | 'project';
  path: string;
  duration: number;
  bpm?: number;          // detected or manual
  key?: string;          // detected or manual
  slices: Slice[];
  loops: LoopRegion[];
}

interface Slice {
  startTime: number;
  endTime: number;
  index: number;         // for triggering: sample:0, sample:1, etc.
}

interface LoopRegion {
  startTime: number;
  endTime: number;
  name: string;
}

// Sample manipulation
class SampleEditor {
  sample: Sample;

  // Slicing
  autoSlice(mode: 'grid' | 'transient', divisions?: number);
  addSlice(time: number);
  removeSlice(index: number);

  // Repitching
  setPitch(semitones: number);     // -24 to +24
  setPlaybackRate(rate: number);   // 0.25 to 4.0

  // Looping
  setLoopRegion(start: number, end: number);
  enableLoop(enabled: boolean);
}

// Grid-based slicing
function gridSlice(sample: Sample, divisions: 4 | 8 | 16 | 32): Slice[] {
  const sliceLength = sample.duration / divisions;
  return Array.from({ length: divisions }, (_, i) => ({
    startTime: i * sliceLength,
    endTime: (i + 1) * sliceLength,
    index: i
  }));
}

// Transient detection (conceptual)
function transientSlice(sample: Sample, sensitivity: number): Slice[] {
  // Analyze audio buffer for amplitude spikes
  // Create slice at each transient
  // Return array of slices
}
```

### Strudel Integration
```javascript
// Loading local samples
samples({ mysample: './samples/mysample.wav' })

// Triggering slices
$: s("mysample:0 mysample:1 mysample:2 mysample:3")

// Repitching
$: s("mysample").note("c4")  // Repitch to C4
$: s("mysample").speed(0.5)  // Half speed (octave down)
$: s("mysample").speed(2)    // Double speed (octave up)

// Looping
$: s("mysample").loop(1).loopBegin(0.1).loopEnd(0.5)

// Chopping workflow
$: s("mysample").chop(8).rev()  // Chop into 8 and reverse
$: s("mysample").slice(8, "0 1 2 3 4 5 6 7".split(" "))
```

### UI Components
```
┌─────────────────────────────────────────────────┐
│  SAMPLE BROWSER                    [+ Import]   │
├──────────────┬──────────────────────────────────┤
│ 📁 Local     │  ┌─────────────────────────────┐ │
│   kick.wav   │  │  ▓▓▓▓░░▓▓▓░░░▓▓▓▓░░▓▓      │ │
│   snare.wav  │  │  |  |  |  |  |  |  |  |    │ │
│ 📁 Strudel   │  │  0  1  2  3  4  5  6  7    │ │
│   bd         │  └─────────────────────────────┘ │
│   sd         │  [Grid: 8 ▼] [Auto-slice]       │
│   hh         │  Pitch: [+0 st]  Speed: [1.0x]  │
│   ...        │  Loop: [OFF] Start: 0 End: 100% │
└──────────────┴──────────────────────────────────┘
```

### Features
- [ ] Drag-drop from file browser
- [ ] Visual waveform display
- [ ] Click waveform to set slice points
- [ ] Grid-based auto-slicing (4/8/16/32)
- [ ] Transient detection slicing
- [ ] Pitch shift controls (+/- semitones)
- [ ] Speed/rate control
- [ ] Loop region selection
- [ ] Preview playback (spacebar)
- [ ] Generate Strudel code from sliced sample

---

## 6. Synth & Arp Presets

### Overview
Searchable preset library organized by category and mood tags with drag-and-drop workflow.

### Library Structure
```
presets/
├── synths/
│   ├── bass/
│   │   ├── sub-bass.json
│   │   ├── acid-bass.json
│   │   └── reese.json
│   ├── lead/
│   │   ├── saw-lead.json
│   │   └── square-lead.json
│   ├── pad/
│   │   ├── warm-pad.json
│   │   └── dark-pad.json
│   └── pluck/
│       └── bell-pluck.json
├── arps/
│   ├── up.json
│   ├── down.json
│   ├── updown.json
│   └── random.json
└── drums/
    ├── 808-kit.json
    ├── 909-kit.json
    └── acoustic.json
```

### Pseudocode Concepts

```typescript
interface Preset {
  id: string;
  name: string;
  category: 'bass' | 'lead' | 'pad' | 'pluck' | 'arp' | 'drums';
  tags: string[];        // ['dark', 'techno', 'aggressive']
  author?: string;
  strudelCode: string;   // The actual Strudel pattern/synth code
  params: Record<string, number>;  // Tweakable parameters
}

interface PresetLibrary {
  presets: Preset[];

  // Search & filter
  search(query: string): Preset[];
  filterByCategory(category: string): Preset[];
  filterByTags(tags: string[]): Preset[];

  // CRUD
  loadPreset(id: string): string;  // Returns Strudel code
  savePreset(preset: Preset): void;
  deletePreset(id: string): void;
}

// Tag system
const MOOD_TAGS = [
  'dark', 'bright', 'aggressive', 'calm', 'melancholic',
  'euphoric', 'mysterious', 'dreamy', 'energetic', 'minimal'
];

const GENRE_TAGS = [
  'techno', 'house', 'ambient', 'dnb', 'dubstep',
  'trance', 'idm', 'experimental', 'lofi', 'synthwave'
];
```

### Preset Examples

```javascript
// Bass preset: "Acid 303"
{
  "name": "Acid 303",
  "category": "bass",
  "tags": ["acid", "techno", "aggressive"],
  "strudelCode": `
    note("$PATTERN")
      .s("sawtooth")
      .lpf($CUTOFF)
      .lpq($RESONANCE)
      .lpenv($ENV_AMOUNT)
      .decay($DECAY)
      .gain($GAIN)
  `,
  "params": {
    "CUTOFF": 800,
    "RESONANCE": 15,
    "ENV_AMOUNT": 4,
    "DECAY": 0.1,
    "GAIN": 0.5
  }
}

// Arp preset: "Classic Up-Down"
{
  "name": "Classic Up-Down",
  "category": "arp",
  "tags": ["trance", "uplifting"],
  "strudelCode": `
    note("$CHORD".arp("$PATTERN"))
      .s("$SYNTH")
      .lpf($CUTOFF)
      .gain($GAIN)
      .delay($DELAY)
  `,
  "params": {
    "CHORD": "[c3,e3,g3,b3]",
    "PATTERN": "0 1 2 3 2 1",
    "SYNTH": "sawtooth",
    "CUTOFF": 2000,
    "GAIN": 0.4,
    "DELAY": 0.3
  }
}
```

### UI Components
```
┌─────────────────────────────────────────────────┐
│  PRESET LIBRARY                    🔍 [search]  │
├─────────────────────────────────────────────────┤
│  Categories: [All] [Bass] [Lead] [Pad] [Arp]   │
│  Tags: [dark] [techno] [ambient] [+]           │
├─────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌───────────┐ │
│  │ 🎹 Acid 303 │ │ 🎹 Sub Bass │ │ 🎹 Reese  │ │
│  │ bass/acid   │ │ bass/sub    │ │ bass/dnb  │ │
│  │ [Drag]      │ │ [Drag]      │ │ [Drag]    │ │
│  └─────────────┘ └─────────────┘ └───────────┘ │
│  ┌─────────────┐ ┌─────────────┐ ┌───────────┐ │
│  │ 🎵 Up-Down  │ │ 🎵 Random   │ │ 🎵 Chord  │ │
│  │ arp/trance  │ │ arp/idm     │ │ arp/house │ │
│  │ [Drag]      │ │ [Drag]      │ │ [Drag]    │ │
│  └─────────────┘ └─────────────┘ └───────────┘ │
└─────────────────────────────────────────────────┘
```

### Drag-and-Drop Workflow
1. Browse/search presets in library
2. Drag preset to track editor
3. Preset code inserted at cursor
4. Adjust parameters via UI or edit code
5. Save modified version as new preset

### Features
- [ ] Category filtering
- [ ] Multi-tag filtering
- [ ] Full-text search
- [ ] Drag-to-editor insertion
- [ ] Preview on hover (play sound)
- [ ] Favorites/starred presets
- [ ] User preset saving
- [ ] Import/export preset packs
- [ ] Parameter tweaking UI
- [ ] Randomize parameters button

---

## 7. Export System

### Overview
Export individual tracks, stems, master mix, and MIDI patterns in multiple formats.

### Export Options
| Export Type | Formats | Description |
|-------------|---------|-------------|
| Master | WAV, MP3 | Full mix, all tracks combined |
| Stems | WAV | Individual tracks (1-4) |
| Returns | WAV | Individual return tracks (A-D) |
| MIDI | .mid | Pattern data for each track |
| Project | .audial | Full project save/load |

### Pseudocode Concepts

```typescript
interface ExportOptions {
  format: 'wav' | 'mp3' | 'midi';
  bitDepth?: 16 | 24 | 32;    // for WAV
  sampleRate?: 44100 | 48000 | 96000;
  mp3Bitrate?: 128 | 192 | 256 | 320;
  duration: number;           // in seconds
  normalize: boolean;
  dither: boolean;           // for bit depth reduction
}

interface ExportJob {
  type: 'master' | 'stems' | 'returns' | 'midi' | 'project';
  options: ExportOptions;
  progress: number;          // 0-100
  status: 'pending' | 'processing' | 'complete' | 'error';
}

class Exporter {
  // Real-time render to offline buffer
  async renderMaster(duration: number): Promise<AudioBuffer>;

  // Render individual track (solo)
  async renderTrack(trackId: number, duration: number): Promise<AudioBuffer>;

  // Render return track
  async renderReturn(returnId: string, duration: number): Promise<AudioBuffer>;

  // Convert Strudel pattern to MIDI
  async exportMidi(trackId: number): Promise<MidiFile>;

  // Encode audio buffer to format
  encodeWav(buffer: AudioBuffer, options: ExportOptions): Blob;
  encodeMp3(buffer: AudioBuffer, options: ExportOptions): Blob;

  // Batch export all stems
  async exportAllStems(options: ExportOptions): Promise<Map<string, Blob>>;
}

// Strudel to MIDI conversion (conceptual)
function strudelToMidi(pattern: Pattern): MidiTrack {
  // Evaluate pattern for N cycles
  // Extract note events with timing
  // Convert to MIDI note on/off messages
  // Return MIDI track data
}
```

### Strudel Integration
```javascript
// Strudel has built-in recording via Web Audio
// We wrap this with our export options

// Record master output
await repl.record(16)  // Record 16 cycles

// For stems, we solo each track and record separately
for (const track of tracks) {
  soloTrack(track.id);
  const buffer = await repl.record(16);
  stems.set(track.id, buffer);
}

// MIDI export uses pattern query
const events = pattern.queryArc(0, 16);  // Get all events
const midiNotes = events.map(e => ({
  time: e.whole.begin,
  note: e.value.note,
  velocity: e.value.gain * 127,
  duration: e.whole.end - e.whole.begin
}));
```

### UI Components
```
┌─────────────────────────────────────────────────┐
│  EXPORT                                         │
├─────────────────────────────────────────────────┤
│  Duration: [16] bars  (00:32 at 120 BPM)       │
│                                                 │
│  ☑ Master Mix                                   │
│    Format: [WAV ▼]  Bit Depth: [24 ▼]          │
│    Sample Rate: [48000 ▼]  Normalize: [☑]      │
│                                                 │
│  ☑ Individual Stems                             │
│    ☑ Track 1  ☑ Track 2  ☑ Track 3  ☑ Track 4 │
│                                                 │
│  ☐ Return Tracks                                │
│    ☐ Return A  ☐ Return B  ☐ Return C  ☐ Return D │
│                                                 │
│  ☑ MIDI Patterns                                │
│    ☑ Track 1  ☑ Track 2  ☐ Track 3  ☐ Track 4 │
│                                                 │
│  Output folder: [./exports/]  [Browse]         │
│                                                 │
│  [████████████████░░░░] 75%  Rendering...      │
│                                                 │
│  [Export]  [Cancel]                            │
└─────────────────────────────────────────────────┘
```

### Features
- [ ] Master mix export (WAV/MP3)
- [ ] Individual stem export
- [ ] Return track export
- [ ] MIDI pattern export
- [ ] Batch export (all at once)
- [ ] Progress indicator
- [ ] Configurable duration (bars/seconds)
- [ ] Bit depth selection (16/24/32)
- [ ] Sample rate selection
- [ ] Normalization option
- [ ] Dithering option
- [ ] Auto-naming with timestamp
- [ ] Export history/recent exports

---

## 8. Claude Code Integration

### Overview
Full programmatic control of all features via Claude Code slash commands.

### Extended Commands

```bash
# Track management
/new-track <description>           # Add track to next empty slot
/edit-track <1-4> <modification>   # Edit specific track
/remove-track <1-4>                # Clear track

# Multi-track operations
/mix-tracks                        # Adjust volumes/pans across all tracks
/transition <from> <to> <bars>     # Crossfade between tracks

# Effects
/add-effect <track> <effect-type>  # Add effect to chain
/set-effect <track> <effect> <param> <value>
/load-effect-preset <track> <effect> <preset-name>

# Returns
/set-send <track> <return> <level> # Set send level
/configure-return <A-D> <effect-settings>

# Tempo
/set-tempo <bpm>                   # Change master tempo
/set-track-ratio <track> <ratio>   # Set tempo ratio

# Samples
/load-sample <path>                # Load sample into project
/chop-sample <name> <slices>       # Auto-slice sample
/generate-sample-pattern <name>    # Create pattern from sample

# Presets
/load-preset <preset-name>         # Load synth/arp preset
/browse-presets <category> <tags>  # Search presets

# Export
/export-master <duration> <format> # Export master mix
/export-stems <duration>           # Export all stems
/export-midi <track>               # Export MIDI pattern

# Project
/save-project <name>               # Save full project
/load-project <name>               # Load project
```

### Command File Examples

```markdown
# /new-track command
---
description: Add a new track to the next empty quadrant
allowed-tools: Read, Write, Glob
argument-hint: <music description>
---

# New Track

Add a track to the project based on: **$ARGUMENTS**

## Process
1. Read `project.json` to find next empty track slot
2. Generate Strudel code based on description
3. Update project state with new track
4. Return track number and summary
```

```markdown
# /transition command
---
description: Crossfade between two tracks over specified bars
allowed-tools: Read, Write
argument-hint: <from-track> <to-track> <bars>
---

# Transition

Crossfade from Track $ARG1 to Track $ARG2 over $ARG3 bars.

## Process
1. Parse arguments for track numbers and duration
2. Calculate volume automation curve
3. Update both track volumes over time
4. Log transition in mix automation
```

### Pseudocode for Claude Control

```typescript
// Claude Code commands map to API calls
interface ClaudeCommand {
  name: string;
  handler: (args: string[]) => Promise<CommandResult>;
}

// Track manipulation via file system
async function editTrack(trackId: number, modification: string) {
  // 1. Read current track code from generations/
  const trackFile = `generations/track-${trackId}.js`;
  const currentCode = await fs.readFile(trackFile, 'utf-8');

  // 2. Apply modification (Claude generates new code)
  const newCode = await generateModifiedCode(currentCode, modification);

  // 3. Write back to file
  await fs.writeFile(trackFile, newCode);

  // 4. Signal web app to reload (via file watcher or API)
  await notifyWebApp('track-updated', { trackId });
}

// Mixer control via project state
async function setMixerParams(params: MixerParams) {
  const project = await loadProject();
  project.mixer = { ...project.mixer, ...params };
  await saveProject(project);
  await notifyWebApp('mixer-updated', params);
}
```

### Features
- [ ] All existing commands work with multi-track
- [ ] New commands for mixer/effects/routing
- [ ] Project save/load commands
- [ ] Export commands
- [ ] Batch operations
- [ ] Undo/redo support
- [ ] Command history
- [ ] Macro recording (sequence of commands)

---

## 9. Technical Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                      AUDIAL ARCHITECTURE                     │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐  │
│  │ Claude Code  │───▶│  File System │◀───│   Next.js    │  │
│  │   Commands   │    │  (generations/│    │   Web App    │  │
│  └──────────────┘    │   project/)   │    └──────────────┘  │
│                      └──────────────┘           │            │
│                             │                    │            │
│                             ▼                    ▼            │
│  ┌─────────────────────────────────────────────────────┐    │
│  │                 STRUDEL ENGINE                       │    │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐   │    │
│  │  │ Track 1 │ │ Track 2 │ │ Track 3 │ │ Track 4 │   │    │
│  │  │ Pattern │ │ Pattern │ │ Pattern │ │ Pattern │   │    │
│  │  └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘   │    │
│  │       │           │           │           │         │    │
│  │       ▼           ▼           ▼           ▼         │    │
│  │  ┌─────────────────────────────────────────────┐   │    │
│  │  │              EFFECT CHAINS                   │   │    │
│  │  └─────────────────────────────────────────────┘   │    │
│  │       │           │           │           │         │    │
│  │       ▼           ▼           ▼           ▼         │    │
│  │  ┌─────────────────────────────────────────────┐   │    │
│  │  │               SEND/RETURN                    │   │    │
│  │  │   Return A │ Return B │ Return C │ Return D │   │    │
│  │  └─────────────────────────────────────────────┘   │    │
│  │                      │                              │    │
│  │                      ▼                              │    │
│  │  ┌─────────────────────────────────────────────┐   │    │
│  │  │              MASTER CHANNEL                  │   │    │
│  │  │  EQ │ Multiband │ Saturation │ Width │ Limit│   │    │
│  │  └─────────────────────────────────────────────┘   │    │
│  │                      │                              │    │
│  │                      ▼                              │    │
│  │  ┌─────────────────────────────────────────────┐   │    │
│  │  │              WEB AUDIO OUTPUT                │   │    │
│  │  └─────────────────────────────────────────────┘   │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### File Structure (Future)

```
audial/
├── .claude/
│   ├── commands/           # Slash commands
│   │   ├── synthesize-new-track.md
│   │   ├── edit-current-track.md
│   │   ├── new-track.md
│   │   ├── mix-tracks.md
│   │   ├── transition.md
│   │   ├── export-master.md
│   │   └── ...
│   └── skills/             # Background knowledge
│       ├── strudel.md
│       └── audial.md
├── app/
│   ├── page.tsx            # Main quadrant UI
│   └── api/
│       ├── generations/    # Track file management
│       ├── project/        # Project save/load
│       ├── presets/        # Preset library
│       └── export/         # Export endpoints
├── components/
│   ├── TrackQuadrant.tsx   # Individual track editor
│   ├── Mixer.tsx           # Full mixer panel
│   ├── EffectChain.tsx     # Drag-to-reorder effects
│   ├── ReturnTracks.tsx    # Return track panel
│   ├── PresetLibrary.tsx   # Searchable preset browser
│   ├── SampleBrowser.tsx   # Sample drag-drop
│   ├── SampleEditor.tsx    # Waveform/slicing
│   ├── ExportDialog.tsx    # Export options
│   └── MasterChannel.tsx   # Master processing
├── lib/
│   ├── engine/
│   │   ├── MultiTrackEngine.ts
│   │   ├── MasterClock.ts
│   │   ├── Mixer.ts
│   │   └── RoutingMatrix.ts
│   ├── effects/
│   │   ├── EffectChain.ts
│   │   ├── presets/
│   │   └── plugins/
│   ├── samples/
│   │   ├── SampleManager.ts
│   │   └── Slicer.ts
│   └── export/
│       ├── Exporter.ts
│       └── MidiConverter.ts
├── presets/
│   ├── synths/
│   ├── arps/
│   └── drums/
├── generations/            # Saved tracks
├── samples/                # User samples
├── projects/               # Saved projects
└── exports/                # Exported files
```

### Key Technical Considerations

1. **Web Audio Routing**
   - Single AudioContext shared across all tracks
   - GainNodes for track volumes
   - ChannelMergerNode for returns
   - OfflineAudioContext for export

2. **Strudel Multi-Instance**
   - Each track runs isolated Strudel REPL
   - Shared clock via master AudioContext
   - Orbit system for routing

3. **State Management**
   - Project state in JSON files
   - File watchers for Claude Code changes
   - React state synced with files

4. **Performance**
   - Web Workers for audio processing
   - Efficient waveform rendering (OffscreenCanvas)
   - Lazy loading for preset library

---

## Implementation Phases

### Phase 1: Multi-Track Foundation
- [ ] Quadrant grid UI
- [ ] 4 independent Strudel editors
- [ ] Basic mixer (volume/pan/mute/solo)
- [ ] Master clock with sync

### Phase 2: Effects & Routing
- [ ] Effect chain per track
- [ ] Return tracks A-D
- [ ] Send levels in mixer
- [ ] Effect presets

### Phase 3: Sample Workflow
- [ ] Sample browser UI
- [ ] Drag-drop loading
- [ ] Waveform display
- [ ] Grid slicing
- [ ] Basic repitching

### Phase 4: Presets & Library
- [ ] Preset file format
- [ ] Category/tag system
- [ ] Search functionality
- [ ] Drag-to-editor

### Phase 5: Export System
- [ ] Master export
- [ ] Stem export
- [ ] MIDI export
- [ ] Project save/load

### Phase 6: Claude Code Integration
- [ ] Extended commands
- [ ] Full programmatic control
- [ ] Macro system

---

## Dependencies by Phase

### Phase 1: No New Dependencies
The multi-track system builds on existing Strudel packages. Key insight: Strudel's `superdough` engine and `@strudel/webaudio` already handle everything needed.

**What we use:**
- Multiple Strudel REPL instances sharing one `AudioContext`
- `@strudel/core` pattern evaluation
- `@strudel/draw` for per-track pianoroll
- Web Audio API `GainNode` for track volumes (accessible via `getAudioContext()`)
- React state for mixer UI

### Phase 2: One Optional Dependency
```bash
bun add @dnd-kit/core @dnd-kit/sortable  # For effect chain reordering
```

**What we use:**
- Strudel's `.orbit()` for routing (already exists)
- Strudel's built-in effects (`.room()`, `.delay()`, `.lpf()`, etc.)
- @dnd-kit for drag-to-reorder UI

### Phase 3: One New Dependency
```bash
bun add wavesurfer.js  # For sample waveform display
```

**What we use:**
- Strudel's `samples({})` for loading audio
- Strudel's `.chop()`, `.slice()`, `.speed()` for manipulation
- wavesurfer.js for visual waveform + region selection

### Phase 4: No New Dependencies
Preset library is JSON files + React UI. No special libraries needed.

### Phase 5: One New Dependency
```bash
bun add midi-writer-js  # For MIDI file export
```

**What we use:**
- Strudel's `pattern.queryArc()` for event extraction
- Strudel's `renderPatternAudio()` for WAV export (already exists)
- midi-writer-js for .mid file generation

---

## Optional Experiments (Future Branches)

These libraries represent alternative architectures or specialized features that may be worth exploring in isolated branches, but are **not recommended for the main roadmap** due to complexity or overlap with Strudel.

### 1. waveform-playlist (Full DAW Replacement)
```bash
bun add waveform-playlist
```
**What it does:** Multi-track audio editor with timeline, drag clips, trim, effects via Tone.js.

**Why optional:**
- Conflicts with Strudel's live-coding paradigm
- Would replace StrudelHost entirely, not augment it
- Different mental model (timeline vs. pattern loops)
- Massive architectural change

**Experiment branch:** `experiment/waveform-daw`

### 2. strudel-flow (Node-Based Visual UI)
```bash
# No npm package - clone from GitHub
git clone https://github.com/xyflow/strudel-flow
```
**What it does:** Visual node-based pattern builder using React Flow.

**Why optional:**
- Different paradigm than code editor
- May confuse Claude Code integration (visual vs. text)
- Interesting for non-coders but diverges from project goals

**Experiment branch:** `experiment/node-ui`

### 3. Tone.js (Parallel Audio Engine)
```bash
bun add tone
```
**What it does:** Full Web Audio framework with synths, effects, transport.

**Why optional:**
- Strudel's `superdough` already does this
- Two audio engines = scheduling conflicts, complexity
- Only useful if we abandon Strudel entirely

**Experiment branch:** `experiment/tonejs-engine`

### 4. Custom Synthesis (Web Audio Direct)
No dependencies - pure Web Audio API.

**What it does:** Build custom oscillators, filters, effects from scratch.

**Why optional:**
- Strudel already wraps Web Audio comprehensively
- Significant effort for marginal gain
- Only useful for effects Strudel doesn't support

**Experiment branch:** `experiment/custom-synth`

### 5. MIDI Hardware Integration
```bash
bun add webmidi
```
**What it does:** MIDI input/output for hardware controllers.

**Why optional:**
- Strudel has basic MIDI support via OSC
- Full MIDI would need keyboard/pad mapping UI
- Specialized use case

**Experiment branch:** `experiment/midi-hardware`

---

## Current Dependencies (Minimal)

```json
{
  "dependencies": {
    "@strudel/codemirror": "^1.2.5",
    "@strudel/core": "^1.2.5",
    "@strudel/draw": "^1.2.5",
    "@strudel/mini": "^1.2.5",
    "@strudel/sampler": "^0.2.3",
    "@strudel/soundfonts": "^1.2.5",
    "@strudel/tonal": "^1.2.5",
    "@strudel/transpiler": "^1.2.5",
    "@strudel/webaudio": "^1.2.5",
    "next": "^14.2.35",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  }
}
```

**Total new dependencies for full roadmap: 3**
- `@dnd-kit/core` + `@dnd-kit/sortable` (Phase 2)
- `wavesurfer.js` (Phase 3)
- `midi-writer-js` (Phase 5)

---

*This document is a living specification. Implementation details may evolve as we build on Strudel's capabilities.*
