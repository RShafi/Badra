"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import { ArabicText, CeramicButton, CustomGlyph } from "@/components/ceramic";
import { AudioWave } from "@/components/ui/AudioWave";
import { fillTemplate } from "@/data/copy";
import { letterByGlyph } from "@/data/entities/letters";
import { ROOT_ENTITIES } from "@/data/entities/roots";
import { LESSONS, lessonLabel, type LessonNode } from "@/data/mvpCurriculum";
import { ROOTS } from "@/data/mvpLexicon";
import { MASTERY_UI, WORKSPACE_UI } from "@/data/promptTemplates";
import type { LessonId, RootId } from "@/data/types";
import { lessonAccess, type LessonAccess } from "@/engine/devAccess";
import type { GameState } from "@/engine/gameTypes";
import { lessonPracticeRoots } from "@/engine/rootMastery";
import { useTapAudio } from "@/hooks/useTapAudio";
import { cn } from "@/lib/cn";
import { SPRING, TAP_SCALE } from "@/lib/motion";

const CHAPTERS = [1, 2] as const;

/** The lesson before `id` on the path ("Unlocks after Lesson 2-3"). */
function previousLesson(id: LessonId): LessonNode | null {
  const i = LESSONS.findIndex((l) => l.id === id);
  return i > 0 ? LESSONS[i - 1] : null;
}

/** Root letters joined as the app writes them everywhere (vetted letters, e.g. ك-ت-ب). */
export const rootLetters = (rootId: RootId) => ROOTS[rootId].letters.join("-");

/** A gold root chip. Descender-safe: the chip's own line box is taller than the Arabic's descenders. */
export function RootChip({ rootId, size = "md", className }: { rootId: RootId; size?: "sm" | "md" | "lg"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-lg border border-divider bg-gold-tint px-2.5 py-1.5 leading-[1.6]",
        className,
      )}
      aria-label={`Root ${ROOT_ENTITIES[rootId].latin}`}
      data-qa="root-chip"
    >
      <ArabicText className={cn("text-gold-lip", size === "sm" ? "text-[17px]" : size === "lg" ? "text-[26px]" : "text-[20px]")}>{rootLetters(rootId)}</ArabicText>
    </span>
  );
}

/**
 * The chapter timeline on a 1px spine: finished chapters fold into one line of root chips (Show / Hide lessons),
 * the active lesson opens as a focus card, the two mini-passages stand out as story milestones, and a short
 * teaser marks the chapter still being written.
 */
export function JourneyTimeline({ state, next, devMode }: { state: GameState; next: LessonId | null; devMode: boolean }) {
  const status = (id: LessonId) => lessonAccess(state, id, devMode);
  // A brand-new learner starts Lesson 1-1; after that the next lesson reads "Continue".
  const fresh = state.completedLessonIds.length === 0;
  return (
    <ol className="relative flex flex-col gap-7" aria-label="Chapters">
      <span aria-hidden className="absolute top-3 bottom-3 left-[11px] w-px bg-divider" />
      {CHAPTERS.map((chapter) => (
        <ChapterBlock key={chapter} chapter={chapter} status={status} next={next} fresh={fresh} />
      ))}
      <li className="relative pl-9" data-qa="chapter-teaser">
        <span aria-hidden className="absolute top-1 left-[5px] h-[13px] w-[13px] rounded-full border border-divider-strong bg-canvas" />
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-[15px] font-bold text-ink-muted">{fillTemplate(WORKSPACE_UI.chapterNextTitle, { n: "3" })}</h2>
          <span className="rounded-full border border-divider px-2 py-0.5 text-[11px] font-semibold text-ink-muted">{WORKSPACE_UI.chapterNextTag}</span>
        </div>
        <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-ink-muted">{fillTemplate(WORKSPACE_UI.chapterNextBody, { n: "3", prev: "2" })}</p>
      </li>
    </ol>
  );
}

