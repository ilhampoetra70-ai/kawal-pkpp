import React, { useState } from "react";
import type { FlashcardItem, FlashcardRating } from "../../../schemas/types";
import { SemanticText } from "../../components/SemanticText";
import {
  IconAlert,
  IconBook,
  IconClock,
  IconClose,
  IconDoc,
  IconListOrder,
  IconRankSeal,
} from "../../components/Icons";

const FACT_TYPE_META: Record<
  FlashcardItem["factType"],
  { label: string; bg: string; color: string; icon: React.ReactNode }
> = {
  deadline: {
    label: "Tenggat Waktu",
    bg: "var(--emphasis-deadline-bg)",
    color: "var(--emphasis-deadline-text)",
    icon: <IconClock className="w-3.5 h-3.5" />,
  },
  authority: {
    label: "Wewenang Jenjang",
    bg: "var(--accent-brass-bg)",
    color: "var(--accent-brass-text)",
    icon: <IconRankSeal className="w-3.5 h-3.5" />,
  },
  exception: {
    label: "Pengecualian & Larangan",
    bg: "var(--status-error-bg)",
    color: "var(--status-error)",
    icon: <IconAlert className="w-3.5 h-3.5" />,
  },
  sequence: {
    label: "Urutan Prosedur",
    bg: "var(--bg-subtle)",
    color: "var(--text-subtle)",
    icon: <IconListOrder className="w-3.5 h-3.5" />,
  },
  definition: {
    label: "Konsep & Definisi",
    bg: "var(--bg-subtle)",
    color: "var(--text-subtle)",
    icon: <IconBook className="w-3.5 h-3.5" />,
  },
};

interface FlashcardScreenProps {
  cards: FlashcardItem[];
  onRate: (flashcardId: string, rating: FlashcardRating) => Promise<void>;
  onExit: () => void;
  onOpenClause: (clauseId: string) => void;
}

export const FlashcardScreen: React.FC<FlashcardScreenProps> = ({
  cards,
  onRate,
  onExit,
  onOpenClause,
}) => {
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const card = cards[idx];
  if (!card) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center px-5 text-center gap-4">
        <h1 className="font-headline text-[24px] m-0">Ulasan hari ini selesai</h1>
        <p className="text-[15px] m-0" style={{ color: "var(--text-muted)" }}>
          Kartu berikutnya dijadwalkan otomatis sesuai daya ingat Anda.
        </p>
        <button
          type="button"
          onClick={onExit}
          className="min-h-[46px] px-6 rounded-[6px] text-[15px] font-medium cursor-pointer"
          style={{
            backgroundColor: "var(--action-primary-bg)",
            color: "var(--action-primary-text)",
          }}
        >
          Kembali
        </button>
      </div>
    );
  }

  const handleRate = async (rating: FlashcardRating) => {
    await onRate(card.id, rating);
    setRevealed(false);
    setIdx((i) => i + 1);
  };

  const progressPct = Math.round(((idx + 1) / cards.length) * 100);

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="w-full max-w-xl mx-auto px-5 pt-4 pb-2 flex items-center gap-3">
        <button
          type="button"
          onClick={onExit}
          aria-label="Tutup flashcard"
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

        <span className="text-[13px] font-medium tabular-nums shrink-0" style={{ color: "var(--text-muted)" }}>
          Kartu {idx + 1} / {cards.length}
        </span>
      </header>

      <main className="flex-1 w-full max-w-xl mx-auto px-5 py-6 flex flex-col justify-center">
        <article
          className="rounded-[6px] border p-6 flex flex-col gap-5"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <div className="flex flex-col gap-2.5">
            {(() => {
              const meta = FACT_TYPE_META[card.factType];
              return (
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] text-[11px] font-semibold uppercase tracking-[0.7px]"
                    style={{ backgroundColor: meta.bg, color: meta.color }}
                  >
                    {meta.icon}
                    <span>{meta.label}</span>
                  </span>
                </div>
              );
            })()}
            <h1
              className="font-headline text-[22px] leading-[31px] font-semibold m-0"
              style={{ color: "var(--text-primary)" }}
            >
              <SemanticText text={card.frontPrompt} />
            </h1>
          </div>

          {!revealed ? (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="w-full min-h-[48px] rounded-[6px] text-[15px] font-medium cursor-pointer"
              style={{
                backgroundColor: "var(--action-primary-bg)",
                color: "var(--action-primary-text)",
              }}
            >
              Tampilkan jawaban
            </button>
          ) : (
            <div
              className="pt-5 border-t flex flex-col gap-3"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <div>
                <span
                  className="inline-block px-2.5 py-1 rounded-[3px] text-[17px] font-semibold tabular-nums"
                  style={{
                    backgroundColor: "var(--emphasis-deadline-bg)",
                    color: "var(--emphasis-deadline-text)",
                  }}
                >
                  {card.backHighlight ? <SemanticText text={card.backHighlight} /> : null}
                </span>
              </div>

              <p className="text-[15px] leading-[23px] m-0" style={{ color: "var(--text-primary)" }}>
                <SemanticText text={card.backContext} />
              </p>

              {card.clauseIds[0] && (
                <button
                  type="button"
                  onClick={() => onOpenClause(card.clauseIds[0])}
                  className="self-start inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-[4px] border text-[13px] font-medium cursor-pointer"
                  style={{
                    borderColor: "var(--border-hairline)",
                    backgroundColor: "var(--bg-canvas)",
                    color: "var(--text-primary)",
                  }}
                >
                  <IconDoc className="w-3.5 h-3.5" />
                  <span>Buka pasal</span>
                </button>
              )}
            </div>
          )}
        </article>
      </main>

      {revealed && (
        <footer
          className="fixed bottom-0 inset-x-0 border-t"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <div className="w-full max-w-xl mx-auto px-5 py-3 flex flex-col gap-2">
            <span
              className="text-[11px] font-semibold uppercase tracking-[0.8px] text-center"
              style={{ color: "var(--text-muted)" }}
            >
              INGATAN ANDA
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleRate("lupa")}
                className="min-h-[46px] rounded-[6px] border text-[14px] font-semibold cursor-pointer"
                style={{
                  borderColor: "var(--status-error)",
                  color: "var(--status-error)",
                  backgroundColor: "var(--bg-canvas)",
                }}
              >
                Lupa
              </button>
              <button
                type="button"
                onClick={() => handleRate("ragu")}
                className="min-h-[46px] rounded-[6px] border text-[14px] font-semibold cursor-pointer"
                style={{
                  borderColor: "var(--accent-brass)",
                  color: "var(--accent-brass)",
                  backgroundColor: "var(--bg-canvas)",
                }}
              >
                Ragu
              </button>
              <button
                type="button"
                onClick={() => handleRate("ingat")}
                className="min-h-[46px] rounded-[6px] border text-[14px] font-semibold cursor-pointer"
                style={{
                  borderColor: "var(--status-success)",
                  color: "var(--status-success)",
                  backgroundColor: "var(--bg-canvas)",
                }}
              >
                Ingat
              </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};
