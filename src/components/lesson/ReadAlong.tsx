"use client";

import { UI_COPY, uiText } from "@/data/uiCopy";
import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { ArabicRoles, ArabicText, CeramicButton, CustomGlyph, SurfacePlate } from "@/components/ceramic";
import { AudioWave } from "@/components/ui/AudioWave";
import { RoleKey } from "@/components/ui/RoleKey";
import { copyText, type CopyLine } from "@/data/copy";
import { lexAudioKey, lexEnglish, lexId, lexText, type LexRef } from "@/data/entities/lexicon";
import { phraseTokenRoles, phraseTokenWord, wordLetterRoles } from "@/data/entities/patterns";
import { ROOTS, WORDS } from "@/data/mvpLexicon";
import { LESSON_UI } from "@/data/promptTemplates";
import type { LessonId, RootId, WordId } from "@/data/types";
import type { RoleCluster } from "@/engine/arabicUtils";
import { storySentences, type LessonStep, type StoryCheck } from "@/engine/lessonPlan";
import { useLessonKeys } from "@/hooks/useLessonKeys";
import { playAudio } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { TAP_SCALE } from "@/lib/motion";
import { chunkLineGroups, chunkPlayback, phraseChunks, phraseWords, playPassage, playPhrase, type PhraseChunk, type PhraseWord } from "@/lib/phrasePlayback";
import { CopyText, guidedFeedback, guidedHeadline, promptTitle } from "./CopyText";
import { ExerciseFooter, ExercisePrompt, ListenButton, OptionButton, OptionGrid, TextTileOption } from "./exercises/ExerciseParts";
import { useChoiceExercise, type ChoiceExercise, type ExerciseProps } from "./exercises/useChoiceExercise";
import { HeaderAction } from "./LessonFooter";
import { TeachFrame } from "./TeachBeat";
import { useSessionSignals } from "./SessionSignals";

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
 * A sentence's rows as running Arabic text: the row starts on the right and wraps like a line of text
 * (continuation rows right-aligned), and the whole block is centered while it fits on one row (`w-fit`).
 */
const SENTENCE_ROW = "mx-auto flex w-fit max-w-full flex-wrap justify-start";

/** The word playing in "Hear the whole …": an ink outline and a sand background, never a text color (gold and green mean root and pattern). */
export const PLAYING = "bg-surface! outline-2 outline-offset-2 outline-ink";

