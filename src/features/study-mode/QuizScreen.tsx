import React, { useEffect, useMemo, useRef, useState } from "react";
import type { QuizQuestion } from "../../../schemas/types";
import { SemanticText } from "../../components/SemanticText";
import {
  IconCheck,
  IconClose,
  IconDoc,
  IconListOrder,
  IconQuizCheck,
  IconRankSeal,
  IconShieldCheck,
} from "../../components/Icons";

interface QuizResult {
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  wrongFlashcardIds: string[];
}

interface QuizScreenProps {
  title: string;
  questions: QuizQuestion[];
  mode?: "unit_quiz" | "module_check";
  passScorePercent?: number;
  hasNextCase?: boolean;
  onNextCase?: (result: QuizResult) => void;
  onExit: () => void;
  onFinish: (result: QuizResult) => void;
  onOpenClause: (clauseId: string) => void;
}

const DISPLAY_LETTERS = ["A", "B", "C", "D"] as const;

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

export const QuizScreen: React.FC<QuizScreenProps> = ({
  title,
  questions,
  mode = "unit_quiz",
  passScorePercent = 80,
  hasNextCase = false,
  onNextCase,
  onExit,
  onFinish,
  onOpenClause,
}) => {
  const sessionSalt = useRef(Math.floor(Math.random() * 1e6).toString());
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [orderedStepIds, setOrderedStepIds] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongFlashcardIds, setWrongFlashcardIds] = useState<string[]>([]);
  const [summaryResult, setSummaryResult] = useState<QuizResult | null>(null);

  const q: QuizQuestion | undefined = questions[idx];

  const shuffledSingleOptions = useMemo(() => {
    if (!q || q.type !== "single_choice") return [];
    return seededShuffle(q.options, `${q.id}:${sessionSalt.current}`);
  }, [q]);

  const shuffledAuthorityChoices = useMemo(() => {
    if (!q || q.type !== "authority_match") return [];
    return seededShuffle(q.choices, `${q.id}:${sessionSalt.current}`);
  }, [q]);

  useEffect(() => {
    if (q?.type === "timeline_order") {
      setOrderedStepIds(q.steps.map((s) => s.id));
    } else {
      setOrderedStepIds([]);
    }
    setSelected(null);
    setChecked(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [idx, q]);

  useEffect(() => {
    if (summaryResult) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [summaryResult]);

  if (summaryResult) {
    const passed = summaryResult.scorePercent >= passScorePercent;
    return (
      <div className="min-h-dvh flex flex-col">
        <header className="w-full max-w-xl mx-auto px-5 pt-4 pb-2 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onFinish(summaryResult)}
            aria-label="Tutup ringkasan kuis"
            className="-ml-2 inline-flex items-center justify-center w-11 h-11 rounded-[4px] cursor-pointer"
            style={{ color: "var(--text-primary)" }}
          >
            <IconClose className="w-5 h-5" />
          </button>
          <span
            className="text-[12px] font-semibold uppercase tracking-[0.8px]"
            style={{ color: "var(--text-muted)" }}
          >
            {mode === "module_check" ? "CEK TUNTAS MODUL" : "RINGKASAN KUIS"}
          </span>
        </header>

        <main className="flex-1 w-full max-w-xl mx-auto px-5 py-8 flex flex-col justify-center gap-6">
          <article
            className="rounded-[6px] border p-6 flex flex-col gap-5"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-hairline)",
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <span
                className="px-2.5 py-1 rounded-[4px] text-[12px] font-semibold uppercase tracking-[0.8px]"
                style={{
                  backgroundColor: passed ? "var(--status-success-bg)" : "var(--status-error-bg)",
                  color: passed ? "var(--status-success)" : "var(--status-error)",
                }}
              >
                {passed ? "Tuntas" : "Perlu diperkuat"}
              </span>
              <span className="text-[13px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                Target ≥ {passScorePercent}%
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <div
                className="font-headline text-[36px] leading-[44px] font-semibold tabular-nums"
                style={{ color: "var(--text-primary)" }}
              >
                {summaryResult.scorePercent}%
              </div>
              <p className="text-[15px] m-0 tabular-nums" style={{ color: "var(--text-subtle)" }}>
                {summaryResult.correctCount} dari {summaryResult.totalCount} soal tepat pada {title}.
              </p>
            </div>

            {summaryResult.wrongFlashcardIds.length > 0 && (
              <p
                className="text-[14px] leading-[22px] m-0 p-3 rounded-[4px] border"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-hairline)",
                  color: "var(--text-subtle)",
                }}
              >
                {summaryResult.wrongFlashcardIds.length} kartu retensi dari soal yang keliru dimasukkan ke antrean ulasan hari ini.
              </p>
            )}

            <div className="flex flex-col gap-2.5 pt-2">
              {hasNextCase && onNextCase && (
                <button
                  type="button"
                  onClick={() => onNextCase(summaryResult)}
                  className="w-full min-h-[48px] rounded-[6px] text-[15px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: "var(--action-primary-bg)",
                    color: "var(--action-primary-text)",
                  }}
                >
                  Lanjut ke Simulasi Kasus
                </button>
              )}
              <button
                type="button"
                onClick={() => onFinish(summaryResult)}
                className="w-full min-h-[46px] rounded-[6px] border text-[15px] font-medium cursor-pointer"
                style={{
                  backgroundColor: hasNextCase ? "transparent" : "var(--action-primary-bg)",
                  color: hasNextCase ? "var(--text-primary)" : "var(--action-primary-text)",
                  borderColor: "var(--border-strong)",
                }}
              >
                Kembali
              </button>
            </div>
          </article>
        </main>
      </div>
    );
  }

  if (!q) return null;

  const isCorrect =
    q.type === "single_choice"
      ? selected === q.correctKey
      : q.type === "authority_match"
      ? selected === q.correctRank
      : orderedStepIds.length === q.correctStepOrder.length &&
        orderedStepIds.every((id, i) => id === q.correctStepOrder[i]);

  const canCheck = q.type === "timeline_order" ? orderedStepIds.length > 0 : Boolean(selected);

  const specificWrongFeedback =
    checked && !isCorrect && q.type === "single_choice" && selected
      ? q.optionFeedback?.[selected as "A" | "B" | "C" | "D"]
      : undefined;

  const moveStep = (index: number, dir: -1 | 1) => {
    if (checked) return;
    const target = index + dir;
    if (target < 0 || target >= orderedStepIds.length) return;
    const next = [...orderedStepIds];
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    setOrderedStepIds(next);
  };

  const handleCheck = () => {
    if (!canCheck || checked) return;
    setChecked(true);
    if (isCorrect) {
      setCorrectCount((c) => c + 1);
    } else if (q.linkedFlashcardId) {
      setWrongFlashcardIds((prev) =>
        prev.includes(q.linkedFlashcardId!) ? prev : [...prev, q.linkedFlashcardId!]
      );
    }
  };

  const handleNext = () => {
    if (idx + 1 < questions.length) {
      setIdx((i) => i + 1);
    } else {
      const scorePercent = Math.round((correctCount / Math.max(1, questions.length)) * 100);
      setSummaryResult({
        scorePercent,
        correctCount,
        totalCount: questions.length,
        wrongFlashcardIds,
      });
    }
  };

  const progressPct = Math.round(((idx + 1) / questions.length) * 100);

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Focus Mode Top Bar — No timer, no XP */}
      <header className="w-full max-w-xl mx-auto px-5 pt-4 pb-2 flex items-center gap-3">
        <button
          type="button"
          onClick={onExit}
          aria-label="Keluar kuis"
          className="-ml-2 inline-flex items-center justify-center w-11 h-11 shrink-0 rounded-[4px] cursor-pointer"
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
          className="text-[13px] font-medium tabular-nums shrink-0"
          style={{ color: "var(--text-muted)" }}
        >
          Soal {idx + 1} / {questions.length}
        </span>
      </header>

      <main className="flex-1 w-full max-w-xl mx-auto px-5 pt-4 pb-60 flex flex-col gap-5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border text-[11px] font-semibold uppercase tracking-[0.7px]"
            style={{
              backgroundColor: "var(--bg-subtle)",
              borderColor: "var(--border-hairline)",
              color: "var(--text-subtle)",
            }}
          >
            {q.type === "authority_match" ? (
              <>
                <IconRankSeal className="w-3.5 h-3.5" />
                <span>Bedakan Wewenang Jenjang</span>
              </>
            ) : q.type === "timeline_order" ? (
              <>
                <IconListOrder className="w-3.5 h-3.5" />
                <span>Urutkan Langkah Prosedur</span>
              </>
            ) : (
              <>
                <IconQuizCheck className="w-3.5 h-3.5" />
                <span>Pilihan Analitis</span>
              </>
            )}
          </span>
          {mode === "module_check" && (
            <span
              className="inline-flex items-center gap-1 px-2 py-1 rounded-[4px] text-[11px] font-semibold uppercase tracking-[0.7px]"
              style={{
                backgroundColor: "var(--accent-brass-bg)",
                color: "var(--accent-brass-text)",
              }}
            >
              <IconShieldCheck className="w-3.5 h-3.5" />
              <span>Cek Tuntas Modul</span>
            </span>
          )}
        </div>

        <h1
          className="font-headline text-[22px] leading-[30px] font-semibold m-0"
          style={{ color: "var(--text-primary)" }}
        >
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

        {/* Answer choices (shuffled per session) */}
        <div className="flex flex-col gap-2.5">
          {q.type === "single_choice" &&
            shuffledSingleOptions.map((opt, posIdx) => {
              const isSelected = selected === opt.key;
              const isAnswer = opt.key === q.correctKey;
              let borderColor = "var(--border-hairline)";
              let bgColor = "var(--bg-surface)";
              if (checked && isAnswer) {
                borderColor = "var(--status-success)";
                bgColor = "var(--status-success-bg)";
              } else if (checked && isSelected && !isAnswer) {
                borderColor = "var(--status-error)";
                bgColor = "var(--status-error-bg)";
              } else if (isSelected) {
                borderColor = "var(--action-primary-bg)";
                bgColor = "var(--bg-subtle)";
              }

              return (
                <button
                  key={opt.key}
                  type="button"
                  disabled={checked}
                  onClick={() => setSelected(opt.key)}
                  className="w-full text-left min-h-[54px] px-4 py-3 rounded-[6px] border flex items-start gap-3 cursor-pointer disabled:cursor-default transition-colors"
                  style={{ backgroundColor: bgColor, borderColor }}
                >
                  <span
                    className="w-6 h-6 rounded-[4px] border shrink-0 inline-flex items-center justify-center text-[12px] font-semibold mt-0.5"
                    style={{
                      borderColor: isSelected ? "var(--action-primary-bg)" : "var(--border-strong)",
                      color: "var(--text-primary)",
                    }}
                  >
                    {DISPLAY_LETTERS[posIdx] ?? opt.key}
                  </span>
                  <span className="text-[15px] leading-[22px]" style={{ color: "var(--text-primary)" }}>
                    {opt.text}
                  </span>
                </button>
              );
            })}

          {q.type === "authority_match" &&
            shuffledAuthorityChoices.map((ch) => {
              const isSelected = selected === ch.rank;
              const isAnswer = ch.rank === q.correctRank;
              let borderColor = "var(--border-hairline)";
              let bgColor = "var(--bg-surface)";
              if (checked && isAnswer) {
                borderColor = "var(--status-success)";
                bgColor = "var(--status-success-bg)";
              } else if (checked && isSelected && !isAnswer) {
                borderColor = "var(--status-error)";
                bgColor = "var(--status-error-bg)";
              } else if (isSelected) {
                borderColor = "var(--action-primary-bg)";
                bgColor = "var(--bg-subtle)";
              }

              return (
                <button
                  key={ch.rank}
                  type="button"
                  disabled={checked}
                  onClick={() => setSelected(ch.rank)}
                  className="w-full text-left min-h-[52px] px-4 py-3 rounded-[6px] border text-[15px] font-medium cursor-pointer disabled:cursor-default transition-colors"
                  style={{ backgroundColor: bgColor, borderColor, color: "var(--text-primary)" }}
                >
                  {ch.label}
                </button>
              );
            })}

          {q.type === "timeline_order" && (
            <div className="flex flex-col gap-2.5">
              {orderedStepIds.map((sid, sIdx) => {
                const step = q.steps.find((st) => st.id === sid);
                if (!step) return null;
                const posMatch = q.correctStepOrder[sIdx] === sid;
                let borderColor = "var(--border-hairline)";
                let bgColor = "var(--bg-surface)";
                if (checked) {
                  borderColor = posMatch ? "var(--status-success)" : "var(--status-error)";
                  bgColor = posMatch ? "var(--status-success-bg)" : "var(--status-error-bg)";
                }

                return (
                  <div
                    key={sid}
                    className="rounded-[6px] border p-3.5 flex items-center justify-between gap-3"
                    style={{ backgroundColor: bgColor, borderColor }}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className="w-6 h-6 rounded-[4px] border shrink-0 inline-flex items-center justify-center text-[12px] font-semibold tabular-nums mt-0.5"
                        style={{
                          borderColor: "var(--border-strong)",
                          color: "var(--text-primary)",
                        }}
                      >
                        {sIdx + 1}
                      </span>
                      <span className="text-[14px] leading-[21px]" style={{ color: "var(--text-primary)" }}>
                        {step.label}
                      </span>
                    </div>

                    {!checked ? (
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
                            color: "var(--text-primary)",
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
                            color: "var(--text-primary)",
                          }}
                        >
                          ↓
                        </button>
                      </div>
                    ) : (
                      posMatch && (
                        <span style={{ color: "var(--status-success)" }}>
                          <IconCheck className="w-4 h-4" />
                        </span>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Bottom Action or Feedback Sheet */}
      {!checked ? (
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
              disabled={!canCheck}
              onClick={handleCheck}
              className="w-full min-h-[48px] rounded-[6px] text-[15px] font-medium disabled:opacity-45 cursor-pointer"
              style={{
                backgroundColor: "var(--action-primary-bg)",
                color: "var(--action-primary-text)",
              }}
            >
              Periksa jawaban
            </button>
          </div>
        </footer>
      ) : (
        <section
          aria-live="polite"
          className="fixed bottom-0 inset-x-0 border-t-2 max-h-[55dvh] overflow-y-auto"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: isCorrect ? "var(--status-success)" : "var(--status-error)",
          }}
        >
          <div className="w-full max-w-xl mx-auto px-5 py-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-[16px] font-semibold"
                style={{ color: isCorrect ? "var(--status-success)" : "var(--status-error)" }}
              >
                {isCorrect ? "Tepat" : "Kurang tepat"}
              </span>
              {mode === "unit_quiz" && q.clauseIds[0] && (
                <button
                  type="button"
                  onClick={() => onOpenClause(q.clauseIds[0])}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-[4px] border text-[12px] font-medium cursor-pointer"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--bg-canvas)",
                    color: "var(--text-primary)",
                  }}
                >
                  <IconDoc className="w-3.5 h-3.5" />
                  <span>Buka dasar hukum</span>
                </button>
              )}
            </div>

            {specificWrongFeedback && (
              <p
                className="text-[14px] leading-[21px] m-0 p-2.5 rounded-[4px] border-l-2"
                style={{
                  backgroundColor: "var(--status-error-bg)",
                  borderLeftColor: "var(--status-error)",
                  color: "var(--text-primary)",
                }}
              >
                <SemanticText text={specificWrongFeedback} />
              </p>
            )}

            <p className="text-[14px] leading-[22px] m-0" style={{ color: "var(--text-primary)" }}>
              <SemanticText text={q.explanation} />
            </p>

            {q.type === "timeline_order" && !isCorrect && (
              <div
                className="rounded-[4px] border p-3 text-[13px] flex flex-col gap-1"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-hairline)",
                  color: "var(--text-primary)",
                }}
              >
                <span className="font-semibold text-[12px]" style={{ color: "var(--status-success)" }}>
                  Urutan tepat:
                </span>
                <ol className="m-0 pl-4 flex flex-col gap-0.5 tabular-nums">
                  {q.correctStepOrder.map((cid) => {
                    const st = q.steps.find((s) => s.id === cid);
                    return st ? <li key={cid}>{st.label}</li> : null;
                  })}
                </ol>
              </div>
            )}

            <button
              type="button"
              onClick={handleNext}
              className="w-full min-h-[46px] rounded-[6px] text-[15px] font-medium cursor-pointer"
              style={{
                backgroundColor: "var(--action-primary-bg)",
                color: "var(--action-primary-text)",
              }}
            >
              {idx + 1 < questions.length ? "Soal berikutnya" : "Lihat ringkasan"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
