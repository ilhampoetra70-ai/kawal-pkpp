import React from "react";
import { parseItalicRuns, parseSemanticText } from "../core/markup-parser";

interface SemanticTextProps {
  text: string;
  className?: string;
}

function renderWithItalics(value: string, keyPrefix: string): React.ReactNode {
  const runs = parseItalicRuns(value);
  if (runs.length === 1 && !runs[0].italic) {
    return runs[0].value;
  }
  return runs.map((run, rIdx) =>
    run.italic ? (
      <em key={`${keyPrefix}-${rIdx}`} className="italic">
        {run.value}
      </em>
    ) : (
      <React.Fragment key={`${keyPrefix}-${rIdx}`}>{run.value}</React.Fragment>
    )
  );
}

export const SemanticText: React.FC<SemanticTextProps> = ({ text, className }) => {
  const segments = parseSemanticText(text);
  return (
    <span className={className}>
      {segments.map((seg, idx) => {
        if (seg.kind === "deadline") {
          return (
            <mark
              key={idx}
              className="inline-block px-1.5 py-0.5 rounded-[3px] font-semibold tabular-nums"
              style={{
                backgroundColor: "var(--emphasis-deadline-bg)",
                color: "var(--emphasis-deadline-text)",
              }}
            >
              {renderWithItalics(seg.value, `d-${idx}`)}
            </mark>
          );
        }
        if (seg.kind === "term") {
          return (
            <strong
              key={idx}
              className="font-semibold border-b border-dotted pb-[1px]"
              style={{
                color: "var(--emphasis-term-text)",
                borderColor: "var(--emphasis-term-underline)",
              }}
            >
              {renderWithItalics(seg.value, `t-${idx}`)}
            </strong>
          );
        }
        if (seg.kind === "exception") {
          return (
            <span
              key={idx}
              className="font-semibold px-1 py-[1px] rounded-[2px] border-b-[1.5px]"
              style={{
                color: "var(--text-primary)",
                backgroundColor: "var(--emphasis-exception-bg)",
                borderColor: "var(--emphasis-exception-border)",
              }}
            >
              {renderWithItalics(seg.value, `e-${idx}`)}
            </span>
          );
        }
        return (
          <React.Fragment key={idx}>
            {renderWithItalics(seg.value, `p-${idx}`)}
          </React.Fragment>
        );
      })}
    </span>
  );
};
