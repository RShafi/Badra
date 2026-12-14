"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useId, useMemo, useState, type ReactNode } from "react";
import { ArabicText, CeramicButton, CustomGlyph } from "@/components/ceramic";
import { catmullRom, legEnd, measure, subPath, type Pt } from "@/components/observatory/arc";
import { ArmillaryBadge, EclipseArmillary, MagnitudeNode, QuietNode, Reticle, splinePath, useRipple } from "@/components/observatory/Celestial";
import { AudioWave } from "@/components/ui/AudioWave";
import { fillTemplate } from "@/data/copy";
import { letterByGlyph } from "@/data/entities/letters";
import { ROOT_ENTITIES } from "@/data/entities/roots";
import { LESSONS, LESSONS_BY_ID, lessonLabel, rootHomeWords, type LessonNode } from "@/data/mvpCurriculum";
import { ROOTS } from "@/data/mvpLexicon";
import { MASTERY_UI, WORKSPACE_UI } from "@/data/promptTemplates";
import type { LessonId, RootId } from "@/data/types";
import type { LessonAccess } from "@/engine/devAccess";
import { lessonPracticeRoots } from "@/engine/rootMastery";
import { useElementSize } from "@/hooks/useElementSize";
import { useTapAudio } from "@/hooks/useTapAudio";
import { cn } from "@/lib/cn";
import { IGNITION, SPRING, TAP_SCALE } from "@/lib/motion";
import { UI_TEXT } from "@/lib/uiLabels";
import { DRAW_ON, FocusIn, IgniteArmillary, IgniteStar, useIgnition } from "./Ignition";
import { CAP_CAPTION, constellationLayout, LABEL, LABEL_W, mobileArcPoints, NODE_R, TEASER_CAPTION, type StageLayout, type StageNode } from "./constellationLayout";

/**
 * The Constellation: the Journey drawn as a star chart. Finished lessons are gold magnitude nodes on a gold
 * path, the lesson up next is a breathing reticle (the path fades from gold to ink into it), each chapter's
 * mini-passage is an Eclipse Armillary, and a dotted teaser continues the same arc toward the chapter after.
 * The desktop chart is laid out in the stage's own pixels (`constellationLayout`), so labels keep one size and
 * one offset at every width; the phone draws a gentle bow with one label column.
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

/** A node's drawn radius on the desktop chart. */
const nodeR = (s: LessonAccess) => (s === "done" ? NODE_R.done : s === "next" ? NODE_R.next : NODE_R.quiet);

/** Open lessons with a root show its chip under their label; locked ones show the lesson number only. */
const showsChip = (lesson: LessonNode, s: LessonAccess) => s !== "locked" && lessonRoot(lesson) !== null;

const stageNode = (lesson: LessonNode, s: LessonAccess): StageNode => ({
  r: nodeR(s),
  labelH: LABEL.id + (showsChip(lesson, s) ? LABEL.chip : 0),
  idW: s === "next" ? LABEL_W.next : LABEL_W.id,
});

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

/** The node kind for a lesson's state: gold magnitude, the reticle, or a quiet dot. */
function LessonDot({ s, x, y, r }: { s: LessonAccess; x: number; y: number; r?: number }) {
  return s === "done" ? <MagnitudeNode x={x} y={y} /> : s === "next" ? <Reticle x={x} y={y} r={r} /> : <QuietNode x={x} y={y} />;
}

/** A lesson's node, igniting (`lit`) or breathing into focus (`focus`) during the post-lesson ignition. */
function ChartDot({ s, x, y, r, lit, focus }: { s: LessonAccess; x: number; y: number; r?: number; lit: boolean; focus: boolean }) {
  if (lit) return <IgniteStar x={x} y={y} r={r} />;
  if (focus)
    return (
      <FocusIn>
        <LessonDot s={s} x={x} y={y} r={r} />
      </FocusIn>
    );
  return <LessonDot s={s} x={x} y={y} r={r} />;
}

