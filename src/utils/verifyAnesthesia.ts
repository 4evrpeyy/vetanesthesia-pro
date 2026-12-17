import assert from "node:assert/strict";
import {
  DEFAULT_CLINIC_SETTINGS,
  DEFAULT_DOCTORS,
  DEFAULT_THRESHOLDS,
  createBlankCase,
} from "../data/defaults";
import {
  aggregateDrugVolumes,
  calculateDrugDose,
  calculateElapsedSeconds,
  calculateMap,
  calculateRecoverDrugs,
  convertTemp,
  evaluateVitalAlerts,
} from "./clinicalMath";
import { generateAnesthesiaSoapSummary } from "./anesthesiaSoap";
import {
  exportFullClinicJson,
  exportSingleDoctorJson,
  parseFullClinicJson,
  parseSingleDoctorJson,
  verifyAdminPin,
  verifyDoctorPin,
} from "./storage";
import { VitalRow } from "../types/anesthesia";

let passed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    throw err;
  }
}

// 1. MAP auto-calculation
test("MAP auto-calculates Math.round((sys + 2*dia)/3)", () => {
  assert.equal(calculateMap(100, 60), 73);
  assert.equal(calculateMap(85, 45), 58);
  assert.equal(calculateMap(null, 60), null);
});

// 2. Doppler Systolic-only mode ignores MAP/Dia alerts and flags Sys <= 79 red
test("Doppler Systolic-only mode evaluates Systolic without MAP alerts", () => {
  const row: VitalRow = {
    id: "v1",
    timestampMs: 1000,
    clockTime: "09:00",
    hr: 100,
    rr: 14,
    spo2: 98,
    etco2: 40,
    sys: 76,
    dia: null,
    map: 50, // even if stale map exists, doppler mode ignores MAP
    temp: 100.5,
    tempUnit: "F",
    gasPercent: 1.5,
    o2Flow: 1.0,
    fluidRateMlHr: 100,
  };
  const alerts = evaluateVitalAlerts(
    row,
    "Canine",
    22,
    "doppler",
    DEFAULT_THRESHOLDS
  );
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].param, "SYS");
  assert.equal(alerts[0].severity, "red");
});

// 3. Species & Size alert classifier: Canine MAP 55 Red Hypotension & Temp 96.2F Red Hypothermia
test("Canine MAP 55 (Red) and Temp 96.2F (Red) alerts", () => {
  const row: VitalRow = {
    id: "v2",
    timestampMs: 2000,
    clockTime: "09:05",
    hr: 95,
    rr: 12,
    spo2: 98,
    etco2: 42,
    sys: 82,
    dia: 42,
    map: 55,
    temp: 96.2,
    tempUnit: "F",
    gasPercent: 2.0,
    o2Flow: 1.0,
    fluidRateMlHr: 110,
  };
  const alerts = evaluateVitalAlerts(
    row,
    "Canine",
    22,
    "oscillometric",
    DEFAULT_THRESHOLDS
  );
  const mapAlert = alerts.find((a) => a.param === "MAP");
  const tempAlert = alerts.find((a) => a.param === "Temp");
  assert.ok(mapAlert && mapAlert.severity === "red");
  assert.ok(tempAlert && tempAlert.severity === "red");
});

// 4. Feline HR 85 Red Bradycardia, SpO2 91% Red Hypoxemia, EtCO2 58 Red Hypercapnia
test("Feline HR 85, SpO2 91%, EtCO2 58 all trigger Red alerts", () => {
  const row: VitalRow = {
    id: "v3",
    timestampMs: 3000,
    clockTime: "09:10",
    hr: 85,
    rr: 8,
    spo2: 91,
    etco2: 58,
    sys: 105,
    dia: 65,
    map: 78,
    temp: 100.2,
    tempUnit: "F",
    gasPercent: 1.2,
    o2Flow: 0.8,
    fluidRateMlHr: 20,
  };
  const alerts = evaluateVitalAlerts(
    row,
    "Feline",
    4.5,
    "oscillometric",
    DEFAULT_THRESHOLDS
  );
  assert.equal(alerts.find((a) => a.param === "HR")?.severity, "red");
  assert.equal(alerts.find((a) => a.param === "SpO2")?.severity, "red");
  assert.equal(alerts.find((a) => a.param === "EtCO2")?.severity, "red");
});

