/**
 * Parser aman untuk token penekanan bacaan semantik (tanpa raw HTML):
 * - [[deadline:7 hari]]      -> sorotan tenggat / angka hukum
 * - [[term:syarat formil]]   -> istilah hukum / subjek wewenang
 * - [[exception:kecuali]]    -> larangan / pengecualian kritis
 */

export type MarkupSegment =
  | { kind: "text"; value: string }
  | { kind: "deadline"; value: string }
  | { kind: "term"; value: string }
  | { kind: "exception"; value: string };

const TOKEN_RE = /\[\[(deadline|term|exception):([^\]]+)\]\]/g;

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
