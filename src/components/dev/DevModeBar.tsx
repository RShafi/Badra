"use client";

import type { ReactNode } from "react";
import { CeramicButton } from "@/components/ceramic";
import { cn } from "@/lib/cn";
import { useDevModeStore } from "@/store/devMode";

/**
 * The slim "DEV MODE" strip shown on every screen while Dev Mode is on (app header and lesson header): a flat
 * pill, optional dev controls (the lesson step jumper), and a 1-tap "Exit Dev" back to the exact learner
 * experience. Renders nothing when Dev Mode is off.
 */
export function DevModeBar({ children, className }: { children?: ReactNode; className?: string }) {
  const devMode = useDevModeStore((s) => s.devMode);
  const exitDev = useDevModeStore((s) => s.exitDev);
  if (!devMode) return null;
  return (
    <div className={cn("flex min-h-11 items-center gap-2", className)} data-qa="dev-mode-bar">
      <span
        className="flex h-7 shrink-0 items-center rounded-full border border-gold-lip bg-[color-mix(in_srgb,var(--gold)_22%,var(--surface-elevated))] px-2.5 text-xs font-extrabold tracking-[0.08em] text-ink"
        title="Dev Mode: every lesson and root is open. Nothing you do here changes your progress."
        data-qa="dev-mode-pill"
      >
        DEV MODE
      </span>
      <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>
      <CeramicButton size="sm" variant="neutral" onClick={exitDev} className="shrink-0" data-qa="dev-exit">
        Exit Dev
      </CeramicButton>
    </div>
  );
}
