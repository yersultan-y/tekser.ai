"use client";

import React from "react";
import { calculateDealMetrics } from "@/lib/quant/engine";
import type { USPersonaPreset } from "@/types/domain";

interface PresetSelectorProps {
  presets: USPersonaPreset[];
  activePresetId: string | null;
  onSelectPreset: (preset: USPersonaPreset) => void;
}

export function PresetSelector({
  presets,
  activePresetId,
  onSelectPreset,
}: PresetSelectorProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-emerald-700 ring-1 ring-emerald-200">
            1-CLICK JURY FAST-TRACK (&lt;3s)
          </span>
          <h2 className="mt-1.5 text-base font-bold text-slate-900">
            Tekser.ai US Consumer Deal Presets
          </h2>
        </div>
      </div>

      <div className="space-y-3">
        {presets.map((preset) => {
          const liveMetrics = calculateDealMetrics(preset.params);
          const isActive = activePresetId === preset.id;

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset)}
              className={`group w-full rounded-xl border p-4 text-left transition-all ${
                isActive
                  ? "border-emerald-500 bg-emerald-50/40 ring-2 ring-emerald-500/20"
                  : "border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                  {preset.badge}
                </span>
                <span className="tabular-nums rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700 ring-1 ring-rose-200">
                  -$
                  {liveMetrics.totalHiddenLeakageUSD.toLocaleString("en-US", {
                    maximumFractionDigits: 0,
                  })}{" "}
                  Leakage
                </span>
              </div>

              <div className="mt-1.5 flex items-baseline justify-between gap-3">
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-700">
                  {preset.personaTitle}
                </h3>
                <span className="tabular-nums shrink-0 text-xs font-semibold text-slate-500">
                  Score: {liveMetrics.dealHealthScore}/100
                </span>
              </div>

              <ul className="mt-2 space-y-1">
                {preset.trapPreview.map((trap) => (
                  <li
                    key={trap}
                    className="flex items-center gap-1.5 text-xs text-slate-600"
                  >
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                    <span>{trap}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2.5 text-xs font-semibold">
                <span className="text-slate-500">
                  {preset.personaRole}, Age {preset.personaAge}
                </span>
                <span
                  className={
                    isActive
                      ? "text-emerald-700"
                      : "text-slate-800 group-hover:text-emerald-700"
                  }
                >
                  {isActive ? "Active Scenario ✓" : "Load Preset →"}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}