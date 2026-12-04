"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { currentClaimableInk } from "@/engine/gameState";
import type { Milestone, UiTier } from "@/engine/gameTypes";
import { quickReviewQueue } from "@/engine/heroState";
import { HOUR_MS } from "@/engine/idleEconomy";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { useNow } from "@/hooks/useNow";
import { cn } from "@/lib/cn";
import { useDevMode } from "@/lib/devMode";
import { DEV_CLOCK_STEP_MS, selectUiTier, selectWordCount, useBadraStore } from "@/store/useBadraStore";

const MILESTONES: Milestone[] = [0, 1, 2, 3, 4];
const TIERS: Array<UiTier | null> = [null, 1, 2, 3];

function Row({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="font-bold text-ink tabular-nums" data-qa={label}>
        {value}
      </dd>
    </div>
  );
}

/** Hidden QA harness (SPEC §9). Rendered only with `?dev=1`. */
export function DevQaDrawer() {
  const enabled = useDevMode();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // "Reset all progress" needs a second tap ("Confirm reset?"); closing the drawer cancels it.
  const [confirmReset, setConfirmReset] = useState(false);
  const toggle = (next: boolean) => {
    setOpen(next);
    setConfirmReset(false);
  };
  const resetAll = () => {
    if (!confirmReset) return setConfirmReset(true);
    store.dev.reset();
    toggle(false);
    router.push("/");
  };
  const store = useBadraStore();
  const tier = useBadraStore(selectUiTier);
  const words = useBadraStore(selectWordCount);
  const now = useNow();
  // While open, the drawer is modal for shortcuts: Esc closes it, lesson keys underneath stay quiet.
  useLessonKeys({ onEscape: () => toggle(false) }, { enabled: enabled && open, modal: true });

  if (!enabled) return null;

  const claimable = now === null ? 0 : currentClaimableInk(store, now);
  const due = now === null ? 0 : quickReviewQueue(store, now).length;

  return (
    <div className="fixed right-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-end gap-2 lg:right-6 lg:bottom-6">
      {open ? (
        <SurfacePlate
          tone="elevated"
          padding="sm"
          className="max-h-[70dvh] w-[19rem] overflow-y-auto text-sm"
          aria-label="Dev QA harness"
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-extrabold text-ink">Dev QA</h2>
            <span className="text-xs text-ink-muted">?dev=1</span>
          </div>

          <dl className="mb-4 flex flex-col gap-1 rounded-xl border border-divider bg-surface p-3 text-xs">
            <Row label="Milestone" value={store.milestone} />
            <Row label="UI tier" value={`${tier}${store.uiTierOverride === null ? " (auto)" : " (override)"}`} />
            <Row label="Words" value={words} />
            <Row label="Ink" value={store.ink} />
            <Row label="Claimable" value={claimable} />
            <Row label="Due cards" value={due} />
            <Row label="Vault cracked" value={store.highestVaultCleared} />
            <Row label="Clock offset" value={`+${Math.round(store.devClockOffsetMs / HOUR_MS)}h`} />
          </dl>

          <section className="mb-3">
            <h3 className="mb-1.5 text-xs font-bold text-ink-muted">Jump to milestone</h3>
            <div className="grid grid-cols-5 gap-1.5">
              {MILESTONES.map((m) => (
                <CeramicButton
                  key={m}
                  size="sm"
                  variant={store.milestone === m ? "learn" : "neutral"}
                  aria-label={`Jump to Milestone ${m}`}
                  onClick={() => store.dev.jumpToMilestone(m)}
                >
                  M{m}
                </CeramicButton>
              ))}
            </div>
          </section>

          <section className="mb-3 grid grid-cols-2 gap-1.5">
            <CeramicButton size="sm" variant="gold" onClick={() => store.dev.addInk(500)}>
              +500 Ink
            </CeramicButton>
            <CeramicButton size="sm" onClick={() => store.dev.advanceClock(DEV_CLOCK_STEP_MS)}>
              Clock +6h
            </CeramicButton>
            <CeramicButton size="sm" onClick={() => store.dev.forceDue(6)}>
              Force 6 due
            </CeramicButton>
            <CeramicButton size="sm" variant="gold" onClick={() => store.claimIdleInk()}>
              Claim Ink
            </CeramicButton>
          </section>

          <section className="mb-3">
            <h3 className="mb-1.5 text-xs font-bold text-ink-muted">UI tier</h3>
            <div className="grid grid-cols-4 gap-1.5">
              {TIERS.map((t) => (
                <CeramicButton
                  key={String(t)}
                  size="sm"
                  variant={store.uiTierOverride === t ? "learn" : "neutral"}
                  aria-label={t === null ? "UI tier auto" : `UI tier ${t}`}
                  onClick={() => store.setUiTierOverride(t)}
                >
                  {t === null ? "Auto" : `T${t}`}
                </CeramicButton>
              ))}
            </div>
          </section>

          <section className="mb-3 grid grid-cols-1 gap-1.5">
            <CeramicButton size="sm" href="/battle?dev=1" data-qa="dev-battle">
              Vaults (parked)
            </CeramicButton>
          </section>

          <CeramicButton
            size="sm"
            fullWidth
            variant={confirmReset ? "play" : "neutral"}
            className={confirmReset ? undefined : "text-error"}
            onClick={resetAll}
            data-qa="dev-reset"
            data-confirm={confirmReset ? "1" : "0"}
          >
            {confirmReset ? "Confirm reset?" : "Reset all progress"}
          </CeramicButton>
        </SurfacePlate>
      ) : null}

      <CeramicButton
        size="sm"
        variant={open ? "learn" : "neutral"}
        aria-expanded={open}
        aria-label={open ? "Close Dev QA" : "Open Dev QA"}
        onClick={() => toggle(!open)}
        data-qa="dev-toggle"
        className={cn("gap-1.5")}
      >
        <CustomGlyph name="bolt" size={16} />
        QA
      </CeramicButton>
    </div>
  );
}
