"use client";

import type { ReactNode } from "react";
import { CustomGlyph } from "@/components/ceramic";
import { useNavTakeover } from "@/components/nav/NavShell";
import { useLessonKeys } from "@/hooks/useLessonKeys";

/** Calm full-screen takeover for Placement / Quick Review: hides the NavShell bars while open. */
export function FullScreenOverlay({
  label,
  onClose,
  header,
  children,
}: {
  label: string;
  onClose: () => void;
  header?: ReactNode;
  children: ReactNode;
}) {
  useNavTakeover(true);
  useLessonKeys({ onEscape: onClose });
  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-canvas" role="dialog" aria-modal="true" aria-label={label}>
      <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-3 border-b border-divider bg-canvas px-4 lg:px-8">
        <button
          type="button"
          onClick={onClose}
          className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-[15px] font-bold text-ink-muted hover:text-ink"
        >
          <CustomGlyph name="arrowRight" size={20} className="rotate-180" />
          Close
          <span aria-hidden className="hidden text-xs font-semibold lg:inline">
            Esc
          </span>
        </button>
        <div className="flex flex-1 items-center gap-3">{header}</div>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-6 lg:py-10">{children}</main>
    </div>
  );
}
