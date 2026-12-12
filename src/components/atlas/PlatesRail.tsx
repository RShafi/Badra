"use client";

import { AnimatePresence, animate, motion, useMotionValue, useSpring, useTransform, type MotionStyle } from "framer-motion";
import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { ArabicText, CustomGlyph } from "@/components/ceramic";
import { useMotionAllowed } from "@/components/observatory/Celestial";
import { fillTemplate } from "@/data/copy";
import { lessonLabel } from "@/data/mvpCurriculum";
import { ATLAS_UI, PLATE_NAMES } from "@/data/promptTemplates";
import type { PlateId, PlateStatus } from "@/engine/plates";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { cn } from "@/lib/cn";
import { EASE_SETTLE, SHEET_SPRING } from "@/lib/motion";
import { EmblemArt } from "./PlateEmblem";
import { rootSpaced } from "./WordSky";

type PlateFilter = "all" | "earned" | "progress";
const FILTERS: ReadonlyArray<{ id: PlateFilter; label: string }> = [
  { id: "all", label: ATLAS_UI.filterAll },
  { id: "earned", label: ATLAS_UI.filterEarned },
  { id: "progress", label: ATLAS_UI.filterProgress },
];

const EARNED_LINE: Record<PlateId, string> = {
  firstLight: ATLAS_UI.firstLightLine,
  rootAwakened: ATLAS_UI.rootAwakenedLine,
  spacesPlaces: ATLAS_UI.spacesPlacesLine,
  chapterOneEclipse: ATLAS_UI.chapterOneEclipseLine,
  fixedStar: ATLAS_UI.fixedStarLine,
  personPattern: ATLAS_UI.personPatternLine,
  courtyardReader: ATLAS_UI.courtyardReaderLine,
  unassistedEye: ATLAS_UI.unassistedEyeLine,
};

/** What a plate counts, in plain words. */
const COUNT_LINE: Partial<Record<PlateId, string>> = {
  firstLight: ATLAS_UI.progressWords,
  rootAwakened: ATLAS_UI.progressWords,
  spacesPlaces: ATLAS_UI.progressRoots,
  fixedStar: ATLAS_UI.progressStars,
  personPattern: ATLAS_UI.progressRoots,
};

/** An in-progress plate's line: how far along it is and the lesson that moves it on (or what opens it). */
export function plateProgressLine(p: PlateStatus): string {
  if (p.id === "chapterOneEclipse" || p.id === "courtyardReader") return p.next ? fillTemplate(ATLAS_UI.opensIn, { lesson: lessonLabel(p.next) }) : EARNED_LINE[p.id];
  const count = COUNT_LINE[p.id];
  if (!count) return EARNED_LINE[p.id];
  const progress = fillTemplate(count, { done: String(p.done), total: String(p.total) });
  return p.next ? fillTemplate(ATLAS_UI.progressNext, { progress, lesson: lessonLabel(p.next) }) : progress;
}

/** The line a plate's sheet shows: why it was earned, or how far along it is. */
export const plateLine = (p: PlateStatus) => (p.earned ? EARNED_LINE[p.id] : plateProgressLine(p));

/** Root plates name their root, so the plate can show its letters. */
const showsRoot = (p: PlateStatus) => p.earned && p.rootId !== null && (p.id === "rootAwakened" || p.id === "fixedStar");

/**
 * The earned plate's surface: obsidian and warm gold on Eclipse Observatory, alabaster and gold on Daylight
 * Astrolabe, from the theme tokens alone (a raised card washed with gold at two corners and a gold hairline).
 */
const METAL: MotionStyle = {
  background:
    "linear-gradient(155deg, color-mix(in oklab, var(--gold) 13%, var(--raise)) 0%, var(--raise) 44%, var(--raise) 62%, color-mix(in oklab, var(--gold) 8%, var(--raise)) 100%)",
  borderColor: "color-mix(in oklab, var(--gold) 34%, transparent)",
  boxShadow: "inset 0 1px 0 color-mix(in oklab, var(--gold) 24%, transparent), var(--raise-sh)",
};

/**
 * Pointer-tracked tilt (±6°) and a diagonal specular sheen that glides with it. Mouse only on tiles (a touch
 * scrolls the gallery); the inspection sheet allows touch too. Nothing moves under reduced motion.
 */
