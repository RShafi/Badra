"use client";

import type { ReactNode } from "react";
import { CustomGlyph } from "@/components/ceramic";
import { useNavTakeover } from "@/components/nav/NavShell";
import { useLessonKeys, type LessonKeyHandlers } from "@/hooks/useLessonKeys";

/** Calm full-screen takeover for Placement / Quick Review: hides the NavShell bars while open. */
export function FullScreenOverlay({
  label,
  onClose,
  header,
  keys,
  children,
}: {
  label: string;
  onClose: () => void;
  header?: ReactNode;
  /** The host's own shortcuts (e.g. a Vault's 1–5 / Enter / Space), on the overlay's modal layer. */
  keys?: Omit<LessonKeyHandlers, "onEscape">;
  children: ReactNode;
}) {
  useNavTakeover(true);
  // Modal: anything underneath (a lesson, the Vault bench) stops hearing keys while this is open;
  // the overlay's own exercises render after it, so they still get theirs.
  useLessonKeys({ ...keys, onEscape: onClose }, { modal: true });
  return (
    <div className="fixed inset-0 z-40 flex min-h-[100dvh] flex-col overflow-y-auto bg-canvas" role="dialog" aria-modal="true" aria-label={label}>
      <header className="sticky top-0 z-10 shrink-0 border-b border-divider bg-canvas">
        <div className="mx-auto flex h-14 w-full max-w-[780px] items-center gap-3 px-4">
          <button
            type="button"
            onClick={onClose}
            className="-ml-2 flex min-h-11 items-center gap-2 rounded-full px-2 text-[15px] font-bold text-ink-muted transition-colors hover:bg-surface hover:text-ink"
          >
            <CustomGlyph name="arrowRight" size={20} className="rotate-180" />
            Close
            <span aria-hidden className="hidden text-xs font-semibold lg:inline">
              Esc
            </span>
          </button>
          <div className="flex flex-1 items-center gap-3">{header}</div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[780px] flex-1 flex-col justify-center px-4 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:py-10">{children}</main>
    </div>
  );
}