/** One node's hit target (44px, 64px for Up next and the mini-passage), with a glass tooltip naming the lesson. */
function NodeLink({ lesson, s, x, y, big }: { lesson: LessonNode; s: LessonAccess; x: number; y: number; big?: boolean }) {
  const label = fillTemplate(WORKSPACE_UI.nodeLabel, { lesson: lessonLabel(lesson.id), title: lesson.title });
  const cls = cn(
    "group absolute z-[1] -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
    big ? "h-16 w-16" : "h-11 w-11",
  );
  const style = { left: x, top: y };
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

/** A lesson's label: its number (and "Up next") over its root chip, always centred one fixed gap below the node. */
function NodeLabel({ lesson, s, x, y }: { lesson: LessonNode; s: LessonAccess; x: number; y: number }) {
  const root = lessonRoot(lesson);
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute flex -translate-x-1/2 flex-col items-center gap-1 text-[12.5px] leading-[18px] font-bold whitespace-nowrap", s === "next" ? "text-ink" : "text-mut")}
      style={{ left: x, top: y + nodeR(s) + LABEL.gap }}
      data-qa="node-label"
    >
      <span>
        {lessonLabel(lesson.id)}
        {s === "next" ? ` · ${WORKSPACE_UI.upNext}` : null}
      </span>
      {root && showsChip(lesson, s) ? <RootChip rootId={root} size="sm" className="px-2 py-1" /> : null}
    </div>
  );
}

/** The next chapter's caption: its title and when it opens. */
function TeaserText({ chapter }: { chapter: number }) {
  const hasNext = CHAPTER_IDS.includes(chapter + 1);
  return (
    <>
      <span className="text-ink">{fillTemplate(WORKSPACE_UI.chapterNextTitle, { n: String(chapter + 1) })}</span>
      <span className="font-semibold text-mut">{hasNext ? fillTemplate(WORKSPACE_UI.chapterLocked, { prev: String(chapter) }) : WORKSPACE_UI.chapterStillWriting}</span>
    </>
  );
}

const clampN = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/**
 * The hairline from Up next to the docked focal card: straight down from under its label when the card is
 * below it, otherwise down and then left into the card's right edge (it never crosses a node or label).
 */
function hairline(p: Pt, below: number, card: { w: number; h: number }, cardTop: number, H: number): string {
  const [x] = p;
  const sy = Math.round(p[1] + below + 8);
  if (x < card.w - 24) return `M${x},${sy} L${x},${Math.round(cardTop - 6)}`;
  const ey = Math.round(clampN(sy + 36, cardTop + 28, H - 28));
  const ex = card.w + 6;
  const bend = Math.min(36, Math.max(0, x - ex), Math.max(0, ey - sy));
  return `M${x},${sy} L${x},${ey - bend} Q${x},${ey} ${x - bend},${ey} L${ex},${ey}`;
}

/**
 * The current chapter as a star chart (desktop): one sweeping arc in the stage's own pixels (see
 * `constellationLayout`), its legs, the light pulse, the nodes and their labels, the Eclipse Armillary, the
 * dotted teaser on the same tangent, and the hairline to the docked focal card.
 */
