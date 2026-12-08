"use client";

import { useEffect, useState } from "react";
import { CustomGlyph, ProgressBar, SurfacePlate } from "@/components/ceramic";
import { CopyText } from "@/components/lesson/CopyText";
import { fillTemplate, tok } from "@/data/copy";
import { ROOT_ENTITIES } from "@/data/entities/roots";
import { MASTERY_UI } from "@/data/promptTemplates";
import type { RootSessionDelta, SessionMasterySummary } from "@/engine/rootMastery";

const stars = (tier: number) => `${tier}★`;

/** One root's row: its letters (a root popover), before → after stars, a bar that fills, and its cues. */
function RootRow({ delta }: { delta: RootSessionDelta }) {
  // The bar starts where the session started (from empty after a tier-up) and fills to where it ended.
  const from = delta.tieredUp ? 0 : delta.fractionBefore;
  const [fill, setFill] = useState(from);
  useEffect(() => {
    const id = requestAnimationFrame(() => setFill(delta.fractionAfter));
    return () => cancelAnimationFrame(id);
  }, [delta.fractionAfter]);
  const latin = ROOT_ENTITIES[delta.rootId].latin;
  return (
    <li className="flex flex-col gap-2" data-qa="mastery-root" data-root={delta.rootId} data-tier-up={delta.tieredUp ? "1" : undefined}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <CopyText line={tok.root(delta.rootId)} className="text-lg text-ink" />
        <span className="flex items-center gap-2 text-sm font-bold text-ink tabular-nums" data-qa="mastery-tiers">
          {delta.tieredUp ? (
            <>
              <span className="text-ink-muted">{stars(delta.previousTier)}</span>
              <CustomGlyph name="arrowRight" size={14} className="text-ink-muted" />
              <span className="text-gold-lip">{stars(delta.newTier)}</span>
              <span className="rounded-full border border-gold-lip px-2 py-0.5 text-xs font-extrabold text-gold-lip" data-qa="tier-up">
                {MASTERY_UI.tierUp}
              </span>
            </>
          ) : (
            <span className="text-gold-lip">{stars(delta.newTier)}</span>
          )}
        </span>
      </div>
      <ProgressBar value={Math.round(fill * 100)} max={100} tone="gold" size="sm" label={`Root ${latin}: progress toward the next tier`} />
      {delta.muscleMemoryApplied ? (
        <p className="text-sm font-semibold text-learn" data-qa="muscle-memory">
          {fillTemplate(MASTERY_UI.muscleMemory, { peak: stars(delta.peakTierBefore) })}
        </p>
      ) : null}
    </li>
  );
}

/**
 * The shared Root Mastery breakdown at the end of every lesson, mini-passage and Daily Warm-Up (SPEC §13):
 * each root practiced with its bar and stars, a "New tier" badge on a tier-up, and earned momentum cues only
 * when they apply (2× Boost, Muscle Memory, Clean run). Using hints or the Root lens never adds a line.
 */
export function RootMasteryPanel({ summary }: { summary: SessionMasterySummary }) {
  if (summary.roots.length === 0) return null;
  const cues = [
    ...(summary.boostApplied ? [{ key: "boost", text: MASTERY_UI.boostApplied }] : []),
    ...(summary.cleanRunNoHints ? [{ key: "clean", text: MASTERY_UI.cleanRun }] : []),
  ];
  return (
    <SurfacePlate as="section" padding="md" className="flex flex-col gap-4" aria-label={MASTERY_UI.rootsProgressed} data-qa="mastery-panel">
      <h2 className="text-sm font-bold text-ink">{MASTERY_UI.rootsProgressed}</h2>
      <ul className="flex flex-col gap-4">
        {summary.roots.map((delta) => (
          <RootRow key={delta.rootId} delta={delta} />
        ))}
      </ul>
      {cues.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Bonuses">
          {cues.map((cue) => (
            <li
              key={cue.key}
              className="flex items-center gap-1.5 rounded-full border border-divider bg-surface-elevated px-3 py-1 text-xs font-bold text-learn"
              data-qa={`cue-${cue.key}`}
            >
              <CustomGlyph name={cue.key === "boost" ? "bolt" : "check"} size={14} />
              {cue.text}
            </li>
          ))}
        </ul>
      ) : null}
    </SurfacePlate>
  );
}
