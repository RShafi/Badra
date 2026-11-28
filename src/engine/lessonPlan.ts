/**
 * Pure lesson / review / placement planners (SPEC §5). Zero React, zero timers.
 * Every Arabic string a step carries is read from the vetted data files (or derived via
 * `stripHarakat` / whitespace splitting); planners only choose and order vetted content.
 * Option order is shuffled with a string seed, so a given plan is always identical.
 */
import { DOT_FAMILIES, LESSONS_BY_ID, PLACEMENT_GATE } from "@/data/mvpCurriculum";
import { ACOUSTIC_DUELS, COUSIN_FOIL_SETS, DEFINITE_PREFIX, PATTERNS, ROOTS, WORD_IDS, WORDS, isBattleRole } from "@/data/mvpLexicon";
import { STAGES } from "@/data/mvpStages";
import type { AcousticDuelId, CousinOption, LessonId, PatternId, RootId, WordEntity, WordId } from "@/data/types";
import { isNonConnector, matchesUnvoweled, segmentLetters, splitArabicTokens, stripHarakat } from "./arabicUtils";
import type { StarTier } from "./fsrsEngine";
import { seededShuffle } from "./random";

/* ---------- Step shapes ---------- */

export type ChoiceStep = { id: string; correctIndex: number };

export type LessonStep =
  | { kind: "intro_letters"; id: string; letters: readonly string[] }
  | { kind: "imprint"; id: string; wordId: WordId }
  | { kind: "root_reveal"; id: string; rootId: RootId; wordIds: readonly WordId[] }
  | ({ kind: "sound_dot_letter"; wordId: WordId; position: number; options: readonly string[] } & ChoiceStep)
  | ({ kind: "sound_dot_word"; wordId: WordId; options: readonly WordId[] } & ChoiceStep)
  | ({ kind: "join_or_break"; wordId: WordId; letters: readonly [string, string]; joins: boolean } & ChoiceStep)
  | ({ kind: "morph_craft"; wordId: WordId; options: readonly PatternId[] } & ChoiceStep)
  | ({ kind: "deduce"; wordId: WordId; options: readonly WordId[] } & ChoiceStep)
  | { kind: "root_spotter"; id: string; wordId: WordId }
  | ({ kind: "phrase_fill"; wordId: WordId; star: StarTier; tokens: readonly string[]; targetIndex: number; options: readonly string[] } & ChoiceStep)
  | ({ kind: "acoustic_duel"; duelId: AcousticDuelId; pair: number; playSide: 0 | 1; options: readonly [string, string] } & ChoiceStep)
  | ({ kind: "cousin"; setId: string; rootId: RootId; anchorId: WordId; options: readonly CousinOption[] } & ChoiceStep)
  | ({ kind: "blind_audio"; wordId: WordId; options: readonly WordId[] } & ChoiceStep)
  | { kind: "passage"; id: string; lessonId: LessonId; text: string };

export type LessonStepKind = LessonStep["kind"];

/** Steps the learner answers (and that can be re-queued when missed). */
export type GradedStep = Extract<LessonStep, { correctIndex: number }> | Extract<LessonStep, { kind: "root_spotter" }>;

export function isGradedStep(step: LessonStep): step is GradedStep {
  return "correctIndex" in step || step.kind === "root_spotter";
}

export interface LessonPlan {
  lessonId: LessonId;
  steps: LessonStep[];
}

export interface PlanContext {
  /** Current star tier of an unlocked word (passage phrase taps use it). Defaults to 1. */
  starOf?: (wordId: WordId) => StarTier | undefined;
}

/* ---------- Small helpers ---------- */

const PATTERN_ORDER: readonly PatternId[] = ["faail", "mifaal", "mafal", "mafool"];

const isDerived = (w: WordEntity) => isBattleRole(w.role);

/** Builds a shuffled option list and records where the answer landed. */
function choice<T>(correct: T, distractors: readonly T[], seed: string, eq: (a: T, b: T) => boolean = Object.is) {
  const options = seededShuffle([correct, ...distractors], seed);
  return { options, correctIndex: options.findIndex((o) => eq(o, correct)) };
}

