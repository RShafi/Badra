"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { CeramicButton, CustomGlyph, type GlyphName } from "@/components/ceramic";
import { fillTemplate } from "@/data/copy";
import { MASTERY_UI } from "@/data/promptTemplates";
import { formatBoostClock, MASTERY } from "@/engine/rootMastery";
import { nextReviewCue, type WarmUpEntry } from "@/engine/warmUp";
import { cn } from "@/lib/cn";
import { SPRING, STAGGER_S } from "@/lib/motion";
import { useBoostRemaining } from "./BoostPill";

/** `1 card` / `5 cards` as template params. */
export const cardCount = (n: number) => ({ count: String(n), cards: n === 1 ? "card" : "cards" });

/** About a minute for a short batch, two for a full one. */
const minutesFor = (cards: number) => (cards <= 5 ? "1" : "2");

function QuietLink({ onClick, children, qa }: { onClick: () => void; children: string; qa: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-qa={qa}
      className="min-h-11 self-start rounded-lg px-1 text-sm font-semibold text-ink-muted underline decoration-divider-strong underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
    >
      {children}
    </button>
  );
}

/** One segment per card in today's batch (still to do, so all are empty until the warm-up runs). */
function CardSegments({ count }: { count: number }) {
  return (
    <span className="flex gap-1" aria-hidden data-qa="warmup-segments">
      {Array.from({ length: count }, (_, i) => (
        <motion.i
          key={i}
          className="block h-1.5 flex-1 rounded-full bg-surface-hover"
          initial={{ opacity: 0, scaleX: 0.4 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ ...SPRING, delay: i * STAGGER_S }}
        />
      ))}
    </span>
  );
}

/** The live boost countdown (`47:28`) and an emerald bar that drains with it. */
function BoostMeter({ fallbackMs }: { fallbackMs: number }) {
  const live = useBoostRemaining();
  const remaining = live ?? fallbackMs;
  const share = Math.max(0, Math.min(1, remaining / MASTERY.boostDurationMs));
  return (
    <span className="flex flex-col gap-2">
      <span className="flex h-1.5 overflow-hidden rounded-full bg-surface-hover" aria-hidden>
        <motion.span className="block h-full rounded-full bg-learn" initial={{ width: 0 }} animate={{ width: `${share * 100}%` }} transition={SPRING} />
      </span>
    </span>
  );
}

function BoostClock({ fallbackMs }: { fallbackMs: number }) {
  const live = useBoostRemaining();
  const clock = formatBoostClock(live ?? fallbackMs);
  return (
    <span
      role="timer"
      aria-label={fillTemplate(MASTERY_UI.boostLeft, { clock })}
      className="shrink-0 text-[22px] leading-none font-extrabold tracking-[-0.02em] text-learn tabular-nums"
      data-qa="warmup-clock"
    >
      {clock}
    </span>
  );
}

/**
 * The Daily Warm-Up card in the Journey workspace, in one of four states (SPEC §13): locked (before the first
 * review cards exist), ready (start the warm-up to earn today's 60-minute 2× Root Mastery), boost active (a live
 * countdown and a draining emerald bar) and all caught up. The next lesson lives in the journey's quick-start, so
 * this card carries only the warm-up's own actions.
 */
export function DailyWarmUpCard({ entry, now, onStart, className }: { entry: WarmUpEntry; now: number; onStart: () => void; className?: string }) {
  const frame = ({
    glyph,
    title,
    body,
    meter,
    actions,
    aside,
    tone,
  }: {
    glyph: GlyphName;
    title: string;
    body: string | null;
    meter?: ReactNode;
    actions?: ReactNode;
    aside?: ReactNode;
    /** Emerald only while 2× Root Mastery is on (the color of the active boost); otherwise neutral. */
    tone: "learn" | "ink" | "muted";
  }) => (
    <section
      aria-label={MASTERY_UI.warmUp}
      // The locked card is a placeholder, so the warm-up's QA hook only marks a card that can be used.
      data-qa={entry.kind === "locked" ? "warmup-locked" : "warmup-card"}
      data-state={entry.kind}
      className={cn("flex flex-col gap-4 rounded-2xl border border-divider bg-surface-elevated p-5 edge-light", className)}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
            tone === "learn" ? "bg-pattern-tint text-learn" : tone === "ink" ? "bg-surface text-ink" : "bg-surface text-ink-muted",
          )}
        >
          <CustomGlyph name={glyph} size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[17px] leading-snug font-bold tracking-[-0.01em] text-ink">{title}</h2>
          {body ? <p className="mt-1 text-[14px] leading-relaxed text-ink-muted">{body}</p> : null}
        </div>
        {aside}
      </div>
      {meter}
      {actions ? <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">{actions}</div> : null}
    </section>
  );

  switch (entry.kind) {
    case "locked":
      return frame({ glyph: "lock", tone: "muted", title: MASTERY_UI.warmUp, body: MASTERY_UI.lockedBody });
    case "ready":
      return frame({
        glyph: "bolt",
        tone: "ink",
        title: fillTemplate(MASTERY_UI.readyTitle, { ...cardCount(entry.cards), minutes: minutesFor(entry.cards) }),
        body: MASTERY_UI.readyBody,
        meter: <CardSegments count={entry.cards} />,
        actions: (
          <CeramicButton variant="learn" size="md" onClick={onStart} data-qa="warmup-start" className="w-full sm:w-auto">
            {MASTERY_UI.start}
            <CustomGlyph name="arrowRight" size={18} />
          </CeramicButton>
        ),
      });
    case "boost_active":
      return frame({
        glyph: "bolt",
        tone: "learn",
        title: MASTERY_UI.boostTitle,
        body: MASTERY_UI.boostBody,
        aside: <BoostClock fallbackMs={entry.remainingMs} />,
        meter: <BoostMeter fallbackMs={entry.remainingMs} />,
        actions:
          entry.extraCards > 0 ? (
            <QuietLink onClick={onStart} qa="warmup-extra">
              {fillTemplate(MASTERY_UI.practiceExtra, cardCount(entry.extraCards))}
            </QuietLink>
          ) : null,
      });
    case "caught_up": {
      const extra = entry.extraCards > 0;
      const body = extra ? MASTERY_UI.doneBody : entry.nextDueAt !== null ? fillTemplate(MASTERY_UI.caughtUpBody, { when: nextReviewCue(entry.nextDueAt, now) }) : null;
      return frame({
        glyph: "check",
        tone: "ink",
        title: extra ? MASTERY_UI.doneTitle : MASTERY_UI.caughtUpTitle,
        body,
        actions: extra ? (
          <QuietLink onClick={onStart} qa="warmup-extra">
            {fillTemplate(MASTERY_UI.practiceExtra, cardCount(entry.extraCards))}
          </QuietLink>
        ) : null,
      });
    }
  }
}
