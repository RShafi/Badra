"use client";

import { useEffect, type ReactNode } from "react";
import { DevQaDrawer } from "@/components/dev/DevQaDrawer";
import { NavShell } from "@/components/nav/NavShell";
import { useNow } from "@/hooks/useNow";
import { setAudioEnabled } from "@/lib/audio";
import { selectWordCount, useBadraStore } from "@/store/useBadraStore";

/** Client root: loads persisted state, keeps time-based milestones fresh, and wires the nav. */
export function AppShell({ children }: { children: ReactNode }) {
  const hydrated = useBadraStore((s) => s.hydrated);
  const milestone = useBadraStore((s) => s.milestone);
  const ink = useBadraStore((s) => s.ink);
  const words = useBadraStore(selectWordCount);
  const refresh = useBadraStore((s) => s.refresh);
  const soundEnabled = useBadraStore((s) => s.soundEnabled);
  const now = useNow();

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
      <NavShell milestone={hydrated ? milestone : 0} words={hydrated ? words : null} ink={hydrated ? ink : null}>
        {children}
      </NavShell>
      <DevQaDrawer />
    </>
  );
}
