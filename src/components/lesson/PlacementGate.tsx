"use client";

import { UI_COPY, uiText } from "@/data/uiCopy";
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
      label={UI_COPY.placement.label}
      onClose={onClose}
      header={
        phase === "running" ? (
          <>
            <ProgressBar value={remaining} max={TOTAL_MS} tone="gold" label={UI_COPY.placement.timeLeft} size="sm" className="flex-1" />
            <span className="w-10 text-right text-sm font-bold text-ink tabular-nums" data-qa="placement-seconds">
              {uiText(UI_COPY.placement.seconds, { n: seconds })}
            </span>
          </>
        ) : null
      }
    >
      {phase === "intro" ? (
        <SurfacePlate tone="elevated" padding="lg" className="flex flex-col gap-4" data-qa="placement-intro">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-well text-ink">
            <CustomGlyph name="bolt" size={26} />
          </span>
          <div>
            <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-ink">{UI_COPY.placement.title}</h1>
            <p className="mt-1 text-[15px] text-ink-muted">
              {uiText(UI_COPY.placement.body, { count: STEPS.length, pass: PLACEMENT_GATE.passScore, seconds: PLACEMENT_GATE.durationSeconds, lesson: lessonLabel(opens.id) })}
            </p>
          </div>
          <CeramicButton variant="learn" size="lg" onClick={begin}>
            {UI_COPY.placement.start}
            <CustomGlyph name="arrowRight" size={20} />
          </CeramicButton>
        </SurfacePlate>
      ) : null}

      {phase === "running" ? (
        <div key={STEPS[index].id} data-qa="placement-step">
          <p className="mb-3 text-center text-sm font-semibold text-ink-muted tabular-nums">
            {uiText(UI_COPY.placement.progress, { n: index + 1, count: STEPS.length })}
          </p>
          <SoundDotMatch step={STEPS[index]} onComplete={answer} instant eyebrow={UI_COPY.placement.eyebrow} />
        </div>
      ) : null}

      {phase === "passed" ? (
        <SurfacePlate tone="elevated" padding="lg" className="flex flex-col gap-4" data-qa="placement-passed">
          <p className="text-sm font-semibold text-mut">
            {uiText(UI_COPY.placement.passed, { score, count: STEPS.length })}
          </p>
          <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-ink">{UI_COPY.placement.welcome}</h1>
          <ul className="flex flex-col gap-1.5 text-[15px] text-ink">
            <li className="flex items-center gap-2">
              <CustomGlyph name="check" size={18} className="text-ink" />
              {uiText(UI_COPY.placement.marked, { lessons: PLACEMENT_GATE.completesLessonIds.map(lessonLabel).join(` ${UI_COPY.read.and} `) })}
            </li>
            {/* Ink and Workbench Charms belong to the Vault game, so they are parked with it. */}
            {!VAULTS_PARKED ? (
              <>
                <li className="flex items-center gap-2">
                  <CustomGlyph name="ink" size={18} className="text-gold-lip" />
                  {uiText(UI_COPY.placement.ink, { ink: PLACEMENT_GATE.inkReward })}
                </li>
                <li className="flex items-center gap-2">
                  <CustomGlyph name="vault" size={18} className="text-play" />
                  {uiText(UI_COPY.placement.charms, { words: PLACEMENT_GATE.autoCharms.map((id) => WORDS[id].english).join(` ${UI_COPY.read.and} `) })}
                </li>
              </>
            ) : null}
          </ul>
          <CeramicButton variant="learn" size="lg" onClick={onClose}>
            {UI_COPY.common.continue}
          </CeramicButton>
        </SurfacePlate>
      ) : null}

      {phase === "failed" ? (
        <SurfacePlate tone="elevated" padding="lg" className="flex flex-col gap-4" data-qa="placement-failed">
          <p className="text-sm font-semibold text-ink-muted">
            {uiText(UI_COPY.placement.progress, { n: score, count: STEPS.length })}
          </p>
          <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-ink">{UI_COPY.placement.startOver}</h1>
          <p className="text-[15px] text-ink-muted">{UI_COPY.placement.startOverBody}</p>
          <CeramicButton href="/learn/L1-1" variant="learn" size="lg">
            {UI_COPY.placement.startLesson}
          </CeramicButton>
          <CeramicButton variant="neutral" onClick={onClose}>
            {UI_COPY.placement.notNow}
          </CeramicButton>
        </SurfacePlate>
      ) : null}
    </FullScreenOverlay>
  );
}
