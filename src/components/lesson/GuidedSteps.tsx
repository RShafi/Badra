"use client";

import { useEffect, useRef, useState } from "react";
import { ArabicSegments, ArabicText, CeramicButton, CustomGlyph, SurfacePlate, WordTile } from "@/components/ceramic";
import { glueAudioKey, letterAudioKey, passageTokenAudioKey, phraseAudioKey, sentenceAudioKey, wordAudioKey } from "@/data/audioManifest";
import { L1_P_COPY } from "@/data/lessonCopy";
import { LESSONS_BY_ID, LETTER_NOTES, VOWEL_MARK_DISPLAY } from "@/data/mvpCurriculum";
import { DEFINITE_PREFIX, GLUE_WORDS, ROOTS, WORDS } from "@/data/mvpLexicon";
import type { WordId } from "@/data/types";
import { letterClusters, letterForms, segmentLetters, splitArabicTokens, splitDefiniteArticle, vowelSign } from "@/engine/arabicUtils";
import { passageSentences, type LessonStep, type StoryDisplay } from "@/engine/lessonPlan";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { playAudio } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { CopyText, guidedFeedback, promptTitle } from "./CopyText";
import { ExerciseFooter, ExercisePrompt, ListenButton, OptionButton, OptionGrid, WordOption } from "./exercises/ExerciseParts";
import { SoundDotMatch } from "./exercises/SoundDotMatch";
import { useChoiceExercise, type ExerciseOutcome, type ExerciseProps } from "./exercises/useChoiceExercise";
import { TeachFrame } from "./TeachBeat";

type Step<K extends LessonStep["kind"]> = Extract<LessonStep, { kind: K }>;

const GAP_MS = 350;
/** Event-time clock (only ever called from click / key handlers and effects). */
const clock = () => performance.now();
const pause = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/**
 * Plays clips one after another through the audio mutex. Stops as soon as one doesn't finish
 * (another clip took over, sound is off, or the step unmounted).
 */
async function playInOrder(keys: readonly string[], alive: () => boolean) {
  for (const [i, key] of keys.entries()) {
    if (!alive()) return;
    if (i > 0) await pause(GAP_MS);
    if (!alive()) return;
    if ((await playAudio(key)) !== "ended") return;
  }
}

/** `alive()` turns false on unmount, so an in-flight sequence never plays into the next step. */
function useAlive() {
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  return () => alive.current;
}

const STORY_TITLE = "block text-[17px] leading-relaxed font-bold text-ink lg:text-lg";

/* ---------- Story (guided Micro-Teach card) ---------- */

/** A guided teach card: the verbatim copy, then what it shows (all Arabic read from the data files). */
export function StoryCard({ step, onContinue }: { step: Step<"story">; onContinue: () => void }) {
  return (
    <TeachFrame eyebrow={step.eyebrow} title={<CopyText line={step.copy} className={STORY_TITLE} />} onContinue={onContinue}>
      <div data-qa={`story-${step.display.type}`} className="flex flex-col items-center gap-4">
        <StoryBody display={step.display} />
      </div>
    </TeachFrame>
  );
}

function StoryBody({ display }: { display: StoryDisplay }) {
  switch (display.type) {
    case "words":
      return <WordRow wordIds={display.wordIds} />;
    case "pair":
      return <WordRow wordIds={display.wordIds} rootLetters={ROOTS[display.rootId].letters} autoPlay />;
    case "letters":
      return <LetterPlates letters={display.letters} exampleId={display.exampleId} />;
    case "vowels":
      return <VowelPlates vowels={display.vowels} exampleIds={display.exampleIds} />;
    case "root":
      return <RootPlate rootId={display.rootId} />;
    case "phrase":
      return <PhrasePlate wordId={display.wordId} />;
    case "glue":
      return <GlueChips glueIds={display.glueIds} />;
    case "article":
      return <ArticlePlate />;
  }
}

