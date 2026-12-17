"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Columns3,
  Edit3,
  Keyboard,
  SlidersHorizontal,
  Trash2,
  Undo2,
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
import {
  BALANCED_COLUMNS,
  FULL_COLUMNS,
  SIMPLE_COLUMNS,
} from "@/data/defaults";
import {
  AAHA_TROUBLESHOOTING_CHECKLISTS,
  calculateMap,
  evaluateVitalAlerts,
  formatClockTime,
} from "@/utils/clinicalMath";
import { NumericInput } from "@/components/NumericInput";
import { TrendChart } from "@/components/TrendChart";
import { KeypadFieldSpec, TouchKeypad } from "@/components/TouchKeypad";

interface LiveMonitorPhaseProps {
  vitals: VitalRow[];
  events: SurgicalEvent[];
  species: Species;
  weightKg: number | null;
  bpMode: BpMode;
  tempUnit: TempUnit;
  gasAgent: GasAgent;
  columns: ColumnVisibility;
  thresholds: ThresholdSettings;
  touchKeypadEnabled: boolean;
  onToggleTouchKeypad: () => void;
  onLogEvent: (type: EventType, notes?: string) => void;
  onAddVitalRow: (row: VitalRow) => void;
  onUpdateVitalRow: (row: VitalRow) => void;
  onDeleteVitalRow: (id: string) => void;
  onRestoreVitalRow: (row: VitalRow) => void;
  onChangeColumns: (cols: ColumnVisibility) => void;
  onChangeBpMode: (mode: BpMode) => void;
  onChangeTempUnit: (unit: TempUnit) => void;
  onChangeGasAgent: (agent: GasAgent) => void;
  darkMode: boolean;
}

const MONITOR_EVENTS: EventType[] = [
  "Intubated",
  "Incision",
  "Fluid Bolus",
  "Gas Off",
  "Extubated",
];

