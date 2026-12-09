/**
 * Parser aman untuk token penekanan bacaan semantik (tanpa raw HTML):
 * - [[deadline:7 hari]]      -> sorotan tenggat / angka hukum
 * - [[term:syarat formil]]   -> istilah hukum / subjek wewenang
 * - [[exception:kecuali]]    -> larangan / pengecualian kritis
 * - *istilah asing*          -> huruf miring eksplisit (plus deteksi otomatis istilah asing/Latin)
 */

export type MarkupSegment =
  | { kind: "text"; value: string }
  | { kind: "deadline"; value: string }
  | { kind: "term"; value: string }
  | { kind: "exception"; value: string };

export interface ItalicRun {
  italic: boolean;
  value: string;
}

const TOKEN_RE = /\[\[(deadline|term|exception):([^\]]+)\]\]/g;

/**
 * Daftar istilah asing & frasa Latin yang lazim muncul pada literatur hukum pemilu,
 * filsafat pemilu, dan teori permainan agar otomatis tampil miring sesuai EYD/PUEBI.
 * Diurutkan dari frasa terpanjang agar pencocokan tidak terpotong.
 */
const FOREIGN_TERMS = [
  "in claris non interpretatio",
  "must vote and vote well",
  "checks and balances",
  "Volunteer's Dilemma",
  "bounded rationality",
  "negligible influence",
  "backward induction",
  "compulsory voting",
  "mutatis mutandis",
  "Nash equilibrium",
  "Schelling point",
  "Inspection Game",
  "Goodhart's Law",
  "false negative",
  "false positive",
  "principal-agent",
  "ne bis in idem",
  "repeated game",
  "lex specialis",
  "empty threat",
  "ultra petita",
  "moral hazard",
  "free rider",
  "ex officio",
  "prima facie",
  "due process",
  "Volksgeist",
  "not to do",
  "screening",
  "one-shot",
  "zero-sum",
  "deadlock",
  "ad hoc",
  "payoff",
  "to do",
  "BATNA",
  "ZOPA",
];

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const FOREIGN_TERM_RE = new RegExp(
  `\\*([^*]+)\\*|(?<![\\p{L}\\p{N}])(${FOREIGN_TERMS.map(escapeRegex).join("|")})(?![\\p{L}\\p{N}])`,
  "giu"
);

export function parseItalicRuns(input: string): ItalicRun[] {
  const runs: ItalicRun[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  FOREIGN_TERM_RE.lastIndex = 0;
  while ((match = FOREIGN_TERM_RE.exec(input)) !== null) {
    if (match.index > lastIndex) {
      runs.push({ italic: false, value: input.slice(lastIndex, match.index) });
    }
    const matchedText = match[1] ?? match[2] ?? match[0];
    runs.push({ italic: true, value: matchedText });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < input.length) {
    runs.push({ italic: false, value: input.slice(lastIndex) });
  }

  return runs;
}

export function parseSemanticText(input: string): MarkupSegment[] {
  const segments: MarkupSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  TOKEN_RE.lastIndex = 0;
  while ((match = TOKEN_RE.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ kind: "text", value: input.slice(lastIndex, match.index) });
    }
    const kind = match[1] as "deadline" | "term" | "exception";
    segments.push({ kind, value: match[2] });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < input.length) {
    segments.push({ kind: "text", value: input.slice(lastIndex) });
  }

  return segments;
}
