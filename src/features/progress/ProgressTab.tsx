import React, { useRef, useState } from "react";
import type { RemedialPack, ThreeBarProgressView, UserProfile } from "../../../schemas/types";
import {
  formatBytesMb,
  RELEASES_PAGE_URL,
  type UpdateCheckResult,
} from "../../core/app-updater";
import { RANK_LABELS } from "../../core/evaluator";
import { getFocusSummaryLabel, getWorkUnitLabel } from "../../core/profile-config";
import type { InstalledAppInfo } from "../../core/native-android";
import {
  IconCards,
  IconClipboard,
  IconCompass,
  IconDownload,
  IconLock,
  IconRankSeal,
  IconRefresh,
  IconUpload,
} from "../../components/Icons";

export interface ApkDownloadState {
  phase: "idle" | "downloading" | "permission_required" | "installing" | "error";
  percent: number;
  downloadedBytes: number;
  totalBytes: number;
  filePath: string | null;
  errorMessage?: string;
}

interface ProgressTabProps {
  profile: UserProfile;
  view: ThreeBarProgressView;
  activeRemedialPack?: RemedialPack | null;
  diagnosticCompleted: boolean;
  installedInfo: InstalledAppInfo;
  updateInfo: UpdateCheckResult | null;
  checkingUpdate: boolean;
  downloadState: ApkDownloadState;
  onCheckUpdate: () => Promise<void>;
  onStartInAppUpdate: () => Promise<void>;
  onRetryInstallDownloaded: () => Promise<void>;
  onPracticeDomain: (domainId: string) => void;
  onStartFlashcards: () => void;
  onOpenReadingSettings: () => void;
  onOpenProfileSetup: () => void;
  onStartDiagnostic: () => void;
  onStartRankExam: (isPractice: boolean) => void;
  onStartRemedialUnit: (unitId: string) => void;
  onExportData: () => Promise<void>;
  onImportData: (jsonText: string) => Promise<void>;
  onResetData: () => Promise<void>;
}

