import React, { useEffect, useState } from "react";
import type {
  DeepDiveVisualBlock,
  LegalCascadeLayer,
  StudyUnit,
} from "../../../schemas/types";
import {
  getClauseByIdSync,
  isRegistryLoaded,
  loadAllRegulations,
} from "../../core/regulation-registry";
import { SemanticText } from "../../components/SemanticText";
import { VisualBlockRenderer } from "../../components/DeepDiveVisuals";
import { BottomSheet } from "../../components/BottomSheet";
import { IconChevronRight, IconClose, IconDoc } from "../../components/Icons";

interface DeepDiveScreenProps {
  unit: StudyUnit;
  initialSectionId?: string;
  onSectionChange?: (sectionId: string) => void;
  onExit: () => void;
  onCompleteAndOpenQuiz: () => void;
  onOpenClause: (clauseId: string) => void;
  onOpenSettings: () => void;
}

const LAYER_LABELS: Record<LegalCascadeLayer, string> = {
  uu_pemilu: "UU Pemilu",
  uu_pilkada: "UU Pilkada",
  perbawaslu: "Perbawaslu",
  pkpu: "PKPU",
  permenpan_pkpp: "Tugas PKPP",
  sop_internal: "SOP",
  peraturan_dkpp: "Peraturan DKPP",
  literatur_pemilu: "Filsafat Pemilu",
};

