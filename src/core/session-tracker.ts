import type {
  LastStudySession,
  LastStudySessionStatus,
  UserUnitProgress,
} from "../../schemas/types";
import { getDomainById, getUnitById } from "./content-loader";

export type TrackableSessionInput =
  | { kind: "deep_dive"; unitId: string; sectionId?: string }
  | { kind: "quiz"; unitId: string }
  | { kind: "case"; unitId: string }
  | { kind: "module_check"; domainId: string }
  | { kind: "flashcards" };

export function buildLastStudySession(
  input: TrackableSessionInput,
  status: LastStudySessionStatus = "in_progress"
): LastStudySession | null {
  const updatedAt = new Date().toISOString();

  if (input.kind === "deep_dive") {
    const found = getUnitById(input.unitId);
    if (!found) return null;
    const labelBase =
      found.domain.stage === "pengayaan" ? "Bedah Materi" : "Bedah Regulasi";
    return {
      kind: "deep_dive",
      domainId: found.domain.id,
      unitId: found.unit.id,
      sectionId: input.sectionId,
      title: found.unit.title,
      contextLabel: `${labelBase} · ${found.domain.code}`,
      status,
      updatedAt,
    };
  }

  if (input.kind === "quiz") {
    const found = getUnitById(input.unitId);
    if (!found) return null;
    return {
      kind: "quiz",
      domainId: found.domain.id,
      unitId: found.unit.id,
      title: found.unit.title,
      contextLabel: `Kuis Analitis · ${found.domain.code}`,
      status,
      updatedAt,
    };
  }

  if (input.kind === "case") {
    const found = getUnitById(input.unitId);
    const scenario = found?.unit.caseScenarios[0];
    if (!found || !scenario) return null;
    return {
      kind: "case",
      domainId: found.domain.id,
      unitId: found.unit.id,
      title: scenario.title,
      contextLabel: `Simulasi Kasus · ${found.domain.code}`,
      status,
      updatedAt,
    };
  }

  if (input.kind === "module_check") {
    const domain = getDomainById(input.domainId);
    if (!domain) return null;
    return {
      kind: "module_check",
      domainId: domain.id,
      title: domain.title,
      contextLabel: `Cek Tuntas Modul · ${domain.code}`,
      status,
      updatedAt,
    };
  }

  return {
    kind: "flashcards",
    title: "Retensi pasal & tenggat",
    contextLabel: "Ulasan Flashcard",
    status,
    updatedAt,
  };
}

export function deriveFallbackLastSession(
  unitProgressList: UserUnitProgress[]
): LastStudySession | null {
  if (unitProgressList.length === 0) return null;

  const sorted = [...unitProgressList].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  );

  for (const up of sorted) {
    const found = getUnitById(up.unitId);
    if (!found) continue;

    if (!up.deepDiveCompleted) {
      return buildLastStudySession(
        {
          kind: "deep_dive",
          unitId: up.unitId,
          sectionId: up.deepDiveLastSectionId,
        },
        "in_progress"
      );
    }
    if ((up.bestQuizScorePercent ?? 0) < 80) {
      return buildLastStudySession({ kind: "quiz", unitId: up.unitId }, "in_progress");
    }
    if (found.unit.caseScenarios.length > 0 && !up.caseCompletedWithoutError) {
      return buildLastStudySession({ kind: "case", unitId: up.unitId }, "in_progress");
    }
    return buildLastStudySession(
      {
        kind: "deep_dive",
        unitId: up.unitId,
        sectionId: up.deepDiveLastSectionId,
      },
      "completed"
    );
  }

  return null;
}

export function resolveResumableSession(
  profileSession: LastStudySession | null | undefined,
  unitProgressList: UserUnitProgress[],
  dueFlashcardCount: number
): LastStudySession | null {
  const candidate = profileSession ?? deriveFallbackLastSession(unitProgressList);
  if (!candidate) return null;

  if (candidate.kind === "deep_dive" || candidate.kind === "quiz") {
    if (!candidate.unitId || !getUnitById(candidate.unitId)) return null;
    return candidate;
  }

  if (candidate.kind === "case") {
    if (!candidate.unitId) return null;
    const found = getUnitById(candidate.unitId);
    if (!found || found.unit.caseScenarios.length === 0) return null;
    return candidate;
  }

  if (candidate.kind === "module_check") {
    if (!candidate.domainId || !getDomainById(candidate.domainId)) return null;
    return candidate;
  }

  if (candidate.kind === "flashcards") {
    return dueFlashcardCount > 0 ? candidate : null;
  }

  return null;
}
