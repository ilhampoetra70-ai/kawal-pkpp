import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  AppTheme,
  FlashcardRating,
  LastStudySession,
  ReadingPreferences,
  RemedialPack,
  UserDomainMastery,
  UserFlashcardState,
  UserProfile,
  UserUnitProgress,
} from "../schemas/types";
import {
  ALL_DOMAINS,
  getDomainById,
  getFlashcardById,
  getUnitById,
} from "./core/content-loader";
import { buildThreeBarProgress, getNextRank } from "./core/evaluator";
import { getFlashcardCapForTarget } from "./core/profile-config";
import {
  buildLastStudySession,
  resolveResumableSession,
} from "./core/session-tracker";
import { loadAllRegulations } from "./core/regulation-registry";
import {
  downloadAndInstallApkInApp,
  getNativeAppInfo,
  installAlreadyDownloadedApk,
  registerAndroidBackHandler,
  registerVirtualKeyboardObserver,
  syncAndroidStatusBar,
  type InstalledAppInfo,
} from "./core/native-android";
import {
  APP_BUNDLED_VERSION,
  checkForAppUpdate,
  dismissUpdateBanner,
  formatBytesMb,
  getCachedUpdateResult,
  isUpdateBannerDismissed,
  type UpdateCheckResult,
} from "./core/app-updater";
import {
  createInitialFlashcardState,
  scheduleFlashcard,
  selectDueFlashcards,
  todayIso,
} from "./core/spaced-repetition";
import {
  db,
  DEFAULT_PROFILE,
  ensureProfile,
  exportAllUserData,
  importAllUserData,
  resetAllUserData,
} from "./storage/db";
import { TodayTab } from "./features/today/TodayTab";
import { LearnTab } from "./features/learn/LearnTab";
import { WorkToolsTab } from "./features/work-tools/WorkToolsTab";
import { ProgressTab, type ApkDownloadState } from "./features/progress/ProgressTab";
import { WelcomeScreen } from "./features/entry/WelcomeScreen";
import {
  ProfileSetupScreen,
  type ProfileSetupDraft,
} from "./features/entry/ProfileSetupScreen";
import { DeepDiveScreen } from "./features/study-mode/DeepDiveScreen";
import { QuizScreen } from "./features/study-mode/QuizScreen";
import { CaseSimScreen } from "./features/study-mode/CaseSimScreen";
import { FlashcardScreen } from "./features/study-mode/FlashcardScreen";
import {
  DiagnosticScreen,
  type DiagnosticDomainScore,
} from "./features/study-mode/DiagnosticScreen";
import { RankExamScreen } from "./features/study-mode/RankExamScreen";
import { ClauseSheet } from "./components/ClauseSheet";
import { ChecklistReferenceSheet } from "./components/ChecklistReferenceSheet";
import { ReadingSettingsSheet } from "./components/ReadingSettingsSheet";
import {
  IconBook,
  IconClipboard,
  IconClock,
  IconTarget,
} from "./components/Icons";

type MainTab = "hari_ini" | "belajar" | "alat_kerja" | "progres";
type EntryView = "loading" | "onboarding" | "welcome" | "app" | "edit_profile";

type FocusSession =
  | null
  | { kind: "deep_dive"; unitId: string }
  | { kind: "quiz"; unitId: string }
  | { kind: "module_check"; domainId: string }
  | { kind: "case"; unitId: string }
  | { kind: "flashcards"; cardIds: string[] }
  | { kind: "diagnostic" }
  | { kind: "rank_exam"; isPractice: boolean };

function syncColorSchemeMeta(prefs: ReadingPreferences) {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  const value = prefs.followSystemTheme
    ? "light dark"
    : prefs.theme === "malam"
    ? "dark"
    : "light";
  if (meta) meta.content = value;

  const isDark = prefs.followSystemTheme
    ? window.matchMedia("(prefers-color-scheme: dark)").matches
    : prefs.theme === "malam";
  const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.content = isDark ? "#121721" : "#F7F3EB";
  }

  try {
    if (prefs.followSystemTheme) localStorage.removeItem("color-scheme");
    else localStorage.setItem("color-scheme", value);
  } catch {
    // Abaikan jika storage diblokir
  }
  document.documentElement.setAttribute("data-font-scale", prefs.fontSize);
  document.documentElement.setAttribute("data-reduce-motion", String(prefs.reduceMotion));
  void syncAndroidStatusBar(isDark);
}

