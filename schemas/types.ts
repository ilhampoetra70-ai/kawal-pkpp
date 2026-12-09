/**
 * Kawal PKPP — Kontrak Skema Data (Single Source of Truth)
 *
 * Seluruh lapisan aplikasi (UI, Learning Engine, Spaced Repetition,
 * Impact Tracker, dan skrip validasi konten) merujuk pada tipe di berkas ini.
 */

/* ============================================================================
 * 1. TIPE DASAR & ENUMERASI
 * ============================================================================ */

export type FunctionalRank =
  | "ahli_pertama"
  | "ahli_muda"
  | "ahli_madya"
  | "ahli_utama";

export type CurriculumStage =
  | "fondasi"
  | "inti_jabatan"
  | "ekstensi_operasional"
  | "pengayaan";

export type WorkContext =
  | "fondasi"
  | "non_tahapan"
  | "tahapan_pemilu"
  | "wawasan";

export type LegalCascadeLayer =
  | "uu_pemilu"
  | "uu_pilkada"
  | "perbawaslu"
  | "pkpu"
  | "permenpan_pkpp"
  | "sop_internal"
  | "peraturan_dkpp"
  | "literatur_pemilu";

export type RegulationLifecycleStatus =
  | "berlaku"
  | "diubah"
  | "dicabut"
  | "ditafsirkan_mk";

export type ContentVerificationStatus =
  | "placeholder_template"
  | "draft"
  | "verified";

/**
 * Teks bernarasi dengan dukungan token penekanan semantik aman (tanpa HTML mentah):
 * - [[deadline:7 hari]]      -> sorotan tenggat / angka hukum
 * - [[term:syarat formil]]   -> istilah hukum / subjek wewenang
 * - [[exception:kecuali]]    -> larangan / pengecualian kritis
 */
export type SemanticMarkedText = string;

/* ============================================================================
 * 2. REGISTRI REGULASI (SINGLE SOURCE OF TRUTH)
 * ============================================================================ */

export interface RegulationDocument {
  id: string; // Contoh: "uu-7-2017-pemilu", "permenpan-pkpp"
  shortTitle: string; // Contoh: "UU Pemilu No. 7 Tahun 2017"
  officialTitle: string;
  layer: LegalCascadeLayer;
  number: string;
  year: number;
  effectiveDate: string; // ISO YYYY-MM-DD
  status: RegulationLifecycleStatus;
  sourceUrl: string; // Wajib dari JDIH / peraturan.go.id
  verificationStatus: ContentVerificationStatus;
  verifiedBy?: string;
  verifiedAt?: string; // ISO YYYY-MM-DD
  notes?: string;
  clauses: RegulationClause[];
}

export interface RegulationClause {
  /** ID unik deterministik, mis. "uu-7-2017:p101" atau "perbawaslu-xx:p13-a1" */
  id: string;
  documentId: string;
  articleLabel: string; // Contoh: "Pasal 13 ayat (1)"
  sectionTitle?: string;
  /** Bunyi pasal asli (verbatim) dari dokumen resmi JDIH */
  verbatimText: string;
  /** Ringkasan singkat 1 kalimat STE100 untuk pratinjau pencarian */
  steSummary: string;
  keywords: string[];
  effectiveDate: string;
  status: RegulationLifecycleStatus;
  /** Diisi jika status = "diubah" atau "dicabut" untuk pelacakan dampak */
  supersededByClauseId?: string;
  /** Ringkasan perubahan (lama -> baru) untuk kartu Delta Update */
  changeSummary?: string;
}

export interface RegulationDeltaNotice {
  id: string;
  publishedAt: string; // ISO YYYY-MM-DD
  title: string; // Maks. 8 kata, gaya STE100
  summaryBefore: string;
  summaryAfter: string;
  oldClauseIds: string[];
  newClauseIds: string[];
  affectedDomainIds: string[];
  affectedUnitIds: string[];
}

/* ============================================================================
 * 3. DOMAIN PACK MODULAR (KURIKULUM, BEDAH REGULASI, KUIS, KASUS, FLASHCARD)
 * ============================================================================ */