/** Picks `count` distractor word IDs: preferred pool first, then same role, then anything else. */
function pickWordFoils(target: WordId, count: number, seed: string, preferred: readonly WordId[] = []): WordId[] {
  const role = WORDS[target].role;
  const pools = [
    preferred,
    WORD_IDS.filter((id) => WORDS[id].role === role),
    WORD_IDS,
  ];
  const picked: WordId[] = [];
  for (const pool of pools) {
    for (const id of seededShuffle(pool, `${seed}:${picked.length}`)) {
      if (picked.length >= count) break;
      if (id === target || picked.includes(id)) continue;
      // Never offer a foil that reads the same as the answer once harakat are stripped.
      if (matchesUnvoweled(WORDS[id].voweled, WORDS[target].voweled)) continue;
      picked.push(id);
    }
  }
  return picked;
}

/** The three forms of a word's vetted context phrase, by star tier. */
export function phraseForStar(word: WordEntity, star: StarTier): string {
  if (star === 1) return word.phraseVoweled;
  if (star === 2) return word.phrasePartial;
  return word.phraseUnvoweled;
}

function targetToken(word: WordEntity, star: StarTier): string {
  return splitArabicTokens(phraseForStar(word, star))[word.phraseTargetIndex];
}

/** The vetted `الـ` prefix without its display tatweel (U+0640). */
const ARTICLE = stripHarakat(DEFINITE_PREFIX.text).replace(/\u0640/g, "");
const hasArticle = (token: string) => stripHarakat(token).startsWith(ARTICLE);

/* ---------- Step builders ---------- */

function phraseFillStep(wordId: WordId, star: StarTier, seedBase: string): LessonStep {
  const word = WORDS[wordId];
  const tokens = splitArabicTokens(phraseForStar(word, star));
  const answer = tokens[word.phraseTargetIndex];
  // Distractors are other vetted target tokens in the same star form, preferring the same article
  // status (so `الـ` alone never gives the answer away).
  const candidates = WORD_IDS.filter((id) => id !== wordId)
    .map((id) => targetToken(WORDS[id], star))
    .filter((t, i, all) => all.indexOf(t) === i && !matchesUnvoweled(t, answer) && !tokens.some((x) => matchesUnvoweled(x, t)));
  const sameArticle = candidates.filter((t) => hasArticle(t) === hasArticle(answer));
  const pool = sameArticle.length >= 2 ? sameArticle : candidates;
  const distractors = seededShuffle(pool, `${seedBase}:foils`).slice(0, 2);
  return {
    kind: "phrase_fill",
    id: `${seedBase}:phrase:${wordId}:${star}`,
    wordId,
    star,
    tokens,
    targetIndex: word.phraseTargetIndex,
    ...choice(answer, distractors, `${seedBase}:phrase:${wordId}`),
  };
}

function blindAudioStep(wordId: WordId, seedBase: string, preferred: readonly WordId[]): LessonStep {
  return {
    kind: "blind_audio",
    id: `${seedBase}:blind:${wordId}`,
    wordId,
    ...choice(wordId, pickWordFoils(wordId, 2, `${seedBase}:blind:${wordId}`, preferred), `${seedBase}:blind-order:${wordId}`),
  };
}

function soundDotWordStep(wordId: WordId, seedBase: string): LessonStep {
  return {
    kind: "sound_dot_word",
    id: `${seedBase}:dotword:${wordId}`,
    wordId,
    ...choice(wordId, pickWordFoils(wordId, 2, `${seedBase}:dotword:${wordId}`), `${seedBase}:dotword-order:${wordId}`),
  };
}

