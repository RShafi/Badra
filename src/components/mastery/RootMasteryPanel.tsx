"use client";

import { animate, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { CustomGlyph } from "@/components/ceramic";
import { CopyText } from "@/components/lesson/CopyText";
import { fillTemplate, tok } from "@/data/copy";
import { ROOT_ENTITIES } from "@/data/entities/roots";
import { MASTERY_UI } from "@/data/promptTemplates";
import { MASTERY, tierOf, tierProgress, type RootSessionDelta, type SessionMasterySummary } from "@/engine/rootMastery";
import { cn } from "@/lib/cn";
import { SPRING } from "@/lib/motion";

const stars = (tier: number) => `${tier}★`;

/** Rows start 80ms apart; each surge runs 600ms ease-out; bonus pills pop 220ms after the first surge. */
const ROW_STAGGER_S = 0.08;
const SURGE_S = 0.6;
const PILL_DELAY_MS = 220;
const TIER_PAUSE_MS = 420;

/**
 * Where the first surge stops: the session's points before the bonuses multiplied them (clean run ×1.2, 2×
 * boost, muscle memory ×1.5 on the part it won back, capped at ×3), so the second surge shows what the bonuses
 * added. A display split only: the saved points are the engine's `pointsAfter`.
 */
export function basePoints(delta: RootSessionDelta, summary: SessionMasterySummary): number {
  const mult = Math.min(MASTERY.maxMultiplier, (summary.cleanRunNoHints ? 1 + MASTERY.cleanRunBonus : 1) * (summary.boostApplied ? MASTERY.boostMultiplier : 1) * (delta.muscleMemoryApplied ? MASTERY.muscleMemoryMultiplier : 1));
  const base = delta.pointsBefore + delta.pointsGained / mult;
  return Math.max(delta.pointsBefore, Math.min(delta.pointsAfter, Math.round(base)));
}

/** The tier thresholds strictly inside (from, to]: each is a tier-up on the way. */
function thresholdsBetween(from: number, to: number): number[] {
  return MASTERY.tierPoints.filter((t) => t > from && t <= to);
}

/**
 * Animates `points` from → to in one ease-out surge of ~600ms. A tier threshold on the way fills the bar to
 * 100%, calls `onTier` (the halo, the bounce and the `Tier up` badge), pauses, then the overflow fills the
 * new tier from empty.
 */
async function surge(from: number, to: number, set: (p: number) => void, onTier: (tier: number) => void, alive: () => boolean) {
  const stops = thresholdsBetween(from, to);
  let at = from;
  const span = Math.max(1, to - from);
  for (const stop of [...stops, to]) {
    if (!alive()) return;
    const isTier = stops.includes(stop);
    const target = isTier ? stop - 0.001 : stop;
    await animate(at, target, { duration: (SURGE_S * (target - at)) / span + 0.05, ease: "easeOut", onUpdate: set }).finished;
    if (!alive()) return;
    if (isTier) {
      set(stop);
      onTier(tierOf(stop));
      await new Promise((r) => setTimeout(r, TIER_PAUSE_MS));
    }
    at = stop;
  }
}

/**
 * One root's row: its ring (the star tier inside), its letters (a root popover), the stars, a gold bar and a
 * `+N` counter. Stage 1 fills from the session's start to the base gain; stage 2 (after the bonus pills pop)
 * surges on to the final points. A tier-up fills the bar to 100%, rings the ring with a gold halo, bounces it,
 * shows `Tier up · 2★`, then the rest fills the new tier. Every slot is laid out from the start (no layout jump).
 */
function RootRow({
  delta,
  base,
  index,
  stage,
  reduced,
  onStageDone,
}: {
  delta: RootSessionDelta;
  base: number;
  index: number;
  stage: 0 | 1 | 2 | 3;
  reduced: boolean;
  onStageDone: (stage: 1 | 2) => void;
}) {
  const [points, setPoints] = useState(reduced ? delta.pointsAfter : delta.pointsBefore);
  const [halo, setHalo] = useState(0);
  const [tierBadge, setTierBadge] = useState(reduced && delta.tieredUp);
  const done = useRef({ 1: false, 2: false });
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  useEffect(() => {
    if (reduced) return;
    const alive = () => live.current;
    const onTier = () => {
      setHalo((n) => n + 1);
      setTierBadge(true);
    };
    if (stage === 1 && !done.current[1]) {
      done.current[1] = true;
      const t = setTimeout(() => {
        void surge(delta.pointsBefore, base, setPoints, onTier, alive).then(() => alive() && onStageDone(1));
      }, index * ROW_STAGGER_S * 1000);
      return () => clearTimeout(t);
    }
    if (stage === 3 && !done.current[2]) {
      done.current[2] = true;
      if (base >= delta.pointsAfter) {
        onStageDone(2);
        return;
      }
      const t = setTimeout(() => {
        void surge(base, delta.pointsAfter, setPoints, onTier, alive).then(() => alive() && onStageDone(2));
      }, index * ROW_STAGGER_S * 1000);
      return () => clearTimeout(t);
    }
  }, [stage, reduced, base, delta.pointsBefore, delta.pointsAfter, index, onStageDone]);

  const { tier, fraction } = tierProgress(points);
  const latin = ROOT_ENTITIES[delta.rootId].latin;
  const gained = Math.max(0, Math.round(points - delta.pointsBefore));
  const size = 52;
  const r = size / 2 - 3;
  const c = 2 * Math.PI * r;
  const ringFrac = Math.max(0, Math.min(1, points / MASTERY.maxPoints));
  return (
    <motion.li
      className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2"
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...SPRING, delay: index * ROW_STAGGER_S }}
      data-qa="mastery-root"
      data-root={delta.rootId}
      data-tier-up={delta.tieredUp ? "1" : undefined}
    >
      <motion.span
        className="relative row-span-2 inline-flex h-[52px] w-[52px] shrink-0 items-center justify-center"
        animate={halo > 0 && !reduced ? { scale: [1, 1.24, 1] } : { scale: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        key={`ring-${halo}`}
        aria-hidden
        data-qa="root-ring"
      >
        {halo > 0 && !reduced ? (
          <motion.span
            className="absolute inset-0 rounded-full border-2 border-gold"
            initial={{ scale: 1, opacity: 0.9 }}
            animate={{ scale: 1.7, opacity: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        ) : null}
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 -rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth="2.5" />
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--gold)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - ringFrac)} />
        </svg>
        <span className="relative text-[13px] font-extrabold text-gold-sm tabular-nums">{stars(tier)}</span>
      </motion.span>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <CopyText line={tok.root(delta.rootId)} className="text-lg text-ink" arClassName="text-gold!" />
        <span className="flex items-center gap-2 text-sm font-bold text-ink tabular-nums" data-qa="mastery-tiers">
          {delta.tieredUp ? (
            <motion.span
              initial={false}
              animate={tierBadge ? { scale: 1, opacity: 1 } : { scale: 0.6, opacity: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 22 }}
              className="rounded-full bg-gold-tint px-2.5 py-0.5 text-xs font-extrabold text-gold-sm"
              data-qa="tier-up"
            >
              {fillTemplate(MASTERY_UI.tierUp, { tier: stars(delta.newTier) })}
            </motion.span>
          ) : null}
          <span className="min-w-[3.2em] text-right text-gold-sm" data-qa="mastery-gain">
            {fillTemplate(MASTERY_UI.pointsGained, { points: String(gained) })}
          </span>
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`Root ${latin}: progress toward the next tier`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(delta.fractionAfter * 100)}
        className="relative h-1.5 w-full overflow-hidden rounded-full bg-line"
      >
        <div className="relative h-full overflow-hidden rounded-full bg-gold" style={{ width: `${fraction * 100}%` }}>
          {/* The golden light sweep along the bar while it surges. */}
          {!reduced && (stage === 1 || stage === 3) ? (
            <motion.span
              className="absolute inset-y-0 w-10 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,.65),transparent)]"
              initial={{ left: "-40px" }}
              animate={{ left: "100%" }}
              transition={{ duration: SURGE_S, ease: "easeOut", delay: index * ROW_STAGGER_S }}
            />
          ) : null}
        </div>
      </div>
      {delta.muscleMemoryApplied ? (
        <motion.p
          className="col-start-2 text-sm font-semibold text-ink"
          initial={false}
          animate={stage >= 2 || reduced ? { opacity: 1, y: 0 } : { opacity: 0, y: 4 }}
          transition={{ type: "spring", stiffness: 420, damping: 26 }}
          data-qa="muscle-memory"
        >
          {fillTemplate(MASTERY_UI.muscleMemory, { peak: stars(delta.peakTierBefore) })}
        </motion.p>
      ) : null}
    </motion.li>
  );
}

