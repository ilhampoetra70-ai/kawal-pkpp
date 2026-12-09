import React from "react";
import type {
  BulletListVisualBlock,
  ComparisonVisualBlock,
  DecisionBranchVisualBlock,
  DeepDiveVisualBlock,
  HierarchyVisualBlock,
  KeyMetricsVisualBlock,
  PayoffMatrixVisualBlock,
  TimelineVisualBlock,
  VisualBlockTone,
} from "../../schemas/types";
import {
  IconCheck,
  IconClipboard,
  IconClose,
  IconHierarchy,
  IconListOrder,
  IconMatrix,
  IconMetrics,
  IconScale,
} from "./Icons";
import { SemanticText } from "./SemanticText";

const TONE_MAP: Record<
  VisualBlockTone,
  { accent: string; bg: string; text: string }
> = {
  neutral: {
    accent: "var(--action-primary-bg)",
    bg: "var(--bg-subtle)",
    text: "var(--text-primary)",
  },
  brass: {
    accent: "var(--accent-brass)",
    bg: "var(--accent-brass-bg)",
    text: "var(--accent-brass-text)",
  },
  success: {
    accent: "var(--status-success)",
    bg: "var(--status-success-bg)",
    text: "var(--status-success)",
  },
  danger: {
    accent: "var(--status-error)",
    bg: "var(--status-error-bg)",
    text: "var(--status-error)",
  },
};

const BLOCK_ICON_MAP: Record<DeepDiveVisualBlock["kind"], React.ReactNode> = {
  key_metrics: <IconMetrics className="w-3.5 h-3.5" />,
  hierarchy: <IconHierarchy className="w-3.5 h-3.5" />,
  timeline: <IconListOrder className="w-3.5 h-3.5" />,
  decision_branch: <IconHierarchy className="w-3.5 h-3.5" />,
  comparison: <IconScale className="w-3.5 h-3.5" />,
  bullet_list: <IconClipboard className="w-3.5 h-3.5" />,
  payoff_matrix: <IconMatrix className="w-3.5 h-3.5" />,
};

const BlockCaption: React.FC<{ text: string; kind: DeepDiveVisualBlock["kind"] }> = ({
  text,
  kind,
}) => (
  <div className="flex items-center justify-between gap-2 pb-1">
    <span
      className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.8px]"
      style={{ color: "var(--text-muted)" }}
    >
      <span className="shrink-0">{BLOCK_ICON_MAP[kind]}</span>
      <span>
        <SemanticText text={text} />
      </span>
    </span>
  </div>
);

