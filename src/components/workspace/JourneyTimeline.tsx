"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useId, useState } from "react";
import { ArabicText, CeramicButton, CustomGlyph } from "@/components/ceramic";
import { ArmillaryBadge, EclipseArmillary, MagnitudeNode, QuietNode, Reticle, splineLegs, splinePath, useRipple } from "@/components/observatory/Celestial";
import { AudioWave } from "@/components/ui/AudioWave";
import { fillTemplate } from "@/data/copy";
import { letterByGlyph } from "@/data/entities/letters";
import { ROOT_ENTITIES } from "@/data/entities/roots";
import { LESSONS, lessonLabel, type LessonNode } from "@/data/mvpCurriculum";
import { ROOTS } from "@/data/mvpLexicon";
import { MASTERY_UI, WORKSPACE_UI } from "@/data/promptTemplates";
import type { LessonId, RootId } from "@/data/types";
import type { LessonAccess } from "@/engine/devAccess";
import { lessonPracticeRoots } from "@/engine/rootMastery";
import { useTapAudio } from "@/hooks/useTapAudio";
import { cn } from "@/lib/cn";
import { SPRING, TAP_SCALE } from "@/lib/motion";
import { UI_TEXT } from "@/lib/uiLabels";

/**
 * The Constellation: the Journey drawn as a star chart. Finished lessons are gold magnitude nodes on a gold
 * path, the lesson up next is a breathing reticle (the path fades from gold to ink into it), each chapter's
 * mini-passage is an Eclipse Armillary, and a dotted hint points at the chapter after. Every position comes
 * from a viewBox, so the chart scales with its box (1440, 1280 and a phone draw the same shapes).
 */

export type Status = (id: LessonId) => LessonAccess;

/** Root letters joined as the app writes them everywhere (vetted letters, e.g. ك-ت-ب). */
export const rootLetters = (rootId: RootId) => ROOTS[rootId].letters.join("-");

/** The lesson before `id` on the path ("Unlocks after Lesson 2-3"). */
export function previousLesson(id: LessonId): LessonNode | null {
  const i = LESSONS.findIndex((l) => l.id === id);
  return i > 0 ? LESSONS[i - 1] : null;
}

/** The root a lesson is about: its focus root, else the first root it practices (none for a word-only lesson). */
export function lessonRoot(lesson: LessonNode): RootId | null {
  return lesson.rootFocus ?? lessonPracticeRoots(lesson.id)[0] ?? null;
}

export const CHAPTER_IDS: readonly number[] = [...new Set(LESSONS.map((l) => l.chapter))];
export const chapterLessons = (chapter: number) => LESSONS.filter((l) => l.chapter === chapter);

/** The chapter on the chart: the first one not finished yet (or the last one once everything is done). */
export function currentChapter(status: Status): number {
  return CHAPTER_IDS.find((c) => chapterLessons(c).some((l) => status(l.id) !== "done")) ?? CHAPTER_IDS[CHAPTER_IDS.length - 1];
}

/** A gold root chip. Descender-safe: the chip's own line box is taller than the Arabic's descenders. */
export function RootChip({ rootId, size = "md", className }: { rootId: RootId; size?: "sm" | "md" | "lg"; className?: string }) {
  return (
    <span
      className={cn("inline-flex shrink-0 items-center rounded-xl border border-line bg-gold-tint px-2.5 py-1.5 leading-[1.7]", className)}
      aria-label={`Root ${ROOT_ENTITIES[rootId].latin}`}
      data-qa="root-chip"
    >
      <ArabicText className={cn("text-gold", size === "sm" ? "text-[17px]" : size === "lg" ? "text-[24px]" : "text-[19px]")}>{rootLetters(rootId)}</ArabicText>
    </span>
  );
}

type Pt = readonly [number, number];
type LabelSide = "below" | "right" | "left";