/**
 * Each visual word of a vetted sentence (`phraseChunks`: a proclitic وَ joined to the next word) as a
 * tap-to-hear button, in logical order inside a `dir="rtl"` row (word 0 rightmost). A joined word plays its
 * own natural clip. A glue word never ends a row on its own (`chunkLineGroups`: فِي stays with المَعْلَم). The
 * word playing in "Hear the whole …" is outlined, its Arabic still neutral ink. `highlight`: root letters gold
 * and pattern letters green (color only, so the cursive joins hold).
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
  /** A one-clip word: its clip and the chunk's index (e.g. for the Root Lens nudge). */
  onWord: (key: string, chunk: number) => void;
  /** A chunk of several words with no joined clip: play its words in order. */
  onChunk: (words: readonly PhraseWord[], chunk: number) => void;
  compact?: boolean;
  highlight?: boolean;
}) {
  const size = compact ? "text-[24px] lg:text-[28px]" : "text-[30px] lg:text-[34px]";
  const gap = compact ? "gap-1.5" : "gap-x-1.5 gap-y-1";
  // The last word tapped spreads one ring (decorative; still under reduced motion).
  const [tap, setTap] = useState<{ c: number; n: number } | null>(null);
  const button = (c: number) => {
    const chunk = chunks[c];
    const on = active !== null && chunk.words.some((w) => w.index === active);
    const playable = chunk.key ? [chunk.key] : chunk.words.flatMap((w) => (w.key ? [w.key] : []));
    return (
      <motion.button
        key={`${c}-${chunk.text}`}
        type="button"
        whileTap={{ scale: TAP_SCALE }}
        transition={{ type: "spring", stiffness: 520, damping: 28 }}
        onClick={() => {
          setTap((t) => ({ c, n: (t?.n ?? 0) + 1 }));
          if (playable.length === 1) onWord(playable[0], c);
          else onChunk(chunk.words, c);
        }}
        disabled={playable.length === 0}
        aria-label={uiText(UI_COPY.common.hearWordN, { n: c + 1 })}
        aria-current={on ? "true" : undefined}
        data-qa="phrase-word"
        data-index={chunk.words[0].index}
        data-joined={chunk.words.length > 1 ? "1" : undefined}
        data-active={on ? "1" : undefined}
        data-playing={on ? "1" : undefined}
        className={cn(
          "relative inline-flex items-center rounded-xl border border-transparent transition-colors hover:border-line hover:bg-hover disabled:opacity-50",
          compact ? "min-h-11 px-1.5 lg:px-2.5" : "min-h-14 px-2.5 lg:px-3",
          on && PLAYING,
        )}
      >
        {/* Always the role-aware rendering, so switching the lens only changes colors (180ms), never the text. */}
        <ArabicRoles
          className={cn(size, "text-ink [&_span]:transition-colors [&_span]:duration-200")}
          roles={chunkRoles(chunk)}
          show={highlight ? ["root", "pattern"] : []}
        />
        {on ? <AudioWave on className="absolute bottom-0.5 left-1/2 -translate-x-1/2 text-mut" /> : null}
        {tap?.c === c ? <span key={tap.n} aria-hidden className="tap-ripple text-mut" onAnimationEnd={() => setTap((t) => (t && t.n === tap.n ? null : t))} /> : null}
      </motion.button>
    );
  };
  return (
    <div dir="rtl" className={cn(SENTENCE_ROW, gap)} role="group" aria-label={UI_COPY.read.wordsInSentence}>
      {chunkLineGroups(chunks).map((group) =>
        group.length === 1 ? (
          button(group[0])
        ) : (
          <span key={`group-${group[0]}`} className={cn("flex", gap)} data-qa="phrase-group">
            {group.map(button)}
          </span>
        ),
      )}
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
function HearAllButton({ onClick, label, size = "md", keyHint = false, ghost = false }: { onClick: () => void; label: string; size?: "sm" | "md"; keyHint?: boolean; ghost?: boolean }) {
  if (ghost) {
    return (
      <motion.button
        type="button"
        whileTap={{ scale: TAP_SCALE }}
        onClick={onClick}
        data-qa="phrase-play"
        className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-[13.5px] font-bold text-ink transition-colors hover:bg-hover"
      >
        <CustomGlyph name="speaker" size={18} />
        {label}
        {keyHint ? (
          <span aria-hidden className="hidden rounded border border-divider px-1 text-[11px] text-ink-muted lg:inline">
            {UI_COPY.keys.space}
          </span>
        ) : null}
      </motion.button>
    );
  }
  return (
    <CeramicButton variant="neutral" size={size} onClick={onClick} data-qa="phrase-play" className="self-center">
      <CustomGlyph name="speaker" size={size === "sm" ? 16 : 20} />
      {label}
      {keyHint ? (
        <span aria-hidden className="hidden text-xs text-ink-muted lg:inline">
          {UI_COPY.keys.space}
        </span>
      ) : null}
    </CeramicButton>
  );
}

/* ---------- One sentence (read_check) ---------- */

/**
 * One vetted sentence: tap any word, or hear it whole (`Space`), in reading order (word 0 first, shown rightmost;
 * a joined وَ word plays its own clip). Never any English.
 */
function SentencePlate({ text, index, compact = true }: { text: string; index?: number; compact?: boolean }) {
  const runs = usePhraseRuns();
  const chunks = phraseChunks(phraseWords(text));
  const playAll = () => runs.playAll(0, chunkPlayback(chunks));
  useLessonKeys({ onSpace: playAll });
  return (
    <>
      <SurfacePlate tone="elevated" padding="sm" className="flex w-full flex-col items-center gap-3 px-2 lg:px-4" data-qa="read-sentence" data-sentence={index}>
        <ChunkButtons chunks={chunks} active={runs.activeIn(0)} onWord={runs.playWord} onChunk={(words) => runs.playAll(0, words)} compact={compact} />
      </SurfacePlate>
      <HearAllButton onClick={playAll} label={LESSON_UI.hearSentence} keyHint />
    </>
  );
}

/**
 * Two words with the same pattern side by side (the first on the right, as Arabic reads): root letters
 * gold, pattern letters green, each a tap-to-hear tile, with the “● Root ● Pattern” micro-key. No aria-label:
 * each tile is named by its own Arabic (`lang="ar"`), so a screen reader never hears the meaning the check asks for.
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

/** English answer choices for a read check, each a copy line. */
function ChoiceList({ choices, ex }: { choices: readonly CopyLine[]; ex: ChoiceExercise }) {
  return (
    <div className="flex flex-col gap-3" role="group" aria-label={UI_COPY.common.choices}>
      {choices.map((line, i) => (
        <OptionButton key={line} index={i} state={ex.optionState(i)} onPick={ex.pick} label={copyText(line)}>
          <span className="text-[15px] font-bold">
            <CopyText line={line} />
          </span>
        </OptionButton>
      ))}
    </div>
  );
}

/**
 * Read, then pick the English meaning: two words that share a pattern, or one sentence of the lesson's
 * story. Ungraded (the runner never re-queues, grades or schedules it); the step's own hint or why-line
 * shows after Check.
 */
export function ReadCheck({ step, onComplete }: { step: Step<"read_check">; onComplete: () => void }) {
  const ex = useChoiceExercise({ optionCount: step.choices.length, correctIndex: step.correctIndex, onComplete: () => onComplete() });
  const { show } = step;
  return (
    <div className="flex flex-col gap-5" data-qa="read-check" data-show={show.type} data-sentence={show.type === "sentence" ? show.index : undefined}>
      <ExercisePrompt eyebrow={show.type === "pair" ? UI_COPY.common.wordPattern : UI_COPY.read.readingCheck} title={promptTitle(step.copy, UI_COPY.read.readThenPick)} />
      {show.type === "pair" ? <WordPair wordIds={show.wordIds} /> : <SentencePlate text={show.text} />}
      <ChoiceList choices={step.choices} ex={ex} />
      <ExerciseFooter ex={ex} headline={guidedHeadline(step.copy, ex.correct)} feedback={guidedFeedback(step.copy, ex.correct)} />
    </div>
  );
}

/* ---------- The Root Lens (SPEC §12T) ---------- */

/** The root of the first rooted vetted word in a chunk (a joined وَالكَاتِب → ك ت ب), or `null` (بَاب, a glue word). */
function chunkRoot(chunk: PhraseChunk): RootId | null {
  for (const { token } of chunk.words) {
    const id = phraseTokenWord(token);
    if (id && WORDS[id].rootId) return WORDS[id].rootId;
  }
  return null;
}

/** True when the chunks draw both colors under the lens (root letters and pattern letters), so the key belongs. */
const showsRootAndPattern = (chunks: readonly PhraseChunk[]) => {
  const roles = new Set(chunks.flatMap(chunkRoles).map((c) => c.role));
  return roles.has("root") && roles.has("pattern");
};

/**
 * The Root Lens on one story screen: off at first. While on, a tapped word (still played as usual) shows its
 * root's letters and core idea in the nudge; never the word's own English. Switching it off clears the peek.
 */
function useRootLens() {
  const [on, setOn] = useState(false);
  const [peek, setPeek] = useState<{ rootId: RootId | null } | null>(null);
  // Tallied quietly for the wrap-up's "Clean run" cue; never shown as a penalty.
  const signals = useSessionSignals();
  return {
    on,
    peek,
    toggle: () => {
      if (!on) signals.rootLens();
      setOn(!on);
      setPeek(null);
    },
    peekAt: (chunk: PhraseChunk) => {
      if (on) setPeek({ rootId: chunkRoot(chunk) });
    },
  };
}

/** The Root Lens pill (`aria-pressed`): its name stays "Root Lens"; the Off / On chip shows the state. */
export function RootLensToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: TAP_SCALE }}
      onClick={onToggle}
      aria-pressed={on}
      aria-label={LESSON_UI.rootLens}
      data-qa="root-lens-toggle"
      className="glass inline-flex min-h-11 items-center gap-2.5 rounded-full py-1 pr-1.5 pl-3 text-[13.5px] font-semibold text-ink"
    >
      {LESSON_UI.rootLens}
      <span className="sr-only">{on ? LESSON_UI.rootLensOn : LESSON_UI.rootLensOff}</span>
      {/* A tactile switch: the thumb springs across; the track turns ink while the lens is on. */}
      <span aria-hidden className={cn("relative h-6 w-10 rounded-full transition-colors duration-200", on ? "bg-ink" : "bg-line2")}>
        <motion.span
          className="absolute top-[3px] left-[3px] h-[18px] w-[18px] rounded-full bg-bg shadow-[0_1px_2px_rgba(0,0,0,.25)]"
          animate={{ x: on ? 16 : 0 }}
          transition={{ type: "spring", stiffness: 520, damping: 30 }}
        />
      </span>
    </motion.button>
  );
}

