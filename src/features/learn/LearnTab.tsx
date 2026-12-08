import React, { useState } from "react";
import type {
  DomainPack,
  StudyFocusTopic,
  UserDomainMastery,
  UserUnitProgress,
} from "../../../schemas/types";
import { getPriorityDomainIds } from "../../core/profile-config";
import { IconCheck, IconChevronRight } from "../../components/Icons";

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

type FilterKind =
  | "semua"
  | "fondasi"
  | "tahapan_pemilu"
  | "non_tahapan"
  | "pengayaan"
  | "lemah";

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
    if (filter === "fondasi") return d.workContext === "fondasi";
    if (filter === "tahapan_pemilu") return d.workContext === "tahapan_pemilu";
    if (filter === "non_tahapan") return d.workContext === "non_tahapan";
    if (filter === "lemah") return (domainMasteryMap[d.id]?.masteryPercent ?? 0) < 75;
    if (filter === "pengayaan") return false;
    return true;
  });

  const showEnrichment =
    enrichmentDomains.length > 0 && (filter === "semua" || filter === "pengayaan");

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
        className={`rounded-[6px] border flex flex-col ${isExpanded ? "border-l-2" : ""}`}
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-hairline)",
          borderLeftColor: isExpanded
            ? isEnrichment
              ? "var(--accent-brass)"
              : "var(--action-primary-bg)"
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
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="text-[11px] font-semibold uppercase tracking-[0.8px]"
                style={{
                  color: isEnrichment ? "var(--accent-brass-text)" : "var(--text-muted)",
                }}
              >
                {eyebrowText}
              </span>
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
                          style={{
                            color: deepDiveDone ? "var(--status-success)" : "var(--text-muted)",
                          }}
                        >
                          {deepDiveDone ? (
                            <IconCheck />
                          ) : (
                            <span className="text-[12px] font-mono-code">01</span>
                          )}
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
                          style={{
                            color: quizDone ? "var(--status-success)" : "var(--text-muted)",
                          }}
                        >
                          {quizDone ? (
                            <IconCheck />
                          ) : (
                            <span className="text-[12px] font-mono-code">02</span>
                          )}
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
                            style={{
                              color: caseDone ? "var(--status-success)" : "var(--text-muted)",
                            }}
                          >
                            {caseDone ? (
                              <IconCheck />
                            ) : (
                              <span className="text-[12px] font-mono-code">03</span>
                            )}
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
      <header className="flex flex-col gap-1">
        <h1
          className="font-headline text-[26px] leading-[34px] font-semibold m-0"
          style={{ color: "var(--text-primary)" }}
        >
          Kurikulum PKPP
        </h1>
        <p className="text-[14px] m-0 tabular-nums" style={{ color: "var(--text-muted)" }}>
          {mainDomains.length} domain utama · {enrichmentDomains.length} cabang pengayaan
        </p>
      </header>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter kurikulum">
        {(
          [
            { id: "semua", label: "Semua" },
            { id: "fondasi", label: "Fondasi & Jabatan" },
            { id: "tahapan_pemilu", label: "Tahapan Pemilu" },
            { id: "non_tahapan", label: "Non-Tahapan (PDPB)" },
            { id: "pengayaan", label: "Pengayaan & Wawasan" },
            { id: "lemah", label: "Perlu diperkuat" },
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
              className="min-h-[44px] px-3.5 py-2 rounded-[4px] border text-[13px] font-medium cursor-pointer transition-colors"
              style={{
                backgroundColor: active ? "var(--action-primary-bg)" : "var(--bg-surface)",
                color: active ? "var(--action-primary-text)" : "var(--text-subtle)",
                borderColor: active ? "var(--action-primary-bg)" : "var(--border-hairline)",
              }}
            >
              {f.label}
            </button>
          );
        })}
      </div>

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
              Wawasan filosofis dan etika kepemiluan di luar jalur wajib kenaikan jenjang.
            </p>
          </div>
          {enrichmentDomains.map((domain) => renderDomainCard(domain))}
        </div>
      )}
    </div>
  );
};