export const App: React.FC = () => {
  const [entryView, setEntryView] = useState<EntryView>("loading");
  const [editReturnTo, setEditReturnTo] = useState<"welcome" | "app">("app");
  const bootstrappedRef = useRef(false);
  const prefsSnapshotRef = useRef<ReadingPreferences | null>(null);

  const [tab, setTab] = useState<MainTab>("hari_ini");
  const [focus, setFocus] = useState<FocusSession>(null);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [unitProgressList, setUnitProgressList] = useState<UserUnitProgress[]>([]);
  const [domainMasteryList, setDomainMasteryList] = useState<UserDomainMastery[]>([]);
  const [flashcardStates, setFlashcardStates] = useState<UserFlashcardState[]>([]);
  const [remedialPacks, setRemedialPacks] = useState<RemedialPack[]>([]);

  const [activeClauseId, setActiveClauseId] = useState<string | null>(null);
  const [activeChecklistId, setActiveChecklistId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [installedInfo, setInstalledInfo] = useState<InstalledAppInfo>({
    version: APP_BUNDLED_VERSION,
    build: null,
    isNative: false,
  });
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(() =>
    getCachedUpdateResult()
  );
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [downloadState, setDownloadState] = useState<ApkDownloadState>({
    phase: "idle",
    percent: 0,
    downloadedBytes: 0,
    totalBytes: 0,
    filePath: null,
  });

  const reloadAll = useCallback(async () => {
    const [p, ups, dms, fcs, rps] = await Promise.all([
      ensureProfile(),
      db.unitProgress.toArray(),
      db.domainMastery.toArray(),
      db.flashcards.toArray(),
      db.remedialPacks.toArray(),
    ]);
    setProfile(p);
    setUnitProgressList(ups);
    setDomainMasteryList(dms);
    setFlashcardStates(fcs);
    setRemedialPacks(rps);
    syncColorSchemeMeta(p.preferences);
    if (!bootstrappedRef.current) {
      bootstrappedRef.current = true;
      setEntryView(p.onboardingCompleted ? "welcome" : "onboarding");
    }
  }, []);

  useEffect(() => {
    reloadAll();
  }, [reloadAll]);

  useEffect(() => {
    return registerVirtualKeyboardObserver();
  }, []);

  useEffect(() => {
    const win = window as unknown as {
      requestIdleCallback?: (cb: () => void) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (win.requestIdleCallback) {
      const id = win.requestIdleCallback(() => {
        void loadAllRegulations();
      });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => {
      void loadAllRegulations();
    }, 1500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let active = true;
    void getNativeAppInfo(APP_BUNDLED_VERSION).then((info) => {
      if (active) setInstalledInfo(info);
    });

    const timer = window.setTimeout(() => {
      if (typeof navigator !== "undefined" && !navigator.onLine) return;
      void checkForAppUpdate({ force: false }).then((res) => {
        if (!active) return;
        if (res.status === "update_available" || res.status === "up_to_date") {
          setUpdateInfo(res);
        }
      });
    }, 2500);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  const handleCheckUpdate = useCallback(async () => {
    setCheckingUpdate(true);
    try {
      const res = await checkForAppUpdate({ force: true });
      setUpdateInfo(res);
      if (res.status === "update_available") {
        setBannerDismissed(false);
      }
    } finally {
      setCheckingUpdate(false);
    }
  }, []);

  const handleStartInAppUpdate = useCallback(async () => {
    if (!updateInfo?.apkDownloadUrl || downloadState.phase === "downloading") return;
    setDownloadState({
      phase: "downloading",
      percent: 0,
      downloadedBytes: 0,
      totalBytes: updateInfo.apkSizeBytes ?? 0,
      filePath: null,
    });
    try {
      const result = await downloadAndInstallApkInApp(
        updateInfo.apkDownloadUrl,
        updateInfo.apkFileName,
        (evt) => {
          setDownloadState((prev) => ({
            ...prev,
            phase: evt.phase,
            percent: evt.percent,
            downloadedBytes: evt.downloadedBytes,
            totalBytes: evt.totalBytes > 0 ? evt.totalBytes : prev.totalBytes,
          }));
        }
      );
      setDownloadState((prev) => ({
        ...prev,
        phase: result.status,
        percent: 100,
        filePath: result.filePath,
      }));
    } catch (err) {
      setDownloadState((prev) => ({
        ...prev,
        phase: "error",
        errorMessage: err instanceof Error ? err.message : "Gagal mengunduh berkas APK.",
      }));
    }
  }, [updateInfo, downloadState.phase]);

  const handleRetryInstallDownloaded = useCallback(async () => {
    try {
      const result = await installAlreadyDownloadedApk(downloadState.filePath);
      setDownloadState((prev) => ({
        ...prev,
        phase: result.status,
        filePath: result.filePath,
        errorMessage: undefined,
      }));
    } catch (err) {
      setDownloadState((prev) => ({
        ...prev,
        phase: "error",
        errorMessage: err instanceof Error ? err.message : "Gagal membuka installer APK.",
      }));
    }
  }, [downloadState.filePath]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "color-scheme") {
        const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
        if (meta) meta.content = e.newValue ?? "light dark";
      }
    };
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onMediaChange = () => syncColorSchemeMeta(profile.preferences);
    window.addEventListener("storage", onStorage);
    mq.addEventListener("change", onMediaChange);
    return () => {
      window.removeEventListener("storage", onStorage);
      mq.removeEventListener("change", onMediaChange);
    };
  }, [profile.preferences]);

  const unitProgressMap = useMemo(
    () => Object.fromEntries(unitProgressList.map((u) => [u.unitId, u])),
    [unitProgressList]
  );

  const domainMasteryMap = useMemo(
    () => Object.fromEntries(domainMasteryList.map((d) => [d.domainId, d])),
    [domainMasteryList]
  );

  const activeRemedialPack = useMemo(
    () => remedialPacks.find((r) => !r.isCompleted) ?? null,
    [remedialPacks]
  );

  const progressView = useMemo(
    () => buildThreeBarProgress(profile, ALL_DOMAINS, domainMasteryList, flashcardStates),
    [profile, domainMasteryList, flashcardStates]
  );

  const resumableSession = useMemo(
    () =>
      resolveResumableSession(
        profile.lastStudySession,
        unitProgressList,
        progressView.retentionBar.cappedTodayCount
      ),
    [profile.lastStudySession, unitProgressList, progressView.retentionBar.cappedTodayCount]
  );

  const persistLastStudySession = useCallback(
    async (session: LastStudySession | null) => {
      const current = await ensureProfile();
      const nextProfile: UserProfile = {
        ...current,
        lastStudySession: session,
      };
      await db.profile.put(nextProfile);
      setProfile(nextProfile);
    },
    []
  );

  const openStudyFocus = useCallback(
    (nextFocus: Exclude<FocusSession, null>, sectionId?: string) => {
      setFocus(nextFocus);
      if (nextFocus.kind === "deep_dive") {
        const tracked = buildLastStudySession(
          { kind: "deep_dive", unitId: nextFocus.unitId, sectionId },
          "in_progress"
        );
        if (tracked) void persistLastStudySession(tracked);
      } else if (
        nextFocus.kind === "quiz" ||
        nextFocus.kind === "case" ||
        nextFocus.kind === "module_check" ||
        nextFocus.kind === "flashcards"
      ) {
        const tracked = buildLastStudySession(nextFocus, "in_progress");
        if (tracked) void persistLastStudySession(tracked);
      }
    },
    [persistLastStudySession]
  );

  const updatePreferences = async (patch: Partial<ReadingPreferences>) => {
    const nextPrefs = { ...profile.preferences, ...patch };
    const nextProfile = { ...profile, preferences: nextPrefs };
    setProfile(nextProfile);
    syncColorSchemeMeta(nextPrefs);
    await db.profile.put(nextProfile);
  };

  const openEditProfile = useCallback(
    (returnTo: "welcome" | "app") => {
      prefsSnapshotRef.current = profile.preferences;
      setEditReturnTo(returnTo);
      setEntryView("edit_profile");
    },
    [profile.preferences]
  );

  const handlePreviewTheme = useCallback(
    (theme: AppTheme) => {
      syncColorSchemeMeta({
        ...profile.preferences,
        theme,
        followSystemTheme: false,
      });
    },
    [profile.preferences]
  );

  const handleSaveProfile = useCallback(
    async (draft: ProfileSetupDraft) => {
      const current = await ensureProfile();
      const nextProfile: UserProfile = {
        ...current,
        displayName: draft.displayName,
        workUnitLevel: draft.workUnitLevel,
        currentRank: draft.currentRank,
        focusTopics: draft.focusTopics,
        dailyTargetMinutes: draft.dailyTargetMinutes,
        onboardingCompleted: true,
        preferences: {
          ...current.preferences,
          theme: draft.theme,
          followSystemTheme: false,
          flashcardDailyCap: getFlashcardCapForTarget(draft.dailyTargetMinutes),
        },
      };
      await db.profile.put(nextProfile);
      setProfile(nextProfile);
      syncColorSchemeMeta(nextProfile.preferences);
      prefsSnapshotRef.current = null;
      if (entryView === "onboarding") {
        setTab("hari_ini");
        setEntryView("app");
      } else {
        setEntryView(editReturnTo);
      }
    },
    [entryView, editReturnTo]
  );

  const handleSkipOrCancelProfile = useCallback(async () => {
    if (entryView === "onboarding") {
      const current = await ensureProfile();
      const nextProfile: UserProfile = {
        ...current,
        onboardingCompleted: true,
      };
      await db.profile.put(nextProfile);
      setProfile(nextProfile);
      syncColorSchemeMeta(nextProfile.preferences);
      setTab("hari_ini");
      setEntryView("app");
      return;
    }

    if (prefsSnapshotRef.current) {
      syncColorSchemeMeta(prefsSnapshotRef.current);
      prefsSnapshotRef.current = null;
    }
    setEntryView(editReturnTo);
  }, [entryView, editReturnTo]);

  useEffect(() => {
    return registerAndroidBackHandler(() => {
      if (settingsOpen) {
        setSettingsOpen(false);
        return true;
      }
      if (activeClauseId) {
        setActiveClauseId(null);
        return true;
      }
      if (activeChecklistId) {
        setActiveChecklistId(null);
        return true;
      }
      if (focus !== null) {
        void reloadAll();
        setFocus(null);
        return true;
      }
      if (entryView === "edit_profile") {
        void handleSkipOrCancelProfile();
        return true;
      }
      if (entryView === "welcome" || entryView === "onboarding" || entryView === "loading") {
        return false;
      }
      if (tab !== "hari_ini") {
        setTab("hari_ini");
        return true;
      }
      return false;
    });
  }, [
    settingsOpen,
    activeClauseId,
    activeChecklistId,
    focus,
    entryView,
    tab,
    reloadAll,
    handleSkipOrCancelProfile,
  ]);

  const markUnitInRemedialDone = async (unitId: string) => {
    const active = await db.remedialPacks.filter((r) => !r.isCompleted).first();
    if (!active || !active.requiredUnitIds.includes(unitId)) return;
    if (active.completedUnitIds.includes(unitId)) return;
    const completed = [...active.completedUnitIds, unitId];
    const isCompleted = active.requiredUnitIds.every((id) => completed.includes(id));
    await db.remedialPacks.put({ ...active, completedUnitIds: completed, isCompleted });
  };

  const recomputeDomainMastery = async (
    domainId: string,
    overrideModuleCheckScore?: number
  ) => {
    const domain = ALL_DOMAINS.find((d) => d.id === domainId);
    if (!domain) return;
    const prevMastery = await db.domainMastery.get(domainId);
    const ups = await db.unitProgress.where("domainId").equals(domainId).toArray();
    const fcs = await db.flashcards.where("domainId").equals(domainId).toArray();

    const avgQuiz =
      ups.length > 0
        ? ups.reduce((sum, u) => sum + (u.bestQuizScorePercent ?? 0), 0) / domain.units.length
        : 0;
    const caseBonus = ups.some((u) => u.caseCompletedWithoutError) ? 10 : 0;
    const quizCase25 = Math.min(25, Math.round((avgQuiz / 100) * 20 + (caseBonus > 0 ? 5 : 0)));
    const retention15 =
      fcs.length > 0
        ? Math.round((fcs.filter((f) => f.maturity === "kuat").length / fcs.length) * 15)
        : 0;

    const moduleCheckScore = overrideModuleCheckScore ?? prevMastery?.lastModuleCheckScore;
    let pct = 0;
    if (moduleCheckScore !== undefined) {
      pct = Math.min(100, Math.round(moduleCheckScore * 0.6 + quizCase25 + retention15));
    } else if (ups.length > 0) {
      pct = Math.min(75, Math.round(avgQuiz * 0.65 + (caseBonus > 0 ? 10 : 0)));
    } else if (prevMastery) {
      pct = prevMastery.masteryPercent;
    }

    const passTarget = domain.moduleMasteryCheck.passScorePercent;
    const status: UserDomainMastery["status"] =
      moduleCheckScore !== undefined && moduleCheckScore >= passTarget && pct >= 80
        ? "tuntas"
        : moduleCheckScore !== undefined && moduleCheckScore < passTarget
        ? "belum_tuntas"
        : ups.length > 0 || (prevMastery?.masteryPercent ?? 0) > 0
        ? "sedang_dipelajari"
        : "belum_mulai";

    await db.domainMastery.put({
      domainId,
      status,
      masteryPercent: pct,
      lastModuleCheckScore: moduleCheckScore,
      hasPendingRegulationUpdate: false,
      updatedAt: todayIso(),
    });
  };

  const awardXpAndStreak = async (deltaXp: number) => {
    const today = todayIso();
    const p = await ensureProfile();
    const streakDays = p.lastStudyDate === today ? p.streakDays : p.streakDays + 1;
    await db.profile.put({
      ...p,
      totalXp: p.totalXp + deltaXp,
      streakDays,
      lastStudyDate: today,
    });
  };

  const handleSaveDeepDiveCheckpoint = useCallback(
    async (unitId: string, sectionId: string) => {
      const found = getUnitById(unitId);
      if (!found) return;
      const existing = await db.unitProgress.get(unitId);
      if (existing?.deepDiveLastSectionId === sectionId) return;
      await db.unitProgress.put({
        unitId,
        domainId: found.domain.id,
        deepDiveCompleted: existing?.deepDiveCompleted ?? false,
        deepDiveLastSectionId: sectionId,
        completedContentVersion: existing?.completedContentVersion ?? found.unit.contentVersion,
        unlockedViaDiagnostic: existing?.unlockedViaDiagnostic ?? false,
        bestQuizScorePercent: existing?.bestQuizScorePercent,
        caseCompletedWithoutError: existing?.caseCompletedWithoutError ?? false,
        updatedAt: todayIso(),
      });
      const tracked = buildLastStudySession(
        { kind: "deep_dive", unitId, sectionId },
        "in_progress"
      );
      if (tracked) {
        await persistLastStudySession(tracked);
      }
    },
    [persistLastStudySession]
  );

  const handleSaveDeepDiveCompletion = async (unitId: string) => {
    const found = getUnitById(unitId);
    if (!found) return;
    const { domain, unit } = found;

    const existing = await db.unitProgress.get(unitId);
    const firstCompletion = !existing?.deepDiveCompleted;
    await db.unitProgress.put({
      unitId,
      domainId: domain.id,
      deepDiveCompleted: true,
      deepDiveLastSectionId: unit.deepDive.sections[unit.deepDive.sections.length - 1]?.id,
      completedContentVersion: unit.contentVersion,
      unlockedViaDiagnostic: existing?.unlockedViaDiagnostic ?? false,
      bestQuizScorePercent: existing?.bestQuizScorePercent,
      caseCompletedWithoutError: existing?.caseCompletedWithoutError ?? false,
      updatedAt: todayIso(),
    });

    for (const fc of unit.flashcards) {
      const exists = await db.flashcards.get(fc.id);
      if (!exists) {
        await db.flashcards.put(createInitialFlashcardState(fc.id, domain.id, 0));
      }
    }

    if (firstCompletion) {
      await awardXpAndStreak(30);
    }
    await markUnitInRemedialDone(unitId);
    await recomputeDomainMastery(domain.id);
    const completedDeepDive = buildLastStudySession(
      {
        kind: "deep_dive",
        unitId,
        sectionId: unit.deepDive.sections[unit.deepDive.sections.length - 1]?.id,
      },
      "completed"
    );
    if (completedDeepDive) {
      await persistLastStudySession(completedDeepDive);
    }
    await reloadAll();
  };

  const saveQuizResult = async (
    unitId: string,
    result: { scorePercent: number; wrongFlashcardIds: string[] },
    markSessionCompleted = false
  ) => {
    const found = getUnitById(unitId);
    if (!found) return;
    const { domain, unit } = found;

    const existing = await db.unitProgress.get(unitId);
    const prevBest = existing?.bestQuizScorePercent ?? 0;
    const best = Math.max(prevBest, result.scorePercent);
    const improvementDelta = Math.max(0, best - prevBest);

    await db.unitProgress.put({
      unitId,
      domainId: domain.id,
      deepDiveCompleted: existing?.deepDiveCompleted ?? false,
      deepDiveLastSectionId: existing?.deepDiveLastSectionId,
      completedContentVersion: unit.contentVersion,
      unlockedViaDiagnostic: existing?.unlockedViaDiagnostic ?? false,
      bestQuizScorePercent: best,
      caseCompletedWithoutError: existing?.caseCompletedWithoutError ?? false,
      updatedAt: todayIso(),
    });

    for (const fcId of result.wrongFlashcardIds) {
      const st = await db.flashcards.get(fcId);
      if (st) {
        await db.flashcards.put({
          ...st,
          nextReviewDate: todayIso(),
          priorityBoost: Math.min(5, st.priorityBoost + 2),
        });
      } else {
        await db.flashcards.put(createInitialFlashcardState(fcId, domain.id, 2));
      }
    }

    const earnedXp = Math.round((improvementDelta / 100) * 40);
    if (earnedXp > 0) {
      await awardXpAndStreak(earnedXp);
    }
    await markUnitInRemedialDone(unitId);
    await recomputeDomainMastery(domain.id);
    if (markSessionCompleted) {
      const completedSession = buildLastStudySession(
        { kind: "quiz", unitId },
        "completed"
      );
      if (completedSession) {
        await persistLastStudySession(completedSession);
      }
    }
    await reloadAll();
  };

  const handleFinishModuleCheck = async (
    domainId: string,
    result: { scorePercent: number; wrongFlashcardIds: string[] }
  ) => {
    const prev = await db.domainMastery.get(domainId);
    const prevScore = prev?.lastModuleCheckScore ?? 0;
    const improvementDelta = Math.max(0, result.scorePercent - prevScore);

    for (const fcId of result.wrongFlashcardIds) {
      const st = await db.flashcards.get(fcId);
      if (st) {
        await db.flashcards.put({
          ...st,
          nextReviewDate: todayIso(),
          priorityBoost: Math.min(5, st.priorityBoost + 2),
        });
      } else {
        await db.flashcards.put(createInitialFlashcardState(fcId, domainId, 2));
      }
    }
    const earnedXp = Math.round((improvementDelta / 100) * 60);
    if (earnedXp > 0) {
      await awardXpAndStreak(earnedXp);
    }
    await recomputeDomainMastery(domainId, Math.max(prevScore, result.scorePercent));
    const completedCheck = buildLastStudySession(
      { kind: "module_check", domainId },
      "completed"
    );
    if (completedCheck) {
      await persistLastStudySession(completedCheck);
    }
    await reloadAll();
    setFocus(null);
  };

  const handleFinishCase = async (unitId: string, compliantAll: boolean) => {
    const found = getUnitById(unitId);
    if (!found) return;
    const { domain, unit } = found;

    const existing = await db.unitProgress.get(unitId);
    const newlyMastered = compliantAll && !existing?.caseCompletedWithoutError;
    await db.unitProgress.put({
      unitId,
      domainId: domain.id,
      deepDiveCompleted: existing?.deepDiveCompleted ?? false,
      deepDiveLastSectionId: existing?.deepDiveLastSectionId,
      completedContentVersion: unit.contentVersion,
      unlockedViaDiagnostic: existing?.unlockedViaDiagnostic ?? false,
      bestQuizScorePercent: existing?.bestQuizScorePercent,
      caseCompletedWithoutError: existing?.caseCompletedWithoutError || compliantAll,
      updatedAt: todayIso(),
    });

    if (newlyMastered) {
      await awardXpAndStreak(50);
    }
    await recomputeDomainMastery(domain.id);
    const completedCase = buildLastStudySession(
      { kind: "case", unitId },
      "completed"
    );
    if (completedCase) {
      await persistLastStudySession(completedCase);
    }
    await reloadAll();
    setFocus(null);
  };

  const handleStartFlashcards = () => {
    const scoreMap: Record<string, number> = {};
    for (const d of domainMasteryList) scoreMap[d.domainId] = d.masteryPercent;
    const { queue } = selectDueFlashcards(
      flashcardStates,
      scoreMap,
      profile.preferences.flashcardDailyCap
    );
    if (queue.length > 0) {
      openStudyFocus({ kind: "flashcards", cardIds: queue.map((q) => q.flashcardId) });
    }
  };

  const handleResumeLastSession = useCallback(
    (session: LastStudySession) => {
      setTab("hari_ini");
      setEntryView("app");
      if (session.kind === "deep_dive" && session.unitId) {
        openStudyFocus(
          { kind: "deep_dive", unitId: session.unitId },
          session.sectionId
        );
      } else if (session.kind === "quiz" && session.unitId) {
        openStudyFocus({ kind: "quiz", unitId: session.unitId });
      } else if (session.kind === "case" && session.unitId) {
        openStudyFocus({ kind: "case", unitId: session.unitId });
      } else if (session.kind === "module_check" && session.domainId) {
        openStudyFocus({ kind: "module_check", domainId: session.domainId });
      } else if (session.kind === "flashcards") {
        const scoreMap: Record<string, number> = {};
        for (const d of domainMasteryList) scoreMap[d.domainId] = d.masteryPercent;
        const { queue } = selectDueFlashcards(
          flashcardStates,
          scoreMap,
          profile.preferences.flashcardDailyCap
        );
        if (queue.length > 0) {
          openStudyFocus({
            kind: "flashcards",
            cardIds: queue.map((q) => q.flashcardId),
          });
        }
      }
    },
    [
      domainMasteryList,
      flashcardStates,
      profile.preferences.flashcardDailyCap,
      openStudyFocus,
    ]
  );

  const handleRateFlashcard = async (flashcardId: string, rating: FlashcardRating) => {
    const st = await db.flashcards.get(flashcardId);
    if (!st) return;
    const next = scheduleFlashcard(st, rating);
    await db.flashcards.put(next);
    await awardXpAndStreak(5);
    await recomputeDomainMastery(st.domainId);
    await reloadAll();
  };

  const handleCompleteDiagnostic = async (
    scores: DiagnosticDomainScore[],
    wrongFlashcardIds: string[]
  ) => {
    const p = await ensureProfile();
    await db.profile.put({ ...p, diagnosticCompleted: true });

    for (const s of scores) {
      const dom = getDomainById(s.domainId);
      if (!dom) continue;
      const existingMastery = await db.domainMastery.get(s.domainId);
      const initialPct = Math.min(75, Math.round(s.percent * 0.75));
      if (!existingMastery || existingMastery.status === "belum_mulai") {
        await db.domainMastery.put({
          domainId: s.domainId,
          status: s.percent >= 80 ? "sedang_dipelajari" : "belum_tuntas",
          masteryPercent: initialPct,
          hasPendingRegulationUpdate: false,
          updatedAt: todayIso(),
        });
      }
      if (s.percent >= 80) {
        for (const u of dom.units) {
          const exUp = await db.unitProgress.get(u.id);
          if (!exUp) {
            await db.unitProgress.put({
              unitId: u.id,
              domainId: dom.id,
              deepDiveCompleted: false,
              completedContentVersion: u.contentVersion,
              unlockedViaDiagnostic: true,
              caseCompletedWithoutError: false,
              updatedAt: todayIso(),
            });
          }
        }
      }
    }

    for (const fcId of wrongFlashcardIds) {
      const fc = getFlashcardById(fcId);
      if (!fc) continue;
      const exists = await db.flashcards.get(fcId);
      if (!exists) {
        await db.flashcards.put(createInitialFlashcardState(fcId, fc.domainId, 2));
      }
    }

    await awardXpAndStreak(20);
    await reloadAll();
    setFocus(null);
    setTab("progres");
  };

  const handleExportData = async () => {
    const json = await exportAllUserData();
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kawal-pkpp-cadangan-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Loading bootstrap state
  if (entryView === "loading") {
    return <div className="min-h-dvh" />;
  }

  // Focus Mode screens
  if (focus) {
    const unitEntry =
      focus.kind === "deep_dive" || focus.kind === "quiz" || focus.kind === "case"
        ? getUnitById(focus.unitId)
        : undefined;
    const checkDomain =
      focus.kind === "module_check" ? getDomainById(focus.domainId) : undefined;
    const checkQuestions = checkDomain
      ? checkDomain.units
          .flatMap((u) => u.quizQuestions)
          .filter((q) => checkDomain.moduleMasteryCheck.questionIds.includes(q.id))
      : [];
    const nextRank = getNextRank(profile.currentRank) ?? "ahli_muda";
    const coreDomains = ALL_DOMAINS.filter((d) => d.isCoreForRank);

    return (
      <>
        {focus.kind === "deep_dive" && unitEntry && (
          <DeepDiveScreen
            key={`dd-${focus.unitId}`}
            unit={unitEntry.unit}
            alreadyCompleted={Boolean(unitProgressMap[focus.unitId]?.deepDiveCompleted)}
            initialSectionId={
              unitProgressMap[focus.unitId]?.deepDiveLastSectionId ??
              (profile.lastStudySession?.kind === "deep_dive" &&
              profile.lastStudySession.unitId === focus.unitId
                ? profile.lastStudySession.sectionId
                : undefined)
            }
            onSectionChange={(secId) => void handleSaveDeepDiveCheckpoint(focus.unitId, secId)}
            onSaveCompletionOnly={() => handleSaveDeepDiveCompletion(focus.unitId)}
            onExit={() => {
              void reloadAll();
              setFocus(null);
            }}
            onCompleteAndOpenQuiz={() => openStudyFocus({ kind: "quiz", unitId: focus.unitId })}
            onOpenClause={(cid) => setActiveClauseId(cid)}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}
        {focus.kind === "quiz" && unitEntry && (
          <QuizScreen
            key={`quiz-${focus.unitId}`}
            title={unitEntry.unit.title}
            questions={unitEntry.unit.quizQuestions}
            mode="unit_quiz"
            hasNextCase={unitEntry.unit.caseScenarios.length > 0}
            onNextCase={async (res) => {
              await saveQuizResult(focus.unitId, res, false);
              openStudyFocus({ kind: "case", unitId: focus.unitId });
            }}
            onExit={() => setFocus(null)}
            onFinish={async (res) => {
              await saveQuizResult(focus.unitId, res, true);
              setFocus(null);
            }}
            onOpenClause={(cid) => setActiveClauseId(cid)}
          />
        )}
        {focus.kind === "module_check" && checkDomain && (
          <QuizScreen
            key={`check-${focus.domainId}`}
            title={checkDomain.title}
            questions={checkQuestions}
            mode="module_check"
            passScorePercent={checkDomain.moduleMasteryCheck.passScorePercent}
            onExit={() => setFocus(null)}
            onFinish={(res) => handleFinishModuleCheck(focus.domainId, res)}
            onOpenClause={(cid) => setActiveClauseId(cid)}
          />
        )}
        {focus.kind === "case" && unitEntry?.unit.caseScenarios[0] && (
          <CaseSimScreen
            scenario={unitEntry.unit.caseScenarios[0]}
            onExit={() => setFocus(null)}
            onFinish={(ok) => handleFinishCase(focus.unitId, ok)}
            onOpenClause={(cid) => setActiveClauseId(cid)}
            onOpenChecklist={(clId) => setActiveChecklistId(clId)}
          />
        )}
        {focus.kind === "flashcards" && (
          <FlashcardScreen
            cards={focus.cardIds
              .map((id) => getFlashcardById(id))
              .filter((c): c is NonNullable<typeof c> => Boolean(c))}
            onRate={handleRateFlashcard}
            onExit={() => setFocus(null)}
            onOpenClause={(cid) => setActiveClauseId(cid)}
          />
        )}
        {focus.kind === "diagnostic" && (
          <DiagnosticScreen
            domains={ALL_DOMAINS.filter((d) => d.stage !== "pengayaan")}
            onExit={() => setFocus(null)}
            onComplete={handleCompleteDiagnostic}
          />
        )}
        {focus.kind === "rank_exam" && (
          <RankExamScreen
            currentRank={profile.currentRank}
            nextRank={nextRank}
            coreDomains={coreDomains}
            isPracticeMode={focus.isPractice}
            onExit={() => setFocus(null)}
            onStartRemedialUnit={(unitId) =>
              openStudyFocus({ kind: "deep_dive", unitId })
            }
            onComplete={async (res) => {
              const attemptId = `exam-${Date.now()}`;
              let remedialId: string | undefined;

              if (!res.passed && res.requiredUnitIds.length > 0 && !focus.isPractice) {
                remedialId = `rem-${Date.now()}`;
                await db.remedialPacks.put({
                  id: remedialId,
                  targetRank: nextRank,
                  createdAt: todayIso(),
                  weakClauseIds: res.weakClauseIds,
                  requiredUnitIds: res.requiredUnitIds,
                  completedUnitIds: [],
                  isCompleted: false,
                });
              }

              await db.rankExamAttempts.put({
                id: attemptId,
                targetRank: nextRank,
                takenAt: new Date().toISOString(),
                durationSeconds: res.durationSeconds,
                totalScorePercent: res.totalScorePercent,
                domainScores: res.domainScores,
                passed: res.passed,
                generatedRemedialPackId: remedialId,
              });

              if (res.passed && !focus.isPractice) {
                const p = await ensureProfile();
                await db.profile.put({
                  ...p,
                  currentRank: nextRank,
                  earnedBadgeIds: p.earnedBadgeIds.includes(`rank-${nextRank}`)
                    ? p.earnedBadgeIds
                    : [...p.earnedBadgeIds, `rank-${nextRank}`],
                });
              }

              await reloadAll();
            }}
          />
        )}

        <ClauseSheet clauseId={activeClauseId} onClose={() => setActiveClauseId(null)} />
        <ChecklistReferenceSheet
          checklistId={activeChecklistId}
          onClose={() => setActiveChecklistId(null)}
          onOpenClause={(cid) => {
            setActiveChecklistId(null);
            setActiveClauseId(cid);
          }}
        />
        <ReadingSettingsSheet
          open={settingsOpen}
          preferences={profile.preferences}
          onUpdate={updatePreferences}
          onClose={() => setSettingsOpen(false)}
        />
      </>
    );
  }

  if (entryView === "onboarding" || entryView === "edit_profile") {
    return (
      <ProfileSetupScreen
        mode={entryView === "onboarding" ? "onboarding" : "edit"}
        profile={profile}
        onSave={handleSaveProfile}
        onPreviewTheme={handlePreviewTheme}
        onSkipOrCancel={() => void handleSkipOrCancelProfile()}
      />
    );
  }

  if (entryView === "welcome") {
    return (
      <WelcomeScreen
        profile={profile}
        progressView={progressView}
        appVersion={installedInfo.version}
        lastSession={resumableSession}
        onEnterApp={() => {
          setTab("hari_ini");
          setEntryView("app");
        }}
        onResumeLastSession={handleResumeLastSession}
        onEditProfile={() => openEditProfile("welcome")}
        onStartDiagnostic={() => {
          setEntryView("app");
          setFocus({ kind: "diagnostic" });
        }}
        onSelectTheme={(theme) => void updatePreferences({ theme, followSystemTheme: false })}
      />
    );
  }

  const navItems: Array<{ id: MainTab; label: string; icon: React.ReactNode }> = [
    { id: "hari_ini", label: "Hari Ini", icon: <IconClock /> },
    { id: "belajar", label: "Belajar", icon: <IconBook /> },
    { id: "alat_kerja", label: "Alat Kerja", icon: <IconClipboard /> },
    { id: "progres", label: "Progres", icon: <IconTarget /> },
  ];

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row">
      <aside
        className="hidden lg:flex lg:flex-col lg:w-56 lg:shrink-0 lg:min-h-dvh border-r px-4 py-6 justify-between sticky top-0 h-dvh"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-hairline)",
        }}
      >
        <div className="flex flex-col gap-8">
          <div className="px-2">
            <span
              className="font-headline text-[20px] font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              Kawal PKPP
            </span>
          </div>

          <nav aria-label="Navigasi utama desktop" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => setTab(item.id)}
                  className="flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-[6px] text-[15px] font-medium cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active ? "var(--bg-subtle)" : "transparent",
                    color: active ? "var(--text-primary)" : "var(--text-muted)",
                  }}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => openEditProfile("app")}
          className="px-2 pt-4 border-t text-left flex flex-col gap-0.5 cursor-pointer"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <span className="text-[13px] font-medium truncate" style={{ color: "var(--text-primary)" }}>
            {profile.displayName}
          </span>
          <span className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            Ubah profil &amp; fokus →
          </span>
        </button>
      </aside>

      <main className="app-main-shell flex-1 w-full max-w-xl mx-auto px-5 pt-4 pb-24 lg:pb-12">
        {updateInfo?.status === "update_available" &&
          !bannerDismissed &&
          !isUpdateBannerDismissed(updateInfo.latestVersion) && (
            <div
              role="region"
              aria-label="Notifikasi pembaruan aplikasi"
              className="mb-4 rounded-[6px] border border-l-[3px] px-4 py-3 flex items-center justify-between gap-3 flex-wrap"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-hairline)",
                borderLeftColor: "var(--accent-brass)",
              }}
            >
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold m-0" style={{ color: "var(--text-primary)" }}>
                  Pembaruan tersedia · v{updateInfo.latestVersion}
                  {formatBytesMb(updateInfo.apkSizeBytes)
                    ? ` (${formatBytesMb(updateInfo.apkSizeBytes)})`
                    : ""}
                </p>
                <p className="text-[12px] m-0 mt-0.5" style={{ color: "var(--text-muted)" }}>
                  Rilis terbaru siap diunduh tanpa menghapus progres belajar.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {installedInfo.isNative && updateInfo.apkDownloadUrl ? (
                  <button
                    type="button"
                    disabled={downloadState.phase === "downloading"}
                    onClick={() => {
                      setTab("progres");
                      void handleStartInAppUpdate();
                    }}
                    className="min-h-[36px] px-3 py-1.5 rounded-[4px] inline-flex items-center text-[12px] font-medium cursor-pointer disabled:opacity-65"
                    style={{
                      backgroundColor: "var(--action-primary-bg)",
                      color: "var(--action-primary-text)",
                    }}
                  >
                    {downloadState.phase === "downloading"
                      ? `Mengunduh ${downloadState.percent}%`
                      : "Unduh APK"}
                  </button>
                ) : (
                  <a
                    href={updateInfo.apkDownloadUrl ?? updateInfo.releaseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[36px] px-3 py-1.5 rounded-[4px] inline-flex items-center text-[12px] font-medium no-underline"
                    style={{
                      backgroundColor: "var(--action-primary-bg)",
                      color: "var(--action-primary-text)",
                    }}
                  >
                    Unduh APK
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setTab("progres")}
                  className="min-h-[36px] px-2.5 py-1.5 rounded-[4px] border text-[12px] font-medium cursor-pointer"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-hairline)",
                    color: "var(--text-primary)",
                  }}
                >
                  Detail
                </button>
                <button
                  type="button"
                  aria-label="Tutup notifikasi pembaruan"
                  onClick={() => {
                    if (updateInfo.latestVersion) {
                      dismissUpdateBanner(updateInfo.latestVersion);
                    }
                    setBannerDismissed(true);
                  }}
                  className="min-h-[36px] w-8 inline-flex items-center justify-center rounded-[4px] text-[15px] cursor-pointer"
                  style={{ color: "var(--text-muted)" }}
                >
                  ×
                </button>
              </div>
            </div>
          )}
        {tab === "hari_ini" && (
          <TodayTab
            profile={profile}
            domains={ALL_DOMAINS}
            unitProgressMap={unitProgressMap}
            domainMasteryMap={domainMasteryMap}
            progressView={progressView}
            activeRemedialPack={activeRemedialPack}
            onStartDeepDive={(unitId) => openStudyFocus({ kind: "deep_dive", unitId })}
            onStartQuiz={(unitId) => openStudyFocus({ kind: "quiz", unitId })}
            onStartCase={(unitId) => openStudyFocus({ kind: "case", unitId })}
            onStartModuleCheck={(domainId) =>
              openStudyFocus({ kind: "module_check", domainId })
            }
            onStartFlashcards={handleStartFlashcards}
            onStartDiagnostic={() => setFocus({ kind: "diagnostic" })}
          />
        )}
        {tab === "belajar" && (
          <LearnTab
            domains={ALL_DOMAINS}
            focusTopics={profile.focusTopics}
            unitProgressMap={unitProgressMap}
            domainMasteryMap={domainMasteryMap}
            onStartDeepDive={(unitId) => openStudyFocus({ kind: "deep_dive", unitId })}
            onStartQuiz={(unitId) => openStudyFocus({ kind: "quiz", unitId })}
            onStartCase={(unitId) => openStudyFocus({ kind: "case", unitId })}
            onStartModuleCheck={(domainId) =>
              openStudyFocus({ kind: "module_check", domainId })
            }
          />
        )}
        {tab === "alat_kerja" && (
          <WorkToolsTab onOpenClause={(cid) => setActiveClauseId(cid)} />
        )}
        {tab === "progres" && (
          <ProgressTab
            profile={profile}
            view={progressView}
            activeRemedialPack={activeRemedialPack}
            diagnosticCompleted={profile.diagnosticCompleted}
            installedInfo={installedInfo}
            updateInfo={updateInfo}
            checkingUpdate={checkingUpdate}
            downloadState={downloadState}
            onCheckUpdate={handleCheckUpdate}
            onStartInAppUpdate={handleStartInAppUpdate}
            onRetryInstallDownloaded={handleRetryInstallDownloaded}
            onPracticeDomain={(domainId) => {
              const d = ALL_DOMAINS.find((x) => x.id === domainId);
              if (d?.units[0]) {
                openStudyFocus({ kind: "deep_dive", unitId: d.units[0].id });
              }
            }}
            onStartFlashcards={handleStartFlashcards}
            onOpenReadingSettings={() => setSettingsOpen(true)}
            onOpenProfileSetup={() => openEditProfile("app")}
            onStartDiagnostic={() => setFocus({ kind: "diagnostic" })}
            onStartRankExam={(isPractice) => setFocus({ kind: "rank_exam", isPractice })}
            onStartRemedialUnit={(unitId) =>
              openStudyFocus({ kind: "deep_dive", unitId })
            }
            onExportData={handleExportData}
            onImportData={async (txt) => {
              await importAllUserData(txt);
              await reloadAll();
            }}
            onResetData={async () => {
              await resetAllUserData();
              await reloadAll();
            }}
          />
        )}
      </main>

      <nav
        aria-label="Navigasi utama"
        className="mobile-bottom-nav lg:hidden fixed bottom-0 inset-x-0 z-20 border-t grid grid-cols-4"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-hairline)",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
      >
        {navItems.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={() => setTab(item.id)}
              className="flex flex-col items-center justify-center gap-1 min-h-[56px] py-2 text-[12px] font-medium border-t-2 cursor-pointer"
              style={{
                color: active ? "var(--text-primary)" : "var(--text-muted)",
                borderTopColor: active ? "var(--action-primary-bg)" : "transparent",
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <ClauseSheet clauseId={activeClauseId} onClose={() => setActiveClauseId(null)} />
      <ChecklistReferenceSheet
        checklistId={activeChecklistId}
        onClose={() => setActiveChecklistId(null)}
        onOpenClause={(cid) => {
          setActiveChecklistId(null);
          setActiveClauseId(cid);
        }}
      />
      <ReadingSettingsSheet
        open={settingsOpen}
        preferences={profile.preferences}
        onUpdate={updatePreferences}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
};
