"use client";

import React, { useEffect, useState } from "react";
import {
  AlertOctagon,
  Pause,
  Play,
  RotateCcw,
  Syringe,
  X,
} from "lucide-react";
import {
  DrugLogEntry,
  RecoverDrugCalculation,
  SharedDrugShelfItem,
  Species,
} from "@/types/anesthesia";
import {
  calculateRecoverDrugs,
  formatClockTime,
  formatDurationHms,
} from "@/utils/clinicalMath";

interface CrashDrugsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  weightKg: number | null;
  species: Species;
  patientName: string;
  techInitials: string;
  shelf: SharedDrugShelfItem[];
  onLogDrug: (entry: DrugLogEntry) => void;
  darkMode: boolean;
}

export function CrashDrugsDrawer({
  isOpen,
  onClose,
  weightKg,
  species,
  patientName,
  techInitials,
  shelf,
  onLogDrug,
  darkMode,
}: CrashDrugsDrawerProps) {
  const [cprSecondsLeft, setCprSecondsLeft] = useState(120);
  const [cprRunning, setCprRunning] = useState(false);
  const [cprCycle, setCprCycle] = useState(1);

  useEffect(() => {
    if (!cprRunning) return;
    const id = setInterval(() => {
      setCprSecondsLeft((prev) => {
        if (prev <= 1) {
          setCprCycle((c) => c + 1);
          return 120;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [cprRunning]);

  if (!isOpen) return null;

  const drugs = calculateRecoverDrugs(weightKg, species, shelf);

  const handleLogRecoverDrug = (drug: RecoverDrugCalculation) => {
    if (drug.volumeMl === null || drug.excludedForSpecies) return;
    const shelfItem = shelf.find((s) => s.id === drug.shelfDrugId);
    const now = Date.now();
    const doseNum = parseFloat(drug.doseLabel) || 0;
    onLogDrug({
      id: `crash-${now}-${Math.random().toString(36).slice(2, 6)}`,
      timestampMs: now,
      clockTime: formatClockTime(now),
      shelfDrugId: drug.shelfDrugId,
      drugName: drug.name,
      doseMgPerKg: doseNum,
      concentrationMgPerMl: shelfItem?.concentrationMgPerMl ?? 1,
      volumeMl: drug.volumeMl,
      totalMg: drug.totalMg ?? 0,
      route: drug.route,
      initials: techInitials || "CPR",
      notes: "RECOVER Emergency Drawer",
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/65">
      <div
        role="dialog"
        aria-label="CRASH DRUGS & 2-Minute CPR Drawer"
        className={`flex h-full w-full max-w-xl flex-col overflow-hidden border-l shadow-2xl ${
          darkMode
            ? "border-slate-700 bg-slate-950 text-slate-100"
            : "border-slate-200 bg-white text-slate-900"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-rose-700 px-4 py-3 text-white">
          <div className="flex items-center gap-2.5">
            <AlertOctagon className="h-6 w-6 shrink-0" />
            <div>
              <h2 className="text-base font-extrabold tracking-tight">
                RECOVER CRASH DRUGS & CPR
              </h2>
              <p className="text-xs text-rose-100">
                {patientName || "Patient"} · {species} ·{" "}
                <strong>{weightKg ? `${weightKg} kg` : "Enter Weight!"}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Crash Drugs Drawer"
            className="flex h-11 w-11 items-center justify-center rounded-lg bg-rose-800 hover:bg-rose-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 2-Minute CPR Cycle Timer */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 ${
            darkMode
              ? "border-slate-800 bg-slate-900"
              : "border-slate-200 bg-rose-50/70"
          }`}
        >
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              2-Minute CPR Cycle #{cprCycle}
            </div>
            <div className="font-mono text-3xl font-extrabold tabular-nums">
              {formatDurationHms(cprSecondsLeft)}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCprRunning((r) => !r)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-rose-600 px-4 text-sm font-bold text-white hover:bg-rose-700"
            >
              {cprRunning ? (
                <>
                  <Pause className="h-4 w-4" /> Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" /> Start CPR
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setCprRunning(false);
                setCprSecondsLeft(120);
                setCprCycle(1);
              }}
              aria-label="Reset CPR Timer"
              className={`inline-flex min-h-[44px] items-center gap-1 rounded-lg border px-3 text-sm font-semibold ${
                darkMode
                  ? "border-slate-700 bg-slate-800 text-slate-200"
                  : "border-slate-300 bg-white text-slate-800"
              }`}
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>

        {/* Drug Cards */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {!weightKg && (
            <div className="rounded-lg border border-amber-400 bg-amber-50 p-3 text-sm font-semibold text-amber-950">
              Enter patient weight (kg) in the header to calculate emergency mL volumes.
            </div>
          )}

          {drugs.map((drug) => (
            <div
              key={drug.id}
              className={`rounded-xl border p-3.5 ${
                drug.excludedForSpecies
                  ? darkMode
                    ? "border-amber-700 bg-amber-950/30"
                    : "border-amber-300 bg-amber-50"
                  : darkMode
                    ? "border-slate-800 bg-slate-900"
                    : "border-slate-200 bg-slate-50/70"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold">{drug.name}</div>
                  <div className="text-xs opacity-75">
                    {drug.doseLabel} · Shelf: {drug.concentrationLabel} ·{" "}
                    {drug.route}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    {drug.excludedForSpecies ? (
                      <span className="rounded bg-amber-500/20 px-2 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
                        EXCLUDED (FELINE)
                      </span>
                    ) : (
                      <>
                        <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400">
                          {drug.volumeMl !== null ? `${drug.volumeMl} mL` : "—"}
                        </div>
                        {drug.totalMg !== null && (
                          <div className="text-[11px] opacity-70">
                            ({drug.totalMg} mg)
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {!drug.excludedForSpecies && drug.volumeMl !== null && (
                    <button
                      type="button"
                      onClick={() => handleLogRecoverDrug(drug)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-teal-600 px-3 text-xs font-bold text-white hover:bg-teal-700 touch-manipulation"
                    >
                      <Syringe className="h-4 w-4" />
                      Log Given
                    </button>
                  )}
                </div>
              </div>

              {drug.caution && (
                <p className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-300">
                  {drug.caution}
                </p>
              )}
            </div>
          ))}
        </div>

        <div
          className={`border-t px-4 py-2.5 text-[11px] opacity-75 ${
            darkMode ? "border-slate-800 bg-slate-900" : "border-slate-200 bg-slate-50"
          }`}
        >
          Verify all emergency doses and concentrations against vial labels and attending DVM orders.
        </div>
      </div>
    </div>
  );
}
