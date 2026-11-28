"use client";

import { ArabicText, CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { WORDS } from "@/data/mvpLexicon";
import type { GameState } from "@/engine/gameTypes";
import { nextBossVault } from "@/engine/heroState";
import { UI_TEXT } from "@/lib/uiLabels";

/** Next Boss Vault tile (Milestone 1+, once Vaults are unlocked). */
export function NextBossCard({ state }: { state: GameState }) {
  const boss = nextBossVault(state);
  const seal = boss?.bossLock ? WORDS[boss.bossLock.wordId] : null;

  return (
    <SurfacePlate as="section" padding="md" aria-label={UI_TEXT.nextBoss} className="flex flex-col gap-3">
      <h2 className="flex items-center gap-1.5 text-sm font-bold text-ink">
        <CustomGlyph name="lock" size={18} className="text-play" />
        {UI_TEXT.nextBoss}
      </h2>
      {boss ? (
        <>
          <div>
            <p className="text-xs font-semibold text-ink-muted">Vault {boss.id}</p>
            <p className="text-lg leading-tight font-extrabold text-ink">{boss.name}</p>
            {seal ? (
              <p className="flex items-center gap-2 text-xs text-ink-muted">
                Boss Lock word
                <ArabicText variant="calligraphy" className="text-xl text-ink">
                  {seal.voweled}
                </ArabicText>
              </p>
            ) : null}
          </div>
          <CeramicButton href="/vaults" variant="play" size="md" fullWidth>
            {UI_TEXT.openVault}
          </CeramicButton>
        </>
      ) : (
        <p className="text-sm text-ink-muted">Every Boss Vault is cracked.</p>
      )}
    </SurfacePlate>
  );
}
