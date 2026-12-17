"use client";

import React from "react";
import { ArrowRight, ClipboardCheck, Stethoscope } from "lucide-react";
import {
  AnesthesiaCase,
  ChecklistItemConfig,
  PreOpChecklistState,
  Species,
} from "@/types/anesthesia";
import { NumericInput } from "@/components/NumericInput";
import { kgToLbs, lbsToKg } from "@/utils/clinicalMath";

interface PreOpPhaseProps {
  caseData: AnesthesiaCase;
  template: ChecklistItemConfig[];
  onUpdatePatient: (patch: Partial<AnesthesiaCase["patient"]>) => void;
  onUpdateChecklist: (next: PreOpChecklistState) => void;
  onStartLiveMonitor: () => void;
  darkMode: boolean;
}

const IV_GAUGES = ["18G", "20G", "22G", "24G"];
const IV_SITES = ["L Cephalic", "R Cephalic", "L Saphenous", "R Saphenous"];
const CUFF_SIZES = ["#1", "#2", "#3", "#4", "#5"];
const WARMING_METHODS = [
  "Bair Hugger",
  "HotDog",
  "Warm Water Blanket",
  "Bair Hugger + Fluid Warmer",
  "None",
];

export function PreOpPhase({
  caseData,
  template,
  onUpdatePatient,
  onUpdateChecklist,
  onStartLiveMonitor,
  darkMode,
}: PreOpPhaseProps) {
  const { patient, preOpChecklist, tempUnit } = caseData;
  const weightLbs =
    patient.weightKg !== null ? kgToLbs(patient.weightKg) : null;

  const toggleItem = (id: string) => {
    onUpdateChecklist({
      ...preOpChecklist,
      checked: {
        ...preOpChecklist.checked,
        [id]: !preOpChecklist.checked[id],
      },
    });
  };

  const updateField = <K extends keyof PreOpChecklistState>(
    key: K,
    value: PreOpChecklistState[K]
  ) => {
    onUpdateChecklist({
      ...preOpChecklist,
      [key]: value,
    });
  };

  const cardClass = `rounded-2xl border p-4 sm:p-5 ${
    darkMode
      ? "border-slate-800 bg-slate-900/90 text-slate-100"
      : "border-slate-200 bg-white text-slate-900 shadow-xs"
  }`;

  const inputClass = `min-h-[48px] w-full rounded-xl border px-3 text-base font-medium focus:outline-none focus:ring-2 focus:ring-teal-500 ${
    darkMode
      ? "border-slate-700 bg-slate-800 text-slate-100 placeholder-slate-400"
      : "border-slate-300 bg-white text-slate-900 placeholder-slate-400"
  }`;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Card 1: Patient & Equipment Setup */}
        <section className={cardClass}>
          <div className="mb-3.5 flex items-center gap-2">
            <Stethoscope className="h-5 w-5 text-teal-500" />
            <h2 className="text-base font-bold">Patient & Equipment Setup</h2>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold opacity-75">
                  Patient Name
                </label>
                <input
                  type="text"
                  value={patient.name}
                  onChange={(e) => onUpdatePatient({ name: e.target.value })}
                  placeholder="e.g., Bella"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold opacity-75">
                  Species
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(["Canine", "Feline"] as Species[]).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => onUpdatePatient({ species: sp })}
                      className={`min-h-[48px] rounded-xl border text-sm font-bold transition-colors ${
                        patient.species === sp
                          ? "border-teal-600 bg-teal-600 text-white"
                          : darkMode
                            ? "border-slate-700 bg-slate-800 text-slate-200"
                            : "border-slate-200 bg-slate-50 text-slate-800"
                      }`}
                    >
                      {sp}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold opacity-75">
                  Weight (kg)
                </label>
                <NumericInput
                  value={patient.weightKg}
                  onChange={(kg) => onUpdatePatient({ weightKg: kg })}
                  placeholder="22"
                  ariaLabel="Pre-Op Weight in kg"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold opacity-75">
                  Weight (lbs)
                </label>
                <NumericInput
                  value={weightLbs}
                  onChange={(lbs) =>
                    onUpdatePatient({
                      weightKg: lbs !== null ? lbsToKg(lbs) : null,
                    })
                  }
                  placeholder="48.5"
                  ariaLabel="Pre-Op Weight in lbs"
                  className={inputClass}
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="mb-1 block text-xs font-semibold opacity-75">
                  Tech Initials
                </label>
                <input
                  type="text"
                  value={patient.techInitials}
                  onChange={(e) =>
                    onUpdatePatient({
                      techInitials: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="PT"
                  maxLength={5}
                  className={`${inputClass} uppercase`}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold opacity-75">
                Procedure
              </label>
              <input
                type="text"
                value={patient.procedure}
                onChange={(e) => onUpdatePatient({ procedure: e.target.value })}
                placeholder="e.g., Ovariohysterectomy, Dental Prophy"
                className={inputClass}
              />
            </div>

            {/* Baseline T/P/R */}
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-semibold opacity-75">
                  Base Temp (°{tempUnit})
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={preOpChecklist.baselineTemp}
                  onChange={(e) => updateField("baselineTemp", e.target.value)}
                  placeholder={tempUnit === "F" ? "101.2" : "38.4"}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold opacity-75">
                  Base HR
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={preOpChecklist.baselineHr}
                  onChange={(e) => updateField("baselineHr", e.target.value)}
                  placeholder="96"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold opacity-75">
                  Base RR
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={preOpChecklist.baselineRr}
                  onChange={(e) => updateField("baselineRr", e.target.value)}
                  placeholder="20"
                  className={inputClass}
                />
              </div>
            </div>

            {/* IV Catheter Chips */}
            <div>
              <label className="mb-1 block text-xs font-semibold opacity-75">
                IV Catheter Gauge & Site
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {IV_GAUGES.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => updateField("ivCatheterGauge", g)}
                    className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold ${
                      preOpChecklist.ivCatheterGauge === g
                        ? "border-teal-600 bg-teal-600 text-white"
                        : darkMode
                          ? "border-slate-700 bg-slate-800 text-slate-200"
                          : "border-slate-200 bg-slate-50 text-slate-800"
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {IV_SITES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => updateField("ivCatheterSite", s)}
                    className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold ${
                      preOpChecklist.ivCatheterSite === s
                        ? "border-teal-600 bg-teal-600 text-white"
                        : darkMode
                          ? "border-slate-700 bg-slate-800 text-slate-200"
                          : "border-slate-200 bg-slate-50 text-slate-800"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-semibold opacity-75">
                  ET Tube (mm)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={preOpChecklist.etTubeMm}
                  onChange={(e) => updateField("etTubeMm", e.target.value)}
                  placeholder="9.0"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold opacity-75">
                  BP Cuff
                </label>
                <select
                  value={preOpChecklist.bpCuffSize}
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
                <label className="mb-1 block text-xs font-semibold opacity-75">
                  Warming
                </label>
                <select
                  value={preOpChecklist.warmingMethod}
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
        </section>

        {/* Card 2: Safety Sign-In Checklist */}
        <section className={cardClass}>
          <div className="mb-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-teal-500" />
              <h2 className="text-base font-bold">Safety Sign-In Checklist</h2>
            </div>
            <span className="text-xs font-semibold opacity-70">
              {template.filter((i) => preOpChecklist.checked[i.id]).length} /{" "}
              {template.length} Clear
            </span>
          </div>

          <div className="space-y-2.5">
            {template.map((item) => {
              const isChecked = Boolean(preOpChecklist.checked[item.id]);
              const isCritical = Boolean(item.isCriticalSafety);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  className={`flex min-h-[52px] w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-sm font-semibold transition-all ${
                    isCritical && !isChecked
                      ? darkMode
                        ? "border-amber-500 bg-amber-950/50 text-amber-200"
                        : "border-amber-400 bg-amber-50 text-amber-950"
                      : isChecked
                        ? darkMode
                          ? "border-teal-600 bg-teal-950/40 text-teal-200"
                          : "border-teal-500 bg-teal-50/80 text-teal-950"
                        : darkMode
                          ? "border-slate-700 bg-slate-800/60 text-slate-200 hover:bg-slate-800"
                          : "border-slate-200 bg-slate-50/70 text-slate-800 hover:bg-slate-100"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-sm font-extrabold ${
                      isChecked
                        ? "border-teal-600 bg-teal-600 text-white"
                        : isCritical
                          ? "border-amber-500 bg-amber-500/15 text-amber-600"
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
        </section>
      </div>

      {/* Primary Bottom CTA */}
      <div className="pt-1">
        <button
          type="button"
          onClick={onStartLiveMonitor}
          className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-teal-600 px-6 text-base font-extrabold text-white shadow-md transition-colors hover:bg-teal-700 active:bg-teal-800"
        >
          <span>Mark Induced / Intubated → Start Live Monitor</span>
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
