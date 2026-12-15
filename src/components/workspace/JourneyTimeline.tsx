"use client";

import { LayoutGroup, motion } from "framer-motion";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ArabicText, CustomGlyph } from "@/components/ceramic";
import { catmullRom, legEnd, measure, subPath, type Pt } from "@/components/observatory/arc";
import { EclipseArmillary, MagnitudeNode, QuietNode, Reticle } from "@/components/observatory/Celestial";
import { fillTemplate } from "@/data/copy";
import { ROOT_ENTITIES } from "@/data/entities/roots";
import { CHAPTER_TITLES, NODE_LABELS } from "@/data/journeyLabels";
import { LESSONS, lessonLabel, type LessonNode } from "@/data/mvpCurriculum";
import { ROOTS } from "@/data/mvpLexicon";
import { WORKSPACE_UI } from "@/data/promptTemplates";
import type { LessonId, RootId } from "@/data/types";
import type { LessonAccess } from "@/engine/devAccess";
import { lessonPracticeRoots } from "@/engine/rootMastery";
import { useElementSize } from "@/hooks/useElementSize";
import { cn } from "@/lib/cn";
import { SPRING } from "@/lib/motion";
import { DRAW_ON, FocusIn, IgniteArmillary, IgniteStar, useIgnition } from "./Ignition";
import { mobileArcPoints, NODE_R, skyLayout, type LabelBox, type Size, type SkyLayout } from "./constellationLayout";

/**
 * The Constellation: the Journey drawn as a star chart, one chapter at a time. Finished lessons are gold
 * magnitude stars on a gold path, the lesson up next is a breathing reticle (the path fades from gold to ink
 * into it), and each chapter ends in its mini-passage's Eclipse Armillary. A horizontal chapter switcher above
 * the sky picks which chapter is on stage; every star on it can be tapped to show that lesson in the dock.
 * Labels float on the sky with no box: the lesson number and a short name, then its new letters or a status.
 */

export type Status = (id: LessonId) => LessonAccess;

/** Root letters joined as the app writes them in lists (vetted letters, e.g. ك-ت-ب). */
export const rootLetters = (rootId: RootId) => ROOTS[rootId].letters.join("-");

/** One root on its own, spaced like the Root Codex plate (ج · ل · س). */
export const rootSpaced = (rootId: RootId) => ROOTS[rootId].letters.join(" · ");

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
/** The chapter after the last one written: the switcher's quiet "Soon" pill. */
export const TEASER_CHAPTER = CHAPTER_IDS[CHAPTER_IDS.length - 1] + 1;

/** The chapter the learner is in: the first one not finished yet (or the last one once everything is done). */
export function currentChapter(status: Status): number {
  return CHAPTER_IDS.find((c) => chapterLessons(c).some((l) => status(l.id) !== "done")) ?? CHAPTER_IDS[CHAPTER_IDS.length - 1];
}

export type ChapterState = "done" | "active" | "open" | "locked";

export function chapterState(chapter: number, status: Status, current: number): ChapterState {
  const seq = chapterLessons(chapter).map((l) => status(l.id));
  if (seq.every((s) => s === "done")) return "done";
  if (chapter === current) return "active";
  return seq.every((s) => s === "locked") ? "locked" : "open";
}

const chapterCounts = (chapter: number, status: Status) => {
  const lessons = chapterLessons(chapter);
  return { done: lessons.filter((l) => status(l.id) === "done").length, total: lessons.length };
};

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

/* ---------- Chapter switcher ---------- */

/**
 * One horizontal strip of chapter pills: finished chapters with a gold check, the chapter in progress with its
 * count, chapters not open yet, and a quiet "Soon" pill for the chapter still being written. The pill on stage
 * carries the sliding indicator. Scrolls sideways with soft edge fades once the pills outgrow the strip.
 */
