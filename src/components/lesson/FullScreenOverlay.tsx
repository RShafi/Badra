"use client";

import { UI_COPY } from "@/data/uiCopy";
import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { CustomGlyph } from "@/components/ceramic";
import { useNavTakeover } from "@/components/nav/NavShell";
import { useLessonKeys, type LessonKeyHandlers } from "@/hooks/useLessonKeys";
import { EASE_SETTLE, ROUTE_MS, SHEET_SPRING } from "@/lib/motion";

/**
 * Calm full-screen takeover for Placement / Quick Review: hides the NavShell bars while open.
 *
 * `entrance="sheet"` (the Daily Warm-Up) opens with the Crisp Sheet Spring: the backdrop fades in over 160ms,
 * the panel springs up from 96% (y 10 → 0), and the header's hairline flashes emerald once before settling to the
 * standard line. Opacity only under reduced motion. Closing unmounts at once, so nothing lingers over the page.
 */
export function FullScreenOverlay({
  label,
  onClose,
  header,
  keys,
  entrance,
  children,
}: {
  /** Opening motion (default: none). */
  entrance?: "sheet";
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
  const reduced = useReducedMotion() ?? false;
  const sheet = entrance === "sheet";
  const fade = { duration: (reduced ? ROUTE_MS.reduced : ROUTE_MS.tab) / 1000, ease: EASE_SETTLE };
  return (
    <motion.div
      className="fixed inset-0 z-40 flex min-h-[100dvh] flex-col overflow-y-auto bg-bg"
      role="dialog"
      aria-modal="true"
      aria-label={label}
      initial={sheet ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={fade}
      data-entrance={entrance}
    >
      <header className="sticky top-0 z-10 shrink-0 border-b border-line bg-bg">
        {sheet && !reduced ? (
          <motion.span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 -bottom-px h-px bg-em"
            initial={{ opacity: 0.9 }}
            animate={{ opacity: 0 }}
            transition={{ delay: 0.12, duration: 0.42, ease: EASE_SETTLE }}
            data-qa="sheet-sheen"
          />
        ) : null}
        <div className="mx-auto flex h-14 w-full max-w-[780px] items-center gap-3 px-4">
          <button
            type="button"
            onClick={onClose}
            className="-ml-2 flex min-h-11 items-center gap-2 rounded-full px-2 text-[15px] font-bold text-mut transition-colors hover:bg-hover hover:text-ink"
          >
            <CustomGlyph name="arrowRight" size={20} className="rotate-180" />
            {UI_COPY.common.close}
            <span aria-hidden className="hidden text-xs font-semibold lg:inline">
              {UI_COPY.keys.esc}
            </span>
          </button>
          <div className="flex flex-1 items-center gap-3">{header}</div>
        </div>
      </header>
      <motion.main
        className="mx-auto flex w-full max-w-[780px] flex-1 flex-col justify-center px-4 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:py-10"
        initial={sheet ? (reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }) : false}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={reduced ? fade : { ...SHEET_SPRING, opacity: { duration: ROUTE_MS.tab / 1000 } }}
      >
        {children}
      </motion.main>
    </motion.div>
  );
}