/** A root's three letters, right to left, gold, with English-font separators so the dots never read as nuqta. */
export function RootLetterRow({ rootId, className }: { rootId: RootId; className?: string }) {
  return (
    <span dir="rtl" className="flex items-center justify-center gap-3" aria-label={uiText(UI_COPY.read.rootLetters, { letters: ROOTS[rootId].letters.join(" ") })} data-qa="root-letters">
      {ROOTS[rootId].letters.map((l, i) => (
        <span key={`${l}-${i}`} className="flex items-center gap-3">
          {i > 0 ? (
            <span aria-hidden className="text-lg font-bold text-gold-lip">
              ·
            </span>
          ) : null}
          <ArabicText className={cn("text-gold-lip", className ?? "text-[36px] lg:text-[42px]")}>{l}</ArabicText>
        </span>
      ))}
    </span>
  );
}

/**
 * What the lens adds under the text while it is on: the nudge (tap a word → its root letters and core idea,
 * or a note that it has no root) and, only where the visible text draws both colors, the “● Root ● Pattern” key.
 */
function RootLensPanel({ peek, showKey }: { peek: { rootId: RootId | null } | null; showKey: boolean }) {
  return (
    // `contents`: inside a story card the key slides into the card's header and the nudge sits under the words.
    <div className="contents" data-qa="root-lens-panel">
      <motion.span
        initial={{ opacity: 0, x: 10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
        className="flex justify-center [grid-area:key] sm:justify-end"
      >
        {showKey ? <RoleKey /> : null}
      </motion.span>
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
        className="flex min-h-14 w-full items-center justify-center rounded-xl bg-well px-4 py-2 text-center text-[15px] [grid-area:nudge]"
        aria-live="polite"
        data-qa="root-nudge"
        data-root={peek?.rootId ?? undefined}
      >
        {peek === null ? (
          <CopyText line={LESSON_UI.rootLensTap} className="text-ink-muted" />
        ) : peek.rootId === null ? (
          <CopyText line={LESSON_UI.rootLensNoRoot} className="text-ink-muted" />
        ) : (
          <span className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <RootLetterRow rootId={peek.rootId} className="text-[28px] lg:text-[32px]" />
            <span className="font-semibold text-ink-muted" data-qa="root-nudge-meaning">
              {LESSON_UI.coreIdea}: {ROOTS[peek.rootId].core.toLowerCase()}
            </span>
          </span>
        )}
      </motion.div>
    </div>
  );
}

/* ---------- A progressive story beat (story_sentence) ---------- */

const STORY_PROMPT = "block text-[17px] leading-relaxed font-bold text-ink lg:text-lg";

/**
 * The sentences already read, above the active one: dimmed, in natural RTL flow (a glue word kept with the word
 * after it, continuation rows right-aligned), not tappable. Under the
 * Root Lens they show their root and pattern colors too (color only, so the cursive joins hold).
 */
function StoryContext({ chunks, lens }: { chunks: ReadonlyArray<readonly PhraseChunk[]>; lens: boolean }) {
  if (chunks.length === 0) return null;
  return (
    <section aria-label={LESSON_UI.storySoFar} className="w-full border-b border-line px-2 pb-3 opacity-70 [grid-area:context]" data-qa="story-context">
      <ol className="flex flex-col gap-0.5">
        {chunks.map((sentence, i) => (
          <li key={i} dir="rtl" className={cn(SENTENCE_ROW, "gap-x-2.5")} data-qa="context-sentence" data-sentence={i}>
            {chunkLineGroups(sentence).map((group) => (
              <span key={group[0]} className="flex gap-x-2.5">
                {group.map((c) =>
                  lens ? (
                    <ArabicRoles key={c} className="text-[22px] text-ink-muted lg:text-[24px]" roles={chunkRoles(sentence[c])} show={["root", "pattern"]} />
                  ) : (
                    <ArabicText key={c} className="text-[22px] text-ink-muted lg:text-[24px]">
                      {sentence[c].text}
                    </ArabicText>
                  ),
                )}
              </span>
            ))}
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * One beat of a progressive story: its reading prompt, the sentences read so far (dimmed), the active sentence
 * (every word tap-to-hear, "Hear the sentence" with `Space`, word 0 first and shown rightmost), the Root Lens
 * (off at first) and, when the beat has one, a light story check under it. Never any English. Ungraded.
 */
export function StoryBeat({ step, onComplete }: { step: Step<"story_sentence">; onComplete: () => void }) {
  const sentences = storySentences(step.lessonId);
  const runs = usePhraseRuns();
  const lens = useRootLens();
  const context = sentences.slice(0, step.index).map((s) => phraseChunks(phraseWords(s.text)));
  const chunks = phraseChunks(phraseWords(sentences[step.index]?.text ?? ""));
  const playAll = () => runs.playAll(0, chunkPlayback(chunks));
  useLessonKeys({ onSpace: playAll });
  const title = <CopyText line={step.copy} className={STORY_PROMPT} />;
  const body = (
    <div className="flex w-full flex-col items-center gap-4" data-qa="story-beat" data-sentence={step.index} data-lens={lens.on ? "1" : undefined}>
      <HeaderAction>
        <RootLensToggle on={lens.on} onToggle={lens.toggle} />
      </HeaderAction>
      {/* The manuscript card: its header (the key, only while the lens is on), the lines read so far
          dimmed above a divider, the active sentence, the lens nudge, then the card's own listening footer. */}
      <div
        className="glass grid w-full gap-3 rounded-2xl px-3 pt-4 pb-2 [grid-template-areas:'key'_'context'_'words'_'nudge'_'foot'] sm:px-5 lg:pt-6"
        data-qa="read-sentence"
        data-sentence={step.index}
      >
        <StoryContext chunks={context} lens={lens.on} />
        <div className="py-2 [grid-area:words] lg:py-4">
          <ChunkButtons
            chunks={chunks}
            active={runs.activeIn(0)}
            onWord={(key, c) => {
              runs.playWord(key);
              lens.peekAt(chunks[c]);
            }}
            onChunk={(words, c) => {
              runs.playAll(0, words);
              lens.peekAt(chunks[c]);
            }}
            highlight={lens.on}
          />
        </div>
        {lens.on ? <RootLensPanel peek={lens.peek} showKey={showsRootAndPattern([...context.flat(), ...chunks])} /> : null}
        <div className="flex flex-col items-center gap-1 border-t border-line pt-2 [grid-area:foot] sm:flex-row sm:justify-between sm:pl-2">
          <span className="text-[13px] text-mut">{LESSON_UI.tapWordAlone}</span>
          <HearAllButton onClick={playAll} label={LESSON_UI.hearStorySentence} keyHint ghost />
        </div>
      </div>
    </div>
  );
  if (!step.check) {
    return (
      <TeachFrame eyebrow={step.eyebrow} title={title} onContinue={onComplete}>
        {body}
      </TeachFrame>
    );
  }
  return (
    <div className="flex flex-col gap-5" data-qa="story-beat-check">
      <ExercisePrompt eyebrow={step.eyebrow} title={title} />
      {body}
      <StoryQuestion check={step.check} onComplete={onComplete} />
    </div>
  );
}

/** A light story check under its sentence: one English question, English choices, the hint or why after Check. */
function StoryQuestion({ check, onComplete }: { check: StoryCheck; onComplete: () => void }) {
  const signals = useSessionSignals();
  const ex = useChoiceExercise({
    optionCount: check.choices.length,
    correctIndex: check.correctIndex,
    onComplete: () => onComplete(),
    // A miss shows the one-clue hint, so the wrap-up won't call this a clean run (no penalty either way).
    onChecked: (correct) => (correct ? undefined : signals.hint()),
  });
  return (
    <section className="flex flex-col gap-3 pt-2" aria-label={LESSON_UI.storyCheck} data-qa="story-question">
      <div className="flex flex-col gap-1 text-center">
        <p className="text-sm font-semibold text-ink-muted">{LESSON_UI.storyCheck}</p>
        <CopyText line={check.copy.prompt ?? ""} className="block text-lg leading-snug font-extrabold text-ink" />
      </div>
      <ChoiceList choices={check.choices} ex={ex} />
      <ExerciseFooter ex={ex} headline={guidedHeadline(check.copy, ex.correct)} feedback={guidedFeedback(check.copy, ex.correct)} />
    </section>
  );
}

/* ---------- The whole story (story_read) ---------- */

/**
 * Every sentence of a lesson's story in reading order: each word tap-to-hear (a proclitic وَ joined to the
 * next word, one clip), each sentence with its own "Hear sentence n" (word by word, the word playing marked),
 * and one Show / Hide English for all of them (hidden at first). `fullPassage`: one "Hear the whole story"
 * (every sentence in reading order) instead of one button per sentence, with roomier spacing. `rootLens`: the
 * Root Lens pill, off at first (root letters gold, pattern letters green, the key, a tapped word's root).
 */
export function StoryPassage({ lessonId, fullPassage = false, rootLens = false }: { lessonId: LessonId; fullPassage?: boolean; rootLens?: boolean }) {
  const sentences = storySentences(lessonId);
  const [english, setEnglish] = useState(false);
  const lens = useRootLens();
  const runs = usePhraseRuns();
  const chunks = sentences.map((s) => phraseChunks(phraseWords(s.text)));
  const playPassage = () => runs.playSentences(chunks.map(chunkPlayback));
  useLessonKeys({ onSpace: fullPassage ? playPassage : undefined });
  return (
    <div className={cn("flex w-full flex-col items-center", fullPassage ? "gap-5" : "gap-3")} data-qa="story-passage" data-lens={lens.on ? "1" : undefined}>
      <ol className={cn("flex w-full flex-col", fullPassage ? "gap-4" : "gap-2.5")} aria-label={UI_COPY.read.story}>
        {sentences.map((s, i) => (
          <li key={i}>
            <SurfacePlate tone="elevated" padding="sm" className={cn("flex flex-col items-center gap-2 px-2 lg:px-3", fullPassage && "py-3")} data-qa="story-sentence" data-sentence={i}>
              <ChunkButtons
                chunks={chunks[i]}
                active={runs.activeIn(i)}
                onWord={(key, c) => {
                  runs.playWord(key);
                  lens.peekAt(chunks[i][c]);
                }}
                onChunk={(words, c) => {
                  runs.playAll(i, words);
                  lens.peekAt(chunks[i][c]);
                }}
                compact={!fullPassage}
                highlight={lens.on}
              />
              {english ? (
                <p className="text-center text-[15px] text-ink" data-qa="english-meaning">
                  {s.english}
                </p>
              ) : null}
              {fullPassage ? null : <HearAllButton onClick={() => runs.playAll(i, chunkPlayback(chunks[i]))} label={uiText(UI_COPY.read.hearSentenceN, { n: i + 1 })} size="sm" />}
            </SurfacePlate>
          </li>
        ))}
      </ol>
      {fullPassage ? <HearAllButton onClick={playPassage} label={LESSON_UI.hearPassage} keyHint /> : null}
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
        {rootLens ? (
          <HeaderAction>
            <RootLensToggle on={lens.on} onToggle={lens.toggle} />
          </HeaderAction>
        ) : null}
        <EnglishToggle shown={english} onToggle={() => setEnglish((v) => !v)} />
      </div>
      {rootLens && lens.on ? <RootLensPanel peek={lens.peek} showKey={showsRootAndPattern(chunks.flat())} /> : null}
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
      aria-label={uiText(UI_COPY.common.hear, { what: lexEnglish(lexRef) })}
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
      <ExercisePrompt eyebrow={UI_COPY.read.listenFirst} title={promptTitle(step.copy, LESSON_UI.whichWord)} />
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
