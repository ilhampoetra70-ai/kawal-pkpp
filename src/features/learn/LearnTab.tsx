import React, { useEffect, useMemo, useRef, useState } from "react";
import type {
  DomainPack,
  StudyFocusTopic,
  UserDomainMastery,
  UserUnitProgress,
} from "../../../schemas/types";
import { getPriorityDomainIds } from "../../core/profile-config";
import { SemanticText } from "../../components/SemanticText";
import {
  IconBook,
  IconBriefcase,
  IconCalendarCheck,
  IconCheck,
  IconChevronRight,
  IconClose,
  IconCompass,
  IconQuizCheck,
  IconScale,
  IconSearch,
  IconShieldCheck,
} from "../../components/Icons";

interface LearnTabProps {
  domains: DomainPack[];
  focusTopics?: StudyFocusTopic[];
  unitProgressMap: Record<string, UserUnitProgress>;
  domainMasteryMap: Record<string, UserDomainMastery>;
  onStartDeepDive: (unitId: string) => void;
  onStartQuiz: (unitId: string) => void;
  onStartCase: (unitId: string) => void;
  onStartModuleCheck: (domainId: string) => void;
}

type FilterKind = "semua" | "utama" | "wawasan" | "lemah";

export const LearnTab: React.FC<LearnTabProps> = ({
  domains,
  focusTopics,
  unitProgressMap,
  domainMasteryMap,
  onStartDeepDive,
  onStartQuiz,
  onStartCase,
  onStartModuleCheck,
}) => {
  const [filter, setFilter] = useState<FilterKind>("semua");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const searchHits = useMemo(() => {
    if (!trimmedQuery) return [];
    const hits: Array<{
      domain: DomainPack;
      unit: DomainPack["units"][number];
      matchHint: string;
    }> = [];
    for (const domain of domains) {
      const domMatches =
        domain.title.toLowerCase().includes(trimmedQuery) ||
        domain.shortSubtitle.toLowerCase().includes(trimmedQuery) ||
        domain.code.toLowerCase().includes(trimmedQuery);
      for (const unit of domain.units) {
        const unitMatch =
          unit.title.toLowerCase().includes(trimmedQuery) ||
          unit.deepDive.title.toLowerCase().includes(trimmedQuery);
        const matchedSec = unit.deepDive.sections.find((s) =>
          s.heading.toLowerCase().includes(trimmedQuery)
        );
        const matchedCase = unit.caseScenarios.find(
          (c) =>
            c.title.toLowerCase().includes(trimmedQuery) ||
            c.caseCode.toLowerCase().includes(trimmedQuery)
        );
        if (domMatches || unitMatch || matchedSec || matchedCase) {
          const matchHint = matchedSec
            ? `Subbab: ${matchedSec.heading}`
            : matchedCase
            ? `Kasus ${matchedCase.caseCode}: ${matchedCase.title}`
            : `${domain.code} · ${domain.title}`;
          hits.push({ domain, unit, matchHint });
        }
      }
    }
    return hits;
  }, [domains, trimmedQuery]);
  const mainDomains = domains.filter((d) => d.stage !== "pengayaan");
  const enrichmentDomains = domains.filter((d) => d.stage === "pengayaan");
  const priorityDomainIds = getPriorityDomainIds(focusTopics);

  const defaultExpanded =
    domains.find(
      (d) => priorityDomainIds.has(d.id) && domainMasteryMap[d.id]?.status !== "tuntas"
    )?.id ??
    mainDomains.find((d) => domainMasteryMap[d.id]?.status !== "tuntas")?.id ??
    mainDomains[0]?.id ??
    domains[0]?.id ??
    null;
  const [expandedDomainId, setExpandedDomainId] = useState<string | null>(defaultExpanded);

  const filteredMain = mainDomains.filter((d) => {
    if (filter === "lemah") return (domainMasteryMap[d.id]?.masteryPercent ?? 0) < 75;
    if (filter === "wawasan") return false;
    return true;
  });

  const showEnrichment =
    enrichmentDomains.length > 0 && (filter === "semua" || filter === "wawasan");

  const renderDomainCard = (domain: DomainPack) => {
    const mastery = domainMasteryMap[domain.id];
    const pct = mastery?.masteryPercent ?? 0;
    const anyDeepDiveDone = domain.units.some(
      (u) => unitProgressMap[u.id]?.deepDiveCompleted
    );
    const isExpanded = expandedDomainId === domain.id;
    const isEnrichment = domain.stage === "pengayaan";
    const isWeak =
      !isEnrichment && (mastery?.status === "belum_tuntas" || (anyDeepDiveDone && pct < 65));
    const deepDiveLabel = isEnrichment ? "Bedah Materi" : "Bedah Regulasi";

    const eyebrowText = isEnrichment
      ? `${domain.code} · PENGAYAAN (OPSIONAL)`
      : `${domain.code} · ${
          domain.workContext === "non_tahapan"
            ? "EKSTENSI NON-TAHAPAN"
            : domain.workContext === "tahapan_pemilu"
            ? "TAHAPAN PEMILU"
            : domain.stage === "fondasi"
            ? "FONDASI HUKUM"
            : "INTI JABATAN"
        }`;

    return (
      <section
        key={domain.id}
        className={`rounded-[6px] border flex flex-col ${
          isExpanded ? "border-l-2" : isEnrichment ? "border-l-2" : ""
        }`}
        style={{
          backgroundColor: isEnrichment ? "var(--bg-verbatim)" : "var(--bg-surface)",
          borderColor: "var(--border-hairline)",
          borderLeftStyle: isEnrichment && !isExpanded ? "dashed" : "solid",
          borderLeftColor: isExpanded
            ? isEnrichment
              ? "var(--accent-brass)"
              : "var(--action-primary-bg)"
            : isEnrichment
            ? "var(--accent-brass)"
            : "var(--border-hairline)",
        }}
      >
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setExpandedDomainId(isExpanded ? null : domain.id)}
          className="w-full text-left p-4 flex items-start justify-between gap-3 cursor-pointer"
        >
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className="inline-flex items-center shrink-0"
                style={{
                  color: isEnrichment ? "var(--accent-brass)" : "var(--text-muted)",
                }}
              >
                {isEnrichment ? (
                  <IconCompass className="w-3.5 h-3.5" />
                ) : domain.workContext === "non_tahapan" ? (
                  <IconCalendarCheck className="w-3.5 h-3.5" />
                ) : (
                  <IconScale className="w-3.5 h-3.5" />
                )}
              </span>
              <span
                className="text-[11px] font-semibold uppercase tracking-[0.8px]"
                style={{
                  color: isEnrichment ? "var(--accent-brass-text)" : "var(--text-muted)",
                }}
              >
                {eyebrowText}
              </span>
              {domain.isCoreForRank && (
                <span
                  className="px-1.5 py-0.5 rounded-[3px] border text-[10px] font-medium"
                  style={{
                    backgroundColor: "var(--bg-subtle)",
                    borderColor: "var(--border-hairline)",
                    color: "var(--text-subtle)",
                  }}
                >
                  Wajib Ukom
                </span>
              )}
              {priorityDomainIds.has(domain.id) && (
                <span
                  className="px-1.5 py-0.5 rounded-[3px] border text-[11px] font-medium"
                  style={{
                    backgroundColor: "var(--accent-brass-bg)",
                    borderColor: "var(--accent-brass)",
                    color: "var(--accent-brass-text)",
                  }}
                >
                  Prioritas
                </span>
              )}
              {isWeak && (
                <span
                  className="px-1.5 py-0.5 rounded-[3px] border text-[11px] font-medium"
                  style={{
                    borderColor: "var(--status-error)",
                    color: "var(--status-error)",
                  }}
                >
                  Titik lemah
                </span>
              )}
            </div>
            <h2
              className="font-headline text-[19px] leading-[26px] font-semibold m-0"
              style={{ color: "var(--text-primary)" }}
            >
              {domain.title}
            </h2>
            <p className="text-[13px] leading-[20px] m-0" style={{ color: "var(--text-muted)" }}>
              {domain.shortSubtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 pt-0.5">
            <span
              className="px-2 py-0.5 rounded-[3px] text-[12px] font-semibold tabular-nums border"
              style={{
                borderColor:
                  pct >= 80
                    ? "var(--status-success)"
                    : pct > 0
                    ? "var(--accent-brass)"
                    : "var(--border-hairline)",
                color:
                  pct >= 80
                    ? "var(--status-success)"
                    : pct > 0
                    ? "var(--accent-brass)"
                    : "var(--text-muted)",
              }}
            >
              {pct >= 80 ? "Tuntas" : `${pct}%`}
            </span>
            <span
              className="transition-transform"
              style={{
                color: "var(--text-muted)",
                transform: isExpanded ? "rotate(90deg)" : "rotate(0deg)",
              }}
            >
              <IconChevronRight className="w-4 h-4" />
            </span>
          </div>
        </button>

        {isExpanded && (
          <div
            className="px-4 pb-4 pt-3 border-t flex flex-col gap-4"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <div
              className="flex flex-col gap-3 pl-3 border-l"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              {domain.units.map((unit) => {
                const up = unitProgressMap[unit.id];
                const deepDiveDone = Boolean(up?.deepDiveCompleted);
                const quizDone = (up?.bestQuizScorePercent ?? 0) >= 80;
                const caseDone = Boolean(up?.caseCompletedWithoutError);

                return (
                  <div key={unit.id} className="flex flex-col gap-2">
                    <p
                      className="text-[14px] font-semibold m-0"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {unit.title}
                    </p>

                    {/* Step 1: Bedah Regulasi / Bedah Materi */}
                    <div
                      className="flex items-center justify-between gap-3 p-3 rounded-[4px] border"
                      style={{
                        backgroundColor: "var(--bg-canvas)",
                        borderColor: "var(--border-hairline)",
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-7 h-7 rounded-[4px] border inline-flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: deepDiveDone
                              ? "var(--status-success-bg)"
                              : "var(--bg-surface)",
                            borderColor: deepDiveDone
                              ? "var(--status-success)"
                              : "var(--border-hairline)",
                            color: deepDiveDone
                              ? "var(--status-success)"
                              : "var(--text-subtle)",
                          }}
                        >
                          {deepDiveDone ? <IconCheck className="w-3.5 h-3.5" /> : <IconBook className="w-3.5 h-3.5" />}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[14px] font-medium" style={{ color: "var(--text-primary)" }}>
                            {deepDiveLabel}
                          </div>
                          <div className="text-[12px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                            {up?.deepDiveLastSectionId && !deepDiveDone
                              ? "Lanjut dari bagian terakhir"
                              : `${unit.estimatedMinutes.deepDive} menit · Fondasi unit`}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onStartDeepDive(unit.id)}
                        className="shrink-0 min-h-[44px] px-4 py-2 rounded-[4px] text-[13px] font-medium cursor-pointer"
                        style={{
                          backgroundColor: deepDiveDone
                            ? "var(--bg-subtle)"
                            : "var(--action-primary-bg)",
                          color: deepDiveDone
                            ? "var(--text-primary)"
                            : "var(--action-primary-text)",
                        }}
                      >
                        {deepDiveDone
                          ? "Baca ulang"
                          : up?.deepDiveLastSectionId
                          ? "Lanjut baca"
                          : "Baca"}
                      </button>
                    </div>

                    {/* Step 2: Kuis Analitis */}
                    <div
                      className="flex items-center justify-between gap-3 p-3 rounded-[4px] border"
                      style={{
                        backgroundColor: "var(--bg-canvas)",
                        borderColor: "var(--border-hairline)",
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-7 h-7 rounded-[4px] border inline-flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: quizDone
                              ? "var(--status-success-bg)"
                              : "var(--bg-surface)",
                            borderColor: quizDone
                              ? "var(--status-success)"
                              : "var(--border-hairline)",
                            color: quizDone
                              ? "var(--status-success)"
                              : "var(--text-subtle)",
                          }}
                        >
                          {quizDone ? <IconCheck className="w-3.5 h-3.5" /> : <IconQuizCheck className="w-3.5 h-3.5" />}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[14px] font-medium" style={{ color: "var(--text-primary)" }}>
                            Kuis Analitis ({unit.quizQuestions.length} soal)
                          </div>
                          <div className="text-[12px] tabular-nums" style={{ color: "var(--text-muted)" }}>
                            {up?.bestQuizScorePercent !== undefined
                              ? `Skor terbaik ${up.bestQuizScorePercent}%`
                              : deepDiveDone
                              ? `${unit.estimatedMinutes.quiz} menit · Tanpa timer`
                              : `Disarankan baca ${deepDiveLabel} dulu`}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onStartQuiz(unit.id)}
                        className="shrink-0 min-h-[44px] px-4 py-2 rounded-[4px] text-[13px] font-medium cursor-pointer border"
                        style={{
                          backgroundColor: deepDiveDone
                            ? "var(--action-primary-bg)"
                            : "transparent",
                          borderColor: deepDiveDone
                            ? "var(--action-primary-bg)"
                            : "var(--border-strong)",
                          color: deepDiveDone
                            ? "var(--action-primary-text)"
                            : "var(--text-primary)",
                        }}
                      >
                        {deepDiveDone ? "Mulai" : "Langsung uji"}
                      </button>
                    </div>

                    {/* Step 3: Simulasi Kasus */}
                    {unit.caseScenarios.length > 0 && (
                      <div
                        className="flex items-center justify-between gap-3 p-3 rounded-[4px] border"
                        style={{
                          backgroundColor: "var(--bg-canvas)",
                          borderColor: "var(--border-hairline)",
                        }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-7 h-7 rounded-[4px] border inline-flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: caseDone
                                ? "var(--status-success-bg)"
                                : "var(--bg-surface)",
                              borderColor: caseDone
                                ? "var(--status-success)"
                                : "var(--border-hairline)",
                              color: caseDone
                                ? "var(--status-success)"
                                : "var(--text-subtle)",
                            }}
                          >
                            {caseDone ? <IconCheck className="w-3.5 h-3.5" /> : <IconBriefcase className="w-3.5 h-3.5" />}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[14px] font-medium" style={{ color: "var(--text-primary)" }}>
                              {unit.caseScenarios[0].caseCode}: {unit.caseScenarios[0].title}
                            </div>
                            <div className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                              {caseDone ? "Selesai sesuai SOP" : "Simulasi kasus fiktif"}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onStartCase(unit.id)}
                          className="shrink-0 min-h-[44px] px-4 py-2 rounded-[4px] border text-[13px] font-medium cursor-pointer"
                          style={{
                            borderColor: "var(--border-strong)",
                            color: "var(--text-primary)",
                          }}
                        >
                          Buka
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Footer row: Cek Tuntas Modul */}
            <div
              className="pt-3 border-t flex items-center justify-between gap-3 text-[13px]"
              style={{ borderColor: "var(--border-hairline)", color: "var(--text-muted)" }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-7 h-7 rounded-[4px] border inline-flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: pct >= 80 ? "var(--status-success-bg)" : "var(--bg-subtle)",
                    borderColor: pct >= 80 ? "var(--status-success)" : "var(--border-hairline)",
                    color: pct >= 80 ? "var(--status-success)" : "var(--accent-brass-text)",
                  }}
                >
                  <IconShieldCheck className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <div className="font-medium" style={{ color: "var(--text-primary)" }}>
                    Cek Tuntas Modul
                  </div>
                  <div className="text-[12px] tabular-nums">
                    {mastery?.lastModuleCheckScore !== undefined
                      ? `Skor terakhir ${mastery.lastModuleCheckScore}% · target ≥ ${domain.moduleMasteryCheck.passScorePercent}%`
                      : `Target ≥ ${domain.moduleMasteryCheck.passScorePercent}% · tanpa buka rujukan`}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={!anyDeepDiveDone}
                onClick={() => onStartModuleCheck(domain.id)}
                className="shrink-0 min-h-[44px] px-3.5 py-2 rounded-[4px] border text-[13px] font-medium disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                style={{
                  borderColor: "var(--border-strong)",
                  backgroundColor: "var(--bg-canvas)",
                  color: "var(--text-primary)",
                }}
              >
                {pct >= 80 ? "Ulangi cek" : "Mulai cek"}
              </button>
            </div>
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="flex flex-col gap-6 pt-2">
      <header className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1 min-w-0">
          <h1
            className="font-headline text-[26px] leading-[34px] font-semibold m-0"
            style={{ color: "var(--text-primary)" }}
          >
            Kurikulum PKPP
          </h1>
          <p className="text-[14px] m-0 tabular-nums" style={{ color: "var(--text-muted)" }}>
            {mainDomains.length} domain utama · {enrichmentDomains.length} cabang pengayaan
          </p>
        </div>

        <button
          type="button"
          aria-label={searchOpen ? "Tutup pencarian materi" : "Cari materi belajar"}
          aria-expanded={searchOpen}
          onClick={() => {
            setSearchOpen((prev) => {
              if (prev) setSearchQuery("");
              return !prev;
            });
          }}
          className="w-11 h-11 rounded-[6px] border inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          style={{
            backgroundColor: searchOpen ? "var(--action-primary-bg)" : "var(--bg-surface)",
            borderColor: searchOpen ? "var(--action-primary-bg)" : "var(--border-hairline)",
            color: searchOpen ? "var(--action-primary-text)" : "var(--text-primary)",
          }}
        >
          {searchOpen ? <IconClose className="w-4 h-4" /> : <IconSearch className="w-4 h-4" />}
        </button>
      </header>

      {searchOpen && (
        <div className="relative">
          <span
            className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: "var(--text-muted)" }}
          >
            <IconSearch className="w-4 h-4" />
          </span>
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari unit, subbab, atau kasus (mis. uji petik, Nash, mediasi)..."
            className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-[6px] border text-[14px]"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              color: "var(--text-primary)",
            }}
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              aria-label="Hapus kata kunci"
              onClick={() => setSearchQuery("")}
              className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-[4px] cursor-pointer"
              style={{ color: "var(--text-muted)" }}
            >
              <IconClose className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {trimmedQuery ? (
        <section aria-label="Hasil pencarian materi" className="flex flex-col gap-3">
          <span className="text-[12px] tabular-nums" style={{ color: "var(--text-muted)" }}>
            {searchHits.length > 0
              ? `Ditemukan ${searchHits.length} unit materi cocok`
              : `Tidak ada materi yang cocok dengan “${searchQuery.trim()}”.`}
          </span>

          {searchHits.map(({ domain, unit, matchHint }) => (
            <article
              key={unit.id}
              className="rounded-[6px] border border-l-2 p-4 flex flex-col gap-3"
              style={{
                backgroundColor:
                  domain.stage === "pengayaan" ? "var(--bg-verbatim)" : "var(--bg-surface)",
                borderColor: "var(--border-hairline)",
                borderLeftColor:
                  domain.stage === "pengayaan"
                    ? "var(--accent-brass)"
                    : "var(--action-primary-bg)",
              }}
            >
              <div className="flex flex-col gap-1">
                <span
                  className="text-[11px] font-semibold uppercase tracking-[0.7px]"
                  style={{
                    color:
                      domain.stage === "pengayaan"
                        ? "var(--accent-brass-text)"
                        : "var(--text-muted)",
                  }}
                >
                  {domain.code} · {domain.title}
                </span>
                <h2
                  className="font-headline text-[17px] leading-[24px] font-semibold m-0"
                  style={{ color: "var(--text-primary)" }}
                >
                  <SemanticText text={unit.title} />
                </h2>
                <p className="text-[12px] leading-[18px] m-0" style={{ color: "var(--text-muted)" }}>
                  <SemanticText text={matchHint} />
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onStartDeepDive(unit.id)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-[4px] inline-flex items-center gap-1.5 text-[13px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: "var(--action-primary-bg)",
                    color: "var(--action-primary-text)",
                  }}
                >
                  <IconBook className="w-3.5 h-3.5" />
                  <span>Baca</span>
                </button>
                <button
                  type="button"
                  onClick={() => onStartQuiz(unit.id)}
                  className="min-h-[40px] px-3 py-1.5 rounded-[4px] border inline-flex items-center gap-1.5 text-[13px] font-medium cursor-pointer"
                  style={{
                    borderColor: "var(--border-strong)",
                    backgroundColor: "var(--bg-canvas)",
                    color: "var(--text-primary)",
                  }}
                >
                  <IconQuizCheck className="w-3.5 h-3.5" />
                  <span>Kuis</span>
                </button>
                {unit.caseScenarios.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onStartCase(unit.id)}
                    className="min-h-[40px] px-3 py-1.5 rounded-[4px] border inline-flex items-center gap-1.5 text-[13px] font-medium cursor-pointer"
                    style={{
                      borderColor: "var(--border-strong)",
                      backgroundColor: "var(--bg-canvas)",
                      color: "var(--text-primary)",
                    }}
                  >
                    <IconBriefcase className="w-3.5 h-3.5" />
                    <span>Kasus</span>
                  </button>
                )}
              </div>
            </article>
          ))}
        </section>
      ) : (
        <>
          {/* Segmented Filter Bar — 1 baris simetris & hemat ruang */}
      <div
        className="grid grid-cols-4 p-1 rounded-[6px] border"
        style={{
          backgroundColor: "var(--bg-subtle)",
          borderColor: "var(--border-hairline)",
        }}
        role="tablist"
        aria-label="Filter kurikulum"
      >
        {(
          [
            { id: "semua", label: "Semua" },
            { id: "utama", label: "Utama" },
            { id: "wawasan", label: "Wawasan" },
            { id: "lemah", label: "Lemah" },
          ] as const
        ).map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f.id)}
              className="min-h-[38px] px-1.5 rounded-[4px] text-[13px] font-medium cursor-pointer transition-colors text-center truncate"
              style={{
                backgroundColor: active ? "var(--bg-surface)" : "transparent",
                color: active ? "var(--text-primary)" : "var(--text-muted)",
              }}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {filter === "lemah" && filteredMain.length === 0 && (
        <div
          className="rounded-[6px] border p-4 text-[13px]"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-hairline)",
            color: "var(--text-muted)",
          }}
        >
          Seluruh domain utama sudah mencapai penguasaan di atas 75%.
        </div>
      )}

      {/* Jalur Utama Kurikulum */}
      {filteredMain.length > 0 && (
        <div className="flex flex-col gap-3">
          {filteredMain.map((domain) => renderDomainCard(domain))}
        </div>
      )}

      {/* Cabang Pengayaan (Di luar learning tree utama) */}
      {showEnrichment && (
        <div
          className={`flex flex-col gap-3 ${
            filteredMain.length > 0 ? "border-t pt-6 mt-1" : ""
          }`}
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <div className="flex flex-col gap-0.5">
            <span
              className="text-[11px] font-semibold uppercase tracking-[0.8px]"
              style={{ color: "var(--accent-brass-text)" }}
            >
              CABANG PENGAYAAN · OPSIONAL
            </span>
            <p className="text-[13px] m-0" style={{ color: "var(--text-muted)" }}>
              Wawasan filsafat, etika, dan analisis strategis di luar jalur wajib kenaikan jenjang.
            </p>
          </div>
          {enrichmentDomains.map((domain) => renderDomainCard(domain))}
        </div>
      )}
        </>
      )}
    </div>
  );
};