/** Audio → pick the dotted letter at the first position whose letter belongs to a dot family. */
function soundDotLetterStep(wordId: WordId, seedBase: string, skipPositions = 0): LessonStep | null {
  const letters = segmentLetters(WORDS[wordId].voweled).map(stripHarakat);
  let skipped = 0;
  for (let position = 0; position < letters.length; position += 1) {
    const family = DOT_FAMILIES.find((f) => f.includes(letters[position]));
    if (!family) continue;
    if (skipped < skipPositions) {
      skipped += 1;
      continue;
    }
    const answer = letters[position];
    return {
      kind: "sound_dot_letter",
      id: `${seedBase}:dotletter:${wordId}:${position}`,
      wordId,
      position,
      ...choice(answer, family.filter((l) => l !== answer), `${seedBase}:dotletter:${wordId}`),
    };
  }
  return null;
}

/** Adjacent letter pairs of a word (base letters), with whether the first joins the second. */
export function letterPairs(wordId: WordId): Array<{ letters: [string, string]; joins: boolean }> {
  const letters = segmentLetters(WORDS[wordId].voweled).map(stripHarakat);
  return letters.slice(0, -1).map((a, i) => ({ letters: [a, letters[i + 1]], joins: !isNonConnector(a) }));
}

/** Up to `max` distinct pairs across the words, always including at least one break and one join. */
function joinOrBreakSteps(wordIds: readonly WordId[], max: number, seedBase: string): LessonStep[] {
  const seen = new Set<string>();
  const all: Array<{ wordId: WordId; letters: [string, string]; joins: boolean }> = [];
  for (const wordId of wordIds) {
    for (const pair of letterPairs(wordId)) {
      const key = pair.letters.join("");
      if (seen.has(key)) continue;
      seen.add(key);
      all.push({ wordId, ...pair });
    }
  }
  const breaks = all.filter((p) => !p.joins);
  const joins = all.filter((p) => p.joins);
  const picked: typeof all = [];
  while (picked.length < max && (breaks.length || joins.length)) {
    const next = (picked.length % 2 === 0 ? joins.shift() : breaks.shift()) ?? joins.shift() ?? breaks.shift();
    if (next) picked.push(next);
  }
  return picked.map((p) => ({
    kind: "join_or_break",
    id: `${seedBase}:join:${p.letters.join("")}`,
    wordId: p.wordId,
    letters: p.letters,
    joins: p.joins,
    options: ["joins", "breaks"],
    correctIndex: p.joins ? 0 : 1,
  }));
}

function morphCraftStep(wordId: WordId, seedBase: string): LessonStep {
  const pattern = WORDS[wordId].pattern!;
  const others = seededShuffle(PATTERN_ORDER.filter((p) => p !== pattern), `${seedBase}:molds:${wordId}`).slice(0, 2);
  return { kind: "morph_craft", id: `${seedBase}:morph:${wordId}`, wordId, ...choice(pattern, others, `${seedBase}:morph:${wordId}`) };
}

/** Root + shape clues → meaning. Foils prefer same-root siblings (so the shape is the clue). */
function deduceStep(wordId: WordId, seedBase: string): LessonStep {
  const word = WORDS[wordId];
  const siblings = WORD_IDS.filter((id) => id !== wordId && WORDS[id].rootId === word.rootId && isDerived(WORDS[id]));
  const foils = pickWordFoils(wordId, 2, `${seedBase}:deduce:${wordId}`, siblings);
  return { kind: "deduce", id: `${seedBase}:deduce:${wordId}`, wordId, ...choice(wordId, foils, `${seedBase}:deduce-order:${wordId}`) };
}

function duelSteps(duelId: AcousticDuelId, seedBase: string): LessonStep[] {
  return ACOUSTIC_DUELS[duelId].pairs.map((pair, i) => {
    const playSide: 0 | 1 = seededShuffle([0, 1] as const, `${seedBase}:duel:${i}`)[0];
    return {
      kind: "acoustic_duel",
      id: `${seedBase}:duel:${duelId}:${i}`,
      duelId,
      pair: i,
      playSide,
      options: [pair[0], pair[1]] as const,
      correctIndex: playSide,
    };
  });
}

