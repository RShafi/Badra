"use client";

import { CustomGlyph } from "@/components/ceramic";
import { fillTemplate } from "@/data/copy";
import { MASTERY_UI } from "@/data/promptTemplates";
import { boostRemainingMs, formatBoostClock, isBoostActive } from "@/engine/rootMastery";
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
 * The live 2× Root Mastery Boost pill (SPEC §13), emerald, on a one-second clock: `2× Mastery · 54:12` in the
 * header (`compact`: `2× · 54:12` on a phone, without the bolt, the full line stays in the accessible text). `clock`: the warm-up
 * handoff's `2× Root Mastery active · 59:58`. Renders nothing when no boost runs, so it clears quietly when the
 * hour ends.
 */
export function BoostPill({ className, clock = false, compact = false }: { className?: string; clock?: boolean; compact?: boolean }) {
  const remaining = useBoostRemaining();
  if (remaining === null) return null;
  const mmss = formatBoostClock(remaining);
  const text = clock ? fillTemplate(MASTERY_UI.boostActive, { clock: mmss }) : fillTemplate(MASTERY_UI.boostPill, { left: mmss });
  const short = fillTemplate(MASTERY_UI.boostPillShort, { time: mmss });
  return (
    <span
      role="timer"
      aria-label={clock ? text : fillTemplate(MASTERY_UI.boostLeft, { clock: mmss })}
      data-qa="boost-pill"
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-em-tint px-3 text-[12.5px] font-bold whitespace-nowrap text-em tabular-nums",
        compact && "max-sm:h-7 max-sm:gap-1 max-sm:px-2 max-sm:text-[11.5px] max-sm:[&>svg]:hidden",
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
