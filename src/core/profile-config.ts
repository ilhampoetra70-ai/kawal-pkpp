import type {
  AppTheme,
  DailyTargetMinutes,
  DomainPack,
  FunctionalRank,
  ReadingPreferences,
  StudyFocusTopic,
  UserProfile,
  WorkUnitLevel,
} from "../../schemas/types";

export const WORK_UNIT_OPTIONS: ReadonlyArray<{
  id: WorkUnitLevel;
  shortLabel: string;
  fullLabel: string;
}> = [
  { id: "bawaslu_ri", shortLabel: "Bawaslu RI", fullLabel: "Bawaslu RI" },
  { id: "provinsi", shortLabel: "Provinsi", fullLabel: "Bawaslu Provinsi" },
  { id: "kab_kota", shortLabel: "Kab/Kota", fullLabel: "Bawaslu Kab/Kota" },
];

export const RANK_DESCRIPTIONS: Record<FunctionalRank, string> = {
  ahli_pertama: "Identifikasi & bahan awal",
  ahli_muda: "Telaah & rekomendasi",
  ahli_madya: "Analisis lintas sektor",
  ahli_utama: "Peta jalan pengawasan",
};

export const FOCUS_TOPIC_OPTIONS: ReadonlyArray<{
  id: StudyFocusTopic;
  label: string;
  shortLabel: string;
  domainIds: readonly string[];
}> = [
  {
    id: "semua_inti",
    label: "Semua Domain Inti (Ukom)",
    shortLabel: "Semua Domain Inti",
    domainIds: [
      "d01-fondasi-uu-pemilu",
      "d02-uraian-tugas-pkpp",
      "d03-pencegahan-pengawasan",
      "d04-penanganan-pelanggaran",
      "d05-penyelesaian-sengketa",
      "d08-pengawasan-pdpb",
    ],
  },
  {
    id: "pencegahan_form_a",
    label: "Pencegahan & Form A",
    shortLabel: "Pencegahan & Form A",
    domainIds: ["d03-pencegahan-pengawasan"],
  },
  {
    id: "penanganan_pelanggaran",
    label: "Penanganan Pelanggaran",
    shortLabel: "Penanganan Pelanggaran",
    domainIds: ["d04-penanganan-pelanggaran"],
  },
  {
    id: "sengketa_proses",
    label: "Sengketa Proses",
    shortLabel: "Sengketa Proses",
    domainIds: ["d05-penyelesaian-sengketa"],
  },
  {
    id: "pdpb_non_tahapan",
    label: "PDPB Non-Tahapan",
    shortLabel: "PDPB",
    domainIds: ["d08-pengawasan-pdpb"],
  },
  {
    id: "etika_filsafat",
    label: "Etika & Filsafat",
    shortLabel: "Etika & Filsafat",
    domainIds: ["w01-filsafat-pemilu"],
  },
  {
    id: "teori_permainan",
    label: "Game Theory Pengawasan",
    shortLabel: "Game Theory",
    domainIds: ["w02-teori-permainan-pengawasan"],
  },
];

export const DAILY_TARGET_OPTIONS: ReadonlyArray<{
  minutes: DailyTargetMinutes;
  label: string;
  flashcardDailyCap: number;
}> = [
  { minutes: 5, label: "Ringan", flashcardDailyCap: 10 },
  { minutes: 10, label: "Rutin", flashcardDailyCap: 15 },
  { minutes: 20, label: "Intensif", flashcardDailyCap: 25 },
];

export function getFlashcardCapForTarget(minutes: DailyTargetMinutes): number {
  return DAILY_TARGET_OPTIONS.find((opt) => opt.minutes === minutes)?.flashcardDailyCap ?? 15;
}

export function getWorkUnitLabel(
  level: WorkUnitLevel | undefined,
  style: "short" | "full" = "short"
): string {
  const match = WORK_UNIT_OPTIONS.find((opt) => opt.id === level) ?? WORK_UNIT_OPTIONS[2];
  return style === "full" ? match.fullLabel : match.shortLabel;
}

export function normalizeFocusTopics(topics?: StudyFocusTopic[]): StudyFocusTopic[] {
  if (!topics || topics.length === 0) return ["semua_inti"];
  const specific = topics.filter((t) => t !== "semua_inti");
  return specific.length > 0 ? specific : ["semua_inti"];
}

export function getFocusSummaryLabel(topics?: StudyFocusTopic[]): string {
  const normalized = normalizeFocusTopics(topics);
  if (normalized.includes("semua_inti")) {
    return "Semua Domain Inti (Ukom)";
  }
  const labels = normalized
    .map((id) => FOCUS_TOPIC_OPTIONS.find((opt) => opt.id === id)?.shortLabel)
    .filter((v): v is string => Boolean(v));
  if (labels.length === 0) return "Semua Domain Inti (Ukom)";
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]} & ${labels[1]}`;
  return `${labels[0]}, ${labels[1]} +${labels.length - 2}`;
}

export function getPriorityDomainIds(topics?: StudyFocusTopic[]): Set<string> {
  const normalized = normalizeFocusTopics(topics);
  if (normalized.includes("semua_inti")) {
    return new Set();
  }
  const ids = new Set<string>();
  for (const topicId of normalized) {
    const opt = FOCUS_TOPIC_OPTIONS.find((item) => item.id === topicId);
    if (opt) {
      for (const domainId of opt.domainIds) {
        ids.add(domainId);
      }
    }
  }
  return ids;
}

export function getPrioritizedDomains(
  domains: DomainPack[],
  focusTopics?: StudyFocusTopic[]
): DomainPack[] {
  const mainDomains = domains.filter((d) => d.stage !== "pengayaan");
  const basePool = mainDomains.length > 0 ? mainDomains : domains;
  const priorityIds = getPriorityDomainIds(focusTopics);
  if (priorityIds.size === 0) {
    return basePool;
  }

  const prioritized = domains.filter((d) => priorityIds.has(d.id));
  const remaining = basePool.filter((d) => !priorityIds.has(d.id));
  return [...prioritized, ...remaining];
}

export function normalizeUserProfile(raw: UserProfile): UserProfile {
  const dailyTarget: DailyTargetMinutes =
    raw.dailyTargetMinutes === 5 || raw.dailyTargetMinutes === 10 || raw.dailyTargetMinutes === 20
      ? raw.dailyTargetMinutes
      : 10;

  const hasExistingProgress = raw.totalXp > 0 || raw.diagnosticCompleted;

  return {
    ...raw,
    displayName: raw.displayName?.trim() ? raw.displayName : "PKPP Bawaslu",
    workUnitLevel: raw.workUnitLevel ?? "kab_kota",
    focusTopics: normalizeFocusTopics(raw.focusTopics),
    dailyTargetMinutes: dailyTarget,
    onboardingCompleted: raw.onboardingCompleted ?? hasExistingProgress,
    lastStudySession: raw.lastStudySession ?? null,
    preferences: {
      ...raw.preferences,
      flashcardDailyCap:
        raw.preferences?.flashcardDailyCap ?? getFlashcardCapForTarget(dailyTarget),
    },
  };
}

export function resolveEffectiveTheme(prefs: ReadingPreferences): AppTheme {
  if (!prefs.followSystemTheme) return prefs.theme;
  if (typeof window !== "undefined" && window.matchMedia) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "malam" : "kertas";
  }
  return prefs.theme;
}
