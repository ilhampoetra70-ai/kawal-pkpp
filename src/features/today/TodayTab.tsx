import React from "react";
import type {
  DomainPack,
  RemedialPack,
  ThreeBarProgressView,
  UserDomainMastery,
  UserProfile,
  UserUnitProgress,
} from "../../../schemas/types";
import { RANK_LABELS } from "../../core/evaluator";
import { getPrioritizedDomains, getWorkUnitLabel } from "../../core/profile-config";
import {
  IconAlert,
  IconBook,
  IconBriefcase,
  IconCards,
  IconCompass,
  IconQuizCheck,
  IconRankSeal,
  IconShieldCheck,
} from "../../components/Icons";

interface TodayTabProps {
  profile: UserProfile;
  domains: DomainPack[];
  unitProgressMap: Record<string, UserUnitProgress>;
  domainMasteryMap: Record<string, UserDomainMastery>;
  progressView: ThreeBarProgressView;
  activeRemedialPack?: RemedialPack | null;
  onStartDeepDive: (unitId: string) => void;
  onStartQuiz: (unitId: string) => void;
  onStartCase: (unitId: string) => void;
  onStartModuleCheck: (domainId: string) => void;
  onStartFlashcards: () => void;
  onStartDiagnostic: () => void;
}

type NextAction = "deepDive" | "quiz" | "case" | "moduleCheck";

