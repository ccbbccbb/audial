'use client';

import { useMemo, useState } from 'react';
import { builtInPresets, getCategoryCounts } from '@/lib/presets/PresetLibrary';
import {
  categoryInfo,
  filterByCategory,
  type Preset,
  type PresetCategory,
  type PresetSortOption,
  searchPresets,
  sortPresets,
} from '@/lib/presets/PresetSchema';
import PresetCard from './PresetCard';

interface PresetBrowserProps {
  onInsertCode: (code: string) => void;
  onClose?: () => void;
  userPresets?: Preset[];
}

export default function PresetBrowser({
  onInsertCode,
  onClose,
  userPresets = [],
}: PresetBrowserProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PresetCategory | 'all'>('all');
  const [sortBy, setSortBy] = useState<PresetSortOption>('name');
  const [showUserOnly, setShowUserOnly] = useState(false);

  const categoryCounts = useMemo(() => getCategoryCounts(), []);

  // Combine built-in and user presets
  const allPresets = useMemo(
    () => (showUserOnly ? userPresets : [...builtInPresets, ...userPresets]),
    [showUserOnly, userPresets]
  );

  // Filter and sort presets
  const filteredPresets = useMemo(() => {
    let results = allPresets;

    // Filter by category
    results = filterByCategory(results, selectedCategory);

    // Search
    if (searchQuery) {
      results = searchPresets(results, searchQuery);
    }

    // Sort
    results = sortPresets(results, sortBy);

    return results;
  }, [allPresets, selectedCategory, searchQuery, sortBy]);

  const categories = Object.keys(categoryInfo) as PresetCategory[];

  return (
    <div
      className="flex flex-col h-full overflow-hidden rounded border"
      style={{ background: 'var(--surface-alt)', borderColor: 'var(--border)' }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-3 py-2 border-b"
        style={{ borderColor: 'var(--border)' }}
      >
        <span className="text-sm font-medium" style={{ color: 'var(--text)' }}>
          Presets
        </span>
        <div className="flex items-center gap-2">
          <span className="text-[10px]" style={{ color: 'var(--text-alt)' }}>
            {filteredPresets.length} presets
          </span>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-white/10"
              style={{ color: 'var(--text-alt)' }}
            >
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Search and filters */}
      <div className="px-3 py-2 space-y-2 border-b" style={{ borderColor: 'var(--border)' }}>
        {/* Search */}
        <div className="relative">
          <input
            type="text"
            placeholder="Search presets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-2 py-1.5 pl-7 text-xs rounded border bg-transparent"
            style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
          />
          <svg
            className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            style={{ color: 'var(--text-alt)' }}
          >
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
        </div>

        {/* Category filter */}
        <div className="flex flex-wrap gap-1">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-2 py-0.5 text-[10px] rounded transition-colors ${
              selectedCategory === 'all' ? 'font-bold' : ''
            }`}
            style={{
              background: selectedCategory === 'all' ? 'var(--accent)' : 'var(--surface)',
              color: selectedCategory === 'all' ? 'white' : 'var(--text-alt)',
            }}
          >
            All ({allPresets.length})
          </button>
          {categories.map((cat) => {
            const info = categoryInfo[cat];
            const count = categoryCounts[cat];
            if (count === 0) return null;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2 py-0.5 text-[10px] rounded transition-colors ${
                  selectedCategory === cat ? 'font-bold' : ''
                }`}
                style={{
                  background: selectedCategory === cat ? info.color : 'var(--surface)',
                  color: selectedCategory === cat ? 'white' : 'var(--text-alt)',
                }}
              >
                {info.icon} {info.name} ({count})
              </button>
            );
          })}
        </div>

        {/* Sort and filter options */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-[10px]" style={{ color: 'var(--text-alt)' }}>
              Sort:
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as PresetSortOption)}
              className="px-1.5 py-0.5 text-[10px] rounded border bg-transparent"
              style={{ borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              <option value="name">Name</option>
              <option value="date">Date</option>
              <option value="category">Category</option>
            </select>
          </div>
          {userPresets.length > 0 && (
            <label className="flex items-center gap-1.5 text-[10px] cursor-pointer">
              <input
                type="checkbox"
                checked={showUserOnly}
                onChange={(e) => setShowUserOnly(e.target.checked)}
                className="w-3 h-3"
                style={{ accentColor: 'var(--accent)' }}
              />
              <span style={{ color: 'var(--text-alt)' }}>User only</span>
            </label>
          )}
        </div>
      </div>

      {/* Preset list */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {filteredPresets.length === 0 ? (
          <div className="text-center py-8 text-xs" style={{ color: 'var(--text-alt)' }}>
            No presets found.
            {searchQuery && (
              <>
                <br />
                Try a different search term.
              </>
            )}
          </div>
        ) : (
          filteredPresets.map((preset) => (
            <PresetCard key={preset.id} preset={preset} onInsert={onInsertCode} />
          ))
        )}
      </div>

      {/* Footer */}
      <div
        className="px-3 py-2 border-t text-[9px] text-center"
        style={{ borderColor: 'var(--border)', color: 'var(--text-alt)' }}
      >
        Tip: Click a preset to expand and customize parameters
      </div>
    </div>
  );
}
