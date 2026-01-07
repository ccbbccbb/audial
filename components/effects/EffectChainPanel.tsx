'use client';

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useCallback, useState } from 'react';
import {
  categoryInfo,
  type EffectCategory,
  type EffectInstance,
  effectsByCategory,
} from '@/lib/effects/EffectDefinitions';
import EffectCard from './EffectCard';

interface EffectChainPanelProps {
  effects: EffectInstance[];
  onAddEffect: (effectId: string) => void;
  onRemoveEffect: (instanceId: string) => void;
  onUpdateEffect: (instanceId: string, paramId: string, value: number) => void;
  onToggleBypass: (instanceId: string) => void;
  onReorderEffects: (effects: EffectInstance[]) => void;
  title?: string;
  compact?: boolean;
  maxHeight?: number;
}

export default function EffectChainPanel({
  effects,
  onAddEffect,
  onRemoveEffect,
  onUpdateEffect,
  onToggleBypass,
  onReorderEffects,
  title = 'Effects',
  compact = false,
  maxHeight = 300,
}: EffectChainPanelProps) {
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<EffectCategory | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (over && active.id !== over.id) {
        const oldIndex = effects.findIndex((e) => e.id === active.id);
        const newIndex = effects.findIndex((e) => e.id === over.id);
        onReorderEffects(arrayMove(effects, oldIndex, newIndex));
      }
    },
    [effects, onReorderEffects]
  );

  const handleAddEffect = useCallback(
    (effectId: string) => {
      onAddEffect(effectId);
      setIsAddMenuOpen(false);
      setSelectedCategory(null);
    },
    [onAddEffect]
  );

  return (
    <div
      className="rounded border"
      style={{ background: 'var(--surface-alt)', borderColor: 'var(--border)' }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-2 py-1.5 border-b"
        style={{ borderColor: 'var(--border)' }}
      >
        <span
          className={`font-medium ${compact ? 'text-[10px]' : 'text-xs'}`}
          style={{ color: 'var(--text)' }}
        >
          {title}
        </span>
        <button
          onClick={() => setIsAddMenuOpen(!isAddMenuOpen)}
          className={`${compact ? 'text-[10px] px-1.5' : 'text-xs px-2'} py-0.5 rounded font-medium transition-colors`}
          style={{
            background: isAddMenuOpen ? 'var(--accent)' : 'var(--border)',
            color: isAddMenuOpen ? 'white' : 'var(--text)',
          }}
        >
          + Add
        </button>
      </div>

      {/* Add Effect Menu */}
      {isAddMenuOpen && (
        <div
          className="border-b p-2"
          style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
        >
          {!selectedCategory ? (
            // Category selection
            <div className="grid grid-cols-3 gap-1">
              {(Object.keys(effectsByCategory) as EffectCategory[]).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className="px-2 py-1.5 rounded text-[10px] font-medium text-white"
                  style={{ background: categoryInfo[cat].color }}
                >
                  {categoryInfo[cat].name}
                </button>
              ))}
            </div>
          ) : (
            // Effect selection within category
            <div>
              <button
                onClick={() => setSelectedCategory(null)}
                className="text-[10px] mb-1.5 flex items-center gap-1"
                style={{ color: 'var(--text-alt)' }}
              >
                <svg
                  className="w-3 h-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M15 18l-6-6 6-6" />
                </svg>
                Back
              </button>
              <div className="grid grid-cols-2 gap-1">
                {effectsByCategory[selectedCategory].map((effect) => (
                  <button
                    key={effect.id}
                    onClick={() => handleAddEffect(effect.id)}
                    className="px-2 py-1.5 rounded text-[10px] font-medium text-left border"
                    style={{
                      borderColor: categoryInfo[selectedCategory].color,
                      color: 'var(--text)',
                    }}
                  >
                    <div style={{ color: categoryInfo[selectedCategory].color }}>{effect.name}</div>
                    <div
                      className="text-[8px] opacity-70 truncate"
                      style={{ color: 'var(--text-alt)' }}
                    >
                      {effect.description}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Effect List */}
      <div
        className={`overflow-y-auto ${compact ? 'p-1' : 'p-2'} space-y-1`}
        style={{ maxHeight: `${maxHeight}px` }}
      >
        {effects.length === 0 ? (
          <div className="text-center py-4 text-[10px]" style={{ color: 'var(--text-alt)' }}>
            No effects added.
            <br />
            Click "+ Add" to add effects.
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={effects.map((e) => e.id)}
              strategy={verticalListSortingStrategy}
            >
              {effects.map((instance) => (
                <EffectCard
                  key={instance.id}
                  instance={instance}
                  onUpdateValue={(paramId, value) => onUpdateEffect(instance.id, paramId, value)}
                  onToggleBypass={() => onToggleBypass(instance.id)}
                  onRemove={() => onRemoveEffect(instance.id)}
                  compact={compact}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </div>

      {/* Chain info */}
      {effects.length > 0 && (
        <div
          className="px-2 py-1 border-t text-[9px]"
          style={{ borderColor: 'var(--border)', color: 'var(--text-alt)' }}
        >
          {effects.length} effect{effects.length !== 1 ? 's' : ''} •{' '}
          {effects.filter((e) => !e.bypassed).length} active
        </div>
      )}
    </div>
  );
}
