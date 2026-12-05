"use client";

import { useEffect, useRef, useState } from "react";
import { ArabicRoles, ArabicSegments, ArabicText, CeramicButton, CustomGlyph, SurfacePlate, WordTile } from "@/components/ceramic";
import { sentenceAudioKey, wordAudioKey } from "@/data/audioManifest";
import { PATTERN_ENTITIES } from "@/data/entities/patterns";
import { LESSONS_BY_ID } from "@/data/mvpCurriculum";
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import { LESSON_UI } from "@/data/promptTemplates";
import type { PatternId, RootId, WordId } from "@/data/types";
import { copyText } from "@/data/copy";
import { wordLetterRoles } from "@/data/entities/patterns";
import { letterClusters, letterForms } from "@/engine/arabicUtils";
import { passageSentences, type LessonStep, type StoryDisplay } from "@/engine/lessonPlan";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { playAudio } from "@/lib/audio";
import { phraseWords, playPhrase } from "@/lib/phrasePlayback";
import { cn } from "@/lib/cn";
import { CopyText, guidedFeedback, guidedHeadline, promptTitle } from "./CopyText";
import { ExerciseFooter, ExercisePrompt, ListenButton, OptionButton, OptionGrid, WordOption } from "./exercises/ExerciseParts";
import { SoundDotMatch } from "./exercises/SoundDotMatch";
import { useChoiceExercise, type ExerciseOutcome, type ExerciseProps } from "./exercises/useChoiceExercise";
import { PatternLegend, PatternWord, firstGloss } from "./PatternWord";
import { RoleKey } from "@/components/ui/RoleKey";
import { FooterAction } from "./LessonFooter";
import { TeachFrame } from "./TeachBeat";

type Step<K extends LessonStep["kind"]> = Extract<LessonStep, { kind: K }>;

const GAP_MS = 350;
/** Event-time clock (only ever called from click / key handlers and effects). */
const clock = () => performance.now();
const pause = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/**
 * Plays clips one after another through the audio mutex, only ever from a tap. Stops as soon as one
 * doesn't finish (another clip took over, sound is off, or the step unmounted).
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

/* ---------- Story (guided card) ---------- */

/**
 * A guided card: its copy (as the title, or as the body under a short title), then what it shows. All
 * Arabic is read from the data files; nothing plays until the learner taps.
 */
export function StoryCard({ step, onContinue }: { step: Step<"story">; onContinue: () => void }) {
  const copy = <CopyText line={step.copy} className={step.title ? "block text-[15px] leading-relaxed text-ink" : STORY_TITLE} />;
  return (
    <TeachFrame eyebrow={step.eyebrow} title={step.title ? <CopyText line={step.title} /> : copy} body={step.title ? copy : undefined} onContinue={onContinue}>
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
    case "pattern":
      return <PatternPlate pattern={display.pattern} wordIds={display.wordIds} rootId={display.rootId} />;
    case "root":
      return <RootPlate rootId={display.rootId} />;
    case "phrase":
      return <PhrasePlate wordId={display.wordId} />;
    case "families":
      return <FamilyGrid families={display.families} />;
  }
}

/**
 * Word families side by side: one column per root (the first family on the right, as Arabic reads), its
 * words in matching rows so the shared patterns line up. Every word is a tap-to-hear tile colored by the
 * shared role rule: root letters gold, pattern letters green. Nothing plays on its own.
 */
function FamilyGrid({ families }: { families: Extract<StoryDisplay, { type: "families" }>["families"] }) {
  const rows = Math.max(...families.map((f) => f.wordIds.length));
  return (
    <div className="flex w-full flex-col items-center gap-2" data-qa="family-grid">
      <div dir="rtl" className="grid w-full max-w-xl gap-2.5" style={{ gridTemplateColumns: `repeat(${families.length}, minmax(0, 1fr))` }}>
        {families.map((f) => (
          <ArabicText key={`root-${f.rootId}`} className="text-center text-[34px] text-gold-lip">
            {ROOTS[f.rootId].letters.join("-")}
          </ArabicText>
        ))}
        {Array.from({ length: rows }, (_, r) =>
          families.map((f) => {
            const id = f.wordIds[r];
            if (!id) return <span key={`${f.rootId}-${r}`} aria-hidden />;
            return (
              <CeramicButton
                key={id}
                variant="neutral"
                onClick={() => void playAudio(wordAudioKey(id))}
                aria-label={`Hear ${WORDS[id].english}`}
                data-qa="family-word"
                data-word={id}
                className="h-auto min-w-0 flex-col gap-0 px-2 py-2"
              >
                <ArabicRoles className="text-[34px] text-ink lg:text-[40px]" roles={wordLetterRoles(id)} show={["root", "pattern"]} />
                <span className="text-xs font-semibold text-ink-muted">{firstGloss(id)}</span>
              </CeramicButton>
            );
          }),
        )}
      </div>
      <PatternLegend showRoot />
    </div>
  );
}