export function ChapterSwitcher({ view, current, status, onView }: { view: number; current: number; status: Status; onView: (chapter: number) => void }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const measureEdges = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const next = { left: el.scrollLeft > 2, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 };
    setEdges((e) => (e.left === next.left && e.right === next.right ? e : next));
  }, []);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(measureEdges);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measureEdges]);

  // Keep the pill on stage in view (sideways only, so the page itself never scrolls).
  useEffect(() => {
    const el = scroller.current;
    const pill = el?.querySelector<HTMLElement>(`[data-chapter="${view}"]`);
    if (!el || !pill) return;
    const pad = 24;
    if (pill.offsetLeft - pad < el.scrollLeft) el.scrollLeft = pill.offsetLeft - pad;
    else if (pill.offsetLeft + pill.offsetWidth + pad > el.scrollLeft + el.clientWidth) el.scrollLeft = pill.offsetLeft + pill.offsetWidth + pad - el.clientWidth;
  }, [view]);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, chapter: number) => {
    const i = CHAPTER_IDS.indexOf(chapter);
    const to = e.key === "ArrowRight" ? CHAPTER_IDS[i + 1] : e.key === "ArrowLeft" ? CHAPTER_IDS[i - 1] : e.key === "Home" ? CHAPTER_IDS[0] : e.key === "End" ? CHAPTER_IDS[CHAPTER_IDS.length - 1] : undefined;
    if (to === undefined) return;
    e.preventDefault();
    onView(to);
    scroller.current?.querySelector<HTMLElement>(`[data-chapter="${to}"]`)?.focus();
  };

  const fade = edges.left || edges.right ? `linear-gradient(to right, transparent 0, #000 ${edges.left ? 28 : 0}px, #000 calc(100% - ${edges.right ? 28 : 0}px), transparent 100%)` : undefined;

  return (
    <LayoutGroup id="chapter-switcher">
      <div
        ref={scroller}
        role="tablist"
        aria-label={WORKSPACE_UI.chaptersLabel}
        onScroll={measureEdges}
        className="-mx-1 flex min-w-0 gap-2 overflow-x-auto px-1 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={fade ? { maskImage: fade, WebkitMaskImage: fade } : undefined}
        data-qa="chapter-switcher"
      >
        {CHAPTER_IDS.map((c) => {
          const state = chapterState(c, status, current);
          const { done, total } = chapterCounts(c, status);
          const on = c === view;
          const aria =
            state === "done"
              ? fillTemplate(WORKSPACE_UI.chapterPillDoneAria, { n: String(c) })
              : state === "locked"
                ? fillTemplate(WORKSPACE_UI.chapterPillLockedAria, { n: String(c), prev: String(c - 1) })
                : fillTemplate(WORKSPACE_UI.chapterPillProgressAria, { n: String(c), done: String(done), total: String(total) });
          return (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls="journey-chapter-panel"
              aria-label={aria}
              tabIndex={on ? 0 : -1}
              onClick={() => onView(c)}
              onKeyDown={(e) => onKey(e, c)}
              className={cn(
                "relative inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-[13px] font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                on ? "border-line2 text-ink" : state === "locked" ? "border-line text-faint hover:text-mut" : "border-line text-mut hover:border-line2 hover:text-ink",
              )}
              data-chapter={c}
              data-state={state}
              data-qa="chapter-pill"
            >
              {on ? <motion.span layoutId="chapter-pill-indicator" transition={SPRING} aria-hidden className="absolute inset-0 rounded-full bg-[var(--ind)] shadow-[var(--ind-sh)]" /> : null}
              <span className="relative flex items-center gap-1.5">
                {state === "done" ? <CustomGlyph name="check" size={14} className="text-gold" /> : null}
                {state === "active" ? <i aria-hidden className="block h-1.5 w-1.5 rounded-full bg-ink" /> : null}
                {state === "locked" ? <CustomGlyph name="lock" size={13} /> : null}
                <span>{fillTemplate(WORKSPACE_UI.chapterPill, { n: String(c) })}</span>
                {state === "active" || state === "open" ? (
                  <span className="font-semibold text-mut tabular-nums">· {fillTemplate(WORKSPACE_UI.chapterPillProgress, { done: String(done), total: String(total) })}</span>
                ) : null}
              </span>
            </button>
          );
        })}
        <span
          className="inline-flex h-9 shrink-0 cursor-default items-center rounded-full border border-line px-3.5 text-[13px] font-bold whitespace-nowrap text-faint"
          aria-label={fillTemplate(WORKSPACE_UI.chapterSoonAria, { n: String(TEASER_CHAPTER) })}
          data-chapter={TEASER_CHAPTER}
          data-state="soon"
          data-qa="chapter-pill"
        >
          {fillTemplate(WORKSPACE_UI.chapterPill, { n: String(TEASER_CHAPTER) })}
          <span className="ml-1 font-semibold">· {WORKSPACE_UI.chapterSoon}</span>
        </span>
      </div>
    </LayoutGroup>
  );
}

