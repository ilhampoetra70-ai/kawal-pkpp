import React, { useEffect, useState } from "react";
import { ALL_CHECKLISTS } from "../../core/content-loader";
import {
  getTotalClauseCount,
  isRegistryLoaded,
  loadAllRegulations,
  REGULATION_CATALOG,
  searchRegulationsAsync,
  type IndexedClause,
} from "../../core/regulation-registry";
import { db } from "../../storage/db";
import { BottomSheet } from "../../components/BottomSheet";
import {
  IconBook,
  IconCheck,
  IconClipboard,
  IconClose,
  IconDoc,
  IconSearch,
} from "../../components/Icons";
import type { ChecklistItem } from "../../../schemas/types";

interface WorkToolsTabProps {
  onOpenClause: (clauseId: string) => void;
}

export const WorkToolsTab: React.FC<WorkToolsTabProps> = ({ onOpenClause }) => {
  const [subTab, setSubTab] = useState<"checklist" | "search">("search");

  // Checklist state (persisted in IndexedDB per checklistId)
  const [selectedChecklistId, setSelectedChecklistId] = useState(ALL_CHECKLISTS[0].id);
  const checklist =
    ALL_CHECKLISTS.find((c) => c.id === selectedChecklistId) ?? ALL_CHECKLISTS[0];
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);
  const [exampleItem, setExampleItem] = useState<ChecklistItem | null>(null);

  // Tanya Regulasi (Offline Search across 921 real clauses)
  const [query, setQuery] = useState("");
  const [docFilter, setDocFilter] = useState("all");
  const [results, setResults] = useState<IndexedClause[]>([]);
  const [indexing, setIndexing] = useState(!isRegistryLoaded());

  useEffect(() => {
    setCheckedIds([]);
    setNote("");
    db.checklists.get(checklist.id).then((saved) => {
      if (saved) {
        setCheckedIds(saved.checkedItemIds);
        setNote(saved.note);
      }
    });
  }, [checklist.id]);

  useEffect(() => {
    if (subTab === "search" && !isRegistryLoaded()) {
      setIndexing(true);
      loadAllRegulations().then(() => setIndexing(false));
    }
  }, [subTab]);

  useEffect(() => {
    let cancelled = false;
    if (!query.trim()) {
      setResults([]);
      return;
    }
    searchRegulationsAsync(query, docFilter, 18).then((hits) => {
      if (!cancelled) {
        setResults(hits);
        setIndexing(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [query, docFilter]);

  const totalItems = checklist.sections.reduce((acc, s) => acc + s.items.length, 0);

  const toggleItem = async (id: string) => {
    const next = checkedIds.includes(id)
      ? checkedIds.filter((x) => x !== id)
      : [...checkedIds, id];
    setCheckedIds(next);
    await db.checklists.put({
      checklistId: checklist.id,
      checkedItemIds: next,
      note,
      updatedAt: new Date().toISOString(),
    });
  };

  const saveChecklistNote = async () => {
    await db.checklists.put({
      checklistId: checklist.id,
      checkedItemIds: checkedIds,
      note,
      updatedAt: new Date().toISOString(),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const resetChecklist = async () => {
    setCheckedIds([]);
    setNote("");
    await db.checklists.delete(checklist.id);
  };

  return (
    <div className="flex flex-col gap-6 pt-2">
      {/* Segmented Toggle */}
      <div
        className="grid grid-cols-2 p-1 rounded-[6px] border"
        style={{
          backgroundColor: "var(--bg-subtle)",
          borderColor: "var(--border-hairline)",
        }}
        role="tablist"
        aria-label="Pilih alat kerja"
      >
        {(
          [
            { id: "search", label: "Tanya Regulasi", icon: <IconSearch className="w-4 h-4" /> },
            { id: "checklist", label: "Checklist Dokumen", icon: <IconClipboard className="w-4 h-4" /> },
          ] as const
        ).map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(t.id)}
              className="min-h-[40px] rounded-[4px] inline-flex items-center justify-center gap-2 text-[14px] font-medium cursor-pointer transition-colors"
              style={{
                backgroundColor: active ? "var(--bg-surface)" : "transparent",
                color: active ? "var(--text-primary)" : "var(--text-muted)",
              }}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {subTab === "search" ? (
        <div className="flex flex-col gap-4">
          <header className="flex flex-col gap-1">
            <h1
              className="font-headline text-[24px] leading-[32px] font-semibold m-0"
              style={{ color: "var(--text-primary)" }}
            >
              Tanya Regulasi
            </h1>
            <p className="text-[13px] m-0 tabular-nums" style={{ color: "var(--text-muted)" }}>
              Pencarian offline pada {REGULATION_CATALOG.length} dokumen sumber ({getTotalClauseCount()} pasal &amp; kutipan). Alat bantu belajar, bukan nasihat hukum resmi.
            </p>
          </header>

          {/* Search input & document filter */}
          <div className="flex flex-col gap-2.5">
            <div className="relative">
              <span
                className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: "var(--text-muted)" }}
              >
                <IconSearch />
              </span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari pasal, tenggat, atau istilah (mis. uji petik, kajian awal, ahli pertama)..."
                className="w-full min-h-[48px] pl-10 pr-11 py-2.5 rounded-[6px] border text-[15px]"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-strong)",
                  color: "var(--text-primary)",
                }}
              />
              {query.length > 0 && (
                <button
                  type="button"
                  aria-label="Hapus kata kunci pencarian"
                  onClick={() => setQuery("")}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-[4px] cursor-pointer"
                  style={{ color: "var(--text-muted)" }}
                >
                  <IconClose className="w-4 h-4" />
                </button>
              )}
            </div>

            <select
              aria-label="Filter dokumen regulasi"
              value={docFilter}
              onChange={(e) => setDocFilter(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-[6px] border text-[13px]"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-hairline)",
                color: "var(--text-primary)",
              }}
            >
              <option value="all">Semua {REGULATION_CATALOG.length} dokumen sumber ({getTotalClauseCount()} rujukan)</option>
              {REGULATION_CATALOG.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.shortTitle} ({d.clauseCount} {d.layer === "literatur_pemilu" ? "kutipan" : "pasal"})
                </option>
              ))}
            </select>
          </div>

          {/* Quick suggested searches when empty */}
          {!query.trim() && (
            <div className="flex flex-col gap-2 pt-1">
              <span className="text-[12px] font-medium" style={{ color: "var(--text-muted)" }}>
                Contoh pencarian cepat
              </span>
              <div className="flex flex-wrap gap-2">
                {["ahli pertama", "uji petik", "kajian awal", "syarat formil", "sengketa proses", "tiga bulan"].map(
                  (sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setQuery(sample)}
                      className="min-h-[36px] px-3 py-1 rounded-[4px] border text-[13px] cursor-pointer"
                      style={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-hairline)",
                        color: "var(--text-primary)",
                      }}
                    >
                      {sample}
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {/* Results */}
          {query.trim() && indexing && (
            <div
              className="rounded-[6px] border p-5 text-[14px]"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-hairline)",
                color: "var(--text-muted)",
              }}
            >
              Memuat indeks {getTotalClauseCount()} rujukan...
            </div>
          )}

          {query.trim() && !indexing && results.length === 0 && (
            <div
              className="rounded-[6px] border p-5 text-[14px]"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-hairline)",
                color: "var(--text-muted)",
              }}
            >
              Tidak ditemukan di dokumen sumber.
            </div>
          )}

          {results.length > 0 && (
            <div className="flex flex-col gap-3">
              <span className="text-[12px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                Menampilkan {results.length} pasal paling relevan
              </span>
              {results.map((c) => {
                const isLiterature = c.docLayer === "literatur_pemilu";
                return (
                <article
                  key={c.id}
                  className="rounded-[6px] border border-l-2 p-4 flex flex-col gap-2"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-hairline)",
                    borderLeftColor: isLiterature
                      ? "var(--accent-brass)"
                      : "var(--action-primary-bg)",
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 text-[12px] font-semibold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      <span style={{ color: isLiterature ? "var(--accent-brass)" : "var(--text-muted)" }}>
                        {isLiterature ? (
                          <IconBook className="w-3.5 h-3.5" />
                        ) : (
                          <IconDoc className="w-3.5 h-3.5" />
                        )}
                      </span>
                      <span>
                        {c.articleLabel} · {c.docShortTitle}
                      </span>
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded-[3px] text-[10px] font-semibold uppercase tracking-[0.5px] shrink-0"
                      style={{
                        backgroundColor: isLiterature
                          ? "var(--accent-brass-bg)"
                          : c.docStatus === "berlaku"
                          ? "var(--status-success-bg)"
                          : "var(--bg-subtle)",
                        color: isLiterature
                          ? "var(--accent-brass-text)"
                          : c.docStatus === "berlaku"
                          ? "var(--status-success)"
                          : "var(--text-muted)",
                      }}
                    >
                      {isLiterature
                        ? "Literatur"
                        : c.docStatus === "berlaku"
                        ? "Norma Berlaku"
                        : "Diubah"}
                    </span>
                  </div>
                  <p
                    className="text-[14px] leading-[22px] m-0 line-clamp-3"
                    style={{ color: "var(--text-subtle)" }}
                  >
                    {c.verbatimText}
                  </p>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => onOpenClause(c.id)}
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1 rounded-[4px] border text-[13px] font-medium cursor-pointer"
                      style={{
                        borderColor: "var(--border-hairline)",
                        backgroundColor: "var(--bg-canvas)",
                        color: "var(--text-primary)",
                      }}
                    >
                      <IconDoc className="w-3.5 h-3.5" />
                      <span>
                        {isLiterature ? "Buka kutipan utuh" : "Buka pasal utuh"}
                      </span>
                    </button>
                  </div>
                </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Checklist Dokumen */
        <div className="flex flex-col gap-5">
          {ALL_CHECKLISTS.length > 1 && (
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pilih dokumen checklist">
              {ALL_CHECKLISTS.map((cl) => {
                const active = cl.id === checklist.id;
                return (
                  <button
                    key={cl.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedChecklistId(cl.id)}
                    className="min-h-[40px] px-3 py-1.5 rounded-[4px] border text-[13px] font-medium cursor-pointer"
                    style={{
                      backgroundColor: active ? "var(--action-primary-bg)" : "var(--bg-surface)",
                      color: active ? "var(--action-primary-text)" : "var(--text-subtle)",
                      borderColor: active ? "var(--action-primary-bg)" : "var(--border-hairline)",
                    }}
                  >
                    {cl.shortTitle ?? cl.title}
                  </button>
                );
              })}
            </div>
          )}

          <header className="flex flex-col gap-1">
            <h1
              className="font-headline text-[24px] leading-[32px] font-semibold m-0"
              style={{ color: "var(--text-primary)" }}
            >
              {checklist.title}
            </h1>
            <p className="text-[13px] m-0 tabular-nums" style={{ color: "var(--text-muted)" }}>
              {checkedIds.length} dari {totalItems} syarat terpenuhi · Tersimpan lokal di perangkat
            </p>
          </header>

          <div
            className="w-full h-1.5 rounded-full overflow-hidden"
            style={{ backgroundColor: "var(--bg-subtle)" }}
          >
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${Math.round((checkedIds.length / Math.max(1, totalItems)) * 100)}%`,
                backgroundColor:
                  checkedIds.length === totalItems
                    ? "var(--status-success)"
                    : "var(--action-primary-bg)",
              }}
            />
          </div>

          {checklist.sections.map((sec) => (
            <section
              key={sec.id}
              className="rounded-[6px] border p-4 flex flex-col gap-3"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-hairline)",
              }}
            >
              <h2
                className="font-sans text-[11px] font-semibold uppercase tracking-[0.8px] m-0"
                style={{ color: "var(--text-muted)" }}
              >
                {sec.heading}
              </h2>

              <div className="flex flex-col divide-y" style={{ borderColor: "var(--border-hairline)" }}>
                {sec.items.map((item) => {
                  const checked = checkedIds.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      className="py-3 first:pt-1 last:pb-1 flex items-start gap-3"
                      style={{ borderColor: "var(--border-hairline)" }}
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => toggleItem(item.id)}
                        className="mt-0.5 w-6 h-6 rounded-[4px] border shrink-0 inline-flex items-center justify-center cursor-pointer"
                        style={{
                          backgroundColor: checked ? "var(--status-success)" : "var(--bg-canvas)",
                          borderColor: checked ? "var(--status-success)" : "var(--border-strong)",
                          color: "#ffffff",
                        }}
                      >
                        {checked && <IconCheck className="w-4 h-4" />}
                      </button>

                      <div className="flex-1 flex flex-col gap-1.5">
                        <span
                          className="text-[15px] leading-[22px]"
                          style={{
                            color: checked ? "var(--text-muted)" : "var(--text-primary)",
                            textDecoration: checked ? "line-through" : "none",
                          }}
                        >
                          {item.label}
                        </span>
                        <div className="flex flex-wrap gap-3 text-[12px]">
                          {item.exampleComparison && (
                            <button
                              type="button"
                              onClick={() => setExampleItem(item)}
                              className="underline underline-offset-4 cursor-pointer font-medium"
                              style={{ color: "var(--text-primary)" }}
                            >
                              Lihat contoh benar
                            </button>
                          )}
                          {item.clauseIds[0] && (
                            <button
                              type="button"
                              onClick={() => onOpenClause(item.clauseIds[0])}
                              className="underline underline-offset-4 cursor-pointer"
                              style={{ color: "var(--text-muted)" }}
                            >
                              Dasar hukum
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}

          <div className="flex flex-col gap-2">
            <label
              htmlFor="form-a-note"
              className="text-[12px] font-semibold uppercase tracking-[0.8px]"
              style={{ color: "var(--text-muted)" }}
            >
              Catatan pribadi (hanya lokal, tanpa data rahasia perkara)
            </label>
            <textarea
              id="form-a-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Catat pengingat kelengkapan dokumen..."
              className="w-full rounded-[6px] border p-3 text-[14px]"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-hairline)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={resetChecklist}
              className="min-h-[44px] px-4 rounded-[6px] border text-[14px] font-medium cursor-pointer"
              style={{
                borderColor: "var(--border-strong)",
                color: "var(--text-primary)",
              }}
            >
              Reset
            </button>
            <button
              type="button"
              onClick={saveChecklistNote}
              className="flex-1 min-h-[44px] px-4 rounded-[6px] text-[14px] font-medium cursor-pointer"
              style={{
                backgroundColor: "var(--action-primary-bg)",
                color: "var(--action-primary-text)",
              }}
            >
              {savedNotice ? "Catatan tersimpan" : "Simpan catatan"}
            </button>
          </div>

          <BottomSheet
            open={Boolean(exampleItem)}
            title="Contoh isian Form A"
            onClose={() => setExampleItem(null)}
          >
            {exampleItem?.exampleComparison && (
              <div className="flex flex-col gap-4 text-[14px] leading-[22px]">
                <div
                  className="rounded-[6px] border border-l-2 p-3.5"
                  style={{
                    backgroundColor: "var(--status-success-bg)",
                    borderColor: "var(--border-hairline)",
                    borderLeftColor: "var(--status-success)",
                  }}
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--status-success)" }}>
                    Contoh baik
                  </div>
                  <p className="m-0">{exampleItem.exampleComparison.goodExample}</p>
                </div>
                <div
                  className="rounded-[6px] border border-l-2 p-3.5"
                  style={{
                    backgroundColor: "var(--status-error-bg)",
                    borderColor: "var(--border-hairline)",
                    borderLeftColor: "var(--status-error)",
                  }}
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wider mb-1" style={{ color: "var(--status-error)" }}>
                    Kurang tepat
                  </div>
                  <p className="m-0">{exampleItem.exampleComparison.badExample}</p>
                </div>
                <p className="m-0" style={{ color: "var(--text-muted)" }}>
                  {exampleItem.exampleComparison.whyItMatters}
                </p>
              </div>
            )}
          </BottomSheet>
        </div>
      )}
    </div>
  );
};