function ChapterBlock({ chapter, status, next, fresh }: { chapter: 1 | 2; status: (id: LessonId) => LessonAccess; next: LessonId | null; fresh: boolean }) {
  const lessons = LESSONS.filter((l) => l.chapter === chapter);
  const done = lessons.filter((l) => status(l.id) === "done").length;
  const complete = done === lessons.length;
  const active = !complete && (done > 0 || lessons.some((l) => l.id === next));
  const [open, setOpen] = useState(!complete);
  const roots = [...new Set(lessons.flatMap((l) => lessonPracticeRoots(l.id)))];
  const tag = complete
    ? WORKSPACE_UI.chapterComplete
    : active
      ? fillTemplate(WORKSPACE_UI.chapterProgress, { done: String(done), total: String(lessons.length) })
      : fillTemplate(WORKSPACE_UI.chapterLocked, { prev: String(chapter - 1) });

  return (
    <li className="relative pl-9" data-chapter={chapter} data-state={complete ? "complete" : active ? "active" : "locked"}>
      <span
        aria-hidden
        className={cn(
          "absolute top-0.5 left-0 flex h-[23px] w-[23px] items-center justify-center rounded-full border",
          complete ? "border-ink bg-ink text-canvas" : active ? "border-ink bg-canvas" : "border-divider-strong bg-canvas",
        )}
      >
        {complete ? <CustomGlyph name="check" size={14} /> : active ? <span className="h-2 w-2 rounded-full bg-ink" /> : null}
      </span>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="text-[16px] font-bold tracking-[-0.01em] text-ink">{fillTemplate(WORKSPACE_UI.chapter, { n: String(chapter) })}</h2>
        <span className={cn("text-[13px] font-semibold", complete ? "text-ink" : "text-ink-muted")}>{tag}</span>
        {complete ? (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="ml-auto min-h-11 rounded-lg px-2 text-[13px] font-semibold text-ink-muted transition-colors hover:text-ink"
            data-qa="chapter-toggle"
          >
            {open ? WORKSPACE_UI.hideLessons : WORKSPACE_UI.showLessons}
          </button>
        ) : null}
      </div>

      {complete && !open ? (
        <div className="mt-2 flex flex-wrap items-center gap-2" data-qa="chapter-summary">
          {roots.map((r) => (
            <RootChip key={r} rootId={r} size="sm" />
          ))}
          <span className="text-sm text-ink-muted">{WORKSPACE_UI.chapterDoneNote}</span>
        </div>
      ) : null}

      <AnimatePresence initial={false}>
        {open ? (
          <motion.ol
            key="lessons"
            className="flex flex-col gap-2 overflow-hidden pt-2"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={SPRING}
          >
            {lessons.map((lesson) => (
              <LessonRow key={lesson.id} lesson={lesson} status={status(lesson.id)} fresh={fresh} />
            ))}
          </motion.ol>
        ) : null}
      </AnimatePresence>
    </li>
  );
}

function LessonRow({ lesson, status, fresh }: { lesson: LessonNode; status: LessonAccess; fresh: boolean }) {
  if (lesson.kind === "passage") return <StoryMilestone lesson={lesson} status={status} />;
  if (status === "next") return <FocusCard lesson={lesson} fresh={fresh} />;
  const roots = lessonPracticeRoots(lesson.id);
  const prev = previousLesson(lesson.id);
  const sub =
    status === "done"
      ? WORKSPACE_UI.lessonDone
      : status === "dev"
        ? WORKSPACE_UI.lessonDev
        : prev
          ? fillTemplate(WORKSPACE_UI.lessonLocked, { prev: lessonLabel(prev.id) })
          : null;
  const body = (
    <>
      <span
        aria-hidden
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border",
          status === "done" && "border-divider bg-surface text-ink",
          status === "dev" && "border-dashed border-divider-strong text-ink",
          status === "locked" && "border-divider text-ink-muted",
        )}
      >
        <CustomGlyph name={status === "done" ? "check" : status === "locked" ? "lock" : "arrowRight"} size={status === "done" ? 16 : 14} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="shrink-0 text-[13px] font-semibold text-ink-muted tabular-nums">{lessonLabel(lesson.id)}</span>
          <span className={cn("min-w-0 text-[15px] leading-snug font-semibold", status === "locked" ? "text-ink-muted" : "text-ink")}>{lesson.title}</span>
        </span>
        {sub ? <span className="text-[13px] text-ink-muted">{sub}</span> : null}
      </span>
      {roots.length > 0 && status !== "locked" ? (
        <span className="hidden shrink-0 gap-1.5 sm:flex">
          {roots.map((r) => (
            <RootChip key={r} rootId={r} size="sm" />
          ))}
        </span>
      ) : null}
    </>
  );
  const rowClass = "flex min-h-14 items-center gap-3 rounded-xl px-2 py-2";
  return (
    <li data-lesson={lesson.id} data-status={status}>
      {status === "locked" ? (
        <div className={rowClass} aria-disabled="true">
          {body}
        </div>
      ) : (
        <Link href={`/learn/${lesson.id}`} className={cn(rowClass, "transition-colors hover:bg-surface")}>
          {body}
        </Link>
      )}
    </li>
  );
}

