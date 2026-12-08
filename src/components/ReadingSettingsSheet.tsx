import React from "react";
import type { AppTheme, ReadingFontSize, ReadingPreferences } from "../../schemas/types";
import { BottomSheet } from "./BottomSheet";
import { IconCheck, IconMoon, IconSun } from "./Icons";

interface ReadingSettingsSheetProps {
  open: boolean;
  preferences: ReadingPreferences;
  onUpdate: (patch: Partial<ReadingPreferences>) => void;
  onClose: () => void;
}

export const ReadingSettingsSheet: React.FC<ReadingSettingsSheetProps> = ({
  open,
  preferences,
  onUpdate,
  onClose,
}) => {
  const selectTheme = (theme: AppTheme) => {
    onUpdate({ theme, followSystemTheme: false });
  };

  const selectFont = (fontSize: ReadingFontSize) => {
    onUpdate({ fontSize });
  };

  return (
    <BottomSheet open={open} title="Tampilan baca" onClose={onClose}>
      <div className="flex flex-col gap-6">
        {/* Section 1: Tema (Kertas & Malam saja) */}
        <section className="flex flex-col gap-2">
          <span
            className="text-[11px] font-semibold uppercase tracking-[0.8px]"
            style={{ color: "var(--text-muted)" }}
          >
            Tema
          </span>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Pilih tema baca">
            {(
              [
                { id: "kertas" as const, label: "Kertas", swatch: "#F7F3EB", icon: <IconSun /> },
                { id: "malam" as const, label: "Malam", swatch: "#121721", icon: <IconMoon /> },
              ]
            ).map((opt) => {
              const selected = !preferences.followSystemTheme && preferences.theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => selectTheme(opt.id)}
                  className="flex items-center justify-between gap-2 min-h-[52px] px-3.5 py-3 rounded-[6px] border cursor-pointer transition-colors"
                  style={{
                    backgroundColor: selected ? "var(--bg-subtle)" : "var(--bg-canvas)",
                    borderColor: selected ? "var(--accent-brass)" : "var(--border-hairline)",
                    color: "var(--text-primary)",
                  }}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className="w-5 h-5 rounded-full border shrink-0"
                      style={{
                        backgroundColor: opt.swatch,
                        borderColor: "var(--border-strong)",
                      }}
                      aria-hidden="true"
                    />
                    <span style={{ color: "var(--text-muted)" }}>{opt.icon}</span>
                    <span className="text-[15px] font-medium">{opt.label}</span>
                  </span>
                  {selected && (
                    <span style={{ color: "var(--accent-brass)" }}>
                      <IconCheck className="w-4 h-4" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 2: Ukuran huruf */}
        <section className="flex flex-col gap-2">
          <span
            className="text-[11px] font-semibold uppercase tracking-[0.8px]"
            style={{ color: "var(--text-muted)" }}
          >
            Ukuran huruf
          </span>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Ukuran huruf bacaan">
            {(
              [
                { id: "sm" as const, label: "Kecil" },
                { id: "md" as const, label: "Sedang" },
                { id: "lg" as const, label: "Besar" },
              ]
            ).map((opt) => {
              const selected = preferences.fontSize === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => selectFont(opt.id)}
                  className="min-h-[44px] rounded-[6px] border text-[14px] font-medium cursor-pointer transition-colors"
                  style={{
                    backgroundColor: selected ? "var(--action-primary-bg)" : "var(--bg-canvas)",
                    color: selected ? "var(--action-primary-text)" : "var(--text-primary)",
                    borderColor: selected ? "var(--action-primary-bg)" : "var(--border-hairline)",
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 3: Ikuti tema perangkat & Kurangi gerakan */}
        <section
          className="flex flex-col divide-y border-t"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <label className="flex items-center justify-between gap-4 py-3.5 cursor-pointer">
            <span className="text-[15px]" style={{ color: "var(--text-primary)" }}>
              Ikuti tema perangkat
            </span>
            <input
              type="checkbox"
              checked={preferences.followSystemTheme}
              onChange={(e) => onUpdate({ followSystemTheme: e.target.checked })}
              className="w-5 h-5 accent-[var(--accent-brass)] cursor-pointer"
            />
          </label>
          <label
            className="flex items-center justify-between gap-4 py-3.5 cursor-pointer"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <span className="text-[15px]" style={{ color: "var(--text-primary)" }}>
              Kurangi gerakan
            </span>
            <input
              type="checkbox"
              checked={preferences.reduceMotion}
              onChange={(e) => onUpdate({ reduceMotion: e.target.checked })}
              className="w-5 h-5 accent-[var(--accent-brass)] cursor-pointer"
            />
          </label>
        </section>
      </div>
    </BottomSheet>
  );
};
