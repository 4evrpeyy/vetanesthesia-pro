import {
  AnesthesiaCase,
  ClinicSettings,
  DoctorProfile,
} from "@/types/anesthesia";
import {
  DEFAULT_CLINIC_SETTINGS,
  DEFAULT_DOCTORS,
  createBlankCase,
} from "@/data/defaults";

export const STORAGE_KEYS = {
  clinic: "vetanesthesia_clinic_v1",
  doctors: "vetanesthesia_doctors_v1",
  activeDoctorId: "vetanesthesia_active_doctor_v1",
  activeCase: "vetanesthesia_active_case_v1",
  archive: "vetanesthesia_archive_v1",
  darkMode: "vetanesthesia_dark_mode_v1",
} as const;

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadClinicSettings(): ClinicSettings {
  if (typeof window === "undefined") return DEFAULT_CLINIC_SETTINGS;
  const parsed = safeParse<Partial<ClinicSettings>>(
    window.localStorage.getItem(STORAGE_KEYS.clinic),
    {}
  );
  return {
    ...DEFAULT_CLINIC_SETTINGS,
    ...parsed,
    defaultColumns: {
      ...DEFAULT_CLINIC_SETTINGS.defaultColumns,
      ...(parsed.defaultColumns || {}),
    },
    thresholds: {
      canineSmall: {
        ...DEFAULT_CLINIC_SETTINGS.thresholds.canineSmall,
        ...(parsed.thresholds?.canineSmall || {}),
      },
      canineLarge: {
        ...DEFAULT_CLINIC_SETTINGS.thresholds.canineLarge,
        ...(parsed.thresholds?.canineLarge || {}),
      },
      feline: {
        ...DEFAULT_CLINIC_SETTINGS.thresholds.feline,
        ...(parsed.thresholds?.feline || {}),
      },
    },
    drugShelf:
      Array.isArray(parsed.drugShelf) && parsed.drugShelf.length > 0
        ? parsed.drugShelf
        : DEFAULT_CLINIC_SETTINGS.drugShelf,
    checklistTemplate:
      Array.isArray(parsed.checklistTemplate) && parsed.checklistTemplate.length > 0
        ? parsed.checklistTemplate
        : DEFAULT_CLINIC_SETTINGS.checklistTemplate,
  };
}

export function saveClinicSettings(settings: ClinicSettings): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.clinic, JSON.stringify(settings));
}

export function loadDoctors(): DoctorProfile[] {
  if (typeof window === "undefined") return DEFAULT_DOCTORS;
  const parsed = safeParse<DoctorProfile[]>(
    window.localStorage.getItem(STORAGE_KEYS.doctors),
    []
  );
  if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_DOCTORS;
  return parsed;
}

export function saveDoctors(doctors: DoctorProfile[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.doctors, JSON.stringify(doctors));
}

export function loadActiveDoctorId(doctors: DoctorProfile[]): string {
  if (typeof window === "undefined") return doctors[0]?.id ?? "dr-chen";
  const saved = window.localStorage.getItem(STORAGE_KEYS.activeDoctorId);
  if (saved && doctors.some((d) => d.id === saved)) return saved;
  return doctors[0]?.id ?? "dr-chen";
}

export function saveActiveDoctorId(doctorId: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.activeDoctorId, doctorId);
}

export function loadActiveCase(
  clinic: ClinicSettings,
  doctor: DoctorProfile
): AnesthesiaCase {
  if (typeof window === "undefined") return createBlankCase(clinic, doctor);
  const raw = window.localStorage.getItem(STORAGE_KEYS.activeCase);
  if (!raw) return createBlankCase(clinic, doctor);
  const parsed = safeParse<AnesthesiaCase | null>(raw, null);
  if (!parsed || !parsed.patient) return createBlankCase(clinic, doctor);
  return parsed;
}

export function saveActiveCase(caseData: AnesthesiaCase): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    STORAGE_KEYS.activeCase,
    JSON.stringify({ ...caseData, updatedAtMs: Date.now() })
  );
}

export function loadArchivedCases(): AnesthesiaCase[] {
  if (typeof window === "undefined") return [];
  const parsed = safeParse<AnesthesiaCase[]>(
    window.localStorage.getItem(STORAGE_KEYS.archive),
    []
  );
  return Array.isArray(parsed) ? parsed : [];
}

export function archiveCase(
  caseData: AnesthesiaCase,
  existing: AnesthesiaCase[]
): AnesthesiaCase[] {
  const withoutSame = existing.filter((c) => c.id !== caseData.id);
  const next = [{ ...caseData, updatedAtMs: Date.now() }, ...withoutSame].slice(
    0,
    10
  );
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEYS.archive, JSON.stringify(next));
  }
  return next;
}

export function verifyAdminPin(pinInput: string, clinic: ClinicSettings): boolean {
  return pinInput.trim() === clinic.adminPin.trim();
}

export function verifyDoctorPin(
  pinInput: string,
  doctor: DoctorProfile | undefined
): boolean {
  if (!doctor) return false;
  return pinInput.trim() === doctor.pin.trim();
}

export interface FullClinicBackupPayload {
  schema: "vetanesthesia-clinic-v1";
  exportedAt: string;
  clinic: ClinicSettings;
  doctors: DoctorProfile[];
  archivedCases: AnesthesiaCase[];
}

export interface SingleDoctorBackupPayload {
  schema: "vetanesthesia-doctor-v1";
  exportedAt: string;
  doctor: DoctorProfile;
}

export function exportFullClinicJson(
  clinic: ClinicSettings,
  doctors: DoctorProfile[],
  archivedCases: AnesthesiaCase[]
): string {
  const payload: FullClinicBackupPayload = {
    schema: "vetanesthesia-clinic-v1",
    exportedAt: new Date().toISOString(),
    clinic,
    doctors,
    archivedCases,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseFullClinicJson(
  jsonText: string
): FullClinicBackupPayload | null {
  try {
    const parsed = JSON.parse(jsonText) as Partial<FullClinicBackupPayload>;
    if (
      parsed.schema !== "vetanesthesia-clinic-v1" ||
      !parsed.clinic ||
      !Array.isArray(parsed.doctors) ||
      parsed.doctors.length === 0
    ) {
      return null;
    }
    return {
      schema: "vetanesthesia-clinic-v1",
      exportedAt: parsed.exportedAt || new Date().toISOString(),
      clinic: parsed.clinic,
      doctors: parsed.doctors,
      archivedCases: Array.isArray(parsed.archivedCases)
        ? parsed.archivedCases.slice(0, 10)
        : [],
    };
  } catch {
    return null;
  }
}

export function exportSingleDoctorJson(doctor: DoctorProfile): string {
  const payload: SingleDoctorBackupPayload = {
    schema: "vetanesthesia-doctor-v1",
    exportedAt: new Date().toISOString(),
    doctor,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseSingleDoctorJson(jsonText: string): DoctorProfile | null {
  try {
    const parsed = JSON.parse(jsonText) as Partial<SingleDoctorBackupPayload>;
    if (parsed.schema !== "vetanesthesia-doctor-v1" || !parsed.doctor?.id) {
      return null;
    }
    return parsed.doctor;
  } catch {
    return null;
  }
}
