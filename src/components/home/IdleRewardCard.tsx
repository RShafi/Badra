"use client";

import { CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { currentClaimableInk, idleRatePerHour } from "@/engine/gameState";
import type { GameState } from "@/engine/gameTypes";
import { effectiveMultiplier, hoursUntilCap } from "@/engine/idleEconomy";
import { UI_TEXT } from "@/lib/uiLabels";
import { useBadraStore } from "@/store/useBadraStore";

const fmt = new Intl.NumberFormat("en-US");

/** Idle Reward (Milestone 2+): pure timestamp-delta Ink with a 12h cap and 2× Review Boost. */
export function IdleRewardCard({ state, now }: { state: GameState; now: number }) {
  const claimIdleInk = useBadraStore((s) => s.claimIdleInk);
  const claimable = currentClaimableInk(state, now);
  const multiplier = effectiveMultiplier(now, state.boostExpiresAt);
  const rate = idleRatePerHour(state) * multiplier;
  const capIn = hoursUntilCap(state.lastInkClaimAt, now);

  return (
    <SurfacePlate as="section" padding="md" aria-label={UI_TEXT.idleReward} className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-sm font-bold text-ink">
          <CustomGlyph name="ink" size={18} className="text-gold-lip" />
          {UI_TEXT.idleReward}
        </h2>
        {multiplier > 1 ? (
          <SurfacePlate as="span" tone="elevated" padding="none" className="rounded-full px-2 py-0.5 text-xs font-bold text-learn">
            2× Boost
          </SurfacePlate>
        ) : null}
      </div>
      <p className="text-[26px] leading-none font-extrabold text-ink tabular-nums" data-qa="claimable-ink">
        +{fmt.format(claimable)} <span className="text-base font-bold text-ink-muted">Ink</span>
      </p>
      <p className="text-xs text-ink-muted">
        {fmt.format(Math.round(rate * 10) / 10)} Ink/hr · {capIn > 0 ? `full in ${capIn.toFixed(1)}h` : "full — claim to keep earning"}
      </p>
      <CeramicButton variant="gold" size="md" fullWidth disabled={claimable === 0} onClick={() => claimIdleInk()}>
        {claimable > 0 ? `${UI_TEXT.claim} +${fmt.format(claimable)} ${UI_TEXT.ink}` : UI_TEXT.claim}
      </CeramicButton>
    </SurfacePlate>
  );
}
