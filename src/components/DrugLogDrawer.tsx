"use client";

import React, { useMemo, useState } from "react";
import { Plus, Syringe, Trash2, X } from "lucide-react";
import {
  DrugLogEntry,
  DrugRoute,
  QuickDrugPreset,
  SharedDrugShelfItem,
} from "@/types/anesthesia";
import { NumericInput } from "@/components/NumericInput";
import {
  aggregateDrugVolumes,
  calculateDrugDose,
  formatClockTime,
} from "@/utils/clinicalMath";

interface DrugLogDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  drugLog: DrugLogEntry[];
  shelf: SharedDrugShelfItem[];
  quickPresets: QuickDrugPreset[];
  weightKg: number | null;
  techInitials: string;
  onAddDrug: (entry: DrugLogEntry) => void;
  onDeleteDrug: (id: string) => void;
  darkMode: boolean;
}

const ROUTES: DrugRoute[] = ["IV", "IM", "SQ", "CRI", "Local Block", "IT"];

export function DrugLogDrawer({
  isOpen,
  onClose,
  drugLog,
  shelf,
  quickPresets,
  weightKg,
  techInitials,
  onAddDrug,
  onDeleteDrug,
  darkMode,
}: DrugLogDrawerProps) {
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

  const totals = useMemo(() => aggregateDrugVolumes(drugLog), [drugLog]);

  if (!isOpen) return null;

  const handleSelectDrug = (id: string) => {
    setSelectedDrugId(id);
    const found = shelf.find((d) => d.id === id);
    if (found) {
      setCustomDose(found.defaultDoseMgPerKg);
      setCustomRoute(found.defaultRoute);
    }
  };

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
    });
  };

  const inputClass = `min-h-[48px] w-full rounded-xl border px-3 text-base font-medium ${
    darkMode
      ? "border-slate-700 bg-slate-800 text-slate-100"
      : "border-slate-300 bg-white text-slate-900"
  }`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/65 no-print">
      <div
        role="dialog"
        aria-label="Running Anesthetic Drug & Bolus Log"
        className={`flex h-full w-full max-w-xl flex-col overflow-hidden border-l shadow-2xl ${
          darkMode
            ? "border-slate-700 bg-slate-950 text-slate-100"
            : "border-slate-200 bg-white text-slate-900"
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between border-b px-4 py-3 ${
            darkMode
              ? "border-slate-800 bg-slate-900"
              : "border-slate-200 bg-slate-50"
          }`}
        >
          <div className="flex items-center gap-2">
            <Syringe className="h-5 w-5 text-sky-500" />
            <div>
              <h2 className="text-base font-extrabold">
                Running Drug & Bolus Log
              </h2>
              <p className="text-xs opacity-70">
                {weightKg ? `${weightKg} kg` : "Set weight to auto-calc mL"} ·{" "}
                {drugLog.length} logged
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Drug Log Drawer"
            className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-slate-500/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {/* 1-Tap Quick-Add Chips */}
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider opacity-70">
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
                    className={`inline-flex min-h-[48px] items-center gap-2 rounded-xl border px-3 text-xs font-bold transition-colors ${
                      darkMode
                        ? "border-slate-700 bg-slate-800 text-slate-100 hover:border-teal-500"
                        : "border-slate-200 bg-slate-50 text-slate-800 hover:border-teal-500 hover:bg-teal-50"
                    }`}
                  >
                    <Plus className="h-4 w-4 text-teal-500" />
                    <span>{preset.label}</span>
                    <span className="rounded-md bg-teal-600/15 px-1.5 py-0.5 font-extrabold text-teal-600 dark:text-teal-300">
                      {weightKg ? `${calc.volumeMl} mL` : preset.route}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom Shelf Drug Adder */}
          <div
            className={`space-y-2.5 rounded-2xl border p-3.5 ${
              darkMode
                ? "border-slate-800 bg-slate-900"
                : "border-slate-200 bg-slate-50"
            }`}
          >
            <div className="text-xs font-bold uppercase tracking-wider opacity-70">
              Custom Shelf Drug
            </div>
            <select
              value={selectedDrugId}
              onChange={(e) => handleSelectDrug(e.target.value)}
              className={inputClass}
            >
              {shelf.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.concentrationMgPerMl} {d.unitLabel})
                </option>
              ))}
            </select>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <span className="mb-1 block text-xs opacity-75">
                  {selectedShelfDrug?.isVolumeBased ? "mL/kg" : "mg/kg"}
                </span>
                <NumericInput
                  value={customDose}
                  onChange={setCustomDose}
                  ariaLabel="Drug dose"
                  className={inputClass}
                />
              </div>
              <div>
                <span className="mb-1 block text-xs opacity-75">Route</span>
                <select
                  value={customRoute}
                  onChange={(e) => setCustomRoute(e.target.value as DrugRoute)}
                  className={inputClass}
                >
                  {ROUTES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col justify-end">
                <button
                  type="button"
                  onClick={handleCustomAdd}
                  className="flex min-h-[48px] items-center justify-center gap-1 rounded-xl bg-teal-600 px-3 text-sm font-extrabold text-white hover:bg-teal-700"
                >
                  <Plus className="h-4 w-4" />
                  {weightKg ? `${previewCalc.volumeMl} mL` : "Log"}
                </button>
              </div>
            </div>
          </div>

          {/* Totals Reconciliation */}
          {totals.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold uppercase opacity-70 mr-1">
                Totals:
              </span>
              {totals.map((t) => (
                <span
                  key={t.drugName}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                    darkMode
                      ? "border-slate-700 bg-slate-800"
                      : "border-slate-200 bg-slate-100"
                  }`}
                >
                  {t.drugName}: <strong>{t.totalMl} mL</strong>
                </span>
              ))}
            </div>
          )}

          {/* Logged Entries */}
          {drugLog.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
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
                    <th className="px-3 py-2">Vol</th>
                    <th className="px-3 py-2">Route</th>
                    <th className="px-3 py-2 text-right">Del</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {drugLog.map((entry) => (
                    <tr key={entry.id}>
                      <td className="px-3 py-2 font-mono text-xs">
                        {entry.clockTime}
                      </td>
                      <td className="px-3 py-2 font-semibold">
                        {entry.drugName}
                      </td>
                      <td className="px-3 py-2 font-bold text-teal-600 dark:text-teal-400">
                        {entry.volumeMl} mL
                      </td>
                      <td className="px-3 py-2 text-xs">{entry.route}</td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteDrug(entry.id)}
                          aria-label={`Delete ${entry.drugName}`}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-500/10"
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
        </div>
      </div>
    </div>
  );
}