export const DeepDiveScreen: React.FC<DeepDiveScreenProps> = ({
  unit,
  initialSectionId,
  onSectionChange,
  onExit,
  onCompleteAndOpenQuiz,
  onOpenClause,
  onOpenSettings,
}) => {
  const { deepDive } = unit;
  const initialIndex = initialSectionId
    ? Math.max(
        0,
        deepDive.sections.findIndex((s) => s.id === initialSectionId)
      )
    : 0;
  const [secIdx, setSecIdx] = useState(initialIndex);
  const [tocOpen, setTocOpen] = useState(false);
  const [regReady, setRegReady] = useState(isRegistryLoaded());

  useEffect(() => {
    if (!regReady) {
      loadAllRegulations().then(() => setRegReady(true));
    }
  }, [regReady]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    const currentSection = deepDive.sections[secIdx];
    if (currentSection && onSectionChange) {
      onSectionChange(currentSection.id);
    }
  }, [secIdx, deepDive.sections, onSectionChange]);

  const section = deepDive.sections[secIdx];
  const total = deepDive.sections.length;
  const isLast = secIdx >= total - 1;
  const progressPct = Math.round(((secIdx + 1) / total) * 100);

  const visualBlocks = section.visualBlocks ?? [];
  const getBlockSlot = (b: DeepDiveVisualBlock) =>
    b.afterParagraph ?? (b.kind === "key_metrics" ? 0 : 1);
  const blocksAt = (slot: number) =>
    visualBlocks.filter((b) => getBlockSlot(b) === slot);
  const trailingBlocks = visualBlocks.filter(
    (b) => getBlockSlot(b) > section.paragraphs.length
  );

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Focus Mode Top Bar — No bottom nav, no XP, no timer */}
      <header className="w-full max-w-xl mx-auto px-5 pt-4 pb-2 flex items-center gap-2">
        <button
          type="button"
          onClick={onExit}
          aria-label="Tutup bedah regulasi"
          className="-ml-2 inline-flex items-center justify-center w-11 h-11 shrink-0 rounded-[4px] cursor-pointer"
          style={{ color: "var(--text-primary)" }}
        >
          <IconClose className="w-5 h-5" />
        </button>

        <div
          className="flex-1 h-1.5 rounded-full overflow-hidden"
          style={{ backgroundColor: "var(--bg-subtle)" }}
          role="progressbar"
          aria-label="Kemajuan bacaan"
          aria-valuenow={secIdx + 1}
          aria-valuemin={1}
          aria-valuemax={total}
        >
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${progressPct}%`, backgroundColor: "var(--accent-brass)" }}
          />
        </div>

        <button
          type="button"
          onClick={() => setTocOpen(true)}
          className="shrink-0 min-h-[44px] px-3 rounded-[4px] border text-[13px] font-medium cursor-pointer"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-hairline)",
            color: "var(--text-primary)",
          }}
        >
          Daftar isi
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Tampilan baca"
          className="shrink-0 w-11 h-11 rounded-[4px] border font-headline text-[15px] font-semibold cursor-pointer"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-hairline)",
            color: "var(--text-primary)",
          }}
        >
          Aa
        </button>
      </header>

      {/* Legal Cascade Breadcrumb */}
      <nav
        aria-label="Hierarki regulasi"
        className="w-full max-w-xl mx-auto px-5 py-1.5 flex items-center gap-1.5 flex-wrap"
      >
        {deepDive.legalCascadeOrder.map((layer, i) => {
          const active = section.layer === layer;
          return (
            <React.Fragment key={layer}>
              {i > 0 && (
                <span style={{ color: "var(--text-muted)" }}>
                  <IconChevronRight className="w-3.5 h-3.5" />
                </span>
              )}
              <span
                className="px-2.5 py-0.5 rounded-[4px] text-[12px] font-medium border"
                style={{
                  backgroundColor: active ? "var(--accent-brass-bg)" : "transparent",
                  borderColor: active ? "var(--accent-brass)" : "transparent",
                  color: active ? "var(--accent-brass-text)" : "var(--text-muted)",
                }}
              >
                {LAYER_LABELS[layer]}
              </span>
            </React.Fragment>
          );
        })}
      </nav>

      {/* Editorial Reading Column */}
      <main className="flex-1 w-full max-w-xl mx-auto px-5 pt-4 pb-28 flex flex-col gap-5">
        <h1
          className="font-headline text-[24px] leading-[32px] font-semibold m-0"
          style={{ color: "var(--text-primary)" }}
        >
          {deepDive.title}
        </h1>

        {secIdx === 0 && deepDive.workplaceTrigger && (
          <div
            className="rounded-[6px] border border-l-2 p-4 flex flex-col gap-1.5"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-hairline)",
              borderLeftColor: "var(--action-primary-bg)",
            }}
          >
            <span
              className="text-[11px] font-semibold uppercase tracking-[0.8px]"
              style={{ color: "var(--text-muted)" }}
            >
              SITUASI DI MEJA KERJA
            </span>
            <p className="text-[14px] leading-[22px] m-0" style={{ color: "var(--text-primary)" }}>
              <SemanticText text={deepDive.workplaceTrigger} />
            </p>
          </div>
        )}

        <section className="flex flex-col gap-3">
          <h2
            className="font-headline text-[19px] leading-[26px] font-semibold m-0"
            style={{ color: "var(--text-primary)" }}
          >
            {section.heading}
          </h2>

          {blocksAt(0).map((block, bIdx) => (
            <VisualBlockRenderer key={`v0-${bIdx}`} block={block} />
          ))}

          {section.paragraphs.map((p, idx) => (
            <React.Fragment key={idx}>
              <p
                className="reading-prose m-0"
                style={{ color: "var(--text-primary)" }}
              >
                <SemanticText text={p} />
              </p>
              {blocksAt(idx + 1).map((block, bIdx) => (
                <VisualBlockRenderer key={`v${idx + 1}-${bIdx}`} block={block} />
              ))}
            </React.Fragment>
          ))}

          {trailingBlocks.map((block, bIdx) => (
            <VisualBlockRenderer key={`vt-${bIdx}`} block={block} />
          ))}
        </section>

        {/* Optional comparison table */}
        {section.comparisonTable && (
          <div
            className="rounded-[6px] border overflow-hidden"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-hairline)",
            }}
          >
            <div
              className="grid grid-cols-2 border-b text-[12px] font-semibold uppercase tracking-wider"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--border-hairline)",
                color: "var(--text-subtle)",
              }}
            >
              <div className="p-3 border-r" style={{ borderColor: "var(--border-hairline)" }}>
                {section.comparisonTable.leftHeader}
              </div>
              <div className="p-3">{section.comparisonTable.rightHeader}</div>
            </div>
            {section.comparisonTable.rows.map((r, i) => (
              <div
                key={i}
                className="grid grid-cols-2 border-b last:border-b-0 text-[14px] leading-[21px]"
                style={{ borderColor: "var(--border-hairline)" }}
              >
                <div className="p-3 border-r" style={{ borderColor: "var(--border-hairline)" }}>
                  <SemanticText text={r.left} />
                </div>
                <div className="p-3">
                  <SemanticText text={r.right} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Verbatim Law Box */}
        {section.verbatimClauseIds.map((cid) => {
          const clause = regReady ? getClauseByIdSync(cid) : undefined;
          if (!clause) {
            return (
              <aside
                key={cid}
                className="rounded-[6px] border border-l-2 p-4 text-[13px]"
                style={{
                  backgroundColor: "var(--bg-verbatim)",
                  borderColor: "var(--border-hairline)",
                  borderLeftColor: "var(--accent-brass)",
                  color: "var(--text-muted)",
                }}
              >
                Memuat naskah pasal ({cid})...
              </aside>
            );
          }
          return (
            <aside
              key={cid}
              aria-label={`Bunyi pasal asli ${clause.articleLabel}`}
              className="rounded-[6px] border border-l-2 p-4 flex flex-col gap-2.5"
              style={{
                backgroundColor: "var(--bg-verbatim)",
                borderColor: "var(--border-hairline)",
                borderLeftColor: "var(--accent-brass)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="font-mono-code text-[12px] uppercase tabular-nums"
                  style={{ color: "var(--text-muted)" }}
                >
                  {clause.docLayer === "literatur_pemilu"
                    ? `KUTIPAN SUMBER · ${clause.articleLabel}`
                    : `BUNYI PASAL ASLI · ${clause.articleLabel}`}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenClause(cid)}
                  className="inline-flex items-center gap-1 text-[12px] font-medium underline underline-offset-4 cursor-pointer"
                  style={{ color: "var(--text-primary)" }}
                >
                  <IconDoc className="w-3.5 h-3.5" />
                  <span>
                    {clause.docLayer === "literatur_pemilu"
                      ? "Buka kutipan utuh"
                      : "Buka pasal utuh"}
                  </span>
                </button>
              </div>
              <blockquote
                className="m-0 pl-3 border-l font-headline text-[15px] leading-[25px] line-clamp-5"
                style={{ borderColor: "var(--border-strong)", color: "var(--text-primary)" }}
              >
                {clause.verbatimText}
              </blockquote>
            </aside>
          );
        })}

        {/* Critical Notes */}
        {section.criticalNotes.length > 0 && (
          <div
            className="rounded-[6px] border border-l-2 p-4 flex flex-col gap-2"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-hairline)",
              borderLeftColor: "var(--status-error)",
            }}
          >
            <span
              className="text-[11px] font-semibold uppercase tracking-[0.8px]"
              style={{ color: "var(--status-error)" }}
            >
              PERHATIKAN DETAIL &amp; PENGECUALIAN
            </span>
            <ul className="m-0 pl-4 flex flex-col gap-1.5 text-[14px] leading-[22px]">
              {section.criticalNotes.map((note, idx) => (
                <li key={idx}>
                  <SemanticText text={note} />
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Critical Perspective (Doktrin vs Hukum Positif) */}
        {section.criticalPerspective && (
          <div
            className="rounded-[6px] border border-l-2 p-4 flex flex-col gap-1.5"
            style={{
              backgroundColor: "var(--bg-subtle)",
              borderColor: "var(--border-hairline)",
              borderLeftColor: "var(--accent-brass)",
            }}
          >
            <span
              className="text-[11px] font-semibold uppercase tracking-[0.8px]"
              style={{ color: "var(--accent-brass-text)" }}
            >
              {unit.domainId === "w01-filsafat-pemilu" || section.layer === "literatur_pemilu"
                ? "CATATAN BACA KRITIS · DOKTRIN VS HUKUM POSITIF"
                : "CATATAN PRAKTIK & JEBAKAN LAPANGAN"}
            </span>
            <p
              className="text-[14px] leading-[22px] m-0"
              style={{ color: "var(--text-primary)" }}
            >
              <SemanticText text={section.criticalPerspective} />
            </p>
          </div>
        )}
      </main>

      {/* Bottom Sticky Bar */}
      <footer
        className="fixed bottom-0 inset-x-0 border-t"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-hairline)",
        }}
      >
        <div className="w-full max-w-xl mx-auto px-5 py-3 flex items-center justify-between gap-4">
          <span
            className="text-[13px] font-medium tabular-nums"
            style={{ color: "var(--text-muted)" }}
          >
            Bagian {secIdx + 1} dari {total}
          </span>
          <div className="flex items-center gap-2">
            {secIdx > 0 && (
              <button
                type="button"
                onClick={() => setSecIdx((s) => Math.max(0, s - 1))}
                className="min-h-[44px] px-3.5 rounded-[6px] border text-[14px] font-medium cursor-pointer"
                style={{
                  borderColor: "var(--border-strong)",
                  color: "var(--text-primary)",
                }}
              >
                Sebelumnya
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (!isLast) setSecIdx((s) => s + 1);
                else onCompleteAndOpenQuiz();
              }}
              className="min-h-[44px] px-4 rounded-[6px] text-[14px] font-medium cursor-pointer"
              style={{
                backgroundColor: "var(--action-primary-bg)",
                color: "var(--action-primary-text)",
              }}
            >
              {isLast ? "Selesai & Buka Kuis" : "Lanjut"}
            </button>
          </div>
        </div>
      </footer>

      {/* Daftar Isi Sheet */}
      <BottomSheet open={tocOpen} title="Daftar isi" onClose={() => setTocOpen(false)}>
        <div className="flex flex-col gap-2">
          {deepDive.sections.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setSecIdx(idx);
                setTocOpen(false);
              }}
              className="w-full text-left min-h-[48px] px-3.5 py-2.5 rounded-[6px] border flex items-center justify-between gap-2 cursor-pointer"
              style={{
                backgroundColor: idx === secIdx ? "var(--bg-subtle)" : "var(--bg-canvas)",
                borderColor: idx === secIdx ? "var(--accent-brass)" : "var(--border-hairline)",
                color: "var(--text-primary)",
              }}
            >
              <span className="text-[14px] font-medium">{s.heading}</span>
              <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                {LAYER_LABELS[s.layer]}
              </span>
            </button>
          ))}
        </div>
      </BottomSheet>
    </div>
  );
};