/** The line above the arc: `Chapter 3 · Movement & Places` and how far along it is. */
export function ChapterTitle({ chapter, status, current }: { chapter: number; status: Status; current: number }) {
  const state = chapterState(chapter, status, current);
  const { done, total } = chapterCounts(chapter, status);
  const progress =
    state === "done"
      ? fillTemplate(WORKSPACE_UI.chapterDoneCount, { total: String(total) })
      : state === "locked"
        ? fillTemplate(WORKSPACE_UI.chapterLocked, { prev: String(chapter - 1) })
        : fillTemplate(WORKSPACE_UI.chapterFinishedCount, { done: String(done), total: String(total) });
  return (
    <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5" data-qa="chapter-title">
      <h2 className="text-[15px] font-bold text-ink">{fillTemplate(WORKSPACE_UI.chapterSubtitle, { n: String(chapter), title: CHAPTER_TITLES[chapter] ?? "" })}</h2>
      <span className="text-[13px] font-semibold text-mut tabular-nums">{progress}</span>
    </div>
  );
}

/* ---------- Stars, legs and labels ---------- */

/** A node's drawn radius on the desktop chart. */
const nodeR = (lesson: LessonNode, s: LessonAccess) => (lesson.kind === "passage" ? NODE_R.cap : s === "done" ? NODE_R.done : s === "next" ? NODE_R.next : NODE_R.quiet);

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

const armillaryState = (s: LessonAccess) => (s === "done" ? "done" : s === "locked" ? "locked" : "open");

interface Leg {
  d: string;
  a: LessonAccess;
  b: LessonAccess;
  from: Pt;
  to: Pt;
}

/** The chart's legs: gold between finished lessons, gold into ink into the next lesson, dashed after. Leg `draw` draws on (ignition). */
function Legs({ legs, gradId, draw = -1 }: { legs: readonly Leg[]; gradId: string; draw?: number }) {
  return (
    <>
      {legs.map(({ d, a, b, from, to }, i) => {
        const kind = a === "done" && b === "done" ? "gold" : a === "done" && (b === "next" || b === "dev") ? "handoff" : "dashed";
        const stroke =
          kind === "gold"
            ? { stroke: "var(--gold)", strokeOpacity: 0.55, strokeWidth: 1.3 }
            : kind === "handoff"
              ? { stroke: `url(#${gradId}-${i})`, strokeWidth: 1.3 }
              : { stroke: "var(--ink)", strokeOpacity: 0.3, strokeWidth: 1.2, strokeDasharray: "3 5" };
        return (
          <g key={i} data-leg={kind}>
            {kind === "handoff" ? (
              <defs>
                <linearGradient id={`${gradId}-${i}`} gradientUnits="userSpaceOnUse" x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]}>
                  <stop offset="0" stopColor="var(--gold)" stopOpacity=".55" />
                  <stop offset="1" stopColor="var(--ink)" stopOpacity=".45" />
                </linearGradient>
              </defs>
            ) : null}
            {i === draw && kind !== "dashed" ? <motion.path d={d} fill="none" {...stroke} {...DRAW_ON} data-qa="ignite-leg" /> : <path d={d} fill="none" {...stroke} />}
          </g>
        );
      })}
    </>
  );
}

/** The light pulse: a soft gold glint that glides the finished path into Up next every 5.5s (hidden under reduced motion). */
function Glint({ d }: { d: string }) {
  return (
    <g className="glint" aria-hidden data-qa="glint">
      <path d={d} pathLength={1} fill="none" stroke="var(--gold)" strokeWidth="6" strokeOpacity=".22" strokeLinecap="round" />
      <path d={d} pathLength={1} fill="none" stroke="var(--gold)" strokeWidth="1.8" strokeLinecap="round" />
    </g>
  );
}

/** The index of the lesson up next, if everything before it is finished (the stretch the glint travels). */
function glintEnd(seq: readonly LessonAccess[]): number {
  const i = seq.indexOf("next");
  return i >= 1 && seq.slice(0, i).every((s) => s === "done") ? i : -1;
}