/** Chart layouts in a 480 × 600 viewBox, by the number of regular lessons in the chapter. */
const LAYOUTS: Record<number, { nodes: Pt[]; sides: LabelSide[]; cap: Pt; hint: Pt }> = {
  3: { nodes: [[70, 104], [282, 84], [322, 262]], sides: ["below", "right", "right"], cap: [170, 420], hint: [452, 520] },
  4: { nodes: [[64, 104], [268, 66], [330, 226], [150, 386]], sides: ["below", "right", "right", "left"], cap: [254, 500], hint: [456, 540] },
  5: { nodes: [[64, 96], [250, 58], [352, 186], [206, 300], [86, 430]], sides: ["below", "right", "right", "right", "left"], cap: [230, 520], hint: [456, 556] },
};
const VB_W = 480;
const VB_H = 600;

const pct = (n: number, of: number) => `${((n / of) * 100).toFixed(3)}%`;

function nodeAria(lesson: LessonNode, s: LessonAccess) {
  const p = { lesson: lessonLabel(lesson.id), title: lesson.title };
  const prev = previousLesson(lesson.id);
  return s === "done"
    ? fillTemplate(WORKSPACE_UI.nodeFinished, p)
    : s === "next"
      ? fillTemplate(WORKSPACE_UI.nodeNext, p)
      : s === "dev"
        ? fillTemplate(WORKSPACE_UI.nodePreview, p)
        : fillTemplate(WORKSPACE_UI.nodeLocked, { ...p, prev: prev ? lessonLabel(prev.id) : "" });
}

/** The quiet status line under a node label. */
function nodeSub(lesson: LessonNode, s: LessonAccess) {
  const prev = previousLesson(lesson.id);
  if (s === "done") return WORKSPACE_UI.lessonFinished;
  if (s === "next") return WORKSPACE_UI.upNext;
  if (s === "dev") return WORKSPACE_UI.preview;
  return prev ? fillTemplate(WORKSPACE_UI.storyOpens, { prev: lessonLabel(prev.id) }) : "";
}

/** The chart's path legs: gold between finished lessons, gold into ink into the next lesson, dashed after. */
function PathLegs({ pts, status, lessons, gradId }: { pts: Pt[]; status: Status; lessons: readonly LessonNode[]; gradId: string }) {
  const legs = splineLegs(pts);
  return (
    <>
      {legs.map((d, i) => {
        const a = status(lessons[i].id);
        const b = status(lessons[i + 1].id);
        if (a === "done" && b === "done") return <path key={i} d={d} fill="none" stroke="var(--gold)" strokeOpacity=".55" strokeWidth="1.3" data-leg="gold" />;
        if (a === "done" && (b === "next" || b === "dev"))
          return (
            <g key={i} data-leg="handoff">
              <defs>
                <linearGradient id={`${gradId}-${i}`} gradientUnits="userSpaceOnUse" x1={pts[i][0]} y1={pts[i][1]} x2={pts[i + 1][0]} y2={pts[i + 1][1]}>
                  <stop offset="0" stopColor="var(--gold)" stopOpacity=".55" />
                  <stop offset="1" stopColor="var(--ink)" stopOpacity=".45" />
                </linearGradient>
              </defs>
              <path d={d} fill="none" stroke={`url(#${gradId}-${i})`} strokeWidth="1.3" />
            </g>
          );
        return <path key={i} d={d} fill="none" stroke="var(--ink)" strokeOpacity=".3" strokeWidth="1.2" strokeDasharray="3 5" data-leg="dashed" />;
      })}
    </>
  );
}

/** One node's hit target (44px), with a glass tooltip naming the lesson. */
function NodeLink({ lesson, s, x, y, big }: { lesson: LessonNode; s: LessonAccess; x: number; y: number; big?: boolean }) {
  const label = fillTemplate(WORKSPACE_UI.nodeLabel, { lesson: lessonLabel(lesson.id), title: lesson.title });
  const cls = cn(
    "group absolute -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
    big ? "h-16 w-16" : "h-11 w-11",
  );
  const style = { left: pct(x, VB_W), top: pct(y, VB_H) };
  const tip = (
    <span className="glass pointer-events-none absolute bottom-[calc(100%+6px)] left-1/2 z-10 -translate-x-1/2 translate-y-1 rounded-xl px-2.5 py-1.5 text-[12.5px] font-semibold whitespace-nowrap text-ink opacity-0 transition-[opacity,translate] group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
      {label}
    </span>
  );
  if (s === "locked")
    return (
      <span className={cls} style={style} role="img" aria-label={nodeAria(lesson, s)} data-lesson={lesson.id} data-status={s}>
        {tip}
      </span>
    );
  return (
    <Link href={`/learn/${lesson.id}`} className={cls} style={style} aria-label={nodeAria(lesson, s)} data-lesson={lesson.id} data-status={s} data-qa="journey-node">
      {tip}
    </Link>
  );
}

