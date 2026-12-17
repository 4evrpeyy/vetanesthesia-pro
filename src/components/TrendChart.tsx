"use client";

import React, { useState } from "react";
import {
  BpMode,
  GasAgent,
  Species,
  SurgicalEvent,
  TempUnit,
  ThresholdSettings,
  VitalRow,
} from "@/types/anesthesia";
import { getThresholdsForPatient } from "@/utils/clinicalMath";

interface TrendChartProps {
  vitals: VitalRow[];
  events: SurgicalEvent[];
  bpMode: BpMode;
  tempUnit: TempUnit;
  gasAgent: GasAgent;
  species: Species;
  weightKg: number | null;
  thresholds: ThresholdSettings;
  selectedRowId: string | null;
  onSelectRow?: (rowId: string) => void;
  darkMode?: boolean;
  forPrint?: boolean;
}

const MARKER_TYPES = new Set([
  "Intubated",
  "Incision",
  "Closure",
  "Fluid Bolus",
  "Drug / Med",
  "Gas Off",
  "Extubated",
]);

export function TrendChart({
  vitals,
  events,
  bpMode,
  tempUnit,
  gasAgent,
  species,
  weightKg,
  thresholds,
  selectedRowId,
  onSelectRow,
  darkMode = false,
  forPrint = false,
}: TrendChartProps) {
  const [showSecondaryStrip, setShowSecondaryStrip] = useState(true);

  const width = 920;
  const mainHeight = 220;
  const stripHeight = showSecondaryStrip ? 115 : 0;
  const totalHeight = mainHeight + stripHeight + (showSecondaryStrip ? 16 : 0);
  const padLeft = 46;
  const padRight = 24;
  const padTop = 26;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = mainHeight - padTop - padBottom;

  const patientThresholds = getThresholdsForPatient(species, weightKg, thresholds);
  const hypoThreshold =
    bpMode === "doppler"
      ? patientThresholds.sysLowRed
      : patientThresholds.mapLowRed;

  // Timeline bounds across vitals & events
  const allTimes = [
    ...vitals.map((v) => v.timestampMs),
    ...events.filter((e) => MARKER_TYPES.has(e.type)).map((e) => e.timestampMs),
  ];
  const minT = allTimes.length > 0 ? Math.min(...allTimes) : 0;
  const maxT = allTimes.length > 0 ? Math.max(...allTimes) : 1;
  const spanT = Math.max(maxT - minT, 60_000);

  const xForTime = (t: number) =>
    vitals.length <= 1 && events.length === 0
      ? padLeft + plotW / 2
      : padLeft + ((t - minT) / spanT) * plotW;

  // Y scale for Cardiopulmonary (0 - 220)
  const maxY = species === "Feline" ? 240 : 200;
  const yForMain = (val: number) => {
    const clamped = Math.max(0, Math.min(maxY, val));
    return padTop + plotH - (clamped / maxY) * plotH;
  };

  const buildPath = (
    points: Array<{ x: number; y: number }>,
    step = false
  ): string => {
    if (points.length === 0) return "";
    return points
      .map((p, idx) => {
        if (idx === 0) return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
        if (step) {
          const prev = points[idx - 1];
          return `L ${p.x.toFixed(1)} ${prev.y.toFixed(1)} L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
        }
        return `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      })
      .join(" ");
  };

  const hrPts = vitals
    .filter((v) => v.hr !== null)
    .map((v) => ({ x: xForTime(v.timestampMs), y: yForMain(v.hr!), row: v }));
  const rrPts = vitals
    .filter((v) => v.rr !== null)
    .map((v) => ({ x: xForTime(v.timestampMs), y: yForMain(v.rr!), row: v }));
  const bpPts = vitals
    .map((v) => {
      const val = bpMode === "doppler" ? v.sys : v.map;
      return val !== null
        ? { x: xForTime(v.timestampMs), y: yForMain(val), row: v, val }
        : null;
    })
    .filter((p): p is NonNullable<typeof p> => p !== null);

  // Secondary strip scaling
  const stripTop = mainHeight + 14;
  const stripPlotH = stripHeight - 28;
  const yForSpo2 = (val: number) =>
    stripTop + stripPlotH - ((Math.max(70, Math.min(100, val)) - 70) / 30) * stripPlotH;
  const yForEtco2 = (val: number) =>
    stripTop + stripPlotH - ((Math.max(15, Math.min(75, val)) - 15) / 60) * stripPlotH;
  const yForGas = (val: number) =>
    stripTop + stripPlotH - (Math.max(0, Math.min(5, val)) / 5) * stripPlotH;
  const yForTemp = (val: number, unit: TempUnit) => {
    const f = unit === "C" ? (val * 9) / 5 + 32 : val;
    return stripTop + stripPlotH - ((Math.max(92, Math.min(106, f)) - 92) / 14) * stripPlotH;
  };

  const spo2Pts = vitals
    .filter((v) => v.spo2 !== null)
    .map((v) => ({ x: xForTime(v.timestampMs), y: yForSpo2(v.spo2!), row: v }));
  const etco2Pts = vitals
    .filter((v) => v.etco2 !== null)
    .map((v) => ({ x: xForTime(v.timestampMs), y: yForEtco2(v.etco2!), row: v }));
  const gasPts = vitals
    .filter((v) => v.gasPercent !== null)
    .map((v) => ({ x: xForTime(v.timestampMs), y: yForGas(v.gasPercent!), row: v }));
  const tempPts = vitals
    .filter((v) => v.temp !== null)
    .map((v) => ({
      x: xForTime(v.timestampMs),
      y: yForTemp(v.temp!, v.tempUnit),
      row: v,
    }));

  const isDark = darkMode && !forPrint;
  const gridColor = isDark ? "#334155" : "#e2e8f0";
  const textColor = isDark ? "#cbd5e1" : "#475569";
  const hypoFill = isDark ? "rgba(225, 29, 72, 0.14)" : "rgba(225, 29, 72, 0.08)";
  const hypoY = yForMain(hypoThreshold);
  const hypoH = padTop + plotH - hypoY;

  const markerEvents = events.filter((e) => MARKER_TYPES.has(e.type));

  return (
    <div
      className={`rounded-xl border p-3 ${
        isDark
          ? "border-slate-700 bg-slate-900/90 text-slate-100"
          : "border-slate-200 bg-white text-slate-900"
      }`}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          <span className="text-sm font-bold">Live Trend Graph</span>
          <span className="inline-flex items-center gap-1.5 text-rose-500">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
            HR (bpm)
          </span>
          <span className="inline-flex items-center gap-1.5 text-sky-500">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
            RR (rpm)
          </span>
          <span className="inline-flex items-center gap-1.5 text-teal-600 dark:text-teal-400">
            <span className="h-2.5 w-2.5 rounded-full bg-teal-500" />
            {bpMode === "doppler" ? "Doppler Sys" : "MAP (mm Hg)"}
          </span>
          <span className="inline-flex items-center gap-1.5 text-rose-600/80 dark:text-rose-400/80">
            <span className="h-2.5 w-2.5 rounded-xs bg-rose-500/20 border border-rose-500/50" />
            Hypotension (&le;{hypoThreshold})
          </span>
        </div>

        {!forPrint && (
          <button
            type="button"
            onClick={() => setShowSecondaryStrip((s) => !s)}
            className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
              isDark
                ? "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
          >
            {showSecondaryStrip ? "Hide SpO₂/EtCO₂/Temp Strip" : "Show SpO₂/EtCO₂/Temp Strip"}
          </button>
        )}
      </div>

      {vitals.length === 0 && markerEvents.length === 0 ? (
        <div
          className={`flex h-40 items-center justify-center rounded-lg border border-dashed text-sm ${
            isDark
              ? "border-slate-700 text-slate-400"
              : "border-slate-300 text-slate-500"
          }`}
        >
          Log your first vitals row or surgical event to plot the live anesthesia trend.
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${totalHeight}`}
            className="h-auto w-full min-w-[600px] select-none"
            role="img"
            aria-label="Live Anesthesia Vitals Trend Graph"
          >
            {/* Hypotension Zone */}
            <rect
              x={padLeft}
              y={hypoY}
              width={plotW}
              height={Math.max(0, hypoH)}
              fill={hypoFill}
            />

            {/* Horizontal Grid Lines */}
            {[0, 40, 80, 120, 160, 200].map((val) => {
              if (val > maxY) return null;
              const y = yForMain(val);
              return (
                <g key={val}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={padLeft + plotW}
                    y2={y}
                    stroke={gridColor}
                    strokeWidth={1}
                  />
                  <text
                    x={padLeft - 6}
                    y={y + 4}
                    textAnchor="end"
                    fontSize={10}
                    fill={textColor}
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Vertical Dashed Event Markers */}
            {markerEvents.map((ev, idx) => {
              const x = xForTime(ev.timestampMs);
              const staggerY = idx % 2 === 0 ? 12 : 22;
              const alignRight = x > width - 130;
              return (
                <g key={ev.id}>
                  <line
                    x1={x}
                    y1={padTop}
                    x2={x}
                    y2={mainHeight + stripHeight - 10}
                    stroke={isDark ? "#94a3b8" : "#64748b"}
                    strokeWidth={1.2}
                    strokeDasharray="4 3"
                  />
                  <text
                    x={alignRight ? x - 4 : x + 3}
                    y={staggerY}
                    textAnchor={alignRight ? "end" : "start"}
                    fontSize={9.5}
                    fontWeight="bold"
                    fill={isDark ? "#e2e8f0" : "#334155"}
                  >
                    {ev.label} ({ev.clockTime})
                  </text>
                </g>
              );
            })}

            {/* Series Lines */}
            {hrPts.length > 1 && (
              <path
                d={buildPath(hrPts)}
                fill="none"
                stroke="#e11d48"
                strokeWidth={2.2}
              />
            )}
            {rrPts.length > 1 && (
              <path
                d={buildPath(rrPts)}
                fill="none"
                stroke="#0284c7"
                strokeWidth={2}
              />
            )}
            {bpPts.length > 1 && (
              <path
                d={buildPath(bpPts)}
                fill="none"
                stroke="#0d9488"
                strokeWidth={3}
              />
            )}

            {/* Interactive Points */}
            {hrPts.map((p) => {
              const isSel = p.row.id === selectedRowId;
              return (
                <circle
                  key={`hr-${p.row.id}`}
                  cx={p.x}
                  cy={p.y}
                  r={isSel ? 6 : 4}
                  fill="#e11d48"
                  stroke={isSel ? "#ffffff" : "none"}
                  strokeWidth={2}
                  className="cursor-pointer"
                  onClick={() => onSelectRow?.(p.row.id)}
                />
              );
            })}
            {rrPts.map((p) => {
              const isSel = p.row.id === selectedRowId;
              return (
                <circle
                  key={`rr-${p.row.id}`}
                  cx={p.x}
                  cy={p.y}
                  r={isSel ? 5.5 : 3.5}
                  fill="#0284c7"
                  stroke={isSel ? "#ffffff" : "none"}
                  strokeWidth={2}
                  className="cursor-pointer"
                  onClick={() => onSelectRow?.(p.row.id)}
                />
              );
            })}
            {bpPts.map((p) => {
              const isSel = p.row.id === selectedRowId;
              return (
                <circle
                  key={`bp-${p.row.id}`}
                  cx={p.x}
                  cy={p.y}
                  r={isSel ? 6.5 : 4.5}
                  fill="#0d9488"
                  stroke={isSel ? "#ffffff" : "none"}
                  strokeWidth={2}
                  className="cursor-pointer"
                  onClick={() => onSelectRow?.(p.row.id)}
                />
              );
            })}

            {/* X-axis clock labels */}
            {vitals.map((v, idx) => {
              if (vitals.length > 12 && idx % 2 !== 0 && idx !== vitals.length - 1) {
                return null;
              }
              const x = xForTime(v.timestampMs);
              return (
                <text
                  key={`t-${v.id}`}
                  x={x}
                  y={mainHeight - 6}
                  textAnchor="middle"
                  fontSize={10}
                  fill={textColor}
                >
                  {v.clockTime}
                </text>
              );
            })}

            {/* Secondary Strip: SpO2, EtCO2, Temp, Gas% */}
            {showSecondaryStrip && (
              <g>
                <line
                  x1={padLeft}
                  y1={stripTop}
                  x2={padLeft + plotW}
                  y2={stripTop}
                  stroke={gridColor}
                  strokeWidth={1}
                />
                <line
                  x1={padLeft}
                  y1={stripTop + stripPlotH}
                  x2={padLeft + plotW}
                  y2={stripTop + stripPlotH}
                  stroke={gridColor}
                  strokeWidth={1}
                />
                <text
                  x={padLeft - 6}
                  y={stripTop + 12}
                  textAnchor="end"
                  fontSize={9}
                  fill="#10b981"
                >
                  SpO₂
                </text>
                <text
                  x={padLeft - 6}
                  y={stripTop + 26}
                  textAnchor="end"
                  fontSize={9}
                  fill="#8b5cf6"
                >
                  EtCO₂
                </text>
                <text
                  x={padLeft - 6}
                  y={stripTop + 40}
                  textAnchor="end"
                  fontSize={9}
                  fill="#f59e0b"
                >
                  °{tempUnit}
                </text>
                <text
                  x={padLeft - 6}
                  y={stripTop + 54}
                  textAnchor="end"
                  fontSize={9}
                  fill="#64748b"
                >
                  {gasAgent === "TIVA" ? "TIVA" : `${gasAgent.slice(0, 3)}%`}
                </text>

                {spo2Pts.length > 1 && (
                  <path
                    d={buildPath(spo2Pts)}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth={1.8}
                  />
                )}
                {etco2Pts.length > 1 && (
                  <path
                    d={buildPath(etco2Pts)}
                    fill="none"
                    stroke="#8b5cf6"
                    strokeWidth={1.8}
                  />
                )}
                {tempPts.length > 1 && (
                  <path
                    d={buildPath(tempPts)}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth={1.8}
                  />
                )}
                {gasPts.length > 1 && (
                  <path
                    d={buildPath(gasPts, true)}
                    fill="none"
                    stroke="#64748b"
                    strokeWidth={1.6}
                    strokeDasharray="3 2"
                  />
                )}

                {[...spo2Pts, ...etco2Pts, ...tempPts].map((p, idx) => (
                  <circle
                    key={`sec-${idx}`}
                    cx={p.x}
                    cy={p.y}
                    r={2.8}
                    fill={isDark ? "#e2e8f0" : "#334155"}
                    className="cursor-pointer"
                    onClick={() => onSelectRow?.(p.row.id)}
                  />
                ))}
              </g>
            )}
          </svg>
        </div>
      )}
    </div>
  );
}
