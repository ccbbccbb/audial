# Strudel Music Code Generation

Generate Strudel live-coding music patterns for the Audial music composition platform.

## Core Principle: Feeling First, Technique Second

Music is not about notes - it's about what the listener feels. Before writing code, decide:
1. What should the listener feel in their body?
2. What mood are you placing them in?
3. What should stay constant vs. evolve?

## Musical Priorities

**Priority order:** harmony > rhythm > texture > atmosphere

- Drums alone do not make music - a beat without harmony is a demo
- Clear harmony and rhythm beats clever patterns every time
- If unsure, simplify

## Basic Structure

```javascript
setcpm(120) // Set tempo in cycles per minute

// Voice assignment with $:
$: s("bd sd cp hh").gain(0.8)        // drums
$: note("c2 eb2 g2").s("sawtooth").lpf(800)  // bass
$: note("<[c3,e3,g3] [f3,a3,c4]>").s("sine").room(0.3)  // pad
```

## Sound Palette

**Synths:** `sine`, `sawtooth`, `square`, `triangle`, `supersaw`

**Drums:** `bd` (kick), `sd` (snare), `hh` (hihat), `oh` (open hat), `cp` (clap), `rim`, `lt`/`mt`/`ht` (toms), `perc`

## Effects (Use Sparingly)

Each effect should serve the mood:

```javascript
.lpf(freq)      // Low-pass filter (100-8000 safe range)
.hpf(freq)      // High-pass filter
.lpq(res)       // Resonance (0-15 safe range)
.delay(0-0.4)   // Delay mix
.delaytime(0.125)
.delayfeedback(0-0.5)
.room(0-0.5)    // Reverb
.gain(0-0.9)    // Volume (never exceed 0.9)
.pan(0-1)       // Stereo (0.5 = center)
.distort(0-1)   // Distortion (0.3-0.8 for character)
```

## Mix Balance

Gain targets for balanced mix:
- **Pad/chords:** 0.25-0.45 (harmonic foundation)
- **Bass:** 0.3-0.5 (foundation, not overpowering)
- **Drums:** 0.2-0.4 (groove, not dominating)
- **Texture/arp:** 0.2-0.35 (supporting layers)

## Harmony Techniques

```javascript
// Chord tones via stacked notes
note("<[c3,e3,g3] [a2,c3,e3] [f2,a2,c3] [g2,b2,d3]>")

// Bass outlining roots
note("c2 a1 f1 g1").slow(4).s("sawtooth").lpf(200)

// Pads holding long notes
note("[c3,e3,g3]").slow(8).s("triangle").room(0.3)

// Arpeggios implying chords
note("c3 e3 g3 c4 g3 e3").fast(2)
```

## Mood-to-Music Mapping

### Calm / Safe / Grounded
- Tempo: 60-90 cpm
- Stable harmony, slow changes
- Few voices, soft attacks (triangle, sine)
- Low dynamics (gain 0.25-0.4)
- Perlin modulation: `.lpf(perlin.slow(2).range(100, 2000))`

### Groove / Confidence
- Consistent rhythmic grid
- Strong kick placement
- Bass and drums tightly locked
- Repetition with micro-variation

### Tension / Anticipation
- Repetition without resolution
- Rising filter or density
- Harmony that avoids the root
- Delay feedback slowly increasing

### Release / Euphoria
- Harmonic resolution
- Widened stereo field
- Fuller spectrum (bass + highs)
- Fewer rhythmic interruptions

### Melancholy / Introspection
- Minor modes
- Slower harmonic rhythm
- Simple melodies
- Gentle detuning

## Output Requirements

1. **Start with** `setcpm(tempo)`
2. **Use 3-6 voices** with `$:` prefix
3. **Comments:** minimal and technical only (e.g., "// bass", "// pad")
4. **Single code block** - no prose before or after
5. **No external samples** - use built-in sounds only

## FORBIDDEN Patterns

- More than 2 consecutive rests (`~ ~ ~`)
- Sparse patterns with >50% rests
- More than 3 effects per voice
- Complex modulation chains
- Poetic/emotional comments
- Multi-line template strings
- Gains > 0.9
- `.pitch()` method (use `.add()`/`.transpose()` instead)

## Example: Dark Techno

```javascript
setcpm(130)

// kick
$: s("bd*4").gain(0.7)

// hat
$: s("~ hh ~ hh").gain(0.4).hpf(8000)

// snare
$: s("~ ~ cp ~").room(0.2).gain(0.5)

// bass
$: note("c1 ~ c1 eb1").s("sawtooth").lpf(400).gain(0.5)

// pad
$: note("<[c3,eb3,g3] [ab2,c3,eb3]>")
  .s("supersaw").lpf(800).room(0.3).gain(0.35).slow(4)
```

## Example: Ambient

```javascript
setcpm(60)

// pad
$: note("<[c3,e3,g3] [f3,a3,c4] [a2,c3,e3] [g2,b2,d3]>")
  .s("sine").attack(500).release(2000).room(0.7).gain(0.4).slow(8)

// texture
$: note("c4 e4 g4 c5".add(perlin.range(-0.5, 0.5)))
  .s("triangle").lpf(2000).gain(0.25).delay(0.3)

// bass
$: note("c2 ~ f2 ~").s("sine").lpf(200).gain(0.35).slow(4)
```

## Modification Keywords

When user asks to modify existing code:
- **"darker"** = lower cutoff frequencies, minor notes
- **"brighter"** = higher cutoff, add high frequencies
- **"faster"** = increase setcpm value
- **"slower"** = decrease setcpm value
- **"+drums"** = add or enhance drum patterns
- **"+bass"** = add/enhance bass voice
- **"minimal"** = reduce voices, simplify patterns
- **"more variation"** = add degradeBy, euclidean patterns

## Quality Checklist

Before outputting code, verify:
- [ ] Single code block only - no prose
- [ ] Starts with `setcpm(N)`
- [ ] 3-6 voices maximum
- [ ] Balanced parentheses and brackets
- [ ] Gains <= 0.9
- [ ] At least one synth voice
- [ ] Harmony is clear and supports emotional arc
- [ ] Drums support, they do not dominate
- [ ] Comments are minimal and technical only
