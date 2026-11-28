"use client";

import { ArabicText, WordTile } from "@/components/ceramic";
import { wordAudioKey } from "@/data/audioManifest";
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import type { LessonStep } from "@/engine/lessonPlan";
import { ExerciseFooter, ExercisePrompt, ListenButton, OptionButton, OptionGrid, WordOption } from "./ExerciseParts";
import { useChoiceExercise, type ExerciseProps } from "./useChoiceExercise";

type LetterStep = Extract<LessonStep, { kind: "sound_dot_letter" }>;
type WordStep = Extract<LessonStep, { kind: "sound_dot_word" | "blind_audio" }>;

const ORDINAL = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh"];

/**
 * `sound_dot_match` (SPEC §5): hear a word, pick the matching dotted tile.
 * - Letter mode: pick which letter of a same-shape dot family (`ب ت ث`) sits at a position.
 * - Word mode (also the Deploy & Bloom blind audio-first check and the Placement Gate): hear a word,
 *   pick its tile from look-alikes. No English is shown until after the answer.
 */
export function SoundDotMatch(props: ExerciseProps<LetterStep | WordStep> & { instant?: boolean; eyebrow?: string }) {
  return props.step.kind === "sound_dot_letter" ? <LetterMode {...props} step={props.step} /> : <WordMode {...props} step={props.step} />;
}

function RevealWord({ wordId }: { wordId: WordStep["wordId"] }) {
  const word = WORDS[wordId];
  return (
    <div className="flex justify-center">
      <WordTile
        stars={1}
        voweled={word.voweled}
        english={word.english}
        rootLetters={word.rootId ? ROOTS[word.rootId].letters : undefined}
        showStars={false}
        size="lg"
        tabIndex={-1}
        aria-label={`${word.english}`}
      />
    </div>
  );
}

function LetterMode({ step, onComplete, eyebrow = "Listen & match" }: ExerciseProps<LetterStep> & { eyebrow?: string }) {
  const ex = useChoiceExercise({ optionCount: step.options.length, correctIndex: step.correctIndex, onComplete, audioKey: wordAudioKey(step.wordId) });
  return (
    <div className="flex flex-col gap-5">
      <ExercisePrompt eyebrow={eyebrow} title={`Which letter is the ${ORDINAL[step.position] ?? "next"} letter of this word?`}>
        These letters share one shape — only the dots differ.
      </ExercisePrompt>
      <ListenButton onClick={ex.replay} />
      <OptionGrid count={step.options.length}>
        {step.options.map((letter, i) => (
          <OptionButton key={letter} index={i} state={ex.optionState(i)} onPick={ex.pick} label={`Option ${i + 1}`}>
            <ArabicText variant="calligraphy" className="text-[40px]">
              {letter}
            </ArabicText>
          </OptionButton>
        ))}
      </OptionGrid>
      <ExerciseFooter ex={ex}>{ex.checked ? <RevealWord wordId={step.wordId} /> : null}</ExerciseFooter>
    </div>
  );
}

function WordMode({ step, onComplete, instant, eyebrow }: ExerciseProps<WordStep> & { instant?: boolean; eyebrow?: string }) {
  const ex = useChoiceExercise({
    optionCount: step.options.length,
    correctIndex: step.correctIndex,
    onComplete,
    audioKey: wordAudioKey(step.wordId),
    instant,
  });
  const label = eyebrow ?? (step.kind === "blind_audio" ? "Listen first" : "Listen & match");
  return (
    <div className="flex flex-col gap-5">
      <ExercisePrompt eyebrow={label} title="Which word did you hear?" />
      <ListenButton onClick={ex.replay} />
      <OptionGrid count={step.options.length}>
        {step.options.map((wordId, i) => (
          <WordOption key={wordId} index={i} wordId={wordId} state={ex.optionState(i)} onPick={ex.pick} reveal={ex.checked && !instant} />
        ))}
      </OptionGrid>
      <ExerciseFooter ex={ex} />
    </div>
  );
}