function NodeLabel({ lesson, s, x, y, side }: { lesson: LessonNode; s: LessonAccess; x: number; y: number; side: LabelSide }) {
  const root = lessonRoot(lesson);
  const pos =
    side === "below"
      ? { left: pct(x, VB_W), top: pct(y + 24, VB_H), transform: "translateX(-50%)" }
      : side === "right"
        ? { left: pct(x + (s === "next" ? 40 : 26), VB_W), top: pct(y, VB_H), transform: "translateY(-50%)" }
        : { right: pct(VB_W - x + (s === "next" ? 40 : 26), VB_W), top: pct(y, VB_H), transform: "translateY(-50%)" };
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute flex flex-col gap-1 text-[12.5px] font-bold whitespace-nowrap",
        side === "below" ? "items-center" : side === "right" ? "items-start" : "items-end",
        s === "next" ? "text-ink" : "text-mut",
      )}
      style={pos}
      data-qa="node-label"
    >
      <span>
        {lessonLabel(lesson.id)}
        {s === "next" ? ` · ${WORKSPACE_UI.upNext}` : null}
      </span>
      {root && s !== "locked" ? <RootChip rootId={root} size="sm" className="px-2 py-1" /> : null}
    </div>
  );
}

/**
 * The current chapter as a star chart (desktop and tablet). Scales with its box: the SVG and every label
 * share one 480 × 600 coordinate system.
 */
export function ChapterChart({ chapter, status, className }: { chapter: number; status: Status; className?: string }) {
  const gradId = useId().replace(/:/g, "");
  const all = chapterLessons(chapter);
  const lessons = all.filter((l) => l.kind !== "passage");
  const capstone = all.find((l) => l.kind === "passage") ?? null;
  const layout = LAYOUTS[lessons.length] ?? LAYOUTS[4];
  const pts = lessons.map((_, i) => layout.nodes[i] ?? layout.nodes[layout.nodes.length - 1]);
  const last = pts[pts.length - 1];
  const [cx, cy] = layout.cap;
  const [hx, hy] = layout.hint;
  const hasNext = CHAPTER_IDS.includes(chapter + 1);
  const capState = capstone ? status(capstone.id) : "locked";
  const allDone = lessons.every((l) => status(l.id) === "done");
  return (
    <div className={cn("relative w-full", className)} style={{ aspectRatio: `${VB_W} / ${VB_H}` }} data-qa="chapter-chart" data-chapter={chapter}>
      <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <PathLegs pts={pts} status={status} lessons={lessons} gradId={gradId} />
        {capstone ? (
          <path
            d={`M${last[0]},${last[1] + 30} C${last[0] + 4},${cy - 10} ${cx - 70},${cy} ${cx - 26},${cy}`}
            fill="none"
            stroke={allDone && capState === "done" ? "var(--gold)" : "var(--ink)"}
            strokeOpacity={allDone && capState === "done" ? 0.55 : 0.3}
            strokeWidth="1.2"
            strokeDasharray={allDone && capState === "done" ? undefined : "3 5"}
          />
        ) : null}
        <path d={`M${cx + 26},${cy} C${cx + 80},${cy} ${hx - 50},${hy + 26} ${hx - 6},${hy + 3}`} fill="none" stroke="var(--ink)" strokeOpacity=".2" strokeWidth="1" strokeDasharray="1 6" />
        <circle cx={hx} cy={hy} r={6} fill="none" stroke="var(--faint)" strokeDasharray="1.5 2.5" />
        {lessons.map((l, i) => {
          const s = status(l.id);
          const [x, y] = pts[i];
          return s === "done" ? <MagnitudeNode key={l.id} x={x} y={y} /> : s === "next" ? <Reticle key={l.id} x={x} y={y} /> : <QuietNode key={l.id} x={x} y={y} />;
        })}
        {capstone ? <EclipseArmillary x={cx} y={cy} state={capState === "done" ? "done" : capState === "locked" ? "locked" : "open"} /> : null}
      </svg>

      {lessons.map((l, i) => (
        <NodeLabel key={l.id} lesson={l} s={status(l.id)} x={pts[i][0]} y={pts[i][1]} side={layout.sides[i] ?? "right"} />
      ))}
      {lessons.map((l, i) => (
        <NodeLink key={l.id} lesson={l} s={status(l.id)} x={pts[i][0]} y={pts[i][1]} big={status(l.id) === "next"} />
      ))}
      {capstone ? (
        <>
          <NodeLink lesson={capstone} s={capState} x={cx} y={cy} big />
          <div aria-hidden className="pointer-events-none absolute flex -translate-x-1/2 flex-col items-center gap-0.5 text-center text-[12.5px] font-bold whitespace-nowrap text-ink" style={{ left: pct(cx, VB_W), top: pct(cy + 30, VB_H) }}>
            <span>{fillTemplate(WORKSPACE_UI.nodeLabel, { lesson: lessonLabel(capstone.id), title: capstone.title })}</span>
            <span className="font-semibold text-mut">{nodeSub(capstone, capState)}</span>
          </div>
        </>
      ) : null}
      <div className="pointer-events-none absolute flex flex-col items-end gap-0.5 text-right text-[12.5px] font-bold whitespace-nowrap text-mut" style={{ right: "0%", top: pct(hy + 14, VB_H) }}>
        <span className="text-ink">{fillTemplate(WORKSPACE_UI.chapterNextTitle, { n: String(chapter + 1) })}</span>
        <span className="font-semibold">{hasNext ? fillTemplate(WORKSPACE_UI.chapterLocked, { prev: String(chapter) }) : WORKSPACE_UI.chapterStillWriting}</span>
      </div>
    </div>
  );
}