function ChapterChart({ chapter, status, layout, card }: { chapter: number; status: Status; layout: StageLayout; card: { w: number; h: number } | null }) {
  const gradId = useId().replace(/:/g, "");
  const all = chapterLessons(chapter);
  const lessons = all.filter((l) => l.kind !== "passage");
  const capstone = all.find((l) => l.kind === "passage") ?? null;
  const { path, stops, points, cap, teaser, capStop, width: W, height: H, cardTop } = layout;
  const seqLessons = capstone ? [...lessons, capstone] : lessons;
  const seq = seqLessons.map((l) => status(l.id));
  const pts = capstone ? [...points, cap] : points;
  const legs: Leg[] = pts.slice(0, -1).map((from, i) => ({ d: subPath(path, stops[i], stops[i + 1]), a: seq[i], b: seq[i + 1], from, to: pts[i + 1] }));
  const g = glintEnd(seq);
  const isCap = (i: number) => capstone !== null && i === lessons.length;
  const glint = g > 0 ? subPath(path, 0, stops[g] - (isCap(g) ? NODE_R.cap : NODE_R.next) - 2) : null;
  const ri = seq.indexOf("next");
  const line =
    card && ri >= 0 ? hairline(pts[ri], isCap(ri) ? NODE_R.cap : nodeR("next") + LABEL.gap + stageNode(seqLessons[ri], "next").labelH, card, cardTop, H) : null;
  const capState = capstone ? status(capstone.id) : "locked";
  // Post-lesson ignition: the finished node lights up, its outgoing leg draws on, and Up next breathes in.
  const ignition = useIgnition();
  const lit = ignition ? seqLessons.findIndex((l) => l.id === ignition.lessonId && status(l.id) === "done") : -1;

  return (
    <div className="absolute inset-0" data-qa="chapter-chart" data-chapter={chapter} data-igniting={ignition ? ignition.lessonId : undefined}>
      <svg key={ignition?.key} width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 overflow-visible" aria-hidden>
        <Legs legs={legs} gradId={gradId} draw={lit} />
        {glint && !ignition ? <Glint d={glint} /> : null}
        <path d={subPath(path, capStop + NODE_R.cap + 4, path.total - 8)} fill="none" stroke="var(--ink)" strokeOpacity=".22" strokeWidth="1" strokeDasharray="1 6" data-qa="teaser-path" />
        <circle cx={teaser[0]} cy={teaser[1]} r={6} fill="none" stroke="var(--faint)" strokeDasharray="1.5 2.5" />
        {line ? <path d={line} fill="none" stroke="var(--ink)" strokeOpacity=".2" strokeWidth="1" data-qa="focal-hairline" /> : null}
        {lessons.map((l, i) => (
          <g key={l.id} data-node={l.id}>
            <ChartDot s={seq[i]} x={points[i][0]} y={points[i][1]} lit={i === lit} focus={ignition !== null && seq[i] === "next"} />
          </g>
        ))}
        {capstone ? (
          <g data-node={capstone.id}>
            {lit === lessons.length ? (
              <IgniteArmillary x={cap[0]} y={cap[1]} />
            ) : ignition && capState === "next" ? (
              <FocusIn>
                <EclipseArmillary x={cap[0]} y={cap[1]} state="open" />
              </FocusIn>
            ) : (
              <EclipseArmillary x={cap[0]} y={cap[1]} state={armillaryState(capState)} />
            )}
          </g>
        ) : null}
      </svg>

      {lessons.map((l, i) => (
        <NodeLabel key={l.id} lesson={l} s={seq[i]} x={points[i][0]} y={points[i][1]} />
      ))}
      {lessons.map((l, i) => (
        <NodeLink key={l.id} lesson={l} s={seq[i]} x={points[i][0]} y={points[i][1]} big={seq[i] === "next"} />
      ))}
      {capstone ? (
        <>
          <NodeLink lesson={capstone} s={capState} x={cap[0]} y={cap[1]} big />
          <div
            aria-hidden
            className="pointer-events-none absolute flex flex-col gap-0.5 text-[12.5px] leading-[18px] font-bold whitespace-nowrap text-ink"
            style={{ left: cap[0] + CAP_CAPTION.dx, top: cap[1] - CAP_CAPTION.h + 6 }}
            data-qa="cap-label"
          >
            <span>{fillTemplate(WORKSPACE_UI.nodeLabel, { lesson: lessonLabel(capstone.id), title: capstone.title })}</span>
            <span className="font-semibold text-mut">{nodeSub(capstone, capState)}</span>
          </div>
        </>
      ) : null}
      <div
        aria-hidden
        className="pointer-events-none absolute right-0 flex flex-col items-end gap-0.5 text-right text-[12.5px] leading-[18px] font-bold whitespace-nowrap text-mut"
        style={{ top: teaser[1] + TEASER_CAPTION.dy }}
        data-qa="hint-label"
      >
        <TeaserText chapter={chapter} />
      </div>
    </div>
  );
}

/**
 * The desktop stage under the readout: the chapter title, the sweeping chart across the full width, and the
 * focal card docked bottom-left (joined to Up next by a hairline). The chart is laid out around the card, and
 * the stage grows rather than let anything overlap. Narrow stages put the card below the chart instead.
 */
