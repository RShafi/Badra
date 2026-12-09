"use client";

import { MotionConfig } from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { DevModeBar } from "@/components/dev/DevModeBar";
import { DevQaDrawer } from "@/components/dev/DevQaDrawer";
import { BoostPill } from "@/components/mastery/BoostPill";
import { NavShell } from "@/components/nav/NavShell";
import { SettingsDrawer } from "@/components/nav/SettingsDrawer";
import { useNow } from "@/hooks/useNow";
import { setAudioEnabled } from "@/lib/audio";
import { VAULTS_PARKED } from "@/lib/featureFlags";
import { hydrateDevMode } from "@/store/devMode";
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
  const pathname = usePathname();

  useEffect(() => {
    // Dev Mode first, so a lesson deep link decides its access with it already known.
    hydrateDevMode();
    void useBadraStore.persist.rehydrate();
  }, []);

  // Dev Mode / the QA drawer: read after mount (hydration-safe) and again on every route change (`?dev=1`).
  useEffect(() => {
    hydrateDevMode();
  }, [pathname]);

  // The audio mutex follows the persisted Sound setting.
  useEffect(() => {
    setAudioEnabled(soundEnabled);
  }, [soundEnabled]);

  // Time-based triggers (e.g. first FSRS review due → Milestone 3) re-check on every clock tick.
  useEffect(() => {
    if (hydrated && now !== null) refresh();
  }, [hydrated, now, refresh]);

  return (
    // Every framer animation follows the device's reduce-motion setting.
    <MotionConfig reducedMotion="user">
      <NavShell
        milestone={hydrated ? milestone : 0}
        words={hydrated ? words : null}
        // Ink only buys things in the Vault game, so its counter is parked with it.
        ink={VAULTS_PARKED ? undefined : hydrated ? ink : null}
        onOpenSettings={hydrated ? () => setSettingsOpen(true) : undefined}
        boostPill={<BoostPill compact />}
        devBanner={<DevModeBar className="sticky top-14 z-20 mx-auto w-full max-w-[1320px] border-b border-divider bg-canvas px-3.5 py-1 sm:px-5 lg:px-8" />}
      >
        {children}
      </NavShell>
      {settingsOpen ? <SettingsDrawer onClose={() => setSettingsOpen(false)} /> : null}
      <DevQaDrawer />
    </MotionConfig>
  );
}
