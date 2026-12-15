"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { CeramicButton, CustomGlyph, type GlyphName } from "@/components/ceramic";
import { fillTemplate } from "@/data/copy";
import { lessonLabel } from "@/data/mvpCurriculum";
import { MASTERY_UI } from "@/data/promptTemplates";
import type { LessonId } from "@/data/types";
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
      className="min-h-11 self-start rounded-xl px-1 text-sm font-semibold text-mut underline decoration-line2 underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
    >
      {children}
    </button>
  );
}

/** One segment per card in today's batch (still to do, so all are empty until the warm-up runs). */
function CardSegments({ count }: { count: number }) {
  return (
    <span className="flex gap-[5px]" aria-hidden data-qa="warmup-segments">
      {Array.from({ length: count }, (_, i) => (
        <motion.i
          key={i}
          className="block h-[5px] flex-1 rounded-full bg-line"
          initial={{ opacity: 0, scaleX: 0.4 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ ...SPRING, delay: i * STAGGER_S }}
        />
      ))}
    </span>
  );
}

/** The emerald countdown ring (`2×` inside) that drains with the hour. */
export function BoostRing({ fallbackMs, size = 72 }: { fallbackMs: number; size?: number }) {
  const live = useBoostRemaining();
  const remaining = live ?? fallbackMs;
  const share = Math.max(0, Math.min(1, remaining / MASTERY.boostDurationMs));
  const r = size / 2 - 6;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="shrink-0" data-qa="boost-ring">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth="3" />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--em)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={c}
        initial={false}
        animate={{ strokeDashoffset: c * (1 - share) }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x="50%" y="50%" dy=".35em" textAnchor="middle" fontSize={size >= 72 ? 15 : 13} fontWeight="800" fill="var(--em)">
        2×
      </text>
    </svg>
  );
}

function BoostClock({ fallbackMs }: { fallbackMs: number }) {
  const live = useBoostRemaining();
  const clock = formatBoostClock(live ?? fallbackMs);
  return (
    <span
      role="timer"
      aria-label={fillTemplate(MASTERY_UI.boostLeft, { clock })}
      className="block text-[34px] leading-[1.1] font-extrabold tracking-[-0.02em] text-em tabular-nums"
      data-qa="warmup-clock"
    >
      {clock}
    </span>
  );
}

/**
 * The deck's top module, the Daily Warm-Up, in one of four states (SPEC §13): locked (before the first review
 * cards exist), ready (one segment per card and `Start →`, which earns today's 60-minute 2× Root Mastery),
 * boost (an emerald countdown ring, the live `MM:SS` and `Continue Lesson X →`) and all caught up.
 */
export function DailyWarmUpCard({
  entry,
  now,
  next = null,
  compact = false,
  onStart,
  className,
}: {
  entry: WarmUpEntry;
  now: number;
  /** The lesson up next, for the boost state's `Continue Lesson X →`. */
  next?: LessonId | null;
  /** The phone's compact strip: tighter padding, a smaller icon and ring, no card segments. */
  compact?: boolean;
  onStart: () => void;
  className?: string;
}) {
  const shell = (children: ReactNode) => (
    <section
      aria-label={MASTERY_UI.warmUp}
      // The locked card is a placeholder, so the warm-up's QA hook only marks a card that can be used.
      data-qa={entry.kind === "locked" ? "warmup-locked" : "warmup-card"}
      data-state={entry.kind}
      className={cn("glass flex flex-col rounded-2xl", compact ? "gap-3 p-3.5" : "gap-4 p-4 sm:p-5", className)}
    >
      {children}
    </section>
  );
  const head = (glyph: GlyphName, title: string, body: string | null, muted = false) => (
    <div className="flex items-start gap-3">
      <span className={cn("flex shrink-0 items-center justify-center rounded-full bg-well", compact ? "h-8 w-8" : "h-10 w-10", muted ? "text-mut" : "text-ink")}>
        <CustomGlyph name={glyph} size={compact ? 16 : 20} />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className={cn("leading-snug font-bold text-ink", compact ? "text-[15px]" : "text-[16.5px]")}>{title}</h2>
        {body ? <p className={cn("mt-0.5 text-mut", compact ? "text-[13px] leading-snug" : "text-[13.5px] leading-relaxed")}>{body}</p> : null}
      </div>
    </div>
  );

  switch (entry.kind) {
    case "locked":
      return shell(head("lock", MASTERY_UI.warmUp, MASTERY_UI.lockedBody, true));
    case "ready":
      return shell(
        <>
          {head("bolt", fillTemplate(MASTERY_UI.readyTitle, { ...cardCount(entry.cards), minutes: minutesFor(entry.cards) }), MASTERY_UI.readyBody)}
          {compact ? null : <CardSegments count={entry.cards} />}
          <CeramicButton variant="learn" size="md" onClick={onStart} data-qa="warmup-start" className="w-full sm:w-auto sm:self-start">
            {MASTERY_UI.start}
            <CustomGlyph name="arrowRight" size={18} />
          </CeramicButton>
        </>,
      );
    case "boost_active":
      return shell(
        <>
          <div className="flex items-center gap-3.5">
            <BoostRing fallbackMs={entry.remainingMs} size={compact ? 56 : 72} />
            <div className="min-w-0">
              <h2 className="text-[16.5px] leading-snug font-bold text-ink">{MASTERY_UI.boostTitle}</h2>
              <BoostClock fallbackMs={entry.remainingMs} />
            </div>
          </div>
          <p className={cn("text-mut", compact ? "text-[13px] leading-snug" : "text-[13.5px] leading-relaxed")}>{MASTERY_UI.boostBody}</p>
          {next ? (
            // On a phone the Up Next card right below carries this button, so the boost card does not repeat it.
            <CeramicButton href={`/learn/${next}`} variant="learn" size="md" className="max-lg:hidden w-full sm:w-auto sm:self-start" data-qa="warmup-continue">
              {fillTemplate(MASTERY_UI.continueLesson, { lesson: lessonLabel(next) })}
              <CustomGlyph name="arrowRight" size={18} />
            </CeramicButton>
          ) : null}
          {entry.extraCards > 0 ? (
            <QuietLink onClick={onStart} qa="warmup-extra">
              {fillTemplate(MASTERY_UI.practiceExtra, cardCount(entry.extraCards))}
            </QuietLink>
          ) : null}
        </>,
      );
    case "caught_up": {
      const extra = entry.extraCards > 0;
      const body = extra ? MASTERY_UI.doneBody : entry.nextDueAt !== null ? fillTemplate(MASTERY_UI.caughtUpBody, { when: nextReviewCue(entry.nextDueAt, now) }) : null;
      return shell(
        <>
          {head("check", extra ? MASTERY_UI.doneTitle : MASTERY_UI.caughtUpTitle, body)}
          {extra ? (
            <QuietLink onClick={onStart} qa="warmup-extra">
              {fillTemplate(MASTERY_UI.practiceExtra, cardCount(entry.extraCards))}
            </QuietLink>
          ) : null}
        </>,
      );
    }
  }
}
