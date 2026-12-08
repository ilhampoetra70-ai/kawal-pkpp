import React from "react";
import { parseSemanticText } from "../core/markup-parser";

interface SemanticTextProps {
  text: string;
  className?: string;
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
              {seg.value}
            </mark>
          );
        }
        if (seg.kind === "term") {
          return (
            <strong
              key={idx}
              className="font-semibold"
              style={{ color: "var(--emphasis-term-text)" }}
            >
              {seg.value}
            </strong>
          );
        }
        if (seg.kind === "exception") {
          return (
            <span
              key={idx}
              className="font-semibold border-b"
              style={{
                color: "var(--text-primary)",
                borderColor: "var(--emphasis-exception-border)",
              }}
            >
              {seg.value}
            </span>
          );
        }
        return <React.Fragment key={idx}>{seg.value}</React.Fragment>;
      })}
    </span>
  );
};
