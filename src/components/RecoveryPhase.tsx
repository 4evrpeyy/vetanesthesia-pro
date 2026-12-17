"use client";

import React, { useMemo, useState } from "react";
import { HeartHandshake, Plus, Trash2 } from "lucide-react";
import {
  RecoveryMilestones,
  RecoveryQuality,
  RecoveryRow,
  TempUnit,
} from "@/types/anesthesia";
import { NumericInput } from "@/components/NumericInput";
import { KeypadFieldSpec, TouchKeypad } from "@/components/TouchKeypad";
import { formatClockTime } from "@/utils/clinicalMath";

interface RecoveryPhaseProps {
  rows: RecoveryRow[];
  milestones: RecoveryMilestones;
  tempUnit: TempUnit;
  touchKeypadEnabled: boolean;
  onAddRow: (row: RecoveryRow) => void;
  onDeleteRow: (id: string) => void;
  onUpdateMilestones: (next: RecoveryMilestones) => void;
  darkMode: boolean;
}

const QUALITIES: RecoveryQuality[] = [
  "Smooth",
  "Mild Dysphoria",
  "Rough / Prolonged",
];

export function RecoveryPhase({
  rows,
  milestones,
  tempUnit,
  touchKeypadEnabled,
  onAddRow,
  onDeleteRow,
  onUpdateMilestones,
  darkMode,
}: RecoveryPhaseProps) {
  const [temp, setTemp] = useState<number | null>(null);
  const [hr, setHr] = useState<number | null>(null);
  const [rr, setRr] = useState<number | null>(null);
  const [painScore, setPainScore] = useState<0 | 1 | 2 | 3 | 4 | null>(0);
  const [notes, setNotes] = useState("");
  const [activeKeypadId, setActiveKeypadId] = useState<string | null>(null);

  const keypadFields: KeypadFieldSpec[] = useMemo(
    () => [
      {
        id: "rec-temp",
        label: `Temp (°${tempUnit})`,
        value: temp,
        allowDecimal: true,
        step: 0.2,
        defaultBase: tempUnit === "F" ? 99.0 : 37.2,
        onChange: setTemp,
      },
      {
        id: "rec-hr",
        label: "HR (bpm)",
        value: hr,
        allowDecimal: false,
        step: 5,
        defaultBase: 100,
        onChange: setHr,
      },
      {
        id: "rec-rr",
        label: "RR (rpm)",
        value: rr,
        allowDecimal: false,
        step: 2,
        defaultBase: 22,
        onChange: setRr,
      },
    ],
    [temp, hr, rr, tempUnit]
  );

  const handleAddRecoveryRow = () => {
    const now = Date.now();
    onAddRow({
      id: `rec-${now}-${Math.random().toString(36).slice(2, 6)}`,
      timestampMs: now,
      clockTime: formatClockTime(now),
      temp,
      tempUnit,
      hr,
      rr,
      painScore,
      notes: notes.trim(),
    });
    setNotes("");
    setActiveKeypadId(null);
  };

  const stampMilestone = (key: keyof Omit<RecoveryMilestones, "quality">) => {
    const current = milestones[key];
    onUpdateMilestones({
      ...milestones,
      [key]: current ? "" : formatClockTime(Date.now()),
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
      <section className={cardClass}>
        <div className="mb-3 flex items-center gap-2">
          <HeartHandshake className="h-5 w-5 text-emerald-500" />
          <h2 className="text-base font-bold">
            Post-Op Recovery Milestones & Quality
          </h2>
        </div>

        {/* 1-Tap Milestones */}
        <div className="flex flex-wrap gap-2 mb-4">
          {(
            [
              ["swallowingExtubatedTime", "Extubated"],
              ["sternalTime", "Sternal"],
              ["standingTime", "Standing"],
              ["offeredFoodWaterTime", "Offered Food/Water"],
              ["transferredTime", "Kennel / Ready"],
            ] as Array<[keyof Omit<RecoveryMilestones, "quality">, string]>
          ).map(([key, label]) => {
            const stamped = milestones[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => stampMilestone(key)}
                className={`min-h-[48px] rounded-xl border px-3.5 text-sm font-bold transition-colors ${
                  stamped
                    ? darkMode
                      ? "border-emerald-500 bg-emerald-950/60 text-emerald-300"
                      : "border-emerald-500 bg-emerald-50 text-emerald-800"
                    : darkMode
                      ? "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {label} {stamped ? `(${stamped})` : ""}
              </button>
            );
          })}
        </div>

        {/* Overall Recovery Quality */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider opacity-70">
            Recovery Quality:
          </span>
          {QUALITIES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() =>
                onUpdateMilestones({
                  ...milestones,
                  quality: milestones.quality === q ? "" : q,
                })
              }
              className={`min-h-[48px] rounded-xl border px-3.5 text-sm font-bold transition-colors ${
                milestones.quality === q
                  ? "border-teal-600 bg-teal-600 text-white"
                  : darkMode
                    ? "border-slate-700 bg-slate-800 text-slate-300"
                    : "border-slate-200 bg-slate-50 text-slate-700"
              }`}
            >
              {q}
            </button>
          ))}
        </div>
      </section>

      {/* 15-Min Recovery Check Composer + Table */}
      <section className={cardClass}>
        <h3 className="mb-3 text-sm font-bold uppercase tracking-wide opacity-75">
          15-Minute Recovery Checks
        </h3>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6 sm:items-end mb-4">
          <div>
            <label className="mb-1 block text-xs font-semibold opacity-75">
              Temp (°{tempUnit})
            </label>
            <NumericInput
              value={temp}
              onChange={setTemp}
              placeholder={tempUnit === "F" ? "99.0" : "37.2"}
              ariaLabel="Recovery Temp"
              useTouchKeypad={touchKeypadEnabled}
              onOpenKeypad={() => setActiveKeypadId("rec-temp")}
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold opacity-75">
              HR (bpm)
            </label>
            <NumericInput
              value={hr}
              onChange={setHr}
              allowDecimal={false}
              placeholder="100"
              ariaLabel="Recovery HR"
              useTouchKeypad={touchKeypadEnabled}
              onOpenKeypad={() => setActiveKeypadId("rec-hr")}
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold opacity-75">
              RR (rpm)
            </label>
            <NumericInput
              value={rr}
              onChange={setRr}
              allowDecimal={false}
              placeholder="22"
              ariaLabel="Recovery RR"
              useTouchKeypad={touchKeypadEnabled}
              onOpenKeypad={() => setActiveKeypadId("rec-rr")}
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold opacity-75">
              Pain (0–4)
            </label>
            <select
              value={painScore ?? ""}
              onChange={(e) =>
                setPainScore(
                  e.target.value === ""
                    ? null
                    : (Number(e.target.value) as 0 | 1 | 2 | 3 | 4)
                )
              }
              className={inputClass}
            >
              <option value="0">0 — None</option>
              <option value="1">1 — Mild</option>
              <option value="2">2 — Moderate</option>
              <option value="3">3 — Severe</option>
              <option value="4">4 — Extreme</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold opacity-75">
              Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="BAR, warm"
              className={inputClass}
            />
          </div>
          <div>
            <button
              type="button"
              onClick={handleAddRecoveryRow}
              className="flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Log Check
            </button>
          </div>
        </div>

        {rows.length > 0 && (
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
                  <th className="px-3 py-2.5">Time</th>
                  <th className="px-3 py-2.5">Temp</th>
                  <th className="px-3 py-2.5">HR</th>
                  <th className="px-3 py-2.5">RR</th>
                  <th className="px-3 py-2.5">Pain</th>
                  <th className="px-3 py-2.5">Notes</th>
                  <th className="px-3 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2.5 font-mono text-xs font-bold">
                      {r.clockTime}
                    </td>
                    <td className="px-3 py-2.5">
                      {r.temp !== null ? `${r.temp}°${r.tempUnit}` : "—"}
                    </td>
                    <td className="px-3 py-2.5">{r.hr ?? "—"}</td>
                    <td className="px-3 py-2.5">{r.rr ?? "—"}</td>
                    <td className="px-3 py-2.5">{r.painScore ?? "—"} / 4</td>
                    <td className="px-3 py-2.5 text-xs">{r.notes || "—"}</td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteRow(r.id)}
                        aria-label={`Delete recovery row ${r.clockTime}`}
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
      </section>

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