export interface DomainPack {
  id: string; // Contoh: "d01-fondasi-uu-pemilu", "d08-pengawasan-pdpb"
  code: string; // Contoh: "D01", "D08"
  title: string;
  shortSubtitle: string; // Maks. 12 kata STE100
  stage: CurriculumStage;
  workContext: WorkContext;
  targetRanks: FunctionalRank[];
  /** Jika true, domain ini dihitung sebagai syarat wajib Uji Kenaikan Jenjang */
  isCoreForRank: boolean;
  prerequisiteDomainIds: string[];
  order: number;
  contentVersion: number;
  updatedAt: string; // ISO YYYY-MM-DD
  verificationStatus: ContentVerificationStatus;
  primaryClauseIds: string[];
  units: StudyUnit[];
  moduleMasteryCheck: ModuleMasteryCheck;
}

export interface StudyUnit {
  id: string; // Contoh: "d04-u01-syarat-formil"
  domainId: string;
  order: number;
  title: string;
  estimatedMinutes: {
    deepDive: number;
    quiz: number;
    caseSim?: number;
  };
  contentVersion: number;
  /** Prasyarat: Bedah Regulasi harus selesai sebelum Kuis terbuka (kecuali bypass diagnostik) */
  requireDeepDiveBeforeQuiz: boolean;
  deepDive: DeepDiveLecture;
  quizQuestions: QuizQuestion[];
  caseScenarios: CaseScenario[];
  flashcards: FlashcardItem[];
}

/* --- 3A. Bedah Regulasi (Deep Dive / Lecture) --- */

export interface DeepDiveLecture {
  id: string;
  title: string;
  /** Pemantik masalah kerja nyata (2 kalimat) agar pembaca dewasa tahu tujuan belajarnya */
  workplaceTrigger?: SemanticMarkedText;
  /** Urutan rantai hukum yang dibahas, mis. ["uu_pemilu", "perbawaslu", "permenpan_pkpp"] */
  legalCascadeOrder: LegalCascadeLayer[];
  sections: DeepDiveSection[];
}

export type VisualBlockTone = "neutral" | "brass" | "success" | "danger";

export interface KeyMetricsVisualBlock {
  kind: "key_metrics";
  afterParagraph?: number;
  caption: string;
  items: Array<{
    value: string;
    label: string;
    tone?: VisualBlockTone;
  }>;
}

export interface HierarchyNode {
  title: string;
  subtitle?: string;
  badge?: string;
  highlight?: boolean;
  siblings?: Array<{
    title: string;
    subtitle?: string;
  }>;
}

export interface HierarchyVisualBlock {
  kind: "hierarchy";
  afterParagraph?: number;
  caption: string;
  groups: Array<{
    groupLabel?: string;
    style?: "solid" | "dashed";
    nodes: HierarchyNode[];
  }>;
}

export interface TimelineVisualBlock {
  kind: "timeline";
  afterParagraph?: number;
  caption: string;
  steps: Array<{
    step: string;
    title: string;
    detail: string;
    badge?: string;
    tone?: VisualBlockTone;
  }>;
}

export interface DecisionBranchVisualBlock {
  kind: "decision_branch";
  afterParagraph?: number;
  caption: string;
  trigger: string;
  triggerSublabel?: string;
  branches: Array<{
    condition: string;
    target: string;
    detail: string;
    tone?: VisualBlockTone;
  }>;
}

export interface ComparisonVisualBlock {
  kind: "comparison";
  afterParagraph?: number;
  caption: string;
  panels: Array<{
    title: string;
    subtitle?: string;
    tone?: VisualBlockTone;
    items: string[];
  }>;
}

export interface BulletListVisualBlock {
  kind: "bullet_list";
  afterParagraph?: number;
  caption: string;
  layout?: "list" | "grid";
  items: Array<{
    code?: string;
    label: string;
    detail: string;
    tone?: VisualBlockTone;
  }>;
}

export interface PayoffMatrixCell {
  /** Nilai hasil pemain baris (kiri), mis. "+3" atau "-5" */
  rowPayoff: string;
  /** Nilai hasil pemain kolom (atas), mis. "+3" atau "0" */
  colPayoff: string;
  /** Ringkasan dampak 3-8 kata untuk pembaca non-ekonom */
  outcome: string;
  /** Tandai true jika sel ini merupakan Nash Equilibrium / titik kunci */
  isEquilibrium?: boolean;
  /** Lencana sel, mis. "NASH EQUILIBRIUM" atau "IDEAL KOLEKTIF" */
  badge?: string;
  tone?: VisualBlockTone;
}

