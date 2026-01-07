---
description: Modify the currently live-editing Strudel track in generations/
allowed-tools: Read, Write, Glob, Grep
argument-hint: <modification e.g. "make it darker" or "+drums">
---

# Edit Current Track

Modify the currently live-editing Strudel composition.

## Task

Apply this modification: **$ARGUMENTS**

## Process

1. **Find the live-editing file**:
   - Read `generations/index.json`
   - Find entry where `"isLiveEditing": true`
   - If none found, tell user to enable live editing in the web UI first

2. **Read and modify**:
   - Read `generations/[filename]`
   - Apply the requested modification
   - Preserve overall structure and `setcpm()`

3. **Save changes**:
   - Write modified code back to the same file
   - Update `updatedAt` timestamp in `index.json`

## Common Modifications

| Request | Action |
|---------|--------|
| "darker" | Lower lpf cutoffs, use minor notes (eb, ab, bb) |
| "brighter" | Raise lpf cutoffs, add hpf on some voices |
| "faster" | Increase setcpm value |
| "slower" | Decrease setcpm value |
| "+drums" | Add or enhance drum patterns |
| "+bass" | Add or strengthen bass voice |
| "minimal" | Remove voices, simplify patterns |
| "more variation" | Add degradeBy, euclidean patterns, subtle changes |
| "more reverb" | Increase room values (max 0.6) |
| "less reverb" | Decrease or remove room |

## Rules

- Keep 3-6 voices with `$:` prefix
- Preserve `setcpm(N)` at start
- All gains <= 0.9
- Maintain harmonic coherence
- One major change at a time
- Comments remain minimal/technical

## Example

**Before** (user requests "make it darker"):
```javascript
setcpm(120)
$: note("c3 e3 g3").s("sawtooth").lpf(1200).gain(0.4)
```

**After**:
```javascript
setcpm(110)
$: note("c3 eb3 g3").s("sawtooth").lpf(600).gain(0.4)
```

Changes: lowered tempo slightly, changed major 3rd (e3) to minor 3rd (eb3), lowered filter cutoff.

## If No Live-Editing File

Tell the user:
1. Open `localhost:3000`
2. Click the folder icon to open file browser
3. Click the pencil icon on a file to enable live editing
4. Then run `/edit-current-track` again
