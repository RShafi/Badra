"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArabicText, CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { ROLE_TONE } from "@/components/ceramic/ArabicText";
import { getWordClusterRoles, hasNuqat, isNonConnector, segmentLetters, type LetterRole } from "@/engine/arabicUtils";
import { playAudio } from "@/lib/audio";
import { cn } from "@/lib/cn";

/**
 * Cursive Morph choreography (SPEC §8), using real Scheherazade New glyphs (no hand-drawn paths):
 *   1. Isolated ceramic letter tiles slide together. Non-connectors (ا د ذ ر ز و) carry a crisp flat
 *      stopper on their left edge; connectors carry an open golden notch.
 *   2. The joined word is revealed by a right-to-left baseline sweep with a golden ligature bridge.
 *   3. The *nuqat* pulse. Audio is tap-to-play (v0.1.8): the first run is silent; the Hear it button
 *      replays the morph with the word, strictly after the sweep, and the pulse fires on audio onset.
 *   4. Done: the word and its letter chips settle to their semantic roles from the shared rule
 *      (`getWordClusterRoles`): every root letter gold (dotted or not, so ك and ح light up like ت and ب),
 *      pattern letters green. The dot pulse is transient and never decides the final colors.
 */
type Phase = "tiles" | "sweep" | "nuqat" | "done";

type CursiveMorphStageProps = {
  /** Vetted voweled word (from mvpLexicon.ts). */
  word: string;
  /** Manifest audio key, played after the sweep of a run the learner started (Hear it). */
  audioKey?: string;
  /** Colors the root (gold) and pattern (green) letters in the final form. */
  rootLetters?: readonly string[];
  /** The word's vetted pattern template, so the root letters come from its ف / ع / ل slots. */
  template?: string;
  /** Fires once the first full run (sweep + nuqat) finishes. */
  onDone?: () => void;
  /** Counted by the caller as an audio replay. */
  onReplay?: () => void;
  size?: "md" | "lg";
  className?: string;
};

const TILE_MS = 650;
const SWEEP_MS = 900;
/** If audio never reports onset (muted / no voice), the pulse still follows the sweep. */
const ONSET_FALLBACK_MS = 700;
const NUQAT_MS = 900;

const WORD_SIZE = { md: "text-[56px]", lg: "text-[72px]" } as const;

