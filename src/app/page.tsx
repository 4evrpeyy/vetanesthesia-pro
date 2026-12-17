"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AnesthesiaCase,
  BpMode,
  ClinicSettings,
  ColumnVisibility,
  DoctorProfile,
  DrugLogEntry,
  EventType,
  GasAgent,
  RecoveryMilestones,
  RecoveryRow,
  TempUnit,
  VitalRow,
} from "@/types/anesthesia";
import {
  DEFAULT_CLINIC_SETTINGS,
  DEFAULT_DOCTORS,
  createBlankCase,
} from "@/data/defaults";
import {
  archiveCase,
  loadActiveCase,
  loadActiveDoctorId,
  loadArchivedCases,
  loadClinicSettings,
  loadDoctors,
  saveActiveCase,
  saveActiveDoctorId,
  saveClinicSettings,
  saveDoctors,
  STORAGE_KEYS,
} from "@/utils/storage";
import {
  calculateElapsedSeconds,
  convertTemp,
  formatClockTime,
} from "@/utils/clinicalMath";
import { generateAnesthesiaSoapSummary } from "@/utils/anesthesiaSoap";
import { playGentleChime } from "@/utils/audioChime";
import { PhaseTab, StickyHeaderBar } from "@/components/StickyHeaderBar";
import { PreOpPhase } from "@/components/PreOpPhase";
import { LiveMonitorPhase } from "@/components/LiveMonitorPhase";
import { RecoveryPhase } from "@/components/RecoveryPhase";
import { RecordPrintPhase } from "@/components/RecordPrintPhase";
import { CrashDrugsDrawer } from "@/components/CrashDrugsDrawer";
import { DrugLogDrawer } from "@/components/DrugLogDrawer";
import { SettingsDrawer } from "@/components/SettingsDrawer";
import { PrintableRecord } from "@/components/PrintableRecord";