function cousinSteps(setIds: readonly string[], seedBase: string): LessonStep[] {
  const sameOption = (a: CousinOption, b: CousinOption) => a.kind === b.kind && a.id === b.id;
  return setIds.flatMap((setId) => {
    const set = COUSIN_FOIL_SETS.find((s) => s.id === setId);
    if (!set) return [];
    const truth: CousinOption = { kind: "word", id: set.trueCousinId };
    return [
      {
        kind: "cousin",
        id: `${seedBase}:cousin:${setId}`,
        setId,
        rootId: set.rootId,
        anchorId: set.anchorId,
        ...choice(truth, set.impostors, `${seedBase}:cousin:${setId}`, sameOption),
      },
    ];
  });
}

/* ---------- Lesson plans ---------- */

function onboardingPlan(lessonId: LessonId): LessonStep[] {
  const lesson = LESSONS_BY_ID[lessonId];
  const seed = lessonId;
  const steps: LessonStep[] = [];
  for (const beat of lesson.onboardingArc ?? []) {
    switch (beat.kind) {
      case "letters_and_first_word": {
        steps.push({ kind: "intro_letters", id: `${seed}:letters`, letters: beat.letters });
        for (const wordId of beat.wordIds) {
          steps.push(...joinOrBreakSteps([wordId], 2, seed));
          steps.push({ kind: "imprint", id: `${seed}:imprint:${wordId}`, wordId });
          const dot = soundDotLetterStep(wordId, seed);
          if (dot) steps.push(dot);
        }
        break;
      }
      case "first_words": {
        for (const wordId of beat.wordIds) steps.push({ kind: "imprint", id: `${seed}:imprint:${wordId}`, wordId });
        // A second dot check on a dotted letter that is not the word's first one.
        const last = beat.wordIds[beat.wordIds.length - 1];
        const dot = soundDotLetterStep(last, seed, 0);
        if (dot) steps.push(dot);
        break;
      }
      case "root_reveal": {
        const shown = lesson.onboardingArc?.find((b) => b.kind === "first_words");
        steps.push({ kind: "root_reveal", id: `${seed}:reveal`, rootId: beat.rootId, wordIds: shown && "wordIds" in shown ? shown.wordIds : [] });
        break;
      }
      case "forge":
        for (const wordId of beat.wordIds) steps.push(morphCraftStep(wordId, seed));
        break;
      case "phrase_and_blind_audio": {
        const derived = beat.wordIds.filter((id) => isDerived(WORDS[id]));
        const foundational = beat.wordIds.filter((id) => !isDerived(WORDS[id]));
        // One derived and one foundational phrase keep the arc inside ~5–8 minutes.
        for (const wordId of [derived[0], foundational[foundational.length - 1]].filter(Boolean)) {
          steps.push(phraseFillStep(wordId, 1, seed));
        }
        for (const wordId of beat.wordIds) steps.push(blindAudioStep(wordId, seed, beat.wordIds));
        break;
      }
    }
  }
  return steps;
}

/** Standard 5-beat loop, once per lesson: Beats 1–2 cycle across all words before Beats 3–5. */
function standardPlan(lessonId: LessonId): LessonStep[] {
  const lesson = LESSONS_BY_ID[lessonId];
  const seed = lessonId;
  const words = lesson.wordIds;
  const steps: LessonStep[] = [];

  // Beats 1–2: Imprint → Forge (Forge needs a Word Shape, so it runs on derived words only).
  for (const wordId of words) {
    steps.push({ kind: "imprint", id: `${seed}:imprint:${wordId}`, wordId });
    if (isDerived(WORDS[wordId])) steps.push(morphCraftStep(wordId, seed));
  }

  // Beat 3: Deduce or Duel — driven by the lesson's featured exercises.
  const derived = words.filter((id) => isDerived(WORDS[id]));
  const beat3: LessonStep[] = [];
  if (lesson.acousticDuel) beat3.push(...duelSteps(lesson.acousticDuel, seed));
  if (lesson.cousinSetIds?.length) beat3.push(...cousinSteps(lesson.cousinSetIds, seed));
  if (lesson.exercises.includes("join_or_break")) beat3.push(...joinOrBreakSteps(words, 2, seed));
  if (lesson.exercises.includes("sound_dot_match")) beat3.push(...words.map((id) => soundDotWordStep(id, seed)));
  if (lesson.exercises.includes("root_spotter")) {
    const sealStage = STAGES.find((s) => s.id === lesson.rootSpotterPrepForStage);
    const spotWord = sealStage?.seal?.wordId ?? derived[0];
    if (spotWord) beat3.push({ kind: "root_spotter", id: `${seed}:spot:${spotWord}`, wordId: spotWord });
  }
  if (!lesson.acousticDuel && !lesson.cousinSetIds?.length && derived[0]) beat3.push(deduceStep(derived[0], seed));
  steps.push(...beat3);

  // Beat 4: Phrase & Echo. Beat 5: Deploy & Bloom (blind audio-first check).
  for (const wordId of words) steps.push(phraseFillStep(wordId, 1, seed));
  for (const wordId of words) steps.push(blindAudioStep(wordId, seed, words));
  return steps;
}

