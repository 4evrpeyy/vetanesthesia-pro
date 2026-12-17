"use client";

import React, { useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Clock,
  Eye,
  Moon,
  Settings,
  Sun,
  Syringe,
  Timer,
  X,
} from "lucide-react";
import {
  AnesthesiaCase,
  AsaStatus,
  DoctorProfile,
  Species,
} from "@/types/anesthesia";
import { NumericInput } from "@/components/NumericInput";
import {
  formatDurationHms,
  kgToLbs,
  lbsToKg,
} from "@/utils/clinicalMath";

export type PhaseTab = "preop" | "monitor" | "recovery" | "record";

interface StickyHeaderBarProps {
  caseData: AnesthesiaCase;
  doctors: DoctorProfile[];
  activePhase: PhaseTab;
  popOffChecked: boolean;
  anesthesiaSeconds: number;
  countdownSeconds: number;
  isCountdownDue: boolean;
  darkMode: boolean;
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
  onSelectPhase: (phase: PhaseTab) => void;
  onUpdatePatient: (patch: Partial<AnesthesiaCase["patient"]>) => void;
  onSwitchDoctor: (doctorId: string) => void;
  onChangeTimerInterval: (mins: 1 | 3 | 5 | 10 | 15) => void;
  onToggleWakeLock: () => void;
  onToggleDarkMode: () => void;
  onOpenCrashDrugs: () => void;
  onOpenDrugLog: () => void;
  onOpenSettings: () => void;
}

const ASA_LEVELS: AsaStatus[] = ["1", "2", "3", "4", "5"];

