export type Species = "Canine" | "Feline";
export type AsaStatus = "1" | "2" | "3" | "4" | "5";
export type CprStatus = "FULL CPR" | "DNR";
export type TempUnit = "F" | "C";
export type GasAgent = "Isoflurane" | "Sevoflurane" | "TIVA";
export type BpMode = "oscillometric" | "doppler";
export type MonitoringPreset = "simple" | "full" | "custom";
export type DrugRoute = "IV" | "IM" | "SQ" | "CRI" | "Local Block" | "IT";
export type PlaneLevel = "Light" | "Surgical" | "Deep";
export type MucousMembrane = "Pink" | "Pale" | "Muddy" | "Brick";
export type CrtStatus = "<2s" | "2s" | ">2s";
export type EyePosition = "Central" | "Ventromedial";
export type JawTone = "Tight" | "Relaxed";
export type VentilationMode = "Spontaneous" | "Assisted" | "IPPV";
export type RecoveryQuality = "Smooth" | "Mild Dysphoria" | "Rough / Prolonged";

export type EventType =
  | "Premed"
  | "Induced"
  | "Intubated"
  | "Incision"
  | "Closure"
  | "Fluid Bolus"
  | "Drug / Med"
  | "Gas Off"
  | "Extubated"
  | "Custom Note";

export interface ColumnVisibility {
  spo2: boolean;
  etco2: boolean;
  bp: boolean;
  temp: boolean;
  gas: boolean;
  o2Flow: boolean;
  fluids: boolean;
  planePerfusion: boolean;
  ventilation: boolean;
}

export interface SharedDrugShelfItem {
  id: string;
  name: string;
  concentrationMgPerMl: number;
  unitLabel: string; // e.g. "mg/mL" or "mL/kg"
  defaultDoseMgPerKg: number;
  defaultRoute: DrugRoute;
  category: "premed" | "induction" | "adjunct" | "reversal" | "emergency" | "fluid";
  isVolumeBased?: boolean; // true for crystalloid bolus (mL/kg)
}

export interface QuickDrugPreset {
  shelfDrugId: string;
  label: string;
  doseMgPerKg: number;
  route: DrugRoute;
}

export interface ChecklistItemConfig {
  id: string;
  label: string;
  isCriticalSafety?: boolean; // e.g. Pop-Off Valve OPEN (cannot be deleted)
  detailPlaceholder?: string;
}

export interface SpeciesThresholds {
  hrLowAmber: number;
  hrLowRed: number;
  hrHighAmber: number;
  hrHighRed: number;
  mapLowAmber: number;
  mapLowRed: number;
  sysLowAmber: number;
  sysLowRed: number;
  diaLowAmber: number;
  spo2LowAmber: number;
  spo2LowRed: number;
  etco2LowAmber: number;
  etco2HighAmber: number;
  etco2HighRed: number;
  tempLowAmberF: number;
  tempLowRedF: number;
  tempHighAmberF: number;
  tempHighRedF: number;
}

export interface ThresholdSettings {
  canineSmall: SpeciesThresholds; // < 15 kg
  canineLarge: SpeciesThresholds; // >= 15 kg
  feline: SpeciesThresholds;
}

export interface DoctorProfile {
  id: string;
  name: string;
  pin: string; // per-doctor PIN
  defaultBpMode: BpMode;
  defaultColumnsPreset: MonitoringPreset;
  defaultColumns: ColumnVisibility;
  defaultFluidRateMlPerKgHr: number;
  quickDrugPresets: QuickDrugPreset[];
  sheetNotes: string;
}

export interface ClinicSettings {
  hospitalName: string;
  hospitalPhone: string;
  adminPin: string; // starter "1234"
  defaultTempUnit: TempUnit;
  defaultGasAgent: GasAgent;
  defaultBpMode: BpMode;
  defaultColumnsPreset: MonitoringPreset;
  defaultColumns: ColumnVisibility;
  defaultTimerMinutes: 1 | 3 | 5 | 10 | 15;
  chimeEnabled: boolean;
  showDoctorPickerOnStartup: boolean;
  drugShelf: SharedDrugShelfItem[];
  checklistTemplate: ChecklistItemConfig[];
  thresholds: ThresholdSettings;
}

