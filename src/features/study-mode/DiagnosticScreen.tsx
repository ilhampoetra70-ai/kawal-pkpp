import React, { useMemo, useRef, useState } from "react";
import type { DomainPack, QuizQuestion } from "../../../schemas/types";
import { SemanticText } from "../../components/SemanticText";
import { IconClose } from "../../components/Icons";

export interface DiagnosticDomainScore {
  domainId: string;
  title: string;
  correct: number;
  total: number;
  percent: number;
}

interface DiagnosticScreenProps {
  domains: DomainPack[];
  onExit: () => void;
  onComplete: (scores: DiagnosticDomainScore[], wrongFlashcardIds: string[]) => Promise<void>;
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

export const DiagnosticScreen: React.FC<DiagnosticScreenProps> = ({
  domains,
  onExit,
  onComplete,
}) => {
  const sessionSalt = useRef(Math.floor(Math.random() * 1e6).toString());

  // Ambil maks. 2 soal pilihan ganda/wewenang per domain untuk pemetaan cepat & akurat
  const questions = useMemo(() => {
    const picked: QuizQuestion[] = [];
    for (const d of domains) {
      const candidates = d.units
        .flatMap((u) => u.quizQuestions)
        .filter((q) => q.type !== "timeline_order");
      picked.push(...candidates.slice(0, 2));
    }
    return picked;
  }, [domains]);

  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [wrongFcs, setWrongFcs] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [results, setResults] = useState<DiagnosticDomainScore[] | null>(null);
  const [saving, setSaving] = useState(false);

  const q = questions[idx];

  const shuffledOptions = useMemo(() => {
    if (!q || q.type !== "single_choice") return [];
    return seededShuffle(q.options, `diag:${q.id}:${sessionSalt.current}`);
  }, [q]);

  const shuffledAuthority = useMemo(() => {
    if (!q || q.type !== "authority_match") return [];
    return seededShuffle(q.choices, `diag:${q.id}:${sessionSalt.current}`);
  }, [q]);

  if (results) {
    const sorted = [...results].sort((a, b) => a.percent - b.percent);
    return (
      <div className="min-h-dvh flex flex-col">
        <header className="w-full max-w-xl mx-auto px-5 pt-4 pb-2 flex items-center justify-between">
          <h1 className="font-headline text-[22px] font-semibold m-0">Peta Kompetensi Awal</h1>
        </header>

        <main className="flex-1 w-full max-w-xl mx-auto px-5 py-4 pb-24 flex flex-col gap-5">
          <p className="text-[15px] leading-[23px] m-0" style={{ color: "var(--text-subtle)" }}>
            Hasil diurutkan dari titik paling lemah. Domain dengan skor ≥ 80% ditandai siap untuk langsung ke kuis atau kasus.
          </p>

          <div
            className="rounded-[6px] border divide-y"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-hairline)",
            }}
          >
            {sorted.map((r) => {
              const color =
                r.percent >= 80
                  ? "var(--status-success)"
                  : r.percent >= 50
                  ? "var(--accent-brass)"
                  : "var(--status-error)";
              return (
                <div
                  key={r.domainId}
                  className="p-4 flex flex-col gap-2"
                  style={{ borderColor: "var(--border-hairline)" }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-medium">{r.title}</span>
                    <span className="text-[13px] font-semibold tabular-nums" style={{ color }}>
                      {r.percent}% ({r.correct}/{r.total})
                    </span>
                  </div>
                  <div
                    className="w-full h-1.5 rounded-full overflow-hidden"
                    style={{ backgroundColor: "var(--bg-subtle)" }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${r.percent}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              await onComplete(results, wrongFcs);
            }}
            className="w-full min-h-[48px] rounded-[6px] text-[15px] font-medium cursor-pointer"
            style={{
              backgroundColor: "var(--action-primary-bg)",
              color: "var(--action-primary-text)",
            }}
          >
            {saving ? "Menyimpan peta..." : "Simpan & Mulai Belajar"}
          </button>
        </main>
      </div>
    );
  }

  if (!q) return null;

  const handleNext = () => {
    if (!selected) return;
    const isCorrect =
      q.type === "single_choice"
        ? selected === q.correctKey
        : q.type === "authority_match"
        ? selected === q.correctRank
        : false;

    const nextAnswers = { ...answers, [q.id]: isCorrect };
    const nextWrongFcs =
      !isCorrect && q.linkedFlashcardId && !wrongFcs.includes(q.linkedFlashcardId)
        ? [...wrongFcs, q.linkedFlashcardId]
        : wrongFcs;

    setAnswers(nextAnswers);
    setWrongFcs(nextWrongFcs);
    setSelected(null);
    window.scrollTo({ top: 0, behavior: "instant" });

    if (idx + 1 < questions.length) {
      setIdx((i) => i + 1);
    } else {
      const computed: DiagnosticDomainScore[] = domains.map((d) => {
        const dQuestions = questions.filter((x) => x.domainId === d.id);
        const correct = dQuestions.filter((x) => nextAnswers[x.id]).length;
        const total = Math.max(1, dQuestions.length);
        return {
          domainId: d.id,
          title: d.title,
          correct,
          total: dQuestions.length,
          percent: Math.round((correct / total) * 100),
        };
      });
      setResults(computed);
    }
  };

  const progressPct = Math.round(((idx + 1) / questions.length) * 100);

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="w-full max-w-xl mx-auto px-5 pt-4 pb-2 flex items-center gap-3">
        <button
          type="button"
          onClick={onExit}
          aria-label="Batalkan tes diagnostik"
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

        <span className="text-[13px] font-medium tabular-nums shrink-0" style={{ color: "var(--text-muted)" }}>
          Diagnostik {idx + 1} / {questions.length}
        </span>
      </header>

      <main className="flex-1 w-full max-w-xl mx-auto px-5 pt-4 pb-28 flex flex-col gap-5">
        <span className="text-[11px] font-semibold uppercase tracking-[0.8px]" style={{ color: "var(--text-muted)" }}>
          PEMETAAN TITIK AWAL · TANPA PETUNJUK
        </span>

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
            disabled={!selected}
            onClick={handleNext}
            className="w-full min-h-[48px] rounded-[6px] text-[15px] font-medium disabled:opacity-45 cursor-pointer"
            style={{
              backgroundColor: "var(--action-primary-bg)",
              color: "var(--action-primary-text)",
            }}
          >
            {idx + 1 < questions.length ? "Soal berikutnya" : "Lihat peta awal"}
          </button>
        </div>
      </footer>
    </div>
  );
};