export function LiveMonitorPhase({
  vitals,
  events,
  species,
  weightKg,
  bpMode,
  tempUnit,
  gasAgent,
  columns,
  thresholds,
  touchKeypadEnabled,
  onToggleTouchKeypad,
  onLogEvent,
  onAddVitalRow,
  onUpdateVitalRow,
  onDeleteVitalRow,
  onRestoreVitalRow,
  onChangeColumns,
  onChangeBpMode,
  onChangeTempUnit,
  onChangeGasAgent,
  darkMode,
}: LiveMonitorPhaseProps) {
  const [graphVisible, setGraphVisible] = useState(true);
  const [copyLast, setCopyLast] = useState(true);
  const [showColumnsPopover, setShowColumnsPopover] = useState(false);
  const [showDepthPopover, setShowDepthPopover] = useState(false);
  const [showCustomNoteBar, setShowCustomNoteBar] = useState(false);
  const [customNoteText, setCustomNoteText] = useState("");
  const [activeChecklistKey, setActiveChecklistKey] = useState<
    VitalAlert["checklistKey"] | null
  >(null);
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [lastDeletedRow, setLastDeletedRow] = useState<VitalRow | null>(null);
  const [activeKeypadId, setActiveKeypadId] = useState<string | null>(null);

  // Composer fields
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

  useEffect(() => {
    if (bpMode === "oscillometric" && !mapManual) {
      setMap(calculateMap(sys, dia));
    }
  }, [sys, dia, bpMode, mapManual]);

  const keypadFields: KeypadFieldSpec[] = useMemo(() => {
    const list: KeypadFieldSpec[] = [
      {
        id: "hr",
        label: "HR (bpm)",
        value: hr,
        allowDecimal: false,
        step: 5,
        defaultBase: 90,
        onChange: setHr,
      },
      {
        id: "rr",
        label: "RR (rpm)",
        value: rr,
        allowDecimal: false,
        step: 2,
        defaultBase: 14,
        onChange: setRr,
      },
    ];
    if (columns.spo2) {
      list.push({
        id: "spo2",
        label: "SpO₂ (%)",
        value: spo2,
        allowDecimal: false,
        step: 1,
        defaultBase: 98,
        onChange: setSpo2,
      });
    }
    if (columns.etco2) {
      list.push({
        id: "etco2",
        label: "EtCO₂ (mm Hg)",
        value: etco2,
        allowDecimal: false,
        step: 2,
        defaultBase: 40,
        onChange: setEtco2,
      });
    }
    if (columns.bp) {
      list.push({
        id: "sys",
        label: bpMode === "doppler" ? "Doppler Sys" : "Sys (mm Hg)",
        value: sys,
        allowDecimal: false,
        step: 5,
        defaultBase: 105,
        onChange: setSys,
      });
      if (bpMode === "oscillometric") {
        list.push({
          id: "dia",
          label: "Dia (mm Hg)",
          value: dia,
          allowDecimal: false,
          step: 5,
          defaultBase: 60,
          onChange: setDia,
        });
        list.push({
          id: "map",
          label: "MAP (mm Hg)",
          value: map,
          allowDecimal: false,
          step: 2,
          defaultBase: 75,
          onChange: (val) => {
            setMapManual(val !== null);
            setMap(val);
          },
        });
      }
    }
    if (columns.temp) {
      list.push({
        id: "temp",
        label: `Temp (°${tempUnit})`,
        value: temp,
        allowDecimal: true,
        step: 0.2,
        defaultBase: tempUnit === "F" ? 99.5 : 37.5,
        onChange: setTemp,
      });
    }
    if (columns.gas) {
      list.push({
        id: "gas",
        label: gasAgent === "TIVA" ? "TIVA Rate" : `${gasAgent.slice(0, 3)} %`,
        value: gasPercent,
        allowDecimal: true,
        step: 0.25,
        defaultBase: 1.5,
        onChange: setGasPercent,
      });
    }
    if (columns.o2Flow) {
      list.push({
        id: "o2",
        label: "O₂ (L/min)",
        value: o2Flow,
        allowDecimal: true,
        step: 0.2,
        defaultBase: 1.0,
        onChange: setO2Flow,
      });
    }
    if (columns.fluids) {
      list.push({
        id: "fluids",
        label: "Fluids (mL/hr)",
        value: fluidRateMlHr,
        allowDecimal: false,
        step: 10,
        defaultBase: 100,
        onChange: setFluidRateMlHr,
      });
    }
    return list;
  }, [
    hr,
    rr,
    spo2,
    etco2,
    sys,
    dia,
    map,
    temp,
    gasPercent,
    o2Flow,
    fluidRateMlHr,
    columns,
    bpMode,
    tempUnit,
    gasAgent,
  ]);

  const applyCopyLast = (last: VitalRow) => {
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
      mapAutoCalculated:
        bpMode === "oscillometric" && !mapManual && computedMap !== null,
      temp: columns.temp ? temp : null,
      tempUnit,
      gasPercent: columns.gas ? gasPercent : null,
      o2Flow: columns.o2Flow ? o2Flow : null,
      fluidRateMlHr: columns.fluids ? fluidRateMlHr : null,
      plane,
      mm,
      crt,
      eye,
      jaw,
      ventilation,
      notes: notes.trim() || undefined,
    };

    if (editingRowId) {
      onUpdateVitalRow(row);
      setEditingRowId(null);
    } else {
      onAddVitalRow(row);
    }

    setActiveKeypadId(null);
    if (copyLast) {
      applyCopyLast(row);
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

  const latestRow = vitals.length > 0 ? vitals[vitals.length - 1] : null;
  const latestAlerts = useMemo(() => {
    if (!latestRow) return [];
    return evaluateVitalAlerts(latestRow, species, weightKg, bpMode, thresholds);
  }, [latestRow, species, weightKg, bpMode, thresholds]);

  const inputClass = `min-h-[48px] w-full rounded-xl border px-2.5 text-center text-base font-bold focus:outline-none focus:ring-2 focus:ring-teal-500 ${
    darkMode
      ? "border-slate-700 bg-slate-800 text-slate-100 placeholder-slate-500"
      : "border-slate-300 bg-white text-slate-900 placeholder-slate-400"
  }`;

  const pillBtnClass = `inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors ${
    darkMode
      ? "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
      : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
  }`;

  return (
    <div className="space-y-3">
      {/* ELEMENT 1: Slim Event & Controls Strip */}
      <div
        className={`relative rounded-2xl border p-2.5 ${
          darkMode
            ? "border-slate-800 bg-slate-900/90"
            : "border-slate-200 bg-white shadow-xs"
        }`}
      >
        <div className="flex items-center justify-between gap-2 overflow-x-auto pb-0.5">
          <div className="flex items-center gap-1.5 shrink-0">
            {MONITOR_EVENTS.map((ev) => (
              <button
                key={ev}
                type="button"
                onClick={() => onLogEvent(ev)}
                className={pillBtnClass}
              >
                {ev}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowCustomNoteBar((s) => !s)}
              className={`${pillBtnClass} border-dashed`}
            >
              + Note
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleTouchKeypad}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold ${
                touchKeypadEnabled
                  ? "border-teal-600 bg-teal-600 text-white"
                  : darkMode
                    ? "border-slate-700 bg-slate-800 text-slate-300"
                    : "border-slate-200 bg-slate-50 text-slate-700"
              }`}
            >
              <Keyboard className="h-4 w-4" />
              <span className="hidden sm:inline">Touch Keypad</span>
            </button>

            <button
              type="button"
              onClick={() => setGraphVisible((g) => !g)}
              className={pillBtnClass}
            >
              <BarChart3 className="h-4 w-4 text-teal-500" />
              <span>{graphVisible ? "Graph On" : "Graph Off"}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowColumnsPopover((s) => !s)}
              className={pillBtnClass}
            >
              <Columns3 className="h-4 w-4 text-teal-500" />
              <span>Columns</span>
            </button>
          </div>
        </div>

        {showCustomNoteBar && (
          <div className="mt-2 flex items-center gap-2">
            <input
              type="text"
              value={customNoteText}
              onChange={(e) => setCustomNoteText(e.target.value)}
              placeholder="Event note (e.g., Repositioned cuff, turned Iso down)..."
              className={`min-h-[48px] flex-1 rounded-xl border px-3 text-base ${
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
                  setShowCustomNoteBar(false);
                }
              }}
              className="min-h-[48px] rounded-xl bg-teal-600 px-4 text-sm font-bold text-white"
            >
              Stamp
            </button>
          </div>
        )}

        {/* Columns Popover */}
        {showColumnsPopover && (
          <div
            className={`absolute right-2 top-16 z-40 w-80 max-w-[92vw] rounded-2xl border p-4 shadow-2xl ${
              darkMode
                ? "border-slate-700 bg-slate-900 text-slate-100"
                : "border-slate-200 bg-white text-slate-900"
            }`}
          >
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider">
                Monitor Columns & Mode
              </span>
              <button
                type="button"
                onClick={() => setShowColumnsPopover(false)}
                aria-label="Close columns popover"
                className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-slate-500/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-3 grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => onChangeColumns({ ...SIMPLE_COLUMNS })}
                className="min-h-[40px] rounded-lg border border-slate-300 px-2 text-xs font-semibold hover:bg-teal-500/10 dark:border-slate-700"
              >
                Simple
              </button>
              <button
                type="button"
                onClick={() => onChangeColumns({ ...BALANCED_COLUMNS })}
                className="min-h-[40px] rounded-lg border border-slate-300 px-2 text-xs font-semibold hover:bg-teal-500/10 dark:border-slate-700"
              >
                6-Col Clean
              </button>
              <button
                type="button"
                onClick={() => onChangeColumns({ ...FULL_COLUMNS })}
                className="min-h-[40px] rounded-lg border border-slate-300 px-2 text-xs font-semibold hover:bg-teal-500/10 dark:border-slate-700"
              >
                Full
              </button>
            </div>

            <div className="mb-3 space-y-2 border-y border-slate-200 py-2.5 dark:border-slate-800 text-xs font-semibold">
              <div className="flex items-center justify-between">
                <span>BP Mode:</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => onChangeBpMode("oscillometric")}
                    className={`min-h-[36px] rounded-lg px-2.5 ${
                      bpMode === "oscillometric"
                        ? "bg-teal-600 text-white"
                        : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    Oscillo
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeBpMode("doppler")}
                    className={`min-h-[36px] rounded-lg px-2.5 ${
                      bpMode === "doppler"
                        ? "bg-teal-600 text-white"
                        : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    Doppler (Sys)
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span>Temp Unit:</span>
                <div className="flex gap-1">
                  {(["F", "C"] as TempUnit[]).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => onChangeTempUnit(u)}
                      className={`min-h-[36px] rounded-lg px-3 ${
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
              <div className="flex items-center justify-between">
                <span>Agent:</span>
                <div className="flex gap-1">
                  {(["Isoflurane", "Sevoflurane", "TIVA"] as GasAgent[]).map(
                    (ag) => (
                      <button
                        key={ag}
                        type="button"
                        onClick={() => onChangeGasAgent(ag)}
                        className={`min-h-[36px] rounded-lg px-2 ${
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
                  ["planePerfusion", "Plane & MM"],
                  ["ventilation", "Ventilation"],
                ] as Array<[keyof ColumnVisibility, string]>
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg px-2 hover:bg-slate-500/10"
                >
                  <input
                    type="checkbox"
                    checked={columns[key]}
                    onChange={() =>
                      onChangeColumns({ ...columns, [key]: !columns[key] })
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

      {/* ELEMENT 2: Compact Collapsible Live SVG Trend Graph + Active Alert Strip */}
      {graphVisible && (
        <TrendChart
          vitals={vitals}
          events={events}
          bpMode={bpMode}
          tempUnit={tempUnit}
          gasAgent={gasAgent}
          species={species}
          weightKg={weightKg}
          thresholds={thresholds}
          selectedRowId={selectedRowId}
          onSelectRow={(id) => setSelectedRowId(id)}
          darkMode={darkMode}
        />
      )}

      {latestAlerts.length > 0 && (
        <div
          role="alert"
          className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 ${
            latestAlerts.some((a) => a.severity === "red")
              ? darkMode
                ? "border-rose-600 bg-rose-950/60 text-rose-100"
                : "border-rose-400 bg-rose-50 text-rose-950"
              : darkMode
                ? "border-amber-600 bg-amber-950/50 text-amber-100"
                : "border-amber-400 bg-amber-50 text-amber-950"
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-500" />
            <span className="text-xs font-bold sm:text-sm">
              {latestRow?.clockTime}:
            </span>
            {latestAlerts.map((alert) => (
              <button
                key={alert.id}
                type="button"
                onClick={() => setActiveChecklistKey(alert.checklistKey)}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-xs font-bold ${
                  alert.severity === "red"
                    ? "bg-rose-600 text-white hover:bg-rose-700"
                    : "bg-amber-500 text-slate-950 hover:bg-amber-600"
                }`}
              >
                <span>{alert.message}</span>
                <span className="underline">AAHA Check</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* AAHA Check Modal */}
      {activeChecklistKey && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div
            className={`w-full max-w-lg rounded-2xl border p-5 shadow-2xl ${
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
                aria-label="Close AAHA checklist"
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
              Decision-support reference only. Verify patient directly and confirm all interventions with the attending DVM.
            </p>
          </div>
        </div>
      )}

      {/* ELEMENT 3: Fast Inline Vitals Composer + Clean Vitals Table */}
      <div
        className={`relative rounded-2xl border p-3.5 ${
          darkMode
            ? "border-slate-800 bg-slate-900/95 text-slate-100"
            : "border-slate-200 bg-white text-slate-900 shadow-xs"
        }`}
      >
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-teal-500" />
            <h2 className="text-sm font-bold sm:text-base">
              {editingRowId ? "Edit Vitals Row" : "Vitals Composer"}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCopyLast((c) => !c)}
              className={`min-h-[40px] rounded-xl border px-3 text-xs font-bold ${
                copyLast
                  ? darkMode
                    ? "border-teal-600 bg-teal-950/60 text-teal-300"
                    : "border-teal-500 bg-teal-50 text-teal-800"
                  : darkMode
                    ? "border-slate-700 bg-slate-800 text-slate-300"
                    : "border-slate-200 bg-slate-100 text-slate-700"
              }`}
            >
              Copy Last: {copyLast ? "ON" : "OFF"}
            </button>

            <button
              type="button"
              onClick={() => setShowDepthPopover((s) => !s)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold ${
                darkMode
                  ? "border-slate-700 bg-slate-800 text-slate-200"
                  : "border-slate-200 bg-slate-50 text-slate-800"
              }`}
            >
              <SlidersHorizontal className="h-4 w-4 text-teal-500" />
              + Depth/Note
            </button>
          </div>
        </div>

        {/* + Depth/Note Popover */}
        {showDepthPopover && (
          <div
            className={`mb-3 rounded-xl border p-3 ${
              darkMode
                ? "border-slate-700 bg-slate-950"
                : "border-slate-200 bg-slate-50"
            }`}
          >
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-1">
                <span className="font-bold opacity-70">Plane:</span>
                {(["Light", "Surgical", "Deep"] as PlaneLevel[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPlane(p)}
                    className={`min-h-[40px] rounded-lg px-2.5 font-bold ${
                      plane === p
                        ? "bg-teal-600 text-white"
                        : darkMode
                          ? "bg-slate-800 text-slate-300"
                          : "bg-white text-slate-700 border border-slate-200"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                <span className="font-bold opacity-70">MM:</span>
                {(["Pink", "Pale", "Muddy", "Brick"] as MucousMembrane[]).map(
                  (m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMm(m)}
                      className={`min-h-[40px] rounded-lg px-2.5 font-bold ${
                        mm === m
                          ? "bg-teal-600 text-white"
                          : darkMode
                            ? "bg-slate-800 text-slate-300"
                            : "bg-white text-slate-700 border border-slate-200"
                      }`}
                    >
                      {m}
                    </button>
                  )
                )}
              </div>
              <div className="flex items-center gap-1">
                <span className="font-bold opacity-70">CRT:</span>
                {(["<2s", "2s", ">2s"] as CrtStatus[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCrt(c)}
                    className={`min-h-[40px] rounded-lg px-2.5 font-bold ${
                      crt === c
                        ? "bg-teal-600 text-white"
                        : darkMode
                          ? "bg-slate-800 text-slate-300"
                          : "bg-white text-slate-700 border border-slate-200"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                <span className="font-bold opacity-70">Vent:</span>
                {(["Spontaneous", "Assisted", "IPPV"] as VentilationMode[]).map(
                  (v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setVentilation(v)}
                      className={`min-h-[40px] rounded-lg px-2.5 font-bold ${
                        ventilation === v
                          ? "bg-teal-600 text-white"
                          : darkMode
                            ? "bg-slate-800 text-slate-300"
                            : "bg-white text-slate-700 border border-slate-200"
                      }`}
                    >
                      {v === "Spontaneous" ? "Spont" : v}
                    </button>
                  )
                )}
              </div>
            </div>
            <div className="mt-2.5">
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional row note..."
                className={`min-h-[48px] w-full rounded-xl border px-3 text-base ${
                  darkMode
                    ? "border-slate-700 bg-slate-800 text-slate-100"
                    : "border-slate-300 bg-white text-slate-900"
                }`}
              />
            </div>
          </div>
        )}

        {/* Single-Row Roomy Numeric Tiles + Log Row Button */}
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8 items-end">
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
              aria-label="Vital Time"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold opacity-75">
              HR
            </label>
            <NumericInput
              value={hr}
              onChange={setHr}
              allowDecimal={false}
              placeholder="90"
              ariaLabel="Heart Rate"
              useTouchKeypad={touchKeypadEnabled}
              onOpenKeypad={() => setActiveKeypadId("hr")}
              onEnter={handleLogRow}
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold opacity-75">
              RR
            </label>
            <NumericInput
              value={rr}
              onChange={setRr}
              allowDecimal={false}
              placeholder="14"
              ariaLabel="Respiratory Rate"
              useTouchKeypad={touchKeypadEnabled}
              onOpenKeypad={() => setActiveKeypadId("rr")}
              onEnter={handleLogRow}
              className={inputClass}
            />
          </div>

          {columns.spo2 && (
            <div>
              <label className="mb-1 block text-xs font-semibold opacity-75">
                SpO₂ %
              </label>
              <NumericInput
                value={spo2}
                onChange={setSpo2}
                allowDecimal={false}
                placeholder="98"
                ariaLabel="SpO2"
                useTouchKeypad={touchKeypadEnabled}
                onOpenKeypad={() => setActiveKeypadId("spo2")}
                onEnter={handleLogRow}
                className={inputClass}
              />
            </div>
          )}

          {columns.etco2 && (
            <div>
              <label className="mb-1 block text-xs font-semibold opacity-75">
                EtCO₂
              </label>
              <NumericInput
                value={etco2}
                onChange={setEtco2}
                allowDecimal={false}
                placeholder="40"
                ariaLabel="EtCO2"
                useTouchKeypad={touchKeypadEnabled}
                onOpenKeypad={() => setActiveKeypadId("etco2")}
                onEnter={handleLogRow}
                className={inputClass}
              />
            </div>
          )}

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
                ariaLabel="Doppler Systolic"
                useTouchKeypad={touchKeypadEnabled}
                onOpenKeypad={() => setActiveKeypadId("sys")}
                onEnter={handleLogRow}
                className={inputClass}
              />
            </div>
          )}

          {columns.bp && bpMode === "oscillometric" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold opacity-75">
                  Sys
                </label>
                <NumericInput
                  value={sys}
                  onChange={setSys}
                  allowDecimal={false}
                  placeholder="105"
                  ariaLabel="Systolic BP"
                  useTouchKeypad={touchKeypadEnabled}
                  onOpenKeypad={() => setActiveKeypadId("sys")}
                  onEnter={handleLogRow}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold opacity-75">
                  Dia
                </label>
                <NumericInput
                  value={dia}
                  onChange={setDia}
                  allowDecimal={false}
                  placeholder="60"
                  ariaLabel="Diastolic BP"
                  useTouchKeypad={touchKeypadEnabled}
                  onOpenKeypad={() => setActiveKeypadId("dia")}
                  onEnter={handleLogRow}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold opacity-75">
                  MAP
                </label>
                <NumericInput
                  value={map}
                  onChange={(val) => {
                    setMapManual(val !== null);
                    setMap(val);
                  }}
                  allowDecimal={false}
                  placeholder="75"
                  ariaLabel="Mean Arterial Pressure"
                  useTouchKeypad={touchKeypadEnabled}
                  onOpenKeypad={() => setActiveKeypadId("map")}
                  onEnter={handleLogRow}
                  className={inputClass}
                />
              </div>
            </>
          )}

          {columns.temp && (
            <div>
              <label className="mb-1 block text-xs font-semibold opacity-75">
                Temp °{tempUnit}
              </label>
              <NumericInput
                value={temp}
                onChange={setTemp}
                placeholder={tempUnit === "F" ? "99.5" : "37.5"}
                ariaLabel="Temperature"
                useTouchKeypad={touchKeypadEnabled}
                onOpenKeypad={() => setActiveKeypadId("temp")}
                onEnter={handleLogRow}
                className={inputClass}
              />
            </div>
          )}

          {columns.gas && (
            <div>
              <label className="mb-1 block text-xs font-semibold opacity-75">
                {gasAgent === "TIVA" ? "TIVA" : `${gasAgent.slice(0, 3)} %`}
              </label>
              <NumericInput
                value={gasPercent}
                onChange={setGasPercent}
                placeholder="1.5"
                ariaLabel="Gas Percent"
                useTouchKeypad={touchKeypadEnabled}
                onOpenKeypad={() => setActiveKeypadId("gas")}
                onEnter={handleLogRow}
                className={inputClass}
              />
            </div>
          )}

          {columns.o2Flow && (
            <div>
              <label className="mb-1 block text-xs font-semibold opacity-75">
                O₂ L/m
              </label>
              <NumericInput
                value={o2Flow}
                onChange={setO2Flow}
                placeholder="1.0"
                ariaLabel="O2 Flow"
                useTouchKeypad={touchKeypadEnabled}
                onOpenKeypad={() => setActiveKeypadId("o2")}
                onEnter={handleLogRow}
                className={inputClass}
              />
            </div>
          )}

          {columns.fluids && (
            <div>
              <label className="mb-1 block text-xs font-semibold opacity-75">
                Fluids
              </label>
              <NumericInput
                value={fluidRateMlHr}
                onChange={setFluidRateMlHr}
                allowDecimal={false}
                placeholder="100"
                ariaLabel="Fluid Rate"
                useTouchKeypad={touchKeypadEnabled}
                onOpenKeypad={() => setActiveKeypadId("fluids")}
                onEnter={handleLogRow}
                className={inputClass}
              />
            </div>
          )}

          <div className="col-span-3 sm:col-span-2 lg:col-span-2 flex gap-2">
            {editingRowId && (
              <button
                type="button"
                onClick={() => setEditingRowId(null)}
                className="min-h-[48px] rounded-xl border border-slate-300 px-3 text-xs font-bold dark:border-slate-700"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              onClick={handleLogRow}
              className="flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 text-sm font-extrabold text-white shadow-sm hover:bg-teal-700 active:bg-teal-800"
            >
              <CheckCircle2 className="h-5 w-5" />
              {editingRowId ? "Save Row" : "Log Row"}
            </button>
          </div>
        </div>

        {/* Undo Banner */}
        {lastDeletedRow && (
          <div className="mt-2 flex items-center justify-between rounded-xl border border-slate-300 bg-slate-100 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800">
            <span>Deleted row ({lastDeletedRow.clockTime}).</span>
            <button
              type="button"
              onClick={() => {
                onRestoreVitalRow(lastDeletedRow);
                setLastDeletedRow(null);
              }}
              className="inline-flex items-center gap-1 font-bold text-teal-600 dark:text-teal-400"
            >
              <Undo2 className="h-3.5 w-3.5" /> Undo
            </button>
          </div>
        )}

        {/* Vitals History Table (inner scroll only, zero page overflow) */}
        <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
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
                  <th className="px-2.5 py-2.5">Plane</th>
                )}
                {columns.ventilation && <th className="px-2.5 py-2.5">Vent</th>}
                <th className="px-2.5 py-2.5 text-right">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {vitals.length === 0 ? (
                <tr>
                  <td
                    colSpan={13}
                    className="px-4 py-8 text-center text-sm opacity-60"
                  >
                    No vitals logged yet. Tap any field above and hit{" "}
                    <strong>Log Row</strong>.
                  </td>
                </tr>
              ) : (
                vitals.map((row) => {
                  const alerts = evaluateVitalAlerts(
                    row,
                    species,
                    weightKg,
                    bpMode,
                    thresholds
                  );
                  const alertFor = (param: VitalAlert["param"]) =>
                    alerts.find((a) => a.param === param);
                  const cellBadge = (
                    sev: "amber" | "red" | undefined,
                    text: React.ReactNode
                  ) =>
                    sev === "red" ? (
                      <span className="inline-block rounded-md bg-rose-600 px-1.5 py-0.5 text-xs font-extrabold text-white">
                        {text}
                      </span>
                    ) : sev === "amber" ? (
                      <span className="inline-block rounded-md bg-amber-400 px-1.5 py-0.5 text-xs font-extrabold text-slate-950">
                        {text}
                      </span>
                    ) : (
                      text
                    );

                  const bpSev =
                    alertFor("MAP")?.severity ??
                    alertFor("SYS")?.severity ??
                    alertFor("DIA")?.severity;

                  return (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedRowId(row.id)}
                      className={`cursor-pointer transition-colors ${
                        row.id === selectedRowId
                          ? darkMode
                            ? "bg-teal-950/60"
                            : "bg-teal-50"
                          : ""
                      }`}
                    >
                      <td className="px-3 py-2.5 font-mono text-xs font-bold">
                        {row.clockTime}
                      </td>
                      <td className="px-2.5 py-2.5 font-semibold tabular-nums">
                        {cellBadge(alertFor("HR")?.severity, row.hr ?? "—")}
                      </td>
                      <td className="px-2.5 py-2.5 tabular-nums">
                        {row.rr ?? "—"}
                      </td>
                      {columns.spo2 && (
                        <td className="px-2.5 py-2.5 tabular-nums">
                          {cellBadge(
                            alertFor("SpO2")?.severity,
                            row.spo2 !== null ? `${row.spo2}%` : "—"
                          )}
                        </td>
                      )}
                      {columns.etco2 && (
                        <td className="px-2.5 py-2.5 tabular-nums">
                          {cellBadge(
                            alertFor("EtCO2")?.severity,
                            row.etco2 ?? "—"
                          )}
                        </td>
                      )}
                      {columns.bp && (
                        <td className="px-2.5 py-2.5 font-medium tabular-nums">
                          {cellBadge(
                            bpSev,
                            bpMode === "doppler"
                              ? row.sys !== null
                                ? `${row.sys}`
                                : "—"
                              : `${row.sys ?? "—"}/${row.dia ?? "—"} (${
                                  row.map ?? "—"
                                })`
                          )}
                        </td>
                      )}
                      {columns.temp && (
                        <td className="px-2.5 py-2.5 tabular-nums">
                          {cellBadge(
                            alertFor("Temp")?.severity,
                            row.temp !== null
                              ? `${row.temp}°${row.tempUnit}`
                              : "—"
                          )}
                        </td>
                      )}
                      {columns.gas && (
                        <td className="px-2.5 py-2.5 tabular-nums">
                          {row.gasPercent !== null ? `${row.gasPercent}%` : "—"}
                        </td>
                      )}
                      {columns.o2Flow && (
                        <td className="px-2.5 py-2.5 tabular-nums">
                          {row.o2Flow !== null ? `${row.o2Flow}` : "—"}
                        </td>
                      )}
                      {columns.fluids && (
                        <td className="px-2.5 py-2.5 tabular-nums">
                          {row.fluidRateMlHr ?? "—"}
                        </td>
                      )}
                      {columns.planePerfusion && (
                        <td className="px-2.5 py-2.5 text-xs">
                          {[row.plane, row.mm, row.crt]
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
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-sky-500 hover:bg-sky-500/10"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setLastDeletedRow(row);
                              onDeleteVitalRow(row.id);
                            }}
                            aria-label={`Delete row ${row.clockTime}`}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-500/10"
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

      {touchKeypadEnabled && (
        <TouchKeypad
          fields={keypadFields}
          activeFieldId={activeKeypadId}
          onSelectField={setActiveKeypadId}
          darkMode={darkMode}
        />
      )}
    </div>
  );
}
