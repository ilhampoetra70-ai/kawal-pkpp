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
              className="font-semibold border-b border-dotted pb-[1px]"
              style={{
                color: "var(--emphasis-term-text)",
                borderColor: "var(--emphasis-term-underline)",
              }}
            >
              {seg.value}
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
              {seg.value}
            </span>
          );
        }
        return <React.Fragment key={idx}>{seg.value}</React.Fragment>;
      })}
    </span>
  );
};