// 5. Clinic-customized threshold override
test("Custom clinic threshold override changes alert behavior", () => {
  const customThresholds = {
    ...DEFAULT_THRESHOLDS,
    canineLarge: {
      ...DEFAULT_THRESHOLDS.canineLarge,
      mapLowRed: 50,
      mapLowAmber: 58,
    },
  };
  const row: VitalRow = {
    id: "v4",
    timestampMs: 4000,
    clockTime: "09:15",
    hr: 90,
    rr: 12,
    spo2: 98,
    etco2: 40,
    sys: 92,
    dia: 50,
    map: 60,
    temp: 100.0,
    tempUnit: "F",
    gasPercent: 1.5,
    o2Flow: 1.0,
    fluidRateMlHr: 110,
  };
  // Default: MAP 60 is Amber; Custom: MAP 60 is clear
  const defaultAlerts = evaluateVitalAlerts(
    row,
    "Canine",
    22,
    "oscillometric",
    DEFAULT_THRESHOLDS
  );
  const customAlerts = evaluateVitalAlerts(
    row,
    "Canine",
    22,
    "oscillometric",
    customThresholds
  );
  assert.equal(defaultAlerts.find((a) => a.param === "MAP")?.severity, "amber");
  assert.equal(customAlerts.find((a) => a.param === "MAP"), undefined);
});

// 6. Temperature unit conversion F <-> C evaluates alert bands accurately in both units
test("Temperature conversion F <-> C and Celsius alert evaluation", () => {
  assert.equal(convertTemp(98.6, "F", "C"), 37.0);
  assert.equal(convertTemp(37.0, "C", "F"), 98.6);
  const rowC: VitalRow = {
    id: "v5",
    timestampMs: 5000,
    clockTime: "09:20",
    hr: 95,
    rr: 12,
    spo2: 99,
    etco2: 40,
    sys: 110,
    dia: 70,
    map: 83,
    temp: 35.5, // ~95.9F -> Red Hypothermia
    tempUnit: "C",
    gasPercent: 1.5,
    o2Flow: 1.0,
    fluidRateMlHr: 100,
  };
  const alerts = evaluateVitalAlerts(
    rowC,
    "Canine",
    20,
    "oscillometric",
    DEFAULT_THRESHOLDS
  );
  const tempAlert = alerts.find((a) => a.param === "Temp");
  assert.ok(tempAlert && tempAlert.severity === "red");
  assert.ok(tempAlert.valueText.includes("°C"));
});

// 7. Elapsed Anesthesia & Surgery Time calculations
test("Elapsed Anesthesia and Surgery Time calculations", () => {
  const start = 1_000_000;
  const end = 1_000_000 + 2700 * 1000; // 45 min
  assert.equal(calculateElapsedSeconds(start, end), 2700);
  assert.equal(calculateElapsedSeconds(null, end), 0);
  assert.equal(calculateElapsedSeconds(start, null, start + 600_000), 600);
});

// 8. RECOVER Crash Drug mL calculations + Shared Clinic Shelf update
test("RECOVER Crash Drug mL updates when Shared Clinic Shelf concentration changes", () => {
  const shelf1 = DEFAULT_CLINIC_SETTINGS.drugShelf;
  const drugs1 = calculateRecoverDrugs(20, "Canine", shelf1);
  const epiLow1 = drugs1.find((d) => d.id === "recover-epi-low");
  assert.equal(epiLow1?.volumeMl, 0.2); // 20 * 0.01 / 1 = 0.2 mL

  const shelf2 = shelf1.map((item) =>
    item.id === "epinephrine" ? { ...item, concentrationMgPerMl: 0.1 } : item
  );
  const drugs2 = calculateRecoverDrugs(20, "Canine", shelf2);
  const epiLow2 = drugs2.find((d) => d.id === "recover-epi-low");
  assert.equal(epiLow2?.volumeMl, 2); // 20 * 0.01 / 0.1 = 2.0 mL
});

// 9. Feline Lidocaine caution / exclusion in Crash Drugs
test("RECOVER Crash Drugs flags and excludes standard canine Lidocaine in Feline mode", () => {
  const catDrugs = calculateRecoverDrugs(
    4.5,
    "Feline",
    DEFAULT_CLINIC_SETTINGS.drugShelf
  );
  const lido = catDrugs.find((d) => d.id === "recover-lidocaine");
  assert.equal(lido?.excludedForSpecies, true);
  assert.equal(lido?.volumeMl, null);
  assert.ok(lido?.caution?.includes("Feline Caution"));
});

// 10. Drug dose calculation & Drug Log total volume aggregator
test("Drug dose calculation and repeated bolus volume aggregation", () => {
  const dose1 = calculateDrugDose(22, 0.1, 2, false); // Hydromorphone 2.2 mg / 2 = 1.1 mL
  assert.equal(dose1.totalMg, 2.2);
  assert.equal(dose1.volumeMl, 1.1);

  const totals = aggregateDrugVolumes([
    {
      id: "d1",
      timestampMs: 1000,
      clockTime: "08:30",
      shelfDrugId: "propofol",
      drugName: "Propofol",
      doseMgPerKg: 2,
      concentrationMgPerMl: 10,
      volumeMl: 4.4,
      totalMg: 44,
      route: "IV",
      initials: "PT",
    },
    {
      id: "d2",
      timestampMs: 2000,
      clockTime: "08:32",
      shelfDrugId: "propofol",
      drugName: "Propofol",
      doseMgPerKg: 1,
      concentrationMgPerMl: 10,
      volumeMl: 2.2,
      totalMg: 22,
      route: "IV",
      initials: "PT",
    },
  ]);
  assert.equal(totals.length, 1);
  assert.equal(totals[0].totalMl, 6.6);
  assert.equal(totals[0].totalMg, 66);
  assert.equal(totals[0].count, 2);
});