export interface PayoffMatrixVisualBlock {
  kind: "payoff_matrix";
  afterParagraph?: number;
  caption: string;
  /** Panduan singkat 1 kalimat cara membaca matriks untuk pembaca non-ekonom */
  readingGuide?: string;
  rowPlayer: string;
  colPlayer: string;
  rowStrategies: [string, string];
  colStrategies: [string, string];
  cells: [[PayoffMatrixCell, PayoffMatrixCell], [PayoffMatrixCell, PayoffMatrixCell]];
  /** Kesimpulan intuitif 1-2 kalimat di bawah matriks */
  takeaway?: string;
}

export type DeepDiveVisualBlock =
  | KeyMetricsVisualBlock
  | HierarchyVisualBlock
  | TimelineVisualBlock
  | DecisionBranchVisualBlock
  | ComparisonVisualBlock
  | BulletListVisualBlock
  | PayoffMatrixVisualBlock;

export interface DeepDiveSection {
  id: string;
  order: number;
  layer: LegalCascadeLayer;
  heading: string;
  /** Paragraf padat bergaya STE100 teknis dengan token penekanan semantik */
  paragraphs: SemanticMarkedText[];
  /** Blok visual editorial terstruktur (diagram hierarki, alur waktu, perbandingan, poin) */
  visualBlocks?: DeepDiveVisualBlock[];
  /** Rujukan pasal asli yang ditampilkan di kotak "Bunyi Pasal Asli" */
  verbatimClauseIds: string[];
  /** Perbandingan terstruktur opsional, mis. Ahli Pertama vs Ahli Muda */
  comparisonTable?: {
    leftHeader: string;
    rightHeader: string;
    rows: Array<{ left: SemanticMarkedText; right: SemanticMarkedText }>;
  };
  /** Kotak "Perhatikan Detail & Pengecualian" */
  criticalNotes: SemanticMarkedText[];
  /** Kotak "Catatan Baca Kritis": memisahkan norma hukum positif dari pandangan doktrinal/penulis */
  criticalPerspective?: SemanticMarkedText;
}

/* --- 3B. Kuis Analitis (3 Varian Soal) --- */

export type QuizQuestionType =
  | "single_choice"
  | "authority_match"
  | "timeline_order";

export interface QuizQuestionBase {
  id: string;
  unitId: string;
  domainId: string;
  type: QuizQuestionType;
  targetRank: FunctionalRank;
  /** Pertanyaan singkat bergaya STE100 */
  prompt: SemanticMarkedText;
  /** Penjelasan umpan balik maks. 2 kalimat pendek */
  explanation: SemanticMarkedText;
  clauseIds: string[];
  /** Jika dijawab salah, flashcard terkait otomatis masuk antrean ulasan */
  linkedFlashcardId?: string;
}

export interface SingleChoiceQuestion extends QuizQuestionBase {
  type: "single_choice";
  options: Array<{
    key: "A" | "B" | "C" | "D";
    text: string;
  }>;
  correctKey: "A" | "B" | "C" | "D";
  /** Umpan balik spesifik per kunci opsi bila pengguna memilih jawaban yang keliru */
  optionFeedback?: Partial<Record<"A" | "B" | "C" | "D", SemanticMarkedText>>;
}

export interface AuthorityMatchQuestion extends QuizQuestionBase {
  type: "authority_match";
  /** Menguji pembedaan wewenang antarjenjang (mis. Ahli Pertama vs Ahli Muda) */
  taskStatement: string;
  choices: Array<{
    rank: FunctionalRank;
    label: string;
  }>;
  correctRank: FunctionalRank;
}

export interface TimelineOrderQuestion extends QuizQuestionBase {
  type: "timeline_order";
  /** Langkah prosedur yang harus diurutkan dengan benar */
  steps: Array<{
    id: string;
    label: string;
    deadlineNote?: string;
  }>;
  correctStepOrder: string[];
}

export type QuizQuestion =
  | SingleChoiceQuestion
  | AuthorityMatchQuestion
  | TimelineOrderQuestion;

/* --- 3C. Simulasi Kasus Bercabang --- */