export default function VetAnesthesiaProPage() {
  const [hydrated, setHydrated] = useState(false);
  const [clinic, setClinic] = useState<ClinicSettings>(DEFAULT_CLINIC_SETTINGS);
  const [doctors, setDoctors] = useState<DoctorProfile[]>(DEFAULT_DOCTORS);
  const [caseData, setCaseData] = useState<AnesthesiaCase>(() =>
    createBlankCase(DEFAULT_CLINIC_SETTINGS, DEFAULT_DOCTORS[0])
  );
  const [archivedCases, setArchivedCases] = useState<AnesthesiaCase[]>([]);
  const [darkMode, setDarkMode] = useState(false);
  const [activePhase, setActivePhase] = useState<PhaseTab>("preop");
  const [touchKeypadEnabled, setTouchKeypadEnabled] = useState(false);

  // Wake Lock API
  const [wakeLockSupported, setWakeLockSupported] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  // Slide-over drawers & modals
  const [crashOpen, setCrashOpen] = useState(false);
  const [drugLogOpen, setDrugLogOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [startupPickerOpen, setStartupPickerOpen] = useState(false);
  const [soapCopied, setSoapCopied] = useState(false);

  // Timers
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [countdownSeconds, setCountdownSeconds] = useState(300);
  const chimePlayedRef = useRef(false);

  // Hydrate from localStorage + feature-detect Wake Lock & Touch screen
  useEffect(() => {
    const loadedClinic = loadClinicSettings();
    const loadedDoctors = loadDoctors();
    const activeDocId = loadActiveDoctorId(loadedDoctors);
    const activeDoc =
      loadedDoctors.find((d) => d.id === activeDocId) ?? loadedDoctors[0];
    const loadedCase = loadActiveCase(loadedClinic, activeDoc);
    const loadedArchive = loadArchivedCases();
    const savedDark =
      window.localStorage.getItem(STORAGE_KEYS.darkMode) === "true";

    setClinic(loadedClinic);
    setDoctors(loadedDoctors);
    setCaseData(loadedCase);
    setArchivedCases(loadedArchive);
    setDarkMode(savedDark);
    setCountdownSeconds(loadedCase.timerIntervalMinutes * 60);

    if (loadedCase.isRecoveryMode) {
      setActivePhase("recovery");
    } else if (loadedCase.anesthesiaStartMs || loadedCase.vitals.length > 0) {
      setActivePhase("monitor");
    }

    if (loadedClinic.showDoctorPickerOnStartup) {
      setStartupPickerOpen(true);
    }

    // Default Touch Keypad ON for coarse pointers or tablets <= 1024px
    const isTouchOrTablet =
      window.matchMedia("(pointer: coarse)").matches ||
      window.innerWidth <= 1024;
    setTouchKeypadEnabled(isTouchOrTablet);

    if (typeof navigator !== "undefined" && "wakeLock" in navigator) {
      setWakeLockSupported(true);
    }

    setHydrated(true);
  }, []);

  // Re-acquire Wake Lock on visibilitychange if active
  const requestWakeLock = useCallback(async () => {
    if (typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    try {
      const sentinel = await navigator.wakeLock.request("screen");
      wakeLockRef.current = sentinel;
      setWakeLockActive(true);
      sentinel.addEventListener("release", () => {
        setWakeLockActive(false);
      });
    } catch {
      setWakeLockActive(false);
    }
  }, []);

  const handleToggleWakeLock = async () => {
    if (wakeLockActive && wakeLockRef.current) {
      try {
        await wakeLockRef.current.release();
      } catch {
        // ignore
      }
      wakeLockRef.current = null;
      setWakeLockActive(false);
    } else {
      await requestWakeLock();
    }
  };

  useEffect(() => {
    const onVisChange = () => {
      if (document.visibilityState === "visible" && wakeLockActive) {
        requestWakeLock();
      }
    };
    document.addEventListener("visibilitychange", onVisChange);
    return () => document.removeEventListener("visibilitychange", onVisChange);
  }, [wakeLockActive, requestWakeLock]);

  // Auto-save active case
  useEffect(() => {
    if (!hydrated) return;
    saveActiveCase(caseData);
  }, [caseData, hydrated]);

  // 1-second clock & countdown tick
  useEffect(() => {
    const id = setInterval(() => {
      setNowMs(Date.now());
      setCountdownSeconds((prev) => {
        if (prev <= 1) {
          if (!chimePlayedRef.current && clinic.chimeEnabled) {
            playGentleChime();
            chimePlayedRef.current = true;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [clinic.chimeEnabled]);

  const activeDoctor = useMemo(
    () => doctors.find((d) => d.id === caseData.doctorId) ?? doctors[0],
    [doctors, caseData.doctorId]
  );

  const anesthesiaSeconds = useMemo(
    () =>
      calculateElapsedSeconds(
        caseData.anesthesiaStartMs,
        caseData.anesthesiaEndMs,
        nowMs
      ),
    [caseData.anesthesiaStartMs, caseData.anesthesiaEndMs, nowMs]
  );

  const popOffItem = clinic.checklistTemplate.find((c) => c.isCriticalSafety);
  const popOffChecked = popOffItem
    ? Boolean(caseData.preOpChecklist.checked[popOffItem.id])
    : true;

  const resetCountdown = (mins: 1 | 3 | 5 | 10 | 15) => {
    chimePlayedRef.current = false;
    setCountdownSeconds(mins * 60);
  };

  const handleUpdatePatient = (patch: Partial<AnesthesiaCase["patient"]>) => {
    setCaseData((prev) => ({
      ...prev,
      patient: { ...prev.patient, ...patch },
    }));
  };

  const handleSwitchDoctor = (doctorId: string) => {
    saveActiveDoctorId(doctorId);
    const nextDoc = doctors.find((d) => d.id === doctorId);
    setCaseData((prev) => ({
      ...prev,
      doctorId,
      bpMode: nextDoc?.defaultBpMode ?? prev.bpMode,
    }));
  };

  const handleChangeTimerInterval = (mins: 1 | 3 | 5 | 10 | 15) => {
    setCaseData((prev) => ({ ...prev, timerIntervalMinutes: mins }));
    resetCountdown(mins);
  };

  const handleToggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      window.localStorage.setItem(STORAGE_KEYS.darkMode, String(next));
      return next;
    });
  };

  const handleLogEvent = (type: EventType, notes?: string) => {
    const now = Date.now();
    const newEvent = {
      id: `ev-${now}-${Math.random().toString(36).slice(2, 6)}`,
      timestampMs: now,
      clockTime: formatClockTime(now),
      type,
      label: type,
      notes,
    };

    setCaseData((prev) => {
      let anesthesiaStartMs = prev.anesthesiaStartMs;
      let anesthesiaEndMs = prev.anesthesiaEndMs;
      let surgeryStartMs = prev.surgeryStartMs;
      let surgeryEndMs = prev.surgeryEndMs;
      let isRecoveryMode = prev.isRecoveryMode;
      let timerIntervalMinutes = prev.timerIntervalMinutes;
      const recoveryMilestones = { ...prev.recoveryMilestones };

      if ((type === "Induced" || type === "Intubated") && !anesthesiaStartMs) {
        anesthesiaStartMs = now;
      }
      if (type === "Incision" && !surgeryStartMs) {
        surgeryStartMs = now;
      }
      if (type === "Closure") {
        surgeryEndMs = now;
      }
      if (type === "Gas Off" || type === "Extubated") {
        anesthesiaEndMs = now;
      }
      if (type === "Extubated") {
        isRecoveryMode = true;
        timerIntervalMinutes = 15;
        if (!recoveryMilestones.swallowingExtubatedTime) {
          recoveryMilestones.swallowingExtubatedTime = formatClockTime(now);
        }
      }

      return {
        ...prev,
        anesthesiaStartMs,
        anesthesiaEndMs,
        surgeryStartMs,
        surgeryEndMs,
        isRecoveryMode,
        timerIntervalMinutes,
        recoveryMilestones,
        events: [...prev.events, newEvent],
      };
    });

    if (type === "Extubated") {
      resetCountdown(15);
      setActivePhase("recovery");
    }
  };

  const handleStartLiveMonitor = () => {
    if (!caseData.anesthesiaStartMs) {
      handleLogEvent("Intubated");
    }
    setActivePhase("monitor");
  };

  const handleAddVitalRow = (row: VitalRow) => {
    setCaseData((prev) => ({
      ...prev,
      vitals: [...prev.vitals, row],
    }));
    resetCountdown(caseData.timerIntervalMinutes);
  };

  const handleUpdateVitalRow = (row: VitalRow) => {
    setCaseData((prev) => ({
      ...prev,
      vitals: prev.vitals.map((v) => (v.id === row.id ? row : v)),
    }));
  };

  const handleDeleteVitalRow = (id: string) => {
    setCaseData((prev) => ({
      ...prev,
      vitals: prev.vitals.filter((v) => v.id !== id),
    }));
  };

  const handleRestoreVitalRow = (row: VitalRow) => {
    setCaseData((prev) => ({
      ...prev,
      vitals: [...prev.vitals, row].sort(
        (a, b) => a.timestampMs - b.timestampMs
      ),
    }));
  };

  const handleAddDrug = (entry: DrugLogEntry) => {
    setCaseData((prev) => ({
      ...prev,
      drugLog: [...prev.drugLog, entry],
    }));
  };

  const handleDeleteDrug = (id: string) => {
    setCaseData((prev) => ({
      ...prev,
      drugLog: prev.drugLog.filter((d) => d.id !== id),
    }));
  };

  const handleChangeTempUnit = (unit: TempUnit) => {
    setCaseData((prev) => ({
      ...prev,
      tempUnit: unit,
      vitals: prev.vitals.map((v) =>
        v.temp !== null && v.tempUnit !== unit
          ? {
              ...v,
              temp: convertTemp(v.temp, v.tempUnit, unit),
              tempUnit: unit,
            }
          : { ...v, tempUnit: unit }
      ),
    }));
  };

  const handleCopySoap = async () => {
    const text = generateAnesthesiaSoapSummary(caseData, clinic, activeDoctor);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
    setSoapCopied(true);
    setTimeout(() => setSoapCopied(false), 2500);
  };

  const handleArchiveAndNewCase = () => {
    const updatedArchive = archiveCase(caseData, archivedCases);
    setArchivedCases(updatedArchive);
    const fresh = createBlankCase(clinic, activeDoctor);
    setCaseData(fresh);
    setActivePhase("preop");
    resetCountdown(fresh.timerIntervalMinutes);
  };

  const handleLoadArchivedCase = (archived: AnesthesiaCase) => {
    const updatedArchive = archiveCase(caseData, archivedCases);
    setArchivedCases(updatedArchive);
    setCaseData(archived);
    setActivePhase("monitor");
  };

  return (
    <div
      className={`min-h-[100dvh] flex flex-col transition-colors ${
        darkMode
          ? "dark-mode bg-slate-950 text-slate-100"
          : "bg-slate-50 text-slate-900"
      }`}
    >
      {/* Screen UI */}
      <div className="no-print flex-1 flex flex-col">
        <StickyHeaderBar
          caseData={caseData}
          doctors={doctors}
          activePhase={activePhase}
          popOffChecked={popOffChecked}
          anesthesiaSeconds={anesthesiaSeconds}
          countdownSeconds={countdownSeconds}
          isCountdownDue={countdownSeconds === 0}
          darkMode={darkMode}
          wakeLockSupported={wakeLockSupported}
          wakeLockActive={wakeLockActive}
          onSelectPhase={setActivePhase}
          onUpdatePatient={handleUpdatePatient}
          onSwitchDoctor={handleSwitchDoctor}
          onChangeTimerInterval={handleChangeTimerInterval}
          onToggleWakeLock={handleToggleWakeLock}
          onToggleDarkMode={handleToggleDarkMode}
          onOpenCrashDrugs={() => setCrashOpen(true)}
          onOpenDrugLog={() => setDrugLogOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-3 sm:px-4">
          {activePhase === "preop" && (
            <PreOpPhase
              caseData={caseData}
              template={clinic.checklistTemplate}
              onUpdatePatient={handleUpdatePatient}
              onUpdateChecklist={(next) =>
                setCaseData((prev) => ({ ...prev, preOpChecklist: next }))
              }
              onStartLiveMonitor={handleStartLiveMonitor}
              darkMode={darkMode}
            />
          )}

          {activePhase === "monitor" && (
            <LiveMonitorPhase
              vitals={caseData.vitals}
              events={caseData.events}
              species={caseData.patient.species}
              weightKg={caseData.patient.weightKg}
              bpMode={caseData.bpMode}
              tempUnit={caseData.tempUnit}
              gasAgent={caseData.gasAgent}
              columns={caseData.columns}
              thresholds={clinic.thresholds}
              touchKeypadEnabled={touchKeypadEnabled}
              onToggleTouchKeypad={() => setTouchKeypadEnabled((t) => !t)}
              onLogEvent={handleLogEvent}
              onAddVitalRow={handleAddVitalRow}
              onUpdateVitalRow={handleUpdateVitalRow}
              onDeleteVitalRow={handleDeleteVitalRow}
              onRestoreVitalRow={handleRestoreVitalRow}
              onChangeColumns={(cols: ColumnVisibility) =>
                setCaseData((prev) => ({ ...prev, columns: cols }))
              }
              onChangeBpMode={(mode: BpMode) =>
                setCaseData((prev) => ({ ...prev, bpMode: mode }))
              }
              onChangeTempUnit={handleChangeTempUnit}
              onChangeGasAgent={(agent: GasAgent) =>
                setCaseData((prev) => ({ ...prev, gasAgent: agent }))
              }
              darkMode={darkMode}
            />
          )}

          {activePhase === "recovery" && (
            <RecoveryPhase
              rows={caseData.recoveryRows}
              milestones={caseData.recoveryMilestones}
              tempUnit={caseData.tempUnit}
              touchKeypadEnabled={touchKeypadEnabled}
              onAddRow={(row: RecoveryRow) =>
                setCaseData((prev) => ({
                  ...prev,
                  recoveryRows: [...prev.recoveryRows, row],
                }))
              }
              onDeleteRow={(id: string) =>
                setCaseData((prev) => ({
                  ...prev,
                  recoveryRows: prev.recoveryRows.filter((r) => r.id !== id),
                }))
              }
              onUpdateMilestones={(next: RecoveryMilestones) =>
                setCaseData((prev) => ({ ...prev, recoveryMilestones: next }))
              }
              darkMode={darkMode}
            />
          )}

          {activePhase === "record" && (
            <RecordPrintPhase
              caseData={caseData}
              clinic={clinic}
              doctor={activeDoctor}
              archivedCases={archivedCases}
              soapCopied={soapCopied}
              onCopySoap={handleCopySoap}
              onPrint={() => window.print()}
              onArchiveAndNewCase={handleArchiveAndNewCase}
              onLoadArchivedCase={handleLoadArchivedCase}
              darkMode={darkMode}
            />
          )}
        </main>

        <footer
          className={`border-t px-4 py-3 text-center text-xs safe-bottom ${
            darkMode
              ? "border-slate-800 bg-slate-950 text-slate-400"
              : "border-slate-200 bg-white text-slate-600"
          }`}
        >
          VetAnesthesia Pro is a clinical charting and decision-support log — NOT a medical device or primary patient alarm. Always monitor the patient directly and verify all doses.
        </footer>
      </div>

      {/* Print-Only 1-Page Anesthesia Record */}
      <PrintableRecord
        caseData={caseData}
        clinic={clinic}
        doctor={activeDoctor}
      />

      {/* Slide-Over Drawers */}
      <CrashDrugsDrawer
        isOpen={crashOpen}
        onClose={() => setCrashOpen(false)}
        weightKg={caseData.patient.weightKg}
        species={caseData.patient.species}
        patientName={caseData.patient.name}
        techInitials={caseData.patient.techInitials}
        shelf={clinic.drugShelf}
        onLogDrug={handleAddDrug}
        darkMode={darkMode}
      />

      <DrugLogDrawer
        isOpen={drugLogOpen}
        onClose={() => setDrugLogOpen(false)}
        drugLog={caseData.drugLog}
        shelf={clinic.drugShelf}
        quickPresets={activeDoctor?.quickDrugPresets ?? []}
        weightKg={caseData.patient.weightKg}
        techInitials={caseData.patient.techInitials}
        onAddDrug={handleAddDrug}
        onDeleteDrug={handleDeleteDrug}
        darkMode={darkMode}
      />

      <SettingsDrawer
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        clinic={clinic}
        doctors={doctors}
        activeDoctor={activeDoctor}
        archivedCases={archivedCases}
        onUpdateClinic={(next) => {
          setClinic(next);
          saveClinicSettings(next);
        }}
        onUpdateDoctors={(next) => {
          setDoctors(next);
          saveDoctors(next);
        }}
        onImportAll={(nextClinic, nextDoctors, nextArchive) => {
          setClinic(nextClinic);
          setDoctors(nextDoctors);
          setArchivedCases(nextArchive);
          saveClinicSettings(nextClinic);
          saveDoctors(nextDoctors);
          window.localStorage.setItem(
            STORAGE_KEYS.archive,
            JSON.stringify(nextArchive)
          );
        }}
        darkMode={darkMode}
      />

      {/* Optional Startup Doctor Picker */}
      {startupPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 no-print">
          <div
            className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl ${
              darkMode
                ? "border-slate-700 bg-slate-900 text-slate-100"
                : "border-slate-200 bg-white text-slate-900"
            }`}
          >
            <h2 className="mb-1 text-base font-bold">
              Select Attending Veterinarian
            </h2>
            <p className="mb-3 text-xs opacity-70">
              No PIN required to switch doctors.
            </p>
            <div className="space-y-2">
              {doctors.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    handleSwitchDoctor(d.id);
                    setStartupPickerOpen(false);
                  }}
                  className="flex min-h-[48px] w-full items-center justify-between rounded-xl border border-slate-200 px-4 text-sm font-semibold hover:border-teal-500 hover:bg-teal-500/10 dark:border-slate-700"
                >
                  <span>{d.name}</span>
                  <span className="text-xs opacity-70">
                    {d.defaultBpMode === "doppler" ? "Doppler" : "Oscillo"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
