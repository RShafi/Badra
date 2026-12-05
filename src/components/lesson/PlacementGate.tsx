"use client";

import { useEffect, useRef, useState } from "react";
import { CeramicButton, CustomGlyph, ProgressBar, SurfacePlate } from "@/components/ceramic";
import { LESSONS_BY_ID, PLACEMENT_GATE, lessonLabel } from "@/data/mvpCurriculum";
import { WORDS } from "@/data/mvpLexicon";
import { buildPlacementSteps } from "@/engine/lessonPlan";
import { stopAudio } from "@/lib/audio";
import { VAULTS_PARKED } from "@/lib/featureFlags";
import { useBadraStore } from "@/store/useBadraStore";
import { SoundDotMatch } from "./exercises/SoundDotMatch";
import type { ExerciseOutcome } from "./exercises/useChoiceExercise";
import { FullScreenOverlay } from "./FullScreenOverlay";

type Phase = "intro" | "running" | "passed" | "failed";

const STEPS = buildPlacementSteps();
const TOTAL_MS = PLACEMENT_GATE.durationSeconds * 1000;
const TICK_MS = 250;

/**
 * 60s Placement Gate (SPEC §5): 5 audio-to-word taps. ≥ 4/5 completes L1-1 + L1-2 (+60 Ink in place of
 * their lesson Ink), auto-slots the maktab + maktub charms, and sets Milestone 2.
 */
export function PlacementGate({ onClose }: { onClose: () => void }) {
  const passPlacement = useBadraStore((s) => s.passPlacement);
  const [phase, setPhase] = useState<Phase>("intro");
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [remaining, setRemaining] = useState(TOTAL_MS);
  const deadline = useRef(0);
  const scoreRef = useRef(0);

  useEffect(() => () => stopAudio(), []);

  const done = useRef(false);
  const finish = (finalScore: number) => {
    if (done.current) return;
    done.current = true;
    stopAudio();
    if (finalScore >= PLACEMENT_GATE.passScore && passPlacement(finalScore).ok) setPhase("passed");
    else setPhase("failed");
  };
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  });

  // UI countdown (components may use timers; the engines never do).
  useEffect(() => {
    if (phase !== "running") return;
    const id = window.setInterval(() => {
      const left = Math.max(0, deadline.current - performance.now());
      setRemaining(left);
      if (left === 0) finishRef.current(scoreRef.current);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [phase]);

  const begin = () => {
    deadline.current = performance.now() + TOTAL_MS;
    setRemaining(TOTAL_MS);
    setPhase("running");
  };

  const answer = (outcome: ExerciseOutcome | null) => {
    if (done.current) return;
    const next = scoreRef.current + (outcome?.correct ? 1 : 0);
    scoreRef.current = next;
    setScore(next);
    if (index + 1 >= STEPS.length) finish(next);
    else setIndex(index + 1);
  };


  const seconds = Math.ceil(remaining / 1000);
  const opens = LESSONS_BY_ID[PLACEMENT_GATE.opensLessonId];

  return (
    <FullScreenOverlay keys={{ onEnter: phase === "intro" ? begin : phase === "running" ? undefined : onClose }}
      label="Placement check"
      onClose={onClose}
      header={
        phase === "running" ? (
          <>
            <ProgressBar value={remaining} max={TOTAL_MS} tone="gold" label="Time left" size="sm" className="flex-1" />
            <span className="w-10 text-right text-sm font-bold text-ink tabular-nums" data-qa="placement-seconds">
              {seconds}s
            </span>
          </>
        ) : null
      }
    >
      {phase === "intro" ? (
        <SurfacePlate tone="elevated" padding="lg" className="flex flex-col gap-4" data-qa="placement-intro">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-divider bg-surface text-learn">
            <CustomGlyph name="bolt" size={26} />
          </span>
          <div>
            <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-ink">Already read Arabic?</h1>
            <p className="mt-1 text-[15px] text-ink-muted">
              Hear {STEPS.length} words and tap each one. Get {PLACEMENT_GATE.passScore} of {STEPS.length} in{" "}
              {PLACEMENT_GATE.durationSeconds} seconds to skip ahead to Lesson {lessonLabel(opens.id)}.
            </p>
          </div>
          <CeramicButton variant="learn" size="lg" onClick={begin}>
            Start the 60s check
            <CustomGlyph name="arrowRight" size={20} />
          </CeramicButton>
        </SurfacePlate>
      ) : null}

      {phase === "running" ? (
        <div key={STEPS[index].id} data-qa="placement-step">
          <p className="mb-3 text-center text-sm font-semibold text-ink-muted tabular-nums">
            {index + 1} of {STEPS.length}
          </p>
          <SoundDotMatch step={STEPS[index]} onComplete={answer} instant eyebrow="Placement" />
        </div>
      ) : null}

      {phase === "passed" ? (
        <SurfacePlate tone="elevated" padding="lg" className="flex flex-col gap-4" data-qa="placement-passed">
          <p className="text-sm font-semibold text-learn">
            {score} of {STEPS.length} — you can skip ahead
          </p>
          <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-ink">Welcome in</h1>
          <ul className="flex flex-col gap-1.5 text-[15px] text-ink">
            <li className="flex items-center gap-2">
              <CustomGlyph name="check" size={18} className="text-learn" />
              Lessons {PLACEMENT_GATE.completesLessonIds.map(lessonLabel).join(" and ")} marked complete
            </li>
            {/* Ink and Workbench Charms belong to the Vault game, so they are parked with it. */}
            {!VAULTS_PARKED ? (
              <>
                <li className="flex items-center gap-2">
                  <CustomGlyph name="ink" size={18} className="text-gold-lip" />+{PLACEMENT_GATE.inkReward} Ink
                </li>
                <li className="flex items-center gap-2">
                  <CustomGlyph name="vault" size={18} className="text-play" />
                  {PLACEMENT_GATE.autoCharms.map((id) => WORDS[id].english).join(" and ")} slotted as Workbench Charms
                </li>
              </>
            ) : null}
          </ul>
          <CeramicButton variant="learn" size="lg" onClick={onClose}>
            Continue
          </CeramicButton>
        </SurfacePlate>
      ) : null}

      {phase === "failed" ? (
        <SurfacePlate tone="elevated" padding="lg" className="flex flex-col gap-4" data-qa="placement-failed">
          <p className="text-sm font-semibold text-ink-muted">
            {score} of {STEPS.length}
          </p>
          <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-ink">Let&apos;s start from the first lesson</h1>
          <p className="text-[15px] text-ink-muted">It only takes a few minutes, and it&apos;s where your first root appears.</p>
          <CeramicButton href="/learn/L1-1" variant="learn" size="lg">
            Start lesson 1-1
          </CeramicButton>
          <CeramicButton variant="neutral" onClick={onClose}>
            Not now
          </CeramicButton>
        </SurfacePlate>
      ) : null}
    </FullScreenOverlay>
  );
}