/** A star (or the capstone's armillary), igniting (`lit`) or breathing into focus (`focus`) during the post-lesson ignition. */
function Star({ lesson, s, x, y, r, lit, focus }: { lesson: LessonNode; s: LessonAccess; x: number; y: number; r?: number; lit: boolean; focus: boolean }) {
  if (lesson.kind === "passage") {
    if (lit) return <IgniteArmillary x={x} y={y} />;
    if (focus)
      return (
        <FocusIn>
          <EclipseArmillary x={x} y={y} state="open" />
        </FocusIn>
      );
    return <EclipseArmillary x={x} y={y} state={armillaryState(s)} />;
  }
  if (lit) return <IgniteStar x={x} y={y} r={r} />;
  const dot = s === "done" ? <MagnitudeNode x={x} y={y} /> : s === "next" ? <Reticle x={x} y={y} r={r} /> : <QuietNode x={x} y={y} />;
  return focus ? <FocusIn>{dot}</FocusIn> : dot;
}

/** A label's second line: the lesson's new letters (shape-only, neutral ink), "Story", or a short status. */
function LabelDetail({ lesson, s }: { lesson: LessonNode; s: LessonAccess }) {
  const letters = lesson.focusLetters ?? [];
  const status = s === "done" ? WORKSPACE_UI.lessonFinished : s === "dev" ? WORKSPACE_UI.preview : WORKSPACE_UI.nodeLockedShort;
  const lead = lesson.kind === "passage" ? <span>{WORKSPACE_UI.story}</span> : letters.length > 0 ? <ArabicText className="text-[15px] text-mut">{letters.join(" ")}</ArabicText> : null;
  return (
    <span className="flex items-center gap-1.5 text-[12px] leading-[18px] font-semibold text-mut">
      {lead}
      {s === "next" ? (
        <>
          {lead ? <span aria-hidden>·</span> : null}
          <span className="font-bold text-ink">{WORKSPACE_UI.upNext}</span>
        </>
      ) : lead ? null : (
        <span>{status}</span>
      )}
    </span>
  );
}

/** A star's floating two-line label (no box): `3-3 · Gathering Hall`, then its letters or status. */
function NodeLabel({ lesson, s, box, measureRef }: { lesson: LessonNode; s: LessonAccess; box: LabelBox | null; measureRef?: (el: HTMLDivElement | null) => void }) {
  const align = box?.align ?? "center";
  return (
    <div
      ref={measureRef}
      aria-hidden
      className={cn(
        "pointer-events-none absolute top-0 left-0 flex flex-col gap-0.5 whitespace-nowrap",
        align === "center" ? "items-center text-center" : align === "left" ? "items-start text-left" : "items-end text-right",
      )}
      style={box ? { transform: `translate(${Math.round(box.x)}px, ${Math.round(box.y)}px)` } : { visibility: "hidden" }}
      data-qa="node-label"
      data-lesson={lesson.id}
    >
      <span className={cn("text-[12.5px] leading-[18px] font-bold", s === "locked" ? "text-mut" : "text-ink")}>
        {fillTemplate(WORKSPACE_UI.nodeLabel, { lesson: lessonLabel(lesson.id), title: NODE_LABELS[lesson.id] })}
      </span>
      <LabelDetail lesson={lesson} s={s} />
    </div>
  );
}

/** The chapter's lessons, their states and the ignition index (the lesson just finished, if it is on this chart). */
function useChart(chapter: number, status: Status) {
  const lessons = chapterLessons(chapter);
  const seq = lessons.map((l) => status(l.id));
  const ignition = useIgnition();
  const lit = ignition ? lessons.findIndex((l) => l.id === ignition.lessonId && status(l.id) === "done") : -1;
  return { lessons, seq, ignition, lit };
}

/**
 * One chapter across the open desktop sky: the arch, its legs and glint, the stars and armillary, a selection
 * ring on the star shown in the dock, the floating labels (measured, then placed by `skyLayout`), and a 44px hit
 * target per star (64px for Up next and the capstone). Tapping a star shows it in the dock; nothing navigates.
 */