function useTilt(allowTouch: boolean) {
  const moving = useMotionAllowed();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const glow = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 260, damping: 24 });
  const sy = useSpring(py, { stiffness: 260, damping: 24 });
  const sGlow = useSpring(glow, { stiffness: 200, damping: 26 });
  const rotateY = useTransform(sx, [0, 1], [-6, 6]);
  const rotateX = useTransform(sy, [0, 1], [6, -6]);
  const sheenX = useTransform(sx, [0, 1], ["-55%", "55%"]);

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (!moving || (e.pointerType !== "mouse" && !allowTouch)) return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
    py.set(Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)));
    glow.set(1);
  };
  const onPointerLeave = () => {
    px.set(0.5);
    py.set(0.5);
    glow.set(0);
  };
  return {
    moving,
    tilt: (moving ? { rotateX, rotateY, transformPerspective: 760 } : {}) as MotionStyle,
    sheen: { x: sheenX, opacity: sGlow } as MotionStyle,
    handlers: { onPointerMove, onPointerLeave, onPointerCancel: onPointerLeave },
    /** One slow glide of the sheen across the plate (the inspection sheet's opening shimmer). */
    sweep: () => {
      if (!moving) return () => {};
      const a = animate(px, [0.15, 0.85, 0.5], { duration: 1.3, ease: EASE_SETTLE });
      const b = animate(glow, [0, 1, 0], { duration: 1.3, ease: "easeInOut" });
      return () => {
        a.stop();
        b.stop();
      };
    },
  };
}

/**
 * A plate's sculpted circular medallion: a domed disc holding the plate's emblem, ringed by a hairline track and
 * a brushed-gold progress arc (the full ring once earned). A spotlit plate's ring glows brighter.
 */