/** The current chapter as a vertical arc for a phone: nodes down the left, labels with room to breathe. */
export function ChapterArc({ chapter, status }: { chapter: number; status: Status }) {
  const gradId = useId().replace(/:/g, "");
  const all = chapterLessons(chapter);
  const xs = [32, 70, 40, 80, 46, 76];
  const step = 104;
  const pts: Pt[] = all.map((_, i) => [xs[i % xs.length], 36 + i * step + (all[i].kind === "passage" ? 26 : 0)]);
  const regular = all.filter((l) => l.kind !== "passage");
  const regPts = pts.slice(0, regular.length);
  const capIdx = all.findIndex((l) => l.kind === "passage");
  const height = pts[pts.length - 1][1] + 110;
  const hasNext = CHAPTER_IDS.includes(chapter + 1);
  return (
    <div className="relative" style={{ height }} data-qa="chapter-arc" data-chapter={chapter}>
      <svg width="120" height={height} className="absolute top-0 left-0 overflow-visible" aria-hidden>
        <PathLegs pts={regPts} status={status} lessons={regular} gradId={gradId} />
        {capIdx >= 0 ? (
          <path
            d={`M${regPts[regPts.length - 1][0]},${regPts[regPts.length - 1][1] + 26} C${regPts[regPts.length - 1][0] + 4},${pts[capIdx][1] - 50} ${pts[capIdx][0] - 10},${pts[capIdx][1] - 50} ${pts[capIdx][0]},${pts[capIdx][1] - 26}`}
            fill="none"
            stroke="var(--ink)"
            strokeOpacity=".3"
            strokeDasharray="3 5"
          />
        ) : null}
        <path d={`M${pts[pts.length - 1][0]},${pts[pts.length - 1][1] + 20} C${pts[pts.length - 1][0] + 2},${height - 40} 60,${height - 26} 96,${height - 24}`} fill="none" stroke="var(--ink)" strokeOpacity=".2" strokeDasharray="1 6" />
        {all.map((l, i) => {
          const s = status(l.id);
          const [x, y] = pts[i];
          if (l.kind === "passage") return <EclipseArmillary key={l.id} x={x} y={y} state={s === "done" ? "done" : s === "locked" ? "locked" : "open"} />;
          return s === "done" ? <MagnitudeNode key={l.id} x={x} y={y} /> : s === "next" ? <Reticle key={l.id} x={x} y={y} r={26} /> : <QuietNode key={l.id} x={x} y={y} />;
        })}
      </svg>
      {all.map((l, i) => {
        const s = status(l.id);
        const [x, y] = pts[i];
        const root = lessonRoot(l);
        const body = (
          <>
            <b className={cn("text-[14px] leading-snug", s === "locked" ? "text-mut" : "text-ink")}>
              {fillTemplate(WORKSPACE_UI.nodeLabel, { lesson: lessonLabel(l.id), title: l.title })}
            </b>
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-[12.5px] text-mut">{nodeSub(l, s)}</span>
              {root && s !== "locked" && l.kind !== "passage" ? <RootChip rootId={root} size="sm" className="px-2 py-1" /> : null}
            </span>
          </>
        );
        const cls = "absolute right-0 flex min-h-11 flex-col items-start justify-center gap-1 rounded-xl text-left";
        const style = { left: x + (s === "next" ? 40 : l.kind === "passage" ? 38 : 26), top: y - 24 };
        return s === "locked" ? (
          <div key={l.id} className={cls} style={style} data-lesson={l.id} data-status={s} aria-label={nodeAria(l, s)}>
            {body}
          </div>
        ) : (
          <Link key={l.id} href={`/learn/${l.id}`} className={cls} style={style} data-lesson={l.id} data-status={s} aria-label={nodeAria(l, s)}>
            {body}
          </Link>
        );
      })}
      <div className="absolute flex flex-col text-[12.5px] font-bold" style={{ left: 104, top: height - 44 }}>
        <span className="text-ink">{fillTemplate(WORKSPACE_UI.chapterNextTitle, { n: String(chapter + 1) })}</span>
        <span className="font-semibold text-mut">{hasNext ? fillTemplate(WORKSPACE_UI.chapterLocked, { prev: String(chapter) }) : WORKSPACE_UI.chapterStillWriting}</span>
      </div>
    </div>
  );
}

