"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, Check, Delete, Minus, Plus, X } from "lucide-react";

export interface KeypadFieldSpec {
  id: string;
  label: string;
  value: number | null;
  allowDecimal?: boolean;
  step?: number;
  defaultBase?: number;
  onChange: (val: number | null) => void;
}

interface TouchKeypadProps {
  fields: KeypadFieldSpec[];
  activeFieldId: string | null;
  onSelectField: (id: string | null) => void;
  darkMode: boolean;
}

export function TouchKeypad({
  fields,
  activeFieldId,
  onSelectField,
  darkMode,
}: TouchKeypadProps) {
  const activeIdx = fields.findIndex((f) => f.id === activeFieldId);
  const activeField = activeIdx >= 0 ? fields[activeIdx] : null;
  const [buffer, setBuffer] = useState("");

  useEffect(() => {
    if (activeField) {
      setBuffer(activeField.value === null ? "" : String(activeField.value));
    }
  }, [activeFieldId, activeField?.value]);

  if (!activeField) return null;

  const commitBuffer = (nextBuf: string) => {
    setBuffer(nextBuf);
    if (nextBuf === "" || nextBuf === ".") {
      activeField.onChange(null);
      return;
    }
    const num = Number(nextBuf);
    if (Number.isFinite(num)) {
      activeField.onChange(num);
    }
  };

  const handleDigit = (d: string) => {
    if (d === "." && (!activeField.allowDecimal || buffer.includes("."))) {
      return;
    }
    let next = buffer + d;
    if (next.length > 1 && next.startsWith("0") && next[1] !== ".") {
      next = next.replace(/^0+/, "") || "0";
    }
    commitBuffer(next);
  };

  const handleBackspace = () => {
    const next = buffer.slice(0, -1);
    commitBuffer(next);
  };

  const handleNudge = (dir: -1 | 1) => {
    const step = activeField.step ?? 1;
    const base = activeField.value ?? activeField.defaultBase ?? 0;
    const decimals = step < 1 ? (String(step).split(".")[1]?.length ?? 1) : 0;
    const nextVal = Number(Math.max(0, base + dir * step).toFixed(decimals));
    commitBuffer(String(nextVal));
  };

  const handleNextField = () => {
    if (activeIdx + 1 < fields.length) {
      onSelectField(fields[activeIdx + 1].id);
    } else {
      onSelectField(null);
    }
  };

  const keyBtnClass = `flex min-h-[50px] items-center justify-center rounded-xl border text-lg font-bold transition-colors active:scale-95 ${
    darkMode
      ? "border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700"
      : "border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100"
  }`;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex justify-center p-3 pointer-events-none safe-bottom no-print">
      <div
        role="dialog"
        aria-label={`Touch Keypad for ${activeField.label}`}
        className={`pointer-events-auto w-full max-w-sm rounded-2xl border p-3.5 shadow-2xl ${
          darkMode
            ? "border-slate-700 bg-slate-900/98 text-slate-100"
            : "border-slate-300 bg-white/98 text-slate-900"
        }`}
      >
        {/* Header */}
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              {activeField.label}
            </div>
            <div className="font-mono text-2xl font-extrabold tabular-nums">
              {buffer || "—"}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleNudge(-1)}
              aria-label="Decrement value"
              className={`flex h-12 w-12 items-center justify-center rounded-xl border ${
                darkMode
                  ? "border-slate-700 bg-slate-800"
                  : "border-slate-200 bg-slate-100"
              }`}
            >
              <Minus className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => handleNudge(1)}
              aria-label="Increment value"
              className={`flex h-12 w-12 items-center justify-center rounded-xl border ${
                darkMode
                  ? "border-slate-700 bg-slate-800"
                  : "border-slate-200 bg-slate-100"
              }`}
            >
              <Plus className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => onSelectField(null)}
              aria-label="Close Touch Keypad"
              className="flex h-12 w-12 items-center justify-center rounded-xl hover:bg-slate-500/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 0-9 Grid */}
        <div className="grid grid-cols-3 gap-2">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className={keyBtnClass}
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleDigit(".")}
            disabled={!activeField.allowDecimal}
            className={`${keyBtnClass} ${
              !activeField.allowDecimal ? "opacity-35" : ""
            }`}
          >
            .
          </button>
          <button
            type="button"
            onClick={() => handleDigit("0")}
            className={keyBtnClass}
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Backspace"
            className={keyBtnClass}
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>

        {/* Clear / Next / Done */}
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => commitBuffer("")}
            className={`min-h-[48px] rounded-xl border text-sm font-bold ${
              darkMode
                ? "border-slate-700 bg-slate-800 text-slate-300"
                : "border-slate-200 bg-slate-100 text-slate-700"
            }`}
          >
            Clear
          </button>
          <button
            type="button"
            onClick={handleNextField}
            className="flex min-h-[48px] items-center justify-center gap-1 rounded-xl bg-sky-600 text-sm font-bold text-white hover:bg-sky-700"
          >
            Next <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onSelectField(null)}
            className="flex min-h-[48px] items-center justify-center gap-1 rounded-xl bg-teal-600 text-sm font-bold text-white hover:bg-teal-700"
          >
            <Check className="h-4 w-4" /> Done
          </button>
        </div>
      </div>
    </div>
  );
}
