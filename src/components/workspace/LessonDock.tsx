"use client";

import { motion } from "framer-motion";
import { forwardRef, type ReactNode } from "react";
import { ArabicText, CeramicButton, CustomGlyph } from "@/components/ceramic";
import { ArmillaryBadge, useRipple } from "@/components/observatory/Celestial";
import { AudioWave } from "@/components/ui/AudioWave";
import { fillTemplate } from "@/data/copy";
import { letterByGlyph } from "@/data/entities/letters";
import { CHAPTER_TITLES } from "@/data/journeyLabels";
import { lessonLabel, type LessonNode } from "@/data/mvpCurriculum";
import { MASTERY_UI, WORKSPACE_UI } from "@/data/promptTemplates";
import type { LessonId, RootId } from "@/data/types";
import type { LessonAccess } from "@/engine/devAccess";
import { rootChapterOf } from "@/engine/focusRoots";
import { lessonPracticeRoots } from "@/engine/rootMastery";
import { useTapAudio } from "@/hooks/useTapAudio";
import { cn } from "@/lib/cn";
import { TAP_SCALE } from "@/lib/motion";
import { UI_TEXT } from "@/lib/uiLabels";
import { chapterLessons, previousLesson, rootLetters, rootSpaced } from "./JourneyTimeline";

/** What the dock shows: one lesson (picked on the chart, or the one up next), or a finished chapter. */
export type DockModel = { kind: "lesson"; lesson: LessonNode; s: LessonAccess } | { kind: "chapter"; chapter: number } | { kind: "allDone"; chapter: number };

export interface DockProps {
  model: DockModel;
  /** The lesson up next on the whole path (a finished chapter's dock continues there). */
  next: LessonId | null;
  /** No lesson finished yet: "Start Lesson …" rather than "Continue Lesson …". */
  fresh: boolean;
  /** The brand-new learner's first-word start (with the placement link). */
  firstWord: boolean;
  /** Today's warm-up is waiting: the dock's button steps back to the quiet style. */
  quiet: boolean;
  onPlacement: () => void;
}

/** The most roots a capstone or finished chapter lists before "+N". */
const ROOT_LIST_MAX = 3;

/**
 * The Observatory dock: one wide frosted panel under the sky. Desktop reads left to right: what the lesson is
 * (eyebrow and title), what it brings (new letters to tap and hear, its root; a capstone's story length and the
 * roots it reviews), and one right-aligned pill button; the whole summary runs on a second row under the first two
 * zones, so it is never cut. Phone: the same parts stacked. A locked lesson shows a calm "Unlocks after Lesson …" in
 * place of the button.
 */
