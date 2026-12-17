"use client";

import React, { useMemo, useState } from "react";
import { Plus, Syringe, Trash2 } from "lucide-react";
import {
  DrugLogEntry,
  DrugRoute,
  QuickDrugPreset,
  SharedDrugShelfItem,
} from "@/types/anesthesia";
import { CollapsibleSection } from "@/components/CollapsibleSection";
import { NumericInput } from "@/components/NumericInput";
import {
  aggregateDrugVolumes,
  calculateDrugDose,
  formatClockTime,
} from "@/utils/clinicalMath";

interface DrugLogSectionProps {
  drugLog: DrugLogEntry[];
  shelf: SharedDrugShelfItem[];
  quickPresets: QuickDrugPreset[];
  weightKg: number | null;
  techInitials: string;
  isOpen: boolean;
  onToggle: () => void;
  onAddDrug: (entry: DrugLogEntry) => void;
  onDeleteDrug: (id: string) => void;
  darkMode: boolean;
}

const ROUTES: DrugRoute[] = ["IV", "IM", "SQ", "CRI", "Local Block", "IT"];

export function DrugLogSection({
  drugLog,
  shelf,
  quickPresets,
  weightKg,
  techInitials,
  isOpen,
  onToggle,
  onAddDrug,
  onDeleteDrug,
  darkMode,
}: DrugLogSectionProps) {
  const [selectedDrugId, setSelectedDrugId] = useState<string>(
    shelf[0]?.id ?? "hydromorphone"
  );
  const selectedShelfDrug =
    shelf.find((d) => d.id === selectedDrugId) ?? shelf[0];

  const [customDose, setCustomDose] = useState<number | null>(
    selectedShelfDrug?.defaultDoseMgPerKg ?? 0.1
  );
  const [customRoute, setCustomRoute] = useState<DrugRoute>(
    selectedShelfDrug?.defaultRoute ?? "IV"
  );
  const [customNotes, setCustomNotes] = useState("");

  const handleSelectDrug = (id: string) => {
    setSelectedDrugId(id);
    const found = shelf.find((d) => d.id === id);
    if (found) {
      setCustomDose(found.defaultDoseMgPerKg);
      setCustomRoute(found.defaultRoute);
    }
  };

  const previewCalc = useMemo(() => {
    if (!selectedShelfDrug || customDose === null) {
      return { volumeMl: 0, totalMg: 0 };
    }
    return calculateDrugDose(
      weightKg,
      customDose,
      selectedShelfDrug.concentrationMgPerMl,
      selectedShelfDrug.isVolumeBased
    );
  }, [selectedShelfDrug, customDose, weightKg]);

  const handleQuickAdd = (preset: QuickDrugPreset) => {
    const shelfItem = shelf.find((d) => d.id === preset.shelfDrugId);
    if (!shelfItem) return;
    const { volumeMl, totalMg } = calculateDrugDose(
      weightKg,
      preset.doseMgPerKg,
      shelfItem.concentrationMgPerMl,
      shelfItem.isVolumeBased
    );
    const now = Date.now();
    onAddDrug({
      id: `drug-${now}-${Math.random().toString(36).slice(2, 6)}`,
      timestampMs: now,
      clockTime: formatClockTime(now),
      shelfDrugId: shelfItem.id,
      drugName: shelfItem.name,
      doseMgPerKg: preset.doseMgPerKg,
      concentrationMgPerMl: shelfItem.concentrationMgPerMl,
      volumeMl,
      totalMg,
      route: preset.route,
      initials: techInitials || "TECH",
    });
  };

  const handleCustomAdd = () => {
    if (!selectedShelfDrug || customDose === null || customDose <= 0) return;
    const now = Date.now();
    onAddDrug({
      id: `drug-${now}-${Math.random().toString(36).slice(2, 6)}`,
      timestampMs: now,
      clockTime: formatClockTime(now),
      shelfDrugId: selectedShelfDrug.id,
      drugName: selectedShelfDrug.name,
      doseMgPerKg: customDose,
      concentrationMgPerMl: selectedShelfDrug.concentrationMgPerMl,
      volumeMl: previewCalc.volumeMl,
      totalMg: previewCalc.totalMg,
      route: customRoute,
      initials: techInitials || "TECH",
      notes: customNotes.trim() || undefined,
    });
    setCustomNotes("");
  };

  const totals = useMemo(() => aggregateDrugVolumes(drugLog), [drugLog]);

  const inputClass = `h-11 rounded-lg border px-3 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 ${
    darkMode
      ? "border-slate-700 bg-slate-800 text-slate-100 placeholder-slate-400"
      : "border-slate-300 bg-white text-slate-900 placeholder-slate-400"
  }`;

  const summaryBadges = (
    <div className="flex flex-wrap items-center gap-1.5">
      <span
        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
          darkMode
            ? "border-slate-700 bg-slate-800 text-slate-200"
            : "border-slate-200 bg-slate-100 text-slate-700"
        }`}
      >
        {drugLog.length} {drugLog.length === 1 ? "Entry" : "Entries"}
      </span>
      {totals.length > 0 && (
        <span
          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
            darkMode
              ? "border-sky-800 bg-sky-950/70 text-sky-300"
              : "border-sky-200 bg-sky-50 text-sky-700"
          }`}
        >
          {totals.length} {totals.length === 1 ? "Agent" : "Agents"} Used
        </span>
      )}
    </div>
  );

  return (
    <CollapsibleSection
      title="Running Anesthetic Drug & Bolus Log"
      icon={<Syringe className="h-5 w-5 text-sky-500" />}
      isOpen={isOpen}
      onToggle={onToggle}
      summaryBadges={summaryBadges}
      darkMode={darkMode}
    >
      <div className="space-y-4">
        {!weightKg && (
          <div
            className={`rounded-lg border px-3 py-2 text-xs font-medium ${
              darkMode
                ? "border-amber-700 bg-amber-950/40 text-amber-200"
                : "border-amber-300 bg-amber-50 text-amber-900"
            }`}
          >
            Enter patient weight (kg or lbs) in the top header to auto-calculate mL volumes.
          </div>
        )}

        {/* 1-Tap Quick-Add Chips */}
        <div>
          <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide opacity-70">
            1-Tap Doctor Quick-Add
          </div>
          <div className="flex flex-wrap gap-2">
            {quickPresets.map((preset, idx) => {
              const shelfItem = shelf.find((d) => d.id === preset.shelfDrugId);
              const calc = shelfItem
                ? calculateDrugDose(
                    weightKg,
                    preset.doseMgPerKg,
                    shelfItem.concentrationMgPerMl,
                    shelfItem.isVolumeBased
                  )
                : { volumeMl: 0, totalMg: 0 };
              return (
                <button
                  key={`${preset.shelfDrugId}-${idx}`}
                  type="button"
                  onClick={() => handleQuickAdd(preset)}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors touch-manipulation ${
                    darkMode
                      ? "border-slate-700 bg-slate-800 text-slate-100 hover:border-teal-500 hover:bg-slate-700"
                      : "border-slate-200 bg-slate-50 text-slate-800 hover:border-teal-500 hover:bg-teal-50"
                  }`}
                >
                  <Plus className="h-3.5 w-3.5 text-teal-500" />
                  <span>{preset.label}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${
                      darkMode
                        ? "bg-teal-950 text-teal-300"
                        : "bg-teal-100 text-teal-800"
                    }`}
                  >
                    {weightKg ? `${calc.volumeMl} mL` : preset.route}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Shelf Drug Adder */}
        <div
          className={`grid grid-cols-1 gap-2.5 rounded-lg border p-3 sm:grid-cols-12 sm:items-end ${
            darkMode
              ? "border-slate-800 bg-slate-950/60"
              : "border-slate-200 bg-slate-50/70"
          }`}
        >
          <div className="sm:col-span-4">
            <label className="mb-1 block text-xs font-medium opacity-75">
              Clinic Shelf Drug
            </label>
            <select
              value={selectedDrugId}
              onChange={(e) => handleSelectDrug(e.target.value)}
              className={`${inputClass} w-full`}
            >
              {shelf.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.concentrationMgPerMl} {d.unitLabel})
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium opacity-75">
              {selectedShelfDrug?.isVolumeBased ? "Dose (mL/kg)" : "Dose (mg/kg)"}
            </label>
            <NumericInput
              value={customDose}
              onChange={setCustomDose}
              className={`${inputClass} w-full`}
              ariaLabel="Drug dose"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium opacity-75">
              Route
            </label>
            <select
              value={customRoute}
              onChange={(e) => setCustomRoute(e.target.value as DrugRoute)}
              className={`${inputClass} w-full`}
            >
              {ROUTES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium opacity-75">
              Calc Volume
            </label>
            <div
              className={`flex h-11 items-center rounded-lg border px-3 text-sm font-bold ${
                darkMode
                  ? "border-slate-700 bg-slate-900 text-teal-300"
                  : "border-slate-200 bg-white text-teal-700"
              }`}
            >
              {weightKg ? `${previewCalc.volumeMl} mL` : "— mL"}
            </div>
          </div>
          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={handleCustomAdd}
              className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-700 active:bg-teal-800 touch-manipulation"
            >
              <Plus className="h-4 w-4" />
              Log Drug
            </button>
          </div>
        </div>

        {/* Drug Log Table */}
        {drugLog.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-sm">
              <thead
                className={
                  darkMode
                    ? "bg-slate-800/90 text-xs uppercase text-slate-300"
                    : "bg-slate-100 text-xs uppercase text-slate-600"
                }
              >
                <tr>
                  <th className="px-3 py-2">Time</th>
                  <th className="px-3 py-2">Agent</th>
                  <th className="px-3 py-2">Dose</th>
                  <th className="px-3 py-2">Volume</th>
                  <th className="px-3 py-2">Route</th>
                  <th className="px-3 py-2">By</th>
                  <th className="px-3 py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {drugLog.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-3 py-2 font-mono text-xs">{entry.clockTime}</td>
                    <td className="px-3 py-2 font-medium">{entry.drugName}</td>
                    <td className="px-3 py-2 text-xs">
                      {entry.totalMg > 0
                        ? `${entry.doseMgPerKg} mg/kg (${entry.totalMg} mg)`
                        : `${entry.doseMgPerKg} mL/kg`}
                    </td>
                    <td className="px-3 py-2 font-bold text-teal-600 dark:text-teal-400">
                      {entry.volumeMl} mL
                    </td>
                    <td className="px-3 py-2 text-xs">{entry.route}</td>
                    <td className="px-3 py-2 text-xs font-semibold">{entry.initials}</td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteDrug(entry.id)}
                        aria-label={`Delete ${entry.drugName}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Controlled Substance / Volume Reconciliation Totals */}
        {totals.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-semibold uppercase tracking-wide opacity-70">
              Total Volume Used:
            </span>
            {totals.map((t) => (
              <span
                key={t.drugName}
                className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                  darkMode
                    ? "border-slate-700 bg-slate-800 text-slate-200"
                    : "border-slate-200 bg-slate-100 text-slate-800"
                }`}
              >
                {t.drugName}: <strong>{t.totalMl} mL</strong>
                {t.totalMg > 0 ? ` (${t.totalMg} mg)` : ""}
              </span>
            ))}
          </div>
        )}
      </div>
    </CollapsibleSection>
  );
}
