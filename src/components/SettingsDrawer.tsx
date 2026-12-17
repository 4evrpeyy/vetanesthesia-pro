"use client";

import React, { useEffect, useState } from "react";
import {
  Building2,
  Download,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  UserCog,
  X,
} from "lucide-react";
import {
  BpMode,
  ClinicSettings,
  DoctorProfile,
  DrugRoute,
  GasAgent,
  MonitoringPreset,
  SpeciesThresholds,
  TempUnit,
} from "@/types/anesthesia";
import { FULL_COLUMNS, SIMPLE_COLUMNS } from "@/data/defaults";
import { CollapsibleSection } from "@/components/CollapsibleSection";
import { NumericInput } from "@/components/NumericInput";
import {
  exportFullClinicJson,
  exportSingleDoctorJson,
  parseFullClinicJson,
  parseSingleDoctorJson,
  verifyAdminPin,
  verifyDoctorPin,
} from "@/utils/storage";
import { AnesthesiaCase } from "@/types/anesthesia";

interface SettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  clinic: ClinicSettings;
  doctors: DoctorProfile[];
  activeDoctor: DoctorProfile;
  archivedCases: AnesthesiaCase[];
  onUpdateClinic: (next: ClinicSettings) => void;
  onUpdateDoctors: (next: DoctorProfile[]) => void;
  onImportAll: (
    clinic: ClinicSettings,
    doctors: DoctorProfile[],
    archived: AnesthesiaCase[]
  ) => void;
  darkMode: boolean;
}