const KeyMetricsBlockView: React.FC<{ block: KeyMetricsVisualBlock }> = ({ block }) => {
  const cols =
    block.items.length <= 2
      ? "grid-cols-2"
      : block.items.length === 4
      ? "grid-cols-2 sm:grid-cols-4"
      : "grid-cols-3";

  return (
    <figure className="m-0 flex flex-col gap-1.5" aria-label={block.caption}>
      <BlockCaption text={block.caption} kind="key_metrics" />
      <div className={`grid ${cols} gap-2.5`}>
        {block.items.map((item, idx) => {
          const t = TONE_MAP[item.tone ?? "neutral"];
          return (
            <div
              key={idx}
              className="rounded-[6px] border border-t-2 px-3 py-2.5 flex flex-col gap-1 min-w-0"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-hairline)",
                borderTopColor: t.accent,
              }}
            >
              <span
                className="font-mono-code text-[16px] leading-[22px] font-medium tabular-nums truncate"
                style={{ color: item.tone && item.tone !== "neutral" ? t.text : "var(--text-primary)" }}
              >
                {item.value}
              </span>
              <span
                className="text-[12px] leading-[16px]"
                style={{ color: "var(--text-subtle)" }}
              >
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </figure>
  );
};

const HierarchyBlockView: React.FC<{ block: HierarchyVisualBlock }> = ({ block }) => (
  <figure
    className="m-0 rounded-[6px] border p-4 flex flex-col gap-3"
    style={{
      backgroundColor: "var(--bg-surface)",
      borderColor: "var(--border-hairline)",
    }}
    aria-label={block.caption}
  >
    <BlockCaption text={block.caption} kind="hierarchy" />

    <div className="flex flex-col">
      {block.groups.map((group, gIdx) => {
        const isDashed = group.style === "dashed";
        return (
          <div key={gIdx} className="flex flex-col">
            {gIdx > 0 && (
              <div className="flex items-center gap-2 py-2.5">
                <div className="flex-1 h-px" style={{ backgroundColor: "var(--border-hairline)" }} />
                {group.groupLabel && (
                  <span
                    className="font-mono-code text-[10px] font-medium uppercase tracking-[0.8px]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {group.groupLabel}
                  </span>
                )}
                <div className="flex-1 h-px" style={{ backgroundColor: "var(--border-hairline)" }} />
              </div>
            )}

            {gIdx === 0 && group.groupLabel && (
              <span
                className="font-mono-code text-[10px] font-medium uppercase tracking-[0.8px] mb-2"
                style={{ color: "var(--text-muted)" }}
              >
                {group.groupLabel}
              </span>
            )}

            <div className="flex flex-col items-center">
              {group.nodes.map((node, nIdx) => {
                const borderStyle = isDashed ? "border-dashed" : "border-solid";
                const hasSiblings = Boolean(node.siblings && node.siblings.length > 0);
                return (
                  <React.Fragment key={nIdx}>
                    {nIdx > 0 && (
                      <div
                        aria-hidden="true"
                        className="w-px h-3.5"
                        style={{ backgroundColor: "var(--border-strong)" }}
                      />
                    )}

                    {hasSiblings ? (
                      <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div
                          className={`rounded-[4px] border ${borderStyle} px-3 py-2 flex items-center justify-between gap-2`}
                          style={{
                            backgroundColor: node.highlight
                              ? "var(--accent-brass-bg)"
                              : isDashed
                              ? "var(--bg-subtle)"
                              : "var(--bg-surface)",
                            borderColor: node.highlight
                              ? "var(--accent-brass)"
                              : "var(--border-strong)",
                          }}
                        >
                          <div className="min-w-0">
                            <div
                              className="text-[13px] font-semibold leading-[18px]"
                              style={{
                                color: node.highlight ? "var(--accent-brass-text)" : "var(--text-primary)",
                              }}
                            >
                              {node.title}
                            </div>
                            {node.subtitle && (
                              <div className="text-[12px] leading-[16px]" style={{ color: "var(--text-muted)" }}>
                                {node.subtitle}
                              </div>
                            )}
                          </div>
                          {node.badge && (
                            <span
                              className="font-mono-code shrink-0 px-1.5 py-0.5 rounded-[3px] text-[10px] font-medium tabular-nums"
                              style={{
                                backgroundColor: "var(--bg-subtle)",
                                color: "var(--text-subtle)",
                              }}
                            >
                              {node.badge}
                            </span>
                          )}
                        </div>

                        {node.siblings?.map((sib, sIdx) => (
                          <div
                            key={sIdx}
                            className={`rounded-[4px] border ${borderStyle} px-3 py-2 flex flex-col justify-center`}
                            style={{
                              backgroundColor: isDashed ? "var(--bg-subtle)" : "var(--bg-surface)",
                              borderColor: "var(--border-strong)",
                            }}
                          >
                            <div
                              className="text-[13px] font-semibold leading-[18px]"
                              style={{ color: "var(--text-primary)" }}
                            >
                              {sib.title}
                            </div>
                            {sib.subtitle && (
                              <div className="text-[12px] leading-[16px]" style={{ color: "var(--text-muted)" }}>
                                {sib.subtitle}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div
                        className={`w-full rounded-[4px] border ${borderStyle} px-3.5 py-2 flex items-center justify-between gap-2`}
                        style={{
                          backgroundColor: node.highlight
                            ? "var(--accent-brass-bg)"
                            : isDashed
                            ? "var(--bg-subtle)"
                            : "var(--bg-surface)",
                          borderColor: node.highlight
                            ? "var(--accent-brass)"
                            : isDashed
                            ? "var(--border-strong)"
                            : "var(--text-primary)",
                        }}
                      >
                        <div className="min-w-0">
                          <div
                            className="text-[13px] font-semibold leading-[18px]"
                            style={{
                              color: node.highlight ? "var(--accent-brass-text)" : "var(--text-primary)",
                            }}
                          >
                            {node.title}
                          </div>
                          {node.subtitle && (
                            <div className="text-[12px] leading-[17px]" style={{ color: "var(--text-muted)" }}>
                              {node.subtitle}
                            </div>
                          )}
                        </div>
                        {node.badge && (
                          <span
                            className="font-mono-code shrink-0 px-2 py-0.5 rounded-[3px] text-[11px] font-medium tabular-nums"
                            style={{
                              backgroundColor: node.highlight
                                ? "var(--bg-surface)"
                                : "var(--bg-subtle)",
                              color: node.highlight
                                ? "var(--accent-brass-text)"
                                : "var(--text-subtle)",
                            }}
                          >
                            {node.badge}
                          </span>
                        )}
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  </figure>
);

const TimelineBlockView: React.FC<{ block: TimelineVisualBlock }> = ({ block }) => (
  <figure
    className="m-0 rounded-[6px] border p-4 flex flex-col gap-3"
    style={{
      backgroundColor: "var(--bg-surface)",
      borderColor: "var(--border-hairline)",
    }}
    aria-label={block.caption}
  >
    <BlockCaption text={block.caption} kind="timeline" />

    <div className="flex flex-col">
      {block.steps.map((s, idx) => {
        const t = TONE_MAP[s.tone ?? "neutral"];
        const isLast = idx === block.steps.length - 1;
        return (
          <div key={idx} className="flex items-stretch gap-3">
            <div className="flex flex-col items-center shrink-0">
              <span
                className="w-6 h-6 rounded-full border flex items-center justify-center font-mono-code text-[11px] font-medium tabular-nums shrink-0"
                style={{
                  backgroundColor: s.tone && s.tone !== "neutral" ? t.bg : "var(--bg-subtle)",
                  borderColor: s.tone && s.tone !== "neutral" ? t.accent : "var(--border-strong)",
                  color: s.tone && s.tone !== "neutral" ? t.text : "var(--text-primary)",
                }}
              >
                {s.step}
              </span>
              {!isLast && (
                <div
                  aria-hidden="true"
                  className="w-px flex-1 my-1 min-h-[14px]"
                  style={{ backgroundColor: "var(--border-strong)" }}
                />
              )}
            </div>

            <div className={`flex-1 min-w-0 ${isLast ? "pb-0" : "pb-3.5"}`}>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span
                  className="text-[14px] leading-[20px] font-semibold"
                  style={{ color: "var(--text-primary)" }}
                >
                  {s.title}
                </span>
                {s.badge && (
                  <span
                    className="font-mono-code px-2 py-0.5 rounded-[3px] text-[11px] font-medium tabular-nums"
                    style={{
                      backgroundColor: t.bg,
                      color: t.text,
                    }}
                  >
                    {s.badge}
                  </span>
                )}
              </div>
              <p
                className="text-[13px] leading-[19px] m-0 mt-0.5"
                style={{ color: "var(--text-subtle)" }}
              >
                {s.detail}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  </figure>
);

const DecisionBranchBlockView: React.FC<{ block: DecisionBranchVisualBlock }> = ({ block }) => {
  const gridCols =
    block.branches.length === 2
      ? "grid-cols-1 sm:grid-cols-2"
      : block.branches.length >= 3
      ? "grid-cols-1 sm:grid-cols-2"
      : "grid-cols-1";

  return (
    <figure
      className="m-0 rounded-[6px] border p-4 flex flex-col gap-3"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-hairline)",
      }}
      aria-label={block.caption}
    >
      <BlockCaption text={block.caption} kind="decision_branch" />

      <div className="flex flex-col items-center">
        <div
          className="w-full rounded-[4px] border px-3.5 py-2.5 text-center"
          style={{
            backgroundColor: "var(--bg-subtle)",
            borderColor: "var(--text-primary)",
          }}
        >
          <div className="text-[13px] font-semibold leading-[18px]" style={{ color: "var(--text-primary)" }}>
            {block.trigger}
          </div>
          {block.triggerSublabel && (
            <div className="text-[12px] leading-[16px] mt-0.5" style={{ color: "var(--text-muted)" }}>
              {block.triggerSublabel}
            </div>
          )}
        </div>

        <div
          aria-hidden="true"
          className="w-px h-3"
          style={{ backgroundColor: "var(--border-strong)" }}
        />

        <div
          aria-hidden="true"
          className="hidden sm:block w-1/2 h-px"
          style={{ backgroundColor: "var(--border-strong)" }}
        />

        <div className={`w-full grid ${gridCols} gap-2.5 pt-1 sm:pt-2`}>
          {block.branches.map((br, idx) => {
            const t = TONE_MAP[br.tone ?? "neutral"];
            return (
              <div
                key={idx}
                className="rounded-[4px] border border-t-2 p-3 flex flex-col gap-1"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-hairline)",
                  borderTopColor: t.accent,
                }}
              >
                <span
                  className="font-mono-code text-[10px] font-medium uppercase tracking-[0.7px]"
                  style={{ color: br.tone && br.tone !== "neutral" ? t.text : "var(--text-muted)" }}
                >
                  {br.condition}
                </span>
                <strong
                  className="text-[14px] leading-[19px] font-semibold"
                  style={{ color: "var(--text-primary)" }}
                >
                  {br.target}
                </strong>
                <p className="text-[12px] leading-[18px] m-0" style={{ color: "var(--text-subtle)" }}>
                  {br.detail}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </figure>
  );
};

const ComparisonBlockView: React.FC<{ block: ComparisonVisualBlock }> = ({ block }) => {
  const cols = block.panels.length === 2 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1";

  return (
    <figure className="m-0 flex flex-col gap-1.5" aria-label={block.caption}>
      <BlockCaption text={block.caption} kind="comparison" />
      <div className={`grid ${cols} gap-2.5`}>
        {block.panels.map((panel, pIdx) => {
          const tone = panel.tone ?? "neutral";
          const t = TONE_MAP[tone];
          return (
            <div
              key={pIdx}
              className="rounded-[6px] border border-l-[3px] overflow-hidden flex flex-col"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-hairline)",
                borderLeftColor: t.accent,
              }}
            >
              <div
                className="px-3.5 py-2 border-b flex flex-col gap-0.5"
                style={{
                  backgroundColor: tone === "neutral" ? "var(--bg-subtle)" : t.bg,
                  borderColor: "var(--border-hairline)",
                }}
              >
                <span
                  className="text-[12px] font-semibold uppercase tracking-[0.6px]"
                  style={{ color: tone === "neutral" ? "var(--text-primary)" : t.text }}
                >
                  {panel.title}
                </span>
                {panel.subtitle && (
                  <span className="text-[11px]" style={{ color: "var(--text-subtle)" }}>
                    {panel.subtitle}
                  </span>
                )}
              </div>

              <ul className="m-0 p-3.5 list-none flex flex-col gap-2">
                {panel.items.map((item, iIdx) => (
                  <li
                    key={iIdx}
                    className="flex items-start gap-2 text-[13px] leading-[19px]"
                    style={{ color: "var(--text-primary)" }}
                  >
                    <span className="shrink-0 mt-0.5" style={{ color: t.text }}>
                      {tone === "danger" ? (
                        <IconClose className="w-3.5 h-3.5" />
                      ) : tone === "success" ? (
                        <IconCheck className="w-3.5 h-3.5" />
                      ) : (
                        <svg
                          className="w-3.5 h-3.5"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          aria-hidden="true"
                        >
                          <line x1="3" y1="8" x2="13" y2="8" />
                        </svg>
                      )}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </figure>
  );
};

const BulletListBlockView: React.FC<{ block: BulletListVisualBlock }> = ({ block }) => {
  const isGrid = block.layout === "grid";

  return (
    <figure
      className="m-0 rounded-[6px] border p-4 flex flex-col gap-3"
      style={{
        backgroundColor: "var(--bg-surface)",
        borderColor: "var(--border-hairline)",
      }}
      aria-label={block.caption}
    >
      <BlockCaption text={block.caption} kind="bullet_list" />

      {isGrid ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {block.items.map((item, idx) => {
            const t = TONE_MAP[item.tone ?? "neutral"];
            return (
              <div
                key={idx}
                className="rounded-[4px] border p-3 flex flex-col gap-1"
                style={{
                  backgroundColor: "var(--bg-subtle)",
                  borderColor: "var(--border-hairline)",
                }}
              >
                <div className="flex items-center gap-2">
                  {item.code && (
                    <span
                      className="font-mono-code px-1.5 py-0.5 rounded-[3px] text-[11px] font-medium tabular-nums shrink-0"
                      style={{
                        backgroundColor: item.tone && item.tone !== "neutral" ? t.bg : "var(--bg-surface)",
                        color: item.tone && item.tone !== "neutral" ? t.text : "var(--text-primary)",
                      }}
                    >
                      {item.code}
                    </span>
                  )}
                  <strong className="text-[13px] font-semibold" style={{ color: "var(--text-primary)" }}>
                    <SemanticText text={item.label} />
                  </strong>
                </div>
                <p className="text-[12px] leading-[18px] m-0" style={{ color: "var(--text-subtle)" }}>
                  <SemanticText text={item.detail} />
                </p>
              </div>
            );
          })}
        </div>
      ) : (
        <ul className="m-0 p-0 list-none flex flex-col gap-2.5">
          {block.items.map((item, idx) => {
            const t = TONE_MAP[item.tone ?? "neutral"];
            const marker = item.code ?? String(idx + 1).padStart(2, "0");
            return (
              <li key={idx} className="flex items-start gap-2.5">
                <span
                  className="font-mono-code shrink-0 mt-0.5 px-1.5 py-0.5 rounded-[3px] border text-[11px] font-medium tabular-nums"
                  style={{
                    backgroundColor: item.tone && item.tone !== "neutral" ? t.bg : "var(--bg-subtle)",
                    borderColor: item.tone && item.tone !== "neutral" ? t.accent : "var(--border-hairline)",
                    color: item.tone && item.tone !== "neutral" ? t.text : "var(--text-primary)",
                  }}
                >
                  {marker}
                </span>
                <div className="min-w-0 flex-1 text-[13px] leading-[20px]">
                  <strong className="font-semibold" style={{ color: "var(--text-primary)" }}>
                    <SemanticText text={item.label} />:{" "}
                  </strong>
                  <span style={{ color: "var(--text-subtle)" }}>
                    <SemanticText text={item.detail} />
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </figure>
  );
};

const PayoffMatrixBlockView: React.FC<{ block: PayoffMatrixVisualBlock }> = ({ block }) => (
  <figure
    className="m-0 rounded-[6px] border p-4 flex flex-col gap-3"
    style={{
      backgroundColor: "var(--bg-surface)",
      borderColor: "var(--border-hairline)",
    }}
    aria-label={block.caption}
  >
    <BlockCaption text={block.caption} kind="payoff_matrix" />

    {/* Panduan baca eksplisit untuk pembaca non-ekonom */}
    <div
      className="rounded-[4px] border px-3 py-2 flex flex-col gap-1.5 text-[12px] leading-[17px]"
      style={{
        backgroundColor: "var(--bg-canvas)",
        borderColor: "var(--border-hairline)",
        color: "var(--text-subtle)",
      }}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-2.5 h-2.5 rounded-[2px] shrink-0"
            style={{ backgroundColor: "var(--action-primary-bg)" }}
            aria-hidden="true"
          />
          <strong style={{ color: "var(--text-primary)" }}>Baris (Kiri):</strong>{" "}
          {block.rowPlayer}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-2.5 h-2.5 rounded-[2px] shrink-0"
            style={{ backgroundColor: "var(--accent-brass)" }}
            aria-hidden="true"
          />
          <strong style={{ color: "var(--text-primary)" }}>Kolom (Atas):</strong>{" "}
          {block.colPlayer}
        </span>
      </div>
      {block.readingGuide && (
        <p className="m-0 text-[11px] leading-[16px]" style={{ color: "var(--text-muted)" }}>
          <SemanticText text={block.readingGuide} />
        </p>
      )}
    </div>

    {/* Matriks 2x2 responsif */}
    <div className="overflow-x-auto -mx-1 px-1">
      <div
        className="grid gap-1.5 min-w-[290px]"
        style={{ gridTemplateColumns: "minmax(76px, 0.78fr) 1fr 1fr" }}
        role="table"
        aria-label={`Matriks hasil ${block.rowPlayer} dan ${block.colPlayer}`}
      >
        {/* Sudut kiri atas */}
        <div
          className="rounded-[4px] border px-2 py-2 flex flex-col justify-center gap-0.5 text-[10px] font-mono-code uppercase"
          style={{
            backgroundColor: "var(--bg-subtle)",
            borderColor: "var(--border-hairline)",
            color: "var(--text-muted)",
          }}
        >
          <span>↓ {block.rowPlayer}</span>
          <span>→ {block.colPlayer}</span>
        </div>

        {/* Header 2 strategi kolom */}
        {block.colStrategies.map((strat, cIdx) => (
          <div
            key={cIdx}
            role="columnheader"
            className="rounded-[4px] border border-t-2 px-2.5 py-2 flex items-center justify-center text-center text-[12px] leading-[16px] font-semibold"
            style={{
              backgroundColor: "var(--bg-subtle)",
              borderColor: "var(--border-hairline)",
              borderTopColor: "var(--accent-brass)",
              color: "var(--text-primary)",
            }}
          >
            {strat}
          </div>
        ))}

        {/* 2 Baris Strategi + 2x2 Sel Payoff */}
        {block.rowStrategies.map((rowStrat, rIdx) => (
          <React.Fragment key={rIdx}>
            <div
              role="rowheader"
              className="rounded-[4px] border border-l-2 px-2 py-2.5 flex items-center text-[12px] leading-[16px] font-semibold"
              style={{
                backgroundColor: "var(--bg-subtle)",
                borderColor: "var(--border-hairline)",
                borderLeftColor: "var(--action-primary-bg)",
                color: "var(--text-primary)",
              }}
            >
              {rowStrat}
            </div>

            {block.cells[rIdx].map((cell, cIdx) => {
              const t = TONE_MAP[cell.tone ?? (cell.isEquilibrium ? "brass" : "neutral")];
              const isHighlighted = Boolean(cell.isEquilibrium || (cell.tone && cell.tone !== "neutral"));
              return (
                <div
                  key={cIdx}
                  role="cell"
                  className="rounded-[4px] border p-2.5 flex flex-col justify-between gap-2 min-w-0"
                  style={{
                    borderWidth: cell.isEquilibrium ? "1.5px" : "1px",
                    backgroundColor: cell.isEquilibrium
                      ? t.bg
                      : isHighlighted
                      ? t.bg
                      : "var(--bg-canvas)",
                    borderColor: cell.isEquilibrium
                      ? t.accent
                      : isHighlighted
                      ? t.accent
                      : "var(--border-hairline)",
                  }}
                >
                  {cell.badge && (
                    <span
                      className="self-start px-1.5 py-0.5 rounded-[3px] text-[9px] font-mono-code font-semibold uppercase tracking-[0.5px]"
                      style={{
                        backgroundColor: cell.isEquilibrium
                          ? "var(--bg-surface)"
                          : "var(--bg-surface)",
                        color: t.text,
                      }}
                    >
                      {cell.badge}
                    </span>
                  )}

                  {/* Skor eksplisit berlabel (bukan pasangan angka mentah) */}
                  <div className="flex flex-col gap-1 text-[11px] font-mono-code tabular-nums">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate" style={{ color: "var(--text-muted)" }}>
                        {block.rowPlayer}
                      </span>
                      <strong style={{ color: "var(--text-primary)" }}>{cell.rowPayoff}</strong>
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate" style={{ color: "var(--text-muted)" }}>
                        {block.colPlayer}
                      </span>
                      <strong style={{ color: "var(--accent-brass-text)" }}>{cell.colPayoff}</strong>
                    </div>
                  </div>

                  <p
                    className="m-0 pt-1.5 border-t text-[11px] leading-[15px]"
                    style={{
                      borderColor: "var(--border-hairline)",
                      color: "var(--text-subtle)",
                    }}
                  >
                    <SemanticText text={cell.outcome} />
                  </p>
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>
    </div>

    {block.takeaway && (
      <div
        className="rounded-[4px] border border-l-2 px-3 py-2 text-[12px] leading-[18px]"
        style={{
          backgroundColor: "var(--bg-verbatim)",
          borderColor: "var(--border-hairline)",
          borderLeftColor: "var(--accent-brass)",
          color: "var(--text-primary)",
        }}
      >
        <strong className="font-semibold">Inti bacaan: </strong>
        <SemanticText text={block.takeaway} />
      </div>
    )}
  </figure>
);

export const VisualBlockRenderer: React.FC<{ block: DeepDiveVisualBlock }> = ({ block }) => {
  switch (block.kind) {
    case "key_metrics":
      return <KeyMetricsBlockView block={block} />;
    case "hierarchy":
      return <HierarchyBlockView block={block} />;
    case "timeline":
      return <TimelineBlockView block={block} />;
    case "decision_branch":
      return <DecisionBranchBlockView block={block} />;
    case "comparison":
      return <ComparisonBlockView block={block} />;
    case "bullet_list":
      return <BulletListBlockView block={block} />;
    case "payoff_matrix":
      return <PayoffMatrixBlockView block={block} />;
  }
};