/**
 * A finished chapter folded into a compact gold cluster: its lessons as small magnitude nodes on a gold path,
 * its root chips, and a "View 4 lessons" drawer that opens in place (it pushes what follows; nothing overlaps).
 */
export function ChapterCluster({ chapter, status, className }: { chapter: number; status: Status; className?: string }) {
  const [open, setOpen] = useState(false);
  const lessons = chapterLessons(chapter);
  const roots = [...new Set(lessons.flatMap((l) => lessonPracticeRoots(l.id)))];
  const pts: Pt[] = lessons.map((_, i) => [8 + i * 22, i % 2 === 0 ? 26 : 12]);
  return (
    <div className={cn("flex flex-col gap-2", className)} data-chapter={chapter} data-state="complete" data-qa="chapter-summary">
      <div className="flex items-center gap-3">
        <svg width={pts[pts.length - 1][0] + 10} height="38" aria-hidden className="shrink-0 overflow-visible">
          <path d={splinePath(pts)} fill="none" stroke="var(--gold)" strokeOpacity=".55" />
          {pts.map(([x, y], i) => (
            <MagnitudeNode key={i} x={x} y={y} k={0.42} />
          ))}
        </svg>
        <div className="flex items-baseline gap-2.5 whitespace-nowrap">
          <h2 className="text-[15px] font-bold text-ink">{fillTemplate(WORKSPACE_UI.chapter, { n: String(chapter) })}</h2>
          <span className="text-[13px] font-semibold text-mut">{WORKSPACE_UI.chapterComplete}</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="flex flex-wrap gap-2">
          {roots.map((r) => (
            <RootChip key={r} rootId={r} size="sm" />
          ))}
        </span>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="min-h-10 rounded-xl px-1 text-[13.5px] font-semibold text-ink underline decoration-line2 underline-offset-4 hover:decoration-ink"
          data-qa="chapter-toggle"
        >
          {open ? WORKSPACE_UI.hideLessons : fillTemplate(WORKSPACE_UI.viewLessons, { count: String(lessons.length) })}
        </button>
      </div>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.ol
            key="lessons"
            className="glass flex flex-col overflow-hidden rounded-2xl"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={SPRING}
            data-qa="chapter-drawer"
          >
            {lessons.map((l) => (
              <li key={l.id} data-lesson={l.id} data-status={status(l.id)}>
                <Link href={`/learn/${l.id}`} className="flex min-h-11 items-center gap-3 px-3 py-2 text-[13.5px] transition-colors hover:bg-hover">
                  <svg width="14" height="14" aria-hidden className="shrink-0 overflow-visible">
                    <MagnitudeNode x={7} y={7} k={0.5} />
                  </svg>
                  <b className="w-8 shrink-0 text-[12.5px] text-mut tabular-nums">{lessonLabel(l.id)}</b>
                  <span className="min-w-0 flex-1 text-ink">{l.title}</span>
                  <span className="shrink-0 text-[12px] text-mut">{WORKSPACE_UI.lessonDone}</span>
                </Link>
              </li>
            ))}
          </motion.ol>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/** A tap-to-hear letter chip: the glyph, its name, a speaker that turns into an equalizer, and a ripple. */
function LetterChip({ glyph, playing, onPlay }: { glyph: string; playing: string | null; onPlay: (id: string, keys: readonly string[]) => void }) {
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
        "relative flex min-h-[58px] min-w-0 items-center gap-2 overflow-hidden rounded-xl border bg-well py-0.5 pr-2.5 pl-2 text-left transition-colors",
        on ? "border-ink" : "border-line hover:border-line2",
      )}
      data-qa="letter-chip"
    >
      <ArabicText className="min-w-[22px] text-center text-[28px] leading-[1.6] text-ink">{letter.glyph}</ArabicText>
      <span className="text-[13.5px] leading-tight font-bold text-ink">{letter.name}</span>
      <span className="ml-auto flex h-4 w-4 items-center justify-center text-mut">{on ? <AudioWave on /> : <CustomGlyph name="speaker" size={16} />}</span>
      <span className="text-mut">{rings}</span>
    </motion.button>
  );
}

