"use client";

import React, { useState } from "react";
import {
  Copy,
  FileCheck2,
  History,
  PlusCircle,
  Printer,
} from "lucide-react";
import {
  AnesthesiaCase,
  ClinicSettings,
  DoctorProfile,
} from "@/types/anesthesia";
import { generateAnesthesiaSoapSummary } from "@/utils/anesthesiaSoap";

interface RecordPrintPhaseProps {
  caseData: AnesthesiaCase;
  clinic: ClinicSettings;
  doctor: DoctorProfile | undefined;
  archivedCases: AnesthesiaCase[];
  soapCopied: boolean;
  onCopySoap: () => void;
  onPrint: () => void;
  onArchiveAndNewCase: () => void;
  onLoadArchivedCase: (archived: AnesthesiaCase) => void;
  darkMode: boolean;
}

export function RecordPrintPhase({
  caseData,
  clinic,
  doctor,
  archivedCases,
  soapCopied,
  onCopySoap,
  onPrint,
  onArchiveAndNewCase,
  onLoadArchivedCase,
  darkMode,
}: RecordPrintPhaseProps) {
  const [confirmNew, setConfirmNew] = useState(false);
  const soapPreview = generateAnesthesiaSoapSummary(caseData, clinic, doctor);

  const cardClass = `rounded-2xl border p-4 sm:p-5 ${
    darkMode
      ? "border-slate-800 bg-slate-900/90 text-slate-100"
      : "border-slate-200 bg-white text-slate-900 shadow-xs"
  }`;

  return (
    <div className="space-y-4">
      {/* Primary Handoff Actions */}
      <section className={cardClass}>
        <div className="mb-3 flex items-center gap-2">
          <FileCheck2 className="h-5 w-5 text-teal-500" />
          <h2 className="text-base font-bold">
            1-Click PIMS Handoff & 1-Page Printable PDF
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 mb-4">
          <button
            type="button"
            onClick={onCopySoap}
            className={`flex min-h-[54px] items-center justify-center gap-2 rounded-xl px-5 text-sm font-extrabold text-white transition-colors ${
              soapCopied
                ? "bg-emerald-600"
                : "bg-teal-600 hover:bg-teal-700 active:bg-teal-800"
            }`}
          >
            <Copy className="h-5 w-5" />
            {soapCopied ? "Copied SOAP Summary!" : "Copy SOAP Anesthesia Summary"}
          </button>

          <button
            type="button"
            onClick={onPrint}
            className={`flex min-h-[54px] items-center justify-center gap-2 rounded-xl border px-5 text-sm font-extrabold transition-colors ${
              darkMode
                ? "border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700"
                : "border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100"
            }`}
          >
            <Printer className="h-5 w-5 text-teal-500" />
            Print / Save 1-Page Anesthesia PDF
          </button>
        </div>

        <pre
          className={`whitespace-pre-wrap rounded-xl border p-3.5 font-mono text-xs leading-relaxed ${
            darkMode
              ? "border-slate-800 bg-slate-950 text-slate-300"
              : "border-slate-200 bg-slate-50 text-slate-800"
          }`}
        >
          {soapPreview}
        </pre>
      </section>

      {/* Archive & Recent Completed Cases */}
      <section className={cardClass}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-sky-500" />
            <h2 className="text-base font-bold">
              Recent Completed Cases (Last 10)
            </h2>
          </div>

          {!confirmNew ? (
            <button
              type="button"
              onClick={() => setConfirmNew(true)}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-bold text-white hover:bg-sky-700"
            >
              <PlusCircle className="h-4 w-4" />
              Archive & Start New Case
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onArchiveAndNewCase();
                  setConfirmNew(false);
                }}
                className="min-h-[48px] rounded-xl bg-rose-600 px-4 text-xs font-bold text-white hover:bg-rose-700"
              >
                Confirm Clear & New Case
              </button>
              <button
                type="button"
                onClick={() => setConfirmNew(false)}
                className="min-h-[48px] rounded-xl border border-slate-300 px-3 text-xs font-semibold dark:border-slate-700"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {archivedCases.length === 0 ? (
          <p className="py-4 text-center text-sm opacity-65">
            No archived cases yet. Completed cases you archive will appear here.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {archivedCases.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onLoadArchivedCase(c)}
                className={`flex min-h-[56px] items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
                  darkMode
                    ? "border-slate-800 bg-slate-800/70 hover:bg-slate-800"
                    : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                }`}
              >
                <div>
                  <div className="text-sm font-bold">
                    {c.patient.name || "Unnamed"} ({c.patient.species},{" "}
                    {c.patient.weightKg ?? "?"} kg)
                  </div>
                  <div className="opacity-70">
                    {c.patient.dateIso} · {c.patient.procedure || "Procedure"} ·{" "}
                    {c.vitals.length} vitals
                  </div>
                </div>
                <span className="font-bold text-teal-600 dark:text-teal-400">
                  Re-open
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
