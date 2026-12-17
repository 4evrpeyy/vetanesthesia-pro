"use client";

import React, { useState } from "react";
import { HeartHandshake, Plus, Trash2 } from "lucide-react";
import {
  RecoveryMilestones,
  RecoveryQuality,
  RecoveryRow,
  TempUnit,
} from "@/types/anesthesia";
import { CollapsibleSection } from "@/components/CollapsibleSection";
import { NumericInput } from "@/components/NumericInput";
import { formatClockTime } from "@/utils/clinicalMath";

interface RecoverySectionProps {
  rows: RecoveryRow[];
  milestones: RecoveryMilestones;
  tempUnit: TempUnit;
  isOpen: boolean;
  onToggle: () => void;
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

export function RecoverySection({
  rows,
  milestones,
  tempUnit,
  isOpen,
  onToggle,
  onAddRow,
  onDeleteRow,
  onUpdateMilestones,
  darkMode,
}: RecoverySectionProps) {
  const [temp, setTemp] = useState<number | null>(null);
  const [hr, setHr] = useState<number | null>(null);
  const [rr, setRr] = useState<number | null>(null);
  const [painScore, setPainScore] = useState<0 | 1 | 2 | 3 | 4 | null>(0);
  const [notes, setNotes] = useState("");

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
  };

  const stampMilestone = (key: keyof Omit<RecoveryMilestones, "quality">) => {
    const current = milestones[key];
    onUpdateMilestones({
      ...milestones,
      [key]: current ? "" : formatClockTime(Date.now()),
    });
  };

  const inputClass = `h-11 w-full rounded-lg border px-2.5 text-sm ${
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
        {rows.length} {rows.length === 1 ? "Check" : "Checks"}
      </span>
      {milestones.quality && (
        <span
          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
            milestones.quality === "Smooth"
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              : "border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300"
          }`}
        >
          {milestones.quality}
        </span>
      )}
    </div>
  );

  return (
    <CollapsibleSection
      title="Post-Op Recovery Tracker (15-Min Checks)"
      icon={<HeartHandshake className="h-5 w-5 text-emerald-500" />}
      isOpen={isOpen}
      onToggle={onToggle}
      summaryBadges={summaryBadges}
      darkMode={darkMode}
    >
      <div className="space-y-4">
        {/* 1-Tap Recovery Milestones */}
        <div>
          <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide opacity-70">
            1-Tap Recovery Milestones
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["swallowingExtubatedTime", "Swallowing / Extubated"],
                ["sternalTime", "Sternal"],
                ["standingTime", "Standing / Ambulatory"],
                ["offeredFoodWaterTime", "Offered Food/Water"],
                ["transferredTime", "Transferred / Discharge"],
              ] as Array<[keyof Omit<RecoveryMilestones, "quality">, string]>
            ).map(([key, label]) => {
              const stamped = milestones[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => stampMilestone(key)}
                  className={`min-h-[44px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors touch-manipulation ${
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
        </div>

        {/* Recovery Quality */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide opacity-70">
            Overall Recovery Quality:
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
              className={`min-h-[40px] rounded-lg border px-3 text-xs font-semibold transition-colors ${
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

        {/* Recovery Check Composer */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6 sm:items-end">
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">
              Temp (°{tempUnit})
            </label>
            <NumericInput
              value={temp}
              onChange={setTemp}
              placeholder={tempUnit === "F" ? "99.0" : "37.2"}
              className={inputClass}
              ariaLabel="Recovery Temp"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">
              HR (bpm)
            </label>
            <NumericInput
              value={hr}
              onChange={setHr}
              allowDecimal={false}
              placeholder="100"
              className={inputClass}
              ariaLabel="Recovery HR"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">
              RR (rpm)
            </label>
            <NumericInput
              value={rr}
              onChange={setRr}
              allowDecimal={false}
              placeholder="22"
              className={inputClass}
              ariaLabel="Recovery RR"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium opacity-75">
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
            <label className="mb-1 block text-xs font-medium opacity-75">
              Attitude / Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="BAR, warm, quiet"
              className={inputClass}
            />
          </div>
          <div>
            <button
              type="button"
              onClick={handleAddRecoveryRow}
              className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Log Check
            </button>
          </div>
        </div>

        {/* Recovery Rows Table */}
        {rows.length > 0 && (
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
                  <th className="px-3 py-2">Temp</th>
                  <th className="px-3 py-2">HR</th>
                  <th className="px-3 py-2">RR</th>
                  <th className="px-3 py-2">Pain</th>
                  <th className="px-3 py-2">Attitude / Notes</th>
                  <th className="px-3 py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2 font-mono text-xs">{r.clockTime}</td>
                    <td className="px-3 py-2">
                      {r.temp !== null ? `${r.temp}°${r.tempUnit}` : "—"}
                    </td>
                    <td className="px-3 py-2">{r.hr ?? "—"}</td>
                    <td className="px-3 py-2">{r.rr ?? "—"}</td>
                    <td className="px-3 py-2">{r.painScore ?? "—"} / 4</td>
                    <td className="px-3 py-2 text-xs">{r.notes || "—"}</td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteRow(r.id)}
                        aria-label={`Delete recovery row ${r.clockTime}`}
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
      </div>
    </CollapsibleSection>
  );
}
