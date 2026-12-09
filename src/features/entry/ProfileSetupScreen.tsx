import React, { useState } from "react";
import type {
  AppTheme,
  DailyTargetMinutes,
  FunctionalRank,
  StudyFocusTopic,
  UserProfile,
  WorkUnitLevel,
} from "../../../schemas/types";
import { RANK_LABELS } from "../../core/evaluator";
import {
  DAILY_TARGET_OPTIONS,
  FOCUS_TOPIC_OPTIONS,
  getWorkUnitLabel,
  normalizeFocusTopics,
  RANK_DESCRIPTIONS,
  resolveEffectiveTheme,
  WORK_UNIT_OPTIONS,
} from "../../core/profile-config";
import { IconCheck, IconMoon, IconSun } from "../../components/Icons";

export interface ProfileSetupDraft {
  displayName: string;
  workUnitLevel: WorkUnitLevel;
  currentRank: FunctionalRank;
  focusTopics: StudyFocusTopic[];
  dailyTargetMinutes: DailyTargetMinutes;
  theme: AppTheme;
}

interface ProfileSetupScreenProps {
  mode: "onboarding" | "edit";
  profile: UserProfile;
  onSave: (draft: ProfileSetupDraft) => Promise<void> | void;
  onPreviewTheme: (theme: AppTheme) => void;
  onSkipOrCancel: () => void;
}

const RANKS: FunctionalRank[] = [
  "ahli_pertama",
  "ahli_muda",
  "ahli_madya",
  "ahli_utama",
];

