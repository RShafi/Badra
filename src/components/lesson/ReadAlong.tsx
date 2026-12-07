"use client";

import { useEffect, useRef, useState } from "react";
import { ArabicRoles, ArabicText, CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { RoleKey } from "@/components/ui/RoleKey";
import { copyText } from "@/data/copy";
import { lexAudioKey, lexEnglish, lexId, lexText, type LexRef } from "@/data/entities/lexicon";
import { phraseTokenRoles, wordLetterRoles } from "@/data/entities/patterns";
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import { LESSON_UI } from "@/data/promptTemplates";
import type { LessonId, WordId } from "@/data/types";
import type { RoleCluster } from "@/engine/arabicUtils";
import { storySentences, type LessonStep } from "@/engine/lessonPlan";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { playAudio } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { chunkPlayback, phraseChunks, phraseWords, playPassage, playPhrase, type PhraseChunk, type PhraseWord } from "@/lib/phrasePlayback";
import { CopyText, guidedFeedback, guidedHeadline, promptTitle } from "./CopyText";
import { ExerciseFooter, ExercisePrompt, ListenButton, OptionButton, OptionGrid, TextTileOption } from "./exercises/ExerciseParts";
import { useChoiceExercise, type ExerciseProps } from "./exercises/useChoiceExercise";

type Step<K extends LessonStep["kind"]> = Extract<LessonStep, { kind: K }>;

/** Event-time pause (only ever awaited inside a run a tap started). */
export const pause = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/** `alive()` turns false on unmount, so an in-flight sequence never plays into the next step. */
export function useAlive() {
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  return () => alive.current;
}

/**
 * "Hear the whole sentence" for one or more vetted phrases on a screen (`group` = which one). Each run
 * plays the words' own clips in logical reading order (word 0 first, shown rightmost) and marks the word
 * playing. Starting another run, tapping a word, stepping back or leaving cancels it; a stale run never
 * moves or clears the mark. Nothing plays until a tap.
 */
export function usePhraseRuns() {
  const [active, setActive] = useState<{ group: number; index: number } | null>(null);
  const run = useRef(0);
  const mounted = useAlive();
  useEffect(
    () => () => {
      run.current += 1;
    },
    [],
  );
  const playAll = (group: number, words: readonly PhraseWord[]) => {
    const id = ++run.current;
    const alive = () => mounted() && run.current === id;
    void playPhrase(words, {
      play: (key) => playAudio(key),
      pause,
      alive,
      onWord: (i) => {
        if (run.current === id) setActive(i === null ? null : { group, index: i });
      },
    });
  };
  /** Every sentence in reading order (sentence n is group n), each word by word, with a short pause between sentences. */
  const playSentences = (sentences: ReadonlyArray<readonly PhraseWord[]>) => {
    const id = ++run.current;
    const alive = () => mounted() && run.current === id;
    void playPassage(sentences, {
      play: (key) => playAudio(key),
      pause,
      alive,
      onWord: (mark) => {
        if (run.current === id) setActive(mark === null ? null : { group: mark.sentence, index: mark.index });
      },
    });
  };
  const playWord = (key: string) => {
    run.current += 1;
    setActive(null);
    void playAudio(key);
  };
  const activeIn = (group: number) => (active?.group === group ? active.index : null);
  return { playAll, playSentences, playWord, activeIn };
}

/**
 * A chunk's letter roles for the roots-and-patterns highlight, from the shared rule (`phraseTokenRoles`):
 * a vetted word's root letters and pattern letters, its `الـ` as a prefix; glue words (and a joined `وَ`) plain.
 */
const chunkRoles = (chunk: PhraseChunk): RoleCluster[] => chunk.words.flatMap(({ token }) => phraseTokenRoles(token));

/**
 * Each visual word of a vetted sentence (`phraseChunks`: a proclitic وَ joined to the next word) as a
 * tap-to-hear button, in logical order inside a `dir="rtl"` row (word 0 rightmost). A joined word plays its
 * own natural clip. The word playing in "Hear the whole …" is tinted. `highlight`: root letters gold and
 * pattern letters green (color only, so the cursive joins hold).
 */
export function ChunkButtons({
  chunks,
  active,
  onWord,
  onChunk,
  compact = false,
  highlight = false,
}: {
  chunks: readonly PhraseChunk[];
  active: number | null;
  onWord: (key: string) => void;
  /** A chunk of several words with no joined clip: play its words in order. */
  onChunk: (words: readonly PhraseWord[]) => void;
  compact?: boolean;
  highlight?: boolean;
}) {
  const size = compact ? "text-[24px] lg:text-[28px]" : "text-[28px] lg:text-[32px]";
  return (
    <div dir="rtl" className={cn("flex flex-wrap justify-center", compact ? "gap-1.5" : "gap-2")} role="group" aria-label="Words in this sentence">
      {chunks.map((chunk, c) => {
        const on = active !== null && chunk.words.some((w) => w.index === active);
        const playable = chunk.key ? [chunk.key] : chunk.words.flatMap((w) => (w.key ? [w.key] : []));
        return (
          <CeramicButton
            key={`${c}-${chunk.text}`}
            variant="neutral"
            size={compact ? "sm" : "md"}
            onClick={() => (playable.length === 1 ? onWord(playable[0]) : onChunk(chunk.words))}
            disabled={playable.length === 0}
            aria-label={`Hear word ${c + 1}`}
            aria-current={on ? "true" : undefined}
            data-qa="phrase-word"
            data-index={chunk.words[0].index}
            data-joined={chunk.words.length > 1 ? "1" : undefined}
            data-active={on ? "1" : undefined}
            className={cn(compact ? "px-1.5! lg:px-2.5!" : "px-3", on && "bg-[color-mix(in_srgb,var(--learn)_14%,var(--surface-elevated))]")}
          >
            {highlight ? (
              <ArabicRoles className={cn(size, "text-ink")} roles={chunkRoles(chunk)} show={["root", "pattern"]} />
            ) : (
              <ArabicText className={cn(size, on && "text-learn")}>{chunk.text}</ArabicText>
            )}
          </CeramicButton>
        );
      })}
    </div>
  );
}

/** Show / Hide English. With `text`, the English sits above the button; without, the caller places it. */
export function EnglishToggle({ shown, onToggle, text }: { shown: boolean; onToggle: () => void; text?: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      {shown && text !== undefined ? (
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

/** The speaker button that plays a whole phrase word by word. */
function HearAllButton({ onClick, label, size = "md", keyHint = false }: { onClick: () => void; label: string; size?: "sm" | "md"; keyHint?: boolean }) {
  return (
    <CeramicButton variant="neutral" size={size} onClick={onClick} data-qa="phrase-play" className="self-center">
      <CustomGlyph name="speaker" size={size === "sm" ? 16 : 20} />
      {label}
      {keyHint ? (
        <span aria-hidden className="hidden text-xs text-ink-muted lg:inline">
          Space
        </span>
      ) : null}
    </CeramicButton>
  );
}

/* ---------- One sentence (read_check) ---------- */

/**
 * One vetted sentence: tap any word, or hear it whole (`Space`), in reading order (a joined وَ word plays its
 * own clip). No English unless `english` is given: then a Show / Hide English toggle (hidden at first).
 */
function SentencePlate({ text, english, index, compact = true }: { text: string; english?: string; index?: number; compact?: boolean }) {
  const runs = usePhraseRuns();
  const chunks = phraseChunks(phraseWords(text));
  const playAll = () => runs.playAll(0, chunkPlayback(chunks));
  const [shown, setShown] = useState(false);
  useLessonKeys({ onSpace: playAll });
  return (
    <>
      <SurfacePlate tone="elevated" padding="sm" className="flex w-full flex-col items-center gap-3 px-2 lg:px-4" data-qa="read-sentence" data-sentence={index}>
        <ChunkButtons chunks={chunks} active={runs.activeIn(0)} onWord={runs.playWord} onChunk={(words) => runs.playAll(0, words)} compact={compact} />
        {english !== undefined ? <EnglishToggle shown={shown} onToggle={() => setShown((v) => !v)} text={english} /> : null}
      </SurfacePlate>
      <HearAllButton onClick={playAll} label={LESSON_UI.hearSentence} keyHint />
    </>
  );
}

/** One sentence of a lesson's story on its own (a guided read): tap-to-hear words, hear it whole, Show / Hide English. */
export function StorySentence({ lessonId, index }: { lessonId: LessonId; index: number }) {
  const sentence = storySentences(lessonId)[index];
  if (!sentence) return null;
  return <SentencePlate text={sentence.text} english={sentence.english} index={index} compact={false} />;
}

/**
 * Two words with the same pattern side by side (the first on the right, as Arabic reads): root letters
 * gold, pattern letters green, each a tap-to-hear tile, with the “● Root ● Pattern” micro-key.
 */
function WordPair({ wordIds }: { wordIds: readonly [WordId, WordId] }) {
  return (
    <div className="flex flex-col items-center gap-2" data-qa="word-pair">
      <div dir="rtl" className="flex justify-center gap-3">
        {wordIds.map((id) => (
          <CeramicButton
            key={id}
            variant="neutral"
            onClick={() => void playAudio(lexAudioKey({ word: id }))}
            aria-label={`Hear ${WORDS[id].english}`}
            data-qa="pair-word"
            data-word={id}
            className="h-auto min-w-32 flex-col gap-0 px-5 py-2"
          >
            <ArabicRoles className="text-[44px] text-ink lg:text-[48px]" roles={wordLetterRoles(id)} show={["root", "pattern"]} />
          </CeramicButton>
        ))}
      </div>
      <RoleKey />
    </div>
  );
}

/**
 * Read, then pick the English meaning: two words that share a pattern, or one sentence of the lesson's
 * story. Ungraded (the runner never re-queues, grades or schedules it); the step's own hint or why-line
 * shows after Check.
 */
export function ReadCheck({
  step,
  onComplete,
  eyebrow,
  continueLabel,
}: {
  step: Step<"read_check">;
  onComplete: () => void;
  /** Replaces the default eyebrow (e.g. "Question 1 of 2" inside a story check). */
  eyebrow?: string;
  continueLabel?: string;
}) {
  const ex = useChoiceExercise({ optionCount: step.choices.length, correctIndex: step.correctIndex, onComplete: () => onComplete() });
  const { show } = step;
  return (
    <div className="flex flex-col gap-5" data-qa="read-check" data-show={show.type} data-sentence={show.type === "sentence" ? show.index : undefined}>
      <ExercisePrompt eyebrow={eyebrow ?? (show.type === "pair" ? "Word pattern" : "Reading check")} title={promptTitle(step.copy, "Read it, then pick what it means")} />
      {show.type === "pair" ? <WordPair wordIds={show.wordIds} /> : <SentencePlate text={show.text} />}
      <div className="flex flex-col gap-3" role="group" aria-label="Choices">
        {step.choices.map((line, i) => (
          <OptionButton key={line} index={i} state={ex.optionState(i)} onPick={ex.pick} label={copyText(line)}>
            <span className="text-[15px] font-bold">
              <CopyText line={line} />
            </span>
          </OptionButton>
        ))}
      </div>
      <ExerciseFooter ex={ex} headline={guidedHeadline(step.copy, ex.correct)} feedback={guidedFeedback(step.copy, ex.correct)} continueLabel={continueLabel} />
    </div>
  );
}

/* ---------- Story comprehension (story_check) ---------- */

/**
 * Story questions one at a time ("Question 1 of 2"): each above its story sentence (tap-to-hear, no English),
 * with the question's own hint or why-line after Check. Ungraded: the runner only hears that it finished.
 */
export function StoryCheck({ step, onComplete }: { step: Step<"story_check">; onComplete: () => void }) {
  const [index, setIndex] = useState(0);
  const count = step.questions.length;
  const q = step.questions[index];
  const last = index === count - 1;
  return (
    <div data-qa="story-check" data-question={index} data-questions={count}>
      <ReadCheck
        key={index}
        step={{ kind: "read_check", id: `${step.id}:q${index}`, show: q.show, choices: q.choices, correctIndex: q.correctIndex, copy: q.copy }}
        eyebrow={`Question ${index + 1} of ${count}`}
        continueLabel={last ? undefined : LESSON_UI.nextQuestion}
        onComplete={() => (last ? onComplete() : setIndex(index + 1))}
      />
    </div>
  );
}

/* ---------- The whole story (story_read) ---------- */

/** A quiet text toggle (aria-pressed), styled like Show / Hide English. */
function TextToggle({ on, onToggle, labels, qa }: { on: boolean; onToggle: () => void; labels: readonly [string, string]; qa: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={on}
      className="min-h-10 text-sm font-semibold text-ink-muted underline underline-offset-4 hover:text-ink"
      data-qa={qa}
    >
      {on ? labels[1] : labels[0]}
    </button>
  );
}

/**
 * Every sentence of a lesson's story in reading order: each word tap-to-hear (a proclitic وَ joined to the
 * next word, one clip), each sentence with its own "Hear sentence n" (word by word, the word playing marked),
 * and one Show / Hide English for all of them. `fullPassage`: one "Hear the full passage" (every sentence in
 * reading order) instead of one button per sentence. `highlight`: a "Highlight roots & patterns" toggle, off
 * at first; while on, root letters are gold, pattern letters green, and the “● Root ● Pattern” key shows.
 */
export function StoryPassage({ lessonId, fullPassage = false, highlight = false }: { lessonId: LessonId; fullPassage?: boolean; highlight?: boolean }) {
  const sentences = storySentences(lessonId);
  const [english, setEnglish] = useState(false);
  const [roles, setRoles] = useState(false);
  const runs = usePhraseRuns();
  const chunks = sentences.map((s) => phraseChunks(phraseWords(s.text)));
  const playPassage = () => runs.playSentences(chunks.map(chunkPlayback));
  useLessonKeys({ onSpace: fullPassage ? playPassage : undefined });
  return (
    <div className={cn("flex w-full flex-col items-center", fullPassage ? "gap-4" : "gap-3")} data-qa="story-passage" data-highlight={roles ? "1" : undefined}>
      <ol className={cn("flex w-full flex-col", fullPassage ? "gap-3" : "gap-2.5")} aria-label="Story">
        {sentences.map((s, i) => (
          <li key={i}>
            <SurfacePlate tone="elevated" padding="sm" className="flex flex-col items-center gap-2 px-2 lg:px-3" data-qa="story-sentence" data-sentence={i}>
              <ChunkButtons
                chunks={chunks[i]}
                active={runs.activeIn(i)}
                onWord={runs.playWord}
                onChunk={(words) => runs.playAll(i, words)}
                compact={!fullPassage}
                highlight={roles}
              />
              {english ? (
                <p className="text-center text-[15px] text-ink" data-qa="english-meaning">
                  {s.english}
                </p>
              ) : null}
              {fullPassage ? null : <HearAllButton onClick={() => runs.playAll(i, chunkPlayback(chunks[i]))} label={`Hear sentence ${i + 1}`} size="sm" />}
            </SurfacePlate>
          </li>
        ))}
      </ol>
      {fullPassage ? <HearAllButton onClick={playPassage} label={LESSON_UI.hearPassage} keyHint /> : null}
      {roles ? <RoleKey /> : null}
      <div className="flex flex-wrap items-center justify-center gap-x-6">
        <EnglishToggle shown={english} onToggle={() => setEnglish((v) => !v)} />
        {highlight ? <TextToggle on={roles} onToggle={() => setRoles((v) => !v)} labels={[LESSON_UI.highlightRoles, LESSON_UI.hideHighlights]} qa="highlight-toggle" /> : null}
      </div>
    </div>
  );
}

/* ---------- Listen, then pick (listen_pick) ---------- */

/** A tap-to-hear card for a word or glue word met on sight (its Arabic and meaning). */
export function SightWordCard({ lexRef }: { lexRef: LexRef }) {
  return (
    <CeramicButton
      variant="neutral"
      onClick={() => void playAudio(lexAudioKey(lexRef))}
      aria-label={`Hear ${lexEnglish(lexRef)}`}
      data-qa="sight-word"
      data-lex={lexId(lexRef)}
      className="h-auto min-w-36 flex-col gap-0 self-center px-6 py-2"
    >
      <ArabicText className="text-[48px] text-ink">{lexText(lexRef)}</ArabicText>
      <span className="flex items-center gap-1.5 text-sm font-semibold text-ink-muted">
        <CustomGlyph name="speaker" size={16} />
        {lexEnglish(lexRef)}
      </span>
    </CeramicButton>
  );
}

/**
 * Hear one word or glue word, pick it from Arabic-only tiles (the meaning shows after Check). Tap-to-play:
 * the prominent Play audio button is the question.
 */
export function ListenPick({ step, onComplete }: ExerciseProps<Step<"listen_pick">>) {
  const ex = useChoiceExercise({ optionCount: step.options.length, correctIndex: step.correctIndex, onComplete, audioKey: lexAudioKey(step.target), drill: true });
  return (
    <div className="flex flex-col gap-5" data-qa="listen-pick">
      <ExercisePrompt eyebrow="Listen first" title={promptTitle(step.copy, LESSON_UI.whichWord)} />
      <ListenButton onClick={ex.replay} played={ex.played} prominent />
      <OptionGrid count={step.options.length}>
        {step.options.map((ref, i) => {
          const rootId = ref.word ? WORDS[ref.word].rootId : null;
          return (
            <TextTileOption
              key={lexId(ref)}
              index={i}
              state={ex.optionState(i)}
              onPick={ex.pick}
              voweled={lexText(ref)}
              english={lexEnglish(ref)}
              rootLetters={rootId ? ROOTS[rootId].letters : undefined}
              reveal={ex.checked}
            />
          );
        })}
      </OptionGrid>
      <ExerciseFooter ex={ex} headline={guidedHeadline(step.copy, ex.correct)} feedback={ex.checked ? guidedFeedback(step.copy, ex.correct) : undefined} />
    </div>
  );
}