/** Word tiles with their meaning; tap one to hear it, or play them in order. Nothing plays on its own. */
export function WordRow({ wordIds, rootLetters }: { wordIds: readonly WordId[]; rootLetters?: readonly string[] }) {
  const alive = useAlive();
  const keys = wordIds.map(wordAudioKey);
  const playAll = () => void playInOrder(keys, alive);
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

/** A word pattern's vetted template, then example words with the root letters colored. */
function PatternPlate({ pattern, wordIds, rootId }: { pattern: PatternId; wordIds: readonly WordId[]; rootId: RootId | null }) {
  const p = PATTERN_ENTITIES[pattern];
  return (
    <>
      <SurfacePlate tone="elevated" padding="sm" className="flex flex-col items-center px-8" aria-label="Word pattern" data-pattern={pattern}>
        <ArabicText className="text-[56px] text-ink">{p.arabicTemplate}</ArabicText>
        <span className="text-xs font-semibold text-ink-muted">{p.categoryLabel.toLowerCase()} pattern</span>
      </SurfacePlate>
      <WordRow wordIds={wordIds} rootLetters={rootId ? ROOTS[rootId].letters : undefined} />
    </>
  );
}

function RootPlate({ rootId }: { rootId: RootId }) {
  const root = ROOTS[rootId];
  return (
    <SurfacePlate tone="elevated" padding="md" className="flex flex-col items-center gap-1 px-6">
      <ArabicText className="text-[56px] text-gold-lip">{root.letters.join("-")}</ArabicText>
      <p className="text-[15px] font-semibold text-ink-muted">“{root.core.toLowerCase()}”</p>
    </SurfacePlate>
  );
}

/**
 * A vetted phrase: tap any word to hear it, hear the whole phrase word by word, toggle its English.
 * "Hear the whole phrase" plays each word's clip in logical reading order (index 0 first, shown
 * rightmost) and marks the word that is playing; tapping a word, stepping back or leaving cancels it.
 */
function PhrasePlate({ wordId }: { wordId: WordId }) {
  const word = WORDS[wordId];
  const [english, setEnglish] = useState(false);
  const words = phraseWords(word.phraseVoweled);
  const [active, setActive] = useState<number | null>(null);
  const run = useRef(0);
  const mounted = useAlive();
  useEffect(
    () => () => {
      run.current += 1;
    },
    [],
  );
  const playAll = () => {
    const id = ++run.current;
    const alive = () => mounted() && run.current === id;
    void playPhrase(words, {
      play: (key) => playAudio(key),
      pause,
      alive,
      // A newer run (or a tapped word) owns the highlight; a stale run never clears it.
      onWord: (i) => {
        if (run.current === id) setActive(i);
      },
    });
  };
  const playWord = (key: string) => {
    run.current += 1;
    setActive(null);
    void playAudio(key);
  };
  useLessonKeys({ onSpace: playAll });
  return (
    <>
      <SurfacePlate tone="elevated" padding="md" className="flex w-full flex-col items-center gap-3" data-qa="story-phrase">
        <TokenButtons words={words} active={active} onWord={playWord} />
        <EnglishToggle shown={english} onToggle={() => setEnglish((v) => !v)} text={word.phraseEnglish} />
      </SurfacePlate>
      <CeramicButton variant="neutral" size="md" onClick={playAll} data-qa="phrase-play">
        <CustomGlyph name="speaker" size={20} />
        Hear the whole phrase
        <span aria-hidden className="hidden text-xs text-ink-muted lg:inline">
          Space
        </span>
      </CeramicButton>
    </>
  );
}

/**
 * Each word of a vetted phrase as a tap-to-hear button, in logical order inside a `dir="rtl"` row (so
 * word 0 sits rightmost). The word playing in "Hear the whole phrase" is tinted (whole word, color only).
 */
function TokenButtons({ words, active, onWord }: { words: ReturnType<typeof phraseWords>; active: number | null; onWord: (key: string) => void }) {
  return (
    <div dir="rtl" className="flex flex-wrap justify-center gap-2" role="group" aria-label="Words in this phrase">
      {words.map(({ index, token, key }) => {
        const on = active === index;
        return (
          <CeramicButton
            key={`${index}-${token}`}
            variant="neutral"
            size="md"
            onClick={() => key && onWord(key)}
            disabled={!key}
            aria-label={`Hear word ${index + 1}`}
            aria-current={on ? "true" : undefined}
            data-qa="phrase-word"
            data-index={index}
            data-active={on ? "1" : undefined}
            className={cn("px-3", on && "bg-[color-mix(in_srgb,var(--learn)_14%,var(--surface-elevated))]")}
          >
            <ArabicText className={cn("text-[28px] lg:text-[32px]", on && "text-learn")}>{token}</ArabicText>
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
        {shown ? LESSON_UI.hideEnglish : LESSON_UI.showEnglish}
      </button>
    </div>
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
      <ListenButton onClick={() => void playAudio(wordAudioKey(step.wordId))} label="Hear the word" />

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
            {correct ? (guidedHeadline(step.copy, correct) ?? LESSON_UI.correct) : LESSON_UI.wrong}
          </p>
          {guidedFeedback(step.copy, correct) ? <div className="text-ink-muted">{guidedFeedback(step.copy, correct)}</div> : null}
        </SurfacePlate>
      ) : null}

      <FooterAction>
        <CeramicButton variant="learn" size="lg" fullWidth disabled={!checked && !ready} onClick={checked ? proceed : check} data-qa={checked ? "exercise-continue" : "exercise-check"}>
          {checked ? "Continue" : "Check"}
          <span aria-hidden className="hidden text-xs opacity-80 lg:inline">
            Enter
          </span>
        </CeramicButton>
      </FooterAction>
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
  return <SoundDotMatch step={{ ...step, kind: "blind_audio" }} onComplete={onComplete} eyebrow="Sound contrast" />;
}

/* ---------- Analogy Mirror ---------- */

/**
 * The finished word's letters, one tile each with the long vowel taken out; pick the gap it goes in.
 * Tiles are a pure letter split of the vetted word, shown apart (never joined into a non-word).
 */
export function AnalogyMirror({ step, onComplete }: ExerciseProps<Step<"analogy">>) {
  const from = WORDS[step.fromId];
  const target = WORDS[step.wordId];
  const ex = useChoiceExercise({
    optionCount: step.options.length,
    correctIndex: step.correctIndex,
    onComplete,
    audioKey: wordAudioKey(step.fromId),
    // The letter snaps in on Check: a right answer plays the finished word (on that tap).
    onChecked: (correct) => {
      if (correct) void playAudio(wordAudioKey(step.wordId));
    },
  });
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
        // The finished word with its root letters gold and its pattern letters green, then the micro-key.
        <div className="flex flex-col items-center gap-2" data-qa="analogy-result">
          <CeramicButton
            variant="neutral"
            onClick={() => void playAudio(wordAudioKey(step.wordId))}
            aria-label={`Hear ${target.english}`}
            className="h-auto min-w-36 flex-col gap-0 px-5 py-2"
          >
            <ArabicRoles className="text-[48px] text-ink" roles={wordLetterRoles(step.wordId)} show={["root", "pattern"]} />
            <span className="text-sm font-semibold text-ink-muted">{firstGloss(step.wordId)}</span>
          </CeramicButton>
          <RoleKey />
        </div>
      ) : null}
      <ExerciseFooter ex={ex} headline={guidedHeadline(step.copy, ex.correct)} feedback={guidedFeedback(step.copy, ex.correct)} />
    </div>
  );
}

/* ---------- Decode before being told ---------- */

/**
 * Hear a new word built from a known root + word pattern; pick its English meaning. Also renders the
 * ungraded 1-tap `guess` (the runner never re-queues, grades or schedules it): it shows the known root
 * letters in gold. With `compareWith` (either kind) a known word sits above the new one, both with root
 * letters gold and pattern letters green; `choices` are English answers instead of word meanings.
 */
export function Decode({ step, onComplete }: ExerciseProps<Step<"decode"> | Step<"guess">>) {
  const guess = step.kind === "guess" ? step : null;
  const { choices, compareWith } = step;
  const ex = useChoiceExercise({ optionCount: choices?.length ?? step.options.length, correctIndex: step.correctIndex, onComplete, audioKey: wordAudioKey(step.wordId), drill: true });
  const word = WORDS[step.wordId];
  const rootLetters = guess && !compareWith && word.rootId ? ROOTS[word.rootId].letters : null;
  return (
    <div className="flex flex-col gap-5" data-qa={step.kind}>
      <ExercisePrompt eyebrow={guess ? LESSON_UI.justAGuess : "Figure it out"} title={promptTitle(step.copy, "What do you think it means?")} />
      {compareWith ? (
        <div className="flex flex-col items-center gap-2" data-qa="pattern-compare">
          <PatternWord wordId={compareWith} caption={firstGloss(compareWith)} showRoot />
          <CustomGlyph name="arrowRight" size={20} className="rotate-90 text-ink-muted" />
          <PatternWord wordId={step.wordId} caption={LESSON_UI.newWord} showRoot />
          <PatternLegend showRoot />
        </div>
      ) : (
        <div className="flex justify-center">
          {rootLetters ? (
            <ArabicRoles className="text-[56px] text-ink" roles={wordLetterRoles(step.wordId)} />
          ) : (
            <ArabicText className="text-[56px] text-ink">{word.voweled}</ArabicText>
          )}
        </div>
      )}
      <ListenButton onClick={ex.replay} played={ex.played} prominent />
      <OptionGrid count={choices?.length ?? step.options.length}>
        {choices
          ? choices.map((line, i) => (
              <OptionButton key={line} index={i} state={ex.optionState(i)} onPick={ex.pick} label={copyText(line)}>
                <span className="text-[15px] font-bold">
                  <CopyText line={line} />
                </span>
              </OptionButton>
            ))
          : step.options.map((id, i) => (
              <OptionButton key={id} index={i} state={ex.optionState(i)} onPick={ex.pick} label={WORDS[id].english}>
                <span className="text-[15px] font-bold">{WORDS[id].english}</span>
              </OptionButton>
            ))}
      </OptionGrid>
      <ExerciseFooter ex={ex} headline={guidedHeadline(step.copy, ex.correct)} feedback={guidedFeedback(step.copy, ex.correct)} />
    </div>
  );
}

/* ---------- Meaning → word ---------- */

/** An English meaning → pick the word. Picking a tile (tap or its number key) also plays it. */
export function MeaningPick({ step, onComplete }: ExerciseProps<Step<"meaning_pick">>) {
  const options = step.options;
  const ex = useChoiceExercise({ optionCount: options.length, correctIndex: step.correctIndex, onComplete, onNumberKey: (n) => pick(n - 1) });
  function pick(i: number) {
    if (ex.checked || i < 0 || i >= options.length) return;
    ex.pick(i);
    void playAudio(wordAudioKey(options[i]));
  }
  return (
    <div className="flex flex-col gap-5" data-qa="meaning-pick">
      <ExercisePrompt eyebrow="Match the meaning" title={promptTitle(step.copy, `Which word means “${WORDS[step.wordId].english}”?`)} />
      <OptionGrid count={step.options.length}>
        {step.options.map((id, i) => (
          <WordOption key={id} index={i} wordId={id} state={ex.optionState(i)} onPick={pick} reveal={ex.checked} speaker />
        ))}
      </OptionGrid>
      <ExerciseFooter ex={ex} headline={guidedHeadline(step.copy, ex.correct)} feedback={guidedFeedback(step.copy, ex.correct)} />
    </div>
  );
}

/* ---------- Payoff run ---------- */

/** Every lesson word once, no hints: hear it, pick it. Reports one outcome per word for FSRS. */
export function PayoffRun({ step, onComplete }: ExerciseProps<Step<"payoff_run">>) {
  const [round, setRound] = useState(0);
  const results = useRef<Partial<Record<WordId, ExerciseOutcome>>>({});
  const current = step.rounds[round];
  // Each round shows the step's feedback lines (the prompt stays above the rounds).
  const roundCopy = step.copy ? { onCorrect: step.copy.onCorrect, wrongHint: step.copy.wrongHint } : undefined;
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
        step={{ kind: "blind_audio", id: `${step.id}:${round}`, wordId: current.wordId, options: current.options, correctIndex: current.correctIndex, copy: roundCopy }}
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
      <ListenButton onClick={ex.replay} played={ex.played} />
      <div className="flex flex-col gap-3" role="group" aria-label="Choices">
        {step.options.map((s, i) => (
          <OptionButton key={s} index={i} state={ex.optionState(i)} onPick={ex.pick} label={english[s]}>
            <span className="text-[15px] font-bold">{english[s]}</span>
          </OptionButton>
        ))}
      </div>
      <ExerciseFooter ex={ex} headline={guidedHeadline(step.copy, ex.correct)} feedback={guidedFeedback(step.copy, ex.correct)} />
    </div>
  );
}