export function CursiveMorphStage({ word, audioKey, rootLetters, template, onDone, onReplay, size = "lg", className }: CursiveMorphStageProps) {
  const reduced = useReducedMotion() ?? false;
  const [phase, setPhase] = useState<Phase>("tiles");
  const [run, setRun] = useState(0);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });

  const clusters = segmentLetters(word);
  const roles: LetterRole[] = rootLetters
    ? getWordClusterRoles(word, rootLetters, { template }).map((c) => c.role)
    : clusters.map(() => "plain");
  const toneOf = (i: number) => ROLE_TONE[roles[i]];
  const roleColor = (i: number) => (toneOf(i) === "gold" ? "var(--gold-lip)" : toneOf(i) === "learn" ? "var(--learn)" : "var(--ink)");

  // Phase 1 → 2: tiles slide together, then the joined word sweeps in.
  useEffect(() => {
    if (phase !== "tiles") return;
    const t = window.setTimeout(() => setPhase("sweep"), reduced ? 0 : TILE_MS + clusters.length * 60);
    return () => window.clearTimeout(t);
  }, [phase, run, reduced, clusters.length]);

  // Phase 2 → 3: on a tapped run, audio starts only after the sweep; nuqat pulse on onset (or a short fallback).
  useEffect(() => {
    if (phase !== "sweep") return;
    let pulsed = false;
    let cancelled = false;
    let fallback: number | undefined;
    const pulse = () => {
      if (pulsed || cancelled) return;
      pulsed = true;
      setPhase("nuqat");
    };
    // The first run (on entry) is silent; only a run the learner asked for plays the word.
    const withAudio = Boolean(audioKey) && run > 0;
    const sweepTimer = window.setTimeout(() => {
      if (audioKey && withAudio) {
        void playAudio(audioKey, { onStart: pulse }).then((outcome) => {
          if (outcome !== "aborted") pulse();
        });
      }
      fallback = window.setTimeout(pulse, withAudio ? ONSET_FALLBACK_MS : 0);
    }, reduced ? 0 : SWEEP_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(sweepTimer);
      if (fallback !== undefined) window.clearTimeout(fallback);
    };
  }, [phase, run, audioKey, reduced]);

  // Phase 3 → done.
  useEffect(() => {
    if (phase !== "nuqat") return;
    const t = window.setTimeout(() => {
      setPhase("done");
      if (!doneRef.current) {
        doneRef.current = true;
        onDoneRef.current?.();
      }
    }, reduced ? 0 : NUQAT_MS);
    return () => window.clearTimeout(t);
  }, [phase, reduced]);

  const replay = useCallback(() => {
    onReplay?.();
    setRun((r) => r + 1);
    setPhase("tiles");
  }, [onReplay]);

  const joined = phase !== "tiles";

  return (
    <SurfacePlate tone="elevated" padding="md" className={cn("flex flex-col items-center gap-4", className)} aria-label="Word morph">
      <div className="relative flex min-h-[150px] w-full items-center justify-center overflow-hidden" data-phase={phase}>
        {!joined ? (
          <div dir="rtl" className="flex items-end justify-center gap-2" key={`tiles-${run}`} aria-hidden>
            {clusters.map((cluster, i) => {
              const last = i === clusters.length - 1;
              const stopper = isNonConnector(cluster);
              const spread = (i - (clusters.length - 1) / 2) * 26;
              return (
                <motion.span
                  key={i}
                  initial={reduced ? false : { x: -spread, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ duration: TILE_MS / 1000, delay: i * 0.06, ease: "easeOut" }}
                  className={cn(
                    "relative flex h-20 w-16 items-center justify-center rounded-xl border border-divider bg-surface",
                    !last && stopper && "border-l-[3px] border-l-ink rounded-l-sm",
                  )}
                  data-edge={last ? "end" : stopper ? "stopper" : "notch"}
                >
                  <ArabicText variant="calligraphy" className="text-[38px] text-ink">
                    {cluster}
                  </ArabicText>
                  {!last && !stopper ? (
                    <span className="absolute top-1/2 -left-[7px] h-4 w-[7px] -translate-y-1/2 rounded-l-full bg-gold" />
                  ) : null}
                </motion.span>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center" key={`word-${run}`}>
            <div className="relative">
            <motion.div
              initial={reduced ? false : { clipPath: "inset(0 0 0 100%)" }}
              animate={{ clipPath: "inset(0 0 0 0%)" }}
              transition={{ duration: SWEEP_MS / 1000, ease: "easeInOut" }}
            >
              <ArabicText variant="calligraphy" className={cn(WORD_SIZE[size], "block px-2 text-ink")}>
                {clusters.map((text, i) => {
                  const dotted = phase !== "sweep" && hasNuqat(text);
                  return (
                    <motion.span
                      key={i}
                      animate={
                        phase === "nuqat" && dotted
                          ? { color: ["var(--ink)", "var(--gold-lip)", "var(--ink)"] }
                          : { color: phase === "done" ? roleColor(i) : "var(--ink)" }
                      }
                      transition={{ duration: phase === "nuqat" ? NUQAT_MS / 1000 : 0.3 }}
                      data-nuqat={dotted ? "1" : undefined}
                      data-role={rootLetters ? roles[i] : undefined}
                    >
                      {text}
                    </motion.span>
                  );
                })}
              </ArabicText>
            </motion.div>
            {/* Golden ligature bridge: grows right→left along the baseline with the sweep, then fades. */}
            <motion.span
              aria-hidden
              className="absolute inset-x-2 bottom-[30%] h-[3px] origin-right rounded-full bg-gold"
              initial={reduced ? { scaleX: 1, opacity: 0 } : { scaleX: 0, opacity: 0.9 }}
              animate={{ scaleX: 1, opacity: phase === "sweep" ? 0.9 : 0 }}
              transition={{ scaleX: { duration: SWEEP_MS / 1000, ease: "easeInOut" }, opacity: { duration: 0.4 } }}
              data-qa="golden-bridge"
            />
            </div>
            {/* Letter chips: during the *nuqat* pulse the dotted letters' chips bounce; once done, every chip
                settles to its role (root gold, pattern green), never to whether it has dots. */}
            <div dir="rtl" className="mt-1 flex justify-center gap-1.5" aria-hidden data-qa="nuqat-chips">
              {clusters.map((cluster, i) => {
                const dotted = hasNuqat(cluster);
                const tone = phase === "done" ? toneOf(i) : undefined;
                return (
                  <motion.span
                    key={i}
                    initial={false}
                    animate={phase === "nuqat" && dotted && !reduced ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                    transition={{ duration: NUQAT_MS / 1000, ease: "easeOut" }}
                    className={cn(
                      "flex h-11 w-9 items-center justify-center rounded-lg border transition-colors duration-300",
                      tone === "gold"
                        ? "border-gold-lip bg-[color-mix(in_srgb,var(--gold)_24%,var(--surface-elevated))]"
                        : tone === "learn"
                          ? "border-learn bg-surface"
                          : "border-divider bg-surface",
                    )}
                    data-chip-role={phase === "done" ? roles[i] : undefined}
                  >
                    <ArabicText variant="calligraphy" className={cn("text-[22px]", tone === "learn" ? "text-learn" : "text-ink")}>
                      {cluster}
                    </ArabicText>
                  </motion.span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <CeramicButton size="sm" variant="neutral" onClick={replay} aria-label="Hear the word" data-qa="morph-hear">
        <CustomGlyph name="speaker" size={18} />
        Hear it
      </CeramicButton>
    </SurfacePlate>
  );
}