/**
 * The focal card: the lesson up next (what it teaches, its new letters to tap and hear, its root) with the
 * adaptive quick-start: quiet while today's warm-up waits, primary once it is done or the boost runs. Also the
 * first-word start for a new learner, the story card for a mini-passage, and the all-done card.
 */
export function FocalCard({
  next,
  fresh,
  firstWord,
  quiet,
  onPlacement,
  className,
}: {
  next: LessonId | null;
  fresh: boolean;
  firstWord: boolean;
  quiet: boolean;
  onPlacement: () => void;
  className?: string;
}) {
  const { playing, play } = useTapAudio();
  const lesson = next ? LESSONS.find((l) => l.id === next) ?? null : null;
  const frame = "raise flex flex-col gap-3.5 rounded-2xl px-5 pt-[18px] pb-5";

  if (!lesson) {
    return (
      <section aria-label="Next step" className={cn(frame, className)} data-qa="quick-start">
        <p className="text-[15px] leading-relaxed text-mut">{WORKSPACE_UI.allDone}</p>
        <CeramicButton href="/roots" variant="learn" size="lg" className="self-start" data-qa="journey-continue">
          {MASTERY_UI.allLessonsDone}
          <CustomGlyph name="arrowRight" size={18} />
        </CeramicButton>
      </section>
    );
  }

  const meta =
    lesson.kind === "passage"
      ? fillTemplate(WORKSPACE_UI.storyEyebrow, { n: String(lesson.chapter) })
      : fillTemplate(WORKSPACE_UI.focusMeta, { lesson: lessonLabel(lesson.id), min: String(lesson.approxMinutes[0]), max: String(lesson.approxMinutes[1]) });
  const label = firstWord
    ? UI_TEXT.startFirstWord
    : lesson.kind === "passage"
      ? WORKSPACE_UI.readStory
      : fillTemplate(fresh ? WORKSPACE_UI.startLesson : MASTERY_UI.continueLesson, { lesson: lessonLabel(lesson.id) });
  const letters = lesson.focusLetters ?? [];
  const root = lesson.rootFocus ?? null;
  const count = String(lesson.story?.sentences.length ?? lesson.passage?.sentenceEnglish.length ?? 0);

  return (
    <section aria-label="Next step" className={cn(frame, className)} data-qa="quick-start">
      <article className="flex flex-col gap-3.5" data-qa="journey-focus" data-lesson={lesson.id}>
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold text-mut">{meta}</p>
            <h2 className="mt-0.5 text-[22px] leading-tight font-extrabold tracking-[-0.02em] text-ink">
              {lesson.kind === "passage" ? `Lesson ${lessonLabel(lesson.id)} · ${lesson.title}` : lesson.title}
            </h2>
          </div>
          {lesson.kind === "passage" ? <ArmillaryBadge size={56} state="open" /> : null}
        </div>
        <p className="text-[14px] leading-relaxed text-mut">{lesson.kind === "passage" ? fillTemplate(WORKSPACE_UI.storyReady, { count }) : lesson.summary}</p>

        {letters.length > 0 || root ? (
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between gap-2 text-[12px] font-semibold text-mut">
              <span>{letters.length > 0 ? WORKSPACE_UI.newLetters : null}</span>
              {root ? <span className={cn(letters.length > 0 && "w-[128px] max-sm:w-auto")}>{WORKSPACE_UI.root}</span> : null}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {letters.map((g) => (
                <LetterChip key={g} glyph={g} playing={playing} onPlay={(id, keys) => void play(id, keys)} />
              ))}
              {root ? (
                <span className="col-span-2 flex min-h-[58px] items-center justify-center rounded-xl border border-line bg-gold-tint px-3 sm:ml-auto sm:w-[128px]">
                  <ArabicText className="text-[24px] leading-[1.7] whitespace-nowrap text-gold">{rootLetters(root)}</ArabicText>
                </span>
              ) : null}
            </div>
          </div>
        ) : null}

        <CeramicButton
          href={`/learn/${lesson.id}`}
          variant={quiet ? "neutral" : "learn"}
          size="lg"
          className="self-stretch sm:self-start"
          data-qa="journey-continue"
          data-emphasis={quiet ? "secondary" : "primary"}
        >
          {label}
          <CustomGlyph name="arrowRight" size={18} />
        </CeramicButton>
        {firstWord ? (
          <button
            type="button"
            onClick={onPlacement}
            className="-mt-1 min-h-11 self-start rounded-xl px-1 text-sm font-semibold text-mut underline decoration-line2 underline-offset-4 hover:text-ink hover:decoration-ink"
          >
            {UI_TEXT.placementSkip}
          </button>
        ) : null}
      </article>
    </section>
  );
}

