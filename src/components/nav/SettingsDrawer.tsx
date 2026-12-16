"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useRef } from "react";
import { CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { UiLabelText } from "@/components/UiLabelText";
import type { UiTier } from "@/engine/gameTypes";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { setTheme, useTheme, type ThemeName } from "@/lib/theme";
import { getLabel } from "@/lib/uiLabels";
import { useDevModeStore } from "@/store/devMode";
import { selectUiTier, useBadraStore } from "@/store/useBadraStore";

/** The hidden Dev tools gesture: this many taps on the Settings title, each within this gap of the last. */
const DEV_TAPS = 5;
const DEV_TAP_GAP_MS = 600;

const THEMES: ReadonlyArray<{ value: ThemeName; label: string }> = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
];

const TIERS: ReadonlyArray<{ value: UiTier | null; label: string; hint: string }> = [
  { value: null, label: "Auto", hint: "Grows with your word count" },
  { value: 1, label: "Tier 1", hint: "Plain English" },
  { value: 2, label: "Tier 2", hint: "English + Arabic" },
  { value: 3, label: "Tier 3", hint: "Arabic terms" },
];

/**
 * Settings (SPEC §9 / S4-02, §12): Appearance (Dark / Light, saved on this device), Sound toggle, "Auto-play listening drills" (default off), manual UI language tier (Auto / 1 / 2 / 3), and an honest
 * note on what Badra teaches. Opens from the top bar's settings button.
 *
 * Hidden: five quick taps on the "Settings" title reveal the Dev tools for this tab (the QA drawer), and then
 * the "Dev Mode (Unlock All)" switch shows here too. Nothing about it is visible to a learner otherwise.
 */
