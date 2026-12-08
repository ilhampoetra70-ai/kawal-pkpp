import Dexie, { type Table } from "dexie";
import type {
  RemedialPack,
  UserDomainMastery,
  UserFlashcardState,
  UserProfile,
  UserRankExamAttempt,
  UserUnitProgress,
} from "../../schemas/types";
import { normalizeUserProfile } from "../core/profile-config";

export interface ChecklistLocalState {
  checklistId: string;
  checkedItemIds: string[];
  note: string;
  updatedAt: string;
}

export class KawalPkppDB extends Dexie {
  profile!: Table<UserProfile, string>;
  unitProgress!: Table<UserUnitProgress, string>;
  domainMastery!: Table<UserDomainMastery, string>;
  flashcards!: Table<UserFlashcardState, string>;
  checklists!: Table<ChecklistLocalState, string>;
  rankExamAttempts!: Table<UserRankExamAttempt, string>;
  remedialPacks!: Table<RemedialPack, string>;

  constructor() {
    super("kawal_pkpp_db");
    this.version(1).stores({
      profile: "id",
      unitProgress: "unitId, domainId",
      domainMastery: "domainId",
      flashcards: "flashcardId, domainId, nextReviewDate",
      checklists: "checklistId",
    });
    this.version(2).stores({
      profile: "id",
      unitProgress: "unitId, domainId",
      domainMastery: "domainId",
      flashcards: "flashcardId, domainId, nextReviewDate",
      checklists: "checklistId",
      rankExamAttempts: "id, targetRank, takenAt",
      remedialPacks: "id, targetRank, isCompleted",
    });
  }
}

export const db = new KawalPkppDB();

export const DEFAULT_PROFILE: UserProfile = {
  id: "local-user",
  displayName: "PKPP Bawaslu",
  currentRank: "ahli_pertama",
  workUnitLevel: "kab_kota",
  focusTopics: ["semua_inti"],
  dailyTargetMinutes: 10,
  onboardingCompleted: false,
  lastStudySession: null,
  totalXp: 0,
  streakDays: 0,
  streakFreezeAvailable: 1,
  diagnosticCompleted: false,
  earnedBadgeIds: [],
  preferences: {
    theme: "kertas",
    followSystemTheme: true,
    fontSize: "md",
    reduceMotion: false,
    flashcardDailyCap: 15,
  },
};

export async function ensureProfile(): Promise<UserProfile> {
  const existing = await db.profile.get("local-user");
  if (existing) return normalizeUserProfile(existing);
  await db.profile.put(DEFAULT_PROFILE);
  return DEFAULT_PROFILE;
}

interface BackupPayload {
  schema: "kawal-pkpp-backup-v1";
  exportedAt: string;
  profile: UserProfile | null;
  unitProgress: UserUnitProgress[];
  domainMastery: UserDomainMastery[];
  flashcards: UserFlashcardState[];
  checklists: ChecklistLocalState[];
  rankExamAttempts: UserRankExamAttempt[];
  remedialPacks: RemedialPack[];
}

export async function exportAllUserData(): Promise<string> {
  const [
    profile,
    unitProgress,
    domainMastery,
    flashcards,
    checklists,
    rankExamAttempts,
    remedialPacks,
  ] = await Promise.all([
    db.profile.get("local-user"),
    db.unitProgress.toArray(),
    db.domainMastery.toArray(),
    db.flashcards.toArray(),
    db.checklists.toArray(),
    db.rankExamAttempts.toArray(),
    db.remedialPacks.toArray(),
  ]);

  const payload: BackupPayload = {
    schema: "kawal-pkpp-backup-v1",
    exportedAt: new Date().toISOString(),
    profile: profile ?? DEFAULT_PROFILE,
    unitProgress,
    domainMastery,
    flashcards,
    checklists,
    rankExamAttempts,
    remedialPacks,
  };

  return JSON.stringify(payload, null, 2);
}

export async function importAllUserData(jsonText: string): Promise<void> {
  const parsed = JSON.parse(jsonText) as Partial<BackupPayload>;
  if (parsed.schema !== "kawal-pkpp-backup-v1") {
    throw new Error("Format berkas cadangan tidak dikenali.");
  }

  await db.transaction(
    "rw",
    [
      db.profile,
      db.unitProgress,
      db.domainMastery,
      db.flashcards,
      db.checklists,
      db.rankExamAttempts,
      db.remedialPacks,
    ],
    async () => {
      await Promise.all([
        db.profile.clear(),
        db.unitProgress.clear(),
        db.domainMastery.clear(),
        db.flashcards.clear(),
        db.checklists.clear(),
        db.rankExamAttempts.clear(),
        db.remedialPacks.clear(),
      ]);

      await db.profile.put(parsed.profile ?? DEFAULT_PROFILE);
      if (Array.isArray(parsed.unitProgress) && parsed.unitProgress.length) {
        await db.unitProgress.bulkPut(parsed.unitProgress);
      }
      if (Array.isArray(parsed.domainMastery) && parsed.domainMastery.length) {
        await db.domainMastery.bulkPut(parsed.domainMastery);
      }
      if (Array.isArray(parsed.flashcards) && parsed.flashcards.length) {
        await db.flashcards.bulkPut(parsed.flashcards);
      }
      if (Array.isArray(parsed.checklists) && parsed.checklists.length) {
        await db.checklists.bulkPut(parsed.checklists);
      }
      if (Array.isArray(parsed.rankExamAttempts) && parsed.rankExamAttempts.length) {
        await db.rankExamAttempts.bulkPut(parsed.rankExamAttempts);
      }
      if (Array.isArray(parsed.remedialPacks) && parsed.remedialPacks.length) {
        await db.remedialPacks.bulkPut(parsed.remedialPacks);
      }
    }
  );
}

export async function resetAllUserData(): Promise<void> {
  await db.transaction(
    "rw",
    [
      db.profile,
      db.unitProgress,
      db.domainMastery,
      db.flashcards,
      db.checklists,
      db.rankExamAttempts,
      db.remedialPacks,
    ],
    async () => {
      await Promise.all([
        db.profile.clear(),
        db.unitProgress.clear(),
        db.domainMastery.clear(),
        db.flashcards.clear(),
        db.checklists.clear(),
        db.rankExamAttempts.clear(),
        db.remedialPacks.clear(),
      ]);
      await db.profile.put(DEFAULT_PROFILE);
    }
  );
}
