import {
  AnesthesiaCase,
  ClinicSettings,
  DoctorProfile,
} from "@/types/anesthesia";
import {
  aggregateDrugVolumes,
  calculateElapsedSeconds,
  formatDurationHms,
} from "@/utils/clinicalMath";

function minMax(values: Array<number | null>): string {
  const nums = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (nums.length === 0) return "N/A";
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  return min === max ? `${min}` : `${min}–${max}`;
}

export function generateAnesthesiaSoapSummary(
  caseData: AnesthesiaCase,
  clinic: ClinicSettings,
  doctor: DoctorProfile | undefined
): string {
  const { patient } = caseData;
  const weightStr =
    patient.weightKg !== null ? `${patient.weightKg} kg` : "Weight N/A";
  const asaStr = `ASA ${patient.asa}${patient.asaEmergency ? "E" : ""}`;
  const anesSec = calculateElapsedSeconds(
    caseData.anesthesiaStartMs,
    caseData.anesthesiaEndMs
  );
  const surgSec = calculateElapsedSeconds(
    caseData.surgeryStartMs,
    caseData.surgeryEndMs
  );

  const drugTotals = aggregateDrugVolumes(caseData.drugLog);
  const drugSummary =
    drugTotals.length > 0
      ? drugTotals
          .map((d) =>
            d.totalMg > 0
              ? `${d.drugName} (${d.totalMl} mL / ${d.totalMg} mg)`
              : `${d.drugName} (${d.totalMl} mL)`
          )
          .join("; ")
      : "None logged";

  const hrRange = minMax(caseData.vitals.map((v) => v.hr));
  const rrRange = minMax(caseData.vitals.map((v) => v.rr));
  const spo2Range = minMax(caseData.vitals.map((v) => v.spo2));
  const etco2Range = minMax(caseData.vitals.map((v) => v.etco2));
  const tempRange = minMax(caseData.vitals.map((v) => v.temp));
  const bpRange =
    caseData.bpMode === "doppler"
      ? `Doppler Sys ${minMax(caseData.vitals.map((v) => v.sys))} mm Hg`
      : `MAP ${minMax(caseData.vitals.map((v) => v.map))} mm Hg (Sys ${minMax(
          caseData.vitals.map((v) => v.sys)
        )})`;

  const eventSummary =
    caseData.events.length > 0
      ? caseData.events
          .map((e) => `${e.clockTime} ${e.label}${e.notes ? ` (${e.notes})` : ""}`)
          .join(" | ")
      : "None logged";

  const { recoveryMilestones } = caseData;
  const milestones: string[] = [];
  if (recoveryMilestones.swallowingExtubatedTime) {
    milestones.push(`Extubated ${recoveryMilestones.swallowingExtubatedTime}`);
  }
  if (recoveryMilestones.sternalTime) {
    milestones.push(`Sternal ${recoveryMilestones.sternalTime}`);
  }
  if (recoveryMilestones.standingTime) {
    milestones.push(`Standing ${recoveryMilestones.standingTime}`);
  }
  if (recoveryMilestones.offeredFoodWaterTime) {
    milestones.push(`Food/Water ${recoveryMilestones.offeredFoodWaterTime}`);
  }
  if (recoveryMilestones.transferredTime) {
    milestones.push(`Transferred ${recoveryMilestones.transferredTime}`);
  }

  const lines = [
    `ANESTHESIA MONITORING SUMMARY — ${clinic.hospitalName}`,
    `Date: ${patient.dateIso} | Patient: ${patient.name || "Unnamed"} (${patient.species}, ${weightStr})`,
    `Procedure: ${patient.procedure || "Not specified"} | ${asaStr} | Code: ${patient.cprStatus}`,
    `Attending DVM: ${doctor?.name || "Unassigned"} | Monitoring Tech: ${patient.techInitials || "N/A"}`,
    `Airway/Setup: ET ${caseData.preOpChecklist.etTubeMm || "N/A"} mm | IV ${caseData.preOpChecklist.ivCatheterGauge} ${caseData.preOpChecklist.ivCatheterSite} | Agent: ${caseData.gasAgent} | BP: ${caseData.bpMode === "doppler" ? "Doppler" : "Oscillometric"}`,
    `Durations: Total Anesthesia ${anesSec > 0 ? formatDurationHms(anesSec) : "N/A"} | Surgery ${surgSec > 0 ? formatDurationHms(surgSec) : "N/A"}`,
    `Drugs & Fluids: ${drugSummary}`,
    `Vitals Ranges (${caseData.vitals.length} checks): HR ${hrRange} bpm | RR ${rrRange} rpm | ${bpRange} | SpO2 ${spo2Range}% | EtCO2 ${etco2Range} mm Hg | Temp ${tempRange}°${caseData.tempUnit}`,
    `Key Events: ${eventSummary}`,
    `Recovery: Quality=${recoveryMilestones.quality || "Not rated"} | Milestones=${milestones.length > 0 ? milestones.join(", ") : "None logged"} | Recovery Checks=${caseData.recoveryRows.length}`,
  ];

  return lines.join("\n");
}