/** Word tiles with their meaning; tap one to hear it. `autoPlay` plays them in order once (pattern cards). */
function WordRow({ wordIds, rootLetters, autoPlay = false }: { wordIds: readonly WordId[]; rootLetters?: readonly string[]; autoPlay?: boolean }) {
  const alive = useAlive();
  const keys = wordIds.map(wordAudioKey);
  const playAll = () => void playInOrder(keys, alive);
  useEffect(() => {
    if (autoPlay) void playInOrder(keys, alive);
    // Once per card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useLessonKeys({ onSpace: playAll });
  return (
    <>
      <div className="flex flex-wrap justify-center gap-3" data-qa="story-words">
        {wordIds.map((id) => {
          const w = WORDS[id];
          return (
            <WordTile
              key={id}
              stars={1}
              voweled={w.voweled}
              english={w.english}
              rootLetters={rootLetters}
              showStars={false}
              size="lg"
              onClick={() => void playAudio(wordAudioKey(id))}
              aria-label={`Hear ${w.english}`}
            />
          );
        })}
      </div>
      <CeramicButton variant="neutral" size="md" onClick={playAll} data-qa="story-play">
        <CustomGlyph name="speaker" size={20} />
        {wordIds.length > 1 ? "Hear them in order" : "Hear it"}
        <span aria-hidden className="hidden text-xs text-ink-muted lg:inline">
          Space
        </span>
      </CeramicButton>
    </>
  );
}

function LetterPlates({ letters, exampleId }: { letters: readonly string[]; exampleId?: WordId }) {
  const first = letterAudioKey(letters[0]);
  useLessonKeys({ onSpace: () => first && void playAudio(first) });
  return (
    <>
      <div className={cn("grid w-full gap-3", letters.length > 1 && "grid-cols-2")} aria-label="Letters">
        {letters.map((l) => {
          const note = LETTER_NOTES[l];
          const key = letterAudioKey(l);
          return (
            <SurfacePlate key={l} tone="elevated" padding="sm" className="flex flex-col items-center gap-1 px-3" data-letter={l}>
              <ArabicText className="text-[64px] text-learn">{l}</ArabicText>
              <p className="text-[15px] font-bold text-ink">
                {note?.name} · “{note?.latin}”
              </p>
              {key ? (
                <CeramicButton variant="neutral" size="sm" onClick={() => void playAudio(key)} aria-label={`Hear the letter ${note?.name ?? ""}`} data-qa="letter-play">
                  <CustomGlyph name="speaker" size={18} />
                  Hear it
                </CeramicButton>
              ) : null}
            </SurfacePlate>
          );
        })}
      </div>
      {exampleId ? (
        <button type="button" onClick={() => void playAudio(wordAudioKey(exampleId))} aria-label={`Hear ${WORDS[exampleId].english}`} className="rounded-xl px-3">
          <ArabicSegments
            className="text-[56px] text-ink"
            segments={letterClusters(WORDS[exampleId].voweled).map((c) => ({ text: c.text, marked: letters.includes(c.base) }))}
          />
        </button>
      ) : null}
    </>
  );
}

const VOWEL_LABEL = { fatha: "fatha · short “a”", kasra: "kasra · short “i”" } as const;

function VowelPlates({ vowels, exampleIds }: { vowels: readonly ("fatha" | "kasra")[]; exampleIds: readonly WordId[] }) {
  return (
    <>
      <div className="grid w-full grid-cols-2 gap-3">
        {vowels.map((v) => (
          <SurfacePlate key={v} tone="elevated" padding="sm" className="flex flex-col items-center gap-1 px-3" data-vowel={v}>
            <ArabicText className="text-[64px] text-learn">{VOWEL_MARK_DISPLAY[v]}</ArabicText>
            <p className="text-[15px] font-bold text-ink">{VOWEL_LABEL[v]}</p>
          </SurfacePlate>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-4">
        {exampleIds.map((id) => {
          const clusters = segmentLetters(WORDS[id].voweled);
          return (
            <button key={id} type="button" onClick={() => void playAudio(wordAudioKey(id))} aria-label={`Hear ${WORDS[id].english}`} className="rounded-xl px-3">
              <ArabicSegments
                className="text-[48px] text-ink"
                segments={clusters.map((text, i) => ({ text, marked: (vowels as readonly string[]).includes(vowelSign(text, clusters[i - 1])) }))}
              />
            </button>
          );
        })}
      </div>
    </>
  );
}

function RootPlate({ rootId }: { rootId: keyof typeof ROOTS }) {
  const root = ROOTS[rootId];
  return (
    <SurfacePlate tone="elevated" padding="md" className="flex flex-col items-center gap-1 px-6">
      <ArabicText className="text-[56px] text-learn">{root.letters.join("-")}</ArabicText>
      <p className="text-[15px] font-semibold text-ink-muted">“{root.core}”</p>
    </SurfacePlate>
  );
}

/** A vetted phrase: tap any word to hear it, hear the whole phrase, toggle its English. */
function PhrasePlate({ wordId }: { wordId: WordId }) {
  const word = WORDS[wordId];
  const [english, setEnglish] = useState(false);
  const phraseKey = phraseAudioKey(wordId);
  useLessonKeys({ onSpace: () => void playAudio(phraseKey) });
  return (
    <>
      <SurfacePlate tone="elevated" padding="md" className="flex w-full flex-col items-center gap-3" data-qa="story-phrase">
        <TokenButtons text={word.phraseVoweled} />
        <EnglishToggle shown={english} onToggle={() => setEnglish((v) => !v)} text={word.phraseEnglish} />
      </SurfacePlate>
      <CeramicButton variant="neutral" size="md" onClick={() => void playAudio(phraseKey)}>
        <CustomGlyph name="speaker" size={20} />
        Hear the whole phrase
        <span aria-hidden className="hidden text-xs text-ink-muted lg:inline">
          Space
        </span>
      </CeramicButton>
    </>
  );
}

/** Each whitespace token of a vetted phrase as a tap-to-hear button. */
function TokenButtons({ text }: { text: string }) {
  return (
    <div dir="rtl" className="flex flex-wrap justify-center gap-2" role="group" aria-label="Words in this phrase">
      {splitArabicTokens(text).map((token, i) => {
        const key = passageTokenAudioKey(token);
        return (
          <CeramicButton
            key={`${i}-${token}`}
            variant="neutral"
            size="md"
            onClick={() => key && void playAudio(key)}
            disabled={!key}
            aria-label={`Hear word ${i + 1}`}
            data-qa="phrase-word"
            className="px-3"
          >
            <ArabicText className="text-[28px] lg:text-[32px]">{token}</ArabicText>
          </CeramicButton>
        );
      })}
    </div>
  );
}

export function EnglishToggle({ shown, onToggle, text }: { shown: boolean; onToggle: () => void; text: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      {shown ? (
        <p className="text-center text-[15px] text-ink" data-qa="english-meaning">
          {text}
        </p>
      ) : null}
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={shown}
        className="min-h-10 text-sm font-semibold text-ink-muted underline underline-offset-4 hover:text-ink"
        data-qa="english-toggle"
      >
        {shown ? L1_P_COPY.hideEnglish : L1_P_COPY.showEnglish}
      </button>
    </div>
  );
}

function GlueChips({ glueIds }: { glueIds: readonly (keyof typeof GLUE_WORDS)[] }) {
  return (
    <div className="flex flex-wrap justify-center gap-3" aria-label="Everyday words">
      {glueIds.map((id) => (
        <CeramicButton key={id} variant="neutral" size="lg" onClick={() => void playAudio(glueAudioKey(id))} aria-label={`Hear “${GLUE_WORDS[id].english}”`}>
          <ArabicText className="text-[32px]">{GLUE_WORDS[id].text}</ArabicText>
          <span className="text-sm text-ink-muted">{GLUE_WORDS[id].english}</span>
        </CeramicButton>
      ))}
    </div>
  );
}

/** `الـ` on its own, then inside a vetted phrase word with the article colored (one ArabicText keeps the join). */
function ArticlePlate() {
  const token = splitArabicTokens(WORDS.katib.phraseVoweled)[0];
  const { article, stem } = splitDefiniteArticle(token);
  return (
    <SurfacePlate tone="elevated" padding="md" className="flex flex-col items-center gap-2 px-6">
      <ArabicText className="text-[52px] text-learn">{DEFINITE_PREFIX.text}</ArabicText>
      <button type="button" onClick={() => void playAudio(wordAudioKey("katib"))} aria-label="Hear the word without the" className="rounded-xl px-3">
        <ArabicSegments
          className="text-[44px] text-ink"
          segments={[
            { text: article, marked: true },
            { text: stem, marked: false },
          ]}
        />
      </button>
      <p className="text-sm text-ink-muted">“the {WORDS.katib.english.toLowerCase()}”</p>
    </SurfacePlate>
  );
}

/* ---------- Letter spot (with optional shape-shifter spotlight) ---------- */

/** Tap the target letters inside a joined word. Keys: `1`–`9` toggle (right to left), `Enter` check / continue. */
export function LetterSpot({ step, onComplete }: ExerciseProps<Step<"letter_spot">>) {
  const word = WORDS[step.wordId];
  const clusters = letterClusters(word.voweled);
  const need = step.targets.length;
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const startedAt = useRef(0);
  const pickedAt = useRef(0);
  const outcome = useRef<ExerciseOutcome | null>(null);

  useEffect(() => {
    startedAt.current = clock();
    void playAudio(wordAudioKey(step.wordId));
  }, [step.wordId]);

  const toggle = (i: number) => {
    if (checked || i < 0 || i >= clusters.length) return;
    pickedAt.current = clock();
    setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : need === 1 ? [i] : p.length < need ? [...p, i] : p));
  };
  const ready = picked.length === need;
  const correct = ready && step.targets.every((t) => picked.includes(t));
  const check = () => {
    if (!ready || checked) return;
    outcome.current = { correct, latencyMs: Math.round(pickedAt.current - startedAt.current), hintTaps: 0, audioReplays: 0 };
    setChecked(true);
  };
  const proceed = () => outcome.current && onComplete(outcome.current);
  useLessonKeys({ onNumber: (n) => toggle(n - 1), onEnter: () => (checked ? proceed() : check()), onSpace: () => void playAudio(wordAudioKey(step.wordId)) });

  const spot = step.spotlight;
  return (
    <div className="flex flex-col gap-5" data-qa="letter-spot">
      {spot && step.copy?.intro ? (
        <SurfacePlate padding="md" className="flex flex-col gap-3" data-qa="spotlight">
          <p className="text-[15px] leading-relaxed text-ink">
            <CopyText line={step.copy.intro} />
          </p>
          <ShapePair letter={spot} />
        </SurfacePlate>
      ) : null}
      <ExercisePrompt eyebrow={spot ? "Shape spotlight" : "Find the letters"} title={promptTitle(step.copy, need === 1 ? "Tap the letter" : `Tap the ${need} letters`)} />
      {spot && !step.copy?.intro ? <ShapePair letter={spot} /> : null}

      <div className="flex justify-center">
        <ArabicSegments
          className="text-[64px] text-ink"
          segments={clusters.map((c, i) => ({ text: c.text, marked: checked ? step.targets.includes(i) : picked.includes(i) }))}
        />
      </div>

      <div dir="rtl" className="flex flex-wrap justify-center gap-2" role="group" aria-label="Letters in the word">
        {clusters.map((c, i) => {
          const on = picked.includes(i);
          const target = step.targets.includes(i);
          const state = checked ? (target ? "correct" : on ? "wrong" : "dim") : on ? "selected" : "idle";
          return (
            <div key={i} className="flex flex-col items-center gap-1">
              <CeramicButton
                variant="neutral"
                aria-pressed={on}
                aria-label={`Letter ${i + 1}`}
                data-state={state}
                data-qa="spot-letter"
                onClick={() => toggle(i)}
                className={cn(
                  "h-[72px] w-16 px-0",
                  state === "selected" && "translate-y-[2px] bg-surface shadow-[0_1px_0_var(--ink)]",
                  state === "correct" && "bg-[color-mix(in_srgb,var(--learn)_14%,var(--surface-elevated))]",
                  state === "wrong" && "bg-[color-mix(in_srgb,var(--error)_14%,var(--surface-elevated))]",
                  state === "dim" && "opacity-55",
                )}
              >
                <ArabicText className="text-[32px]">{c.text}</ArabicText>
              </CeramicButton>
              <span aria-hidden className="hidden text-xs font-bold text-ink-muted lg:block">
                {i + 1}
              </span>
            </div>
          );
        })}
      </div>

      {checked ? (
        <SurfacePlate padding="sm" className={cn("flex flex-col gap-1 px-4 text-[15px]", correct ? "text-learn-lip" : "text-error-lip")} aria-live="polite">
          <p className="flex items-center gap-2 font-bold">
            {correct ? <CustomGlyph name="check" size={18} /> : null}
            {correct ? "That's it." : "Not quite — the right letters are highlighted."}
          </p>
          {guidedFeedback(step.copy, correct) ? <div className="text-ink-muted">{guidedFeedback(step.copy, correct)}</div> : null}
        </SurfacePlate>
      ) : null}

      <CeramicButton variant="learn" size="lg" fullWidth disabled={!checked && !ready} onClick={checked ? proceed : check}>
        {checked ? "Continue" : "Check"}
        <span aria-hidden className="hidden text-xs opacity-80 lg:inline">
          Enter
        </span>
      </CeramicButton>
    </div>
  );
}

/** The letter on its own next to its joined start shape (ZWJ only, no added letters). */
function ShapePair({ letter }: { letter: string }) {
  const cells: Array<[string, string]> = [
    ["On its own", letter],
    ["Joined to the next letter", letterForms(letter).start],
  ];
  return (
    <div className="grid grid-cols-2 gap-3" data-qa="shape-pair">
      {cells.map(([label, form]) => (
        <SurfacePlate key={label} tone="elevated" padding="sm" className="flex flex-col items-center gap-1 px-2">
          <ArabicText className="text-[56px] text-learn">{form}</ArabicText>
          <span className="text-center text-xs font-semibold text-ink-muted">{label}</span>
        </SurfacePlate>
      ))}
    </div>
  );
}

/* ---------- Listen contrast ---------- */

/** Two look-alike words: hear one, pick it. Same flow as the blind check, with the guided prompt. */
export function ListenContrast({ step, onComplete }: ExerciseProps<Step<"listen_contrast">>) {
  return <SoundDotMatch step={{ ...step, kind: "blind_audio" }} onComplete={onComplete} eyebrow="Listen closely" />;
}

/* ---------- Analogy Mirror ---------- */

/**
 * The finished word's letters, one tile each with the long vowel taken out; pick the gap it goes in.
 * Tiles are a pure letter split of the vetted word, shown apart (never joined into a non-word).
 */
export function AnalogyMirror({ step, onComplete }: ExerciseProps<Step<"analogy">>) {
  const from = WORDS[step.fromId];
  const target = WORDS[step.wordId];
  const ex = useChoiceExercise({ optionCount: step.options.length, correctIndex: step.correctIndex, onComplete, audioKey: wordAudioKey(step.fromId) });
  useEffect(() => {
    if (ex.checked) void playAudio(wordAudioKey(step.wordId));
  }, [ex.checked, step.wordId]);
  const gapOption = (gap: number) => step.options.indexOf(gap);

  const gapButton = (gap: number) => {
    const i = gapOption(gap);
    if (i < 0) return null;
    const state = ex.optionState(i);
    const filled = state === "selected" || state === "correct" || state === "wrong";
    return (
      <button
        key={`gap-${gap}`}
        type="button"
        onClick={() => ex.pick(i)}
        disabled={ex.checked}
        aria-label={`Put it in gap ${i + 1}`}
        aria-pressed={state === "selected"}
        data-state={state}
        data-qa="analogy-gap"
        className={cn(
          "flex h-[72px] min-w-11 items-center justify-center rounded-xl border-2 border-dashed px-1",
          filled ? "border-transparent" : "border-divider",
          state === "correct" && "bg-[color-mix(in_srgb,var(--learn)_14%,var(--surface-elevated))]",
          state === "wrong" && "bg-[color-mix(in_srgb,var(--error)_14%,var(--surface-elevated))]",
          state === "dim" && "opacity-55",
        )}
      >
        {filled ? <ArabicText className={cn("text-[32px]", state === "wrong" ? "text-error" : "text-learn")}>{step.insert}</ArabicText> : null}
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-5" data-qa="analogy">
      <ExercisePrompt eyebrow="Word pattern" title={promptTitle(step.copy, `Turn “${from.english}” into “${target.english}”`)} />
      <div className="flex items-center justify-center gap-3">
        <WordTile stars={1} voweled={from.voweled} english={from.english} showStars={false} size="md" onClick={() => void playAudio(wordAudioKey(step.fromId))} aria-label={`Hear ${from.english}`} />
        <CustomGlyph name="arrowRight" size={22} className="rotate-180 text-ink-muted" />
        <SurfacePlate tone="elevated" padding="sm" className="flex flex-col items-center px-4">
          <span className="text-xs font-semibold text-ink-muted">Place this</span>
          <ArabicText className="text-[40px] text-learn">{step.insert}</ArabicText>
        </SurfacePlate>
      </div>
      <div dir="rtl" className="flex flex-wrap items-center justify-center gap-1.5" role="group" aria-label="Letters and gaps">
        {gapButton(0)}
        {step.base.map((cluster, c) => (
          <span key={`c-${c}`} className="contents">
            <SurfacePlate tone="elevated" padding="sm" className="flex h-[72px] w-14 items-center justify-center px-0">
              <ArabicText className="text-[32px] text-ink">{cluster}</ArabicText>
            </SurfacePlate>
            {gapButton(c + 1)}
          </span>
        ))}
      </div>
      {ex.checked ? (
        <div className="flex justify-center">
          <WordTile stars={1} voweled={target.voweled} english={target.english} showStars={false} size="lg" onClick={() => void playAudio(wordAudioKey(step.wordId))} aria-label={`Hear ${target.english}`} />
        </div>
      ) : null}
      <ExerciseFooter ex={ex} feedback={guidedFeedback(step.copy, ex.correct)} />
    </div>
  );
}

/* ---------- Decode before being told ---------- */

/** Hear a new word built from a known root + word pattern; pick its English meaning. */
export function Decode({ step, onComplete }: ExerciseProps<Step<"decode">>) {
  const ex = useChoiceExercise({ optionCount: step.options.length, correctIndex: step.correctIndex, onComplete, audioKey: wordAudioKey(step.wordId) });
  const word = WORDS[step.wordId];
  return (
    <div className="flex flex-col gap-5" data-qa="decode">
      <ExercisePrompt eyebrow="Figure it out" title={promptTitle(step.copy, "What do you think it means?")} />
      <div className="flex justify-center">
        <ArabicText className="text-[56px] text-ink">{word.voweled}</ArabicText>
      </div>
      <ListenButton onClick={ex.replay} />
      <OptionGrid count={step.options.length}>
        {step.options.map((id, i) => (
          <OptionButton key={id} index={i} state={ex.optionState(i)} onPick={ex.pick} label={WORDS[id].english}>
            <span className="text-[15px] font-bold">{WORDS[id].english}</span>
          </OptionButton>
        ))}
      </OptionGrid>
      <ExerciseFooter ex={ex} feedback={guidedFeedback(step.copy, ex.correct)} />
    </div>
  );
}

/* ---------- Meaning → word ---------- */

export function MeaningPick({ step, onComplete }: ExerciseProps<Step<"meaning_pick">>) {
  const ex = useChoiceExercise({ optionCount: step.options.length, correctIndex: step.correctIndex, onComplete, autoPlay: false });
  const pick = (i: number) => {
    ex.pick(i);
    void playAudio(wordAudioKey(step.options[i]));
  };
  return (
    <div className="flex flex-col gap-5" data-qa="meaning-pick">
      <ExercisePrompt eyebrow="Match the meaning" title={promptTitle(step.copy, `Which word means “${WORDS[step.wordId].english}”?`)} />
      <OptionGrid count={step.options.length}>
        {step.options.map((id, i) => (
          <WordOption key={id} index={i} wordId={id} state={ex.optionState(i)} onPick={pick} reveal={ex.checked} />
        ))}
      </OptionGrid>
      <ExerciseFooter ex={ex} feedback={guidedFeedback(step.copy, ex.correct)} />
    </div>
  );
}

/* ---------- Payoff run ---------- */

/** Every lesson word once, no hints: hear it, pick it. Reports one outcome per word for FSRS. */
export function PayoffRun({ step, onComplete }: ExerciseProps<Step<"payoff_run">>) {
  const [round, setRound] = useState(0);
  const results = useRef<Partial<Record<WordId, ExerciseOutcome>>>({});
  const current = step.rounds[round];
  const done = (outcome: ExerciseOutcome) => {
    results.current[current.wordId] = outcome;
    if (round + 1 < step.rounds.length) return setRound((r) => r + 1);
    const all = Object.values(results.current) as ExerciseOutcome[];
    onComplete({
      correct: all.every((o) => o.correct),
      latencyMs: Math.round(all.reduce((sum, o) => sum + o.latencyMs, 0) / all.length),
      hintTaps: 0,
      audioReplays: all.reduce((sum, o) => sum + o.audioReplays, 0),
      perWord: { ...results.current },
    });
  };
  return (
    <div className="flex flex-col gap-4" data-qa="payoff-run" data-round={round}>
      {step.copy?.prompt ? (
        <p className="text-center text-[15px] font-semibold text-ink">
          <CopyText line={step.copy.prompt} />
        </p>
      ) : null}
      <SoundDotMatch
        key={round}
        step={{ kind: "blind_audio", id: `${step.id}:${round}`, wordId: current.wordId, options: current.options, correctIndex: current.correctIndex }}
        onComplete={done}
        eyebrow={`Word ${round + 1} of ${step.rounds.length}`}
      />
    </div>
  );
}

/* ---------- Passage comprehension ---------- */

export function Comprehension({ step, onComplete }: ExerciseProps<Step<"comprehension">>) {
  const english = LESSONS_BY_ID[step.lessonId].passage?.sentenceEnglish ?? [];
  const sentence = passageSentences(step.lessonId)[step.sentence] ?? "";
  const ex = useChoiceExercise({ optionCount: step.options.length, correctIndex: step.correctIndex, onComplete, audioKey: sentenceAudioKey(step.lessonId, step.sentence) });
  return (
    <div className="flex flex-col gap-5" data-qa="comprehension">
      <ExercisePrompt eyebrow="Reading check" title={promptTitle(step.copy, "What does this line mean?")} />
      <SurfacePlate tone="elevated" padding="md" className="flex justify-center">
        <ArabicText className="text-center text-[32px] text-ink lg:text-[36px]">{sentence}</ArabicText>
      </SurfacePlate>
      <ListenButton onClick={ex.replay} />
      <div className="flex flex-col gap-3" role="group" aria-label="Choices">
        {step.options.map((s, i) => (
          <OptionButton key={s} index={i} state={ex.optionState(i)} onPick={ex.pick} label={english[s]}>
            <span className="text-[15px] font-bold">{english[s]}</span>
          </OptionButton>
        ))}
      </div>
      <ExerciseFooter ex={ex} feedback={guidedFeedback(step.copy, ex.correct)} />
    </div>
  );
}