export function StickyHeaderBar({
  caseData,
  doctors,
  activePhase,
  popOffChecked,
  anesthesiaSeconds,
  countdownSeconds,
  isCountdownDue,
  darkMode,
  wakeLockSupported,
  wakeLockActive,
  onSelectPhase,
  onUpdatePatient,
  onSwitchDoctor,
  onChangeTimerInterval,
  onToggleWakeLock,
  onToggleDarkMode,
  onOpenCrashDrugs,
  onOpenDrugLog,
  onOpenSettings,
}: StickyHeaderBarProps) {
  const [patientPopoverOpen, setPatientPopoverOpen] = useState(false);
  const [asaPopoverOpen, setAsaPopoverOpen] = useState(false);
  const { patient } = caseData;
  const weightLbs =
    patient.weightKg !== null ? kgToLbs(patient.weightKg) : null;

  const asaColor =
    patient.asa === "1" || patient.asa === "2"
      ? darkMode
        ? "border-teal-600 bg-teal-950/70 text-teal-200"
        : "border-teal-500 bg-teal-50 text-teal-800"
      : patient.asa === "3"
        ? darkMode
          ? "border-amber-500 bg-amber-950/70 text-amber-200"
          : "border-amber-400 bg-amber-50 text-amber-900"
        : darkMode
          ? "border-rose-500 bg-rose-950/80 text-rose-200"
          : "border-rose-500 bg-rose-50 text-rose-900";

  const pillBtn = `inline-flex min-h-[48px] items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold transition-colors ${
    darkMode
      ? "border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700"
      : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
  }`;

  const inputClass = `min-h-[48px] w-full rounded-xl border px-3 text-base font-medium focus:outline-none focus:ring-2 focus:ring-teal-500 ${
    darkMode
      ? "border-slate-700 bg-slate-800 text-slate-100 placeholder-slate-400"
      : "border-slate-300 bg-white text-slate-900 placeholder-slate-400"
  }`;

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-md safe-top no-print ${
        darkMode
          ? "border-slate-800 bg-slate-950/95 text-slate-100"
          : "border-slate-200 bg-white/95 text-slate-900 shadow-xs"
      }`}
    >
      <div className="mx-auto max-w-[1440px] px-3 py-2 sm:px-4">
        {/* Slim Sticky Top Surgery Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Left: Patient Pill + 1-Tap DVM Switcher */}
          <div className="relative flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAsaPopoverOpen(false);
                setPatientPopoverOpen((o) => !o);
              }}
              className={`min-h-[48px] rounded-xl border px-3 text-left transition-colors ${
                darkMode
                  ? "border-slate-700 bg-slate-900 hover:bg-slate-800"
                  : "border-slate-200 bg-slate-50 hover:bg-slate-100"
              }`}
            >
              <div className="text-sm font-extrabold leading-tight">
                {patient.name || "New Patient"}
              </div>
              <div className="text-xs opacity-75">
                {patient.species} ·{" "}
                {patient.weightKg ? `${patient.weightKg} kg` : "Tap to set wt"}
              </div>
            </button>

            <select
              value={caseData.doctorId}
              onChange={(e) => onSwitchDoctor(e.target.value)}
              aria-label="Attending DVM"
              className={`min-h-[48px] max-w-[180px] rounded-xl border px-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                darkMode
                  ? "border-slate-700 bg-slate-900 text-slate-100"
                  : "border-slate-200 bg-slate-50 text-slate-900"
              }`}
            >
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            {/* Patient Quick-Edit Popover */}
            {patientPopoverOpen && (
              <div
                className={`absolute left-0 top-14 z-50 w-80 max-w-[92vw] rounded-2xl border p-4 shadow-2xl ${
                  darkMode
                    ? "border-slate-700 bg-slate-900 text-slate-100"
                    : "border-slate-200 bg-white text-slate-900"
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-bold">Patient Details</span>
                  <button
                    type="button"
                    onClick={() => setPatientPopoverOpen(false)}
                    aria-label="Close patient popover"
                    className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-slate-500/10"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={patient.name}
                    onChange={(e) => onUpdatePatient({ name: e.target.value })}
                    placeholder="Patient Name"
                    aria-label="Patient Name"
                    className={inputClass}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={patient.species}
                      onChange={(e) =>
                        onUpdatePatient({ species: e.target.value as Species })
                      }
                      aria-label="Species"
                      className={inputClass}
                    >
                      <option value="Canine">Canine</option>
                      <option value="Feline">Feline</option>
                    </select>
                    <input
                      type="text"
                      value={patient.techInitials}
                      onChange={(e) =>
                        onUpdatePatient({
                          techInitials: e.target.value.toUpperCase(),
                        })
                      }
                      placeholder="Tech Initials"
                      maxLength={5}
                      aria-label="Tech Initials"
                      className={`${inputClass} uppercase`}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="mb-0.5 block text-xs opacity-70">
                        Weight (kg)
                      </span>
                      <NumericInput
                        value={patient.weightKg}
                        onChange={(kg) => onUpdatePatient({ weightKg: kg })}
                        placeholder="kg"
                        ariaLabel="Weight in kg"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <span className="mb-0.5 block text-xs opacity-70">
                        Weight (lbs)
                      </span>
                      <NumericInput
                        value={weightLbs}
                        onChange={(lbs) =>
                          onUpdatePatient({
                            weightKg: lbs !== null ? lbsToKg(lbs) : null,
                          })
                        }
                        placeholder="lbs"
                        ariaLabel="Weight in lbs"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    value={patient.procedure}
                    onChange={(e) =>
                      onUpdatePatient({ procedure: e.target.value })
                    }
                    placeholder="Procedure"
                    aria-label="Procedure"
                    className={inputClass}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Center: ASA + CPR + Timers */}
          <div className="relative flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setPatientPopoverOpen(false);
                setAsaPopoverOpen((o) => !o);
              }}
              className={`min-h-[48px] rounded-xl border px-3 text-xs font-extrabold ${asaColor}`}
            >
              ASA {patient.asa}
              {patient.asaEmergency ? "E" : ""}
            </button>

            {asaPopoverOpen && (
              <div
                className={`absolute left-0 top-14 z-50 w-64 rounded-2xl border p-3 shadow-2xl ${
                  darkMode
                    ? "border-slate-700 bg-slate-900 text-slate-100"
                    : "border-slate-200 bg-white text-slate-900"
                }`}
              >
                <div className="mb-2 text-xs font-bold uppercase opacity-70">
                  Select ASA Status
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {ASA_LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        onUpdatePatient({ asa: lvl });
                        setAsaPopoverOpen(false);
                      }}
                      className={`min-h-[48px] rounded-xl border text-sm font-extrabold ${
                        patient.asa === lvl
                          ? "border-teal-600 bg-teal-600 text-white"
                          : "border-slate-300 dark:border-slate-700"
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePatient({ asaEmergency: !patient.asaEmergency })
                    }
                    className={`min-h-[44px] flex-1 rounded-xl border px-3 text-xs font-bold ${
                      patient.asaEmergency
                        ? "border-rose-600 bg-rose-600 text-white"
                        : "border-slate-300 dark:border-slate-700"
                    }`}
                  >
                    Emergency (E): {patient.asaEmergency ? "ON" : "OFF"}
                  </button>
                  {Number(patient.asa) >= 3 && (
                    <button
                      type="button"
                      onClick={() => {
                        onChangeTimerInterval(3);
                        setAsaPopoverOpen(false);
                      }}
                      className="min-h-[44px] rounded-xl bg-amber-500 px-3 text-xs font-extrabold text-slate-950"
                    >
                      3m Timer
                    </button>
                  )}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() =>
                onUpdatePatient({
                  cprStatus:
                    patient.cprStatus === "FULL CPR" ? "DNR" : "FULL CPR",
                })
              }
              className={`min-h-[48px] rounded-xl border px-3 text-xs font-extrabold tracking-wide ${
                patient.cprStatus === "FULL CPR"
                  ? darkMode
                    ? "border-sky-600 bg-sky-950/70 text-sky-200"
                    : "border-sky-500 bg-sky-50 text-sky-800"
                  : "border-rose-600 bg-rose-600 text-white"
              }`}
            >
              {patient.cprStatus}
            </button>

            <div
              className={`flex min-h-[48px] items-center gap-1.5 rounded-xl border px-2.5 text-xs ${
                darkMode
                  ? "border-slate-700 bg-slate-900"
                  : "border-slate-200 bg-slate-50"
              }`}
            >
              <Clock className="h-4 w-4 text-teal-500" />
              <span className="font-mono text-sm font-bold tabular-nums">
                {formatDurationHms(anesthesiaSeconds)}
              </span>
            </div>

            <div
              className={`flex min-h-[48px] items-center gap-1.5 rounded-xl border px-2.5 text-xs ${
                isCountdownDue
                  ? "animate-pulse border-amber-500 bg-amber-500 text-slate-950 font-extrabold"
                  : darkMode
                    ? "border-slate-700 bg-slate-900"
                    : "border-slate-200 bg-slate-50"
              }`}
            >
              <Timer className="h-4 w-4" />
              <span className="font-mono text-sm font-bold tabular-nums">
                {formatDurationHms(countdownSeconds)}
              </span>
              <select
                value={caseData.timerIntervalMinutes}
                onChange={(e) =>
                  onChangeTimerInterval(
                    Number(e.target.value) as 1 | 3 | 5 | 10 | 15
                  )
                }
                aria-label="Monitoring timer interval"
                className="bg-transparent text-xs font-bold focus:outline-none"
              >
                {[1, 3, 5, 10, 15].map((m) => (
                  <option
                    key={m}
                    value={m}
                    className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {m}m
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Right: CRASH, + Drug, Awake, Dark, Settings */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenCrashDrugs}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 text-xs font-extrabold tracking-wide text-white shadow-sm hover:bg-rose-700 active:bg-rose-800"
            >
              <AlertOctagon className="h-4 w-4" />
              CRASH
            </button>

            <button
              type="button"
              onClick={onOpenDrugLog}
              className={pillBtn}
            >
              <Syringe className="h-4 w-4 text-sky-500" />
              <span>+ Drug</span>
              {caseData.drugLog.length > 0 && (
                <span className="rounded-full bg-sky-600 px-1.5 py-0.5 text-[11px] font-extrabold text-white">
                  {caseData.drugLog.length}
                </span>
              )}
            </button>

            {wakeLockSupported && (
              <button
                type="button"
                onClick={onToggleWakeLock}
                aria-label="Keep Screen Awake"
                className={`inline-flex min-h-[48px] items-center gap-1 rounded-xl border px-2.5 text-xs font-bold ${
                  wakeLockActive
                    ? "border-teal-600 bg-teal-600 text-white"
                    : darkMode
                      ? "border-slate-700 bg-slate-800 text-slate-300"
                      : "border-slate-200 bg-slate-50 text-slate-700"
                }`}
              >
                <Eye className="h-4 w-4" />
                <span className="hidden sm:inline">Awake</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label="Toggle Low-Light Surgery Mode"
              className={`inline-flex h-[48px] w-[48px] items-center justify-center rounded-xl border ${
                darkMode
                  ? "border-slate-700 bg-slate-800 text-amber-300"
                  : "border-slate-200 bg-slate-50 text-slate-700"
              }`}
            >
              {darkMode ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Clinic and Doctor Settings"
              className={`inline-flex h-[48px] w-[48px] items-center justify-center rounded-xl border ${
                darkMode
                  ? "border-slate-700 bg-slate-800 text-slate-200"
                  : "border-slate-200 bg-slate-50 text-slate-700"
              }`}
            >
              <Settings className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 4 Simple Phase Tabs */}
        <nav
          aria-label="Anesthesia Phases"
          className="mt-2 grid grid-cols-4 gap-1.5"
        >
          {(
            [
              { id: "preop", label: "1. Pre-Op" },
              { id: "monitor", label: "2. Live Monitor" },
              { id: "recovery", label: "3. Recovery" },
              { id: "record", label: "4. Record & Print" },
            ] as Array<{ id: PhaseTab; label: string }>
          ).map((tab) => {
            const active = activePhase === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectPhase(tab.id)}
                className={`flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-bold transition-colors sm:text-sm ${
                  active
                    ? "border-teal-600 bg-teal-600 text-white shadow-xs"
                    : darkMode
                      ? "border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800"
                      : "border-slate-200 bg-slate-100/80 text-slate-700 hover:bg-slate-200/70"
                }`}
              >
                <span className="truncate">{tab.label}</span>
                {tab.id === "preop" && !popOffChecked && (
                  <span
                    className="inline-flex items-center gap-0.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950"
                    title="Pop-Off Valve Unchecked"
                  >
                    <AlertTriangle className="h-3 w-3" />
                    <span className="hidden md:inline">Pop-Off</span>
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
