import React, { useEffect, useMemo, useRef, useState } from "react";
import type { DomainPack, FunctionalRank, QuizQuestion } from "../../../schemas/types";
import { RANK_LABELS } from "../../core/evaluator";
import { SemanticText } from "../../components/SemanticText";
import { IconClose, IconRankSeal } from "../../components/Icons";

interface RankExamResult {
  passed: boolean;
  totalScorePercent: number;
  domainScores: Record<string, number>;
  weakClauseIds: string[];
  requiredUnitIds: string[];
  durationSeconds: number;
}

interface RankExamScreenProps {
  currentRank: FunctionalRank;
  nextRank: FunctionalRank;
  coreDomains: DomainPack[];
  isPracticeMode: boolean;
  onExit: () => void;
  onComplete: (result: RankExamResult) => Promise<void>;
  onStartRemedialUnit?: (unitId: string) => void;
}

const DISPLAY_LETTERS = ["A", "B", "C", "D"] as const;
const EXAM_DURATION_SECONDS = 15 * 60; // 15 menit simulasi Ukom

function seededShuffle<T>(items: readonly T[], seedKey: string): T[] {
  const arr = [...items];
  let h = 2166136261;
  for (let i = 0; i < seedKey.length; i++) {
    h ^= seedKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let i = arr.length - 1; i > 0; i--) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const j = (h >>> 0) % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export const RankExamScreen: React.FC<RankExamScreenProps> = ({
  nextRank,
  coreDomains,
  isPracticeMode,
  onExit,
  onComplete,
  onStartRemedialUnit,
}) => {
  const sessionSalt = useRef(Math.floor(Math.random() * 1e6).toString());

  // Gabungkan seluruh soal dari domain inti lalu acak
  const questions = useMemo(() => {
    const all: QuizQuestion[] = coreDomains.flatMap((d) =>
      d.units.flatMap((u) => u.quizQuestions)
    );
    return seededShuffle(all, `exam:${sessionSalt.current}`);
  }, [coreDomains]);

  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [orderedStepIds, setOrderedStepIds] = useState<string[]>([]);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(EXAM_DURATION_SECONDS);
  const [examResult, setExamResult] = useState<RankExamResult | null>(null);
  const [saved, setSaved] = useState(false);

  const q = questions[idx];

  const shuffledOptions = useMemo(() => {
    if (!q || q.type !== "single_choice") return [];
    return seededShuffle(q.options, `examopt:${q.id}:${sessionSalt.current}`);
  }, [q]);

  const shuffledAuthority = useMemo(() => {
    if (!q || q.type !== "authority_match") return [];
    return seededShuffle(q.choices, `examopt:${q.id}:${sessionSalt.current}`);
  }, [q]);

  useEffect(() => {
    if (q?.type === "timeline_order") {
      setOrderedStepIds(q.steps.map((s) => s.id));
    } else {
      setOrderedStepIds([]);
    }
    setSelected(null);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [idx, q]);

  const finalizeExam = useMemo(
    () => (finalAnswers: Record<string, boolean>) => {
      const domainScores: Record<string, number> = {};
      const weakClauses = new Set<string>();
      const requiredUnits = new Set<string>();
      let totalCorrect = 0;

      for (const d of coreDomains) {
        const dQs = questions.filter((x) => x.domainId === d.id);
        let dCorrect = 0;
        for (const item of dQs) {
          if (finalAnswers[item.id]) {
            dCorrect += 1;
            totalCorrect += 1;
          } else {
            item.clauseIds.forEach((cid) => weakClauses.add(cid));
            requiredUnits.add(item.unitId);
          }
        }
        domainScores[d.id] = dQs.length > 0 ? Math.round((dCorrect / dQs.length) * 100) : 100;
      }

      const totalScorePercent =
        questions.length > 0 ? Math.round((totalCorrect / questions.length) * 100) : 0;
      const allDomainsPass = Object.values(domainScores).every((sc) => sc >= 65);
      const passed = totalScorePercent >= 80 && allDomainsPass;

      const res: RankExamResult = {
        passed,
        totalScorePercent,
        domainScores,
        weakClauseIds: Array.from(weakClauses),
        requiredUnitIds: Array.from(requiredUnits),
        durationSeconds: EXAM_DURATION_SECONDS - secondsLeft,
      };
      setExamResult(res);
      if (!saved) {
        setSaved(true);
        void onComplete(res);
      }
    },
    [coreDomains, questions, secondsLeft, saved, onComplete]
  );

  // Countdown timer hanya berjalan selama soal belum selesai
  useEffect(() => {
    if (examResult) return;
    if (secondsLeft <= 0) {
      finalizeExam(answers);
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [secondsLeft, examResult, answers, finalizeExam]);

  if (examResult) {
    return (
      <div className="min-h-dvh flex flex-col">
        <header className="w-full max-w-xl mx-auto px-5 pt-4 pb-2 flex items-center justify-between">
          <span className="text-[12px] font-semibold uppercase tracking-[0.8px]" style={{ color: "var(--text-muted)" }}>
            {isPracticeMode ? "HASIL SIMULASI UKOM" : "HASIL UJI KENAIKAN JENJANG"}
          </span>
          <span className="text-[13px] tabular-nums" style={{ color: "var(--text-muted)" }}>
            Durasi {formatTimer(examResult.durationSeconds)}
          </span>
        </header>

        <main className="flex-1 w-full max-w-xl mx-auto px-5 py-6 pb-20 flex flex-col gap-5">
          {/* Dignified Rank-Up Seal or Calm Remedial Card */}
          <article
            className="rounded-[6px] border p-6 flex flex-col items-center text-center gap-4"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: examResult.passed ? "var(--accent-brass)" : "var(--border-hairline)",
            }}
          >
            {examResult.passed && (
              <div
                className="w-16 h-16 rounded-full border-2 flex items-center justify-center"
                style={{
                  borderColor: "var(--accent-brass)",
                  backgroundColor: "var(--accent-brass-bg)",
                  color: "var(--accent-brass)",
                }}
              >
                <IconRankSeal className="w-9 h-9" />
              </div>
            )}

            <span
              className="px-2.5 py-1 rounded-[4px] text-[12px] font-semibold uppercase tracking-[0.8px]"
              style={{
                backgroundColor: examResult.passed
                  ? "var(--status-success-bg)"
                  : "var(--status-error-bg)",
                color: examResult.passed ? "var(--status-success)" : "var(--status-error)",
              }}
            >
              {examResult.passed
                ? isPracticeMode
                  ? "Lulus Simulasi"
                  : `Naik ke ${RANK_LABELS[nextRank]}`
                : "Belum Memenuhi Syarat Lulus"}
            </span>

            <div className="font-headline text-[38px] leading-[46px] font-semibold tabular-nums">
              {examResult.totalScorePercent}%
            </div>

            <p className="text-[14px] leading-[22px] m-0" style={{ color: "var(--text-subtle)" }}>
              {examResult.passed
                ? isPracticeMode
                  ? "Anda memenuhi syarat kelulusan (total ≥ 80% dan tiap domain inti ≥ 65%)."
                  : "Selamat. Penguasaan lintas domain Anda memenuhi syarat kenaikan jenjang di aplikasi."
                : "Syarat lulus adalah total ≥ 80% dan tiap domain inti ≥ 65%. XP Anda tidak dikurangi; paket remedial otomatis disiapkan."}
            </p>
          </article>

          {/* Breakdown per Domain */}
          <section className="flex flex-col gap-2">
            <h2 className="font-headline text-[18px] font-semibold m-0">Rincian per domain inti</h2>
            <div
              className="rounded-[6px] border divide-y"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-hairline)",
              }}
            >
              {coreDomains.map((d) => {
                const sc = examResult.domainScores[d.id] ?? 0;
                const ok = sc >= 65;
                return (
                  <div
                    key={d.id}
                    className="p-3.5 flex items-center justify-between gap-3 text-[14px]"
                    style={{ borderColor: "var(--border-hairline)" }}
                  >
                    <span>{d.title}</span>
                    <span
                      className="font-semibold tabular-nums"
                      style={{ color: ok ? "var(--status-success)" : "var(--status-error)" }}
                    >
                      {sc}% {ok ? "" : "(< 65%)"}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="flex flex-col gap-2.5 pt-2">
            {!examResult.passed && examResult.requiredUnitIds[0] && onStartRemedialUnit && (
              <button
                type="button"
                onClick={() => onStartRemedialUnit(examResult.requiredUnitIds[0])}
                className="w-full min-h-[48px] rounded-[6px] text-[15px] font-medium cursor-pointer"
                style={{
                  backgroundColor: "var(--action-primary-bg)",
                  color: "var(--action-primary-text)",
                }}
              >
                Mulai Paket Remedial ({examResult.requiredUnitIds.length} unit)
              </button>
            )}
            <button
              type="button"
              onClick={onExit}
              className="w-full min-h-[46px] rounded-[6px] border text-[15px] font-medium cursor-pointer"
              style={{
                backgroundColor: examResult.passed ? "var(--action-primary-bg)" : "transparent",
                color: examResult.passed ? "var(--action-primary-text)" : "var(--text-primary)",
                borderColor: "var(--border-strong)",
              }}
            >
              Kembali ke Progres
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (!q) return null;

  const moveStep = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= orderedStepIds.length) return;
    const next = [...orderedStepIds];
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    setOrderedStepIds(next);
  };

  const canProceed = q.type === "timeline_order" ? orderedStepIds.length > 0 : Boolean(selected);

  const handleNext = () => {
    if (!canProceed) return;
    const isCorrect =
      q.type === "single_choice"
        ? selected === q.correctKey
        : q.type === "authority_match"
        ? selected === q.correctRank
        : orderedStepIds.length === q.correctStepOrder.length &&
          orderedStepIds.every((id, i) => id === q.correctStepOrder[i]);

    const nextAnswers = { ...answers, [q.id]: isCorrect };
    setAnswers(nextAnswers);

    if (idx + 1 < questions.length) {
      setIdx((i) => i + 1);
    } else {
      finalizeExam(nextAnswers);
    }
  };

  const progressPct = Math.round(((idx + 1) / questions.length) * 100);

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="w-full max-w-xl mx-auto px-5 pt-4 pb-2 flex items-center gap-3">
        <button
          type="button"
          onClick={onExit}
          aria-label="Keluar ujian"
          className="-ml-2 inline-flex items-center justify-center w-11 h-11 rounded-[4px] cursor-pointer"
          style={{ color: "var(--text-primary)" }}
        >
          <IconClose className="w-5 h-5" />
        </button>

        <div
          className="flex-1 h-1.5 rounded-full overflow-hidden"
          style={{ backgroundColor: "var(--bg-subtle)" }}
        >
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${progressPct}%`, backgroundColor: "var(--action-primary-bg)" }}
          />
        </div>

        <span
          className="text-[13px] font-mono-code font-semibold tabular-nums shrink-0"
          style={{ color: secondsLeft < 120 ? "var(--status-error)" : "var(--text-primary)" }}
        >
          {formatTimer(secondsLeft)}
        </span>
      </header>

      <main className="flex-1 w-full max-w-xl mx-auto px-5 pt-4 pb-28 flex flex-col gap-5">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.8px]" style={{ color: "var(--text-muted)" }}>
          <span>{isPracticeMode ? "SIMULASI UKOM LINTAS DOMAIN" : `UJI KENAIKAN JENJANG · ${RANK_LABELS[nextRank].toUpperCase()}`}</span>
          <span className="tabular-nums">Soal {idx + 1} / {questions.length}</span>
        </div>

        <h1 className="font-headline text-[22px] leading-[30px] font-semibold m-0">
          <SemanticText text={q.prompt} />
        </h1>

        {q.type === "authority_match" && (
          <div
            className="rounded-[6px] border p-4 text-[15px] leading-[24px]"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-hairline)",
            }}
          >
            “{q.taskStatement}”
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          {q.type === "single_choice" &&
            shuffledOptions.map((opt, posIdx) => {
              const isSelected = selected === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSelected(opt.key)}
                  className="w-full text-left min-h-[54px] px-4 py-3 rounded-[6px] border flex items-start gap-3 cursor-pointer"
                  style={{
                    backgroundColor: isSelected ? "var(--bg-subtle)" : "var(--bg-surface)",
                    borderColor: isSelected ? "var(--action-primary-bg)" : "var(--border-hairline)",
                  }}
                >
                  <span
                    className="w-6 h-6 rounded-[4px] border shrink-0 inline-flex items-center justify-center text-[12px] font-semibold mt-0.5"
                    style={{
                      borderColor: isSelected ? "var(--action-primary-bg)" : "var(--border-strong)",
                    }}
                  >
                    {DISPLAY_LETTERS[posIdx] ?? opt.key}
                  </span>
                  <span className="text-[15px] leading-[22px]">{opt.text}</span>
                </button>
              );
            })}

          {q.type === "authority_match" &&
            shuffledAuthority.map((ch) => {
              const isSelected = selected === ch.rank;
              return (
                <button
                  key={ch.rank}
                  type="button"
                  onClick={() => setSelected(ch.rank)}
                  className="w-full text-left min-h-[52px] px-4 py-3 rounded-[6px] border text-[15px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: isSelected ? "var(--bg-subtle)" : "var(--bg-surface)",
                    borderColor: isSelected ? "var(--action-primary-bg)" : "var(--border-hairline)",
                  }}
                >
                  {ch.label}
                </button>
              );
            })}

          {q.type === "timeline_order" &&
            orderedStepIds.map((sid, sIdx) => {
              const step = q.steps.find((st) => st.id === sid);
              if (!step) return null;
              return (
                <div
                  key={sid}
                  className="rounded-[6px] border p-3.5 flex items-center justify-between gap-3"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-hairline)",
                  }}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className="w-6 h-6 rounded-[4px] border shrink-0 inline-flex items-center justify-center text-[12px] font-semibold tabular-nums mt-0.5"
                      style={{ borderColor: "var(--border-strong)" }}
                    >
                      {sIdx + 1}
                    </span>
                    <span className="text-[14px] leading-[21px]">{step.label}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={sIdx === 0}
                      onClick={() => moveStep(sIdx, -1)}
                      aria-label={`Naikkan langkah ${sIdx + 1}`}
                      className="w-10 h-10 rounded-[4px] border text-[15px] font-semibold disabled:opacity-35 cursor-pointer"
                      style={{
                        borderColor: "var(--border-strong)",
                        backgroundColor: "var(--bg-canvas)",
                      }}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={sIdx === orderedStepIds.length - 1}
                      onClick={() => moveStep(sIdx, 1)}
                      aria-label={`Turunkan langkah ${sIdx + 1}`}
                      className="w-10 h-10 rounded-[4px] border text-[15px] font-semibold disabled:opacity-35 cursor-pointer"
                      style={{
                        borderColor: "var(--border-strong)",
                        backgroundColor: "var(--bg-canvas)",
                      }}
                    >
                      ↓
                    </button>
                  </div>
                </div>
              );
            })}
        </div>
      </main>

      <footer
        className="fixed bottom-0 inset-x-0 border-t"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-hairline)",
        }}
      >
        <div className="w-full max-w-xl mx-auto px-5 py-3">
          <button
            type="button"
            disabled={!canProceed}
            onClick={handleNext}
            className="w-full min-h-[48px] rounded-[6px] text-[15px] font-medium disabled:opacity-45 cursor-pointer"
            style={{
              backgroundColor: "var(--action-primary-bg)",
              color: "var(--action-primary-text)",
            }}
          >
            {idx + 1 < questions.length ? "Soal berikutnya" : "Selesai & Nilai Ujian"}
          </button>
        </div>
      </footer>
    </div>
  );
};
