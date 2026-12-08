"use client";

import type { ReactNode } from "react";
import { CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { fillTemplate } from "@/data/copy";
import { lessonLabel } from "@/data/mvpCurriculum";
import { MASTERY_UI } from "@/data/promptTemplates";
import type { LessonId } from "@/data/types";
import { nextReviewCue, type WarmUpEntry } from "@/engine/warmUp";
import { cn } from "@/lib/cn";
import { BoostPill } from "./BoostPill";

/** `1 card` / `5 cards` as template params. */
export const cardCount = (n: number) => ({ count: String(n), cards: n === 1 ? "card" : "cards" });

/** About a minute for a short batch, two for a full one. */
const minutesFor = (cards: number) => (cards <= 5 ? "1" : "2");

function NextLessonButton({ next, primary }: { next: LessonId | null; primary: boolean }) {
  const href = next ? `/learn/${next}` : "/roots";
  const label = next ? fillTemplate(MASTERY_UI.continueLesson, { lesson: lessonLabel(next) }) : MASTERY_UI.allLessonsDone;
  return primary ? (
    <CeramicButton href={href} variant="learn" size="lg" data-qa="warmup-continue">
      {label}
      <CustomGlyph name="arrowRight" size={20} />
    </CeramicButton>
  ) : (
    <CeramicButton href={href} variant="neutral" size="lg" data-qa="warmup-continue">
      {label}
    </CeramicButton>
  );
}

function QuietLink({ onClick, children, qa }: { onClick: () => void; children: string; qa: string }) {
  return (
    <button type="button" onClick={onClick} data-qa={qa} className="min-h-11 self-start px-1 text-sm font-semibold text-ink-muted underline underline-offset-4 hover:text-ink sm:self-center">
      {children}
    </button>
  );
}

/**
 * The Daily Warm-Up entry on Home (`hero`) and `/learn` (`compact`), in one of four states (SPEC §13):
 * locked (renders nothing until the first review cards exist), ready (start the warm-up to earn today's
 * 60-minute 2× Root Mastery), boost active (a live countdown, then the next lesson) and all caught up.
 */
export function DailyWarmUpCard({
  entry,
  next,
  now,
  onStart,
  variant = "hero",
}: {
  entry: WarmUpEntry;
  /** The clock the entry was resolved at (dev clock included). */
  now: number;
  next: LessonId | null;
  onStart: () => void;
  variant?: "hero" | "compact";
}) {
  if (entry.kind === "locked") return null;
  const hero = variant === "hero";
  // The calm caught-up state reads as a quiet sentence, not a shout.
  const calm = entry.kind === "caught_up";
  const titleClass = !hero
    ? "text-xl leading-snug font-extrabold text-ink"
    : calm
      ? "text-2xl leading-snug font-extrabold tracking-[-0.01em] text-ink lg:text-[28px]"
      : "text-[28px] leading-tight font-extrabold tracking-[-0.02em] text-ink lg:text-[36px]";
  const frame = (glyph: "bolt" | "check", title: string, body: string | null, actions: ReactNode, pill = false) => (
    <SurfacePlate
      as="section"
      tone={hero ? "elevated" : "surface"}
      padding={hero ? "lg" : "md"}
      className={cn("flex flex-col", hero ? "gap-5" : "gap-3")}
      aria-label={MASTERY_UI.warmUp}
      data-qa="warmup-card"
      data-state={entry.kind}
    >
      <div className="flex items-center justify-between gap-3">
        <SurfacePlate as="span" padding="none" className={cn("flex items-center justify-center rounded-xl text-learn", hero ? "h-12 w-12" : "h-10 w-10")}>
          <CustomGlyph name={glyph} size={hero ? 26 : 22} />
        </SurfacePlate>
        {pill ? <BoostPill /> : null}
      </div>
      <div>
        <h2 className={titleClass}>{title}</h2>
        {body ? <p className="mt-2 max-w-prose text-[15px] text-ink-muted lg:text-base">{body}</p> : null}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">{actions}</div>
    </SurfacePlate>
  );

  switch (entry.kind) {
    case "ready":
      return frame(
        "bolt",
        fillTemplate(MASTERY_UI.readyTitle, { ...cardCount(entry.cards), minutes: minutesFor(entry.cards) }),
        MASTERY_UI.readyBody,
        <>
          <CeramicButton variant="learn" size="lg" onClick={onStart} data-qa="warmup-start">
            {MASTERY_UI.start}
            <CustomGlyph name="arrowRight" size={20} />
          </CeramicButton>
          {next ? <NextLessonButton next={next} primary={false} /> : null}
        </>,
      );
    case "boost_active":
      return frame(
        "bolt",
        MASTERY_UI.boostTitle,
        MASTERY_UI.boostBody,
        <>
          <NextLessonButton next={next} primary />
          {entry.extraCards > 0 ? (
            <QuietLink onClick={onStart} qa="warmup-extra">
              {fillTemplate(MASTERY_UI.practiceExtra, cardCount(entry.extraCards))}
            </QuietLink>
          ) : null}
        </>,
        true,
      );
    case "caught_up": {
      const extra = entry.extraCards > 0;
      const body = extra ? MASTERY_UI.doneBody : entry.nextDueAt !== null ? fillTemplate(MASTERY_UI.caughtUpBody, { when: nextReviewCue(entry.nextDueAt, now) }) : null;
      return frame(
        "check",
        extra ? MASTERY_UI.doneTitle : MASTERY_UI.caughtUpTitle,
        body,
        <>
          <NextLessonButton next={next} primary />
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
