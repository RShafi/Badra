"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArabicText, CustomGlyph } from "@/components/ceramic";
import { RootRing } from "@/components/mastery/RootRing";
import { fillTemplate } from "@/data/copy";
import { ROOT_IDS, ROOTS } from "@/data/mvpLexicon";
import { MASTERY_UI, WORKSPACE_UI } from "@/data/promptTemplates";
import type { GameState } from "@/engine/gameTypes";
import { isRootUnlocked } from "@/engine/gameState";
import { focusRoots, type FocusRoot } from "@/engine/focusRoots";
import { TAB_MILESTONE } from "@/engine/milestones";
import { effectiveRoot, emptyRootMastery, muscleMemoryActive } from "@/engine/rootMastery";
import { cn } from "@/lib/cn";
import { rootSpaced } from "./JourneyTimeline";

/**
 * The deck's Focus roots card (SPEC §13): at most four roots, the ones worth attention right now (`focusRoots`:
 * due or fading first, then the chapter on stage, then the most recently practiced). Each row shows the gold
 * mastery ring with its star tier inside, the root's letters and core meaning, and one short status: words to
 * review, the stars in words, and a muscle-memory pill while gentle decay holds the root below its peak. Rows
 * share the card's height evenly, so the deck ends level with the stage at any screen height and never scrolls.
 * The footer opens the complete library: "All 6 roots in Root Codex". Before the first root the card is one
 * short line (the layout `className` that stretches it applies only once there are rows).
 */
export function FocusRootsCard({ state, now, chapter, devMode, className }: { state: GameState; now: number; chapter: number; devMode: boolean; className?: string }) {
  const codexOpen = devMode || state.milestone >= TAB_MILESTONE.roots;
  const total = ROOT_IDS.filter((r) => isRootUnlocked(state, r)).length;
  const roots = focusRoots(state, now, chapter);

  return (
    <section aria-label={WORKSPACE_UI.focusRoots} className={cn("glass flex flex-col rounded-2xl px-4 pt-3 pb-1.5 sm:px-5", roots.length > 0 && className)} data-qa="focus-roots" data-count={roots.length}>
      <h2 className="flex min-h-10 items-center text-[16.5px] font-bold text-ink">{WORKSPACE_UI.focusRoots}</h2>

      {roots.length === 0 ? (
        <p className="pb-3 text-sm text-mut">{WORKSPACE_UI.noRootsYet}</p>
      ) : (
        <ul className="flex flex-col lg:min-h-0 lg:flex-1" data-qa="focus-root-rows">
          {roots.map((f, i) => (
            <FocusRow key={f.rootId} focus={f} state={state} now={now} index={i} href={codexOpen ? `/roots?root=${f.rootId}` : null} />
          ))}
        </ul>
      )}
      {roots.length > 0 && total < FEW_ROOTS ? (
        <p className="border-t border-line px-1 py-2.5 text-[13px] leading-relaxed text-mut" data-qa="root-rail-hint">
          {WORKSPACE_UI.rootsAppearHint}
        </p>
      ) : null}
      {codexOpen && total > 0 ? (
        <Link
          href="/roots"
          className="mt-auto flex min-h-11 items-center justify-between gap-2 border-t border-line px-1 text-[13.5px] font-semibold text-ink transition-colors hover:text-ink [&:hover_svg]:translate-x-0.5"
          data-qa="focus-roots-codex"
        >
          <span>{total === 1 ? WORKSPACE_UI.oneRootCodex : fillTemplate(WORKSPACE_UI.allRootsCodex, { count: String(total) })}</span>
          <CustomGlyph name="arrowRight" size={16} className="text-mut transition-transform" />
        </Link>
      ) : null}
    </section>
  );
}

/** Below this many grown roots, a quiet line under the list says more are on the way. */
const FEW_ROOTS = 4;

function FocusRow({ focus, state, now, index, href }: { focus: FocusRoot; state: GameState; now: number; index: number; href: string | null }) {
  const { rootId, dueWords } = focus;
  const stored = state.mastery.roots[rootId] ?? emptyRootMastery();
  const rm = effectiveRoot(stored, now);
  const rebound = muscleMemoryActive(stored, now);
  const status =
    dueWords > 0
      ? fillTemplate(WORKSPACE_UI.rootDue, { count: String(dueWords), words: dueWords === 1 ? "word" : "words" })
      : fillTemplate(MASTERY_UI.starsOf, { tier: String(rm.currentTier) });
  const row: ReactNode = (
    <>
      <RootRing points={rm.masteryPoints} tier={rm.currentTier} index={index} size={44} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex items-center leading-[1.7]">
            <ArabicText className="text-[20px] whitespace-nowrap text-gold">{rootSpaced(rootId)}</ArabicText>
          </span>
          <span className="truncate text-[14px] font-bold text-ink">{ROOTS[rootId].core}</span>
        </span>
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] text-mut tabular-nums">
          <span className={cn(dueWords > 0 && "font-semibold text-ink")} data-qa="focus-root-status">
            {status}
          </span>
          {rebound ? <MuscleMemoryPill peak={stored.peakTier} qa="rail-muscle-memory" /> : null}
        </span>
      </span>
      {href ? <CustomGlyph name="arrowRight" size={14} className="shrink-0 text-faint" /> : null}
    </>
  );
  const cls = "flex h-full min-h-[60px] items-center gap-3 rounded-xl px-1 py-1.5";
  return (
    <li data-root={rootId} data-tier={rm.currentTier} data-reason={focus.reason} className="border-t border-line first:border-t-0 lg:max-h-[116px] lg:min-h-[60px] lg:flex-1" data-qa="focus-root">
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
