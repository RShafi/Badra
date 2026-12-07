"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { ArabicText, CeramicButton, CustomGlyph } from "@/components/ceramic";
import { isNonConnector } from "@/engine/arabicUtils";
import { cn } from "@/lib/cn";
import { FooterAction } from "../LessonFooter";

/**
 * Right-to-left slot row: the first slot sits on the right. Filled slots show their tile with the
 * cursive edge it will have in the joined word (non-connectors `ا د ذ ر ز و` get a flat stopper on
 * the left; connectors an open golden notch). The next empty slot glows gold.
 */
export function SlotRow({
  slots,
  label,
  captions,
  tone = "ink",
}: {
  /** Text per slot, or null while empty. */
  slots: ReadonlyArray<string | null>;
  label: string;
  /** Optional caption under each slot (e.g. "1st"). */
  captions?: readonly string[];
  tone?: "ink" | "learn";
}) {
  const next = slots.findIndex((s) => s === null);
  return (
    <div dir="rtl" className="flex items-start justify-center gap-2" aria-label={label} data-qa="slot-row">
      {slots.map((text, i) => {
        const last = i === slots.length - 1;
        const stopper = text !== null && isNonConnector(text);
        return (
          <div key={i} className="flex flex-col items-center gap-1">
            <span
              className={cn(
                "relative flex h-20 w-16 items-center justify-center rounded-xl border bg-surface transition-colors duration-200",
                text === null ? (i === next ? "border-[1.5px] border-dashed border-gold-lip bg-[color-mix(in_srgb,var(--gold)_12%,var(--surface))]" : "border-dashed border-divider") : "border-divider bg-surface-elevated",
                text !== null && !last && stopper && "rounded-l-sm border-l-[3px] border-l-ink",
              )}
              data-slot={text === null ? (i === next ? "next" : "empty") : "filled"}
              data-edge={text === null ? undefined : last ? "end" : stopper ? "stopper" : "notch"}
            >
              {text !== null ? (
                <ArabicText variant="calligraphy" className={cn("text-[36px]", tone === "learn" ? "text-learn" : "text-ink")}>
                  {text}
                </ArabicText>
              ) : null}
              {text !== null && !last && !stopper ? <span className="absolute top-1/2 -left-[7px] h-4 w-[7px] -translate-y-1/2 rounded-l-full bg-gold" /> : null}
            </span>
            {captions ? <span className="text-xs font-semibold text-ink-muted">{captions[i]}</span> : null}
          </div>
        );
      })}
    </div>
  );
}

/** The tray of tappable tiles. Used tiles stay in place, dimmed; a wrong tap shakes the tile. */
export function TileTray({
  tiles,
  used,
  bounce,
  onTap,
  label = "Letter tiles",
}: {
  tiles: readonly string[];
  used: readonly number[];
  bounce: { index: number; n: number } | null;
  onTap: (index: number) => void;
  label?: string;
}) {
  const reduced = useReducedMotion() ?? false;
  return (
    <div dir="rtl" className="flex flex-wrap justify-center gap-3" role="group" aria-label={label} data-qa="tile-tray">
      {tiles.map((tile, i) => {
        const isUsed = used.includes(i);
        const shaking = bounce?.index === i;
        return (
          <div key={i} className="flex flex-col items-center gap-1">
            <motion.div
              key={shaking ? `shake-${bounce!.n}` : "still"}
              initial={false}
              animate={shaking && !reduced ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
              transition={{ duration: 0.35 }}
            >
              <CeramicButton
                variant="neutral"
                size="lg"
                disabled={isUsed}
                onClick={() => onTap(i)}
                aria-label={`Tile ${i + 1}`}
                data-tile-index={i}
                data-used={isUsed ? "1" : undefined}
                className={cn("h-20 w-16 px-0", isUsed && "opacity-35", shaking && "border-error text-error-lip")}
              >
                <ArabicText variant="calligraphy" className="text-[34px]">
                  {tile}
                </ArabicText>
              </CeramicButton>
            </motion.div>
            <span aria-hidden className="hidden text-xs font-bold text-ink-muted lg:block">
              {i + 1}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Hint + replay row under a build tray. */
export function BuildHelpers({ onHint, onReplay, children }: { onHint: () => void; onReplay?: () => void; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {onReplay ? (
        <CeramicButton variant="neutral" size="sm" onClick={onReplay} aria-label="Play again">
          <CustomGlyph name="speaker" size={18} />
          Play again
          <span aria-hidden className="hidden text-xs text-ink-muted lg:inline">
            Space
          </span>
        </CeramicButton>
      ) : null}
      <CeramicButton variant="neutral" size="sm" onClick={onHint}>
        Show me the next tile
      </CeramicButton>
      {children}
    </div>
  );
}

/**
 * Build feedback + Continue. `headline` (the lesson's own `onCorrect`) replaces the clean-build line. Every
 * fallback is a whole, self-contained sentence (no status fragments, no "it" without a subject, no talk of
 * later steps); the finished word and its meaning sit right under it (`children`).
 */
export function BuildDone({ mistakes, hints, onContinue, headline, children }: { mistakes: number; hints: number; onContinue: () => void; headline?: ReactNode; children?: ReactNode }) {
  const clean = mistakes === 0;
  return (
    <div className="flex flex-col gap-3" aria-live="polite">
      <p className={cn("flex items-center justify-center gap-2 text-center text-[15px] font-bold", clean ? "text-learn-lip" : "text-ink")}>
        {clean ? <CustomGlyph name="check" size={18} /> : null}
        {clean
          ? (headline ?? (hints > 0 ? "You spelled the whole word, with help from a hint." : "You spelled the whole word correctly."))
          : "Not quite in one go—here is the finished word and its meaning."}
      </p>
      {children}
      <FooterAction>
        <CeramicButton variant="learn" size="lg" fullWidth onClick={onContinue} data-qa="build-continue">
          Continue
          <span aria-hidden className="hidden text-xs opacity-80 lg:inline">
            Enter
          </span>
        </CeramicButton>
      </FooterAction>
    </div>
  );
}