export interface CaseAttachment {
  id: string;
  title: string; // Contoh: "Foto spanduk", "Catatan penerimaan berkas"
  kind: "dokumen" | "foto_deskripsi" | "catatan" | "data_pemilih";
  /** Konten fiktif/anonim (dilarang memuat data perkara nyata) */
  summary: SemanticMarkedText;
}

export interface CaseChoice {
  id: string;
  label: string; // Kalimat aktif imperatif STE100
  isSopCompliant: boolean;
  consequenceText: SemanticMarkedText;
  sopFeedback: SemanticMarkedText;
  clauseIds: string[];
  /** Node berikutnya, atau null bila skenario selesai */
  nextNodeId: string | null;
}

export interface CaseNode {
  id: string;
  stepNumber: number;
  situationText: SemanticMarkedText;
  /** Blok visual opsional (mis. matriks payoff / percabangan) di dalam berkas kasus */
  visualBlock?: DeepDiveVisualBlock;
  attachments?: CaseAttachment[];
  choices: CaseChoice[];
}

export interface CaseScenario {
  id: string;
  caseCode: string; // Contoh: "KASUS-01", "PDPB-01"
  domainId: string;
  unitId: string;
  targetRank: FunctionalRank;
  title: string;
  /** Wajib true: penanda bahwa kasus bersifat fiktif/anonim */
  isFictionalized: true;
  /** Tautan opsional ke Checklist Kerja terkait agar Belajar terhubung ke Alat Kerja */
  relatedChecklistId?: string;
  entryNodeId: string;
  nodes: Record<string, CaseNode>;
  clauseIds: string[];
}

/* --- 3D. Flashcard Retensi (1 Kartu = 1 Fakta Atomik) --- */

export interface FlashcardItem {
  id: string;
  domainId: string;
  unitId: string;
  /** Kategori fakta yang ditekankan */
  factType: "deadline" | "authority" | "definition" | "exception" | "sequence";
  frontPrompt: string; // Maks. 20 kata STE100
  backHighlight: string; // Fakta kunci yang disorot, mis. "7 hari"
  backContext: string; // 1 kalimat konteks ringkas
  clauseIds: string[];
}

/* --- 3E. Cek Tuntas Modul (Evaluasi Lapis 2 - Soft Gate) --- */

export interface ModuleMasteryCheck {
  id: string;
  domainId: string;
  passScorePercent: number; // Default: 80
  questionIds: string[];
  caseScenarioId?: string;
}

/* ============================================================================
 * 4. ALAT KERJA (CHECKLIST DOKUMEN)
 * ============================================================================ */

export interface DocumentChecklist {
  id: string; // Contoh: "form-a-pengawasan", "form-a-pdpb"
  title: string;
  shortTitle?: string;
  workContext: WorkContext;
  relatedDomainIds: string[];
  contentVersion: number;
  verificationStatus: ContentVerificationStatus;
  sections: Array<{
    id: string;
    heading: string; // Contoh: "SYARAT FORMIL", "SYARAT MATERIL"
    items: ChecklistItem[];
  }>;
}

export interface ChecklistItem {
  id: string;
  label: string; // Ringkas gaya STE100
  required: boolean;
  clauseIds: string[];
  /** Contoh isian baik vs keliru (dibuka lewat bottom sheet di HP) */
  exampleComparison?: {
    goodExample: string;
    badExample: string;
    whyItMatters: string;
  };
}

/* ============================================================================
 * 5. STATE PENGGUNA, SPACED REPETITION & PROGRES 3 BAR (INDEXEDDB)
 * ============================================================================ */

export type AppTheme = "kertas" | "malam";
export type ReadingFontSize = "sm" | "md" | "lg";
export type FlashcardRating = "lupa" | "ragu" | "ingat";
export type WorkUnitLevel = "bawaslu_ri" | "provinsi" | "kab_kota";
export type DailyTargetMinutes = 5 | 10 | 20;
export type StudyFocusTopic =
  | "semua_inti"
  | "pencegahan_form_a"
  | "penanganan_pelanggaran"
  | "sengketa_proses"
  | "pdpb_non_tahapan"
  | "etika_filsafat"
  | "teori_permainan";

export type LastStudySessionKind =
  | "deep_dive"
  | "quiz"
  | "case"
  | "module_check"
  | "flashcards";

export type LastStudySessionStatus = "in_progress" | "completed";