/** The lesson up next, opened as a card: what it teaches, its new letters (tap to hear) and its root. */
function FocusCard({ lesson, fresh }: { lesson: LessonNode; fresh: boolean }) {
  const { playing, play } = useTapAudio();
  const letters = (lesson.focusLetters ?? []).map((g) => letterByGlyph(g)).filter((l) => l !== undefined);
  return (
    <li data-lesson={lesson.id} data-status="next">
      <motion.article
        layout
        transition={SPRING}
        className="mt-1 mb-2 flex flex-col gap-4 rounded-2xl border border-divider-strong bg-surface p-4 shadow-raised sm:p-5"
        data-qa="journey-focus"
      >
        <div>
          <p className="text-[13px] font-semibold text-ink-muted">
            {fillTemplate(WORKSPACE_UI.focusMeta, {
              lesson: lessonLabel(lesson.id),
              min: String(lesson.approxMinutes[0]),
              max: String(lesson.approxMinutes[1]),
            })}
          </p>
          <h3 className="mt-1 text-[20px] leading-tight font-extrabold tracking-[-0.02em] text-ink sm:text-[22px]">{lesson.title}</h3>
          <p className="mt-1.5 max-w-prose text-[15px] leading-relaxed text-ink-muted">{lesson.summary}</p>
        </div>

        {letters.length > 0 || lesson.rootFocus ? (
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-stretch">
            {letters.map((letter) => {
              const on = playing === letter.id;
              return (
                <motion.button
                  key={letter.id}
                  type="button"
                  whileTap={{ scale: TAP_SCALE }}
                  onClick={() => (letter.audioKey ? void play(letter.id, [letter.audioKey]) : undefined)}
                  disabled={!letter.audioKey}
                  aria-label={fillTemplate(WORKSPACE_UI.hearLetter, { name: letter.name })}
                  data-playing={on ? "1" : undefined}
                  className={cn(
                    "inline-flex min-w-0 items-center gap-2 rounded-xl border bg-surface-elevated py-1 pr-2 pl-2 text-left transition-colors sm:gap-3 sm:pr-3 sm:pl-2.5",
                    on ? "border-ink" : "border-divider hover:border-divider-strong",
                  )}
                  data-qa="letter-chip"
                >
                  <ArabicText className="text-[26px] text-ink sm:text-[30px]">{letter.glyph}</ArabicText>
                  <span className="flex flex-col leading-tight">
                    <span className="text-[11px] font-semibold whitespace-nowrap text-ink-muted">{WORKSPACE_UI.newLetter}</span>
                    <span className="text-sm font-bold text-ink">{letter.name}</span>
                  </span>
                  <span className="ml-auto flex h-4 w-4 items-center justify-center text-ink-muted">
                    {on ? <AudioWave on /> : <CustomGlyph name="speaker" size={16} />}
                  </span>
                </motion.button>
              );
            })}
            {lesson.rootFocus ? (
              <span className="col-span-2 inline-flex items-center gap-2.5 rounded-xl border border-divider bg-gold-tint py-1 pr-3 pl-3 sm:col-auto">
                <span className="text-[11px] font-semibold text-ink-muted">{WORKSPACE_UI.root}</span>
                <span className="inline-flex items-center py-1.5 leading-[1.6]">
                  <ArabicText className="text-[26px] text-gold-lip">{rootLetters(lesson.rootFocus)}</ArabicText>
                </span>
              </span>
            ) : null}
          </div>
        ) : null}

        <CeramicButton href={`/learn/${lesson.id}`} variant="learn" size="lg" className="w-full sm:w-auto sm:self-start" data-qa="focus-continue">
          {fillTemplate(fresh ? WORKSPACE_UI.startLesson : MASTERY_UI.continueLesson, { lesson: lessonLabel(lesson.id) })}
          <CustomGlyph name="arrowRight" size={20} />
        </CeramicButton>
      </motion.article>
    </li>
  );
}

