"use client";

import React from "react";
import {
  AnesthesiaCase,
  ClinicSettings,
  DoctorProfile,
} from "@/types/anesthesia";
import { TrendChart } from "@/components/TrendChart";
import {
  aggregateDrugVolumes,
  calculateElapsedSeconds,
  formatDurationHms,
} from "@/utils/clinicalMath";

interface PrintableRecordProps {
  caseData: AnesthesiaCase;
  clinic: ClinicSettings;
  doctor: DoctorProfile | undefined;
}

export function PrintableRecord({
  caseData,
  clinic,
  doctor,
}: PrintableRecordProps) {
  const { patient, preOpChecklist } = caseData;
  const anesSec = calculateElapsedSeconds(
    caseData.anesthesiaStartMs,
    caseData.anesthesiaEndMs
  );
  const surgSec = calculateElapsedSeconds(
    caseData.surgeryStartMs,
    caseData.surgeryEndMs
  );
  const drugTotals = aggregateDrugVolumes(caseData.drugLog);
  const popOffItem = clinic.checklistTemplate.find((c) => c.isCriticalSafety);
  const popOffOk = popOffItem
    ? Boolean(preOpChecklist.checked[popOffItem.id])
    : false;

  return (
    <div className="print-only bg-white text-slate-950 p-4 text-[11px] leading-tight">
      {/* Header */}
      <div className="flex items-start justify-between border-b-2 border-slate-900 pb-2 mb-2">
        <div>
          <h1 className="text-base font-extrabold uppercase tracking-tight">
            {clinic.hospitalName} — Anesthesia Monitoring Record
          </h1>
          <p className="text-[10px] text-slate-700">
            {clinic.hospitalPhone} · Date: {patient.dateIso} · Attending DVM:{" "}
            <strong>{doctor?.name || "Unassigned"}</strong> · Tech:{" "}
            <strong>{patient.techInitials || "—"}</strong>
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs font-extrabold">
            ASA {patient.asa}
            {patient.asaEmergency ? "E" : ""} · {patient.cprStatus}
          </div>
          <div className="text-[10px]">
            Anes: {anesSec > 0 ? formatDurationHms(anesSec) : "—"} | Surg:{" "}
            {surgSec > 0 ? formatDurationHms(surgSec) : "—"}
          </div>
        </div>
      </div>

      {/* Patient & Pre-Op Summary */}
      <div className="grid grid-cols-4 gap-2 rounded border border-slate-300 p-2 mb-2 break-inside-avoid">
        <div>
          <span className="font-bold">Patient:</span>{" "}
          {patient.name || "Unnamed"} ({patient.species})
        </div>
        <div>
          <span className="font-bold">Weight:</span>{" "}
          {patient.weightKg ? `${patient.weightKg} kg` : "—"}
        </div>
        <div className="col-span-2">
          <span className="font-bold">Procedure:</span>{" "}
          {patient.procedure || "—"}
        </div>
        <div>
          <span className="font-bold">IV Cath:</span>{" "}
          {preOpChecklist.ivCatheterGauge} {preOpChecklist.ivCatheterSite}
        </div>
        <div>
          <span className="font-bold">ET Tube:</span>{" "}
          {preOpChecklist.etTubeMm ? `${preOpChecklist.etTubeMm} mm` : "—"}
        </div>
        <div>
          <span className="font-bold">BP Cuff:</span>{" "}
          {preOpChecklist.bpCuffSize} {preOpChecklist.bpCuffSite}
        </div>
        <div>
          <span className="font-bold">Pop-Off / Leak:</span>{" "}
          {popOffOk ? "OPEN & CHECKED" : "UNCHECKED"}
        </div>
      </div>

      {/* Drug Log */}
      <div className="mb-2 break-inside-avoid">
        <h2 className="font-bold uppercase text-[10px] mb-1">
          Anesthetic Drugs & Boluses
        </h2>
        {caseData.drugLog.length === 0 ? (
          <div className="text-[10px] text-slate-600">No drugs logged.</div>
        ) : (
          <table className="w-full border-collapse border border-slate-300 text-[10px]">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-1.5 py-0.5 text-left">
                  Time
                </th>
                <th className="border border-slate-300 px-1.5 py-0.5 text-left">
                  Agent
                </th>
                <th className="border border-slate-300 px-1.5 py-0.5 text-left">
                  Dose
                </th>
                <th className="border border-slate-300 px-1.5 py-0.5 text-left">
                  Volume
                </th>
                <th className="border border-slate-300 px-1.5 py-0.5 text-left">
                  Route
                </th>
                <th className="border border-slate-300 px-1.5 py-0.5 text-left">
                  By
                </th>
              </tr>
            </thead>
            <tbody>
              {caseData.drugLog.map((d) => (
                <tr key={d.id}>
                  <td className="border border-slate-300 px-1.5 py-0.5 font-mono">
                    {d.clockTime}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-0.5 font-semibold">
                    {d.drugName}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-0.5">
                    {d.totalMg > 0
                      ? `${d.doseMgPerKg} mg/kg (${d.totalMg} mg)`
                      : `${d.doseMgPerKg} mL/kg`}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-0.5 font-bold">
                    {d.volumeMl} mL
                  </td>
                  <td className="border border-slate-300 px-1.5 py-0.5">
                    {d.route}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-0.5">
                    {d.initials}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {drugTotals.length > 0 && (
          <div className="mt-1 text-[10px]">
            <strong>Totals:</strong>{" "}
            {drugTotals.map((t) => `${t.drugName}: ${t.totalMl} mL`).join(" · ")}
          </div>
        )}
      </div>

      {/* Embedded SVG Trend Graph */}
      <div className="mb-2 break-inside-avoid print-exact">
        <TrendChart
          vitals={caseData.vitals}
          events={caseData.events}
          bpMode={caseData.bpMode}
          tempUnit={caseData.tempUnit}
          gasAgent={caseData.gasAgent}
          species={patient.species}
          weightKg={patient.weightKg}
          thresholds={clinic.thresholds}
          selectedRowId={null}
          forPrint={true}
        />
      </div>

      {/* Vitals Log Table */}
      <div className="mb-2 break-inside-avoid">
        <h2 className="font-bold uppercase text-[10px] mb-1">
          Intra-Operative Vitals Log
        </h2>
        <table className="w-full border-collapse border border-slate-300 text-[10px]">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-1 py-0.5">Time</th>
              <th className="border border-slate-300 px-1 py-0.5">HR</th>
              <th className="border border-slate-300 px-1 py-0.5">RR</th>
              <th className="border border-slate-300 px-1 py-0.5">SpO₂</th>
              <th className="border border-slate-300 px-1 py-0.5">EtCO₂</th>
              <th className="border border-slate-300 px-1 py-0.5">
                {caseData.bpMode === "doppler" ? "Sys" : "Sys/Dia (MAP)"}
              </th>
              <th className="border border-slate-300 px-1 py-0.5">Temp</th>
              <th className="border border-slate-300 px-1 py-0.5">Gas %</th>
              <th className="border border-slate-300 px-1 py-0.5">O₂</th>
              <th className="border border-slate-300 px-1 py-0.5">Plane/MM</th>
            </tr>
          </thead>
          <tbody>
            {caseData.vitals.map((v) => (
              <tr key={v.id}>
                <td className="border border-slate-300 px-1 py-0.5 font-mono">
                  {v.clockTime}
                </td>
                <td className="border border-slate-300 px-1 py-0.5">
                  {v.hr ?? "—"}
                </td>
                <td className="border border-slate-300 px-1 py-0.5">
                  {v.rr ?? "—"}
                </td>
                <td className="border border-slate-300 px-1 py-0.5">
                  {v.spo2 !== null ? `${v.spo2}%` : "—"}
                </td>
                <td className="border border-slate-300 px-1 py-0.5">
                  {v.etco2 ?? "—"}
                </td>
                <td className="border border-slate-300 px-1 py-0.5">
                  {caseData.bpMode === "doppler"
                    ? v.sys ?? "—"
                    : `${v.sys ?? "—"}/${v.dia ?? "—"} (${v.map ?? "—"})`}
                </td>
                <td className="border border-slate-300 px-1 py-0.5">
                  {v.temp !== null ? `${v.temp}°${v.tempUnit}` : "—"}
                </td>
                <td className="border border-slate-300 px-1 py-0.5">
                  {v.gasPercent !== null ? `${v.gasPercent}%` : "—"}
                </td>
                <td className="border border-slate-300 px-1 py-0.5">
                  {v.o2Flow !== null ? `${v.o2Flow}L` : "—"}
                </td>
                <td className="border border-slate-300 px-1 py-0.5">
                  {[v.plane, v.mm, v.crt].filter(Boolean).join(" / ") || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Recovery & Signatures */}
      <div className="grid grid-cols-2 gap-3 rounded border border-slate-300 p-2 mb-2 break-inside-avoid text-[10px]">
        <div>
          <strong>Recovery Quality:</strong>{" "}
          {caseData.recoveryMilestones.quality || "—"} ·{" "}
          <strong>Extubated:</strong>{" "}
          {caseData.recoveryMilestones.swallowingExtubatedTime || "—"} ·{" "}
          <strong>Sternal:</strong>{" "}
          {caseData.recoveryMilestones.sternalTime || "—"} ·{" "}
          <strong>Standing:</strong>{" "}
          {caseData.recoveryMilestones.standingTime || "—"}
        </div>
        <div>
          <strong>DVM Notes:</strong> {doctor?.sheetNotes || "—"}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-8 text-[10px] break-inside-avoid">
        <div className="border-t border-slate-900 pt-1">
          Attending DVM Signature: {doctor?.name || ""}
        </div>
        <div className="border-t border-slate-900 pt-1">
          Monitoring Technician Signature: {patient.techInitials || ""}
        </div>
      </div>

      <p className="mt-3 text-[9px] text-slate-600">
        VetAnesthesia Pro is a clinical charting and decision-support log — NOT a medical device or primary patient alarm. Always monitor the patient directly and verify all doses.
      </p>
    </div>
  );
}
