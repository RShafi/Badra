"use client";

import { CustomGlyph } from "@/components/ceramic";
import { fillTemplate } from "@/data/copy";
import { MASTERY_UI } from "@/data/promptTemplates";
import { MINUTE_MS, boostRemainingMs, formatBoostClock, formatBoostLeft, isBoostActive } from "@/engine/rootMastery";
import { useSecondTick } from "@/hooks/useSecondTick";
import { cn } from "@/lib/cn";
import { useBadraStore } from "@/store/useBadraStore";

/** Remaining boost time (ms) on a live one-second clock, or null when no boost runs (or before hydration). */
export function useBoostRemaining(): number | null {
  const hydrated = useBadraStore((s) => s.hasHydrated);
  const mastery = useBadraStore((s) => s.mastery);
  const now = useSecondTick();
  if (!hydrated || now === null || !isBoostActive(mastery, now)) return null;
  return boostRemainingMs(mastery, now);
}

/**
 * The live 2× Root Mastery Boost pill (SPEC §13): `2× Mastery · 54m left`, switching to seconds under a minute.
 * Renders nothing when no boost runs, so it clears quietly when the hour ends. `clock`: the warm-up handoff's
 * `2× Root Mastery active · 59:58` form. `compact` (the top bar): on a phone the pill reads `2× · 54m` so it fits
 * one 390px row with the tabs; the full line stays in the accessible text.
 */
export function BoostPill({ className, clock = false, compact = false }: { className?: string; clock?: boolean; compact?: boolean }) {
  const remaining = useBoostRemaining();
  if (remaining === null) return null;
  const text = clock
    ? fillTemplate(MASTERY_UI.boostActive, { clock: formatBoostClock(remaining) })
    : fillTemplate(MASTERY_UI.boostPill, { left: formatBoostLeft(remaining) });
  const short = fillTemplate(MASTERY_UI.boostPillShort, {
    time: remaining >= MINUTE_MS ? `${Math.ceil(remaining / MINUTE_MS)}m` : `${Math.max(0, Math.ceil(remaining / 1000))}s`,
  });
  return (
    <span
      role="timer"
      aria-label={text}
      data-qa="boost-pill"
      className={cn(
        "inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-divider bg-surface px-2.5 text-xs font-bold whitespace-nowrap text-learn tabular-nums",
        className,
      )}
    >
      <CustomGlyph name="bolt" size={14} />
      {compact ? (
        <>
          <span className="max-sm:sr-only">{text}</span>
          {/* Drawn as CSS content, so the pill's text (and a screen reader) still reads the full line. */}
          <span aria-hidden data-short={short} className="before:content-[attr(data-short)] sm:hidden" />
        </>
      ) : (
        text
      )}
    </span>
  );
}
