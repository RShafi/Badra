"use client";

import { useEffect, useState, type ReactNode } from "react";
import { DevQaDrawer } from "@/components/dev/DevQaDrawer";
import { NavShell } from "@/components/nav/NavShell";
import { SettingsDrawer } from "@/components/nav/SettingsDrawer";
import { useNow } from "@/hooks/useNow";
import { setAudioEnabled } from "@/lib/audio";
import { VAULTS_PARKED } from "@/lib/featureFlags";
import { selectWordCount, useBadraStore } from "@/store/useBadraStore";

/** Client root: loads persisted state, keeps time-based milestones fresh, and wires the nav. */
export function AppShell({ children }: { children: ReactNode }) {
  const hydrated = useBadraStore((s) => s.hasHydrated);
  const milestone = useBadraStore((s) => s.milestone);
  const ink = useBadraStore((s) => s.ink);
  const words = useBadraStore(selectWordCount);
  const refresh = useBadraStore((s) => s.refresh);
  const soundEnabled = useBadraStore((s) => s.soundEnabled);
  const now = useNow();
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    void useBadraStore.persist.rehydrate();
  }, []);

  // The audio mutex follows the persisted Sound setting.
  useEffect(() => {
    setAudioEnabled(soundEnabled);
  }, [soundEnabled]);

  // Time-based triggers (e.g. first FSRS review due → Milestone 3) re-check on every clock tick.
  useEffect(() => {
    if (hydrated && now !== null) refresh();
  }, [hydrated, now, refresh]);

  return (
    <>
      <NavShell
        milestone={hydrated ? milestone : 0}
        words={hydrated ? words : null}
        // Ink only buys things in the Vault game, so its counter is parked with it.
        ink={VAULTS_PARKED ? undefined : hydrated ? ink : null}
        onOpenSettings={hydrated ? () => setSettingsOpen(true) : undefined}
      >
        {children}
      </NavShell>
      {settingsOpen ? <SettingsDrawer onClose={() => setSettingsOpen(false)} /> : null}
      <DevQaDrawer />
    </>
  );
}