export interface PatientInfo {
  name: string;
  species: Species;
  weightKg: number | null;
  procedure: string;
  techInitials: string;
  asa: AsaStatus;
  asaEmergency: boolean;
  cprStatus: CprStatus;
  dateIso: string;
}

export interface PreOpChecklistState {
  checked: Record<string, boolean>;
  details: Record<string, string>;
  baselineTemp: string;
  baselineHr: string;
  baselineRr: string;
  ivCatheterGauge: string;
  ivCatheterSite: string;
  etTubeMm: string;
  bpCuffSize: string;
  bpCuffSite: string;
  o2TankPsi: string;
  warmingMethod: string;
}

export interface DrugLogEntry {
  id: string;
  timestampMs: number;
  clockTime: string;
  shelfDrugId: string;
  drugName: string;
  doseMgPerKg: number;
  concentrationMgPerMl: number;
  volumeMl: number;
  totalMg: number;
  route: DrugRoute;
  initials: string;
  notes?: string;
}

export interface SurgicalEvent {
  id: string;
  timestampMs: number;
  clockTime: string;
  type: EventType;
  label: string;
  notes?: string;
}

export interface VitalRow {
  id: string;
  timestampMs: number;
  clockTime: string;
  hr: number | null;
  rr: number | null;
  spo2: number | null;
  etco2: number | null;
  sys: number | null;
  dia: number | null;
  map: number | null;
  mapAutoCalculated?: boolean;
  temp: number | null; // stored in current case tempUnit
  tempUnit: TempUnit;
  gasPercent: number | null;
  o2Flow: number | null;
  fluidRateMlHr: number | null;
  plane?: PlaneLevel;
  mm?: MucousMembrane;
  crt?: CrtStatus;
  eye?: EyePosition;
  jaw?: JawTone;
  ventilation?: VentilationMode;
  notes?: string;
}

export interface RecoveryRow {
  id: string;
  timestampMs: number;
  clockTime: string;
  temp: number | null;
  tempUnit: TempUnit;
  hr: number | null;
  rr: number | null;
  painScore: 0 | 1 | 2 | 3 | 4 | null;
  notes: string;
}

export interface RecoveryMilestones {
  swallowingExtubatedTime: string;
  sternalTime: string;
  standingTime: string;
  offeredFoodWaterTime: string;
  transferredTime: string;
  quality: RecoveryQuality | "";
}

export interface AnesthesiaCase {
  id: string;
  patient: PatientInfo;
  doctorId: string;
  tempUnit: TempUnit;
  gasAgent: GasAgent;
  bpMode: BpMode;
  columns: ColumnVisibility;
  timerIntervalMinutes: 1 | 3 | 5 | 10 | 15;
  isRecoveryMode: boolean;
  anesthesiaStartMs: number | null;
  anesthesiaEndMs: number | null;
  surgeryStartMs: number | null;
  surgeryEndMs: number | null;
  preOpChecklist: PreOpChecklistState;
  drugLog: DrugLogEntry[];
  events: SurgicalEvent[];
  vitals: VitalRow[];
  recoveryRows: RecoveryRow[];
  recoveryMilestones: RecoveryMilestones;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface VitalAlert {
  id: string;
  param: "HR" | "MAP" | "SYS" | "DIA" | "SpO2" | "EtCO2" | "Temp";
  severity: "amber" | "red";
  valueText: string;
  message: string;
  checklistKey:
    | "hypotension"
    | "bradycardia"
    | "tachycardia"
    | "hypothermia"
    | "hyperthermia"
    | "hypoxemia"
    | "hypercapnia"
    | "hypocapnia";
}

export interface RecoverDrugCalculation {
  id: string;
  name: string;
  doseLabel: string;
  concentrationLabel: string;
  volumeMl: number | null;
  totalMg: number | null;
  route: DrugRoute;
  caution?: string;
  excludedForSpecies?: boolean;
  shelfDrugId: string;
}
