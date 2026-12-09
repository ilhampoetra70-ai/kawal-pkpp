import React from "react";
import type {
  AppTheme,
  LastStudySession,
  ThreeBarProgressView,
  UserProfile,
} from "../../../schemas/types";
import { RANK_LABELS } from "../../core/evaluator";
import {
  getFocusSummaryLabel,
  getWorkUnitLabel,
  resolveEffectiveTheme,
} from "../../core/profile-config";
import {
  IconBook,
  IconBriefcase,
  IconCards,
  IconChevronRight,
  IconDossierSeal,
  IconQuizCheck,
  IconShieldCheck,
} from "../../components/Icons";

interface WelcomeScreenProps {
  profile: UserProfile;
  progressView: ThreeBarProgressView;
  appVersion: string;
  lastSession?: LastStudySession | null;
  onEnterApp: () => void;
  onResumeLastSession?: (session: LastStudySession) => void;
  onEditProfile: () => void;
  onStartDiagnostic: () => void;
  onSelectTheme: (theme: AppTheme) => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  profile,
  progressView,
  appVersion,
  lastSession,
  onEnterApp,
  onResumeLastSession,
  onEditProfile,
  onStartDiagnostic,
  onSelectTheme,
}) => {
  const effectiveTheme = resolveEffectiveTheme(profile.preferences);
  const dailyTarget = profile.dailyTargetMinutes ?? 10;
  const { rankGate, retentionBar } = progressView;
  const nextRankLabel = rankGate.nextRank
    ? `Menuju ${RANK_LABELS[rankGate.nextRank]}`
    : "Jenjang Tertinggi";

  return (
    <div
      className="min-h-dvh flex flex-col justify-between w-full max-w-xl mx-auto px-5 pt-4 gap-6"
      style={{ paddingBottom: "calc(24px + env(safe-area-inset-bottom))" }}
    >
      <div className="flex flex-col gap-6">
        {/* 1. Minimal Top Bar */}
        <header className="flex items-center justify-between gap-3 pt-1">
          <span
            className="inline-flex items-center gap-2 font-mono-code text-[11px] uppercase tracking-[0.6px]"
            style={{ color: "var(--text-subtle)" }}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: "var(--status-success)" }}
              aria-hidden="true"
            />
            SIAP TANPA INTERNET
          </span>

          <span
            className="font-mono-code text-[11px] tabular-nums"
            style={{ color: "var(--text-muted)" }}
          >
            v{appVersion}
          </span>
        </header>

        {/* 2. Centered Brand Header */}
        <section
          aria-label="Identitas aplikasi"
          className="flex flex-col items-center text-center gap-2 pt-2"
        >
          <img
            src="./icon-192.png"
            alt="Logo Kawal PKPP"
            className="w-14 h-14 rounded-[10px] border object-contain"
            style={{ borderColor: "var(--border-hairline)" }}
          />
          <h1
            className="font-headline text-[28px] leading-[34px] font-semibold m-0 mt-1"
            style={{ color: "var(--text-primary)" }}
          >
            Kawal PKPP
          </h1>
          <p
            className="text-[14px] leading-[21px] max-w-xs m-0"
            style={{ color: "var(--text-muted)" }}
          >
            {dailyTarget} menit sehari untuk menjaga penguasaan materi pengawasan pemilu.
          </p>
        </section>

        {/* 3. Single Unified Dossier & Readiness Card */}
        <section
          aria-label="Ringkasan akun lokal dan kesiapan"
          className="rounded-[6px] border border-l-[3px] p-4 flex flex-col gap-4"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-hairline)",
            borderLeftColor: "var(--accent-brass)",
          }}
        >
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 min-w-0">
              <span className="shrink-0" style={{ color: "var(--accent-brass)" }}>
                <IconDossierSeal className="w-10 h-10" />
              </span>
              <div className="flex flex-col gap-0.5 min-w-0">
                <h2
                  className="font-headline text-[19px] leading-[25px] font-semibold m-0 truncate"
                  style={{ color: "var(--text-primary)" }}
                >
                  {profile.displayName}
                </h2>
                <span
                  className="font-mono-code text-[12px] leading-[17px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  {RANK_LABELS[profile.currentRank]} ·{" "}
                  {getWorkUnitLabel(profile.workUnitLevel, "full")}
                </span>
              </div>
            </div>

            <span
              className="inline-flex items-center px-2 py-0.5 rounded-[4px] border text-[11px] font-medium shrink-0"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--border-hairline)",
                color: "var(--text-subtle)",
              }}
            >
              {nextRankLabel}
            </span>
          </div>

          <hr
            className="border-0 border-t m-0"
            style={{ borderColor: "var(--border-hairline)" }}
          />

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[13px] font-medium" style={{ color: "var(--text-muted)" }}>
              Fokus aktif
            </span>
            <span
              className="inline-flex items-center px-2.5 py-1 rounded-[4px] border text-[12px] font-medium"
              style={{
                backgroundColor: "var(--accent-brass-bg)",
                borderColor: "var(--accent-brass)",
                color: "var(--accent-brass-text)",
              }}
            >
              {getFocusSummaryLabel(profile.focusTopics)}
            </span>
          </div>

          {/* Inline 3-Column Metrics Inside the Unified Card */}
          <div
            className="grid grid-cols-3 gap-3 pt-3 border-t"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <div className="flex flex-col gap-0.5">
              <span
                className="font-mono-code text-[16px] font-semibold tabular-nums"
                style={{ color: "var(--text-primary)" }}
              >
                {rankGate.coreDomainsCompleted} / {rankGate.coreDomainsTotal}
              </span>
              <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                Domain
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span
                className="font-mono-code text-[16px] font-semibold tabular-nums"
                style={{ color: "var(--text-primary)" }}
              >
                {profile.streakDays} hari
              </span>
              <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                Runtun
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span
                className="font-mono-code text-[16px] font-semibold tabular-nums"
                style={{ color: "var(--text-primary)" }}
              >
                {retentionBar.cappedTodayCount} kartu
              </span>
              <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                Ulasan
              </span>
            </div>
          </div>

          <div className="pt-0.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onEditProfile}
              className="min-h-[36px] inline-flex items-center text-[13px] font-medium underline underline-offset-4 cursor-pointer"
              style={{
                color: "var(--text-subtle)",
                textDecorationColor: "var(--border-strong)",
              }}
            >
              Sesuaikan profil →
            </button>
            <span
              className="font-mono-code text-[12px] tabular-nums"
              style={{ color: "var(--text-muted)" }}
            >
              {dailyTarget} mnt/hari
            </span>
          </div>
        </section>
      </div>

      {/* 4. Bottom Action Area with Comfort Toggle Beneath Primary CTA */}
      <footer className="flex flex-col items-center gap-3 pt-2">
        <button
          type="button"
          onClick={onEnterApp}
          className="w-full inline-flex items-center justify-center min-h-[48px] px-5 py-3 rounded-[6px] text-[15px] font-medium cursor-pointer transition-colors"
          style={{
            backgroundColor: "var(--action-primary-bg)",
            color: "var(--action-primary-text)",
          }}
        >
          Mulai Belajar Sekarang
        </button>

        {lastSession && onResumeLastSession && (
          <button
            type="button"
            onClick={() => onResumeLastSession(lastSession)}
            className="w-full min-h-[52px] px-3.5 py-2.5 rounded-[6px] border border-l-[3px] flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-hairline)",
              borderLeftColor:
                lastSession.status === "in_progress"
                  ? "var(--accent-brass)"
                  : "var(--border-strong)",
            }}
          >
            <span
              className="w-8 h-8 rounded-[4px] border inline-flex items-center justify-center shrink-0"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--border-hairline)",
                color:
                  lastSession.status === "in_progress"
                    ? "var(--accent-brass-text)"
                    : "var(--text-subtle)",
              }}
            >
              {lastSession.kind === "deep_dive" ? (
                <IconBook className="w-4 h-4" />
              ) : lastSession.kind === "quiz" ? (
                <IconQuizCheck className="w-4 h-4" />
              ) : lastSession.kind === "case" ? (
                <IconBriefcase className="w-4 h-4" />
              ) : lastSession.kind === "module_check" ? (
                <IconShieldCheck className="w-4 h-4" />
              ) : (
                <IconCards className="w-4 h-4" />
              )}
            </span>
            <div className="min-w-0 flex-1 flex flex-col gap-0.5">
              <span
                className="text-[13px] font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                {lastSession.status === "in_progress"
                  ? "Lanjutkan sesi terakhir"
                  : "Buka sesi terakhir"}
              </span>
              <span
                className="text-[12px] truncate"
                style={{ color: "var(--text-muted)" }}
              >
                {lastSession.contextLabel} · {lastSession.title}
              </span>
            </div>
            <span className="shrink-0" style={{ color: "var(--text-muted)" }}>
              <IconChevronRight className="w-4 h-4" />
            </span>
          </button>
        )}

        <div className="w-full flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={onStartDiagnostic}
            className="inline-flex items-center min-h-[44px] text-[13px] font-medium underline underline-offset-4 cursor-pointer"
            style={{
              color: "var(--text-muted)",
              textDecorationColor: "var(--border-strong)",
            }}
          >
            {profile.diagnosticCompleted ? "Ulangi diagnostik" : "Tes diagnostik awal"}
          </button>

          <div
            className="inline-flex rounded-[4px] border p-0.5 gap-0.5"
            style={{
              backgroundColor: "var(--bg-subtle)",
              borderColor: "var(--border-hairline)",
            }}
            role="radiogroup"
            aria-label="Pilih tampilan"
          >
            {(
              [
                { id: "kertas" as const, label: "Kertas" },
                { id: "malam" as const, label: "Malam" },
              ]
            ).map((opt) => {
              const selected = effectiveTheme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onSelectTheme(opt.id)}
                  className="px-2.5 py-1 rounded-[3px] border text-[13px] font-medium cursor-pointer transition-colors"
                  style={{
                    backgroundColor: selected ? "var(--bg-surface)" : "transparent",
                    borderColor: selected ? "var(--border-hairline)" : "transparent",
                    color: selected ? "var(--text-primary)" : "var(--text-muted)",
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </footer>
    </div>
  );
};
