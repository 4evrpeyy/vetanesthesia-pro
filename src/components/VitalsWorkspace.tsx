"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Columns3,
  Edit3,
  Minus,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  BpMode,
  ColumnVisibility,
  CrtStatus,
  EventType,
  EyePosition,
  GasAgent,
  JawTone,
  MucousMembrane,
  PlaneLevel,
  Species,
  SurgicalEvent,
  TempUnit,
  ThresholdSettings,
  VentilationMode,
  VitalAlert,
  VitalRow,
} from "@/types/anesthesia";
import { FULL_COLUMNS, SIMPLE_COLUMNS } from "@/data/defaults";
import {
  AAHA_TROUBLESHOOTING_CHECKLISTS,
  calculateMap,
  evaluateVitalAlerts,
  formatClockTime,
} from "@/utils/clinicalMath";
import { NumericInput } from "@/components/NumericInput";

interface VitalsWorkspaceProps {
  vitals: VitalRow[];
  events: SurgicalEvent[];
  species: Species;
  weightKg: number | null;
  bpMode: BpMode;
  tempUnit: TempUnit;
  gasAgent: GasAgent;
  columns: ColumnVisibility;
  thresholds: ThresholdSettings;
  selectedRowId: string | null;
  onSelectRow: (id: string | null) => void;
  onLogEvent: (type: EventType, notes?: string) => void;
  onAddVitalRow: (row: VitalRow) => void;
  onUpdateVitalRow: (row: VitalRow) => void;
  onDeleteVitalRow: (id: string) => void;
  onChangeColumns: (cols: ColumnVisibility) => void;
  onChangeBpMode: (mode: BpMode) => void;
  onChangeTempUnit: (unit: TempUnit) => void;
  onChangeGasAgent: (agent: GasAgent) => void;
  darkMode: boolean;
}

const EVENT_BUTTONS: Array<{ type: EventType; colorClass: string }> = [
  { type: "Premed", colorClass: "border-slate-300 dark:border-slate-700" },
  { type: "Induced", colorClass: "border-sky-400 text-sky-700 dark:text-sky-300" },
  { type: "Intubated", colorClass: "border-teal-500 text-teal-700 dark:text-teal-300 font-bold" },
  { type: "Incision", colorClass: "border-indigo-400 text-indigo-700 dark:text-indigo-300" },
  { type: "Closure", colorClass: "border-indigo-300 text-indigo-700 dark:text-indigo-300" },
  { type: "Fluid Bolus", colorClass: "border-cyan-400 text-cyan-700 dark:text-cyan-300" },
  { type: "Drug / Med", colorClass: "border-violet-400 text-violet-700 dark:text-violet-300" },
  { type: "Gas Off", colorClass: "border-amber-400 text-amber-700 dark:text-amber-300" },
  { type: "Extubated", colorClass: "border-emerald-500 text-emerald-700 dark:text-emerald-300 font-bold" },
];

