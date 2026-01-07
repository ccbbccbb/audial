'use client';

import type { TrackId } from '@/lib/engine/types';
import { selectActiveMobileTrack, useMultiTrackStore } from '@/lib/store/useMultiTrackStore';
import TrackCell from './TrackCell';

interface QuadrantGridProps {
  isMobile?: boolean;
}

export default function QuadrantGrid({ isMobile = false }: QuadrantGridProps) {
  const activeMobileTrack = useMultiTrackStore(selectActiveMobileTrack);
  const setActiveMobileTrack = useMultiTrackStore((s) => s.setActiveMobileTrack);

  const trackIds: TrackId[] = [1, 2, 3, 4];

  if (isMobile) {
    // Mobile: tabbed interface
    return (
      <div className="flex flex-col h-full min-h-0">
        {/* Tab bar */}
        <div className="flex border-b" style={{ borderColor: 'var(--border)' }}>
          {trackIds.map((id) => (
            <button
              key={id}
              onClick={() => setActiveMobileTrack(id)}
              className="flex-1 py-2 text-xs font-medium transition-all"
              style={{
                background: activeMobileTrack === id ? 'var(--surface)' : 'transparent',
                color: activeMobileTrack === id ? 'var(--accent)' : 'var(--text-alt)',
                borderBottom:
                  activeMobileTrack === id ? '2px solid var(--accent)' : '2px solid transparent',
              }}
            >
              T{id}
            </button>
          ))}
        </div>

        {/* Active track */}
        <div className="flex-1 min-h-0">
          <TrackCell trackId={activeMobileTrack} />
        </div>
      </div>
    );
  }

  // Desktop: 2x2 grid
  return (
    <div className="quadrant-grid h-full min-h-0">
      {trackIds.map((id) => (
        <div key={id} className={`track-${id} min-h-0 overflow-hidden`}>
          <TrackCell trackId={id} />
        </div>
      ))}
    </div>
  );
}
