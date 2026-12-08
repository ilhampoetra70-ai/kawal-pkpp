import React, { useEffect, useState } from "react";
import { getClauseByIdAsync, type IndexedClause } from "../core/regulation-registry";
import { BottomSheet } from "./BottomSheet";

interface ClauseSheetProps {
  clauseId: string | null;
  onClose: () => void;
}

export const ClauseSheet: React.FC<ClauseSheetProps> = ({ clauseId, onClose }) => {
  const [clause, setClause] = useState<IndexedClause | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!clauseId) {
      setClause(undefined);
      setLoading(false);
      return;
    }
    setLoading(true);
    getClauseByIdAsync(clauseId).then((res) => {
      if (!cancelled) {
        setClause(res);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [clauseId]);

  return (
    <BottomSheet
      open={Boolean(clauseId)}
      title={clause ? `${clause.articleLabel} · ${clause.docShortTitle}` : "Sumber Pasal"}
      onClose={onClose}
    >
      {loading ? (
        <p className="text-[15px]" style={{ color: "var(--text-muted)" }}>
          Memuat naskah rujukan...
        </p>
      ) : !clause ? (
        <p className="text-[15px]" style={{ color: "var(--text-muted)" }}>
          Pasal tidak ditemukan di dokumen sumber.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <span
              className="px-2 py-0.5 rounded-[3px] font-mono-code tabular-nums border"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--border-hairline)",
                color: "var(--text-subtle)",
              }}
            >
              {clause.id}
            </span>
            <span
              className="px-2 py-0.5 rounded-[3px] font-medium"
              style={{
                backgroundColor:
                  clause.docLayer === "literatur_pemilu" || clause.docStatus !== "berlaku"
                    ? "var(--accent-brass-bg)"
                    : "var(--status-success-bg)",
                color:
                  clause.docLayer === "literatur_pemilu" || clause.docStatus !== "berlaku"
                    ? "var(--accent-brass-text)"
                    : "var(--status-success)",
              }}
            >
              {clause.docLayer === "literatur_pemilu"
                ? "Referensi · DKPP"
                : clause.docStatus === "berlaku"
                ? "Berlaku"
                : "Diubah sebagian"}
            </span>
            <span className="tabular-nums" style={{ color: "var(--text-muted)" }}>
              {clause.docLayer === "literatur_pemilu"
                ? `Terbit ${clause.effectiveDate.slice(0, 4)}`
                : `Efektif ${clause.effectiveDate}`}
            </span>
          </div>

          {clause.sectionTitle && (
            <p
              className="text-[12px] font-semibold uppercase tracking-wider m-0"
              style={{ color: "var(--text-muted)" }}
            >
              {clause.sectionTitle}
            </p>
          )}

          <div
            className="rounded-[6px] border border-l-2 p-4 whitespace-pre-line reading-prose"
            style={{
              backgroundColor: "var(--bg-verbatim)",
              borderColor: "var(--border-hairline)",
              borderLeftColor: "var(--accent-brass)",
              color: "var(--text-primary)",
            }}
          >
            {clause.verbatimText}
          </div>

          <div
            className="flex items-center justify-between gap-3 pt-2 border-t text-[13px]"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <span style={{ color: "var(--text-muted)" }}>
              {clause.docLayer === "literatur_pemilu"
                ? "Sumber bacaan pengayaan (DKPP RI)."
                : "Alat bantu belajar. Rujuk naskah resmi JDIH."}
            </span>
            <a
              href={clause.docSourceUrl}
              target="_blank"
              rel="noreferrer"
              className="shrink-0 font-medium underline underline-offset-4"
              style={{ color: "var(--text-primary)" }}
            >
              {clause.docLayer === "literatur_pemilu" ? "Buka PDF DKPP" : "Buka JDIH"}
            </a>
          </div>
        </div>
      )}
    </BottomSheet>
  );
};
