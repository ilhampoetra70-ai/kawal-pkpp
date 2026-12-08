import MiniSearch from "minisearch";
import type {
  LegalCascadeLayer,
  RegulationClause,
  RegulationDocument,
  RegulationLifecycleStatus,
} from "../../schemas/types";

export interface RegulationCatalogEntry {
  id: string;
  shortTitle: string;
  clauseCount: number;
  status: RegulationLifecycleStatus;
  layer: LegalCascadeLayer;
}

export const REGULATION_CATALOG: RegulationCatalogEntry[] = [
  { id: "permenpan-10-2026", shortTitle: "PermenPAN-RB No. 10 Tahun 2026 (PKPP)", clauseCount: 22, status: "berlaku", layer: "permenpan_pkpp" },
  { id: "uu-7-2017-pemilu", shortTitle: "UU No. 7 Tahun 2017 (Pemilu)", clauseCount: 573, status: "diubah", layer: "uu_pemilu" },
  { id: "uu-7-2023-pemilu", shortTitle: "UU No. 7 Tahun 2023 (Perubahan UU Pemilu)", clauseCount: 2, status: "berlaku", layer: "uu_pemilu" },
  { id: "perbawaslu-5-2022", shortTitle: "Perbawaslu No. 5 Tahun 2022 (Pengawasan Pemilu)", clauseCount: 24, status: "diubah", layer: "perbawaslu" },
  { id: "perbawaslu-2-2024", shortTitle: "Perbawaslu No. 2 Tahun 2024 (Perubahan Pengawasan Pemilu)", clauseCount: 2, status: "berlaku", layer: "perbawaslu" },
  { id: "perbawaslu-7-2022", shortTitle: "Perbawaslu No. 7 Tahun 2022 (Penanganan Pelanggaran)", clauseCount: 64, status: "berlaku", layer: "perbawaslu" },
  { id: "perbawaslu-8-2022", shortTitle: "Perbawaslu No. 8 Tahun 2022 (Pelanggaran Administratif)", clauseCount: 76, status: "berlaku", layer: "perbawaslu" },
  { id: "perbawaslu-9-2022", shortTitle: "Perbawaslu No. 9 Tahun 2022 (Sengketa Proses)", clauseCount: 97, status: "berlaku", layer: "perbawaslu" },
  { id: "perbawaslu-1-2025", shortTitle: "Perbawaslu No. 1 Tahun 2025 (Pengawasan PDPB)", clauseCount: 16, status: "berlaku", layer: "perbawaslu" },
  { id: "pkpu-1-2025", shortTitle: "PKPU No. 1 Tahun 2025 (PDPB)", clauseCount: 43, status: "diubah", layer: "pkpu" },
  { id: "pkpu-1-2026", shortTitle: "PKPU No. 1 Tahun 2026 (Perubahan PDPB)", clauseCount: 2, status: "berlaku", layer: "pkpu" },
  { id: "peraturan-dkpp-2-2017", shortTitle: "Peraturan DKPP No. 2 Tahun 2017 (Kode Etik)", clauseCount: 26, status: "berlaku", layer: "peraturan_dkpp" },
  { id: "dkpp-filsafat-2018", shortTitle: "Filsafat Pemilu (DKPP, 2018)", clauseCount: 14, status: "berlaku", layer: "literatur_pemilu" },
];

export interface IndexedClause extends RegulationClause {
  docShortTitle: string;
  docStatus: RegulationDocument["status"];
  docSourceUrl: string;
  docLayer: RegulationDocument["layer"];
}

const clauseMap = new Map<string, IndexedClause>();
const allIndexedClauses: IndexedClause[] = [];
let searchIndex: MiniSearch<IndexedClause> | null = null;
let loaded = false;
let loadPromise: Promise<void> | null = null;

export function isRegistryLoaded(): boolean {
  return loaded;
}

export function getTotalClauseCount(): number {
  return loaded
    ? allIndexedClauses.length
    : REGULATION_CATALOG.reduce((sum, d) => sum + d.clauseCount, 0);
}

export async function loadAllRegulations(): Promise<void> {
  if (loaded) return;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const modules = await Promise.all([
      import("../../content/regulations/permenpan-rb-10-2026-pkpp.json"),
      import("../../content/regulations/uu-7-2017-pemilu.json"),
      import("../../content/regulations/uu-7-2023-perubahan-uu-pemilu.json"),
      import("../../content/regulations/perbawaslu-5-2022-pengawasan-pemilu.json"),
      import("../../content/regulations/perbawaslu-2-2024-perubahan-pengawasan-pemilu.json"),
      import("../../content/regulations/perbawaslu-7-2022-penanganan-pelanggaran.json"),
      import("../../content/regulations/perbawaslu-8-2022-pelanggaran-administratif.json"),
      import("../../content/regulations/perbawaslu-9-2022-sengketa-proses.json"),
      import("../../content/regulations/perbawaslu-1-2025-pengawasan-pdpb.json"),
      import("../../content/regulations/pkpu-1-2025-pdpb.json"),
      import("../../content/regulations/pkpu-1-2026-perubahan-pdpb.json"),
      import("../../content/regulations/peraturan-dkpp-2-2017-kode-etik.json"),
      import("../../content/regulations/dkpp-2019-filsafat-pemilu.json"),
    ]);

    for (const mod of modules) {
      const doc = (mod.default ?? mod) as unknown as RegulationDocument;
      for (const c of doc.clauses) {
        if (clauseMap.has(c.id)) continue;
        const item: IndexedClause = {
          ...c,
          docShortTitle: doc.shortTitle,
          docStatus: doc.status,
          docSourceUrl: doc.sourceUrl,
          docLayer: doc.layer,
        };
        clauseMap.set(c.id, item);
        allIndexedClauses.push(item);
      }
    }

    searchIndex = new MiniSearch<IndexedClause>({
      fields: ["articleLabel", "sectionTitle", "steSummary", "verbatimText", "docShortTitle"],
      storeFields: ["id"],
      searchOptions: {
        boost: { articleLabel: 3, sectionTitle: 2, docShortTitle: 1.5, steSummary: 1.4 },
        prefix: true,
        fuzzy: 0.15,
      },
    });
    searchIndex.addAll(allIndexedClauses);
    loaded = true;
  })();

  return loadPromise;
}

export function getClauseByIdSync(id: string): IndexedClause | undefined {
  return clauseMap.get(id);
}

export async function getClauseByIdAsync(id: string): Promise<IndexedClause | undefined> {
  if (!loaded) await loadAllRegulations();
  return clauseMap.get(id);
}

export async function searchRegulationsAsync(
  query: string,
  docIdFilter?: string,
  limit = 18
): Promise<IndexedClause[]> {
  const q = query.trim();
  if (!q) return [];
  if (!loaded) await loadAllRegulations();
  if (!searchIndex) return [];

  const hits = searchIndex.search(q);
  const results: IndexedClause[] = [];
  for (const h of hits) {
    const item = clauseMap.get(String(h.id));
    if (!item) continue;
    if (docIdFilter && docIdFilter !== "all" && item.documentId !== docIdFilter) continue;
    results.push(item);
    if (results.length >= limit) break;
  }
  return results;
}
