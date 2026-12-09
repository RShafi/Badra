"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArabicText, CustomGlyph } from "@/components/ceramic";
import { RootRing } from "@/components/mastery/RootRing";
import { fillTemplate } from "@/data/copy";
import { ROOT_IDS, ROOTS, wordsOfRoot } from "@/data/mvpLexicon";
import { MASTERY_UI, WORKSPACE_UI } from "@/data/promptTemplates";
import type { RootId } from "@/data/types";
import type { GameState } from "@/engine/gameTypes";
import { isRootUnlocked } from "@/engine/gameState";
import { TAB_MILESTONE } from "@/engine/milestones";
import { effectiveRoot, emptyRootMastery, muscleMemoryActive } from "@/engine/rootMastery";
import { cn } from "@/lib/cn";
import { rootLetters } from "./JourneyTimeline";

/** The root whose newest word was unlocked last. */
function newestRoot(state: GameState, roots: readonly RootId[]): RootId | null {
  let best: { rootId: RootId; at: number } | null = null;
  for (const rootId of roots) {
    const at = Math.max(0, ...wordsOfRoot(rootId).map((w) => state.unlockedWords[w.id]?.unlockedAt ?? 0));
    if (!best || at > best.at) best = { rootId, at };
  }
  return best?.rootId ?? null;
}

/**
 * Root mastery in the workspace's right rail (SPEC §13): each grown root with its ring (the star tier sits inside
 * it), its letters and core meaning, and an inline muscle-memory note when gentle decay has taken it below its
 * peak. Rings fill one after another (60ms apart). Links into the Root Codex once it is open.
 */
export function RootMasteryRail({ state, now, devMode }: { state: GameState; now: number; devMode: boolean }) {
  const codexOpen = devMode || state.milestone >= TAB_MILESTONE.roots;
  const roots = ROOT_IDS.filter((r) => isRootUnlocked(state, r));
  const newest = newestRoot(state, roots);

  return (
    <section aria-label={WORKSPACE_UI.rootMastery} className="flex flex-col rounded-2xl border border-divider bg-surface-elevated edge-light" data-qa="root-mastery-rail">
      <div className="flex min-h-14 items-center justify-between gap-3 px-5 pt-2">
        <h2 className="text-[15px] font-bold tracking-[-0.01em] text-ink">{WORKSPACE_UI.rootMastery}</h2>
        {codexOpen ? (
          <Link href="/roots" className="flex min-h-11 items-center rounded-lg px-1 text-[13px] font-semibold text-ink-muted transition-colors hover:text-ink" data-qa="rail-open-codex">
            {WORKSPACE_UI.openCodex}
          </Link>
        ) : null}
      </div>

      {roots.length === 0 ? (
        <p className="px-5 pb-5 text-sm text-ink-muted">{WORKSPACE_UI.noRootsYet}</p>
      ) : (
        <ul className="flex flex-col px-2 pb-2">
          {roots.map((rootId, i) => (
            <RootRailRow key={rootId} rootId={rootId} state={state} now={now} index={i} href={codexOpen ? `/roots?root=${rootId}` : null} />
          ))}
        </ul>
      )}

      {codexOpen && newest ? (
        <Link
          href={`/roots?root=${newest}`}
          className="group flex min-h-12 items-center gap-2 border-t border-divider px-5 py-2 text-[14px] font-semibold text-ink transition-colors hover:bg-surface"
          data-qa="rail-newest-root"
        >
          <span>{WORKSPACE_UI.newestRoot}</span>
          <span aria-hidden className="text-ink-muted">
            ·
          </span>
          <span className="inline-flex items-center py-1 leading-[1.6]">
            <ArabicText className="text-[20px] text-gold-lip">{rootLetters(newest)}</ArabicText>
          </span>
          <CustomGlyph name="arrowRight" size={16} className="ml-auto text-ink-muted transition-transform group-hover:translate-x-0.5" />
        </Link>
      ) : null}
    </section>
  );
}

function RootRailRow({ rootId, state, now, index, href }: { rootId: RootId; state: GameState; now: number; index: number; href: string | null }) {
  const stored = state.mastery.roots[rootId] ?? emptyRootMastery();
  const rm = effectiveRoot(stored, now);
  const rebound = muscleMemoryActive(stored, now);
  const row: ReactNode = (
    <>
      <RootRing points={rm.masteryPoints} tier={rm.currentTier} index={index} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-2">
          <span className="inline-flex items-center leading-[1.6]">
            <ArabicText className="text-[22px] text-gold-lip">{rootLetters(rootId)}</ArabicText>
          </span>
          <span className="truncate text-[14px] font-semibold text-ink">{ROOTS[rootId].core}</span>
        </span>
        {rebound ? (
          <span className="mt-0.5 inline-flex w-fit items-center gap-1 rounded-full border border-divider bg-surface px-2 py-0.5 text-[12px] font-semibold text-ink" data-qa="rail-muscle-memory">
            <span className="sr-only">{fillTemplate(MASTERY_UI.starsOf, { tier: String(rm.currentTier) })}. </span>
            {fillTemplate(MASTERY_UI.muscleMemoryShort, { peak: `${stored.peakTier}★` })}
          </span>
        ) : (
          <span className="text-[13px] text-ink-muted tabular-nums">{fillTemplate(MASTERY_UI.starsOf, { tier: String(rm.currentTier) })}</span>
        )}
      </span>
    </>
  );
  const cls = "flex min-h-[68px] items-center gap-3 rounded-xl px-3 py-2";
  return (
    <li data-root={rootId} data-tier={rm.currentTier}>
      {href ? (
        <Link href={href} className={cn(cls, "transition-colors hover:bg-surface")}>
          {row}
        </Link>
      ) : (
        <div className={cls}>
          {row}
        </div>
      )}
    </li>
  );
}
