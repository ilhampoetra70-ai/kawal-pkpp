import type {
  DomainPack,
  FunctionalRank,
  ThreeBarProgressView,
  UserDomainMastery,
  UserFlashcardState,
  UserProfile,
} from "../../schemas/types";
import { todayIso } from "./spaced-repetition";

const RANK_ORDER: FunctionalRank[] = [
  "ahli_pertama",
  "ahli_muda",
  "ahli_madya",
  "ahli_utama",
];

export const RANK_LABELS: Record<FunctionalRank, string> = {
  ahli_pertama: "Ahli Pertama",
  ahli_muda: "Ahli Muda",
  ahli_madya: "Ahli Madya",
  ahli_utama: "Ahli Utama",
};

const RANK_XP_TARGET: Record<FunctionalRank, number> = {
  ahli_pertama: 5000,
  ahli_muda: 12000,
  ahli_madya: 25000,
  ahli_utama: 40000,
};

export function getNextRank(current: FunctionalRank): FunctionalRank | null {
  const idx = RANK_ORDER.indexOf(current);
  if (idx === -1 || idx >= RANK_ORDER.length - 1) return null;
  return RANK_ORDER[idx + 1];
}

export function buildThreeBarProgress(
  profile: UserProfile,
  domains: DomainPack[],
  domainMasteries: UserDomainMastery[],
  flashcards: UserFlashcardState[],
  today = todayIso()
): ThreeBarProgressView {
  const masteryMap = new Map(domainMasteries.map((m) => [m.domainId, m]));
  const coreDomains = domains.filter((d) => d.isCoreForRank);

  let coreCompleted = 0;
  let aboveThreshold = 0;

  const domainBars = domains
    .filter((d) => d.stage !== "pengayaan")
    .map((d) => {
      const m = masteryMap.get(d.id);
      const pct = m?.masteryPercent ?? 0;
      if (d.isCoreForRank) {
        if (m?.status === "tuntas") coreCompleted += 1;
        if (pct >= 75) aboveThreshold += 1;
      }
      const severity: "kritis" | "hampir_tuntas" | "tuntas" =
        pct >= 80 ? "tuntas" : pct >= 65 ? "hampir_tuntas" : "kritis";

      return {
        domainId: d.id,
        title: d.title,
        masteryPercent: pct,
        targetThresholdPercent: 80,
        severity,
        hasRegulationUpdate: m?.hasPendingRegulationUpdate ?? false,
      };
    })
    .sort((a, b) => a.masteryPercent - b.masteryPercent);

  const requiredXp = RANK_XP_TARGET[profile.currentRank];
  const canStartRankExam =
    coreDomains.length > 0 &&
    coreCompleted >= coreDomains.length &&
    aboveThreshold >= coreDomains.length &&
    profile.totalXp >= requiredXp;

  let strongCount = 0;
  let learningCount = 0;
  let dueTodayCount = 0;

  for (const fc of flashcards) {
    if (fc.nextReviewDate <= today) dueTodayCount += 1;
    if (fc.maturity === "kuat") strongCount += 1;
    else learningCount += 1;
  }

  return {
    rankGate: {
      currentRank: profile.currentRank,
      nextRank: getNextRank(profile.currentRank),
      coreDomainsCompleted: coreCompleted,
      coreDomainsTotal: coreDomains.length,
      domainsAboveThreshold: aboveThreshold,
      minDomainThresholdPercent: 75,
      currentXp: profile.totalXp,
      requiredXp,
      canStartRankExam,
    },
    domainBars,
    retentionBar: {
      strongCount,
      learningCount,
      dueTodayCount,
      cappedTodayCount: Math.min(dueTodayCount, profile.preferences.flashcardDailyCap),
    },
  };
}