export function ChapterSky({ chapter, status, selected, onSelect }: { chapter: number; status: Status; selected: LessonId | null; onSelect: (id: LessonId) => void }) {
  const gradId = useId().replace(/:/g, "");
  const [regionRef, region] = useElementSize<HTMLDivElement>();
  const { lessons, seq, ignition, lit } = useChart(chapter, status);
  const seqKey = seq.join(",");
  const labels = useLabelSizes(lessons.length, `${chapter}:${seqKey}`);
  const ready = region.width > 0 && region.height > 0 && labels.sizes !== null;
  const layout: SkyLayout | null = useMemo(
    () =>
      ready
        ? skyLayout({ width: region.width, height: region.height, top: 4, nodes: lessons.map((l, i) => ({ r: nodeR(l, seq[i]), label: labels.sizes![i] })) })
        : null,
    // `seqKey` and `labels.key` stand in for the lessons' states and label boxes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, region.width, region.height, chapter, seqKey, labels.key],
  );

  const legs: Leg[] = layout
    ? layout.points.slice(0, -1).map((from, i) => ({ d: subPath(layout.path, layout.stops[i], layout.stops[i + 1]), a: seq[i], b: seq[i + 1], from, to: layout.points[i + 1] }))
    : [];
  const g = glintEnd(seq);
  const glint = layout && g > 0 ? subPath(layout.path, 0, layout.stops[g] - nodeR(lessons[g], "next") - 2) : null;

  return (
    <div ref={regionRef} className="relative h-full min-h-0 w-full" data-qa="chapter-sky" data-chapter={chapter} data-igniting={ignition ? ignition.lessonId : undefined}>
      {layout ? (
        <svg key={ignition?.key} width={layout.width} height={layout.height} viewBox={`0 0 ${layout.width} ${layout.height}`} className="absolute inset-0 overflow-visible" aria-hidden>
          <Legs legs={legs} gradId={gradId} draw={lit} />
          {glint && !ignition ? <Glint d={glint} /> : null}
          {layout.tail ? <path d={layout.tail} fill="none" stroke="var(--ink)" strokeOpacity=".22" strokeWidth="1" strokeDasharray="1 6" data-qa="teaser-path" /> : null}
          {lessons.map((l, i) => {
            const [x, y] = layout.points[i];
            const ring = l.id === selected && seq[i] !== "next";
            return (
              <g key={l.id} data-node={l.id}>
                {ring ? <circle cx={x} cy={y} r={nodeR(l, seq[i]) + (l.kind === "passage" ? 9 : 7)} fill="none" stroke="var(--ink)" strokeOpacity=".5" strokeWidth="1.2" data-qa="selection-ring" /> : null}
                <Star lesson={l} s={seq[i]} x={x} y={y} lit={i === lit} focus={ignition !== null && seq[i] === "next"} />
              </g>
            );
          })}
        </svg>
      ) : null}
      {lessons.map((l, i) => (
        <NodeLabel key={l.id} lesson={l} s={seq[i]} box={layout?.labels[i] ?? null} measureRef={labels.ref(i)} />
      ))}
      {layout
        ? lessons.map((l, i) => {
            const [x, y] = layout.points[i];
            const big = l.kind === "passage" || seq[i] === "next";
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => onSelect(l.id)}
                aria-label={nodeAria(l, seq[i])}
                aria-pressed={l.id === selected}
                className={cn(
                  "absolute z-[1] -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                  big ? "h-16 w-16" : "h-11 w-11",
                  seq[i] === "locked" ? "cursor-default" : "cursor-pointer",
                )}
                style={{ left: x, top: y }}
                data-lesson={l.id}
                data-status={seq[i]}
                data-selected={l.id === selected ? "1" : undefined}
                data-qa="journey-node"
              />
            );
          })
        : null}
    </div>
  );
}

/**
 * Measures each label's box with a ResizeObserver (so a web font loading late re-lays the chart). Returns null
 * until every label has a size; `key` changes whenever a size does.
 */
function useLabelSizes(count: number, resetKey: string): { sizes: Size[] | null; key: string; ref: (i: number) => (el: HTMLDivElement | null) => void } {
  const els = useRef<(HTMLDivElement | null)[]>([]);
  const [sizes, setSizes] = useState<{ list: Size[]; reset: string } | null>(null);
  const read = useCallback(() => {
    const list = Array.from({ length: count }, (_, i) => {
      const el = els.current[i];
      return el ? { w: Math.ceil(el.offsetWidth), h: Math.ceil(el.offsetHeight) } : { w: 0, h: 0 };
    });
    if (list.some((s) => s.w === 0)) return;
    setSizes((prev) => (prev && prev.reset === resetKey && prev.list.every((s, i) => s.w === list[i].w && s.h === list[i].h) ? prev : { list, reset: resetKey }));
  }, [count, resetKey]);
  useLayoutEffect(() => {
    const ro = new ResizeObserver(read);
    els.current.slice(0, count).forEach((el) => el && ro.observe(el));
    read();
    return () => ro.disconnect();
  }, [count, read]);
  const refs = useMemo(() => Array.from({ length: count }, (_, i) => (el: HTMLDivElement | null) => void (els.current[i] = el)), [count]);
  const ref = useCallback((i: number) => refs[i], [refs]);
  if (!sizes || sizes.reset !== resetKey) return { sizes: null, key: "", ref };
  return { sizes: sizes.list, key: `${resetKey}|${sizes.list.map((s) => `${s.w}x${s.h}`).join(",")}`, ref };
}