export function ChapterStage({ chapter, status, head, card }: { chapter: number; status: Status; head: ReactNode; card: ReactNode }) {
  const [regionRef, region] = useElementSize<HTMLDivElement>();
  const [cardRef, cardBox] = useElementSize<HTMLDivElement>();
  const docked = region.width >= 680;
  const lessons = chapterLessons(chapter).filter((l) => l.kind !== "passage");
  const nodeKey = lessons.map((l) => status(l.id)).join(",");
  const cardFit = docked && cardBox.height > 0 ? { w: cardBox.width, h: cardBox.height } : null;
  const ready = region.width > 0 && (!docked || cardFit !== null);
  const layout = useMemo(
    () =>
      ready
        ? constellationLayout({
            width: region.width,
            height: docked ? region.height : 0,
            card: cardFit,
            nodes: lessons.map((l) => stageNode(l, status(l.id))),
          })
        : null,
    // `nodeKey` stands in for `lessons` and `status`: the layout only depends on each lesson's state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ready, region.width, region.height, docked, cardFit?.w, cardFit?.h, nodeKey, chapter],
  );

  return (
    <>
      <div ref={regionRef} className="relative min-w-0 flex-1" style={{ minHeight: layout?.minHeight ?? 360 }} data-qa="chapter-stage" data-docked={docked ? "1" : undefined}>
        <div className="absolute top-0 left-0">{head}</div>
        {layout ? <ChapterChart chapter={chapter} status={status} layout={layout} card={cardFit} /> : null}
        {docked ? (
          <div ref={cardRef} className="absolute bottom-0 left-0 z-[2] w-[min(400px,50%)]">
            {card}
          </div>
        ) : null}
      </div>
      {docked ? null : card}
    </>
  );
}

/** The phone's label column: every label starts here, to the right of the bow. */
const ARC_LABEL_X = 112;

