"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArabicText, CeramicButton, CustomGlyph, ProgressBar, SurfacePlate } from "@/components/ceramic";
import { LESSONS, LESSON_REPLAY_INK, lessonLabel, type LessonNode } from "@/data/mvpCurriculum";
import { WORDS } from "@/data/mvpLexicon";
import type { LessonId } from "@/data/types";
import { lessonAccess, type LessonAccess } from "@/engine/devAccess";
import { nextLessonId, unlockedWordIds } from "@/engine/gameState";
import { resolveWarmUpEntry } from "@/engine/warmUp";
import { DailyWarmUpModal } from "@/components/lesson/DailyWarmUpModal";
import { DailyWarmUpCard } from "@/components/mastery/DailyWarmUpCard";
import { useNow } from "@/hooks/useNow";
import { PC_QUERY, useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/cn";
import { VAULTS_PARKED } from "@/lib/featureFlags";
import { useDevModeOn } from "@/store/devMode";
import { useBadraStore } from "@/store/useBadraStore";

/** `dev`: still locked for the learner, open because Dev Mode is on (never shown with a checkmark). */
type NodeStatus = LessonAccess;

const CHAPTERS = [1, 2] as const;

function minutes(l: LessonNode) {
  const [a, b] = l.approxMinutes;
  return `${a}–${b} min`;
}

/**
 * `/learn` Chapter Path (SPEC §3). Every node is free and unlocks in order (`L1-1` → `L2-P`).
 * Mobile: vertical stepping stones; tapping an open node starts it. PC: 60/40 Master-Detail with a
 * sticky Lesson Preview and a `Start Lesson` CTA. With Dev Mode on, every node opens; nodes the learner
 * hasn't reached are marked "Unlocked (Dev)", so real completion still reads at a glance.
 */
export function LearnPath() {
  const router = useRouter();
  const isPc = useMediaQuery(PC_QUERY);
  const hydrated = useBadraStore((s) => s.hasHydrated);
  const completed = useBadraStore((s) => s.completedLessonIds);
  const state = useBadraStore();
  const devMode = useDevModeOn();
  const upNext = nextLessonId(state);
  const [selected, setSelected] = useState<LessonId | null>(null);
  const [warmUpOpen, setWarmUpOpen] = useState(false);
  const now = useNow();

  if (!hydrated || now === null) {
    return (
      <SurfacePlate padding="lg" className="min-h-72">
        <span className="sr-only">Loading your path</span>
      </SurfacePlate>
    );
  }

  const status = (id: LessonId): NodeStatus => lessonAccess(state, id, devMode);
  const focus = selected ?? upNext ?? LESSONS[LESSONS.length - 1].id;

  const open = (id: LessonId) => {
    if (isPc) setSelected(id);
    else router.push(`/learn/${id}`);
  };

  // Daily Warm-Up (SPEC §13): the same four entry states as Home, compact, above the path (hidden until cards exist).
  const cards = unlockedWordIds(state).map((id) => state.unlockedWords[id]!.fsrsCard);
  const warmUp = resolveWarmUpEntry({ cards, mastery: state.mastery }, now, state.localDate());

  return (
    <div className="grid gap-4 lg:grid-cols-[60fr_40fr] lg:gap-6">
      <div className="flex flex-col gap-4">
        <DailyWarmUpCard entry={warmUp} next={upNext} now={now} variant="compact" onStart={() => setWarmUpOpen(true)} />
        {warmUpOpen ? <DailyWarmUpModal onClose={() => setWarmUpOpen(false)} /> : null}
        <ProgressBar value={completed.length} max={LESSONS.length} label="Path progress" />
        {CHAPTERS.map((chapter) => {
          const nodes = LESSONS.filter((l) => l.chapter === chapter);
          return (
            <SurfacePlate key={chapter} as="section" padding="md" aria-label={`Chapter ${chapter} path`}>
              <h2 className="mb-3 text-sm font-bold text-ink">Chapter {chapter}</h2>
              <ol className="relative flex flex-col gap-3">
                <span aria-hidden className="absolute top-6 bottom-6 left-[27px] w-[2px] bg-divider lg:left-[27px]" />
                {nodes.map((lesson, i) => (
                  <PathNode
                    key={lesson.id}
                    lesson={lesson}
                    status={status(lesson.id)}
                    offset={i % 2 === 1}
                    selected={isPc && focus === lesson.id}
                    onOpen={() => open(lesson.id)}
                  />
                ))}
              </ol>
            </SurfacePlate>
          );
        })}
      </div>

      <div className="hidden lg:block">
        <LessonPreview lesson={LESSONS.find((l) => l.id === focus)!} status={status(focus)} />
      </div>
    </div>
  );
}

function NodeBadge({ lesson, status }: { lesson: LessonNode; status: NodeStatus }) {
  return (
    <span
      className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold",
        status === "done" && "bg-learn text-surface-elevated",
        status === "next" && "border-[1.5px] border-learn bg-surface-elevated text-learn",
        status === "locked" && "border border-divider bg-canvas text-ink-muted",
        status === "dev" && "border-[1.5px] border-dashed border-gold-lip bg-surface-elevated text-ink",
      )}
    >
      {status === "done" ? <CustomGlyph name="check" size={20} /> : status === "locked" ? <CustomGlyph name="lock" size={18} /> : lesson.order}
    </span>
  );
}