export function SettingsDrawer({ onClose }: { onClose: () => void }) {
  const soundEnabled = useBadraStore((s) => s.soundEnabled);
  const setSoundEnabled = useBadraStore((s) => s.setSoundEnabled);
  const autoPlayDrills = useBadraStore((s) => s.autoPlayDrills);
  const setAutoPlayDrills = useBadraStore((s) => s.setAutoPlayDrills);
  const override = useBadraStore((s) => s.uiTierOverride);
  const setOverride = useBadraStore((s) => s.setUiTierOverride);
  const tier = useBadraStore(selectUiTier);
  const reduced = useReducedMotion();
  const theme = useTheme();
  const toolsRevealed = useDevModeStore((s) => s.toolsRevealed || s.devMode);
  const revealTools = useDevModeStore((s) => s.revealTools);
  const devMode = useDevModeStore((s) => s.devMode);
  const toggleDevMode = useDevModeStore((s) => s.toggleDevMode);
  // A run of quick taps: a pause longer than the gap starts the count again.
  const taps = useRef({ count: 0, last: 0 });
  const onTitleTap = () => {
    const t = Date.now();
    const run = taps.current;
    run.count = t - run.last <= DEV_TAP_GAP_MS ? run.count + 1 : 1;
    run.last = t;
    if (run.count >= DEV_TAPS) {
      run.count = 0;
      revealTools();
    }
  };
  useLessonKeys({ onEscape: onClose, onEnter: onClose }, { modal: true });

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-scrim" onClick={onClose} data-qa="settings-backdrop">
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="flex h-full w-full max-w-sm flex-col gap-5 overflow-y-auto border-l border-divider bg-canvas px-5 py-5"
        initial={reduced ? false : { x: "100%" }}
        animate={{ x: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
        data-qa="settings-drawer"
      >
        <div className="flex items-center justify-between">
          <h2 id="settings-title" className="text-xl font-extrabold text-ink select-none" onClick={onTitleTap} data-qa="settings-title">
            Settings
          </h2>
          <button type="button" onClick={onClose} className="flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-[15px] font-bold text-ink-muted hover:text-ink">
            Close
            <span aria-hidden className="hidden text-xs font-semibold lg:inline">
              Esc
            </span>
          </button>
        </div>

        <section className="flex flex-col gap-2" aria-labelledby="theme-heading">
          <h3 id="theme-heading" className="text-sm font-bold text-ink">
            Appearance
          </h3>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Appearance">
            {THEMES.map((t) => (
              <CeramicButton
                key={t.value}
                size="sm"
                role="radio"
                aria-checked={theme === t.value}
                variant={theme === t.value ? "learn" : "neutral"}
                onClick={() => setTheme(t.value)}
                data-qa={`theme-${t.value}`}
              >
                {t.label}
              </CeramicButton>
            ))}
          </div>
          <p className="text-sm text-ink-muted">Your choice is saved on this device.</p>
        </section>

        <section className="flex flex-col gap-2" aria-labelledby="sound-heading">
          <h3 id="sound-heading" className="flex items-center gap-2 text-sm font-bold text-ink">
            <CustomGlyph name="speaker" size={18} />
            Sound
          </h3>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Sound">
            {[true, false].map((on) => (
              <CeramicButton
                key={String(on)}
                size="sm"
                role="radio"
                aria-checked={soundEnabled === on}
                variant={soundEnabled === on ? "learn" : "neutral"}
                onClick={() => setSoundEnabled(on)}
                data-sound={on ? "on" : "off"}
              >
                {on ? "On" : "Off"}
              </CeramicButton>
            ))}
          </div>
          <p className="text-sm text-ink-muted">Sounds play only when you tap a speaker button or press Space.</p>
        </section>

        <section className="flex flex-col gap-2" aria-labelledby="autoplay-heading">
          <h3 id="autoplay-heading" className="text-sm font-bold text-ink">
            Auto-play listening drills
          </h3>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Auto-play listening drills">
            {[false, true].map((on) => (
              <CeramicButton
                key={String(on)}
                size="sm"
                role="radio"
                aria-checked={autoPlayDrills === on}
                variant={autoPlayDrills === on ? "learn" : "neutral"}
                onClick={() => setAutoPlayDrills(on)}
                data-autoplay={on ? "on" : "off"}
              >
                {on ? "On" : "Off"}
              </CeramicButton>
            ))}
          </div>
          <p className="text-sm text-ink-muted">When on, a “which word did you hear?” drill plays its sound once as it opens.</p>
        </section>

        <section className="flex flex-col gap-2" aria-labelledby="tier-heading">
          <h3 id="tier-heading" className="text-sm font-bold text-ink">
            Language level for labels
          </h3>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Language level">
            {TIERS.map((t) => (
              <CeramicButton
                key={t.label}
                size="sm"
                role="radio"
                aria-checked={override === t.value}
                variant={override === t.value ? "learn" : "neutral"}
                onClick={() => setOverride(t.value)}
                className="h-auto min-h-14 flex-col gap-0 py-1.5"
                data-tier={t.value ?? "auto"}
              >
                <span>{t.label}</span>
                <span className="text-[11px] font-semibold opacity-80">{t.hint}</span>
              </CeramicButton>
            ))}
          </div>
          <SurfacePlate padding="sm" className="flex items-center justify-between gap-2 px-3 text-sm text-ink-muted">
            Preview
            <span className="font-bold text-ink" data-qa="tier-preview">
              <UiLabelText label={getLabel("root", tier)} /> · <UiLabelText label={getLabel("pattern", tier)} />
            </span>
          </SurfacePlate>
        </section>

        {toolsRevealed ? (
          <section className="flex flex-col gap-2 border-t border-divider pt-4" aria-labelledby="dev-heading" data-qa="settings-dev">
            <h3 id="dev-heading" className="text-sm font-bold text-ink">
              Dev tools
            </h3>
            <CeramicButton
              size="sm"
              role="switch"
              aria-checked={devMode}
              variant={devMode ? "learn" : "neutral"}
              onClick={toggleDevMode}
              className="justify-between"
              data-qa="settings-dev-mode-switch"
            >
              <span>Dev Mode (Unlock All)</span>
              <span className="text-xs font-extrabold">{devMode ? "ON" : "OFF"}</span>
            </CeramicButton>
            <p className="text-sm text-ink-muted">Opens every lesson and root for testing. Nothing is saved while it is on; your progress stays as it is.</p>
          </section>
        ) : null}

        <p className="text-sm text-ink-muted" data-qa="msa-note">
          Badra teaches high-frequency everyday Modern Standard Arabic (MSA) — the shared written and formal Arabic, not a regional dialect.
        </p>
      </motion.aside>
    </div>
  );
}
