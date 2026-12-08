import React from "react";
import { ALL_CHECKLISTS } from "../core/content-loader";
import { BottomSheet } from "./BottomSheet";

interface ChecklistReferenceSheetProps {
  checklistId: string | null;
  onClose: () => void;
  onOpenClause: (clauseId: string) => void;
}

export const ChecklistReferenceSheet: React.FC<ChecklistReferenceSheetProps> = ({
  checklistId,
  onClose,
  onOpenClause,
}) => {
  const checklist = checklistId
    ? ALL_CHECKLISTS.find((c) => c.id === checklistId)
    : undefined;

  return (
    <BottomSheet
      open={Boolean(checklistId)}
      title={checklist ? checklist.title : "Checklist Kerja"}
      onClose={onClose}
    >
      {!checklist ? (
        <p className="text-[14px]" style={{ color: "var(--text-muted)" }}>
          Checklist tidak ditemukan.
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-[13px] m-0" style={{ color: "var(--text-muted)" }}>
            Referensi cepat syarat formal dan materiel saat menganalisis berkas kasus.
          </p>
          {checklist.sections.map((sec) => (
            <section
              key={sec.id}
              className="rounded-[6px] border p-3.5 flex flex-col gap-2"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-hairline)",
              }}
            >
              <h2
                className="font-sans text-[11px] font-semibold uppercase tracking-[0.8px] m-0"
                style={{ color: "var(--text-muted)" }}
              >
                {sec.heading}
              </h2>
              <ul className="m-0 pl-4 flex flex-col gap-1.5 text-[14px] leading-[21px]">
                {sec.items.map((item) => (
                  <li key={item.id}>
                    <span>{item.label}</span>
                    {item.clauseIds[0] && (
                      <button
                        type="button"
                        onClick={() => onOpenClause(item.clauseIds[0])}
                        className="ml-2 text-[12px] underline underline-offset-4 cursor-pointer"
                        style={{ color: "var(--text-muted)" }}
                      >
                        Pasal
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </BottomSheet>
  );
};