/** The phone's compact quick-start, above the fold: what is up next and one button. */
export function UpNextCard({ next, fresh, firstWord, quiet, onPlacement }: { next: LessonId | null; fresh: boolean; firstWord: boolean; quiet: boolean; onPlacement: () => void }) {
  const lesson = next ? LESSONS.find((l) => l.id === next) ?? null : null;
  if (!lesson || firstWord) return <FocalCard next={next} fresh={fresh} firstWord={firstWord} quiet={quiet} onPlacement={onPlacement} className="glass shadow-[var(--spec)]" />;
  const label =
    lesson.kind === "passage" ? WORKSPACE_UI.readStory : fillTemplate(fresh ? WORKSPACE_UI.startLesson : MASTERY_UI.continueLesson, { lesson: lessonLabel(lesson.id) });
  return (
    <section aria-label="Next step" className="glass flex flex-col gap-2.5 rounded-2xl p-4" data-qa="quick-start">
      <p className="text-[12.5px] leading-snug font-semibold text-mut">
        {fillTemplate(WORKSPACE_UI.upNextMeta, {
          lesson: lessonLabel(lesson.id),
          title: lesson.title,
          min: String(lesson.approxMinutes[0]),
          max: String(lesson.approxMinutes[1]),
        })}
      </p>
      <CeramicButton href={`/learn/${lesson.id}`} variant={quiet ? "neutral" : "learn"} size="lg" fullWidth data-qa="journey-continue" data-emphasis={quiet ? "secondary" : "primary"}>
        {label}
        <CustomGlyph name="arrowRight" size={18} />
      </CeramicButton>
    </section>
  );
}