export function VitalsWorkspace({
  vitals,
  events,
  species,
  weightKg,
  bpMode,
  tempUnit,
  gasAgent,
  columns,
  thresholds,
  selectedRowId,
  onSelectRow,
  onLogEvent,
  onAddVitalRow,
  onUpdateVitalRow,
  onDeleteVitalRow,
  onChangeColumns,
  onChangeBpMode,
  onChangeTempUnit,
  onChangeGasAgent,
  darkMode,
}: VitalsWorkspaceProps) {
  const [prefillEnabled, setPrefillEnabled] = useState(true);
  const [showColumnsPopover, setShowColumnsPopover] = useState(false);
  const [showCustomNoteInput, setShowCustomNoteInput] = useState(false);
  const [customNoteText, setCustomNoteText] = useState("");
  const [activeChecklistKey, setActiveChecklistKey] = useState<
    VitalAlert["checklistKey"] | null
  >(null);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);

  // Composer state
  const [clockTime, setClockTime] = useState(() => formatClockTime(Date.now()));
  const [hr, setHr] = useState<number | null>(null);
  const [rr, setRr] = useState<number | null>(null);
  const [spo2, setSpo2] = useState<number | null>(null);
  const [etco2, setEtco2] = useState<number | null>(null);
  const [sys, setSys] = useState<number | null>(null);
  const [dia, setDia] = useState<number | null>(null);
  const [map, setMap] = useState<number | null>(null);
  const [mapManual, setMapManual] = useState(false);
  const [temp, setTemp] = useState<number | null>(null);
  const [gasPercent, setGasPercent] = useState<number | null>(null);
  const [o2Flow, setO2Flow] = useState<number | null>(null);
  const [fluidRateMlHr, setFluidRateMlHr] = useState<number | null>(null);
  const [plane, setPlane] = useState<PlaneLevel>("Surgical");
  const [mm, setMm] = useState<MucousMembrane>("Pink");
  const [crt, setCrt] = useState<CrtStatus>("<2s");
  const [eye, setEye] = useState<EyePosition>("Ventromedial");
  const [jaw, setJaw] = useState<JawTone>("Relaxed");
  const [ventilation, setVentilation] =
    useState<VentilationMode>("Spontaneous");
  const [notes, setNotes] = useState("");

  // Auto-calculate MAP when Sys & Dia change unless user manually typed MAP
  useEffect(() => {
    if (bpMode === "oscillometric" && !mapManual) {
      setMap(calculateMap(sys, dia));
    }
  }, [sys, dia, bpMode, mapManual]);

  const applyPrefillFromRow = (last: VitalRow) => {
    setClockTime(formatClockTime(Date.now()));
    setHr(last.hr);
    setRr(last.rr);
    setSpo2(last.spo2);
    setEtco2(last.etco2);
    setSys(last.sys);
    setDia(last.dia);
    setMap(last.map);
    setMapManual(false);
    setTemp(last.temp);
    setGasPercent(last.gasPercent);
    setO2Flow(last.o2Flow);
    setFluidRateMlHr(last.fluidRateMlHr);
    if (last.plane) setPlane(last.plane);
    if (last.mm) setMm(last.mm);
    if (last.crt) setCrt(last.crt);
    if (last.eye) setEye(last.eye);
    if (last.jaw) setJaw(last.jaw);
    if (last.ventilation) setVentilation(last.ventilation);
    setNotes("");
  };

  const handleLogRow = () => {
    const now = Date.now();
    const computedMap =
      bpMode === "oscillometric"
        ? map !== null
          ? map
          : calculateMap(sys, dia)
        : null;

    const row: VitalRow = {
      id: editingRowId || `vital-${now}-${Math.random().toString(36).slice(2, 6)}`,
      timestampMs: editingRowId
        ? vitals.find((v) => v.id === editingRowId)?.timestampMs ?? now
        : now,
      clockTime: clockTime.trim() || formatClockTime(now),
      hr,
      rr,
      spo2: columns.spo2 ? spo2 : null,
      etco2: columns.etco2 ? etco2 : null,
      sys: columns.bp ? sys : null,
      dia: columns.bp && bpMode === "oscillometric" ? dia : null,
      map: columns.bp && bpMode === "oscillometric" ? computedMap : null,
      mapAutoCalculated: bpMode === "oscillometric" && !mapManual && computedMap !== null,
      temp: columns.temp ? temp : null,
      tempUnit,
      gasPercent: columns.gas ? gasPercent : null,
      o2Flow: columns.o2Flow ? o2Flow : null,
      fluidRateMlHr: columns.fluids ? fluidRateMlHr : null,
      plane: columns.planePerfusion ? plane : undefined,
      mm: columns.planePerfusion ? mm : undefined,
      crt: columns.planePerfusion ? crt : undefined,
      eye: columns.planePerfusion ? eye : undefined,
      jaw: columns.planePerfusion ? jaw : undefined,
      ventilation: columns.ventilation ? ventilation : undefined,
      notes: notes.trim() || undefined,
    };

    if (editingRowId) {
      onUpdateVitalRow(row);
      setEditingRowId(null);
    } else {
      onAddVitalRow(row);
    }

    if (prefillEnabled) {
      applyPrefillFromRow(row);
    } else {
      setClockTime(formatClockTime(Date.now()));
      setHr(null);
      setRr(null);
      setNotes("");
    }
  };

  const startEditingRow = (row: VitalRow) => {
    setEditingRowId(row.id);
    setClockTime(row.clockTime);
    setHr(row.hr);
    setRr(row.rr);
    setSpo2(row.spo2);
    setEtco2(row.etco2);
    setSys(row.sys);
    setDia(row.dia);
    setMap(row.map);
    setMapManual(false);
    setTemp(row.temp);
    setGasPercent(row.gasPercent);
    setO2Flow(row.o2Flow);
    setFluidRateMlHr(row.fluidRateMlHr);
    if (row.plane) setPlane(row.plane);
    if (row.mm) setMm(row.mm);
    if (row.crt) setCrt(row.crt);
    if (row.eye) setEye(row.eye);
    if (row.jaw) setJaw(row.jaw);
    if (row.ventilation) setVentilation(row.ventilation);
    setNotes(row.notes || "");
  };

  // Latest row alerts
  const latestRow = vitals.length > 0 ? vitals[vitals.length - 1] : null;
  const latestAlerts = useMemo(() => {
    if (!latestRow) return [];
    return evaluateVitalAlerts(latestRow, species, weightKg, bpMode, thresholds);
  }, [latestRow, species, weightKg, bpMode, thresholds]);

  const nudge = (
    current: number | null,
    delta: number,
    setter: (v: number | null) => void,
    fallbackBase: number,
    decimals = 0
  ) => {
    const base = current ?? fallbackBase;
    const next = Number(Math.max(0, base + delta).toFixed(decimals));
    setter(next);
  };

  const inputClass = `h-11 w-full rounded-lg border px-2.5 text-center text-base font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 ${
    darkMode
      ? "border-slate-700 bg-slate-800 text-slate-100 placeholder-slate-500"
      : "border-slate-300 bg-white text-slate-900 placeholder-slate-400"
  }`;

  const nudgeBtnClass = `flex h-11 w-9 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition-colors touch-manipulation ${
    darkMode
      ? "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
      : "border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200"
  }`;

  return (
    <div className="space-y-3">
      {/* 1-Tap Surgical Event Ribbon */}
      <div
        className={`rounded-xl border p-2.5 ${
          darkMode
            ? "border-slate-700 bg-slate-900/90"
            : "border-slate-200 bg-white shadow-xs"
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-bold uppercase tracking-wider opacity-70">
            Events:
          </span>
          {EVENT_BUTTONS.map((btn) => (
            <button
              key={btn.type}
              type="button"
              onClick={() => onLogEvent(btn.type)}
              className={`min-h-[44px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors touch-manipulation ${
                darkMode
                  ? "bg-slate-800 hover:bg-slate-700 active:bg-slate-600"
                  : "bg-slate-50 hover:bg-slate-100 active:bg-slate-200"
              } ${btn.colorClass}`}
            >
              {btn.type}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowCustomNoteInput((s) => !s)}
            className={`min-h-[44px] rounded-lg border border-dashed px-3 py-1.5 text-xs font-semibold transition-colors touch-manipulation ${
              darkMode
                ? "border-slate-600 text-slate-300 hover:bg-slate-800"
                : "border-slate-300 text-slate-700 hover:bg-slate-50"
            }`}
          >
            + Custom Note
          </button>
        </div>

        {showCustomNoteInput && (
          <div className="mt-2.5 flex items-center gap-2">
            <input
              type="text"
              value={customNoteText}
              onChange={(e) => setCustomNoteText(e.target.value)}
              placeholder="e.g., Patient repositioned, cuff moved to R forelimb..."
              className={`h-11 flex-1 rounded-lg border px-3 text-sm ${
                darkMode
                  ? "border-slate-700 bg-slate-800 text-slate-100"
                  : "border-slate-300 bg-white text-slate-900"
              }`}
            />
            <button
              type="button"
              onClick={() => {
                if (customNoteText.trim()) {
                  onLogEvent("Custom Note", customNoteText.trim());
                  setCustomNoteText("");
                  setShowCustomNoteInput(false);
                }
              }}
              className="min-h-[44px] rounded-lg bg-teal-600 px-4 text-sm font-semibold text-white hover:bg-teal-700"
            >
              Stamp Note
            </button>
          </div>
        )}

        {events.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5 border-t border-slate-200/60 pt-2 dark:border-slate-800">
            {events.slice(-6).map((ev) => (
              <span
                key={ev.id}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                  darkMode
                    ? "bg-slate-800 text-slate-300"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                <span className="font-mono font-bold">{ev.clockTime}</span>
                <span>{ev.label}</span>
                {ev.notes && <span className="opacity-75">({ev.notes})</span>}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Active Alert Banner */}
      {latestAlerts.length > 0 && (
        <div
          role="alert"
          className={`rounded-xl border p-3 ${
            latestAlerts.some((a) => a.severity === "red")
              ? darkMode
                ? "border-rose-600 bg-rose-950/60 text-rose-100"
                : "border-rose-400 bg-rose-50 text-rose-950"
              : darkMode
                ? "border-amber-600 bg-amber-950/50 text-amber-100"
                : "border-amber-400 bg-amber-50 text-amber-950"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <AlertTriangle className="h-5 w-5 shrink-0 text-rose-500" />
              <span className="text-sm font-bold">
                Latest Row ({latestRow?.clockTime}) Alerts:
              </span>
              {latestAlerts.map((alert) => (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => setActiveChecklistKey(alert.checklistKey)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                    alert.severity === "red"
                      ? "border-rose-500 bg-rose-600 text-white hover:bg-rose-700"
                      : "border-amber-500 bg-amber-500 text-slate-950 hover:bg-amber-600"
                  }`}
                >
                  <span>{alert.message}</span>
                  <span className="underline">Checklist</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* AAHA Troubleshooting Checklist Modal */}
      {activeChecklistKey && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div
            className={`w-full max-w-lg rounded-2xl border p-5 shadow-xl ${
              darkMode
                ? "border-slate-700 bg-slate-900 text-slate-100"
                : "border-slate-200 bg-white text-slate-900"
            }`}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-teal-500" />
                <h3 className="text-base font-bold">
                  {AAHA_TROUBLESHOOTING_CHECKLISTS[activeChecklistKey].title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveChecklistKey(null)}
                aria-label="Close checklist"
                className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-slate-500/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ul className="space-y-2.5 text-sm">
              {AAHA_TROUBLESHOOTING_CHECKLISTS[activeChecklistKey].steps.map(
                (step, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-600/15 text-xs font-bold text-teal-600 dark:text-teal-400">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                )
              )}
            </ul>
            <p className="mt-4 text-xs opacity-70">
              Decision-support reference only. Always verify patient status directly and confirm all interventions with the attending DVM.
            </p>
          </div>
        </div>
      )}

      {/* Vitals Composer Card */}
      <div
        className={`rounded-xl border p-3.5 ${
          darkMode
            ? "border-slate-700 bg-slate-900/95 text-slate-100"
            : "border-slate-200 bg-white text-slate-900 shadow-xs"
        }`}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-teal-500" />
            <h2 className="text-base font-bold">
              {editingRowId ? "Edit Vitals Row" : "5-Minute Vitals Entry"}
            </h2>
          </div>

          <div className="relative flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPrefillEnabled((p) => !p)}
              className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors touch-manipulation ${
                prefillEnabled
                  ? darkMode
                    ? "border-teal-600 bg-teal-950/60 text-teal-300"
                    : "border-teal-500 bg-teal-50 text-teal-800"
                  : darkMode
                    ? "border-slate-700 bg-slate-800 text-slate-300"
                    : "border-slate-200 bg-slate-100 text-slate-700"
              }`}
            >
              Prefill From Last Row: {prefillEnabled ? "ON" : "OFF"}
            </button>

            <button
              type="button"
              onClick={() => setShowColumnsPopover((s) => !s)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors touch-manipulation ${
                darkMode
                  ? "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
                  : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
              }`}
            >
              <Columns3 className="h-4 w-4 text-teal-500" />
              Columns ({bpMode === "doppler" ? "Doppler" : "Oscillo"} · °{tempUnit})
            </button>

            {showColumnsPopover && (
              <div
                className={`absolute right-0 top-12 z-40 w-80 rounded-xl border p-3.5 shadow-xl ${
                  darkMode
                    ? "border-slate-700 bg-slate-900 text-slate-100"
                    : "border-slate-200 bg-white text-slate-900"
                }`}
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide">
                    Monitor & Columns
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowColumnsPopover(false)}
                    aria-label="Close columns popover"
                    className="rounded p-1 hover:bg-slate-500/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Presets */}
                <div className="mb-3 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeColumns({ ...SIMPLE_COLUMNS })}
                    className="min-h-[38px] rounded-lg border border-slate-300 px-2 text-xs font-semibold hover:bg-teal-500/10 dark:border-slate-700"
                  >
                    Simple Monitor
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeColumns({ ...FULL_COLUMNS })}
                    className="min-h-[38px] rounded-lg border border-slate-300 px-2 text-xs font-semibold hover:bg-teal-500/10 dark:border-slate-700"
                  >
                    Full Multiparameter
                  </button>
                </div>

                {/* BP Mode & Temp Unit */}
                <div className="mb-3 space-y-2 border-y border-slate-200 py-2.5 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>BP Mode:</span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => onChangeBpMode("oscillometric")}
                        className={`rounded px-2 py-1 ${
                          bpMode === "oscillometric"
                            ? "bg-teal-600 text-white"
                            : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        Oscillo (Sys/Dia/MAP)
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeBpMode("doppler")}
                        className={`rounded px-2 py-1 ${
                          bpMode === "doppler"
                            ? "bg-teal-600 text-white"
                            : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        Doppler (Sys)
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Temp Unit:</span>
                    <div className="flex gap-1">
                      {(["F", "C"] as TempUnit[]).map((u) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => onChangeTempUnit(u)}
                          className={`rounded px-2.5 py-1 ${
                            tempUnit === u
                              ? "bg-teal-600 text-white"
                              : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          °{u}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Agent:</span>
                    <div className="flex gap-1">
                      {(["Isoflurane", "Sevoflurane", "TIVA"] as GasAgent[]).map(
                        (ag) => (
                          <button
                            key={ag}
                            type="button"
                            onClick={() => onChangeGasAgent(ag)}
                            className={`rounded px-2 py-1 ${
                              gasAgent === ag
                                ? "bg-teal-600 text-white"
                                : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            }`}
                          >
                            {ag === "Isoflurane"
                              ? "Iso"
                              : ag === "Sevoflurane"
                                ? "Sevo"
                                : "TIVA"}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>

                {/* Individual Checkboxes */}
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {(
                    [
                      ["spo2", "SpO₂ (%)"],
                      ["etco2", "EtCO₂ (mm Hg)"],
                      ["bp", "Blood Pressure"],
                      ["temp", "Temperature"],
                      ["gas", "Gas % / TIVA"],
                      ["o2Flow", "O₂ Flow (L/min)"],
                      ["fluids", "Fluids (mL/hr)"],
                      ["planePerfusion", "Plane & Perfusion"],
                      ["ventilation", "Ventilation"],
                    ] as Array<[keyof ColumnVisibility, string]>
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex min-h-[34px] cursor-pointer items-center gap-2 rounded px-1.5 hover:bg-slate-500/10"
                    >
                      <input
                        type="checkbox"
                        checked={columns[key]}
                        onChange={() =>
                          onChangeColumns({
                            ...columns,
                            [key]: !columns[key],
                          })
                        }
                        className="h-4 w-4 accent-teal-600"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Numeric Inputs Grid */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
          {/* Time */}
          <div>
            <label className="mb-1 block text-xs font-semibold opacity-75">
              Time
            </label>
            <input
              type="text"
              value={clockTime}
              onChange={(e) => setClockTime(e.target.value)}
              onFocus={() => {
                if (!editingRowId) setClockTime(formatClockTime(Date.now()));
              }}
              className={inputClass}
              aria-label="Vital Time"
            />
          </div>

          {/* HR */}
          <div>
            <label className="mb-1 block text-xs font-semibold opacity-75">
              HR (bpm)
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => nudge(hr, -5, setHr, 90)}
                aria-label="Decrease HR"
                className={nudgeBtnClass}
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <NumericInput
                value={hr}
                onChange={setHr}
                allowDecimal={false}
                placeholder="90"
                className={inputClass}
                ariaLabel="Heart Rate"
                onEnter={handleLogRow}
              />
              <button
                type="button"
                onClick={() => nudge(hr, 5, setHr, 90)}
                aria-label="Increase HR"
                className={nudgeBtnClass}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* RR */}
          <div>
            <label className="mb-1 block text-xs font-semibold opacity-75">
              RR (rpm)
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => nudge(rr, -2, setRr, 14)}
                aria-label="Decrease RR"
                className={nudgeBtnClass}
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <NumericInput
                value={rr}
                onChange={setRr}
                allowDecimal={false}
                placeholder="14"
                className={inputClass}
                ariaLabel="Respiratory Rate"
                onEnter={handleLogRow}
              />
              <button
                type="button"
                onClick={() => nudge(rr, 2, setRr, 14)}
                aria-label="Increase RR"
                className={nudgeBtnClass}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* SpO2 */}
          {columns.spo2 && (
            <div>
              <label className="mb-1 block text-xs font-semibold opacity-75">
                SpO₂ (%)
              </label>
              <NumericInput
                value={spo2}
                onChange={setSpo2}
                allowDecimal={false}
                placeholder="98"
                className={inputClass}
                ariaLabel="SpO2"
                onEnter={handleLogRow}
              />
            </div>
          )}

          {/* EtCO2 */}
          {columns.etco2 && (
            <div>
              <label className="mb-1 block text-xs font-semibold opacity-75">
                EtCO₂ (mm Hg)
              </label>
              <NumericInput
                value={etco2}
                onChange={setEtco2}
                allowDecimal={false}
                placeholder="40"
                className={inputClass}
                ariaLabel="EtCO2"
                onEnter={handleLogRow}
              />
            </div>
          )}

          {/* BP */}
          {columns.bp && bpMode === "doppler" && (
            <div>
              <label className="mb-1 block text-xs font-semibold opacity-75">
                Doppler Sys
              </label>
              <NumericInput
                value={sys}
                onChange={setSys}
                allowDecimal={false}
                placeholder="110"
                className={inputClass}
                ariaLabel="Doppler Systolic"
                onEnter={handleLogRow}
              />
            </div>
          )}

          {columns.bp && bpMode === "oscillometric" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold opacity-75">
                  Sys (mm Hg)
                </label>
                <NumericInput
                  value={sys}
                  onChange={setSys}
                  allowDecimal={false}
                  placeholder="105"
                  className={inputClass}
                  ariaLabel="Systolic BP"
                  onEnter={handleLogRow}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold opacity-75">
                  Dia (mm Hg)
                </label>
                <NumericInput
                  value={dia}
                  onChange={setDia}
                  allowDecimal={false}
                  placeholder="60"
                  className={inputClass}
                  ariaLabel="Diastolic BP"
                  onEnter={handleLogRow}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold opacity-75">
                  MAP {mapManual ? "" : "(Auto)"}
                </label>
                <NumericInput
                  value={map}
                  onChange={(val) => {
                    setMapManual(val !== null);
                    setMap(val);
                  }}
                  allowDecimal={false}
                  placeholder="75"
                  className={inputClass}
                  ariaLabel="Mean Arterial Pressure"
                  onEnter={handleLogRow}
                />
              </div>
            </>
          )}

          {/* Temp */}
          {columns.temp && (
            <div>
              <label className="mb-1 block text-xs font-semibold opacity-75">
                Temp (°{tempUnit})
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    nudge(temp, -0.2, setTemp, tempUnit === "F" ? 99.5 : 37.5, 1)
                  }
                  aria-label="Decrease Temp"
                  className={nudgeBtnClass}
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <NumericInput
                  value={temp}
                  onChange={setTemp}
                  placeholder={tempUnit === "F" ? "99.5" : "37.5"}
                  className={inputClass}
                  ariaLabel="Temperature"
                  onEnter={handleLogRow}
                />
                <button
                  type="button"
                  onClick={() =>
                    nudge(temp, 0.2, setTemp, tempUnit === "F" ? 99.5 : 37.5, 1)
                  }
                  aria-label="Increase Temp"
                  className={nudgeBtnClass}
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Gas % */}
          {columns.gas && (
            <div>
              <label className="mb-1 block text-xs font-semibold opacity-75">
                {gasAgent === "TIVA" ? "TIVA Rate" : `${gasAgent.slice(0, 3)} %`}
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => nudge(gasPercent, -0.25, setGasPercent, 1.5, 2)}
                  aria-label="Decrease Gas"
                  className={nudgeBtnClass}
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <NumericInput
                  value={gasPercent}
                  onChange={setGasPercent}
                  placeholder="1.5"
                  className={inputClass}
                  ariaLabel="Gas Percent"
                  onEnter={handleLogRow}
                />
                <button
                  type="button"
                  onClick={() => nudge(gasPercent, 0.25, setGasPercent, 1.5, 2)}
                  aria-label="Increase Gas"
                  className={nudgeBtnClass}
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* O2 Flow */}
          {columns.o2Flow && (
            <div>
              <label className="mb-1 block text-xs font-semibold opacity-75">
                O₂ (L/min)
              </label>
              <NumericInput
                value={o2Flow}
                onChange={setO2Flow}
                placeholder="1.0"
                className={inputClass}
                ariaLabel="O2 Flow"
                onEnter={handleLogRow}
              />
            </div>
          )}

          {/* Fluids */}
          {columns.fluids && (
            <div>
              <label className="mb-1 block text-xs font-semibold opacity-75">
                Fluids (mL/hr)
              </label>
              <NumericInput
                value={fluidRateMlHr}
                onChange={setFluidRateMlHr}
                allowDecimal={false}
                placeholder="100"
                className={inputClass}
                ariaLabel="Fluid Rate"
                onEnter={handleLogRow}
              />
            </div>
          )}
        </div>

        {/* Plane & Perfusion + Ventilation 1-Tap Pills */}
        {(columns.planePerfusion || columns.ventilation) && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-200/70 pt-2.5 text-xs dark:border-slate-800">
            {columns.planePerfusion && (
              <>
                <div className="flex items-center gap-1">
                  <span className="font-semibold opacity-70">Plane:</span>
                  {(["Light", "Surgical", "Deep"] as PlaneLevel[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPlane(p)}
                      className={`min-h-[36px] rounded-md px-2.5 font-semibold transition-colors ${
                        plane === p
                          ? "bg-teal-600 text-white"
                          : darkMode
                            ? "bg-slate-800 text-slate-300"
                            : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1">
                  <span className="font-semibold opacity-70">MM:</span>
                  {(["Pink", "Pale", "Muddy", "Brick"] as MucousMembrane[]).map(
                    (m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMm(m)}
                        className={`min-h-[36px] rounded-md px-2 font-semibold transition-colors ${
                          mm === m
                            ? "bg-teal-600 text-white"
                            : darkMode
                              ? "bg-slate-800 text-slate-300"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {m}
                      </button>
                    )
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <span className="font-semibold opacity-70">CRT:</span>
                  {(["<2s", "2s", ">2s"] as CrtStatus[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCrt(c)}
                      className={`min-h-[36px] rounded-md px-2 font-semibold transition-colors ${
                        crt === c
                          ? "bg-teal-600 text-white"
                          : darkMode
                            ? "bg-slate-800 text-slate-300"
                            : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1">
                  <span className="font-semibold opacity-70">Eye:</span>
                  {(["Central", "Ventromedial"] as EyePosition[]).map((e) => (
                    <button
                      key={e}
                      type="button"
                      onClick={() => setEye(e)}
                      className={`min-h-[36px] rounded-md px-2 font-semibold transition-colors ${
                        eye === e
                          ? "bg-teal-600 text-white"
                          : darkMode
                            ? "bg-slate-800 text-slate-300"
                            : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {e === "Ventromedial" ? "Ventromed" : e}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1">
                  <span className="font-semibold opacity-70">Jaw:</span>
                  {(["Tight", "Relaxed"] as JawTone[]).map((j) => (
                    <button
                      key={j}
                      type="button"
                      onClick={() => setJaw(j)}
                      className={`min-h-[36px] rounded-md px-2 font-semibold transition-colors ${
                        jaw === j
                          ? "bg-teal-600 text-white"
                          : darkMode
                            ? "bg-slate-800 text-slate-300"
                            : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {j}
                    </button>
                  ))}
                </div>
              </>
            )}

            {columns.ventilation && (
              <div className="flex items-center gap-1">
                <span className="font-semibold opacity-70">Vent:</span>
                {(["Spontaneous", "Assisted", "IPPV"] as VentilationMode[]).map(
                  (v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setVentilation(v)}
                      className={`min-h-[36px] rounded-md px-2 font-semibold transition-colors ${
                        ventilation === v
                          ? "bg-teal-600 text-white"
                          : darkMode
                            ? "bg-slate-800 text-slate-300"
                            : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {v === "Spontaneous" ? "Spont" : v}
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        )}

        {/* Notes + Primary Log Button */}
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional row note (e.g., Turned Iso down, Bair Hugger on high)"
            className={`h-12 flex-1 rounded-lg border px-3 text-sm ${
              darkMode
                ? "border-slate-700 bg-slate-800 text-slate-100 placeholder-slate-400"
                : "border-slate-300 bg-white text-slate-900 placeholder-slate-400"
            }`}
          />
          <div className="flex items-center gap-2">
            {editingRowId && (
              <button
                type="button"
                onClick={() => setEditingRowId(null)}
                className="min-h-[48px] rounded-xl border border-slate-300 px-4 text-sm font-semibold dark:border-slate-700"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              onClick={handleLogRow}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 text-sm font-bold text-white shadow-sm transition-colors hover:bg-teal-700 active:bg-teal-800 sm:w-auto touch-manipulation"
            >
              <CheckCircle2 className="h-5 w-5" />
              {editingRowId ? "Save Row Changes" : "Log Vitals Row (Enter)"}
            </button>
          </div>
        </div>
      </div>

      {/* Vitals Table */}
      <div
        className={`overflow-x-auto rounded-xl border ${
          darkMode
            ? "border-slate-700 bg-slate-900/90"
            : "border-slate-200 bg-white shadow-xs"
        }`}
      >
        <table className="w-full text-left text-sm">
          <thead
            className={
              darkMode
                ? "bg-slate-800/90 text-xs uppercase text-slate-300"
                : "bg-slate-100 text-xs uppercase text-slate-600"
            }
          >
            <tr>
              <th className="px-3 py-2.5">Time</th>
              <th className="px-2.5 py-2.5">HR</th>
              <th className="px-2.5 py-2.5">RR</th>
              {columns.spo2 && <th className="px-2.5 py-2.5">SpO₂</th>}
              {columns.etco2 && <th className="px-2.5 py-2.5">EtCO₂</th>}
              {columns.bp && (
                <th className="px-2.5 py-2.5">
                  {bpMode === "doppler" ? "Doppler Sys" : "Sys/Dia (MAP)"}
                </th>
              )}
              {columns.temp && <th className="px-2.5 py-2.5">Temp</th>}
              {columns.gas && <th className="px-2.5 py-2.5">Gas %</th>}
              {columns.o2Flow && <th className="px-2.5 py-2.5">O₂</th>}
              {columns.fluids && <th className="px-2.5 py-2.5">Fluids</th>}
              {columns.planePerfusion && (
                <th className="px-2.5 py-2.5">Plane / MM / CRT</th>
              )}
              {columns.ventilation && <th className="px-2.5 py-2.5">Vent</th>}
              <th className="px-2.5 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {vitals.length === 0 ? (
              <tr>
                <td
                  colSpan={13}
                  className="px-4 py-8 text-center text-sm opacity-60"
                >
                  No vitals logged yet. Enter values above and tap{" "}
                  <strong>Log Vitals Row</strong>.
                </td>
              </tr>
            ) : (
              vitals.map((row) => {
                const rowAlerts = evaluateVitalAlerts(
                  row,
                  species,
                  weightKg,
                  bpMode,
                  thresholds
                );
                const isSelected = row.id === selectedRowId;
                const hasRed = rowAlerts.some((a) => a.severity === "red");
                const hasAmber = rowAlerts.some((a) => a.severity === "amber");

                return (
                  <tr
                    key={row.id}
                    onClick={() => onSelectRow(row.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? darkMode
                          ? "bg-teal-950/60"
                          : "bg-teal-50"
                        : hasRed
                          ? darkMode
                            ? "bg-rose-950/30"
                            : "bg-rose-50/70"
                          : hasAmber
                            ? darkMode
                              ? "bg-amber-950/25"
                              : "bg-amber-50/60"
                            : ""
                    }`}
                  >
                    <td className="px-3 py-2.5 font-mono text-xs font-bold">
                      {row.clockTime}
                    </td>
                    <td className="px-2.5 py-2.5 font-semibold">
                      {row.hr ?? "—"}
                    </td>
                    <td className="px-2.5 py-2.5">{row.rr ?? "—"}</td>
                    {columns.spo2 && (
                      <td className="px-2.5 py-2.5">
                        {row.spo2 !== null ? `${row.spo2}%` : "—"}
                      </td>
                    )}
                    {columns.etco2 && (
                      <td className="px-2.5 py-2.5">{row.etco2 ?? "—"}</td>
                    )}
                    {columns.bp && (
                      <td className="px-2.5 py-2.5 font-medium">
                        {bpMode === "doppler"
                          ? row.sys !== null
                            ? `${row.sys} mm Hg`
                            : "—"
                          : `${row.sys ?? "—"}/${row.dia ?? "—"} (${
                              row.map ?? "—"
                            })`}
                      </td>
                    )}
                    {columns.temp && (
                      <td className="px-2.5 py-2.5">
                        {row.temp !== null ? `${row.temp}°${row.tempUnit}` : "—"}
                      </td>
                    )}
                    {columns.gas && (
                      <td className="px-2.5 py-2.5">
                        {row.gasPercent !== null ? `${row.gasPercent}%` : "—"}
                      </td>
                    )}
                    {columns.o2Flow && (
                      <td className="px-2.5 py-2.5">
                        {row.o2Flow !== null ? `${row.o2Flow} L` : "—"}
                      </td>
                    )}
                    {columns.fluids && (
                      <td className="px-2.5 py-2.5">
                        {row.fluidRateMlHr !== null ? `${row.fluidRateMlHr}` : "—"}
                      </td>
                    )}
                    {columns.planePerfusion && (
                      <td className="px-2.5 py-2.5 text-xs">
                        {[row.plane, row.mm, row.crt, row.eye, row.jaw]
                          .filter(Boolean)
                          .join(" · ") || "—"}
                      </td>
                    )}
                    {columns.ventilation && (
                      <td className="px-2.5 py-2.5 text-xs">
                        {row.ventilation || "—"}
                      </td>
                    )}
                    <td
                      className="px-2.5 py-2.5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditingRow(row)}
                          aria-label={`Edit row ${row.clockTime}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-sky-500 hover:bg-sky-500/10"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteVitalRow(row.id)}
                          aria-label={`Delete row ${row.clockTime}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
