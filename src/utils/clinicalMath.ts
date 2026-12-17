import {
  BpMode,
  DrugLogEntry,
  RecoverDrugCalculation,
  SharedDrugShelfItem,
  Species,
  SpeciesThresholds,
  TempUnit,
  ThresholdSettings,
  VitalAlert,
  VitalRow,
} from "@/types/anesthesia";

export function kgToLbs(kg: number): number {
  return Number((kg * 2.20462).toFixed(1));
}

export function lbsToKg(lbs: number): number {
  return Number((lbs / 2.20462).toFixed(2));
}

export function fToC(f: number): number {
  return Number((((f - 32) * 5) / 9).toFixed(1));
}

export function cToF(c: number): number {
  return Number(((c * 9) / 5 + 32).toFixed(1));
}

export function convertTemp(value: number, from: TempUnit, to: TempUnit): number {
  if (from === to) return value;
  return from === "F" ? fToC(value) : cToF(value);
}

export function calculateMap(sys: number | null, dia: number | null): number | null {
  if (sys === null || dia === null || !Number.isFinite(sys) || !Number.isFinite(dia)) {
    return null;
  }
  return Math.round((sys + 2 * dia) / 3);
}

export function formatClockTime(date: Date | number): string {
  const d = typeof date === "number" ? new Date(date) : date;
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function formatDurationHms(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function calculateElapsedSeconds(
  startMs: number | null,
  endMs: number | null,
  nowMs: number = Date.now()
): number {
  if (startMs === null) return 0;
  const effectiveEnd = endMs ?? nowMs;
  return Math.max(0, Math.floor((effectiveEnd - startMs) / 1000));
}

export function calculateDrugDose(
  weightKg: number | null,
  doseMgPerKg: number,
  concentrationMgPerMl: number,
  isVolumeBased?: boolean
): { volumeMl: number; totalMg: number } {
  if (!weightKg || weightKg <= 0 || doseMgPerKg <= 0) {
    return { volumeMl: 0, totalMg: 0 };
  }
  if (isVolumeBased) {
    const volumeMl = Number((weightKg * doseMgPerKg).toFixed(2));
    return { volumeMl, totalMg: 0 };
  }
  if (!concentrationMgPerMl || concentrationMgPerMl <= 0) {
    return { volumeMl: 0, totalMg: 0 };
  }
  const totalMg = Number((weightKg * doseMgPerKg).toFixed(3));
  const volumeMl = Number((totalMg / concentrationMgPerMl).toFixed(2));
  return { volumeMl, totalMg };
}

export function aggregateDrugVolumes(
  drugLog: DrugLogEntry[]
): Array<{ drugName: string; totalMl: number; totalMg: number; count: number }> {
  const map = new Map<
    string,
    { drugName: string; totalMl: number; totalMg: number; count: number }
  >();
  for (const entry of drugLog) {
    const key = entry.drugName;
    const existing = map.get(key);
    if (existing) {
      existing.totalMl = Number((existing.totalMl + entry.volumeMl).toFixed(2));
      existing.totalMg = Number((existing.totalMg + entry.totalMg).toFixed(3));
      existing.count += 1;
    } else {
      map.set(key, {
        drugName: entry.drugName,
        totalMl: Number(entry.volumeMl.toFixed(2)),
        totalMg: Number(entry.totalMg.toFixed(3)),
        count: 1,
      });
    }
  }
  return Array.from(map.values());
}

export function calculateRecoverDrugs(
  weightKg: number | null,
  species: Species,
  shelf: SharedDrugShelfItem[]
): RecoverDrugCalculation[] {
  const findConc = (id: string, fallback: number) =>
    shelf.find((d) => d.id === id)?.concentrationMgPerMl ?? fallback;

  const epiConc = findConc("epinephrine", 1);
  const atropineConc = findConc("atropine", 0.54);
  const lidocaineConc = findConc("lidocaine", 20);
  const naloxoneConc = findConc("naloxone", 0.4);
  const flumazenilConc = findConc("flumazenil", 0.1);
  const atipamezoleConc = findConc("atipamezole", 5);

  const calc = (dose: number, conc: number) => {
    if (!weightKg || weightKg <= 0 || conc <= 0) {
      return { volumeMl: null, totalMg: null };
    }
    return calculateDrugDose(weightKg, dose, conc, false);
  };

  const epiLow = calc(0.01, epiConc);
  const epiHigh = calc(0.1, epiConc);
  const atropine = calc(0.04, atropineConc);
  const lidocaine = calc(2, lidocaineConc);
  const naloxone = calc(0.04, naloxoneConc);
  const flumazenil = calc(0.01, flumazenilConc);
  const atipamezole = calc(0.05, atipamezoleConc);

  return [
    {
      id: "recover-epi-low",
      shelfDrugId: "epinephrine",
      name: "Epinephrine (Low Dose)",
      doseLabel: "0.01 mg/kg",
      concentrationLabel: `${epiConc} mg/mL`,
      volumeMl: epiLow.volumeMl,
      totalMg: epiLow.totalMg,
      route: "IV",
    },
    {
      id: "recover-epi-high",
      shelfDrugId: "epinephrine",
      name: "Epinephrine (High Dose — Prolonged CPA)",
      doseLabel: "0.1 mg/kg",
      concentrationLabel: `${epiConc} mg/mL`,
      volumeMl: epiHigh.volumeMl,
      totalMg: epiHigh.totalMg,
      route: "IV",
      caution: "Use only after prolonged arrest (>10 min) per DVM order.",
    },
    {
      id: "recover-atropine",
      shelfDrugId: "atropine",
      name: "Atropine",
      doseLabel: "0.04 mg/kg",
      concentrationLabel: `${atropineConc} mg/mL`,
      volumeMl: atropine.volumeMl,
      totalMg: atropine.totalMg,
      route: "IV",
    },
    {
      id: "recover-lidocaine",
      shelfDrugId: "lidocaine",
      name: "Lidocaine 2% (VTach / VF)",
      doseLabel: "2.0 mg/kg",
      concentrationLabel: `${lidocaineConc} mg/mL`,
      volumeMl: species === "Feline" ? null : lidocaine.volumeMl,
      totalMg: species === "Feline" ? null : lidocaine.totalMg,
      route: "IV",
      excludedForSpecies: species === "Feline",
      caution:
        species === "Feline"
          ? "Feline Caution: Standard 2 mg/kg canine bolus is excluded in cats by default due to narrow toxicity margin. Verify DVM order."
          : undefined,
    },
    {
      id: "recover-naloxone",
      shelfDrugId: "naloxone",
      name: "Naloxone (Opioid Reversal)",
      doseLabel: "0.04 mg/kg",
      concentrationLabel: `${naloxoneConc} mg/mL`,
      volumeMl: naloxone.volumeMl,
      totalMg: naloxone.totalMg,
      route: "IV",
    },
    {
      id: "recover-flumazenil",
      shelfDrugId: "flumazenil",
      name: "Flumazenil (Benzo Reversal)",
      doseLabel: "0.01 mg/kg",
      concentrationLabel: `${flumazenilConc} mg/mL`,
      volumeMl: flumazenil.volumeMl,
      totalMg: flumazenil.totalMg,
      route: "IV",
    },
    {
      id: "recover-atipamezole",
      shelfDrugId: "atipamezole",
      name: "Atipamezole (Alpha-2 Reversal)",
      doseLabel: "0.05 mg/kg (or equal vol)",
      concentrationLabel: `${atipamezoleConc} mg/mL`,
      volumeMl: atipamezole.volumeMl,
      totalMg: atipamezole.totalMg,
      route: "IM",
    },
  ];
}

export function getThresholdsForPatient(
  species: Species,
  weightKg: number | null,
  thresholds: ThresholdSettings
): SpeciesThresholds {
  if (species === "Feline") return thresholds.feline;
  if (weightKg !== null && weightKg < 15) return thresholds.canineSmall;
  return thresholds.canineLarge;
}

export function evaluateVitalAlerts(
  row: VitalRow,
  species: Species,
  weightKg: number | null,
  bpMode: BpMode,
  thresholds: ThresholdSettings
): VitalAlert[] {
  const t = getThresholdsForPatient(species, weightKg, thresholds);
  const alerts: VitalAlert[] = [];

  // Heart Rate
  if (row.hr !== null) {
    if (row.hr <= t.hrLowRed) {
      alerts.push({
        id: `${row.id}-hr-low-red`,
        param: "HR",
        severity: "red",
        valueText: `${row.hr} bpm`,
        message: `Severe Bradycardia (HR ${row.hr} bpm ≤ ${t.hrLowRed})`,
        checklistKey: "bradycardia",
      });
    } else if (row.hr < t.hrLowAmber) {
      alerts.push({
        id: `${row.id}-hr-low-amber`,
        param: "HR",
        severity: "amber",
        valueText: `${row.hr} bpm`,
        message: `Bradycardia (HR ${row.hr} bpm < ${t.hrLowAmber})`,
        checklistKey: "bradycardia",
      });
    } else if (row.hr >= t.hrHighRed) {
      alerts.push({
        id: `${row.id}-hr-high-red`,
        param: "HR",
        severity: "red",
        valueText: `${row.hr} bpm`,
        message: `Severe Tachycardia (HR ${row.hr} bpm ≥ ${t.hrHighRed})`,
        checklistKey: "tachycardia",
      });
    } else if (row.hr > t.hrHighAmber) {
      alerts.push({
        id: `${row.id}-hr-high-amber`,
        param: "HR",
        severity: "amber",
        valueText: `${row.hr} bpm`,
        message: `Tachycardia (HR ${row.hr} bpm > ${t.hrHighAmber})`,
        checklistKey: "tachycardia",
      });
    }
  }

  // Blood Pressure
  if (bpMode === "oscillometric" && row.map !== null) {
    if (row.map <= t.mapLowRed) {
      alerts.push({
        id: `${row.id}-map-red`,
        param: "MAP",
        severity: "red",
        valueText: `${row.map} mm Hg`,
        message: `Hypotension (MAP ${row.map} mm Hg ≤ ${t.mapLowRed})`,
        checklistKey: "hypotension",
      });
    } else if (row.map <= t.mapLowAmber) {
      alerts.push({
        id: `${row.id}-map-amber`,
        param: "MAP",
        severity: "amber",
        valueText: `${row.map} mm Hg`,
        message: `Borderline Hypotension (MAP ${row.map} mm Hg ≤ ${t.mapLowAmber})`,
        checklistKey: "hypotension",
      });
    }
  }

  if (row.sys !== null) {
    if (row.sys <= t.sysLowRed) {
      alerts.push({
        id: `${row.id}-sys-red`,
        param: "SYS",
        severity: "red",
        valueText: `${row.sys} mm Hg`,
        message: `Systolic Hypotension (Sys ${row.sys} mm Hg ≤ ${t.sysLowRed})`,
        checklistKey: "hypotension",
      });
    } else if (row.sys <= t.sysLowAmber) {
      alerts.push({
        id: `${row.id}-sys-amber`,
        param: "SYS",
        severity: "amber",
        valueText: `${row.sys} mm Hg`,
        message: `Low Systolic BP (Sys ${row.sys} mm Hg ≤ ${t.sysLowAmber})`,
        checklistKey: "hypotension",
      });
    }
  }

  if (bpMode === "oscillometric" && row.dia !== null && row.dia < t.diaLowAmber) {
    alerts.push({
      id: `${row.id}-dia-amber`,
      param: "DIA",
      severity: "amber",
      valueText: `${row.dia} mm Hg`,
      message: `Low Diastolic BP (Dia ${row.dia} mm Hg < ${t.diaLowAmber})`,
      checklistKey: "hypotension",
    });
  }

  // SpO2
  if (row.spo2 !== null) {
    if (row.spo2 <= t.spo2LowRed) {
      alerts.push({
        id: `${row.id}-spo2-red`,
        param: "SpO2",
        severity: "red",
        valueText: `${row.spo2}%`,
        message: `Severe Hypoxemia (SpO₂ ${row.spo2}% ≤ ${t.spo2LowRed}%)`,
        checklistKey: "hypoxemia",
      });
    } else if (row.spo2 <= t.spo2LowAmber) {
      alerts.push({
        id: `${row.id}-spo2-amber`,
        param: "SpO2",
        severity: "amber",
        valueText: `${row.spo2}%`,
        message: `Low SpO₂ (${row.spo2}% ≤ ${t.spo2LowAmber}%)`,
        checklistKey: "hypoxemia",
      });
    }
  }

  // EtCO2
  if (row.etco2 !== null) {
    if (row.etco2 >= t.etco2HighRed) {
      alerts.push({
        id: `${row.id}-etco2-high-red`,
        param: "EtCO2",
        severity: "red",
        valueText: `${row.etco2} mm Hg`,
        message: `Severe Hypercapnia (EtCO₂ ${row.etco2} mm Hg ≥ ${t.etco2HighRed})`,
        checklistKey: "hypercapnia",
      });
    } else if (row.etco2 >= t.etco2HighAmber) {
      alerts.push({
        id: `${row.id}-etco2-high-amber`,
        param: "EtCO2",
        severity: "amber",
        valueText: `${row.etco2} mm Hg`,
        message: `Hypercapnia (EtCO₂ ${row.etco2} mm Hg ≥ ${t.etco2HighAmber})`,
        checklistKey: "hypercapnia",
      });
    } else if (row.etco2 <= t.etco2LowAmber) {
      alerts.push({
        id: `${row.id}-etco2-low-amber`,
        param: "EtCO2",
        severity: "amber",
        valueText: `${row.etco2} mm Hg`,
        message: `Hypocapnia (EtCO₂ ${row.etco2} mm Hg ≤ ${t.etco2LowAmber})`,
        checklistKey: "hypocapnia",
      });
    }
  }

  // Temperature (compare in °F)
  if (row.temp !== null) {
    const tempF = row.tempUnit === "C" ? cToF(row.temp) : row.temp;
    const unitSym = row.tempUnit === "C" ? "°C" : "°F";
    if (tempF <= t.tempLowRedF) {
      alerts.push({
        id: `${row.id}-temp-low-red`,
        param: "Temp",
        severity: "red",
        valueText: `${row.temp}${unitSym}`,
        message: `Severe Hypothermia (${row.temp}${unitSym})`,
        checklistKey: "hypothermia",
      });
    } else if (tempF < t.tempLowAmberF) {
      alerts.push({
        id: `${row.id}-temp-low-amber`,
        param: "Temp",
        severity: "amber",
        valueText: `${row.temp}${unitSym}`,
        message: `Hypothermia (${row.temp}${unitSym})`,
        checklistKey: "hypothermia",
      });
    } else if (tempF >= t.tempHighRedF) {
      alerts.push({
        id: `${row.id}-temp-high-red`,
        param: "Temp",
        severity: "red",
        valueText: `${row.temp}${unitSym}`,
        message: `Severe Hyperthermia (${row.temp}${unitSym})`,
        checklistKey: "hyperthermia",
      });
    } else if (tempF > t.tempHighAmberF) {
      alerts.push({
        id: `${row.id}-temp-high-amber`,
        param: "Temp",
        severity: "amber",
        valueText: `${row.temp}${unitSym}`,
        message: `Hyperthermia (${row.temp}${unitSym})`,
        checklistKey: "hyperthermia",
      });
    }
  }

  return alerts;
}

export const AAHA_TROUBLESHOOTING_CHECKLISTS: Record<
  VitalAlert["checklistKey"],
  { title: string; steps: string[] }
> = {
  hypotension: {
    title: "Hypotension Verification Checklist (AAHA-Aligned)",
    steps: [
      "Assess anesthetic depth (eye position, jaw tone, palpebral) and check vaporizer % setting.",
      "Verify cuff size (width ~40% of limb circumference) and cuff/transducer placement.",
      "Evaluate heart rate, rhythm, pulse quality, and mucous membrane color / CRT.",
      "Check patient temperature (hypothermia blunts vascular tone and baroreceptor response).",
      "Discuss crystalloid bolus, opioid-sparing analgesia, or vasopressor/inotrope support with the attending DVM.",
    ],
  },
  bradycardia: {
    title: "Bradycardia Verification Checklist (AAHA-Aligned)",
    steps: [
      "Confirm true heart rate via auscultation or palpation vs. ECG/SpO₂ artifact.",
      "Check anesthetic depth and recent alpha-2 agonist (e.g., Dexmedetomidine) or opioid administration.",
      "Assess blood pressure (MAP/Sys) and perfusion (MM/CRT) to determine hemodynamic significance.",
      "Check patient temperature (moderate-to-severe hypothermia slows SA node firing).",
      "Notify the attending DVM to evaluate anticholinergic or reversal options if perfusion is compromised.",
    ],
  },
  tachycardia: {
    title: "Tachycardia Verification Checklist (AAHA-Aligned)",
    steps: [
      "Assess anesthetic plane and surgical stimulation — evaluate for nociception / light plane.",
      "Check oxygenation (SpO₂) and ventilation (EtCO₂) to rule out hypoxemia or hypercapnia.",
      "Assess blood pressure and intravascular volume status (compensatory response to hypotension/hemorrhage).",
      "Check body temperature for hyperthermia and review recent ketamine/anticholinergic dosing.",
      "Notify the attending DVM before adjusting analgesic or anesthetic depth.",
    ],
  },
  hypothermia: {
    title: "Hypothermia Verification Checklist (AAHA-Aligned)",
    steps: [
      "Verify esophageal/rectal probe placement and confirm reading.",
      "Inspect active warming (forced-air blanket, conductive mat) and minimize wet surgical prep exposure.",
      "Cover exposed extremities/paws and consider warmed IV fluids or airway heat-moisture exchanger.",
      "Monitor for delayed drug metabolism and prolonged recovery; notify DVM if temp continues dropping.",
    ],
  },
  hyperthermia: {
    title: "Hyperthermia Verification Checklist (AAHA-Aligned)",
    steps: [
      "Verify temperature probe reading and turn off active warming devices immediately.",
      "Assess for opioid-induced hyperthermia (especially in cats), excessive muscle tone, or malignant hyperthermia signs.",
      "Notify the attending DVM promptly for cooling measures and EtCO₂ / electrolyte evaluation.",
    ],
  },
  hypoxemia: {
    title: "Hypoxemia (Low SpO₂) Verification Checklist (AAHA-Aligned)",
    steps: [
      "Check pulse oximeter probe placement, tongue moisture, and ambient light interference while observing MM color.",
      "Confirm O₂ flowmeter is on, tank pressure is adequate, and ET tube is patent and properly positioned.",
      "Verify pop-off (APL) valve position, breathing circuit connections, and perform gentle manual breath if needed.",
      "Notify the attending DVM immediately if SpO₂ remains low or mucous membranes appear cyanotic/pale.",
    ],
  },
  hypercapnia: {
    title: "Hypercapnia (High EtCO₂) Verification Checklist (AAHA-Aligned)",
    steps: [
      "Check airway patency, ET tube kinking/mucus, and confirm fresh gas flow and soda lime exhaustion.",
      "Evaluate spontaneous respiratory rate and tidal volume; assess anesthetic depth.",
      "Check breathing circuit valves (inspiratory/expiratory) for sticking or rebreathing.",
      "Discuss assisted/manual ventilation (IPPV) or reducing vaporizer % with the attending DVM.",
    ],
  },
  hypocapnia: {
    title: "Hypocapnia (Low EtCO₂) Verification Checklist (AAHA-Aligned)",
    steps: [
      "Verify capnograph sampling line patency, water trap, and ET tube cuff seal.",
      "Check if patient is being over-ventilated (excessive IPPV rate/volume) or panting on a light plane.",
      "Correlate with blood pressure and cardiac output (sudden EtCO₂ drop can reflect decreased pulmonary perfusion).",
      "Alert the attending DVM if EtCO₂ drops acutely alongside hypotension or weak pulses.",
    ],
  },
};
