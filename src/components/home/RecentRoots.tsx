"use client";

import Link from "next/link";
import { ArabicText, SurfacePlate } from "@/components/ceramic";
import { ROOTS, ROOT_IDS, wordsOfRoot } from "@/data/mvpLexicon";
import type { RootId } from "@/data/types";
import type { GameState } from "@/engine/gameTypes";
import { UI_TEXT } from "@/lib/uiLabels";

/** 3 most recently grown roots (PC right rail, Milestone 2+). */
export function RecentRoots({ state }: { state: GameState }) {
  const recent = ROOT_IDS.map((rootId) => {
    const words = wordsOfRoot(rootId);
    const unlocked = words.filter((w) => state.unlockedWords[w.id]);
    const latest = Math.max(0, ...unlocked.map((w) => state.unlockedWords[w.id]!.unlockedAt));
    return { rootId, total: words.length, count: unlocked.length, latest };
  })
    .filter((r) => r.count > 0)
    .sort((a, b) => b.latest - a.latest || ROOT_IDS.indexOf(a.rootId) - ROOT_IDS.indexOf(b.rootId))
    .slice(0, 3);

  if (recent.length === 0) return null;

  return (
    <section aria-label={UI_TEXT.recentRoots} className="flex flex-col gap-2">
      <h2 className="text-sm font-bold text-ink">{UI_TEXT.recentRoots}</h2>
      {recent.map(({ rootId, total, count }) => (
        <RootRow key={rootId} rootId={rootId} count={count} total={total} />
      ))}
    </section>
  );
}

function RootRow({ rootId, count, total }: { rootId: RootId; count: number; total: number }) {
  const root = ROOTS[rootId];
  return (
    <Link href="/roots" className="group block rounded-2xl">
      <SurfacePlate padding="none" className="flex items-center justify-between gap-3 px-4 py-2 group-hover:bg-surface-elevated">
        <ArabicText variant="calligraphy" className="text-2xl text-learn">
          {root.letters.join("-")}
        </ArabicText>
        <span className="text-right">
          <span className="block text-sm font-bold text-ink">{root.core}</span>
          <span className="block text-xs text-ink-muted tabular-nums">
            {count}/{total} words
          </span>
        </span>
      </SurfacePlate>
    </Link>
  );
}
