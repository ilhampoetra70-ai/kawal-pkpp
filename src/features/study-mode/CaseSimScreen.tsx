import React, { useMemo, useRef, useState } from "react";
import type { CaseChoice, CaseScenario } from "../../../schemas/types";
import { SemanticText } from "../../components/SemanticText";
import { VisualBlockRenderer } from "../../components/DeepDiveVisuals";
import { BottomSheet } from "../../components/BottomSheet";
import { IconBriefcase, IconClipboard, IconClose, IconDoc, IconDossierSeal } from "../../components/Icons";

interface CaseSimScreenProps {
  scenario: CaseScenario;
  onExit: () => void;
  onFinish: (compliantAll: boolean) => void;
  onOpenClause: (clauseId: string) => void;
  onOpenChecklist?: (checklistId: string) => void;
}

function shuffleChoices(choices: readonly CaseChoice[], salt: string): CaseChoice[] {
  const arr = [...choices];
  let h = 2166136261;
  for (let i = 0; i < salt.length; i++) {
    h ^= salt.charCodeAt(i);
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

export const CaseSimScreen: React.FC<CaseSimScreenProps> = ({
  scenario,
  onExit,
  onFinish,
  onOpenClause,
  onOpenChecklist,
}) => {
  const sessionSalt = useRef(Math.floor(Math.random() * 1e6).toString());
  const [nodeId, setNodeId] = useState(scenario.entryNodeId);
  const [chosen, setChosen] = useState<CaseChoice | null>(null);
  const [hadError, setHadError] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [decisionTrail, setDecisionTrail] = useState<
    Array<{ stepNumber: number; isSopCompliant: boolean }>
  >([]);
  const [completedSummary, setCompletedSummary] = useState<{
    compliantAll: boolean;
  } | null>(null);

  const node = scenario.nodes[nodeId];

  const shuffledNodeChoices = useMemo(() => {
    if (!node) return [];
    return shuffleChoices(node.choices, `${scenario.id}:${node.id}:${sessionSalt.current}`);
  }, [node, scenario.id]);

  if (!node) return null;

  const handleChoose = (choice: CaseChoice) => {
    setChosen(choice);
    if (!choice.isSopCompliant) setHadError(true);
  };

  const handleContinue = () => {
    if (!chosen) return;
    setDecisionTrail((prev) => [
      ...prev,
      { stepNumber: node.stepNumber, isSopCompliant: chosen.isSopCompliant },
    ]);
    if (chosen.nextNodeId && scenario.nodes[chosen.nextNodeId]) {
      setNodeId(chosen.nextNodeId);
      setChosen(null);
      window.scrollTo({ top: 0, behavior: "instant" });
    } else {
      setCompletedSummary({ compliantAll: !hadError && chosen.isSopCompliant });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  };

  if (completedSummary) {
    return (
      <div className="min-h-dvh flex flex-col">
        <header className="w-full max-w-xl mx-auto px-5 pt-4 pb-2 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onFinish(completedSummary.compliantAll)}
            aria-label="Selesai simulasi kasus"
            className="-ml-2 inline-flex items-center justify-center w-11 h-11 rounded-[4px] cursor-pointer"
            style={{ color: "var(--text-primary)" }}
          >
            <IconClose className="w-5 h-5" />
          </button>
          <span
            className="font-mono-code text-[12px] uppercase"
            style={{ color: "var(--text-muted)" }}
          >
            {scenario.caseCode} · SELESAI
          </span>
        </header>

        <main className="flex-1 w-full max-w-xl mx-auto px-5 py-8 flex flex-col justify-center">
          <article
            className="reward-card-enter rounded-[6px] border border-t-[3px] p-6 flex flex-col items-center text-center gap-5"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-hairline)",
              borderTopColor: completedSummary.compliantAll
                ? "var(--status-success)"
                : "var(--accent-brass)",
            }}
          >
            <div
              className="reward-seal-enter w-16 h-16 rounded-full border-2 flex items-center justify-center"
              style={{
                borderColor: completedSummary.compliantAll
                  ? "var(--status-success)"
                  : "var(--accent-brass)",
                backgroundColor: completedSummary.compliantAll
                  ? "var(--status-success-bg)"
                  : "var(--accent-brass-bg)",
                color: completedSummary.compliantAll
                  ? "var(--status-success)"
                  : "var(--accent-brass)",
              }}
            >
              <IconDossierSeal className="w-11 h-11" />
            </div>

            <div className="flex flex-col gap-1.5">
              <span
                className="font-mono-code text-[11px] font-semibold uppercase tracking-[0.8px]"
                style={{
                  color: completedSummary.compliantAll
                    ? "var(--status-success)"
                    : "var(--accent-brass-text)",
                }}
              >
                {completedSummary.compliantAll
                  ? "SESUAI SOP TANPA REVISI"
                  : "SIMULASI SELESAI DENGAN REVISI"}
              </span>
              <h1
                className="font-headline text-[24px] leading-[32px] font-semibold m-0"
                style={{ color: "var(--text-primary)" }}
              >
                Simulasi Kasus Tuntas
              </h1>
              <p className="text-[14px] leading-[21px] m-0" style={{ color: "var(--text-subtle)" }}>
                <SemanticText text={scenario.title} />
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {completedSummary.compliantAll && (
                <span
                  className="px-2.5 py-1 rounded-[4px] border font-mono-code text-[12px] font-semibold tabular-nums"
                  style={{
                    backgroundColor: "var(--accent-brass-bg)",
                    borderColor: "var(--accent-brass)",
                    color: "var(--accent-brass-text)",
                  }}
                >
                  +50 XP SOP tepat
                </span>
              )}
              {decisionTrail.map((d, i) => (
                <span
                  key={i}
                  className="px-2 py-1 rounded-[4px] text-[11px] font-semibold tabular-nums border"
                  style={{
                    backgroundColor: d.isSopCompliant
                      ? "var(--status-success-bg)"
                      : "var(--status-error-bg)",
                    borderColor: d.isSopCompliant
                      ? "var(--status-success)"
                      : "var(--status-error)",
                    color: d.isSopCompliant
                      ? "var(--status-success)"
                      : "var(--status-error)",
                  }}
                >
                  Tahap {d.stepNumber} · {d.isSopCompliant ? "SOP" : "Revisi"}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onFinish(completedSummary.compliantAll)}
              className="w-full min-h-[48px] px-5 py-3 rounded-[6px] text-[15px] font-medium cursor-pointer"
              style={{
                backgroundColor: "var(--action-primary-bg)",
                color: "var(--action-primary-text)",
              }}
            >
              Kembali ke Ruang Belajar
            </button>
          </article>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="w-full max-w-xl mx-auto px-5 pt-4 pb-2 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExit}
          aria-label="Tutup simulasi kasus"
          className="-ml-2 inline-flex items-center justify-center w-11 h-11 rounded-[4px] cursor-pointer"
          style={{ color: "var(--text-primary)" }}
        >
          <IconClose className="w-5 h-5" />
        </button>
        <span
          className="font-mono-code text-[12px] uppercase tabular-nums"
          style={{ color: "var(--text-muted)" }}
        >
          {scenario.caseCode} · TAHAP {node.stepNumber}
        </span>
      </header>

      <main className="flex-1 w-full max-w-xl mx-auto px-5 pt-3 pb-28 flex flex-col gap-5">
        {decisionTrail.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap" aria-label="Jejak keputusan">
            <span className="text-[11px] font-semibold uppercase tracking-[0.8px]" style={{ color: "var(--text-muted)" }}>
              Jejak keputusan:
            </span>
            {decisionTrail.map((d, i) => (
              <span
                key={i}
                className="px-2 py-0.5 rounded-[3px] text-[11px] font-semibold tabular-nums border"
                style={{
                  backgroundColor: d.isSopCompliant
                    ? "var(--status-success-bg)"
                    : "var(--status-error-bg)",
                  borderColor: d.isSopCompliant
                    ? "var(--status-success)"
                    : "var(--status-error)",
                  color: d.isSopCompliant
                    ? "var(--status-success)"
                    : "var(--status-error)",
                }}
              >
                T{d.stepNumber} · {d.isSopCompliant ? "SOP" : "Revisi"}
              </span>
            ))}
          </div>
        )}

        <article
          className="rounded-[6px] border border-t-2 p-5 flex flex-col gap-3"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-hairline)",
            borderTopColor: "var(--action-primary-bg)",
          }}
        >
          <span
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.8px]"
            style={{ color: "var(--text-muted)" }}
          >
            <IconBriefcase className="w-3.5 h-3.5" />
            <span>BERKAS KASUS FIKTIF</span>
          </span>
          <h1
            className="font-headline text-[22px] leading-[30px] font-semibold m-0"
            style={{ color: "var(--text-primary)" }}
          >
            {scenario.title}
          </h1>
          <p className="reading-prose m-0" style={{ color: "var(--text-primary)" }}>
            <SemanticText text={node.situationText} />
          </p>

          {node.visualBlock && <VisualBlockRenderer block={node.visualBlock} />}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {node.attachments && node.attachments.length > 0 && (
              <button
                type="button"
                onClick={() => setAttachOpen(true)}
                className="inline-flex items-center gap-2 min-h-[40px] px-3 rounded-[4px] border text-[13px] font-medium cursor-pointer"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-hairline)",
                  color: "var(--text-primary)",
                }}
              >
                <IconDoc className="w-4 h-4" />
                <span>Berkas terlampir ({node.attachments.length})</span>
              </button>
            )}

            {scenario.relatedChecklistId && onOpenChecklist && (
              <button
                type="button"
                onClick={() => onOpenChecklist(scenario.relatedChecklistId!)}
                className="inline-flex items-center gap-2 min-h-[40px] px-3 rounded-[4px] border text-[13px] font-medium cursor-pointer"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-hairline)",
                  color: "var(--text-primary)",
                }}
              >
                <IconClipboard className="w-4 h-4" />
                <span>Buka checklist</span>
              </button>
            )}
          </div>
        </article>

        {!chosen ? (
          <section className="flex flex-col gap-2.5">
            <span
              className="text-[11px] font-semibold uppercase tracking-[0.8px]"
              style={{ color: "var(--text-muted)" }}
            >
              PILIH LANGKAH KERJA
            </span>
            {shuffledNodeChoices.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => handleChoose(ch)}
                className="w-full text-left min-h-[56px] p-4 rounded-[6px] border text-[15px] leading-[22px] font-medium cursor-pointer transition-colors"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-strong)",
                  color: "var(--text-primary)",
                }}
              >
                {ch.label}
              </button>
            ))}
          </section>
        ) : (
          <section
            className="rounded-[6px] border border-l-2 p-5 flex flex-col gap-3"
            style={{
              backgroundColor: chosen.isSopCompliant
                ? "var(--status-success-bg)"
                : "var(--status-error-bg)",
              borderColor: "var(--border-hairline)",
              borderLeftColor: chosen.isSopCompliant
                ? "var(--status-success)"
                : "var(--status-error)",
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-[12px] font-semibold uppercase tracking-[0.8px]"
                style={{
                  color: chosen.isSopCompliant
                    ? "var(--status-success)"
                    : "var(--status-error)",
                }}
              >
                {chosen.isSopCompliant ? "SESUAI SOP" : "PERLU DIPERBAIKI"}
              </span>
              {chosen.clauseIds[0] && (
                <button
                  type="button"
                  onClick={() => onOpenClause(chosen.clauseIds[0])}
                  className="text-[12px] font-medium underline underline-offset-4 cursor-pointer"
                  style={{ color: "var(--text-primary)" }}
                >
                  Buka dasar hukum
                </button>
              )}
            </div>
            <p className="text-[15px] leading-[23px] m-0">
              <SemanticText text={chosen.consequenceText} />
            </p>
            <p className="text-[14px] leading-[21px] m-0" style={{ color: "var(--text-subtle)" }}>
              <SemanticText text={chosen.sopFeedback} />
            </p>
            <div className="mt-1 flex items-center gap-2.5">
              {!chosen.isSopCompliant && (
                <button
                  type="button"
                  onClick={() => setChosen(null)}
                  className="min-h-[46px] px-4 rounded-[6px] border text-[14px] font-medium cursor-pointer"
                  style={{
                    borderColor: "var(--border-strong)",
                    backgroundColor: "var(--bg-surface)",
                    color: "var(--text-primary)",
                  }}
                >
                  Coba ulang langkah
                </button>
              )}
              <button
                type="button"
                onClick={handleContinue}
                className="flex-1 min-h-[46px] rounded-[6px] text-[15px] font-medium cursor-pointer"
                style={{
                  backgroundColor: "var(--action-primary-bg)",
                  color: "var(--action-primary-text)",
                }}
              >
                {chosen.nextNodeId ? "Tahap berikutnya" : "Selesai kasus"}
              </button>
            </div>
          </section>
        )}
      </main>

      <BottomSheet
        open={attachOpen}
        title="Berkas terlampir"
        onClose={() => setAttachOpen(false)}
      >
        <div className="flex flex-col gap-3">
          {(node.attachments ?? []).map((att) => (
            <div
              key={att.id}
              className="rounded-[6px] border p-3.5 flex flex-col gap-1"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-hairline)",
              }}
            >
              <span className="text-[14px] font-semibold">{att.title}</span>
              <p className="text-[14px] leading-[22px] m-0" style={{ color: "var(--text-subtle)" }}>
                <SemanticText text={att.summary} />
              </p>
            </div>
          ))}
        </div>
      </BottomSheet>
    </div>
  );
};
