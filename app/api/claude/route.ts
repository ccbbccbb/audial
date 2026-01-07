import type { NextRequest } from 'next/server';

// API route disabled - using Claude Code CLI directly
export async function POST(_req: NextRequest) {
  return new Response(
    JSON.stringify({
      error:
        'API disabled. Use Claude Code CLI to generate music code, then paste it into the editor.',
    }),
    {
      status: 501,
      headers: { 'Content-Type': 'application/json' },
    }
  );
}