/** The current chapter as a gentle vertical bow for a phone: nodes down the left, one label column to the right. */
export function ChapterArc({ chapter, status }: { chapter: number; status: Status }) {
  const gradId = useId().replace(/:/g, "");
  const all = chapterLessons(chapter);
  const pts = mobileArcPoints(all.map((l) => (l.kind === "passage" ? "passage" : "lesson")));
  const teaser = pts[all.length];
  const path = measure(catmullRom(pts));
  const ends = path.cubics.map((_, i) => legEnd(path, i));
  const starts = [0, ...ends];
  const seq = all.map((l) => status(l.id));
  const radius = (i: number) => (all[i].kind === "passage" ? NODE_R.cap : seq[i] === "next" ? 26 : seq[i] === "done" ? NODE_R.done : NODE_R.quiet);
  const legs: Leg[] = all.slice(0, -1).map((_, i) => ({ d: subPath(path, starts[i], ends[i]), a: seq[i], b: seq[i + 1], from: pts[i], to: pts[i + 1] }));
  const g = glintEnd(seq);
  const glint = g > 0 ? subPath(path, 0, starts[g] - radius(g) - 2) : null;
  const height = teaser[1] + 56;
  const ignition = useIgnition();
  const lit = ignition ? all.findIndex((l) => l.id === ignition.lessonId && status(l.id) === "done") : -1;
  return (
    <div className="relative" style={{ height }} data-qa="chapter-arc" data-chapter={chapter} data-igniting={ignition ? ignition.lessonId : undefined}>
      <svg key={ignition?.key} width="120" height={height} className="absolute top-0 left-0 overflow-visible" aria-hidden>
        <Legs legs={legs} gradId={gradId} draw={lit} />
        {glint && !ignition ? <Glint d={glint} /> : null}
        <path d={subPath(path, starts[all.length - 1] + radius(all.length - 1) + 4, path.total - 8)} fill="none" stroke="var(--ink)" strokeOpacity=".22" strokeDasharray="1 6" />
        <circle cx={teaser[0]} cy={teaser[1]} r={6} fill="none" stroke="var(--faint)" strokeDasharray="1.5 2.5" />
        {all.map((l, i) => {
          const [x, y] = pts[i];
          const focus = ignition !== null && seq[i] === "next";
          return (
            <g key={l.id} data-node={l.id}>
              {l.kind !== "passage" ? (
                <ChartDot s={seq[i]} x={x} y={y} r={26} lit={i === lit} focus={focus} />
              ) : i === lit ? (
                <IgniteArmillary x={x} y={y} />
              ) : focus ? (
                <FocusIn>
                  <EclipseArmillary x={x} y={y} state="open" />
                </FocusIn>
              ) : (
                <EclipseArmillary x={x} y={y} state={armillaryState(seq[i])} />
              )}
            </g>
          );
        })}
      </svg>
      {all.map((l, i) => {
        const s = seq[i];
        const y = pts[i][1];
        const root = lessonRoot(l);
        const body = (
          <>
            <b className={cn("text-[14px] leading-snug", s === "locked" ? "text-mut" : "text-ink")}>
              {fillTemplate(WORKSPACE_UI.nodeLabel, { lesson: lessonLabel(l.id), title: l.title })}
            </b>
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-[12.5px] text-mut">{nodeSub(l, s)}</span>
              {root && showsChip(l, s) && l.kind !== "passage" ? <RootChip rootId={root} size="sm" className="px-2 py-1" /> : null}
            </span>
          </>
        );
        const cls = "absolute right-0 flex min-h-11 flex-col items-start justify-center gap-1 rounded-xl text-left";
        const style = { left: ARC_LABEL_X, top: y - 24 };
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
      <div className="absolute flex flex-col text-[12.5px] font-bold" style={{ left: ARC_LABEL_X, top: teaser[1] - 18 }}>
        <TeaserText chapter={chapter} />
      </div>
    </div>
  );
}

/**
 * A finished chapter folded into a compact gold cluster: its lessons as small magnitude nodes on a gold path,
 * the chips of the roots it grew (a capstone's review of older roots stays with their own chapter, so the chips
 * fit one row), and a "View 4 lessons" drawer that opens in place (it pushes what follows; nothing overlaps).
 */
export function ChapterCluster({ chapter, status, className }: { chapter: number; status: Status; className?: string }) {
  const [open, setOpen] = useState(false);
  const lessons = chapterLessons(chapter);
  const practiced = [...new Set(lessons.flatMap((l) => lessonPracticeRoots(l.id)))];
  const grown = practiced.filter((r) => LESSONS_BY_ID[rootHomeWords(r)[0].lessonId].chapter === chapter);
  const roots = grown.length > 0 ? grown : practiced;
  const pts: Pt[] = lessons.map((_, i) => [8 + i * 22, i % 2 === 0 ? 26 : 12]);
  // A chapter just closed by its capstone ignites here (the chart has already moved on to the next chapter):
  // its gold path draws on and the capstone's star lights up at the end.
  const ignition = useIgnition();
  const lit = ignition ? lessons.findIndex((l) => l.id === ignition.lessonId) : -1;
  return (
    <div className={cn("flex flex-col gap-2 lg-short:gap-1.5", className)} data-chapter={chapter} data-state="complete" data-qa="chapter-summary" data-igniting={lit >= 0 ? ignition!.lessonId : undefined}>
      <div className="flex items-center gap-3">
        <svg key={lit >= 0 ? ignition!.key : undefined} width={pts[pts.length - 1][0] + 10} height="38" aria-hidden className="shrink-0 overflow-visible lg-short:h-8">
          {lit >= 0 ? (
            <motion.path d={splinePath(pts)} fill="none" stroke="var(--gold)" strokeOpacity={0.55} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: IGNITION.delay, duration: IGNITION.draw, ease: "easeOut" }} data-qa="ignite-leg" />
          ) : (
            <path d={splinePath(pts)} fill="none" stroke="var(--gold)" strokeOpacity=".55" />
          )}
          {pts.map(([x, y], i) =>
            i === lit ? (
              <g key={i} data-node={lessons[i].id}>
                <IgniteStar x={x} y={y} r={11} k={0.42} />
              </g>
            ) : (
              <g key={i} data-node={lessons[i].id}>
                <MagnitudeNode x={x} y={y} k={0.42} />
              </g>
            ),
          )}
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
        "relative flex min-h-[58px] min-w-0 items-center gap-2 overflow-hidden rounded-xl border bg-well py-0.5 pr-2.5 pl-2 text-left transition-colors lg-short:min-h-12",
        on ? "border-ink" : "border-line hover:border-line2",
      )}
      data-qa="letter-chip"
    >
      <ArabicText className="min-w-[22px] text-center text-[28px] leading-[1.6] text-ink lg-short:text-[24px]">{letter.glyph}</ArabicText>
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
  const frame = "raise flex flex-col gap-3.5 rounded-2xl px-5 pt-[18px] pb-5 lg-short:gap-2 lg-short:pt-3 lg-short:pb-4";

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
      <article className="flex flex-col gap-3.5 lg-short:gap-2" data-qa="journey-focus" data-lesson={lesson.id}>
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
                <span className="col-span-2 flex min-h-[58px] items-center justify-center rounded-xl border border-line bg-gold-tint px-3 sm:ml-auto sm:w-[128px] lg-short:min-h-12">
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
          className="self-stretch sm:self-start lg-short:min-h-11"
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