function passagePlan(lessonId: LessonId, ctx: PlanContext): LessonStep[] {
  const lesson = LESSONS_BY_ID[lessonId];
  if (!lesson.passage) return [];
  const steps: LessonStep[] = [{ kind: "passage", id: `${lessonId}:passage`, lessonId, text: lesson.passage.text }];
  for (const wordId of lesson.passage.phraseTapWordIds.slice(0, lesson.passage.phraseTaps)) {
    steps.push(phraseFillStep(wordId, ctx.starOf?.(wordId) ?? 1, lessonId));
  }
  return steps;
}

export function buildLessonPlan(lessonId: LessonId, ctx: PlanContext = {}): LessonPlan {
  const lesson = LESSONS_BY_ID[lessonId];
  const steps =
    lesson.kind === "onboarding" ? onboardingPlan(lessonId) : lesson.kind === "passage" ? passagePlan(lessonId, ctx) : standardPlan(lessonId);
  return { lessonId, steps };
}

/* ---------- Quick Review ---------- */

/**
 * One item per due word, matched to its star tier (SPEC §5):
 * 1★ blind audio-first pick · 2★ partial-vowel Phrase Fill · 3★ unvoweled Phrase Fill (always in context).
 */
export function buildReviewSteps(queue: readonly WordId[], starOf: (wordId: WordId) => StarTier, seed: string): LessonStep[] {
  return queue.map((wordId) => {
    const star = starOf(wordId);
    return star === 1 ? blindAudioStep(wordId, `${seed}:review`, queue) : phraseFillStep(wordId, star, `${seed}:review`);
  });
}

/* ---------- Placement Gate ---------- */

/** 5 audio-to-word taps; each offers 4 of the 5 placement words. */
export function buildPlacementSteps(seed = "placement"): Array<Extract<LessonStep, { kind: "blind_audio" }>> {
  const words = PLACEMENT_GATE.wordIds;
  return words.map((wordId) => {
    const foils = seededShuffle(
      words.filter((id) => id !== wordId),
      `${seed}:${wordId}`,
    ).slice(0, 3);
    return { kind: "blind_audio", id: `${seed}:${wordId}`, wordId, ...choice<WordId>(wordId, foils, `${seed}:order:${wordId}`) };
  });
}

/* ---------- Display helpers (pure) ---------- */

/** `ك-ت-ب` style root label from vetted root letters. */
export function rootLabel(rootId: RootId): string {
  return ROOTS[rootId].letters.join("-");
}

export function patternName(pattern: PatternId): string {
  return PATTERNS[pattern];
}

/** Words a lesson step teaches or tests (for progress / summaries). */
export function stepWordId(step: LessonStep): WordId | null {
  return "wordId" in step ? step.wordId : null;
}

/* ---------- Early Craft ---------- */

/**
 * Early Root Garden Craft micro-flow (SPEC §6): spending Ink never skips learning — a brisk Forge
 * (`morph_craft`, which plays the Cursive Morph) then a 1★ Phrase Fill for the crafted word.
 */
export function buildCraftSteps(wordId: WordId): LessonStep[] {
  const seed = `craft:${wordId}`;
  return [morphCraftStep(wordId, seed), phraseFillStep(wordId, 1, seed)];
}