export const TodayTab: React.FC<TodayTabProps> = ({
  profile,
  domains,
  unitProgressMap,
  domainMasteryMap,
  progressView,
  activeRemedialPack,
  onStartDeepDive,
  onStartQuiz,
  onStartCase,
  onStartModuleCheck,
  onStartFlashcards,
  onStartDiagnostic,
}) => {
  // Pilih 1 fokus utama hari ini berdasarkan prioritas fokus pengguna
  // (Bedah Regulasi -> Kuis Analitis -> Simulasi Kasus -> Cek Tuntas Modul)
  const mainDomains = domains.filter((d) => d.stage !== "pengayaan");
  const focusPool = getPrioritizedDomains(domains, profile.focusTopics);
  let focalDomain = focusPool[0];
  let focalUnit = focusPool[0]?.units[0];
  let nextAction: NextAction = "deepDive";

  outer: for (const d of focusPool) {
    for (const u of d.units) {
      const up = unitProgressMap[u.id];
      if (!up || !up.deepDiveCompleted) {
        focalDomain = d;
        focalUnit = u;
        nextAction = "deepDive";
        break outer;
      }
      if ((up.bestQuizScorePercent ?? 0) < 80) {
        focalDomain = d;
        focalUnit = u;
        nextAction = "quiz";
        break outer;
      }
      if (u.caseScenarios.length > 0 && !up.caseCompletedWithoutError) {
        focalDomain = d;
        focalUnit = u;
        nextAction = "case";
        break outer;
      }
    }
    const dm = domainMasteryMap[d.id];
    if (!dm || dm.status !== "tuntas") {
      focalDomain = d;
      focalUnit = d.units[0];
      nextAction = "moduleCheck";
      break outer;
    }
  }

  const filledDots =
    profile.streakDays === 0 ? 0 : Math.min(7, profile.streakDays % 7 || 7);
  const dueCards = progressView.retentionBar.cappedTodayCount;
  const weakest = progressView.domainBars[0];

  const actionMeta: Record<
    NextAction,
    { eyebrow: string; title: string; subtitle: string; stepNum: number; stepText: string; cta: string }
  > = {
    deepDive: {
      eyebrow: `FOKUS HARI INI · BEDAH REGULASI (${focalDomain?.code ?? ""})`,
      title: focalUnit?.title ?? "",
      subtitle: `Materi mendalam · ${focalUnit?.estimatedMinutes.deepDive ?? 10} menit · Prasyarat Kuis`,
      stepNum: 1,
      stepText: "Langkah 1 dari 4 · Bedah Regulasi",
      cta: "Mulai baca",
    },
    quiz: {
      eyebrow: `FOKUS HARI INI · KUIS ANALITIS (${focalDomain?.code ?? ""})`,
      title: focalUnit?.title ?? "",
      subtitle: `${focalUnit?.quizQuestions.length ?? 3} soal analitis · ${focalUnit?.estimatedMinutes.quiz ?? 4} menit · Tanpa timer`,
      stepNum: 2,
      stepText: "Langkah 2 dari 4 · Kuis Analitis",
      cta: "Mulai kuis",
    },
    case: {
      eyebrow: `FOKUS HARI INI · SIMULASI KASUS (${focalDomain?.code ?? ""})`,
      title: focalUnit?.caseScenarios[0]?.title ?? focalUnit?.title ?? "",
      subtitle: `${focalUnit?.caseScenarios[0]?.caseCode ?? "KASUS"} · Praktik penerapan SOP lapangan`,
      stepNum: 3,
      stepText: "Langkah 3 dari 4 · Simulasi Kasus",
      cta: "Buka kasus",
    },
    moduleCheck: {
      eyebrow: `FOKUS HARI INI · CEK TUNTAS MODUL (${focalDomain?.code ?? ""})`,
      title: focalDomain?.title ?? "",
      subtitle: `${focalDomain?.moduleMasteryCheck.questionIds.length ?? 3} soal terpadu · Target ≥ ${focalDomain?.moduleMasteryCheck.passScorePercent ?? 80}%`,
      stepNum: 4,
      stepText: "Langkah 4 dari 4 · Cek Tuntas Modul",
      cta: "Mulai cek",
    },
  };

  const current = actionMeta[nextAction];
  const modeIconMap: Record<NextAction, React.ReactNode> = {
    deepDive: <IconBook className="w-4 h-4" />,
    quiz: <IconQuizCheck className="w-4 h-4" />,
    case: <IconBriefcase className="w-4 h-4" />,
    moduleCheck: <IconShieldCheck className="w-4 h-4" />,
  };

  const handlePrimaryClick = () => {
    if (!focalUnit || !focalDomain) return;
    if (nextAction === "deepDive") onStartDeepDive(focalUnit.id);
    else if (nextAction === "quiz") onStartQuiz(focalUnit.id);
    else if (nextAction === "case") onStartCase(focalUnit.id);
    else onStartModuleCheck(focalDomain.id);
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Top Bar (single compact line) */}
      <header className="flex items-center justify-between gap-4 pt-2">
        <div className="flex items-center gap-2 min-w-0">
          <span style={{ color: "var(--accent-brass)" }}>
            <IconRankSeal className="w-5 h-5" />
          </span>
          <span className="text-[15px] font-medium truncate" style={{ color: "var(--text-primary)" }}>
            {RANK_LABELS[profile.currentRank]} · {getWorkUnitLabel(profile.workUnitLevel, "short")}
          </span>
        </div>

        <div
          className="flex items-center gap-2.5 shrink-0"
          aria-label={`Rangkaian belajar ${profile.streakDays} hari`}
        >
          <div className="flex items-center gap-1" aria-hidden="true">
            {Array.from({ length: 7 }).map((_, idx) => (
              <span
                key={idx}
                className="w-1.5 h-1.5 rounded-full"
                style={{
                  backgroundColor:
                    idx < filledDots ? "var(--action-primary-bg)" : "var(--border-strong)",
                }}
              />
            ))}
          </div>
          <span
            className="text-[13px] font-medium tabular-nums"
            style={{ color: "var(--text-muted)" }}
          >
            {profile.streakDays} hari
          </span>
        </div>
      </header>

      {/* Primary Focal Card */}
      {focalUnit && focalDomain && (
        <article
          className="rounded-[6px] border p-6 flex flex-col gap-6"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <header className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span
                className="w-7 h-7 rounded-[4px] border inline-flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  borderColor: "var(--border-hairline)",
                  color: "var(--accent-brass-text)",
                }}
              >
                {modeIconMap[nextAction]}
              </span>
              <span
                className="text-[11px] font-semibold uppercase tracking-[0.8px]"
                style={{ color: "var(--text-muted)" }}
              >
                {current.eyebrow}
              </span>
            </div>
            <h1
              className="font-headline text-[26px] leading-[34px] font-semibold tracking-[-0.3px] m-0"
              style={{ color: "var(--text-primary)" }}
            >
              {current.title}
            </h1>
            <p
              className="text-[15px] leading-[24px] tabular-nums m-0"
              style={{ color: "var(--text-muted)" }}
            >
              {current.subtitle}
            </p>
          </header>

          <div className="flex flex-col gap-2">
            <div
              className="w-full h-1.5 rounded-full overflow-hidden"
              style={{ backgroundColor: "var(--bg-subtle)" }}
              role="progressbar"
              aria-label="Progres modul"
              aria-valuenow={current.stepNum}
              aria-valuemin={0}
              aria-valuemax={4}
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${current.stepNum * 25}%`,
                  backgroundColor: "var(--action-primary-bg)",
                }}
              />
            </div>
            <span
              className="text-[13px] font-medium tabular-nums"
              style={{ color: "var(--text-muted)" }}
            >
              {current.stepText}
            </span>
          </div>

          <button
            type="button"
            onClick={handlePrimaryClick}
            className="w-full inline-flex items-center justify-center min-h-[48px] px-5 py-3 rounded-[6px] text-[15px] font-medium cursor-pointer transition-colors"
            style={{
              backgroundColor: "var(--action-primary-bg)",
              color: "var(--action-primary-text)",
            }}
          >
            {current.cta}
          </button>
        </article>
      )}

      {/* Hairline Rule + Quiet Secondary Strip */}
      <section
        aria-label="Ulasan retensi"
        className="border-t pt-6 flex items-center justify-between gap-4"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div className="flex items-start gap-3 min-w-0">
          <span
            className="w-9 h-9 rounded-[4px] border inline-flex items-center justify-center shrink-0 mt-0.5"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-hairline)",
              color: dueCards > 0 ? "var(--accent-brass)" : "var(--status-error)",
            }}
          >
            {dueCards > 0 ? (
              <IconCards className="w-4 h-4" />
            ) : (
              <IconAlert className="w-4 h-4" />
            )}
          </span>
          <div className="flex flex-col gap-1 min-w-0">
            <span className="text-[13px] font-medium" style={{ color: "var(--text-muted)" }}>
              {dueCards > 0 ? "Ulasan flashcard hari ini" : "Titik lemah prioritas"}
            </span>
            <p
              className="text-[15px] leading-[22px] tabular-nums m-0"
              style={{ color: "var(--text-primary)" }}
            >
              {dueCards > 0
                ? `${dueCards} kartu siap diulas · 2 menit`
                : weakest
                ? `${weakest.title} · ${weakest.masteryPercent}%`
                : "Semua ulasan selesai"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (dueCards > 0) onStartFlashcards();
            else if (weakest) {
              const dom = domains.find((d) => d.id === weakest.domainId);
              if (dom?.units[0]) onStartDeepDive(dom.units[0].id);
            }
          }}
          className="shrink-0 inline-flex items-center justify-center min-h-[44px] px-3 py-2 rounded-[4px] text-[15px] font-medium underline underline-offset-4 cursor-pointer"
          style={{
            color: "var(--text-primary)",
            textDecorationColor: "var(--border-strong)",
          }}
        >
          {dueCards > 0 ? "Ulas" : "Latih"}
        </button>
      </section>

      {/* Diagnostic prompt or Active Remedial Pack strip */}
      {activeRemedialPack && !activeRemedialPack.isCompleted ? (
        <section
          aria-label="Paket remedial"
          className="rounded-[6px] border border-l-2 p-4 flex items-center justify-between gap-4"
          style={{
            backgroundColor: "var(--status-error-bg)",
            borderColor: "var(--border-hairline)",
            borderLeftColor: "var(--status-error)",
          }}
        >
          <div className="min-w-0">
            <div className="text-[12px] font-semibold uppercase tracking-[0.8px]" style={{ color: "var(--status-error)" }}>
              PAKET REMEDIAL AKTIF
            </div>
            <p className="text-[14px] m-0 mt-0.5 tabular-nums">
              {activeRemedialPack.completedUnitIds.length} / {activeRemedialPack.requiredUnitIds.length} unit perbaikan selesai
            </p>
          </div>
          {(() => {
            const nextRemUnit = activeRemedialPack.requiredUnitIds.find(
              (id) => !activeRemedialPack.completedUnitIds.includes(id)
            );
            return nextRemUnit ? (
              <button
                type="button"
                onClick={() => onStartDeepDive(nextRemUnit)}
                className="shrink-0 min-h-[44px] px-3.5 py-2 rounded-[4px] text-[13px] font-medium cursor-pointer"
                style={{
                  backgroundColor: "var(--action-primary-bg)",
                  color: "var(--action-primary-text)",
                }}
              >
                Lanjut remedial
              </button>
            ) : null;
          })()}
        </section>
      ) : (
        !profile.diagnosticCompleted && (
          <section
            aria-label="Tes diagnostik awal"
            className="border-t pt-5 flex items-center justify-between gap-4"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <div className="flex items-start gap-3 min-w-0">
              <span
                className="w-9 h-9 rounded-[4px] border inline-flex items-center justify-center shrink-0 mt-0.5"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-hairline)",
                  color: "var(--text-subtle)",
                }}
              >
                <IconCompass className="w-4 h-4" />
              </span>
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-[13px] font-medium" style={{ color: "var(--text-muted)" }}>
                  Tes diagnostik awal (opsional)
                </span>
                <p className="text-[14px] m-0" style={{ color: "var(--text-primary)" }}>
                  Petakan titik lemah Anda lintas {mainDomains.length} domain utama dalam 5 menit.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onStartDiagnostic}
              className="shrink-0 min-h-[44px] px-3.5 py-2 rounded-[4px] border text-[14px] font-medium cursor-pointer"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--bg-surface)",
                color: "var(--text-primary)",
              }}
            >
              Mulai tes
            </button>
          </section>
        )
      )}
    </div>
  );
};
