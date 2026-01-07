"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  EffectInstance,
  effectDefinitions,
  categoryInfo,
} from "@/lib/effects/EffectDefinitions";

interface EffectCardProps {
  instance: EffectInstance;
  onUpdateValue: (paramId: string, value: number) => void;
  onToggleBypass: () => void;
  onRemove: () => void;
  compact?: boolean;
}

export default function EffectCard({
  instance,
  onUpdateValue,
  onToggleBypass,
  onRemove,
  compact = false,
}: EffectCardProps) {
  const definition = effectDefinitions[instance.effectId];
  const category = categoryInfo[definition?.category || "utility"];

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: instance.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  if (!definition) {
    return null;
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded border ${compact ? "p-1.5" : "p-2"} ${
        instance.bypassed ? "opacity-50" : ""
      }`}
      {...attributes}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-1">
        {/* Drag handle */}
        <button
          {...listeners}
          className="cursor-grab active:cursor-grabbing p-0.5 rounded hover:bg-white/10"
          title="Drag to reorder"
        >
          <svg
            className="w-3 h-3"
            viewBox="0 0 24 24"
            fill="currentColor"
            style={{ color: "var(--text-alt)" }}
          >
            <circle cx="8" cy="6" r="2" />
            <circle cx="16" cy="6" r="2" />
            <circle cx="8" cy="12" r="2" />
            <circle cx="16" cy="12" r="2" />
            <circle cx="8" cy="18" r="2" />
            <circle cx="16" cy="18" r="2" />
          </svg>
        </button>

        {/* Effect name with category color */}
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <span
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ background: category.color }}
          />
          <span
            className={`font-medium truncate ${compact ? "text-[10px]" : "text-xs"}`}
            style={{ color: "var(--text)" }}
          >
            {definition.name}
          </span>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-1">
          {/* Bypass toggle */}
          <button
            onClick={onToggleBypass}
            className={`${compact ? "text-[8px] px-1" : "text-[10px] px-1.5"} py-0.5 rounded font-medium`}
            style={{
              background: instance.bypassed ? "var(--border)" : category.color,
              color: instance.bypassed ? "var(--text-alt)" : "white",
            }}
            title={instance.bypassed ? "Enable effect" : "Bypass effect"}
          >
            {instance.bypassed ? "OFF" : "ON"}
          </button>

          {/* Remove button */}
          <button
            onClick={onRemove}
            className="p-0.5 rounded hover:bg-red-500/20"
            style={{ color: "var(--text-alt)" }}
            title="Remove effect"
          >
            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Parameters */}
      {!compact && (
        <div className="space-y-1.5">
          {definition.params.map((param) => (
            <div key={param.id} className="flex items-center gap-2">
              <label
                className="text-[10px] w-14 truncate"
                style={{ color: "var(--text-alt)" }}
              >
                {param.name}
              </label>
              <input
                type="range"
                min={param.min}
                max={param.max}
                step={param.step}
                value={instance.values[param.id] ?? param.default}
                onChange={(e) =>
                  onUpdateValue(param.id, parseFloat(e.target.value))
                }
                disabled={instance.bypassed}
                className="flex-1 h-1.5 accent-current"
                style={{ accentColor: category.color }}
              />
              <span
                className="text-[9px] w-10 text-right font-mono"
                style={{ color: "var(--text-alt)" }}
              >
                {(instance.values[param.id] ?? param.default).toFixed(
                  param.step < 1 ? 2 : 0
                )}
                {param.unit && (
                  <span className="opacity-60 ml-0.5">{param.unit}</span>
                )}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Compact view: show param values inline */}
      {compact && definition.params.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1">
          {definition.params.slice(0, 2).map((param) => (
            <span
              key={param.id}
              className="text-[8px] px-1 py-0.5 rounded"
              style={{ background: "var(--surface)", color: "var(--text-alt)" }}
            >
              {param.name.slice(0, 3)}:{" "}
              {(instance.values[param.id] ?? param.default).toFixed(
                param.step < 1 ? 1 : 0
              )}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