/* ---------- Phone ---------- */

/** The phone's label column: every label starts here, to the right of the bow. */
const ARC_LABEL_X = 92;

/**
 * One chapter as a gentle vertical bow for a phone: stars down the left, one tappable row per lesson (its
 * floating two-line label, at least 56px tall). Tapping a row shows that lesson in the card below.
 */
export function ChapterArc({ chapter, status, selected, onSelect }: { chapter: number; status: Status; selected: LessonId | null; onSelect: (id: LessonId) => void }) {
  const gradId = useId().replace(/:/g, "");
  const { lessons, seq, ignition, lit } = useChart(chapter, status);
  const pts = mobileArcPoints(lessons.map((l) => (l.kind === "passage" ? "passage" : "lesson")));
  const path = measure(catmullRom(pts));
  const stops = pts.map((_, i) => (i === 0 ? 0 : legEnd(path, i - 1)));
  const radius = (i: number) => (lessons[i].kind === "passage" ? NODE_R.cap : seq[i] === "next" ? 24 : seq[i] === "done" ? NODE_R.done : NODE_R.quiet);
  const legs: Leg[] = pts.slice(0, -1).map((from, i) => ({ d: subPath(path, stops[i], stops[i + 1]), a: seq[i], b: seq[i + 1], from, to: pts[i + 1] }));
  const g = glintEnd(seq);
  const glint = g > 0 ? subPath(path, 0, stops[g] - radius(g) - 2) : null;
  const height = pts[pts.length - 1][1] + 40;
  return (
    <div className="relative" style={{ height }} data-qa="chapter-arc" data-chapter={chapter} data-igniting={ignition ? ignition.lessonId : undefined}>
      <svg key={ignition?.key} width="90" height={height} className="absolute top-0 left-0 overflow-visible" aria-hidden>
        <Legs legs={legs} gradId={gradId} draw={lit} />
        {glint && !ignition ? <Glint d={glint} /> : null}
        {lessons.map((l, i) => {
          const [x, y] = pts[i];
          const ring = l.id === selected && seq[i] !== "next";
          return (
            <g key={l.id} data-node={l.id}>
              {ring ? <circle cx={x} cy={y} r={radius(i) + (l.kind === "passage" ? 9 : 7)} fill="none" stroke="var(--ink)" strokeOpacity=".5" strokeWidth="1.2" data-qa="selection-ring" /> : null}
              <Star lesson={l} s={seq[i]} x={x} y={y} r={24} lit={i === lit} focus={ignition !== null && seq[i] === "next"} />
            </g>
          );
        })}
      </svg>
      {lessons.map((l, i) => {
        const s = seq[i];
        const on = l.id === selected;
        return (
          <button
            key={l.id}
            type="button"
            onClick={() => onSelect(l.id)}
            aria-label={nodeAria(l, s)}
            aria-pressed={on}
            className={cn(
              "absolute right-0 flex min-h-14 flex-col items-start justify-center gap-0.5 rounded-xl pr-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
              on ? "bg-hover" : "hover:bg-hover",
            )}
            style={{ left: 0, top: pts[i][1] - 28, paddingLeft: ARC_LABEL_X }}
            data-lesson={l.id}
            data-status={s}
            data-selected={on ? "1" : undefined}
            data-qa="journey-node"
          >
            <span className={cn("text-[14px] leading-snug font-bold", s === "locked" ? "text-mut" : "text-ink")} data-qa="node-label">
              {fillTemplate(WORKSPACE_UI.nodeLabel, { lesson: lessonLabel(l.id), title: NODE_LABELS[l.id] })}
            </span>
            <LabelDetail lesson={l} s={s} />
          </button>
        );
      })}
    </div>
  );
}
