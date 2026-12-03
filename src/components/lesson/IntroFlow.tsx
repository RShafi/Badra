"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArabicText, CeramicButton, CustomGlyph, ProgressBar, SurfacePlate, WordTile } from "@/components/ceramic";
import { wordAudioKey } from "@/data/audioManifest";
import { INTRO_COPY } from "@/data/lessonCopy";
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { playAudio, stopAudio } from "@/lib/audio";
import { useBadraStore } from "@/store/useBadraStore";
import { ExerciseFooter, ExercisePrompt, ListenButton, OptionButton, OptionGrid } from "./exercises/ExerciseParts";
import { useChoiceExercise } from "./exercises/useChoiceExercise";
import { TeachFrame } from "./TeachBeat";

const STEPS = 3;
const KTB = ROOTS.ktb.letters;
const BODY = "block text-[17px] leading-relaxed font-bold text-ink lg:text-lg";

/**
 * First-time intro ("Before Lesson 1-1"), verbatim copy from `INTRO_COPY`:
 * 1 hear kataba / kātib / maktab with K-T-B colored · 2 guess maktūb by ear · 3 not every word has a root → Lesson 1.
 * Finishing or leaving marks it seen; `/learn` offers "Replay intro".
 */
export function IntroFlow() {
  const router = useRouter();
  const markIntroSeen = useBadraStore((s) => s.markIntroSeen);
  const [step, setStep] = useState(0);
  useEffect(() => () => stopAudio(), []);

  const leave = (href: string) => {
    markIntroSeen();
    router.push(href);
  };
  useLessonKeys({ onEscape: () => leave("/learn") });

  return (
    <div className="flex min-h-[100dvh] flex-col bg-canvas">
      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-divider bg-canvas px-4 lg:px-8">
        <button type="button" onClick={() => leave("/learn")} className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-[15px] font-bold text-ink-muted hover:text-ink">
          <CustomGlyph name="arrowRight" size={20} className="rotate-180" />
          Exit
        </button>
        <ProgressBar value={step} max={STEPS} label="Intro progress" size="sm" className="flex-1" />
        <span className="hidden text-sm font-semibold text-ink-muted sm:inline">Before Lesson 1-1</span>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))] lg:py-10" data-qa="intro" data-intro-step={step + 1}>
        {step === 0 ? <ThreeWords key="s1" onContinue={() => setStep(1)} /> : null}
        {step === 1 ? <GuessByEar key="s2" onContinue={() => setStep(2)} /> : null}
        {step === 2 ? (
          <TeachFrame key="s3" eyebrow="One more thing" title={<span className={BODY}>{INTRO_COPY.step3.body}</span>} onContinue={() => leave("/learn/L1-1")} continueLabel={INTRO_COPY.step3.cta}>
            <span />
          </TeachFrame>
        ) : null}
      </main>
    </div>
  );
}

/** Step 1: three K-T-B words, root letters colored; played in order (tap any tile to hear it again). */
function ThreeWords({ onContinue }: { onContinue: () => void }) {
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const playAll = async () => {
    for (const [i, id] of INTRO_COPY.step1.wordIds.entries()) {
      if (!alive.current) return;
      if (i > 0) await new Promise<void>((r) => window.setTimeout(r, 350));
      if (!alive.current || (await playAudio(wordAudioKey(id))) !== "ended") return;
    }
  };
  useLessonKeys({ onSpace: () => void playAll() });
  return (
    <TeachFrame eyebrow="Before Lesson 1-1" title={<span className={BODY}>{INTRO_COPY.step1.body}</span>} onContinue={onContinue}>
      <div className="flex flex-wrap justify-center gap-3" data-qa="intro-words">
        {INTRO_COPY.step1.wordIds.map((id) => (
          <WordTile
            key={id}
            stars={1}
            voweled={WORDS[id].voweled}
            english={WORDS[id].english}
            rootLetters={KTB}
            showStars={false}
            size="lg"
            onClick={() => void playAudio(wordAudioKey(id))}
            aria-label={`Hear ${WORDS[id].english}`}
          />
        ))}
      </div>
      <p className="text-center text-sm font-semibold text-ink-muted">{INTRO_COPY.step1.transliteration}</p>
      <CeramicButton variant="play" size="md" className="self-center" onClick={() => void playAll()} data-qa="intro-play">
        <CustomGlyph name="speaker" size={20} />
        Hear the three words
        <span aria-hidden className="hidden text-xs opacity-80 lg:inline">
          Space
        </span>
      </CeramicButton>
    </TeachFrame>
  );
}

/** Step 2: hear maktūb (shown, no English) and guess its meaning from the shared root. */
function GuessByEar({ onContinue }: { onContinue: () => void }) {
  const { wordId, choices, correct, prompt, onCorrect } = INTRO_COPY.step2;
  const word = WORDS[wordId];
  const ex = useChoiceExercise({ optionCount: choices.length, correctIndex: choices.indexOf(correct), onComplete: onContinue, audioKey: wordAudioKey(wordId) });
  return (
    <div className="flex flex-col gap-5" data-qa="intro-guess">
      <ExercisePrompt eyebrow="Guess by ear" title={<span className={BODY}>{prompt}</span>} />
      <SurfacePlate tone="elevated" padding="sm" className="flex justify-center self-center px-8">
        <ArabicText className="text-[56px] text-ink">{word.voweled}</ArabicText>
      </SurfacePlate>
      <ListenButton onClick={ex.replay} />
      <OptionGrid count={choices.length}>
        {choices.map((choice, i) => (
          <OptionButton key={choice} index={i} state={ex.optionState(i)} onPick={ex.pick} label={choice}>
            <span className="text-[17px] font-bold">{choice}</span>
          </OptionButton>
        ))}
      </OptionGrid>
      <ExerciseFooter ex={ex} feedback={ex.correct ? onCorrect : undefined} />
    </div>
  );
}