export const ProfileSetupScreen: React.FC<ProfileSetupScreenProps> = ({
  mode,
  profile,
  onSave,
  onPreviewTheme,
  onSkipOrCancel,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [displayName, setDisplayName] = useState<string>(() =>
    mode === "onboarding" && profile.displayName === "PKPP Bawaslu"
      ? ""
      : profile.displayName
  );
  const [workUnitLevel, setWorkUnitLevel] = useState<WorkUnitLevel>(
    profile.workUnitLevel ?? "kab_kota"
  );
  const [currentRank, setCurrentRank] = useState<FunctionalRank>(profile.currentRank);
  const [focusTopics, setFocusTopics] = useState<StudyFocusTopic[]>(() =>
    normalizeFocusTopics(profile.focusTopics)
  );
  const [dailyTargetMinutes, setDailyTargetMinutes] = useState<DailyTargetMinutes>(
    profile.dailyTargetMinutes ?? 10
  );
  const [theme, setTheme] = useState<AppTheme>(() =>
    resolveEffectiveTheme(profile.preferences)
  );
  const [saving, setSaving] = useState(false);

  const toggleFocusTopic = (topicId: StudyFocusTopic) => {
    if (topicId === "semua_inti") {
      setFocusTopics(["semua_inti"]);
      return;
    }
    setFocusTopics((prev) => {
      const withoutAll = prev.filter((t) => t !== "semua_inti");
      const exists = withoutAll.includes(topicId);
      const next = exists
        ? withoutAll.filter((t) => t !== topicId)
        : [...withoutAll, topicId];
      return next.length > 0 ? next : ["semua_inti"];
    });
  };

  const handleSelectTheme = (nextTheme: AppTheme) => {
    setTheme(nextTheme);
    onPreviewTheme(nextTheme);
  };

  const handleSubmit = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await onSave({
        displayName: displayName.trim() || "PKPP Bawaslu",
        workUnitLevel,
        currentRank,
        focusTopics: normalizeFocusTopics(focusTopics),
        dailyTargetMinutes,
        theme,
      });
    } finally {
      setSaving(false);
    }
  };

  const themeLabel = theme === "malam" ? "Tema Malam" : "Tema Kertas";

  return (
    <div className="min-h-dvh flex flex-col">
      <main
        className="flex-1 w-full max-w-xl mx-auto px-5 pt-5 flex flex-col gap-6"
        style={{ paddingBottom: "calc(128px + env(safe-area-inset-bottom))" }}
      >
        {/* 1. Compact Editorial Header + 2-Step Indicator */}
        <header className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="./icon-192.png"
                alt="Logo Kawal PKPP"
                className="w-9 h-9 rounded-[8px] border object-contain shrink-0"
                style={{ borderColor: "var(--border-hairline)" }}
              />
              <span
                className="font-mono-code text-[11px] uppercase tracking-[0.5px] truncate"
                style={{ color: "var(--text-muted)" }}
              >
                PROFIL PENGGUNA · LOKAL DI PERANGKAT
              </span>
            </div>
            <span
              className="font-mono-code text-[12px] tabular-nums shrink-0"
              style={{ color: "var(--text-muted)" }}
            >
              {step} / 2
            </span>
          </div>

          {/* 2-Step Progress Segments */}
          <div
            className="grid grid-cols-2 gap-1.5"
            role="tablist"
            aria-label="Tahapan profil"
          >
            <button
              type="button"
              role="tab"
              aria-selected={step === 1}
              aria-label="Langkah 1: Identitas dan Jenjang"
              onClick={() => setStep(1)}
              className="h-2 rounded-full cursor-pointer transition-colors"
              style={{
                backgroundColor:
                  step === 1 ? "var(--accent-brass)" : "var(--bg-subtle)",
              }}
            />
            <button
              type="button"
              role="tab"
              aria-selected={step === 2}
              aria-label="Langkah 2: Fokus dan Ritme"
              onClick={() => setStep(2)}
              className="h-2 rounded-full cursor-pointer transition-colors"
              style={{
                backgroundColor:
                  step === 2 ? "var(--accent-brass)" : "var(--bg-subtle)",
              }}
            />
          </div>

          <h1
            className="font-headline text-[24px] leading-[31px] font-semibold m-0"
            style={{ color: "var(--text-primary)" }}
          >
            Sesuaikan Ruang Belajar Anda
          </h1>

          <p className="text-[13px] leading-[19px] m-0" style={{ color: "var(--text-muted)" }}>
            Profil disimpan offline di perangkat tanpa perlu akun atau login.
          </p>
        </header>

        {/* STEP 1 PANEL: Identitas & Jenjang Jabatan */}
        {step === 1 && (
          <div className="flex flex-col gap-6">
            {/* Section 1 — Identitas & Satuan Kerja */}
            <section
              aria-label="Identitas dan Satuan Kerja"
              className="rounded-[6px] border p-4 flex flex-col gap-4"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-hairline)",
              }}
            >
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="nama-sapaan"
                  className="text-[11px] font-semibold uppercase tracking-[0.8px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  NAMA SAPAAN
                </label>
                <input
                  id="nama-sapaan"
                  type="text"
                  maxLength={48}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Contoh: Ilham Poetra"
                  className="w-full min-h-[44px] px-3 py-2 rounded-[4px] border text-[15px]"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-hairline)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <span
                  className="text-[11px] font-semibold uppercase tracking-[0.8px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  TINGKAT SATUAN KERJA
                </span>
                <div
                  className="grid grid-cols-3 gap-2"
                  role="radiogroup"
                  aria-label="Tingkat satuan kerja"
                >
                  {WORK_UNIT_OPTIONS.map((opt) => {
                    const selected = workUnitLevel === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setWorkUnitLevel(opt.id)}
                        className="min-h-[44px] px-2 py-2 rounded-[4px] border text-[13px] font-medium text-center cursor-pointer transition-colors"
                        style={{
                          backgroundColor: selected
                            ? "var(--action-primary-bg)"
                            : "var(--bg-surface)",
                          borderColor: selected
                            ? "var(--action-primary-bg)"
                            : "var(--border-hairline)",
                          color: selected
                            ? "var(--action-primary-text)"
                            : "var(--text-primary)",
                        }}
                      >
                        {opt.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Section 2 — Jenjang Jabatan PKPP Saat Ini */}
            <section
              aria-label="Jenjang Jabatan PKPP Saat Ini"
              className="flex flex-col gap-2.5"
            >
              <span
                className="text-[11px] font-semibold uppercase tracking-[0.8px]"
                style={{ color: "var(--text-muted)" }}
              >
                JENJANG SAAT INI (PERMENPAN-RB 10/2026)
              </span>

              <div
                className="grid grid-cols-2 gap-2.5 items-stretch"
                role="radiogroup"
                aria-label="Jenjang jabatan PKPP"
              >
                {RANKS.map((rank) => {
                  const selected = currentRank === rank;
                  return (
                    <button
                      key={rank}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setCurrentRank(rank)}
                      className="h-full min-h-[72px] p-3 rounded-[6px] border text-left flex flex-col justify-between gap-1 cursor-pointer transition-colors"
                      style={{
                        borderWidth: selected ? "1.5px" : "1px",
                        borderColor: selected
                          ? "var(--accent-brass)"
                          : "var(--border-hairline)",
                        backgroundColor: selected
                          ? "var(--accent-brass-bg)"
                          : "var(--bg-surface)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="text-[14px] font-semibold"
                          style={{
                            color: selected
                              ? "var(--accent-brass-text)"
                              : "var(--text-primary)",
                          }}
                        >
                          {RANK_LABELS[rank]}
                        </span>
                        {selected && (
                          <span style={{ color: "var(--accent-brass-text)" }}>
                            <IconCheck className="w-4 h-4" />
                          </span>
                        )}
                      </div>
                      <span
                        className="text-[12px] leading-[17px]"
                        style={{
                          color: selected
                            ? "var(--accent-brass-text)"
                            : "var(--text-muted)",
                        }}
                      >
                        {RANK_DESCRIPTIONS[rank]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* STEP 2 PANEL: Fokus Materi Prioritas & Ritme Harian */}
        {step === 2 && (
          <div className="flex flex-col gap-6">
            {/* Section 3 — Fokus Materi Prioritas */}
            <section
              aria-label="Prioritas Fokus Belajar"
              className="flex flex-col gap-2.5"
            >
              <div className="flex flex-col gap-0.5">
                <span
                  className="text-[11px] font-semibold uppercase tracking-[0.8px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  PRIORITAS FOKUS BELAJAR
                </span>
                <span className="text-[13px]" style={{ color: "var(--text-muted)" }}>
                  Mengatur urutan saran di tab Hari Ini
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {FOCUS_TOPIC_OPTIONS.map((topic) => {
                  const pressed = focusTopics.includes(topic.id);
                  const isAllOption = topic.id === "semua_inti";
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      aria-pressed={pressed}
                      onClick={() => toggleFocusTopic(topic.id)}
                      className="inline-flex items-center min-h-[40px] px-3 py-1.5 rounded-[4px] border text-[13px] font-medium cursor-pointer transition-colors"
                      style={{
                        borderColor: pressed
                          ? isAllOption
                            ? "var(--action-primary-bg)"
                            : "var(--accent-brass)"
                          : "var(--border-hairline)",
                        backgroundColor: pressed
                          ? isAllOption
                            ? "var(--action-primary-bg)"
                            : "var(--accent-brass-bg)"
                          : "var(--bg-surface)",
                        color: pressed
                          ? isAllOption
                            ? "var(--action-primary-text)"
                            : "var(--accent-brass-text)"
                          : "var(--text-primary)",
                      }}
                    >
                      {topic.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Section 4 — Ritme Harian & Tema Baca */}
            <section
              aria-label="Ritme Harian dan Tema Baca"
              className="rounded-[6px] border p-4 flex flex-col gap-4"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-hairline)",
              }}
            >
              <div className="flex flex-col gap-2">
                <span
                  className="text-[11px] font-semibold uppercase tracking-[0.8px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  TARGET HARIAN
                </span>
                <div
                  className="grid grid-cols-3 gap-2 items-stretch"
                  role="radiogroup"
                  aria-label="Target durasi harian"
                >
                  {DAILY_TARGET_OPTIONS.map((opt) => {
                    const selected = dailyTargetMinutes === opt.minutes;
                    return (
                      <button
                        key={opt.minutes}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setDailyTargetMinutes(opt.minutes)}
                        className="h-full p-2.5 rounded-[4px] border text-left flex flex-col gap-0.5 cursor-pointer transition-colors"
                        style={{
                          borderColor: selected
                            ? "var(--accent-brass)"
                            : "var(--border-hairline)",
                          backgroundColor: selected
                            ? "var(--accent-brass-bg)"
                            : "var(--bg-canvas)",
                        }}
                      >
                        <span
                          className="font-mono-code text-[15px] font-semibold tabular-nums"
                          style={{
                            color: selected
                              ? "var(--accent-brass-text)"
                              : "var(--text-primary)",
                          }}
                        >
                          {opt.minutes} mnt
                        </span>
                        <span
                          className="text-[12px]"
                          style={{
                            color: selected
                              ? "var(--accent-brass-text)"
                              : "var(--text-muted)",
                          }}
                        >
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <hr
                className="border-0 border-t m-0"
                style={{ borderColor: "var(--border-hairline)" }}
              />

              <div className="flex flex-col gap-2">
                <span
                  className="text-[11px] font-semibold uppercase tracking-[0.8px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  TEMA BACA
                </span>
                <div
                  className="grid grid-cols-2 gap-2 items-stretch"
                  role="radiogroup"
                  aria-label="Pilih tema baca"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={theme === "kertas"}
                    onClick={() => handleSelectTheme("kertas")}
                    className="h-full min-h-[48px] px-3.5 py-2.5 rounded-[4px] border flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    style={{
                      backgroundColor: "#F7F3EB",
                      color: "#1B2230",
                      borderWidth: theme === "kertas" ? "1.5px" : "1px",
                      borderColor:
                        theme === "kertas"
                          ? "var(--accent-brass)"
                          : "var(--border-hairline)",
                    }}
                  >
                    <span className="flex items-center gap-2">
                      <IconSun className="w-4 h-4 shrink-0" />
                      <span className="text-[14px] font-medium">Kertas</span>
                    </span>
                    {theme === "kertas" && (
                      <span style={{ color: "#7A5616" }}>
                        <IconCheck className="w-4 h-4 shrink-0" />
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={theme === "malam"}
                    onClick={() => handleSelectTheme("malam")}
                    className="h-full min-h-[48px] px-3.5 py-2.5 rounded-[4px] border flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    style={{
                      backgroundColor: "#121721",
                      color: "#ECE7DC",
                      borderWidth: theme === "malam" ? "1.5px" : "1px",
                      borderColor:
                        theme === "malam"
                          ? "var(--accent-brass)"
                          : "var(--border-hairline)",
                    }}
                  >
                    <span className="flex items-center gap-2">
                      <IconMoon className="w-4 h-4 shrink-0" />
                      <span className="text-[14px] font-medium">Malam</span>
                    </span>
                    {theme === "malam" && (
                      <span style={{ color: "#C4A052" }}>
                        <IconCheck className="w-4 h-4 shrink-0" />
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Sticky Bottom Confirmation Bar */}
      <footer
        className="mobile-sticky-footer fixed bottom-0 inset-x-0 z-20 border-t"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-hairline)",
          paddingBottom: "calc(12px + env(safe-area-inset-bottom))",
        }}
      >
        <div className="w-full max-w-xl mx-auto px-5 pt-2.5 flex flex-col gap-2">
          <span
            className="font-mono-code text-[11px] text-center tabular-nums"
            style={{ color: "var(--text-muted)" }}
          >
            {RANK_LABELS[currentRank]} · {getWorkUnitLabel(workUnitLevel, "short")} ·{" "}
            {dailyTargetMinutes} mnt/hari · {themeLabel}
          </span>

          <div className="flex items-center gap-2.5">
            {step === 1 ? (
              <>
                <button
                  type="button"
                  onClick={onSkipOrCancel}
                  className="inline-flex items-center justify-center min-h-[48px] px-4 py-2 rounded-[6px] text-[14px] font-medium cursor-pointer"
                  style={{ color: "var(--text-muted)" }}
                >
                  {mode === "onboarding" ? "Lewati" : "Batal"}
                </button>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="flex-1 inline-flex items-center justify-center min-h-[48px] px-5 py-2.5 rounded-[6px] text-[15px] font-medium cursor-pointer transition-colors"
                  style={{
                    backgroundColor: "var(--action-primary-bg)",
                    color: "var(--action-primary-text)",
                  }}
                >
                  Lanjut
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center justify-center min-h-[48px] px-4 py-2 rounded-[6px] text-[14px] font-medium cursor-pointer"
                  style={{ color: "var(--text-muted)" }}
                >
                  Kembali
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSubmit()}
                  className="flex-1 inline-flex items-center justify-center min-h-[48px] px-5 py-2.5 rounded-[6px] text-[15px] font-medium cursor-pointer transition-colors disabled:opacity-65"
                  style={{
                    backgroundColor: "var(--action-primary-bg)",
                    color: "var(--action-primary-text)",
                  }}
                >
                  {saving
                    ? "Menyimpan..."
                    : mode === "onboarding"
                    ? "Simpan & Mulai"
                    : "Simpan"}
                </button>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};
