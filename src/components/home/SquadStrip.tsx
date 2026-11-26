"use client";

import { SurfacePlate } from "@/components/ceramic";
import { stageByIndex, STAGE_COUNT } from "@/data/mvpStages";
import { deployedWordIds, isStageUnlocked } from "@/engine/gameState";
import type { GameState } from "@/engine/gameTypes";
import { UI_TEXT } from "@/lib/uiLabels";
import { WordChip } from "./WordChip";

/** Read-only Active Squad Strip (Milestone 2+): next stage + deployed word chips. */
export function SquadStrip({ state }: { state: GameState }) {
  const nextIndex = Math.min(state.highestStageCleared + 1, STAGE_COUNT);
  const nextStage = isStageUnlocked(state, nextIndex) ? stageByIndex(nextIndex) : undefined;
  const deployed = [...deployedWordIds(state)];

  return (
    <SurfacePlate as="section" padding="sm" aria-label={UI_TEXT.activeSquad} className="flex flex-col gap-2 px-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-bold text-ink">{UI_TEXT.activeSquad}</h2>
        <p className="text-xs font-semibold text-ink-muted">
          {nextStage ? `Next: Stage ${nextStage.id} · ${nextStage.name}` : "All open stages cleared"}
        </p>
      </div>
      {deployed.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {deployed.map((id) => (
            <WordChip key={id} wordId={id} starTier={state.unlockedWords[id]?.starTier ?? 1} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-ink-muted">No tiles deployed yet.</p>
      )}
    </SurfacePlate>
  );
}
