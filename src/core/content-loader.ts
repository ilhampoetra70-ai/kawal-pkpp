import type { DocumentChecklist, DomainPack, FlashcardItem, StudyUnit } from "../../schemas/types";

import d01 from "../../content/domains/d01-fondasi-uu-pemilu.json";
import d02 from "../../content/domains/d02-uraian-tugas-pkpp.json";
import d03 from "../../content/domains/d03-pencegahan-pengawasan.json";
import d04 from "../../content/domains/d04-penanganan-pelanggaran.json";
import d05 from "../../content/domains/d05-penyelesaian-sengketa.json";
import d08 from "../../content/domains/d08-pengawasan-pdpb.json";
import w01 from "../../content/domains/w01-filsafat-pemilu.json";
import w02 from "../../content/domains/w02-teori-permainan-pengawasan.json";

import formA from "../../content/checklists/form-a-pengawasan.json";
import verifikasiLaporan from "../../content/checklists/verifikasi-laporan-pelanggaran.json";

export const ALL_DOMAINS: DomainPack[] = (
  [d01, d02, d03, d04, d05, d08, w01, w02] as unknown as DomainPack[]
).sort((a, b) => a.order - b.order);

export const ALL_CHECKLISTS: DocumentChecklist[] = [
  formA,
  verifikasiLaporan,
] as unknown as DocumentChecklist[];

export function getDomainById(id: string): DomainPack | undefined {
  return ALL_DOMAINS.find((d) => d.id === id);
}

export function getUnitById(unitId: string): { domain: DomainPack; unit: StudyUnit } | undefined {
  for (const domain of ALL_DOMAINS) {
    const unit = domain.units.find((u) => u.id === unitId);
    if (unit) return { domain, unit };
  }
  return undefined;
}

export function getFlashcardById(id: string): FlashcardItem | undefined {
  for (const domain of ALL_DOMAINS) {
    for (const unit of domain.units) {
      const fc = unit.flashcards.find((f) => f.id === id);
      if (fc) return fc;
    }
  }
  return undefined;
}

export function getAllFlashcards(): FlashcardItem[] {
  const list: FlashcardItem[] = [];
  for (const domain of ALL_DOMAINS) {
    for (const unit of domain.units) {
      list.push(...unit.flashcards);
    }
  }
  return list;
}