export function SettingsDrawer({
  isOpen,
  onClose,
  clinic,
  doctors,
  activeDoctor,
  archivedCases,
  onUpdateClinic,
  onUpdateDoctors,
  onImportAll,
  darkMode,
}: SettingsDrawerProps) {
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState("");
  const [doctorUnlocked, setDoctorUnlocked] = useState(false);
  const [doctorPinInput, setDoctorPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  // Collapsible card states inside Settings
  const [openClinicGeneral, setOpenClinicGeneral] = useState(true);
  const [openShelf, setOpenShelf] = useState(false);
  const [openChecklist, setOpenChecklist] = useState(false);
  const [openThresholds, setOpenThresholds] = useState(false);
  const [openRoster, setOpenRoster] = useState(false);
  const [openDoctorPrefs, setOpenDoctorPrefs] = useState(true);
  const [openBackup, setOpenBackup] = useState(false);

  const [newChecklistLabel, setNewChecklistLabel] = useState("");
  const [newDocName, setNewDocName] = useState("");
  const [newDocPin, setNewDocPin] = useState("3333");

  // Re-lock doctor PIN whenever active doctor switches
  useEffect(() => {
    setDoctorUnlocked(false);
    setDoctorPinInput("");
  }, [activeDoctor.id]);

  if (!isOpen) return null;

  const inputClass = `h-10 rounded-lg border px-2.5 text-sm ${
    darkMode
      ? "border-slate-700 bg-slate-800 text-slate-100"
      : "border-slate-300 bg-white text-slate-900"
  }`;

  const downloadJson = (filename: string, content: string) => {
    const blob = new Blob([content], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportClinicFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseFullClinicJson(text);
    if (!parsed) {
      setStatusMsg("Invalid Clinic JSON file.");
      return;
    }
    onImportAll(parsed.clinic, parsed.doctors, parsed.archivedCases);
    setStatusMsg("Full Clinic backup imported successfully.");
  };

  const handleImportDoctorFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseSingleDoctorJson(text);
    if (!parsed) {
      setStatusMsg("Invalid Doctor Profile JSON file.");
      return;
    }
    const exists = doctors.some((d) => d.id === parsed.id);
    const nextDoctors = exists
      ? doctors.map((d) => (d.id === parsed.id ? parsed : d))
      : [...doctors, parsed];
    onUpdateDoctors(nextDoctors);
    setStatusMsg(`Imported profile for ${parsed.name}.`);
  };

  const updateActiveDoctor = (patch: Partial<DoctorProfile>) => {
    onUpdateDoctors(
      doctors.map((d) => (d.id === activeDoctor.id ? { ...d, ...patch } : d))
    );
  };

  const updateThresholdGroup = (
    group: "canineSmall" | "canineLarge" | "feline",
    key: keyof SpeciesThresholds,
    val: number | null
  ) => {
    if (val === null) return;
    onUpdateClinic({
      ...clinic,
      thresholds: {
        ...clinic.thresholds,
        [group]: {
          ...clinic.thresholds[group],
          [key]: val,
        },
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/65">
      <div
        role="dialog"
        aria-label="Clinic and Doctor Settings"
        className={`flex h-full w-full max-w-2xl flex-col overflow-hidden border-l shadow-2xl ${
          darkMode
            ? "border-slate-700 bg-slate-950 text-slate-100"
            : "border-slate-200 bg-slate-50 text-slate-900"
        }`}
      >
        <div
          className={`flex items-center justify-between border-b px-4 py-3 ${
            darkMode
              ? "border-slate-800 bg-slate-900"
              : "border-slate-200 bg-white"
          }`}
        >
          <div>
            <h2 className="text-base font-extrabold">
              Clinic & Doctor Customization Settings
            </h2>
            <p className="text-xs opacity-70">
              Two-Tier PINs · Shared Clinic Shelf · Multi-Doctor Presets
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-slate-500/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {statusMsg && (
            <div className="rounded-lg border border-teal-500 bg-teal-500/10 px-3 py-2 text-xs font-semibold text-teal-700 dark:text-teal-300">
              {statusMsg}
            </div>
          )}
          {pinError && (
            <div className="rounded-lg border border-rose-500 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300">
              {pinError}
            </div>
          )}

          {/* TIER 1: PER-DOCTOR PIN */}
          <div
            className={`rounded-xl border p-3.5 ${
              darkMode
                ? "border-slate-800 bg-slate-900"
                : "border-slate-200 bg-white"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserCog className="h-5 w-5 text-sky-500" />
                <div>
                  <h3 className="text-sm font-bold">
                    Active Doctor Profile: {activeDoctor.name}
                  </h3>
                  <p className="text-xs opacity-70">
                    Starter PIN: {activeDoctor.pin} · Unlocks this doctor only
                  </p>
                </div>
              </div>

              {!doctorUnlocked ? (
                <div className="flex items-center gap-2">
                  <input
                    type="password"
                    value={doctorPinInput}
                    onChange={(e) => setDoctorPinInput(e.target.value)}
                    placeholder="Doctor PIN"
                    className={`${inputClass} w-28`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (verifyDoctorPin(doctorPinInput, activeDoctor)) {
                        setDoctorUnlocked(true);
                        setPinError("");
                      } else {
                        setPinError("Incorrect Doctor PIN.");
                      }
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-sky-600 px-3 text-xs font-bold text-white hover:bg-sky-700"
                  >
                    <Lock className="h-3.5 w-3.5" /> Unlock
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDoctorUnlocked(false);
                    setDoctorPinInput("");
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 text-xs font-bold text-emerald-700 dark:text-emerald-300"
                >
                  <Unlock className="h-3.5 w-3.5" /> Unlocked (Lock)
                </button>
              )}
            </div>

            {doctorUnlocked && (
              <div className="mt-3 space-y-3">
                <CollapsibleSection
                  title="Doctor Preferences & Quick-Add Drugs"
                  isOpen={openDoctorPrefs}
                  onToggle={() => setOpenDoctorPrefs((o) => !o)}
                  darkMode={darkMode}
                >
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium opacity-75">
                          Default BP Mode
                        </label>
                        <select
                          value={activeDoctor.defaultBpMode}
                          onChange={(e) =>
                            updateActiveDoctor({
                              defaultBpMode: e.target.value as BpMode,
                            })
                          }
                          className={`${inputClass} w-full`}
                        >
                          <option value="oscillometric">Oscillometric</option>
                          <option value="doppler">Doppler (Sys Only)</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium opacity-75">
                          Default Columns
                        </label>
                        <select
                          value={activeDoctor.defaultColumnsPreset}
                          onChange={(e) => {
                            const preset = e.target.value as MonitoringPreset;
                            updateActiveDoctor({
                              defaultColumnsPreset: preset,
                              defaultColumns:
                                preset === "simple"
                                  ? { ...SIMPLE_COLUMNS }
                                  : { ...FULL_COLUMNS },
                            });
                          }}
                          className={`${inputClass} w-full`}
                        >
                          <option value="full">Full Multiparameter</option>
                          <option value="simple">Simple Monitor</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium opacity-75">
                          Default Fluid Rate (mL/kg/hr)
                        </label>
                        <NumericInput
                          value={activeDoctor.defaultFluidRateMlPerKgHr}
                          onChange={(v) =>
                            updateActiveDoctor({
                              defaultFluidRateMlPerKgHr: v ?? 5,
                            })
                          }
                          className={`${inputClass} w-full`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium opacity-75">
                        Sheet Notes (Printed on Anesthesia Record)
                      </label>
                      <input
                        type="text"
                        value={activeDoctor.sheetNotes}
                        onChange={(e) =>
                          updateActiveDoctor({ sheetNotes: e.target.value })
                        }
                        className={`${inputClass} w-full`}
                      />
                    </div>

                    <div>
                      <div className="mb-1.5 text-xs font-bold uppercase opacity-70">
                        Quick-Add Drug Chips
                      </div>
                      <div className="space-y-1.5">
                        {activeDoctor.quickDrugPresets.map((p, idx) => (
                          <div
                            key={idx}
                            className="flex flex-wrap items-center gap-2"
                          >
                            <select
                              value={p.shelfDrugId}
                              onChange={(e) => {
                                const next = [...activeDoctor.quickDrugPresets];
                                next[idx] = {
                                  ...next[idx],
                                  shelfDrugId: e.target.value,
                                };
                                updateActiveDoctor({ quickDrugPresets: next });
                              }}
                              className={`${inputClass} flex-1`}
                            >
                              {clinic.drugShelf.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.name}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              value={p.label}
                              onChange={(e) => {
                                const next = [...activeDoctor.quickDrugPresets];
                                next[idx] = {
                                  ...next[idx],
                                  label: e.target.value,
                                };
                                updateActiveDoctor({ quickDrugPresets: next });
                              }}
                              className={`${inputClass} w-36`}
                            />
                            <NumericInput
                              value={p.doseMgPerKg}
                              onChange={(v) => {
                                const next = [...activeDoctor.quickDrugPresets];
                                next[idx] = {
                                  ...next[idx],
                                  doseMgPerKg: v ?? 0,
                                };
                                updateActiveDoctor({ quickDrugPresets: next });
                              }}
                              className={`${inputClass} w-20`}
                            />
                            <select
                              value={p.route}
                              onChange={(e) => {
                                const next = [...activeDoctor.quickDrugPresets];
                                next[idx] = {
                                  ...next[idx],
                                  route: e.target.value as DrugRoute,
                                };
                                updateActiveDoctor({ quickDrugPresets: next });
                              }}
                              className={`${inputClass} w-20`}
                            >
                              {(["IV", "IM", "SQ", "CRI", "Local Block"] as DrugRoute[]).map(
                                (r) => (
                                  <option key={r} value={r}>
                                    {r}
                                  </option>
                                )
                              )}
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                const next = activeDoctor.quickDrugPresets.filter(
                                  (_, i) => i !== idx
                                );
                                updateActiveDoctor({ quickDrugPresets: next });
                              }}
                              className="h-9 w-9 rounded-lg text-rose-500 hover:bg-rose-500/10"
                            >
                              <Trash2 className="mx-auto h-4 w-4" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveDoctor({
                              quickDrugPresets: [
                                ...activeDoctor.quickDrugPresets,
                                {
                                  shelfDrugId: clinic.drugShelf[0]?.id ?? "propofol",
                                  label: "New Preset",
                                  doseMgPerKg: 1,
                                  route: "IV",
                                },
                              ],
                            })
                          }
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-dashed border-slate-400 px-3 text-xs font-semibold"
                        >
                          <Plus className="h-3.5 w-3.5" /> Add Quick-Add Chip
                        </button>
                      </div>
                    </div>
                  </div>
                </CollapsibleSection>
              </div>
            )}
          </div>

          {/* TIER 2: CLINIC ADMIN PIN */}
          <div
            className={`rounded-xl border p-3.5 ${
              darkMode
                ? "border-slate-800 bg-slate-900"
                : "border-slate-200 bg-white"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-teal-500" />
                <div>
                  <h3 className="text-sm font-bold">
                    Clinic Admin Settings (Shared Shelf, Thresholds, Roster)
                  </h3>
                  <p className="text-xs opacity-70">
                    Starter Admin PIN: 1234
                  </p>
                </div>
              </div>

              {!adminUnlocked ? (
                <div className="flex items-center gap-2">
                  <input
                    type="password"
                    value={adminPinInput}
                    onChange={(e) => setAdminPinInput(e.target.value)}
                    placeholder="Admin PIN"
                    className={`${inputClass} w-28`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (verifyAdminPin(adminPinInput, clinic)) {
                        setAdminUnlocked(true);
                        setPinError("");
                      } else {
                        setPinError("Incorrect Clinic Admin PIN.");
                      }
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-teal-600 px-3 text-xs font-bold text-white hover:bg-teal-700"
                  >
                    <Lock className="h-3.5 w-3.5" /> Unlock Admin
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAdminUnlocked(false);
                    setAdminPinInput("");
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 text-xs font-bold text-emerald-700 dark:text-emerald-300"
                >
                  <Unlock className="h-3.5 w-3.5" /> Admin Unlocked (Lock)
                </button>
              )}
            </div>

            {adminUnlocked && (
              <div className="mt-3 space-y-3">
                {/* General Clinic Defaults */}
                <CollapsibleSection
                  title="Hospital Branding & Station Defaults"
                  icon={<Building2 className="h-4 w-4 text-teal-500" />}
                  isOpen={openClinicGeneral}
                  onToggle={() => setOpenClinicGeneral((o) => !o)}
                  darkMode={darkMode}
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium opacity-75">
                        Hospital Name
                      </label>
                      <input
                        type="text"
                        value={clinic.hospitalName}
                        onChange={(e) =>
                          onUpdateClinic({
                            ...clinic,
                            hospitalName: e.target.value,
                          })
                        }
                        className={`${inputClass} w-full`}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium opacity-75">
                        Hospital Phone
                      </label>
                      <input
                        type="text"
                        value={clinic.hospitalPhone}
                        onChange={(e) =>
                          onUpdateClinic({
                            ...clinic,
                            hospitalPhone: e.target.value,
                          })
                        }
                        className={`${inputClass} w-full`}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium opacity-75">
                        Default Temp Unit
                      </label>
                      <select
                        value={clinic.defaultTempUnit}
                        onChange={(e) =>
                          onUpdateClinic({
                            ...clinic,
                            defaultTempUnit: e.target.value as TempUnit,
                          })
                        }
                        className={`${inputClass} w-full`}
                      >
                        <option value="F">°F (Fahrenheit)</option>
                        <option value="C">°C (Celsius)</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium opacity-75">
                        Default Gas Agent
                      </label>
                      <select
                        value={clinic.defaultGasAgent}
                        onChange={(e) =>
                          onUpdateClinic({
                            ...clinic,
                            defaultGasAgent: e.target.value as GasAgent,
                          })
                        }
                        className={`${inputClass} w-full`}
                      >
                        <option value="Isoflurane">Isoflurane</option>
                        <option value="Sevoflurane">Sevoflurane</option>
                        <option value="TIVA">TIVA</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium opacity-75">
                        Default Timer Interval
                      </label>
                      <select
                        value={clinic.defaultTimerMinutes}
                        onChange={(e) =>
                          onUpdateClinic({
                            ...clinic,
                            defaultTimerMinutes: Number(e.target.value) as
                              | 1
                              | 3
                              | 5
                              | 10
                              | 15,
                          })
                        }
                        className={`${inputClass} w-full`}
                      >
                        <option value={3}>3 minutes</option>
                        <option value={5}>5 minutes</option>
                        <option value={10}>10 minutes</option>
                      </select>
                    </div>
                    <div className="flex flex-col justify-end gap-2">
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={clinic.chimeEnabled}
                          onChange={(e) =>
                            onUpdateClinic({
                              ...clinic,
                              chimeEnabled: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-teal-600"
                        />
                        Gentle Chime Sound ON
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={clinic.showDoctorPickerOnStartup}
                          onChange={(e) =>
                            onUpdateClinic({
                              ...clinic,
                              showDoctorPickerOnStartup: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-teal-600"
                        />
                        Show Doctor Picker on Startup
                      </label>
                    </div>
                  </div>
                </CollapsibleSection>

                {/* Shared Clinic Drug Shelf */}
                <CollapsibleSection
                  title={`Shared Clinic Drug Shelf (${clinic.drugShelf.length} Vials)`}
                  isOpen={openShelf}
                  onToggle={() => setOpenShelf((o) => !o)}
                  darkMode={darkMode}
                >
                  <div className="space-y-2">
                    {clinic.drugShelf.map((item, idx) => (
                      <div
                        key={item.id}
                        className="grid grid-cols-12 items-center gap-2 text-xs"
                      >
                        <div className="col-span-5 font-semibold">
                          {item.name}
                        </div>
                        <div className="col-span-3">
                          <NumericInput
                            value={item.concentrationMgPerMl}
                            onChange={(val) => {
                              if (val === null) return;
                              const next = [...clinic.drugShelf];
                              next[idx] = {
                                ...next[idx],
                                concentrationMgPerMl: val,
                              };
                              onUpdateClinic({ ...clinic, drugShelf: next });
                            }}
                            className={`${inputClass} w-full`}
                            ariaLabel={`${item.name} concentration`}
                          />
                        </div>
                        <div className="col-span-2 opacity-75">
                          {item.unitLabel}
                        </div>
                        <div className="col-span-2 text-right uppercase opacity-60">
                          {item.category}
                        </div>
                      </div>
                    ))}
                  </div>
                </CollapsibleSection>

                {/* Custom Pre-Op Checklist Editor */}
                <CollapsibleSection
                  title="Custom Pre-Op Checklist Items"
                  isOpen={openChecklist}
                  onToggle={() => setOpenChecklist((o) => !o)}
                  darkMode={darkMode}
                >
                  <div className="space-y-2">
                    {clinic.checklistTemplate.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-800"
                      >
                        <span className="font-medium">
                          {item.label}{" "}
                          {item.isCriticalSafety && (
                            <span className="ml-1 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                              PROTECTED
                            </span>
                          )}
                        </span>
                        {!item.isCriticalSafety && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateClinic({
                                ...clinic,
                                checklistTemplate: clinic.checklistTemplate.filter(
                                  (c) => c.id !== item.id
                                ),
                              })
                            }
                            className="text-rose-500 hover:underline"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={newChecklistLabel}
                        onChange={(e) => setNewChecklistLabel(e.target.value)}
                        placeholder="Add custom safety check..."
                        className={`${inputClass} flex-1`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newChecklistLabel.trim()) return;
                          onUpdateClinic({
                            ...clinic,
                            checklistTemplate: [
                              ...clinic.checklistTemplate,
                              {
                                id: `custom-${Date.now()}`,
                                label: newChecklistLabel.trim(),
                              },
                            ],
                          });
                          setNewChecklistLabel("");
                        }}
                        className="min-h-[40px] rounded-lg bg-teal-600 px-3 text-xs font-bold text-white"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </CollapsibleSection>

                {/* Species Alert Thresholds */}
                <CollapsibleSection
                  title="Species & Size Alert Thresholds"
                  isOpen={openThresholds}
                  onToggle={() => setOpenThresholds((o) => !o)}
                  darkMode={darkMode}
                >
                  <div className="space-y-3 text-xs">
                    {(
                      [
                        ["canineSmall", "Canine (< 15 kg)"],
                        ["canineLarge", "Canine (>= 15 kg)"],
                        ["feline", "Feline"],
                      ] as const
                    ).map(([group, label]) => (
                      <div
                        key={group}
                        className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-800"
                      >
                        <div className="mb-2 font-bold">{label}</div>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <div>
                            <span className="opacity-70">HR Low Red</span>
                            <NumericInput
                              value={clinic.thresholds[group].hrLowRed}
                              onChange={(v) =>
                                updateThresholdGroup(group, "hrLowRed", v)
                              }
                              className={`${inputClass} w-full`}
                            />
                          </div>
                          <div>
                            <span className="opacity-70">HR High Red</span>
                            <NumericInput
                              value={clinic.thresholds[group].hrHighRed}
                              onChange={(v) =>
                                updateThresholdGroup(group, "hrHighRed", v)
                              }
                              className={`${inputClass} w-full`}
                            />
                          </div>
                          <div>
                            <span className="opacity-70">MAP Low Red</span>
                            <NumericInput
                              value={clinic.thresholds[group].mapLowRed}
                              onChange={(v) =>
                                updateThresholdGroup(group, "mapLowRed", v)
                              }
                              className={`${inputClass} w-full`}
                            />
                          </div>
                          <div>
                            <span className="opacity-70">Temp Low Red (°F)</span>
                            <NumericInput
                              value={clinic.thresholds[group].tempLowRedF}
                              onChange={(v) =>
                                updateThresholdGroup(group, "tempLowRedF", v)
                              }
                              className={`${inputClass} w-full`}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CollapsibleSection>

                {/* Doctor Roster Management */}
                <CollapsibleSection
                  title={`Doctor Roster (${doctors.length})`}
                  isOpen={openRoster}
                  onToggle={() => setOpenRoster((o) => !o)}
                  darkMode={darkMode}
                >
                  <div className="space-y-2">
                    {doctors.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-800"
                      >
                        <div>
                          <span className="font-bold">{doc.name}</span> · PIN:{" "}
                          <span className="font-mono">{doc.pin}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const clone: DoctorProfile = {
                                ...doc,
                                id: `dr-${Date.now()}`,
                                name: `${doc.name} (Clone)`,
                              };
                              onUpdateDoctors([...doctors, clone]);
                            }}
                            className="rounded border border-slate-300 px-2 py-1 hover:bg-slate-500/10 dark:border-slate-700"
                          >
                            Clone
                          </button>
                          {doctors.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateDoctors(
                                  doctors.filter((d) => d.id !== doc.id)
                                )
                              }
                              className="text-rose-500 hover:underline"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <input
                        type="text"
                        value={newDocName}
                        onChange={(e) => setNewDocName(e.target.value)}
                        placeholder="Dr. New Veterinarian, DVM"
                        className={`${inputClass} flex-1`}
                      />
                      <input
                        type="text"
                        value={newDocPin}
                        onChange={(e) => setNewDocPin(e.target.value)}
                        placeholder="PIN"
                        className={`${inputClass} w-20`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newDocName.trim()) return;
                          const created: DoctorProfile = {
                            ...doctors[0],
                            id: `dr-${Date.now()}`,
                            name: newDocName.trim(),
                            pin: newDocPin.trim() || "1111",
                          };
                          onUpdateDoctors([...doctors, created]);
                          setNewDocName("");
                        }}
                        className="min-h-[40px] rounded-lg bg-teal-600 px-3 text-xs font-bold text-white"
                      >
                        Add Doctor
                      </button>
                    </div>
                  </div>
                </CollapsibleSection>
              </div>
            )}
          </div>

          {/* Portable JSON Backup & Sync */}
          <CollapsibleSection
            title="Portable JSON Backup & Multi-iPad Sync"
            isOpen={openBackup}
            onToggle={() => setOpenBackup((o) => !o)}
            darkMode={darkMode}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() =>
                  downloadJson(
                    `vetanesthesia-clinic-${new Date().toISOString().slice(0, 10)}.json`,
                    exportFullClinicJson(clinic, doctors, archivedCases)
                  )
                }
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-teal-600 px-3 text-xs font-bold text-white hover:bg-teal-700"
              >
                <Download className="h-4 w-4" />
                Export Full Clinic JSON
              </button>

              <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 text-xs font-bold hover:bg-slate-500/10 dark:border-slate-700">
                <Upload className="h-4 w-4" />
                Import Full Clinic JSON
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleImportClinicFile}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() =>
                  downloadJson(
                    `vetanesthesia-${activeDoctor.id}.json`,
                    exportSingleDoctorJson(activeDoctor)
                  )
                }
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-sky-600 px-3 text-xs font-bold text-white hover:bg-sky-700"
              >
                <Download className="h-4 w-4" />
                Export Active Doctor JSON
              </button>

              <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 text-xs font-bold hover:bg-slate-500/10 dark:border-slate-700">
                <Upload className="h-4 w-4" />
                Import Doctor JSON
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleImportDoctorFile}
                  className="hidden"
                />
              </label>
            </div>
          </CollapsibleSection>
        </div>
      </div>
    </div>
  );
}