export function Medallion({ plate, size = 56, lit = false }: { plate: PlateStatus; size?: number; lit?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const share = plate.total > 0 ? plate.done / plate.total : 0;
  const box = size + 12;
  return (
    <svg width={box} height={box} viewBox="-34 -34 68 68" aria-hidden className="shrink-0 overflow-visible" data-qa="plate-medallion" data-lit={lit ? "1" : "0"}>
      <defs>
        <radialGradient id={`${uid}-dome`} cx="38%" cy="32%" r="75%">
          <stop offset="0" style={{ stopColor: plate.earned ? "color-mix(in oklab, var(--gold) 16%, var(--raise))" : "var(--raise)" }} />
          <stop offset="1" style={{ stopColor: plate.earned ? "color-mix(in oklab, var(--gold) 6%, var(--bg))" : "var(--bg)" }} />
        </radialGradient>
      </defs>
      {lit ? (
        <>
          <circle r={32.5} fill="none" stroke="var(--gold)" strokeOpacity={0.16} strokeWidth={5} />
          <circle r={32.5} fill="none" stroke="var(--gold)" strokeOpacity={0.55} strokeWidth={0.8} data-qa="medallion-spotlit" />
        </>
      ) : null}
      <circle r={26.5} fill={`url(#${uid}-dome)`} stroke="var(--ink)" strokeOpacity={0.08} />
      <circle r={29.5} fill="none" stroke="var(--ink)" strokeOpacity={0.12} strokeWidth={1} />
      {plate.earned ? <circle r={29.5} fill="none" stroke="var(--gold)" strokeOpacity={0.18} strokeWidth={3.2} /> : null}
      {share > 0 ? (
        <circle
          r={29.5}
          fill="none"
          stroke="var(--gold)"
          strokeOpacity={plate.earned ? 0.95 : 0.8}
          strokeWidth={plate.earned ? 1.5 : 1.3}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={`${Math.min(1, share)} 1`}
          transform="rotate(-90)"
          data-qa="medallion-arc"
          data-share={share.toFixed(2)}
        />
      ) : null}
      <EmblemArt id={plate.id} lit={plate.earned} scale={0.78} />
    </svg>
  );
}

/** The gold sheen band that glides with the pointer across an earned plate. */
function Sheen({ style }: { style: MotionStyle }) {
  return (
    <motion.span
      aria-hidden
      className="pointer-events-none absolute -inset-y-4 -left-1/2 w-[200%]"
      style={{
        ...style,
        background: "linear-gradient(115deg, transparent 38%, color-mix(in oklab, var(--gold) 18%, transparent) 47%, color-mix(in oklab, var(--ink) 8%, transparent) 50%, transparent 58%)",
      }}
      data-qa="plate-sheen"
    />
  );
}

/** A tile's one status line: "Earned" in gold (with a root plate's letters), or the progress line. */
function Status({ plate, large = false }: { plate: PlateStatus; large?: boolean }) {
  if (!plate.earned) return <span className={cn("text-mut", large ? "text-[14px]" : "text-[12px] leading-snug")}>{plateProgressLine(plate)}</span>;
  return (
    <span className={cn("inline-flex items-center justify-center gap-1.5 font-semibold text-gold", large ? "text-[14px]" : "text-[12px]")} data-qa="plate-status">
      {ATLAS_UI.plateEarned}
      {showsRoot(plate) && plate.rootId ? (
        <>
          <span aria-hidden className="text-mut">
            ·
          </span>
          <ArabicText className={cn("-my-2", large ? "text-[19px]" : "text-[16px]")}>{rootSpaced(plate.rootId)}</ArabicText>
          {plate.id === "fixedStar" ? <span>{plate.done}★</span> : null}
        </>
      ) : null}
    </span>
  );
}

function PlateTile({ plate, selected, onPick }: { plate: PlateStatus; selected: boolean; onPick: () => void }) {
  const { tilt, sheen, handlers, moving } = useTilt(false);
  const earned = plate.earned;
  return (
    <motion.button
      type="button"
      onClick={onPick}
      {...(earned ? handlers : {})}
      style={earned ? { ...METAL, ...tilt } : undefined}
      whileTap={moving ? { scale: 0.98 } : undefined}
      aria-pressed={selected}
      aria-label={`${PLATE_NAMES[plate.id]}. ${earned ? ATLAS_UI.plateEarned : ATLAS_UI.plateInProgress}. ${plateLine(plate)}`}
      className={cn(
        "relative flex flex-col items-center gap-1 overflow-hidden rounded-2xl border px-2.5 pt-3 pb-3 text-center outline-offset-2 focus-visible:outline-2 focus-visible:outline-ink",
        earned ? "border-transparent" : "well",
      )}
      data-qa="plate"
      data-plate={plate.id}
      data-earned={earned ? "1" : "0"}
    >
      {earned ? <Sheen style={sheen} /> : null}
      <Medallion plate={plate} lit={selected} />
      <span className="mt-0.5 text-[14px] leading-tight font-bold tracking-[-0.01em] text-ink">{PLATE_NAMES[plate.id]}</span>
      <Status plate={plate} />
    </motion.button>
  );
}

/**
 * The plates: a header with the count, the All / Earned / In progress filter and a 2-column grid of medallion
 * tiles. On desktop a plate toggles its spotlight in the sky; on the phone it opens the inspection sheet.
 */
export function PlatesRail({
  plates,
  spotlight,
  onPick,
  variant,
}: {
  plates: readonly PlateStatus[];
  spotlight: PlateId | null;
  onPick: (id: PlateId) => void;
  variant: "rail" | "gallery";
}) {
  const [filter, setFilter] = useState<PlateFilter>("all");
  const earned = plates.filter((p) => p.earned).length;
  const shown = plates.filter((p) => (filter === "earned" ? p.earned : filter === "progress" ? !p.earned : true));
  return (
    <section className={cn("flex min-h-0 flex-col gap-3", variant === "rail" ? "glass rounded-2xl p-4 lg:h-full" : "")} aria-labelledby="plates-title" data-qa="plates-rail">
      <header className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
        <div>
          <h2 id="plates-title" className="text-[17px] font-extrabold tracking-[-0.015em] text-ink">
            {ATLAS_UI.platesTitle}
          </h2>
          <p className="text-[13px] font-semibold text-mut" data-qa="plates-count">
            {fillTemplate(ATLAS_UI.platesCount, { done: String(earned), total: String(plates.length) })}
          </p>
        </div>
        <div className="flex rounded-full bg-well p-[3px]" role="group" aria-label={ATLAS_UI.platesTitle}>
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
              className={cn(
                "flex h-8 items-center rounded-full px-3 text-[12.5px] font-semibold whitespace-nowrap transition-colors duration-200",
                filter === f.id ? "bg-[var(--ind)] text-ink shadow-[var(--ind-sh)]" : "text-mut hover:text-ink",
              )}
              data-qa={`plate-filter-${f.id}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </header>
      <div className={cn("grid auto-rows-max grid-cols-2 content-start gap-2.5", variant === "rail" && "thin-scroll -mx-1.5 min-h-0 flex-1 overflow-y-auto px-1.5 py-1")} data-qa="plates-grid">
        {shown.map((p) => (
          <PlateTile key={p.id} plate={p} selected={variant === "rail" && spotlight === p.id} onPick={() => onPick(p.id)} />
        ))}
      </div>
    </section>
  );
}

/**
 * The phone's inspection sheet: the plate raised and tilting (touch too), one shimmer as it opens, its medallion
 * large, what it is for, and "Spotlight in the sky", which switches to the sky with the plate's words lit.
 */
export function PlateSheet({ plate, onClose, onSpotlight }: { plate: PlateStatus | null; onClose: () => void; onSpotlight: (id: PlateId) => void }) {
  return <AnimatePresence>{plate ? <SheetBody key={plate.id} plate={plate} onClose={onClose} onSpotlight={onSpotlight} /> : null}</AnimatePresence>;
}

function SheetBody({ plate, onClose, onSpotlight }: { plate: PlateStatus; onClose: () => void; onSpotlight: (id: PlateId) => void }) {
  useLessonKeys({ onEscape: onClose }, { modal: true });
  const { tilt, sheen, handlers, sweep, moving } = useTilt(true);
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panel.current?.focus();
    return plate.earned ? sweep() : undefined;
    // The shimmer plays once, as the sheet opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      <motion.div className="fixed inset-0 z-40 bg-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} onClick={onClose} aria-hidden />
      <motion.div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="raise fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] flex-col gap-4 overflow-y-auto rounded-t-2xl px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] outline-none"
        initial={moving ? { y: "100%" } : { opacity: 0 }}
        animate={moving ? { y: 0 } : { opacity: 1 }}
        exit={moving ? { y: "100%", transition: { duration: 0.2 } } : { opacity: 0 }}
        transition={moving ? SHEET_SPRING : { duration: 0.16 }}
        data-qa="plate-sheet"
      >
        <span aria-hidden className="mx-auto h-1 w-10 rounded-full bg-line2" />
        <div className="flex items-center justify-between gap-3">
          {/* The status is on the plate itself (gold "Earned" or its progress), so the eyebrow just names the set. */}
          <span className="text-[13px] font-bold text-mut">{ATLAS_UI.platesTitle}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label={ATLAS_UI.closeCard}
            className="flex size-10 items-center justify-center rounded-full text-mut transition-colors hover:bg-hover hover:text-ink"
            data-qa="plate-sheet-close"
          >
            <CustomGlyph name="close" size={18} />
          </button>
        </div>
        <motion.div
          {...(plate.earned ? handlers : {})}
          style={plate.earned ? { ...METAL, ...tilt } : undefined}
          className={cn("relative mx-auto flex w-full max-w-[320px] touch-none flex-col items-center gap-2 overflow-hidden rounded-2xl border px-5 py-6 text-center", plate.earned ? "border-transparent" : "well")}
          data-qa="plate-hero"
        >
          {plate.earned ? <Sheen style={sheen} /> : null}
          <Medallion plate={plate} size={96} lit={plate.earned} />
          <h2 id={titleId} className="mt-1 text-[20px] font-bold tracking-[-0.01em] text-ink">
            {PLATE_NAMES[plate.id]}
          </h2>
          <Status plate={plate} large />
          {plateLine(plate) === EARNED_LINE[plate.id] && !plate.earned ? null : <p className="text-[14px] leading-relaxed text-mut">{EARNED_LINE[plate.id]}</p>}
        </motion.div>
        <button
          type="button"
          onClick={() => onSpotlight(plate.id)}
          className="satin-cta satin-press inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-transparent px-5 text-[15px] font-bold"
          data-qa="spotlight-in-sky"
        >
          {ATLAS_UI.spotlightInSky}
          <CustomGlyph name="arrowRight" size={18} />
        </button>
      </motion.div>
    </>
  );
}
