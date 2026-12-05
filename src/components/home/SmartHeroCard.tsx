"use client";

import { ArabicText, CeramicButton, CustomGlyph, SurfacePlate, type GlyphName } from "@/components/ceramic";
import { UiLabelText } from "@/components/UiLabelText";
import { LESSONS_BY_ID, lessonLabel } from "@/data/mvpCurriculum";
import { WORDS } from "@/data/mvpLexicon";
import type { HeroState } from "@/engine/heroState";
import type { UiTier } from "@/engine/gameTypes";
import { VAULTS_PARKED } from "@/lib/featureFlags";
import { getLabel, UI_TEXT } from "@/lib/uiLabels";
import type { ReactNode } from "react";

function HeroFrame({
  glyph,
  tone,
  eyebrow,
  title,
  body,
  children,
}: {
  glyph: GlyphName;
  tone: "learn" | "play" | "gold";
  eyebrow?: ReactNode;
  title: ReactNode;
  body: ReactNode;
  children: ReactNode;
}) {
  const toneClass = { learn: "text-learn", play: "text-play", gold: "text-gold-lip" }[tone];
  return (
    <SurfacePlate as="section" tone="elevated" padding="lg" className="flex flex-col gap-5" aria-label="Next step">
      <SurfacePlate as="span" padding="none" className={`flex h-12 w-12 items-center justify-center rounded-xl ${toneClass}`}>
        <CustomGlyph name={glyph} size={26} />
      </SurfacePlate>
      <div>
        {eyebrow ? <p className="mb-1 text-sm font-semibold text-ink-muted">{eyebrow}</p> : null}
        <h1 className="text-[28px] leading-tight font-extrabold tracking-[-0.02em] text-ink lg:text-[36px]">{title}</h1>
        <div className="mt-2 max-w-prose text-[15px] text-ink-muted lg:text-base">{body}</div>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">{children}</div>
    </SurfacePlate>
  );
}

/** Single primary CTA that adapts automatically (SPEC §3). */
export function SmartHeroCard({
  hero,
  tier,
  onStartPlacement,
  onStartReview,
}: {
  hero: HeroState;
  tier: UiTier;
  onStartPlacement: () => void;
  onStartReview: () => void;
}) {
  switch (hero.kind) {
    case "start_first_word":
      return (
        <HeroFrame
          glyph="seed"
          tone="learn"
          title="Start your first word"
          body="Read five real Arabic words and meet your first root in about ten minutes. No timers, no pressure."
        >
          <CeramicButton href={`/learn/${hero.lessonId}`} variant="learn" size="lg">
            {UI_TEXT.startFirstWord}
            <CustomGlyph name="arrowRight" size={20} />
          </CeramicButton>
          <CeramicButton variant="neutral" size="lg" onClick={onStartPlacement}>
            {UI_TEXT.placementSkip}
          </CeramicButton>
        </HeroFrame>
      );

    case "quick_review":
      return (
        <HeroFrame
          glyph="bolt"
          tone="learn"
          eyebrow={`${hero.dueCount} word${hero.dueCount === 1 ? "" : "s"} ready`}
          title={<UiLabelText label={getLabel("review", tier)} />}
          body={VAULTS_PARKED ? "A short, calm review of the words that are due today." : "A short, calm review. Finishing doubles your Idle Ink for 12 hours."}
        >
          <CeramicButton variant="learn" size="lg" onClick={onStartReview}>
            Start review
            <CustomGlyph name="arrowRight" size={20} />
          </CeramicButton>
        </HeroFrame>
      );

    case "boss_ready": {
      const seal = hero.vault.bossLock ? WORDS[hero.vault.bossLock.wordId] : null;
      return (
        <HeroFrame
          glyph="lock"
          tone="play"
          eyebrow={`${UI_TEXT.bossReady} · Vault ${hero.vault.id}`}
          title={hero.vault.name}
          body={
            seal ? (
              <span className="flex flex-wrap items-center gap-x-2">
                Its Boss Lock word is
                <ArabicText variant="calligraphy" className="text-2xl text-ink">
                  {seal.voweled}
                </ArabicText>
                — spot its root letters, or forge a tile from the same root.
              </span>
            ) : null
          }
        >
          <CeramicButton href="/battle" variant="play" size="lg">
            {UI_TEXT.openVault}
            <CustomGlyph name="arrowRight" size={20} />
          </CeramicButton>
        </HeroFrame>
      );
    }

    case "next_lesson": {
      const lesson = LESSONS_BY_ID[hero.lessonId];
      return (
        <HeroFrame
          glyph="learn"
          tone="learn"
          eyebrow={`${UI_TEXT.nextLesson} · Lesson ${lessonLabel(lesson.id)}`}
          title={lesson.title}
          body={lesson.summary}
        >
          <CeramicButton href={`/learn/${lesson.id}`} variant="learn" size="lg">
            Start lesson
            <CustomGlyph name="arrowRight" size={20} />
          </CeramicButton>
        </HeroFrame>
      );
    }

    case "all_complete":
      return (
        <HeroFrame glyph="star" tone="gold" title="Every lesson complete" body="Keep your words fresh with short reviews, or replay any lesson from Learn.">
          <CeramicButton href="/roots" variant="learn" size="lg">
            See your roots and words
          </CeramicButton>
        </HeroFrame>
      );
  }
}
