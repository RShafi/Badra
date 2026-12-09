"use client";

import { motion } from "framer-motion";
import { CustomGlyph } from "@/components/ceramic";
import { CopyText } from "@/components/lesson/CopyText";
import { fillTemplate, tok } from "@/data/copy";
import { ROOT_ENTITIES } from "@/data/entities/roots";
import { MASTERY_UI } from "@/data/promptTemplates";
import type { RootSessionDelta, SessionMasterySummary } from "@/engine/rootMastery";
import { cn } from "@/lib/cn";
import { SPRING, STAGGER_S } from "@/lib/motion";
import { RootRing } from "./RootRing";

const stars = (tier: number) => `${tier}★`;

/**
 * One root's row: its ring (stars inside), its letters (a root popover), before → after stars, a bar that fills
 * from where the session started to where it ended, and its muscle-memory cue. `index` staggers the fill.
 */
function RootRow({ delta, index }: { delta: RootSessionDelta; index: number }) {
  // The bar starts where the session started (from empty after a tier-up) and fills to where it ended.
  const from = delta.tieredUp ? 0 : delta.fractionBefore;
  const latin = ROOT_ENTITIES[delta.rootId].latin;
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2" data-qa="mastery-root" data-root={delta.rootId} data-tier-up={delta.tieredUp ? "1" : undefined}>
      <RootRing points={delta.pointsAfter} tier={delta.newTier} size={52} index={index} className="row-span-2" />
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <CopyText line={tok.root(delta.rootId)} className="text-lg text-ink" />
        <span className="flex items-center gap-2 text-sm font-bold text-ink tabular-nums" data-qa="mastery-tiers">
          {delta.tieredUp ? (
            <>
              <span className="text-ink-muted">{stars(delta.previousTier)}</span>
              <CustomGlyph name="arrowRight" size={14} className="text-ink-muted" />
              <span className="text-gold-lip">{stars(delta.newTier)}</span>
              <motion.span
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ ...SPRING, delay: 0.3 + index * STAGGER_S }}
                className="rounded-full bg-gold-tint px-2 py-0.5 text-xs font-extrabold text-gold-lip"
                data-qa="tier-up"
              >
                {MASTERY_UI.tierUp}
              </motion.span>
            </>
          ) : (
            <span className="text-gold-lip">{stars(delta.newTier)}</span>
          )}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`Root ${latin}: progress toward the next tier`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(delta.fractionAfter * 100)}
        className="h-1.5 w-full overflow-hidden rounded-full bg-surface-hover"
      >
        <motion.div
          className="h-full rounded-full bg-gold"
          initial={{ width: `${from * 100}%` }}
          animate={{ width: `${delta.fractionAfter * 100}%` }}
          transition={{ ...SPRING, delay: 0.15 + index * STAGGER_S }}
        />
      </div>
      {delta.muscleMemoryApplied ? (
        <p className="col-start-2 text-sm font-semibold text-ink" data-qa="muscle-memory">
          {fillTemplate(MASTERY_UI.muscleMemory, { peak: stars(delta.peakTierBefore) })}
        </p>
      ) : null}
    </li>
  );
}

/**
 * The shared Root Mastery breakdown at the end of every lesson, mini-passage and Daily Warm-Up (SPEC §13):
 * each root practiced with its ring and bar (filling one after another, 60ms apart), a "New tier" badge on a
 * tier-up, and earned momentum cues only when they apply (2× Boost, Clean run). Using hints or the Root lens
 * never adds a line.
 */
export function RootMasteryPanel({ summary }: { summary: SessionMasterySummary }) {
  if (summary.roots.length === 0) return null;
  const cues = [
    ...(summary.boostApplied ? [{ key: "boost", text: MASTERY_UI.boostApplied }] : []),
    ...(summary.cleanRunNoHints ? [{ key: "clean", text: MASTERY_UI.cleanRun }] : []),
  ];
  return (
    <section
      className="flex flex-col gap-5 rounded-2xl border border-divider bg-surface-elevated p-5 edge-light sm:p-6"
      aria-label={MASTERY_UI.rootsProgressed}
      data-qa="mastery-panel"
    >
      <h2 className="text-[15px] font-bold tracking-[-0.01em] text-ink">{MASTERY_UI.rootsProgressed}</h2>
      <ul className="flex flex-col gap-5">
        {summary.roots.map((delta, i) => (
          <RootRow key={delta.rootId} delta={delta} index={i} />
        ))}
      </ul>
      {cues.length > 0 ? (
        <ul className="flex flex-wrap gap-2 border-t border-divider pt-4" aria-label="Bonuses">
          {cues.map((cue, i) => (
            <motion.li
              key={cue.key}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING, delay: 0.35 + i * STAGGER_S }}
              // Emerald is the active boost's color; the clean-run cue stays neutral.
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
                cue.key === "boost" ? "bg-pattern-tint text-learn" : "border border-divider bg-surface text-ink",
              )}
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
