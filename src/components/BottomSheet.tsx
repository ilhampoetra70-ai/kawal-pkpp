import React, { useEffect, useId, useRef } from "react";
import { IconClose } from "./Icons";

interface BottomSheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Native modal <dialog> bottom sheet mengikuti modern-web-guidance (dialog):
 * - Dibuka lewat showModal(), tanpa role="dialog" / aria-modal redundan.
 * - Menggunakan closedby="any" + fallback posisi pointer (untuk Safari).
 * - Judul menggunakan <h1> sebagai heading utama di dalam scope dialog.
 */
export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  title,
  onClose,
  children,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = "";
      onClose();
    };

    dialog.addEventListener("close", handleClose);

    // Fallback light-dismiss ketika closedby belum didukung browser
    let pressedOutside = false;
    const isOutsidePanel = (e: PointerEvent) => {
      const panel = panelRef.current;
      if (!panel) return false;
      const r = panel.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutsidePanel(e);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutsidePanel(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    const needsFallback = !("closedBy" in HTMLDialogElement.prototype);
    if (needsFallback) {
      dialog.addEventListener("pointerdown", handlePointerDown);
      dialog.addEventListener("pointerup", handlePointerUp);
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      if (needsFallback) {
        dialog.removeEventListener("pointerdown", handlePointerDown);
        dialog.removeEventListener("pointerup", handlePointerUp);
      }
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      className="bottom-sheet"
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div
        ref={panelRef}
        className="w-full max-w-xl rounded-t-[12px] border-t px-5 pt-6 pb-8 max-h-[82dvh] overflow-y-auto flex flex-col gap-5"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-hairline)",
        }}
      >
        <div className="flex items-center justify-between gap-4">
          <h1
            id={titleId}
            className="font-headline text-[20px] leading-[28px] font-semibold m-0"
            style={{ color: "var(--text-primary)" }}
          >
            {title}
          </h1>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label={`Tutup ${title}`}
            className="-mr-2 inline-flex items-center justify-center w-11 h-11 rounded-[4px] transition-colors cursor-pointer"
            style={{ color: "var(--text-primary)" }}
          >
            <IconClose className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
};