export const LessonDock = forwardRef<HTMLElement, DockProps>(function LessonDock({ model, next, fresh, firstWord, quiet, onPlacement }, ref) {
  // 134px on a desktop for every lesson (so picking another star never resizes the sky); a minimum, so it grows
  // rather than cut anything. Row 1: title | letters & root | button; row 2: the summary under the first two zones.
  const frame = "glass grid gap-3.5 rounded-2xl px-5 py-4 lg:min-h-[134px] lg:shrink-0 lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:items-center lg:gap-x-6 lg:gap-y-1 lg:py-3";

  if (model.kind !== "lesson") {
    const { chapter } = model;
    const grown = [...new Set(chapterLessons(chapter).flatMap((l) => lessonPracticeRoots(l.id)))].filter((r) => rootChapterOf(r) === chapter);
    const allDone = model.kind === "allDone";
    return (
      <section ref={ref} aria-label="Next step" className={frame} data-qa="quick-start" data-dock="chapter" data-chapter={chapter}>
        <Lead
          eyebrow={fillTemplate(WORKSPACE_UI.chapterDoneEyebrow, { n: String(chapter) })}
          title={CHAPTER_TITLES[chapter] ?? fillTemplate(WORKSPACE_UI.chapter, { n: String(chapter) })}
          summary={allDone ? WORKSPACE_UI.allDone : `${WORKSPACE_UI.chapterDoneNote} ${WORKSPACE_UI.replayHint}`}
        />
        <Meta>{grown.length > 0 ? <RootList label={WORKSPACE_UI.rootsGrown} roots={grown} /> : null}</Meta>
        <Action>
          {allDone || !next ? (
            <Cta href="/roots" quiet={false} label={MASTERY_UI.allLessonsDone} />
          ) : (
            <Cta href={`/learn/${next}`} quiet={quiet} label={fillTemplate(fresh ? WORKSPACE_UI.startLesson : MASTERY_UI.continueLesson, { lesson: lessonLabel(next) })} />
          )}
        </Action>
      </section>
    );
  }

  const { lesson, s } = model;
  const passage = lesson.kind === "passage";
  const count = String(lesson.story?.sentences.length ?? lesson.passage?.sentenceEnglish.length ?? 0);
  const eyebrow = passage
    ? fillTemplate(WORKSPACE_UI.storyEyebrow, { n: String(lesson.chapter) })
    : fillTemplate(WORKSPACE_UI.focusMeta, { lesson: lessonLabel(lesson.id), min: String(lesson.approxMinutes[0]), max: String(lesson.approxMinutes[1]) });
  const summary = passage
    ? fillTemplate(s === "done" ? WORKSPACE_UI.storyDone : s === "locked" ? WORKSPACE_UI.storyLocked : WORKSPACE_UI.storyReady, {
        count,
        prev: lessonLabel(previousLesson(lesson.id)?.id ?? lesson.id),
      })
    : lesson.summary;
  const href = `/learn/${lesson.id}`;
  const label =
    s === "next"
      ? firstWord
        ? UI_TEXT.startFirstWord
        : passage
          ? WORKSPACE_UI.readStory
          : fillTemplate(fresh ? WORKSPACE_UI.startLesson : MASTERY_UI.continueLesson, { lesson: lessonLabel(lesson.id) })
      : s === "done"
        ? passage
          ? WORKSPACE_UI.readAgain
          : fillTemplate(WORKSPACE_UI.reviewLesson, { lesson: lessonLabel(lesson.id) })
        : passage
          ? WORKSPACE_UI.previewStory
          : fillTemplate(WORKSPACE_UI.previewLesson, { lesson: lessonLabel(lesson.id) });
  const prev = previousLesson(lesson.id);

  return (
    <section ref={ref} aria-label="Next step" className={frame} data-qa="quick-start" data-dock="lesson" data-lesson={lesson.id} data-status={s}>
      <article className="contents" data-qa="journey-focus" data-lesson={lesson.id}>
        <Lead eyebrow={eyebrow} title={lesson.title} summary={summary} badge={passage ? <ArmillaryBadge size={44} state={s === "done" ? "done" : s === "locked" ? "locked" : "open"} /> : null} />
        <Meta>{passage ? <StoryMeta lesson={lesson} count={count} /> : <LessonMeta lesson={lesson} />}</Meta>
        <Action>
          {s === "locked" ? (
            <p className="flex min-h-11 items-center gap-2 text-[13.5px] font-semibold text-mut" data-qa="dock-locked">
              <CustomGlyph name="lock" size={16} />
              {fillTemplate(WORKSPACE_UI.lessonLocked, { prev: prev ? lessonLabel(prev.id) : "" })}
            </p>
          ) : (
            <Cta href={href} quiet={quiet} label={label} />
          )}
          {s === "next" && firstWord ? (
            <button
              type="button"
              onClick={onPlacement}
              className="min-h-10 rounded-xl px-1 text-[13px] leading-snug font-semibold text-mut underline decoration-line2 underline-offset-4 hover:text-ink hover:decoration-ink lg:max-w-[240px] lg:text-right lg:text-balance"
            >
              {UI_TEXT.placementSkip}
            </button>
          ) : null}
        </Action>
      </article>
    </section>
  );
});

function Lead({ eyebrow, title, summary, badge }: { eyebrow: string; title: string; summary: string; badge?: ReactNode }) {
  return (
    <>
    <div className="flex min-w-0 items-start gap-3 lg:col-start-1 lg:row-start-1">
      <div className="min-w-0 flex-1">
        <p className="text-[12.5px] font-semibold text-mut lg:truncate" title={eyebrow} data-qa="dock-eyebrow">
          {eyebrow}
        </p>
        <h2 className="mt-0.5 text-[19px] leading-tight font-extrabold tracking-[-0.02em] text-ink lg:line-clamp-2" data-qa="dock-title">
          {title}
        </h2>
      </div>
      {badge}
    </div>
    {/* The whole summary, never cut: it wraps under the title and the letters zone (two lines at most at 1280px). */}
    <p className="-mt-2.5 text-[13.5px] leading-snug text-pretty text-mut lg:col-span-2 lg:col-start-1 lg:row-start-2 lg:mt-0" data-qa="dock-summary">
      {summary}
    </p>
    </>
  );
}

function Meta({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-wrap items-start gap-x-4 gap-y-2 max-lg:empty:hidden lg:col-start-2 lg:row-start-1 lg:max-w-[320px] lg:border-l lg:border-line lg:pl-6" data-qa="dock-meta">
      {children}
    </div>
  );
}

function Action({ children }: { children: ReactNode }) {
  return <div className="flex min-w-0 flex-col items-stretch gap-1 lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:items-end">{children}</div>;
}

/** The right-aligned pill: primary, or quiet while today's warm-up waits. */
function Cta({ href, quiet, label }: { href: string; quiet: boolean; label: string }) {
  return (
    <CeramicButton
      href={href}
      variant={quiet ? "neutral" : "learn"}
      size="md"
      fullWidth
      className="rounded-full! lg:w-auto"
      data-qa="journey-continue"
      data-emphasis={quiet ? "secondary" : "primary"}
    >
      <span className="truncate">{label}</span>
      <CustomGlyph name="arrowRight" size={18} />
    </CeramicButton>
  );
}

