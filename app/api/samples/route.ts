import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

const SAMPLES_DIR = path.join(process.cwd(), 'public', 'samples');
const METADATA_FILE = path.join(SAMPLES_DIR, 'metadata.json');

interface SampleMetadata {
  id: string;
  name: string;
  filename: string;
  path: string;
  duration: number;
  sampleRate: number;
  channels: number;
  size: number;
  createdAt: number;
  tags: string[];
}

interface SamplesData {
  samples: SampleMetadata[];
}

// Ensure samples directory exists
async function ensureSamplesDir(): Promise<void> {
  try {
    await fs.mkdir(SAMPLES_DIR, { recursive: true });
  } catch {
    // Directory might already exist
  }
}

// Load samples metadata
async function loadMetadata(): Promise<SamplesData> {
  await ensureSamplesDir();
  try {
    const data = await fs.readFile(METADATA_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return { samples: [] };
  }
}

// Save samples metadata
async function saveMetadata(data: SamplesData): Promise<void> {
  await ensureSamplesDir();
  await fs.writeFile(METADATA_FILE, JSON.stringify(data, null, 2));
}

// GET /api/samples - List all samples
export async function GET() {
  try {
    const data = await loadMetadata();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Failed to load samples:', error);
    return NextResponse.json(
      { error: 'Failed to load samples' },
      { status: 500 }
    );
  }
}

// POST /api/samples - Upload a new sample
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const name = formData.get('name') as string || file.name.replace(/\.[^.]+$/, '');
    const tags = (formData.get('tags') as string || '').split(',').filter(Boolean);

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    await ensureSamplesDir();

    // Generate unique filename
    const ext = path.extname(file.name);
    const timestamp = Date.now();
    const filename = `${name.replace(/[^a-zA-Z0-9]/g, '_')}_${timestamp}${ext}`;
    const filePath = path.join(SAMPLES_DIR, filename);

    // Write file
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(filePath, buffer);

    // Create metadata
    const metadata: SampleMetadata = {
      id: `sample-${timestamp}`,
      name,
      filename,
      path: `/samples/${filename}`,
      duration: 0, // Would need audio analysis to get actual duration
      sampleRate: 44100,
      channels: 2,
      size: file.size,
      createdAt: timestamp,
      tags,
    };

    // Update metadata file
    const data = await loadMetadata();
    data.samples.push(metadata);
    await saveMetadata(data);

    return NextResponse.json({
      success: true,
      sample: metadata,
    });
  } catch (error) {
    console.error('Failed to upload sample:', error);
    return NextResponse.json(
      { error: 'Failed to upload sample' },
      { status: 500 }
    );
  }
}

// DELETE /api/samples - Delete a sample
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'No sample ID provided' },
        { status: 400 }
      );
    }

    const data = await loadMetadata();
    const sampleIndex = data.samples.findIndex((s) => s.id === id);

    if (sampleIndex === -1) {
      return NextResponse.json(
        { error: 'Sample not found' },
        { status: 404 }
      );
    }

    const sample = data.samples[sampleIndex];

    // Delete file
    try {
      const filePath = path.join(SAMPLES_DIR, sample.filename);
      await fs.unlink(filePath);
    } catch {
      // File might not exist
    }

    // Update metadata
    data.samples.splice(sampleIndex, 1);
    await saveMetadata(data);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete sample:', error);
    return NextResponse.json(
      { error: 'Failed to delete sample' },
      { status: 500 }
    );
  }
}

// PATCH /api/samples - Update sample metadata
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, tags } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'No sample ID provided' },
        { status: 400 }
      );
    }

    const data = await loadMetadata();
    const sample = data.samples.find((s) => s.id === id);

    if (!sample) {
      return NextResponse.json(
        { error: 'Sample not found' },
        { status: 404 }
      );
    }

    // Update fields
    if (name !== undefined) sample.name = name;
    if (tags !== undefined) sample.tags = tags;

    await saveMetadata(data);

    return NextResponse.json({
      success: true,
      sample,
    });
  } catch (error) {
    console.error('Failed to update sample:', error);
    return NextResponse.json(
      { error: 'Failed to update sample' },
      { status: 500 }
    );
  }
}
