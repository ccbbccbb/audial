import { promises as fs } from 'node:fs';
import path from 'node:path';
import { type NextRequest, NextResponse } from 'next/server';

const GENERATIONS_DIR = path.join(process.cwd(), 'generations');
const INDEX_FILE = path.join(GENERATIONS_DIR, 'index.json');

interface GenerationMetadata {
  id: string;
  filename: string;
  prompt: string;
  createdAt: number;
  updatedAt: number;
  starred: boolean;
  isLiveEditing: boolean;
}

interface GenerationsIndex {
  files: GenerationMetadata[];
  version: number;
}

// Ensure the generations directory exists
async function ensureDir() {
  try {
    await fs.mkdir(GENERATIONS_DIR, { recursive: true });
  } catch {
    // Directory likely exists
  }
}

// Load the index file
async function loadIndex(): Promise<GenerationsIndex> {
  try {
    const data = await fs.readFile(INDEX_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return { files: [], version: 1 };
  }
}

// Save the index file
async function saveIndex(index: GenerationsIndex) {
  await ensureDir();
  await fs.writeFile(INDEX_FILE, JSON.stringify(index, null, 2));
}

// GET - List all generations or get a specific one
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  const content = searchParams.get('content') === 'true';

  try {
    const index = await loadIndex();

    if (id) {
      const file = index.files.find((f) => f.id === id);
      if (!file) {
        return NextResponse.json({ error: 'File not found' }, { status: 404 });
      }

      if (content) {
        const filePath = path.join(GENERATIONS_DIR, file.filename);
        const code = await fs.readFile(filePath, 'utf-8');
        return NextResponse.json({ ...file, code });
      }

      return NextResponse.json(file);
    }

    // Return all files (metadata only)
    return NextResponse.json(index);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST - Create a new generation
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { code, prompt, starred = false, isLiveEditing = false } = body;

    if (!code) {
      return NextResponse.json({ error: 'Code is required' }, { status: 400 });
    }

    await ensureDir();
    const index = await loadIndex();

    // Generate ID and filename
    const id = `gen_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const slug = (prompt || 'untitled')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 30);
    const timestamp = new Date().toISOString().slice(0, 10);
    const filename = `${timestamp}-${slug || id.slice(4, 12)}.js`;

    // If this is set as live editing, unset others
    if (isLiveEditing) {
      index.files = index.files.map((f) => ({ ...f, isLiveEditing: false }));
    }

    const metadata: GenerationMetadata = {
      id,
      filename,
      prompt: prompt || '',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      starred,
      isLiveEditing,
    };

    // Write the code file
    await fs.writeFile(path.join(GENERATIONS_DIR, filename), code);

    // Update index
    index.files.unshift(metadata);
    await saveIndex(index);

    return NextResponse.json(metadata, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// PATCH - Update a generation (star, live editing, or code)
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, starred, isLiveEditing, code } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    const index = await loadIndex();
    const fileIndex = index.files.findIndex((f) => f.id === id);

    if (fileIndex === -1) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // If setting live editing, unset others first
    if (isLiveEditing === true) {
      index.files = index.files.map((f) => ({ ...f, isLiveEditing: false }));
    }

    // Update metadata
    const file = index.files[fileIndex];
    if (typeof starred === 'boolean') {
      file.starred = starred;
    }
    if (typeof isLiveEditing === 'boolean') {
      file.isLiveEditing = isLiveEditing;
    }
    file.updatedAt = Date.now();

    // Update code if provided
    if (code) {
      await fs.writeFile(path.join(GENERATIONS_DIR, file.filename), code);
    }

    await saveIndex(index);

    return NextResponse.json(file);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
