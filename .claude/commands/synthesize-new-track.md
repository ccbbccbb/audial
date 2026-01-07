---
description: Generate a new Strudel music composition and save it to generations/
allowed-tools: Read, Write, Glob
argument-hint: <music description e.g. "dark ambient with reverb pads">
---

# Synthesize New Track

Generate a new Strudel music composition for the Audial platform.

## Task

Create Strudel code based on: **$ARGUMENTS**

## Process

1. **Generate the code** following the Strudel skill guidelines:
   - Start with `setcpm(tempo)`
   - Use 3-6 voices with `$:` prefix
   - Prioritize: harmony > rhythm > texture > atmosphere
   - Comments: minimal and technical only (e.g., `// bass`, `// pad`)

2. **Save the file**:
   - Read current `generations/index.json`
   - Generate filename: `YYYY-MM-DD-[slug].js` (slug from description, max 30 chars)
   - Generate unique ID: `gen_[timestamp]_[random9chars]`
   - Write Strudel code to `generations/[filename]`
   - Update `generations/index.json` with new entry

## Index.json Entry Format

```json
{
  "id": "gen_1704672000000_abc123xyz",
  "filename": "2024-01-08-dark-ambient.js",
  "prompt": "dark ambient with reverb pads",
  "createdAt": 1704672000000,
  "updatedAt": 1704672000000,
  "starred": false,
  "isLiveEditing": false
}
```

## Code Requirements

- Single code block only
- Start with `setcpm(N)`
- 3-6 voices maximum with `$:` prefix
- All gains <= 0.9
- Use built-in sounds only (bd, sd, hh, sawtooth, sine, etc.)
- Balance: pad 0.25-0.45, bass 0.3-0.5, drums 0.2-0.4

## Example Output

```javascript
setcpm(70)

// pad
$: note("<[c3,eb3,g3] [ab2,c3,eb3]>")
  .s("sine").attack(500).release(2000)
  .room(0.6).gain(0.35).slow(8)

// bass
$: note("c2 ~ eb2 ~").s("sawtooth")
  .lpf(200).gain(0.4).slow(2)

// texture
$: s("hh*4").gain(0.15).hpf(6000).delay(0.3)
```

After saving, tell the user:
1. The filename that was created
2. To open `localhost:3000` and click the folder icon to see it
3. They can enable "live editing" on that file for `/edit-current-track`