/** An eight-point geometric emblem (two squares and a center ring) for the story milestones. */
function StoryEmblem({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden className={className}>
      <rect x="7.5" y="7.5" width="17" height="17" rx="1.5" />
      <rect x="7.5" y="7.5" width="17" height="17" rx="1.5" transform="rotate(45 16 16)" />
      <circle cx="16" cy="16" r="4.2" />
      <circle cx="16" cy="16" r="1.2" fill="currentColor" />
    </svg>
  );
}

/** A mini-passage (`L1-P`, `L2-P`): a Progressive Story milestone banner with its own emblem. */
function StoryMilestone({ lesson, status }: { lesson: LessonNode; status: LessonAccess }) {
  const count = String(lesson.story?.sentences.length ?? lesson.passage?.sentenceEnglish.length ?? 0);
  const prev = previousLesson(lesson.id);
  const meta =
    status === "done"
      ? fillTemplate(WORKSPACE_UI.storyDone, { count })
      : status === "next"
        ? fillTemplate(WORKSPACE_UI.storyReady, { count })
        : fillTemplate(WORKSPACE_UI.storyLocked, { count, prev: prev ? lessonLabel(prev.id) : "" });
  const open = status !== "locked";
  return (
    <li data-lesson={lesson.id} data-status={status} className="my-1">
      <div
        className={cn(
          "flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:gap-4",
          status === "next" ? "border-divider-strong bg-surface shadow-raised" : "border-divider bg-surface-elevated",
        )}
        data-qa="story-milestone"
      >
        <span
          className={cn(
            "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-divider",
            status === "done" ? "bg-surface text-ink" : status === "next" ? "bg-surface-hover text-ink" : "bg-surface text-ink-muted",
          )}
        >
          <StoryEmblem />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[12px] font-semibold text-ink-muted">{fillTemplate(WORKSPACE_UI.storyEyebrow, { n: String(lesson.chapter) })}</span>
          <span className={cn("text-[16px] leading-snug font-bold", open ? "text-ink" : "text-ink-muted")}>
            Lesson {lessonLabel(lesson.id)} · {lesson.title}
          </span>
          <span className="text-[13px] text-ink-muted">{meta}</span>
        </span>
        {status === "next" ? (
          <CeramicButton href={`/learn/${lesson.id}`} variant="learn" size="md" className="w-full sm:w-auto" data-qa="story-start">
            {WORKSPACE_UI.readStory}
            <CustomGlyph name="arrowRight" size={18} />
          </CeramicButton>
        ) : status === "done" || status === "dev" ? (
          <CeramicButton href={`/learn/${lesson.id}`} variant="neutral" size="sm" className="w-full sm:w-auto">
            {status === "done" ? WORKSPACE_UI.readAgain : WORKSPACE_UI.preview}
          </CeramicButton>
        ) : (
          <CustomGlyph name="lock" size={18} className="hidden text-ink-muted sm:block" />
        )}
      </div>
    </li>
  );
}
