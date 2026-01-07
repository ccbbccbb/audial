# Audial - AI Music Composition Platform

Audial is a localhost music composition platform that uses Claude Code to generate Strudel live-coding music.

## Project Structure

```
audial/
├── app/
│   ├── page.tsx          # Main UI with editor and chat panel
│   └── api/generations/  # File save/load API
├── components/
│   ├── StrudelHost.tsx   # Strudel code editor and audio engine
│   ├── ClaudePanel.tsx   # Control panel for prompts and playback
│   └── FileBrowser.tsx   # Saved generations browser
├── generations/          # Saved .js music files
│   └── index.json        # Metadata for saved files
└── lib/
    ├── sessionStore.ts   # Session management
    └── generationsStore.ts # File storage utilities
```

## Workflow

1. **User describes music** in the web UI
2. **Prompt is copied** to clipboard for Claude Code
3. **Claude Code generates** Strudel code
4. **User pastes code** into the Strudel editor
5. **Code auto-saves** to `./generations/` folder
6. **User can star** favorite compositions

## Live Editing Mode

When a file is marked as "live editing":
- The file in `./generations/` is the source of truth
- Changes in the web editor auto-save back to the file
- Claude Code can directly modify the `.js` file
- Web UI shows "live" indicator

### Live Editing Workflow

1. Select a file in the file browser
2. Click the pencil icon to enable live editing
3. The file path is shown in the header
4. Edit directly in the web UI or use Claude Code to modify the file
5. Changes sync automatically

## File Format

Generated files are saved as `.js` files:
```javascript
// Saved Strudel composition
setcpm(120)

$: s("bd*4").gain(0.9)
$: note("c2 eb2").s("sawtooth").lpf(400)
// ... more voices
```

Metadata in `index.json`:
```json
{
  "files": [{
    "id": "gen_1234567890_abc123",
    "filename": "2024-01-15-dark-techno.js",
    "prompt": "dark techno beat",
    "createdAt": 1705334400000,
    "starred": false,
    "isLiveEditing": true
  }]
}
```

## Key Components

### StrudelHost
- CodeMirror-based editor for Strudel code
- Web Audio integration for playback
- Methods: `getCode()`, `setCode(code)`, `run()`, `stop()`

### ClaudePanel
- Prompt input for copying to Claude Code
- Quick action buttons (darker, +drums, faster, etc.)
- Play/Stop controls
- Auto-save status indicator

### FileBrowser
- Lists all saved generations
- Filter by: All, Starred, History
- Star/unstar files
- Enable/disable live editing
- Load files into editor

## API Endpoints

### GET /api/generations
List all saved files or get specific file content.

Query params:
- `id` - Get specific file
- `content=true` - Include code content

### POST /api/generations
Save new generation.

Body:
```json
{
  "code": "setcpm(120)...",
  "prompt": "dark ambient",
  "starred": false,
  "isLiveEditing": false
}
```

### PATCH /api/generations
Update existing file.

Body:
```json
{
  "id": "gen_xxx",
  "starred": true,
  "isLiveEditing": true,
  "code": "updated code..."
}
```

## Development

```bash
# Install dependencies
pnpm install

# Run development server
pnpm dev

# Build for production
pnpm build
```

## Tips for Claude Code

When modifying Audial code:

1. **Live editing files** are in `./generations/*.js`
2. **Check index.json** for file metadata
3. **Preserve setcpm()** at the start of music files
4. **Keep 3-6 voices** with `$:` prefix
5. **Test changes** by running `pnpm dev`
