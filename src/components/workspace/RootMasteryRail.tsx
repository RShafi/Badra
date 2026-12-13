"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArabicText } from "@/components/ceramic";
import { RootRing } from "@/components/mastery/RootRing";
import { fillTemplate } from "@/data/copy";
import { ROOT_IDS, ROOTS } from "@/data/mvpLexicon";
import { MASTERY_UI, WORKSPACE_UI } from "@/data/promptTemplates";
import type { RootId } from "@/data/types";
import type { GameState } from "@/engine/gameTypes";
import { isRootUnlocked } from "@/engine/gameState";
import { TAB_MILESTONE } from "@/engine/milestones";
import { effectiveRoot, emptyRootMastery, muscleMemoryActive } from "@/engine/rootMastery";
import { cn } from "@/lib/cn";
import { rootLetters } from "./JourneyTimeline";

/**
 * The deck's Root mastery list (SPEC §13): each grown root as a fixed-height row anchored to the top of the card
 * with its gold ring (the star tier sits inside it), its letters and core meaning, its stars in words, and a
 * muscle-memory pill when gentle decay has taken it below its peak. Rings fill one after another. With fewer
 * than four roots, a muted line under the list says new ones arrive with lessons; with more than six (Chapter 3
 * on), each row is one line (ring, letters and meaning, stars) so the deck fits a laptop screen, and on a desktop
 * a list taller than the deck scrolls inside it. Opens the Root Codex once it is unlocked.
 */
export function RootMasteryRail({ state, now, devMode, className }: { state: GameState; now: number; devMode: boolean; className?: string }) {
  const codexOpen = devMode || state.milestone >= TAB_MILESTONE.roots;
  // Newest first, the way the deck reads: the root you just grew sits on top.
  const roots = ROOT_IDS.filter((r) => isRootUnlocked(state, r)).reverse();

  return (
    <section aria-label={WORKSPACE_UI.rootMastery} className={cn("glass flex flex-col rounded-2xl px-4 pt-3 pb-2 sm:px-5 lg:min-h-0", className)} data-qa="root-mastery-rail">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 className="text-[16.5px] font-bold text-ink">{WORKSPACE_UI.rootMastery}</h2>
        {codexOpen ? (
          <Link
            href="/roots"
            className="flex min-h-10 items-center rounded-xl px-1 text-[13.5px] font-semibold text-ink underline decoration-line2 underline-offset-4 transition-colors hover:decoration-ink"
            data-qa="rail-open-codex"
          >
            {WORKSPACE_UI.openCodex}
          </Link>
        ) : null}
      </div>

      {roots.length === 0 ? (
        <p className="pb-3 text-sm text-mut">{WORKSPACE_UI.noRootsYet}</p>
      ) : (
        <>
          <ul className="flex flex-col justify-start lg:min-h-0 lg:overflow-y-auto lg:[scrollbar-width:thin]" data-qa="root-rail-rows">
            {roots.map((rootId, i) => (
              <RootRailRow key={rootId} rootId={rootId} state={state} now={now} index={i} href={codexOpen ? `/roots?root=${rootId}` : null} dense={roots.length > DENSE_ROOTS} />
            ))}
          </ul>
          {roots.length < FEW_ROOTS ? (
            <p className="border-t border-line px-1 pt-3 pb-2 text-[13px] leading-relaxed text-mut" data-qa="root-rail-hint">
              {WORKSPACE_UI.rootsAppearHint}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}

/** Below this many roots, a quiet line under the list says more are on the way. */
const FEW_ROOTS = 4;
/** Above this many roots, each row is a single line (a smaller ring, the stars beside the meaning). */
const DENSE_ROOTS = 6;

function RootRailRow({ rootId, state, now, index, href, dense }: { rootId: RootId; state: GameState; now: number; index: number; href: string | null; dense: boolean }) {
  const stored = state.mastery.roots[rootId] ?? emptyRootMastery();
  const rm = effectiveRoot(stored, now);
  const rebound = muscleMemoryActive(stored, now);
  const stars = fillTemplate(MASTERY_UI.starsOf, { tier: String(rm.currentTier) });
  const row: ReactNode = dense ? (
    <>
      <RootRing points={rm.masteryPoints} tier={rm.currentTier} index={index} size={40} />
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-0.5">
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex items-center leading-[1.7]">
            <ArabicText className="text-[21px] text-gold">{rootLetters(rootId)}</ArabicText>
          </span>
          <span className="truncate text-[14px] font-bold text-ink">{ROOTS[rootId].core}</span>
        </span>
        <span className="ml-auto text-[12.5px] whitespace-nowrap text-mut tabular-nums">{stars}</span>
        {rebound ? <MuscleMemoryPill peak={stored.peakTier} qa="rail-muscle-memory" /> : null}
      </span>
    </>
  ) : (
    <>
      <RootRing points={rm.masteryPoints} tier={rm.currentTier} index={index} size={52} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex items-center leading-[1.7]">
            <ArabicText className="text-[22px] text-gold">{rootLetters(rootId)}</ArabicText>
          </span>
          <span className="truncate text-[14px] font-bold text-ink">{ROOTS[rootId].core}</span>
        </span>
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] text-mut tabular-nums">
          <span>{stars}</span>
          {rebound ? <MuscleMemoryPill peak={stored.peakTier} qa="rail-muscle-memory" /> : null}
        </span>
      </span>
    </>
  );
  const cls = cn("flex items-center rounded-xl px-1", dense ? "min-h-[52px] gap-3 py-1" : "min-h-[68px] gap-3.5 py-2.5");
  return (
    <li data-root={rootId} data-tier={rm.currentTier} className="border-t border-line first:border-t-0">
      {href ? (
        <Link href={href} className={cn(cls, "transition-colors hover:bg-hover")}>
          {row}
        </Link>
      ) : (
        <div className={cls}>{row}</div>
      )}
    </li>
  );
}

/** `Muscle memory · fast climb to 3★`: a neutral pill whose star tier alone is gold. */
export function MuscleMemoryPill({ peak, qa, className }: { peak: number; qa?: string; className?: string }) {
  const [before] = MASTERY_UI.muscleMemoryShort.split("{{peak}}");
  return (
    <span
      className={cn("inline-flex w-fit items-center gap-1 rounded-full border border-line2 px-2.5 py-0.5 text-[12px] font-semibold whitespace-nowrap text-ink", className)}
      data-qa={qa}
    >
      {before}
      <em className="text-gold-sm not-italic">{peak}★</em>
    </span>
  );
}
