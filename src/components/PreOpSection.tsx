"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, ClipboardCheck } from "lucide-react";
import { ChecklistItemConfig, PreOpChecklistState, TempUnit } from "@/types/anesthesia";
import { CollapsibleSection } from "@/components/CollapsibleSection";

interface PreOpSectionProps {
  checklist: PreOpChecklistState;
  template: ChecklistItemConfig[];
  tempUnit: TempUnit;
  isOpen: boolean;
  onToggle: () => void;
  onChange: (next: PreOpChecklistState) => void;
  darkMode: boolean;
}

const IV_GAUGES = ["18G", "20G", "22G", "24G"];
const IV_SITES = ["L Cephalic", "R Cephalic", "L Saphenous", "R Saphenous"];
const CUFF_SIZES = ["#1", "#2", "#3", "#4", "#5"];
const WARMING_METHODS = [
  "Bair Hugger",
  "HotDog",
  "Warm Water Blanket",
  "Bear Hugger + Fluid Warmer",
  "None",
];

export function PreOpSection({
  checklist,
  template,
  tempUnit,
  isOpen,
  onToggle,
  onChange,
  darkMode,
}: PreOpSectionProps) {
  const checkedCount = template.filter((item) => checklist.checked[item.id]).length;
  const totalCount = template.length;
  const popOffItem = template.find((item) => item.isCriticalSafety);
  const popOffChecked = popOffItem ? Boolean(checklist.checked[popOffItem.id]) : true;

  const toggleItem = (id: string) => {
    onChange({
      ...checklist,
      checked: {
        ...checklist.checked,
        [id]: !checklist.checked[id],
      },
    });
  };

  const updateField = <K extends keyof PreOpChecklistState>(
    key: K,
    value: PreOpChecklistState[K]
  ) => {
    onChange({
      ...checklist,
      [key]: value,
    });
  };

  const inputClass = `h-11 w-full rounded-lg border px-3 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 ${
    darkMode
      ? "border-slate-700 bg-slate-800 text-slate-100 placeholder-slate-400"
      : "border-slate-300 bg-white text-slate-900 placeholder-slate-400"
  }`;

  const summaryBadges = (
    <div className="flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
          checkedCount === totalCount
            ? darkMode
              ? "bg-teal-950/80 text-teal-300 border border-teal-700"
              : "bg-teal-50 text-teal-700 border border-teal-200"
            : darkMode
              ? "bg-slate-800 text-slate-300 border border-slate-700"
              : "bg-slate-100 text-slate-700 border border-slate-200"
        }`}
      >
        {checkedCount}/{totalCount} Clear
      </span>
      {popOffChecked ? (
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            darkMode
              ? "bg-emerald-950/80 text-emerald-300 border border-emerald-700"
              : "bg-emerald-50 text-emerald-700 border border-emerald-200"
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Pop-Off Open
        </span>
      ) : (
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            darkMode
              ? "bg-amber-950/90 text-amber-300 border border-amber-600"
              : "bg-amber-100 text-amber-900 border border-amber-300"
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          Pop-Off Unchecked
        </span>
      )}
    </div>
  );

  return (
    <CollapsibleSection
      title="Pre-Op Equipment & Safety Sign-In"
      icon={<ClipboardCheck className="h-5 w-5 text-teal-500" />}
      isOpen={isOpen}
      onToggle={onToggle}
      summaryBadges={summaryBadges}
      darkMode={darkMode}
    >
      <div className="space-y-4">
        {/* Checklist Grid */}
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {template.map((item) => {
            const isChecked = Boolean(checklist.checked[item.id]);
            const isCritical = Boolean(item.isCriticalSafety);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                className={`flex min-h-[48px] items-center gap-3 rounded-lg border px-3.5 py-2 text-left text-sm font-medium transition-all touch-manipulation ${
                  isCritical && !isChecked
                    ? darkMode
                      ? "border-amber-500/80 bg-amber-950/40 text-amber-200"
                      : "border-amber-400 bg-amber-50 text-amber-950"
                    : isChecked
                      ? darkMode
                        ? "border-teal-600/70 bg-teal-950/40 text-teal-200"
                        : "border-teal-500 bg-teal-50/70 text-teal-950"
                      : darkMode
                        ? "border-slate-700 bg-slate-800/60 text-slate-200 hover:bg-slate-800"
                        : "border-slate-200 bg-slate-50/70 text-slate-800 hover:bg-slate-100"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border text-xs font-bold ${
                    isChecked
                      ? "border-teal-600 bg-teal-600 text-white"
                      : isCritical
                        ? "border-amber-500 bg-amber-500/10 text-amber-600"
                        : darkMode
                          ? "border-slate-600 bg-slate-900"
                          : "border-slate-300 bg-white"
                  }`}
                >
                  {isChecked ? "✓" : isCritical ? "!" : ""}
                </span>
                <span className="leading-snug">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Baseline & Equipment Details */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">
              Base Temp (°{tempUnit})
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={checklist.baselineTemp}
              onChange={(e) => updateField("baselineTemp", e.target.value)}
              placeholder={tempUnit === "F" ? "101.2" : "38.4"}
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">
              Base HR (bpm)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={checklist.baselineHr}
              onChange={(e) => updateField("baselineHr", e.target.value)}
              placeholder="96"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">
              Base RR (rpm)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={checklist.baselineRr}
              onChange={(e) => updateField("baselineRr", e.target.value)}
              placeholder="20"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">
              ET Tube (mm)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={checklist.etTubeMm}
              onChange={(e) => updateField("etTubeMm", e.target.value)}
              placeholder="9.0"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">
              IV Catheter
            </label>
            <select
              value={checklist.ivCatheterGauge}
              onChange={(e) => updateField("ivCatheterGauge", e.target.value)}
              className={inputClass}
            >
              {IV_GAUGES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">
              IV Site
            </label>
            <select
              value={checklist.ivCatheterSite}
              onChange={(e) => updateField("ivCatheterSite", e.target.value)}
              className={inputClass}
            >
              {IV_SITES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">
              BP Cuff
            </label>
            <select
              value={checklist.bpCuffSize}
              onChange={(e) => updateField("bpCuffSize", e.target.value)}
              className={inputClass}
            >
              {CUFF_SIZES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">
              O₂ Tank PSI
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={checklist.o2TankPsi}
              onChange={(e) => updateField("o2TankPsi", e.target.value)}
              placeholder="1800"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">
              BP Cuff Limb Site
            </label>
            <input
              type="text"
              value={checklist.bpCuffSite}
              onChange={(e) => updateField("bpCuffSite", e.target.value)}
              placeholder="L Forelimb / Tail Base"
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">
              Active Warming Method
            </label>
            <select
              value={checklist.warmingMethod}
              onChange={(e) => updateField("warmingMethod", e.target.value)}
              className={inputClass}
            >
              {WARMING_METHODS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </CollapsibleSection>
  );
}