/**
 * The shared Root Mastery breakdown at the end of every lesson, mini-passage and Daily Warm-Up (SPEC §13),
 * choreographed in two surges: rows appear 80ms apart and fill from where the session started to the base gain
 * (600ms, ease-out, a golden light sweep), then the earned bonus pills pop (`2× Mastery Boost`, muscle memory,
 * `Clean run · no hints used`) and a second surge carries each root to its final points with a `+N` counter.
 * Strictly positive: using hints or the Root lens never adds a line. Reduced motion shows the final state.
 */
export function RootMasteryPanel({ summary, delayMs = 450 }: { summary: SessionMasterySummary; delayMs?: number }) {
  const reduced = Boolean(useReducedMotion());
  // 0 waiting, 1 base surge, 2 bonus pills, 3 bonus surge.
  const [stage, setStage] = useState<0 | 1 | 2 | 3>(reduced ? 3 : 0);
  const finished = useRef({ 1: 0, 2: 0 });
  const rows = summary.roots.length;
  const cues = [
    ...(summary.boostApplied ? [{ key: "boost", text: MASTERY_UI.boostApplied }] : []),
    ...(summary.cleanRunNoHints ? [{ key: "clean", text: MASTERY_UI.cleanRun }] : []),
  ];

  useEffect(() => {
    if (reduced || rows === 0) return;
    const t = setTimeout(() => setStage(1), delayMs);
    return () => clearTimeout(t);
  }, [reduced, rows, delayMs]);

  const rowsRef = useRef(rows);
  useEffect(() => {
    rowsRef.current = rows;
  }, [rows]);
  // Stable across renders: every row reports each surge it finishes; the last stage-1 report pops the pills.
  const [onStageDone] = useState(() => (s: 1 | 2) => {
    finished.current[s] += 1;
    if (s === 1 && finished.current[1] === rowsRef.current) {
      setTimeout(() => setStage(2), PILL_DELAY_MS);
      setTimeout(() => setStage(3), PILL_DELAY_MS + 260);
    }
  });

  if (rows === 0) return null;
  return (
    <section className="glass flex flex-col gap-5 rounded-2xl p-5 sm:p-6" aria-label={MASTERY_UI.rootsProgressed} data-qa="mastery-panel" data-stage={stage}>
      <h2 className="text-[15px] font-bold text-ink">{MASTERY_UI.rootsProgressed}</h2>
      <ul className="flex flex-col gap-5">
        {summary.roots.map((delta, i) => (
          <RootRow key={delta.rootId} delta={delta} base={basePoints(delta, summary)} index={i} stage={stage} reduced={reduced} onStageDone={onStageDone} />
        ))}
      </ul>
      {cues.length > 0 ? (
        <ul className="flex flex-wrap gap-2 border-t border-line pt-4" aria-label="Bonuses">
          {cues.map((cue, i) => (
            <motion.li
              key={cue.key}
              initial={false}
              animate={stage >= 2 ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
              transition={{ type: "spring", stiffness: 420, damping: 22, delay: stage >= 2 && !reduced ? i * ROW_STAGGER_S : 0 }}
              // Emerald is the active boost's color; the clean-run cue stays neutral.
              className={cn("flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold", cue.key === "boost" ? "bg-em-tint text-em" : "border border-line2 text-ink")}
              data-qa={`cue-${cue.key}`}
            >
              <CustomGlyph name={cue.key === "boost" ? "bolt" : "check"} size={14} />
              {cue.text}
            </motion.li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
