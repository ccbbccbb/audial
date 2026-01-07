"use client";

import { Preset, categoryInfo, applyPresetParams } from "@/lib/presets/PresetSchema";
import { useState } from "react";

interface PresetCardProps {
  preset: Preset;
  onInsert: (code: string) => void;
  compact?: boolean;
}

export default function PresetCard({ preset, onInsert, compact = false }: PresetCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [paramValues, setParamValues] = useState<Record<string, number | string>>(
    preset.defaultValues
  );

  const category = categoryInfo[preset.category];

  const handleInsert = () => {
    const code = applyPresetParams(preset, paramValues);
    onInsert(code);
  };

  const handleParamChange = (paramId: string, value: number | string) => {
    setParamValues((prev) => ({ ...prev, [paramId]: value }));
  };

  if (compact) {
    return (
      <button
        onClick={handleInsert}
        className="w-full px-2 py-1.5 rounded border text-left hover:border-current transition-colors group"
        style={{ borderColor: "var(--border)" }}
      >
        <div className="flex items-center gap-1.5">
          <span
            className="w-5 h-5 rounded flex items-center justify-center text-[10px]"
            style={{ background: category.color, color: "white" }}
          >
            {category.icon}
          </span>
          <span className="text-xs font-medium truncate" style={{ color: "var(--text)" }}>
            {preset.name}
          </span>
        </div>
      </button>
    );
  }

  return (
    <div
      className="rounded border overflow-hidden"
      style={{ borderColor: isExpanded ? category.color : "var(--border)" }}
    >
      {/* Header */}
      <div
        className="flex items-center gap-2 px-3 py-2 cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
        style={{ background: isExpanded ? `${category.color}15` : "transparent" }}
      >
        <span
          className="w-6 h-6 rounded flex items-center justify-center text-xs"
          style={{ background: category.color, color: "white" }}
        >
          {category.icon}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium" style={{ color: "var(--text)" }}>
              {preset.name}
            </span>
            <span
              className="text-[9px] px-1.5 py-0.5 rounded"
              style={{ background: category.color, color: "white" }}
            >
              {category.name}
            </span>
          </div>
          <div className="text-[10px] truncate" style={{ color: "var(--text-alt)" }}>
            {preset.description}
          </div>
        </div>
        <svg
          className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          style={{ color: "var(--text-alt)" }}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </div>

      {/* Expanded content */}
      {isExpanded && (
        <div className="px-3 py-2 space-y-2 border-t" style={{ borderColor: "var(--border)" }}>
          {/* Tags */}
          {preset.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {preset.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-[9px] px-1.5 py-0.5 rounded"
                  style={{ background: "var(--surface)", color: "var(--text-alt)" }}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Parameters */}
          {preset.params.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[10px] font-medium" style={{ color: "var(--text-alt)" }}>
                Parameters
              </span>
              {preset.params.map((param) => (
                <div key={param.id} className="flex items-center gap-2">
                  <label
                    className="text-[10px] w-16 truncate"
                    style={{ color: "var(--text-alt)" }}
                    title={param.description}
                  >
                    {param.name}
                  </label>
                  {param.type === "number" && (
                    <>
                      <input
                        type="range"
                        min={param.min}
                        max={param.max}
                        step={param.step || 1}
                        value={paramValues[param.id] as number ?? param.default}
                        onChange={(e) =>
                          handleParamChange(param.id, parseFloat(e.target.value))
                        }
                        className="flex-1 h-1.5"
                        style={{ accentColor: category.color }}
                      />
                      <span
                        className="text-[9px] w-10 text-right font-mono"
                        style={{ color: "var(--text-alt)" }}
                      >
                        {typeof paramValues[param.id] === "number"
                          ? (paramValues[param.id] as number).toFixed(
                              param.step && param.step < 1 ? 2 : 0
                            )
                          : param.default}
                      </span>
                    </>
                  )}
                  {param.type === "string" && (
                    <input
                      type="text"
                      value={paramValues[param.id] as string ?? param.default}
                      onChange={(e) => handleParamChange(param.id, e.target.value)}
                      className="flex-1 px-1.5 py-0.5 text-[10px] rounded border bg-transparent"
                      style={{ borderColor: "var(--border)", color: "var(--text)" }}
                    />
                  )}
                  {param.type === "select" && param.options && (
                    <select
                      value={paramValues[param.id] as string ?? param.default}
                      onChange={(e) => handleParamChange(param.id, e.target.value)}
                      className="flex-1 px-1.5 py-0.5 text-[10px] rounded border bg-transparent"
                      style={{ borderColor: "var(--border)", color: "var(--text)" }}
                    >
                      {param.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Insert button */}
          <button
            onClick={handleInsert}
            className="w-full px-3 py-1.5 text-xs font-medium rounded transition-colors"
            style={{ background: category.color, color: "white" }}
          >
            Insert Code
          </button>
        </div>
      )}
    </div>
  );
}