function PathNode({
  lesson,
  status,
  offset,
  selected,
  onOpen,
}: {
  lesson: LessonNode;
  status: NodeStatus;
  offset: boolean;
  selected: boolean;
  onOpen: () => void;
}) {
  const sub =
    status === "done" ? `Lesson ${lessonLabel(lesson.id)} · Done · replay any time` : status === "next"
        ? `Lesson ${lessonLabel(lesson.id)} · Up next · Free`
        : status === "dev"
          ? `Lesson ${lessonLabel(lesson.id)} · Unlocked (Dev)`
          : `Lesson ${lessonLabel(lesson.id)} · Unlocks in order`;
  const body = (
    <>
      <NodeBadge lesson={lesson} status={status} />
      <span className="flex min-w-0 flex-col items-start text-left">
        <span className="text-[15px] leading-tight font-bold">{lesson.title}</span>
        <span className="text-xs font-semibold text-ink-muted">{sub}</span>
      </span>
    </>
  );

  return (
    <li className={cn("relative", offset ? "pl-6 lg:pl-10" : "pl-0")} data-lesson={lesson.id} data-status={status}>
      {status === "locked" ? (
        <SurfacePlate padding="none" className="flex min-h-16 items-center gap-3 rounded-xl px-2 py-2 text-ink-muted" aria-disabled="true">
          {body}
        </SurfacePlate>
      ) : (
        <CeramicButton
          variant="neutral"
          fullWidth
          onClick={onOpen}
          aria-current={selected ? "true" : undefined}
          className={cn("min-h-16 justify-start gap-3 px-2 py-2", selected && "bg-surface", status === "next" && "text-learn-lip")}
        >
          {body}
        </CeramicButton>
      )}
    </li>
  );
}

function LessonPreview({ lesson, status }: { lesson: LessonNode; status: NodeStatus }) {
  const words = lesson.wordIds.map((id) => WORDS[id]);
  return (
    <SurfacePlate as="aside" tone="elevated" padding="lg" className="sticky top-8 flex flex-col gap-4" aria-label="Lesson preview">
      <div>
        <p className="text-sm font-semibold text-ink-muted">
          Lesson {lessonLabel(lesson.id)} · {minutes(lesson)} · Free
        </p>
        <h2 className="text-2xl leading-tight font-extrabold text-ink">{lesson.title}</h2>
        <p className="mt-1 text-[15px] text-ink-muted">{lesson.summary}</p>
      </div>

      {lesson.focusLetters?.length ? (
        <div className="flex items-center gap-2 text-sm text-ink-muted">
          Letters
          <ArabicText variant="calligraphy" className="text-2xl text-ink">
            {lesson.focusLetters.join(" ")}
          </ArabicText>
        </div>
      ) : null}

      {words.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Words in this lesson">
          {words.map((w) => (
            <li key={w.id} className="flex items-center gap-2 rounded-xl border border-divider bg-surface px-3 py-0.5">
              <ArabicText variant="calligraphy" className="text-xl text-ink">
                {w.voweled}
              </ArabicText>
              <span className="text-xs font-semibold text-ink-muted">{w.english}</span>
            </li>
          ))}
        </ul>
      ) : lesson.passage ? (
        <p className="text-sm text-ink-muted">A short reading passage with {lesson.passage.phraseTaps} phrase taps.</p>
      ) : null}

      {/* Ink only buys things in the Vault game, so it is parked with it. */}
      {!VAULTS_PARKED ? (
        <p className="flex items-center gap-1.5 text-sm font-semibold text-gold-lip">
          <CustomGlyph name="ink" size={16} />
          {status === "done" ? `+${LESSON_REPLAY_INK} Ink for a replay` : `+${lesson.inkReward} Ink on first completion`}
        </p>
      ) : status === "done" ? (
        <p className="text-sm text-ink-muted">Done. Replay it any time to practice; it won&apos;t change your progress.</p>
      ) : null}

      {status === "locked" ? (
        <CeramicButton variant="neutral" fullWidth disabled>
          <CustomGlyph name="lock" size={18} />
          Finish the lessons before it
        </CeramicButton>
      ) : (
        <CeramicButton href={`/learn/${lesson.id}`} variant="learn" size="lg" fullWidth>
          {status === "done" ? "Replay lesson" : status === "dev" ? "Preview lesson (Dev)" : "Start lesson"}
          <CustomGlyph name="arrowRight" size={20} />
        </CeramicButton>
      )}
    </SurfacePlate>
  );
}
