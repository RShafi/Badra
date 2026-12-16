"use client";

import { SurfacePlate } from "@/components/ceramic";
import { VAULT_COUNT, vaultByIndex } from "@/data/mvpVaults";
import { isVaultUnlocked } from "@/engine/gameState";
import type { GameState } from "@/engine/gameTypes";
import { UI_TEXT } from "@/lib/uiLabels";
import { WordChip } from "./WordChip";

/** Read-only Workbench Strip (Milestone 2+): next Vault + slotted charm chips. */
export function WorkbenchStrip({ state }: { state: GameState }) {
  const nextIndex = Math.min(state.highestVaultCleared + 1, VAULT_COUNT);
  const nextVault = isVaultUnlocked(state, nextIndex) && nextIndex > state.highestVaultCleared ? vaultByIndex(nextIndex) : undefined;

  return (
    <SurfacePlate as="section" padding="sm" aria-label={UI_TEXT.workbench} className="flex flex-col gap-2 px-4" data-qa="workbench-strip">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-bold text-ink">{UI_TEXT.workbench}</h2>
        <p className="text-xs font-semibold text-ink-muted">{nextVault ? `Next: Vault ${nextVault.id} · ${nextVault.name}` : "All open Vaults cracked"}</p>
      </div>
      {state.charms.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {state.charms.map((id) => (
            <WordChip key={id} wordId={id} starTier={state.unlockedWords[id]?.starTier ?? 1} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-ink-muted">No charms slotted yet.</p>
      )}
    </SurfacePlate>
  );
}