export const ProgressTab: React.FC<ProgressTabProps> = ({
  profile,
  view,
  activeRemedialPack,
  diagnosticCompleted,
  installedInfo,
  updateInfo,
  checkingUpdate,
  downloadState,
  onCheckUpdate,
  onStartInAppUpdate,
  onRetryInstallDownloaded,
  onPracticeDomain,
  onStartFlashcards,
  onOpenReadingSettings,
  onOpenProfileSetup,
  onStartDiagnostic,
  onStartRankExam,
  onStartRemedialUnit,
  onExportData,
  onImportData,
  onResetData,
}) => {
  const { rankGate, domainBars, retentionBar } = view;
  const totalCards = Math.max(1, retentionBar.strongCount + retentionBar.learningCount);
  const dueSegmentCount = retentionBar.dueTodayCount;
  const nonDueLearning = Math.max(0, retentionBar.learningCount - dueSegmentCount);
  const strongPct = Math.round((retentionBar.strongCount / totalCards) * 100);
  const learningPct = Math.round((nonDueLearning / totalCards) * 100);
  const duePct = Math.max(0, 100 - strongPct - learningPct);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const hasPendingRemedial = Boolean(activeRemedialPack && !activeRemedialPack.isCompleted);
  const nextRemedialUnit = activeRemedialPack?.requiredUnitIds.find(
    (id) => !activeRemedialPack.completedUnitIds.includes(id)
  );
  const examUnlocked =
    Boolean(rankGate.nextRank) && rankGate.canStartRankExam && !hasPendingRemedial;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await onImportData(text);
      setBackupMessage("Data belajar berhasil dipulihkan.");
    } catch (err) {
      setBackupMessage(err instanceof Error ? err.message : "Gagal membaca berkas JSON.");
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="flex flex-col gap-6 pt-2">
      <header className="flex items-center justify-between gap-4">
        <h1
          className="font-headline text-[26px] leading-[34px] font-semibold m-0"
          style={{ color: "var(--text-primary)" }}
        >
          Progres &amp; Retensi
        </h1>
        <button
          type="button"
          onClick={onOpenReadingSettings}
          className="min-h-[44px] px-3.5 rounded-[4px] border text-[13px] font-medium cursor-pointer"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-hairline)",
            color: "var(--text-primary)",
          }}
        >
          Tampilan baca (Aa)
        </button>
      </header>

      {/* Bar 1: Syarat Kenaikan Jenjang */}
      <section
        aria-label="Jenjang Jabatan"
        className="rounded-[6px] border p-5 flex flex-col gap-4"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-hairline)",
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-full border flex items-center justify-center shrink-0"
              style={{
                borderColor: "var(--accent-brass)",
                backgroundColor: "var(--accent-brass-bg)",
                color: "var(--accent-brass)",
              }}
            >
              <IconRankSeal className="w-6 h-6" />
            </div>
            <div className="flex flex-col min-w-0">
              <span
                className="text-[14px] font-semibold truncate"
                style={{ color: "var(--text-primary)" }}
              >
                {profile.displayName}
              </span>
              <span
                className="text-[11px] font-semibold uppercase tracking-[0.7px]"
                style={{ color: "var(--accent-brass-text)" }}
              >
                {RANK_LABELS[rankGate.currentRank]} ·{" "}
                {getWorkUnitLabel(profile.workUnitLevel, "full")}
              </span>
            </div>
          </div>
          <h2
            className="font-headline text-[17px] font-semibold text-right m-0 shrink-0"
            style={{ color: "var(--text-primary)" }}
          >
            {rankGate.nextRank ? `Menuju ${RANK_LABELS[rankGate.nextRank]}` : "Jenjang Tertinggi"}
          </h2>
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap text-[12px]">
          <span style={{ color: "var(--text-muted)" }}>
            Fokus: {getFocusSummaryLabel(profile.focusTopics)} · {profile.dailyTargetMinutes ?? 10} mnt/hari
          </span>
          <button
            type="button"
            onClick={onOpenProfileSetup}
            className="underline underline-offset-4 cursor-pointer font-medium"
            style={{
              color: "var(--text-subtle)",
              textDecorationColor: "var(--border-strong)",
            }}
          >
            Ubah profil &amp; fokus →
          </button>
        </div>

        {/* 3 prerequisite rows */}
        <div
          className="flex flex-col gap-3 border-t pt-4 text-[13px]"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          {[
            {
              label: "Kurikulum inti tuntas",
              value: `${rankGate.coreDomainsCompleted} / ${rankGate.coreDomainsTotal} domain`,
              pct: Math.round(
                (rankGate.coreDomainsCompleted / Math.max(1, rankGate.coreDomainsTotal)) * 100
              ),
              color: "var(--action-primary-bg)",
            },
            {
              label: `Penguasaan minimum ≥ ${rankGate.minDomainThresholdPercent}%`,
              value: `${rankGate.domainsAboveThreshold} / ${rankGate.coreDomainsTotal} domain`,
              pct: Math.round(
                (rankGate.domainsAboveThreshold / Math.max(1, rankGate.coreDomainsTotal)) * 100
              ),
              color: "var(--status-success)",
            },
            {
              label: "XP konsistensi",
              value: `${rankGate.currentXp.toLocaleString("id-ID")} / ${rankGate.requiredXp.toLocaleString("id-ID")} XP`,
              pct: Math.min(100, Math.round((rankGate.currentXp / rankGate.requiredXp) * 100)),
              color: "var(--accent-brass)",
            },
          ].map((row) => (
            <div key={row.label} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span style={{ color: "var(--text-subtle)" }}>{row.label}</span>
                <span className="font-medium tabular-nums" style={{ color: "var(--text-primary)" }}>
                  {row.value}
                </span>
              </div>
              <div
                className="w-full h-1.5 rounded-full overflow-hidden"
                style={{ backgroundColor: "var(--bg-subtle)" }}
              >
                <div
                  className="h-full rounded-full"
                  style={{ width: `${row.pct}%`, backgroundColor: row.color }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2 pt-1">
          {hasPendingRemedial && nextRemedialUnit ? (
            <button
              type="button"
              onClick={() => onStartRemedialUnit(nextRemedialUnit)}
              className="w-full min-h-[44px] rounded-[6px] text-[14px] font-medium cursor-pointer"
              style={{
                backgroundColor: "var(--status-error)",
                color: "#ffffff",
              }}
            >
              Selesaikan Paket Remedial ({activeRemedialPack!.completedUnitIds.length}/{activeRemedialPack!.requiredUnitIds.length})
            </button>
          ) : (
            <button
              type="button"
              disabled={!examUnlocked}
              onClick={() => onStartRankExam(false)}
              className="w-full min-h-[44px] rounded-[6px] border inline-flex items-center justify-center gap-2 text-[14px] font-medium disabled:opacity-65 disabled:cursor-not-allowed cursor-pointer"
              style={{
                borderColor: examUnlocked ? "var(--action-primary-bg)" : "var(--border-strong)",
                backgroundColor: examUnlocked ? "var(--action-primary-bg)" : "var(--bg-subtle)",
                color: examUnlocked ? "var(--action-primary-text)" : "var(--text-muted)",
              }}
            >
              {!examUnlocked && <IconLock className="w-4 h-4" />}
              <span>{rankGate.nextRank ? "Mulai Uji Jenjang" : "Jenjang Tertinggi Tercapai"}</span>
            </button>
          )}

          <div className="flex items-center justify-between gap-2 flex-wrap text-[12px]" style={{ color: "var(--text-muted)" }}>
            <span>
              {hasPendingRemedial
                ? "Selesaikan unit remedial untuk membuka ujian ulang."
                : examUnlocked
                ? "Semua syarat terpenuhi."
                : "Terbuka setelah semua syarat terpenuhi."}
            </span>
            <button
              type="button"
              onClick={() => onStartRankExam(true)}
              className="underline underline-offset-4 cursor-pointer font-medium"
              style={{ color: "var(--text-primary)" }}
            >
              Coba simulasi Ukom (latihan)
            </button>
          </div>
        </div>
      </section>

      {/* Bar 2: Titik Lemah Prioritas */}
      <section aria-label="Titik lemah prioritas" className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <h2
            className="font-headline text-[19px] font-semibold m-0 inline-flex items-center gap-2"
            style={{ color: "var(--text-primary)" }}
          >
            <span style={{ color: "var(--text-muted)" }}>
              <IconCompass className="w-4 h-4" />
            </span>
            <span>Titik lemah prioritas</span>
          </h2>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onStartDiagnostic}
              className="text-[12px] underline underline-offset-4 cursor-pointer"
              style={{ color: "var(--text-primary)" }}
            >
              {diagnosticCompleted ? "Ulangi diagnostik" : "Tes diagnostik"}
            </button>
            <span className="text-[12px] tabular-nums" style={{ color: "var(--text-muted)" }}>
              Target 80%
            </span>
          </div>
        </div>

        <div
          className="rounded-[6px] border divide-y"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-hairline)",
          }}
        >
          {domainBars.map((d) => {
            const barColor =
              d.severity === "tuntas"
                ? "var(--status-success)"
                : d.severity === "hampir_tuntas"
                ? "var(--accent-brass)"
                : "var(--status-error)";

            return (
              <div
                key={d.domainId}
                className="p-4 flex items-center justify-between gap-4"
                style={{ borderColor: "var(--border-hairline)" }}
              >
                <div className="flex-1 flex flex-col gap-2 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[14px] font-medium truncate" style={{ color: "var(--text-primary)" }}>
                      {d.title}
                    </span>
                    <span
                      className="shrink-0 text-[13px] font-semibold tabular-nums"
                      style={{ color: barColor }}
                    >
                      {d.masteryPercent}%
                    </span>
                  </div>

                  <div
                    className="relative w-full h-2 rounded-full overflow-hidden"
                    style={{ backgroundColor: "var(--bg-subtle)" }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${d.masteryPercent}%`, backgroundColor: barColor }}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute top-0 bottom-0 w-px"
                      style={{ left: "80%", backgroundColor: "var(--text-muted)" }}
                    />
                  </div>
                </div>

                {d.severity === "tuntas" ? (
                  <span
                    className="shrink-0 inline-flex items-center justify-center min-h-[44px] px-2 text-[13px] font-medium"
                    style={{ color: "var(--status-success)" }}
                  >
                    Tuntas
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onPracticeDomain(d.domainId)}
                    className="shrink-0 min-h-[44px] px-3.5 py-2 rounded-[4px] border text-[13px] font-medium cursor-pointer"
                    style={{
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--bg-canvas)",
                      color: "var(--text-primary)",
                    }}
                  >
                    Latih
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bar 3: Daya Ingat (Flashcard) */}
      <section
        aria-label="Daya ingat Flashcard"
        className="border-t pt-4 flex flex-col gap-2.5"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <h2
          className="font-headline text-[19px] font-semibold m-0 inline-flex items-center gap-2"
          style={{ color: "var(--text-primary)" }}
        >
          <span style={{ color: "var(--text-muted)" }}>
            <IconCards className="w-4 h-4" />
          </span>
          <span>Daya ingat (Flashcard)</span>
        </h2>

        <div
          className="rounded-[6px] border p-4 flex flex-col gap-3.5"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-hairline)",
          }}
        >
          <div
            className="w-full h-2.5 rounded-full overflow-hidden flex gap-0.5"
            style={{ backgroundColor: "var(--bg-subtle)" }}
            role="img"
            aria-label={`${retentionBar.strongCount} kuat, ${nonDueLearning} dipelajari, ${dueSegmentCount} jatuh tempo`}
          >
            {strongPct > 0 && (
              <div style={{ width: `${strongPct}%`, backgroundColor: "var(--status-success)" }} />
            )}
            {learningPct > 0 && (
              <div style={{ width: `${learningPct}%`, backgroundColor: "var(--accent-brass)" }} />
            )}
            {duePct > 0 && (
              <div
                className="border"
                style={{
                  width: `${duePct}%`,
                  borderColor: "var(--status-error)",
                  backgroundColor: "var(--bg-surface)",
                }}
              />
            )}
          </div>

          <div
            className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-medium tabular-nums"
            style={{ color: "var(--text-muted)" }}
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--status-success)" }} />
              <span>{retentionBar.strongCount} kuat</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--accent-brass)" }} />
              <span>{nonDueLearning} dipelajari</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full border"
                style={{ borderColor: "var(--status-error)", backgroundColor: "var(--bg-surface)" }}
              />
              <span>{dueSegmentCount} jatuh tempo</span>
            </span>
          </div>

          <div
            className="border-t pt-3 flex items-center justify-between gap-3"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <span className="text-[14px] tabular-nums" style={{ color: "var(--text-primary)" }}>
              {retentionBar.cappedTodayCount > 0
                ? `${retentionBar.cappedTodayCount} kartu siap diulas hari ini · 2 mnt`
                : "Selesaikan Bedah Regulasi untuk membuka kartu."}
            </span>
            {retentionBar.cappedTodayCount > 0 && (
              <button
                type="button"
                onClick={onStartFlashcards}
                className="shrink-0 min-h-[44px] px-4 py-2 rounded-[4px] text-[14px] font-medium cursor-pointer"
                style={{
                  backgroundColor: "var(--action-primary-bg)",
                  color: "var(--action-primary-text)",
                }}
              >
                Ulas
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Pembaruan Aplikasi */}
      <section
        id="pembaruan-aplikasi"
        aria-label="Pembaruan Aplikasi"
        className="rounded-[6px] border p-4 flex flex-col gap-3"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-hairline)",
        }}
      >
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex flex-col gap-0.5">
            <h2
              className="font-headline text-[17px] font-semibold m-0 inline-flex items-center gap-2"
              style={{ color: "var(--text-primary)" }}
            >
              <span style={{ color: "var(--text-muted)" }}>
                <IconRefresh className="w-4 h-4" />
              </span>
              <span>Pembaruan Aplikasi</span>
            </h2>
            <span className="text-[12px]" style={{ color: "var(--text-muted)" }}>
              Saluran rilis APK &amp; pembaruan konten
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="px-2 py-0.5 rounded-[4px] border text-[12px] font-medium tabular-nums"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--border-hairline)",
                color: "var(--text-primary)",
              }}
            >
              v{installedInfo.version}
            </span>
            <span
              className="px-2 py-0.5 rounded-[4px] text-[11px] font-medium"
              style={{
                backgroundColor: "var(--accent-brass-bg)",
                color: "var(--accent-brass-text)",
              }}
            >
              {installedInfo.isNative ? "Android APK" : "Web / PWA"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={checkingUpdate}
            onClick={() => void onCheckUpdate()}
            className="min-h-[42px] px-3.5 py-2 rounded-[4px] border inline-flex items-center gap-2 text-[13px] font-medium cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-hairline)",
              color: "var(--text-primary)",
            }}
          >
            <IconRefresh className={`w-4 h-4 ${checkingUpdate ? "animate-spin" : ""}`} />
            <span>{checkingUpdate ? "Memeriksa..." : "Periksa pembaruan"}</span>
          </button>

          <a
            href={RELEASES_PAGE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] px-3.5 py-2 rounded-[4px] border inline-flex items-center text-[13px] font-medium no-underline"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-hairline)",
              color: "var(--text-primary)",
            }}
          >
            Semua rilis
          </a>
        </div>

        {updateInfo?.status === "update_available" && (
          <div
            className="rounded-[4px] border p-3.5 flex flex-col gap-2.5"
            style={{
              backgroundColor: "var(--accent-brass-bg)",
              borderColor: "var(--accent-brass)",
            }}
          >
            <div className="flex items-baseline justify-between gap-2 flex-wrap">
              <strong className="text-[14px] font-semibold" style={{ color: "var(--accent-brass-text)" }}>
                Versi baru tersedia: v{updateInfo.latestVersion}
              </strong>
              <span className="text-[12px] tabular-nums" style={{ color: "var(--text-subtle)" }}>
                {[
                  formatBytesMb(updateInfo.apkSizeBytes),
                  updateInfo.publishedAt
                    ? new Date(updateInfo.publishedAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </div>

            {updateInfo.releaseNotes && (
              <div
                className="text-[12px] leading-[18px] whitespace-pre-line max-h-40 overflow-y-auto pr-1"
                style={{ color: "var(--text-primary)" }}
              >
                {updateInfo.releaseNotes}
              </div>
            )}

            <div className="flex flex-col gap-2 pt-1">
              {installedInfo.isNative && updateInfo.apkDownloadUrl ? (
                <>
                  {downloadState.phase === "downloading" ? (
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between gap-2 text-[12px] font-medium">
                        <span style={{ color: "var(--accent-brass-text)" }}>
                          Mengunduh APK… {downloadState.percent}%
                        </span>
                        <span className="tabular-nums" style={{ color: "var(--text-subtle)" }}>
                          {[
                            formatBytesMb(downloadState.downloadedBytes),
                            formatBytesMb(downloadState.totalBytes),
                          ]
                            .filter(Boolean)
                            .join(" / ")}
                        </span>
                      </div>
                      <div
                        className="w-full h-2 rounded-full overflow-hidden"
                        style={{ backgroundColor: "var(--bg-surface)" }}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-150"
                          style={{
                            width: `${Math.max(4, Math.min(100, downloadState.percent))}%`,
                            backgroundColor: "var(--action-primary-bg)",
                          }}
                        />
                      </div>
                    </div>
                  ) : downloadState.phase === "permission_required" ? (
                    <div className="flex flex-col gap-2">
                      <p className="text-[12px] leading-[17px] m-0" style={{ color: "var(--accent-brass-text)" }}>
                        Izinkan &ldquo;Instal aplikasi tidak dikenal&rdquo; untuk Kawal PKPP di pengaturan Android, lalu tekan tombol di bawah.
                      </p>
                      <button
                        type="button"
                        onClick={() => void onRetryInstallDownloaded()}
                        className="min-h-[44px] px-4 py-2 rounded-[4px] inline-flex items-center justify-center gap-2 text-[13px] font-medium cursor-pointer"
                        style={{
                          backgroundColor: "var(--action-primary-bg)",
                          color: "var(--action-primary-text)",
                        }}
                      >
                        <IconDownload className="w-4 h-4" />
                        <span>Pasang APK sekarang</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => void onStartInAppUpdate()}
                        className="min-h-[44px] px-4 py-2 rounded-[4px] inline-flex items-center justify-center gap-2 text-[13px] font-medium cursor-pointer"
                        style={{
                          backgroundColor: "var(--action-primary-bg)",
                          color: "var(--action-primary-text)",
                        }}
                      >
                        <IconDownload className="w-4 h-4" />
                        <span>Unduh &amp; Pasang APK</span>
                      </button>
                      {downloadState.phase === "installing" && (
                        <p className="text-[12px] leading-[17px] m-0" style={{ color: "var(--status-success)" }}>
                          Dialog pemasangan Android dibuka. Tekan Perbarui untuk menyelesaikan.
                        </p>
                      )}
                      {downloadState.phase === "error" && (
                        <p className="text-[12px] leading-[17px] m-0" style={{ color: "var(--status-error)" }}>
                          {downloadState.errorMessage ?? "Gagal mengunduh APK."}{" "}
                          <a
                            href={updateInfo.apkDownloadUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline underline-offset-4"
                            style={{ color: "var(--text-primary)" }}
                          >
                            Unduh lewat browser
                          </a>
                        </p>
                      )}
                    </>
                  )}
                  <p className="text-[11px] leading-[16px] m-0" style={{ color: "var(--text-subtle)" }}>
                    Pembaruan diunduh langsung di aplikasi dan menimpa versi lama tanpa menghapus progres belajar.
                  </p>
                </>
              ) : (
                <>
                  <a
                    href={updateInfo.apkDownloadUrl ?? updateInfo.releaseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 py-2 rounded-[4px] inline-flex items-center justify-center gap-2 text-[13px] font-medium no-underline"
                    style={{
                      backgroundColor: "var(--action-primary-bg)",
                      color: "var(--action-primary-text)",
                    }}
                  >
                    <IconDownload className="w-4 h-4" />
                    <span>Unduh &amp; Pasang APK</span>
                  </a>
                  <p className="text-[11px] leading-[16px] m-0" style={{ color: "var(--text-subtle)" }}>
                    Membuka berkas APK yang diunduh akan menimpa versi lama langsung tanpa menghapus progres belajar.
                  </p>
                </>
              )}
            </div>
          </div>
        )}

        {updateInfo?.status === "up_to_date" && (
          <p className="text-[13px] font-medium m-0" style={{ color: "var(--status-success)" }}>
            Aplikasi sudah memakai versi terbaru (v{updateInfo.latestVersion ?? installedInfo.version}).
          </p>
        )}

        {updateInfo?.status === "offline" && (
          <p className="text-[13px] m-0" style={{ color: "var(--text-muted)" }}>
            Perangkat sedang offline. Sambungkan ke internet untuk memeriksa pembaruan.
          </p>
        )}

        {updateInfo?.status === "error" && (
          <p className="text-[13px] m-0" style={{ color: "var(--status-error)" }}>
            {updateInfo.errorMessage ?? "Gagal memeriksa pembaruan."}{" "}
            <a
              href={updateInfo.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4"
              style={{ color: "var(--text-primary)" }}
            >
              Buka halaman Rilis
            </a>
          </p>
        )}

        {updateInfo?.checkedAt && (
          <p className="text-[11px] m-0" style={{ color: "var(--text-muted)" }}>
            Pemeriksaan terakhir:{" "}
            {new Date(updateInfo.checkedAt).toLocaleString("id-ID", {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        )}
      </section>

      {/* Backup & Reset Lokal */}
      <section
        aria-label="Data Lokal dan Cadangan"
        className="border-t pt-4 flex flex-col gap-3"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <h2
          className="font-headline text-[17px] font-semibold m-0 inline-flex items-center gap-2"
          style={{ color: "var(--text-primary)" }}
        >
          <span style={{ color: "var(--text-muted)" }}>
            <IconClipboard className="w-4 h-4" />
          </span>
          <span>Data Lokal &amp; Cadangan</span>
        </h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              await onExportData();
              setBackupMessage("Berkas cadangan JSON diunduh.");
            }}
            className="min-h-[42px] px-3.5 py-2 rounded-[4px] border inline-flex items-center gap-1.5 text-[13px] font-medium cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-hairline)",
              color: "var(--text-primary)",
            }}
          >
            <IconDownload className="w-4 h-4" />
            <span>Ekspor JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[42px] px-3.5 py-2 rounded-[4px] border inline-flex items-center gap-1.5 text-[13px] font-medium cursor-pointer"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-hairline)",
              color: "var(--text-primary)",
            }}
          >
            <IconUpload className="w-4 h-4" />
            <span>Impor JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-[4px] border text-[13px] font-medium cursor-pointer"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-hairline)",
                color: "var(--status-error)",
              }}
            >
              Reset progres
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await onResetData();
                  setConfirmReset(false);
                  setBackupMessage("Seluruh progres lokal direset ke 0.");
                }}
                className="min-h-[42px] px-3.5 py-2 rounded-[4px] text-[13px] font-medium cursor-pointer"
                style={{ backgroundColor: "var(--status-error)", color: "#ffffff" }}
              >
                Konfirmasi hapus
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[42px] px-3 py-2 rounded-[4px] border text-[13px] cursor-pointer"
                style={{ borderColor: "var(--border-hairline)" }}
              >
                Batal
              </button>
            </div>
          )}
        </div>
        {backupMessage && (
          <p className="text-[13px] m-0" style={{ color: "var(--text-muted)" }}>
            {backupMessage}
          </p>
        )}
      </section>

      <p className="text-[12px] text-center m-0 pb-2" style={{ color: "var(--text-muted)" }}>
        Level aplikasi bukan jenjang jabatan resmi.
      </p>
    </div>
  );
};