function MetaLabel({ children }: { children: ReactNode }) {
  return <span className="block text-[12px] font-semibold text-mut">{children}</span>;
}

/** A lesson's new letters (tap to hear) and its root, unboxed. */
function LessonMeta({ lesson }: { lesson: LessonNode }) {
  const { playing, play } = useTapAudio();
  const letters = lesson.focusLetters ?? [];
  const root = lesson.rootFocus ?? null;
  // On a desktop the chips drop the letter's name once they share the zone with the root (or there are more
  // than two); the phone has the room to keep it. The name stays in the summary and the chip's label.
  const compact = letters.length > 2 || (letters.length > 0 && root !== null);
  return (
    <>
      {letters.length > 0 ? (
        <div className="flex min-w-0 flex-col gap-1">
          <MetaLabel>{letters.length === 1 ? WORKSPACE_UI.newLetter : WORKSPACE_UI.newLetters}</MetaLabel>
          <div className="flex flex-wrap gap-1.5">
            {letters.map((g) => (
              <LetterChip key={g} glyph={g} compact={compact} playing={playing} onPlay={(id, keys) => void play(id, keys)} />
            ))}
          </div>
        </div>
      ) : null}
      {root ? (
        <div className="flex min-w-0 flex-col gap-1" data-qa="dock-root">
          <MetaLabel>{WORKSPACE_UI.root}</MetaLabel>
          <span className="flex min-h-11 items-center">
            <ArabicText className="text-[20px] whitespace-nowrap text-gold">{rootSpaced(root)}</ArabicText>
          </span>
        </div>
      ) : null}
    </>
  );
}

/** A capstone's story length and the roots it reviews. */
function StoryMeta({ lesson, count }: { lesson: LessonNode; count: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <MetaLabel>{fillTemplate(WORKSPACE_UI.capstoneLines, { count })}</MetaLabel>
      <RootList label={null} roots={lessonPracticeRoots(lesson.id)} />
    </div>
  );
}

/** Up to three roots in gold (unboxed), then a quiet "+N". */
function RootList({ label, roots }: { label: string | null; roots: readonly RootId[] }) {
  const shown = roots.slice(0, ROOT_LIST_MAX);
  const more = roots.length - shown.length;
  const list = (
    <span className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-0" data-qa="dock-roots">
      {shown.map((r) => (
        <ArabicText key={r} className="text-[19px] whitespace-nowrap text-gold">
          {rootLetters(r)}
        </ArabicText>
      ))}
      {more > 0 ? <span className="text-[12.5px] font-semibold text-mut">{fillTemplate(WORKSPACE_UI.moreRoots, { count: String(more) })}</span> : null}
    </span>
  );
  if (!label) return list;
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <MetaLabel>{label}</MetaLabel>
      {list}
    </div>
  );
}

/** A tap-to-hear letter chip: the glyph (and its name when there is room), a speaker that turns into an equalizer, and a ripple. */
function LetterChip({ glyph, compact, playing, onPlay }: { glyph: string; compact: boolean; playing: string | null; onPlay: (id: string, keys: readonly string[]) => void }) {
  const letter = letterByGlyph(glyph);
  const { rings, ripple } = useRipple();
  if (!letter) return null;
  const on = playing === letter.id;
  return (
    <motion.button
      type="button"
      whileTap={{ scale: TAP_SCALE }}
      onClick={() => {
        ripple();
        if (letter.audioKey) onPlay(letter.id, [letter.audioKey]);
      }}
      disabled={!letter.audioKey}
      aria-label={fillTemplate(WORKSPACE_UI.hearLetter, { name: letter.name })}
      data-playing={on ? "1" : undefined}
      className={cn(
        "relative flex h-11 min-w-11 items-center justify-center gap-1.5 overflow-hidden rounded-xl border bg-well transition-colors",
        compact ? "pr-2.5 pl-2 lg:px-2" : "pr-2.5 pl-2",
        on ? "border-ink" : "border-line hover:border-line2",
      )}
      data-qa="letter-chip"
    >
      <ArabicText className="min-w-[18px] text-center text-[22px] leading-[1.6] text-ink">{letter.glyph}</ArabicText>
      <span className={cn("text-[13px] leading-tight font-bold text-ink", compact && "lg:hidden")}>{letter.name}</span>
      <span className="flex h-4 w-4 items-center justify-center text-mut">{on ? <AudioWave on /> : <CustomGlyph name="speaker" size={14} />}</span>
      <span aria-hidden className="pointer-events-none absolute inset-0 text-mut">
        {rings}
      </span>
    </motion.button>
  );
}