export interface LastStudySession {
  kind: LastStudySessionKind;
  domainId?: string;
  unitId?: string;
  /** ID subbab terakhir pada Bedah Regulasi (khusus kind === "deep_dive") */
  sectionId?: string;
  /** Judul ringkas sesi untuk tampil langsung di tombol buffer */
  title: string;
  /** Label jenis & kode domain, mis. "Bedah Regulasi · D04" */
  contextLabel: string;
  status: LastStudySessionStatus;
  /** ISO timestamp terakhir dibuka atau diperbarui */
  updatedAt: string;
}

export interface ReadingPreferences {
  theme: AppTheme;
  followSystemTheme: boolean;
  fontSize: ReadingFontSize;
  reduceMotion: boolean;
  flashcardDailyCap: number; // Default: 15 (rentang aman 10-25 sesuai target harian)
}

export interface UserProfile {
  id: string;
  displayName: string;
  currentRank: FunctionalRank;
  workUnitLevel?: WorkUnitLevel;
  focusTopics?: StudyFocusTopic[];
  dailyTargetMinutes?: DailyTargetMinutes;
  onboardingCompleted?: boolean;
  lastStudySession?: LastStudySession | null;
  totalXp: number;
  streakDays: number;
  lastStudyDate?: string; // ISO YYYY-MM-DD
  streakFreezeAvailable: number;
  diagnosticCompleted: boolean;
  earnedBadgeIds: string[];
  preferences: ReadingPreferences;
}

export interface UserUnitProgress {
  unitId: string;
  domainId: string;
  deepDiveCompleted: boolean;
  deepDiveLastSectionId?: string;
  /** Versi konten saat terakhir dibaca; memicu Delta Update jika < unit.contentVersion */
  completedContentVersion: number;
  unlockedViaDiagnostic: boolean;
  bestQuizScorePercent?: number;
  caseCompletedWithoutError: boolean;
  updatedAt: string;
}

export interface UserDomainMastery {
  domainId: string;
  status: "belum_mulai" | "sedang_dipelajari" | "belum_tuntas" | "tuntas";
  /** Skor gabungan: 60% Cek Tuntas + 25% Kuis/Kasus + 15% Retensi Flashcard */
  masteryPercent: number;
  lastModuleCheckScore?: number;
  hasPendingRegulationUpdate: boolean;
  updatedAt: string;
}

export interface UserFlashcardState {
  flashcardId: string;
  domainId: string;
  unlockedAt: string;
  /** Prioritas ekstra jika dipicu oleh soal kuis salah atau Delta Update */
  priorityBoost: number;
  repetitions: number;
  intervalDays: number;
  easeFactor: number; // Default SM-2: 2.5
  nextReviewDate: string; // ISO YYYY-MM-DD
  lastRating?: FlashcardRating;
  maturity: "baru" | "dipelajari" | "kuat"; // kuat jika intervalDays >= 21
}

export interface RemedialPack {
  id: string;
  targetRank: FunctionalRank;
  createdAt: string;
  weakClauseIds: string[];
  requiredUnitIds: string[];
  completedUnitIds: string[];
  isCompleted: boolean;
}

export interface UserRankExamAttempt {
  id: string;
  targetRank: FunctionalRank;
  takenAt: string;
  durationSeconds: number;
  totalScorePercent: number;
  domainScores: Record<string, number>;
  passed: boolean; // true jika total >= 80% dan semua domain inti >= 65%
  generatedRemedialPackId?: string;
}

/** View-model terhitung untuk 3 jenis bar di Tab Progres */
export interface ThreeBarProgressView {
  rankGate: {
    currentRank: FunctionalRank;
    nextRank: FunctionalRank | null;
    coreDomainsCompleted: number;
    coreDomainsTotal: number;
    domainsAboveThreshold: number;
    minDomainThresholdPercent: number; // 75
    currentXp: number;
    requiredXp: number;
    canStartRankExam: boolean;
    activeRemedialPackId?: string;
  };
  domainBars: Array<{
    domainId: string;
    title: string;
    masteryPercent: number;
    targetThresholdPercent: number; // 80
    severity: "kritis" | "hampir_tuntas" | "tuntas";
    hasRegulationUpdate: boolean;
  }>;
  retentionBar: {
    strongCount: number;
    learningCount: number;
    dueTodayCount: number;
    cappedTodayCount: number;
  };
}
