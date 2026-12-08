import type { FlashcardRating, UserFlashcardState } from "../../schemas/types";

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(isoDate + "T00:00:00");
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

export function createInitialFlashcardState(
  flashcardId: string,
  domainId: string,
  priorityBoost = 0
): UserFlashcardState {
  const today = todayIso();
  return {
    flashcardId,
    domainId,
    unlockedAt: today,
    priorityBoost,
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    nextReviewDate: today,
    maturity: "baru",
  };
}

/**
 * Algoritma SM-2 ringkas dengan 3 penilaian: Lupa, Ragu, Ingat.
 */
export function scheduleFlashcard(
  state: UserFlashcardState,
  rating: FlashcardRating,
  today = todayIso()
): UserFlashcardState {
  let { repetitions, intervalDays, easeFactor } = state;

  if (rating === "lupa") {
    repetitions = 0;
    intervalDays = 1;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
  } else if (rating === "ragu") {
    repetitions = Math.max(1, repetitions);
    intervalDays = intervalDays <= 1 ? 2 : Math.max(2, Math.round(intervalDays * 1.2));
    easeFactor = Math.max(1.5, easeFactor - 0.08);
  } else {
    // rating === "ingat"
    repetitions += 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 3;
    else if (repetitions === 3) intervalDays = 7;
    else intervalDays = Math.min(60, Math.round(intervalDays * easeFactor));
    easeFactor = Math.min(2.8, easeFactor + 0.05);
  }

  const maturity: UserFlashcardState["maturity"] =
    intervalDays >= 21 ? "kuat" : repetitions > 0 ? "dipelajari" : "baru";

  return {
    ...state,
    repetitions,
    intervalDays,
    easeFactor: Number(easeFactor.toFixed(2)),
    nextReviewDate: addDays(today, intervalDays),
    lastRating: rating,
    priorityBoost: rating === "ingat" ? 0 : Math.min(5, state.priorityBoost + 1),
    maturity,
  };
}

/**
 * Ambil antrean kartu jatuh tempo hari ini dengan Daily Cap (default 10),
 * diprioritaskan dari domain titik lemah dan kartu yang pernah salah.
 */
export function selectDueFlashcards(
  states: UserFlashcardState[],
  domainMasteryMap: Record<string, number>,
  dailyCap = 10,
  today = todayIso()
): { allDueCount: number; queue: UserFlashcardState[] } {
  const due = states.filter((s) => s.nextReviewDate <= today);
  due.sort((a, b) => {
    const scoreA = domainMasteryMap[a.domainId] ?? 50;
    const scoreB = domainMasteryMap[b.domainId] ?? 50;
    if (a.priorityBoost !== b.priorityBoost) return b.priorityBoost - a.priorityBoost;
    if (scoreA !== scoreB) return scoreA - scoreB;
    return a.nextReviewDate.localeCompare(b.nextReviewDate);
  });

  return {
    allDueCount: due.length,
    queue: due.slice(0, Math.max(1, dailyCap)),
  };
}