// 11. Two-Tier PIN isolation
test("Two-Tier PIN verification isolates Admin vs Per-Doctor PINs", () => {
  const drChen = DEFAULT_DOCTORS[0];
  const drVance = DEFAULT_DOCTORS[1];
  assert.equal(verifyAdminPin("1234", DEFAULT_CLINIC_SETTINGS), true);
  assert.equal(verifyAdminPin("1111", DEFAULT_CLINIC_SETTINGS), false);
  assert.equal(verifyDoctorPin("1111", drChen), true);
  assert.equal(verifyDoctorPin("1111", drVance), false);
  assert.equal(verifyDoctorPin("2222", drVance), true);
});

// 12. Full Clinic & Single-Doctor JSON export/import round-trip
test("Full Clinic & Single-Doctor JSON export/import round-trip", () => {
  const fullJson = exportFullClinicJson(
    DEFAULT_CLINIC_SETTINGS,
    DEFAULT_DOCTORS,
    []
  );
  const parsedClinic = parseFullClinicJson(fullJson);
  assert.ok(parsedClinic);
  assert.equal(parsedClinic.clinic.hospitalName, DEFAULT_CLINIC_SETTINGS.hospitalName);
  assert.equal(parsedClinic.doctors.length, DEFAULT_DOCTORS.length);

  const docJson = exportSingleDoctorJson(DEFAULT_DOCTORS[0]);
  const parsedDoc = parseSingleDoctorJson(docJson);
  assert.ok(parsedDoc);
  assert.equal(parsedDoc.id, DEFAULT_DOCTORS[0].id);
  assert.equal(parsedDoc.name, DEFAULT_DOCTORS[0].name);
});

// 13. SOAP Summary generator computes Min-Max vitals ranges, duration, drugs, recovery
test("SOAP Summary generator outputs accurate ranges, durations, and recovery", () => {
  const c = createBlankCase(DEFAULT_CLINIC_SETTINGS, DEFAULT_DOCTORS[0]);
  c.patient.name = "Barnaby";
  c.patient.weightKg = 22;
  c.patient.procedure = "Ovariohysterectomy";
  c.patient.techInitials = "PT";
  c.anesthesiaStartMs = 1_000_000;
  c.anesthesiaEndMs = 1_000_000 + 3600_000; // 1:00:00
  c.surgeryStartMs = 1_300_000;
  c.surgeryEndMs = 1_300_000 + 1800_000; // 30:00
  c.drugLog.push({
    id: "d1",
    timestampMs: 1_000_000,
    clockTime: "09:00",
    shelfDrugId: "hydromorphone",
    drugName: "Hydromorphone",
    doseMgPerKg: 0.1,
    concentrationMgPerMl: 2,
    volumeMl: 1.1,
    totalMg: 2.2,
    route: "IM",
    initials: "PT",
  });
  c.vitals.push(
    {
      id: "v1",
      timestampMs: 1_000_000,
      clockTime: "09:05",
      hr: 80,
      rr: 12,
      spo2: 97,
      etco2: 38,
      sys: 100,
      dia: 60,
      map: 73,
      temp: 99.4,
      tempUnit: "F",
      gasPercent: 1.5,
      o2Flow: 1.0,
      fluidRateMlHr: 110,
    },
    {
      id: "v2",
      timestampMs: 1_300_000,
      clockTime: "09:10",
      hr: 96,
      rr: 16,
      spo2: 99,
      etco2: 44,
      sys: 85,
      dia: 45,
      map: 58,
      temp: 97.4,
      tempUnit: "F",
      gasPercent: 1.25,
      o2Flow: 1.0,
      fluidRateMlHr: 110,
    }
  );
  c.recoveryMilestones.quality = "Smooth";
  c.recoveryMilestones.sternalTime = "10:15";

  const soap = generateAnesthesiaSoapSummary(
    c,
    DEFAULT_CLINIC_SETTINGS,
    DEFAULT_DOCTORS[0]
  );
  assert.ok(soap.includes("Barnaby (Canine, 22 kg)"));
  assert.ok(soap.includes("Total Anesthesia 1:00:00"));
  assert.ok(soap.includes("Surgery 30:00"));
  assert.ok(soap.includes("HR 80–96 bpm"));
  assert.ok(soap.includes("MAP 58–73 mm Hg"));
  assert.ok(soap.includes("Hydromorphone (1.1 mL / 2.2 mg)"));
  assert.ok(soap.includes("Quality=Smooth"));
  assert.ok(soap.includes("Sternal 10:15"));
});

console.log(`\nALL ${passed} ANESTHESIA UNIT TESTS PASSED.`);
