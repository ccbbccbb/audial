import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { Preset, validatePreset, createPreset, generatePresetId } from '@/lib/presets/PresetSchema';
import { builtInPresets } from '@/lib/presets/PresetLibrary';

const PRESETS_DIR = path.join(process.cwd(), 'public', 'presets');
const USER_PRESETS_FILE = path.join(PRESETS_DIR, 'user-presets.json');

interface UserPresetsData {
  presets: Preset[];
}

// Ensure presets directory exists
async function ensurePresetsDir(): Promise<void> {
  try {
    await fs.mkdir(PRESETS_DIR, { recursive: true });
  } catch {
    // Directory might already exist
  }
}

// Load user presets
async function loadUserPresets(): Promise<UserPresetsData> {
  await ensurePresetsDir();
  try {
    const data = await fs.readFile(USER_PRESETS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return { presets: [] };
  }
}

// Save user presets
async function saveUserPresets(data: UserPresetsData): Promise<void> {
  await ensurePresetsDir();
  await fs.writeFile(USER_PRESETS_FILE, JSON.stringify(data, null, 2));
}

// GET /api/presets - List all presets
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const includeBuiltIn = searchParams.get('builtIn') !== 'false';
    const category = searchParams.get('category');

    const userPresetsData = await loadUserPresets();
    let presets: Preset[] = [];

    // Include built-in presets if requested
    if (includeBuiltIn) {
      presets = [...builtInPresets];
    }

    // Add user presets
    presets = [...presets, ...userPresetsData.presets];

    // Filter by category if specified
    if (category) {
      presets = presets.filter((p) => p.category === category);
    }

    return NextResponse.json({
      presets,
      total: presets.length,
      builtIn: builtInPresets.length,
      user: userPresetsData.presets.length,
    });
  } catch (error) {
    console.error('Failed to load presets:', error);
    return NextResponse.json(
      { error: 'Failed to load presets' },
      { status: 500 }
    );
  }
}

// POST /api/presets - Create a new user preset
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate required fields
    if (!body.name || !body.strudelCode) {
      return NextResponse.json(
        { error: 'Name and strudelCode are required' },
        { status: 400 }
      );
    }

    // Create preset
    const preset = createPreset({
      id: generatePresetId(),
      name: body.name,
      category: body.category || 'synth',
      tags: body.tags || [],
      description: body.description || '',
      author: 'User',
      strudelCode: body.strudelCode,
      params: body.params || [],
      defaultValues: body.defaultValues || {},
    });

    // Validate preset
    if (!validatePreset(preset)) {
      return NextResponse.json(
        { error: 'Invalid preset structure' },
        { status: 400 }
      );
    }

    // Save to user presets
    const data = await loadUserPresets();
    data.presets.push(preset);
    await saveUserPresets(data);

    return NextResponse.json({
      success: true,
      preset,
    });
  } catch (error) {
    console.error('Failed to create preset:', error);
    return NextResponse.json(
      { error: 'Failed to create preset' },
      { status: 500 }
    );
  }
}

// DELETE /api/presets - Delete a user preset
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'No preset ID provided' },
        { status: 400 }
      );
    }

    // Check if it's a built-in preset
    if (builtInPresets.some((p) => p.id === id)) {
      return NextResponse.json(
        { error: 'Cannot delete built-in presets' },
        { status: 403 }
      );
    }

    const data = await loadUserPresets();
    const presetIndex = data.presets.findIndex((p) => p.id === id);

    if (presetIndex === -1) {
      return NextResponse.json(
        { error: 'Preset not found' },
        { status: 404 }
      );
    }

    // Remove preset
    data.presets.splice(presetIndex, 1);
    await saveUserPresets(data);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete preset:', error);
    return NextResponse.json(
      { error: 'Failed to delete preset' },
      { status: 500 }
    );
  }
}

// PATCH /api/presets - Update a user preset
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'No preset ID provided' },
        { status: 400 }
      );
    }

    // Check if it's a built-in preset
    if (builtInPresets.some((p) => p.id === id)) {
      return NextResponse.json(
        { error: 'Cannot modify built-in presets' },
        { status: 403 }
      );
    }

    const data = await loadUserPresets();
    const preset = data.presets.find((p) => p.id === id);

    if (!preset) {
      return NextResponse.json(
        { error: 'Preset not found' },
        { status: 404 }
      );
    }

    // Apply updates
    if (updates.name !== undefined) preset.name = updates.name;
    if (updates.category !== undefined) preset.category = updates.category;
    if (updates.tags !== undefined) preset.tags = updates.tags;
    if (updates.description !== undefined) preset.description = updates.description;
    if (updates.strudelCode !== undefined) preset.strudelCode = updates.strudelCode;
    if (updates.params !== undefined) preset.params = updates.params;
    if (updates.defaultValues !== undefined) preset.defaultValues = updates.defaultValues;

    preset.updatedAt = Date.now();
    preset.version++;

    await saveUserPresets(data);

    return NextResponse.json({
      success: true,
      preset,
    });
  } catch (error) {
    console.error('Failed to update preset:', error);
    return NextResponse.json(
      { error: 'Failed to update preset' },
      { status: 500 }
    );
  }
}
