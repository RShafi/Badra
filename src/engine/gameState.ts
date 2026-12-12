/**
 * Pure game-state transitions (SPEC §4–§6). Zero React, zero timers; `now` is always injected.
 * Every transition returns a new state (or a reason it was refused) and re-evaluates the milestone.
 */
import { CURRICULUM_VERSION, FIRST_ROOT_LESSON_ID, GUIDED_FIRST_CHARMS, LESSONS, LESSONS_BY_ID, PLACEMENT_GATE } from "@/data/mvpCurriculum";
import { WORDS, WORD_IDS, isPatternRole } from "@/data/mvpLexicon";
import { VAULTS, charmOf, charmSlotCount, vaultByIndex } from "@/data/mvpVaults";
import type { LessonId, RootId, WordId } from "@/data/types";
import {
  createCardOnUnlock,
  evaluateAscension,
  forceDue,
  gradeAttempt,
  isCleanAttempt,
  Rating,
  reviewCard,
  type AttemptSignal,
  type Grade,
} from "./fsrsEngine";
import {
  BOOST_DURATION_MS,
  QUICK_REVIEW_INK,
  baseRatePerHour,
  claimableInk,
  completedRootFamilyCount,
  lessonCompletionInk,
  levelUpgradeCost,
  totalWordStars,
} from "./idleEconomy";
import type { GameState, TransitionResult, WordProgress } from "./gameTypes";
import { isCharmKindUnlocked, isFeatureUnlocked, nextMilestone } from "./milestones";
import type { HandTile } from "./vaultSim";
import {
  DAY_MS,
  MASTERY,
  applyGains,
  awardRoot,
  createMasteryState,
  earnDailyBoost,
  isBoostActive,
  lessonMasteryGains,
  tierOf,
  type MasteryState,
} from "./rootMastery";
import { warmUpGrade, type WarmUpAnswer } from "./warmUp";

/* ---------- Construction ---------- */

export function createInitialState(): GameState {
  return {
    milestone: 0,
    uiTierOverride: null,
    unlockedWords: {},
    completedLessonIds: [],
    placementPassed: false,
    ink: 0,
    lastInkClaimAt: null,
    boostExpiresAt: null,
    charms: [],
    highestVaultCleared: 0,
    soundEnabled: true,
    devClockOffsetMs: 0,
    autoPlayDrills: false,
    mastery: createMasteryState(),
    unassistedStoryIds: [],
    curriculumVersion: CURRICULUM_VERSION,
  };
}

/** Re-evaluates the milestone (monotonic) and starts Idle Ink accrual once it unlocks. */
export function finalize(state: GameState, now: number): GameState {
  const milestone = nextMilestone(state, now);
  const lastInkClaimAt =
    state.lastInkClaimAt === null && isFeatureUnlocked("idleInk", milestone) ? now : state.lastInkClaimAt;
  if (milestone === state.milestone && lastInkClaimAt === state.lastInkClaimAt) return state;
  return { ...state, milestone, lastInkClaimAt };
}

const ok = (state: GameState, now: number): TransitionResult => ({ ok: true, state: finalize(state, now) });
const refuse = (reason: string): TransitionResult => ({ ok: false, reason });

/* ---------- Queries ---------- */

export function unlockedWordIds(state: GameState): WordId[] {
  return Object.keys(state.unlockedWords) as WordId[];
}

export function isWordUnlocked(state: GameState, wordId: WordId): boolean {
  return state.unlockedWords[wordId] !== undefined;
}

/** A Root unlocks in /roots as soon as any one of its words is unlocked. */
export function isRootUnlocked(state: GameState, rootId: RootId): boolean {
  return unlockedWordIds(state).some((id) => WORDS[id].rootId === rootId);
}

/** First Learn node not yet completed (sequential path), or null when all are done. */
export function nextLessonId(state: GameState): LessonId | null {
  const done = new Set(state.completedLessonIds);
  return LESSONS.find((l) => !done.has(l.id))?.id ?? null;
}

export function isLessonUnlocked(state: GameState, lessonId: LessonId): boolean {
  return state.completedLessonIds.includes(lessonId) || nextLessonId(state) === lessonId;
}

export function isVaultUnlocked(state: GameState, vaultIndex: number): boolean {
  const vault = vaultByIndex(vaultIndex);
  if (!vault || state.milestone < 1) return false;
  if (vault.chapter === 2 && !isFeatureUnlocked("chapter2Vaults", state.milestone)) return false;
  return vaultIndex <= state.highestVaultCleared + 1;
}

/** Words slotted as Workbench Charms. */
export function charmWordIds(state: GameState): Set<WordId> {
  return new Set(state.charms);
}

/**
 * Vault Hand pool: every unlocked word, in its earned star form. Slotted Workbench Charms work as
 * passive modifiers and stay in the Forge deck too (SPEC §10C.5).
 */
export function vaultPool(state: GameState): HandTile[] {
  return WORD_IDS.filter((id) => state.unlockedWords[id]).map((id) => {
    const p = state.unlockedWords[id]!;
    return { wordId: id, star: p.starTier, level: p.level };
  });
}

export function idleRatePerHour(state: GameState): number {
  const unlocked = new Set(unlockedWordIds(state));
  return baseRatePerHour({
    highestVaultCleared: state.highestVaultCleared,
    totalWordStars: totalWordStars(state.unlockedWords),
    completedRootFamilyCount: completedRootFamilyCount(unlocked),
  });
}

export function currentClaimableInk(state: GameState, now: number): number {
  if (!isFeatureUnlocked("idleInk", state.milestone)) return 0;
  return claimableInk({
    lastClaimAt: state.lastInkClaimAt,
    now,
    ratePerHour: idleRatePerHour(state),
    boostExpiresAt: state.boostExpiresAt,
  });
}

/* ---------- Word progress helpers ---------- */

function newProgress(now: number, source: WordProgress["source"], grade: Grade = Rating.Good): WordProgress {
  return {
    starTier: 1,
    level: 1,
    fsrsCard: createCardOnUnlock(now, grade),
    cleanReviews: 0,
    clean2StarPhraseFills: 0,
    unlockedAt: now,
    source,
  };
}

function withAscension(progress: WordProgress): WordProgress {
  const starTier = evaluateAscension({
    starTier: progress.starTier,
    card: progress.fsrsCard,
    cleanReviews: progress.cleanReviews,
    clean2StarPhraseFills: progress.clean2StarPhraseFills,
  });
  return starTier === progress.starTier ? progress : { ...progress, starTier };
}

function applyReview(progress: WordProgress, attempt: AttemptSignal, now: number): WordProgress {
  return withAscension({
    ...progress,
    fsrsCard: reviewCard(progress.fsrsCard, gradeAttempt(attempt), now),
    cleanReviews: progress.cleanReviews + (isCleanAttempt(attempt) ? 1 : 0),
  });
}

/** A Mastery Check logs one clean review (SPEC §5/§6). */
const MASTERY_CHECK_ATTEMPT: AttemptSignal = { correct: true, latencyMs: 3000, hintTaps: 0, audioReplays: 0 };

/* ---------- Lessons & Placement ---------- */

/**
 * Completes (or replays) a Learn node. New words unlock at 1★ with an initialized FSRS card;
 * words already unlocked (e.g. via Early Craft or replay) run as a Mastery Check instead.
 * Ink: first completion 25 / 40 / 60, replay 10.
 */
export interface LessonSessionSignals {
  /** No hints shown (no miss, no hint tap) and no Root lens used. */
  cleanRun: boolean;
  /** Root lens taps (tracked neutrally). */
  rootLensCount: number;
  /** The 2× Boost was running when the lesson started: it still counts if it expires mid-lesson. */
  boostActiveAtStart: boolean;
}

export function completeLesson(
  state: GameState,
  lessonId: LessonId,
  now: number,
  attempts: Partial<Record<WordId, AttemptSignal>> = {},
  session?: LessonSessionSignals,
): TransitionResult {
  if (!isLessonUnlocked(state, lessonId)) return refuse(`Lesson ${lessonId} is still locked.`);
  const lesson = LESSONS_BY_ID[lessonId];
  const isReplay = state.completedLessonIds.includes(lessonId);

  const unlockedWords = { ...state.unlockedWords };
  for (const wordId of lesson.wordIds) {
    const existing = unlockedWords[wordId];
    const attempt = attempts[wordId];
    unlockedWords[wordId] = existing
      ? applyReview(existing, attempt ?? MASTERY_CHECK_ATTEMPT, now)
      : newProgress(now, "lesson", attempt ? gradeAttempt(attempt) : Rating.Good);
  }
  // A lesson can also check words taught earlier (L1-P's payoff): each one already unlocked is reviewed
  // with that attempt. Words still locked are never unlocked this way.
  for (const [wordId, attempt] of Object.entries(attempts) as [WordId, AttemptSignal | undefined][]) {
    const existing = state.unlockedWords[wordId];
    if (!attempt || !existing || lesson.wordIds.includes(wordId)) continue;
    unlockedWords[wordId] = applyReview(existing, attempt, now);
  }

  // Root Mastery: a first completion grows each root the lesson practices (SPEC §13). A replay saves nothing.
  const newWordIds = lesson.wordIds.filter((id) => !state.unlockedWords[id]);
  const boost = (session?.boostActiveAtStart ?? false) || isBoostActive(state.mastery, now);
  const mastery = isReplay
    ? state.mastery
    : applyGains(state.mastery, lessonMasteryGains(lessonId, newWordIds), { boost, cleanRun: session?.cleanRun ?? false }, now);

  // A story read for the first time without the Root lens (the Atlas plate "Unassisted Eye"). Help never costs
  // anything; this only records the read.
  const unassisted = !isReplay && lesson.kind === "passage" && session !== undefined && session.rootLensCount === 0;
  const unassistedStoryIds = unassisted && !state.unassistedStoryIds.includes(lessonId) ? [...state.unassistedStoryIds, lessonId] : state.unassistedStoryIds;

  const charms = lessonId === FIRST_ROOT_LESSON_ID && !isReplay && state.charms.length === 0 ? [...GUIDED_FIRST_CHARMS] : state.charms;

  return ok(
    {
      ...state,
      unlockedWords,
      charms,
      mastery,
      unassistedStoryIds,
      completedLessonIds: isReplay ? state.completedLessonIds : [...state.completedLessonIds, lessonId],
      ink: state.ink + lessonCompletionInk(lessonId, isReplay),
    },
    now,
  );
}

/**
 * 60s Placement Gate. Scoring ≥ 4/5 completes L1-1 + L1-2, unlocks their 6 words at 1★,
 * auto-slots the maktab + maktub charms, awards +60 Ink (no lesson Ink), and sets Milestone 2.
 */
export function passPlacement(state: GameState, score: number, now: number): TransitionResult {
  if (state.milestone > 0 || state.completedLessonIds.length > 0) return refuse("Placement is only offered at Milestone 0.");
  if (score < PLACEMENT_GATE.passScore) return refuse(`Placement needs ${PLACEMENT_GATE.passScore}/5.`);

  const unlockedWords = { ...state.unlockedWords };
  for (const lessonId of PLACEMENT_GATE.completesLessonIds) {
    for (const wordId of LESSONS_BY_ID[lessonId].wordIds) unlockedWords[wordId] = newProgress(now, "placement");
  }

  return ok(
    {
      ...state,
      unlockedWords,
      charms: [...PLACEMENT_GATE.autoCharms],
      completedLessonIds: [...PLACEMENT_GATE.completesLessonIds],
      placementPassed: true,
      milestone: Math.max(state.milestone, PLACEMENT_GATE.setsMilestone) as GameState["milestone"],
      ink: state.ink + PLACEMENT_GATE.inkReward,
    },
    now,
  );
}

/* ---------- Reviews ---------- */

export function recordReview(state: GameState, wordId: WordId, attempt: AttemptSignal, now: number): TransitionResult {
  const progress = state.unlockedWords[wordId];
  if (!progress) return refuse(`${wordId} is not unlocked.`);
  return ok({ ...state, unlockedWords: { ...state.unlockedWords, [wordId]: applyReview(progress, attempt, now) } }, now);
}

/** A 2★ Phrase Fill: reviews the card and, if clean, counts toward 3★. */
export function record2StarPhraseFill(state: GameState, wordId: WordId, attempt: AttemptSignal, now: number): TransitionResult {
  const progress = state.unlockedWords[wordId];
  if (!progress) return refuse(`${wordId} is not unlocked.`);
  if (progress.starTier !== 2) return refuse(`${wordId} is not at 2★.`);
  const reviewed = applyReview(progress, attempt, now);
  const counted = isCleanAttempt(attempt) ? { ...reviewed, clean2StarPhraseFills: reviewed.clean2StarPhraseFills + 1 } : reviewed;
  return ok({ ...state, unlockedWords: { ...state.unlockedWords, [wordId]: withAscension(counted) } }, now);
}

export interface ReviewAttempt {
  wordId: WordId;
  attempt: AttemptSignal;
  /** The item was a 2★ partial-vowel Phrase Fill (a clean one counts toward 3★). */
  twoStarPhraseFill?: boolean;
}

/** Quick Review Sprint completion: applies every attempt, +30 Ink, and a 12h 2× Idle Ink boost. */
export function completeQuickReview(state: GameState, attempts: ReadonlyArray<ReviewAttempt>, now: number): TransitionResult {
  if (attempts.length === 0) return refuse("No reviews in this sprint.");
  let next = state;
  for (const { wordId, attempt, twoStarPhraseFill } of attempts) {
    const result =
      twoStarPhraseFill && next.unlockedWords[wordId]?.starTier === 2
        ? record2StarPhraseFill(next, wordId, attempt, now)
        : recordReview(next, wordId, attempt, now);
    if (!result.ok) return result;
    next = result.state;
  }
  return ok({ ...next, ink: next.ink + QUICK_REVIEW_INK, boostExpiresAt: now + BOOST_DURATION_MS }, now);
}

/* ---------- Daily Warm-Up (SPEC §13) ---------- */

export interface WarmUpCardInput extends WarmUpAnswer {
  /** The card's one end-of-batch retry after a miss: no second FSRS review, a smaller mastery gain on a win. */
  retry: boolean;
  /** The 2× Boost was running when the batch started. */
  boost: boolean;
}

/**
 * One answered warm-up card, saved right away (closing mid-batch keeps every finished card). The first try
 * updates the word's FSRS card with the invisible grade and counts a clean review on a plain right answer; a
 * right answer also grows the word's root.
 */
export function recordWarmUpCard(state: GameState, wordId: WordId, input: WarmUpCardInput, now: number): TransitionResult {
  const progress = state.unlockedWords[wordId];
  if (!progress) return refuse(`${wordId} is not unlocked.`);
  const reviewed = input.retry
    ? progress
    : withAscension({
        ...progress,
        fsrsCard: reviewCard(progress.fsrsCard, warmUpGrade(input), now),
        cleanReviews: progress.cleanReviews + (input.correct && !input.assisted ? 1 : 0),
      });
  const rootId = WORDS[wordId].rootId;
  const base = input.correct ? (input.retry ? MASTERY.retryCardGain : MASTERY.cardGain) : 0;
  const mastery =
    rootId && base > 0
      ? { ...state.mastery, roots: { ...state.mastery.roots, [rootId]: awardRoot(state.mastery.roots[rootId], base, { boost: input.boost }, now).root } }
      : state.mastery;
  return ok({ ...state, mastery, unlockedWords: { ...state.unlockedWords, [wordId]: reviewed } }, now);
}

export interface WarmUpCompletion {
  /** Words answered right on the first try (the clean-run bonus is 20% of their base gain). */
  firstTryWordIds: readonly WordId[];
  cleanRun: boolean;
  boost: boolean;
  /** The learner's local calendar day (`YYYY-MM-DD`). */
  localDate: string;
}

/**
 * A finished batch: the clean-run bonus (never a penalty without it), and the day's first finished batch starts
 * the 60-minute 2× Root Mastery Boost. Later batches that day never restart or extend it.
 */
export function completeWarmUp(state: GameState, input: WarmUpCompletion, now: number): TransitionResult {
  let mastery: MasteryState = state.mastery;
  if (input.cleanRun) {
    const perRoot = new Map<RootId, number>();
    for (const id of input.firstTryWordIds) {
      const rootId = WORDS[id].rootId;
      if (rootId) perRoot.set(rootId, (perRoot.get(rootId) ?? 0) + MASTERY.cardGain * MASTERY.cleanRunBonus);
    }
    mastery = applyGains(mastery, [...perRoot].map(([rootId, base]) => ({ rootId, base })), { boost: input.boost }, now);
  }
  mastery = earnDailyBoost(mastery, now, input.localDate).mastery;
  return ok({ ...state, mastery }, now);
}

/* ---------- Economy ---------- */

export function claimIdleInk(state: GameState, now: number): TransitionResult {
  if (!isFeatureUnlocked("idleInk", state.milestone)) return refuse("Idle Ink unlocks at Milestone 2.");
  const amount = currentClaimableInk(state, now);
  return ok({ ...state, ink: state.ink + amount, lastInkClaimAt: now }, now);
}

/** Early Root Garden Craft: only the 5 off-path words with a non-null craftInkCost. */
export function earlyCraft(state: GameState, wordId: WordId, now: number): TransitionResult {
  const word = WORDS[wordId];
  if (word.craftInkCost === null) return refuse(`${wordId} cannot be crafted early.`);
  if (isWordUnlocked(state, wordId)) return refuse(`${wordId} is already unlocked.`);
  if (!isFeatureUnlocked("idleInk", state.milestone)) return refuse("The Root Garden unlocks at Milestone 2.");
  if (word.rootId === null || !isRootUnlocked(state, word.rootId)) return refuse("Unlock this root first.");
  if (state.ink < word.craftInkCost) return refuse("Not enough Ink.");
  return ok(
    {
      ...state,
      ink: state.ink - word.craftInkCost,
      unlockedWords: { ...state.unlockedWords, [wordId]: newProgress(now, "craft") },
    },
    now,
  );
}

/** Ceramic Level Upgrade (derived pattern words only): `40 * currentLevel` Ink, max Lv 5. */
export function upgradeLevel(state: GameState, wordId: WordId, now: number): TransitionResult {
  const progress = state.unlockedWords[wordId];
  if (!progress) return refuse(`${wordId} is not unlocked.`);
  if (!isPatternRole(WORDS[wordId].role)) return refuse("Only pattern words have ceramic levels.");
  const cost = levelUpgradeCost(progress.level);
  if (cost === null) return refuse("Already at max level.");
  if (state.ink < cost) return refuse("Not enough Ink.");
  return ok(
    {
      ...state,
      ink: state.ink - cost,
      unlockedWords: { ...state.unlockedWords, [wordId]: { ...progress, level: progress.level + 1 } },
    },
    now,
  );
}

/** Records a cracked Vault: the first crack pays its Ink reward and raises highestVaultCleared. */
export function recordVaultClear(state: GameState, vaultIndex: number, now: number): TransitionResult {
  if (!isVaultUnlocked(state, vaultIndex)) return refuse(`Vault ${vaultIndex} is locked.`);
  const vault = vaultByIndex(vaultIndex)!;
  const firstClear = vaultIndex > state.highestVaultCleared;
  return ok(
    {
      ...state,
      highestVaultCleared: Math.max(state.highestVaultCleared, vaultIndex),
      ink: state.ink + (firstClear ? vault.inkReward : 0),
    },
    now,
  );
}

/* ---------- Workbench Charms (staggered kinds: M1 Place, M2 Ward, M3 Tool) ---------- */

function checkCharm(state: GameState, wordId: WordId): string | null {
  const charm = charmOf(wordId);
  if (!charm) return `${wordId} is not a charm.`;
  if (!isWordUnlocked(state, wordId)) return `${wordId} is not unlocked.`;
  if (!isCharmKindUnlocked(charm.kind, state.milestone)) return `${charm.kind} charms are still locked.`;
  return null;
}

export function slotCharm(state: GameState, wordId: WordId, now: number): TransitionResult {
  const problem = checkCharm(state, wordId);
  if (problem) return refuse(problem);
  if (state.charms.includes(wordId)) return refuse(`${wordId} is already slotted.`);
  const slots = charmSlotCount(state.milestone);
  if (state.charms.length >= slots) return refuse(`Only ${slots} charm slot${slots === 1 ? "" : "s"} open so far.`);
  return ok({ ...state, charms: [...state.charms, wordId] }, now);
}

export function unslotCharm(state: GameState, wordId: WordId, now: number): TransitionResult {
  if (!state.charms.includes(wordId)) return refuse(`${wordId} is not slotted.`);
  return ok({ ...state, charms: state.charms.filter((id) => id !== wordId) }, now);
}

/** Replaces every slotted charm at once (the Workbench "Auto-Slot" helper). */
export function setCharms(state: GameState, wordIds: readonly WordId[], now: number): TransitionResult {
  const slots = charmSlotCount(state.milestone);
  if (wordIds.length > slots) return refuse(`Only ${slots} charm slot${slots === 1 ? "" : "s"} open so far.`);
  if (new Set(wordIds).size !== wordIds.length) return refuse("Each charm can only be slotted once.");
  for (const id of wordIds) {
    const problem = checkCharm(state, id);
    if (problem) return refuse(problem);
  }
  return ok({ ...state, charms: [...wordIds] }, now);
}

/* ---------- Optional Mastery Test (SPEC §5: "Test for 2★ / 3★" in /roots) ---------- */

/** The open Mastery Test for a word, if any: 2★ needs ≥ 1 clean review; 3★ needs the word at 2★. */
export function masteryTestTarget(state: GameState, wordId: WordId): 2 | 3 | null {
  const p = state.unlockedWords[wordId];
  if (!p || !isFeatureUnlocked("masteryTest", state.milestone)) return null;
  if (p.starTier === 1) return p.cleanReviews >= 1 ? 2 : null;
  if (p.starTier === 2) return 3;
  return null;
}

/**
 * Records an optional Mastery Test. Passing (every item correct and clean: zero hints, at most one
 * replay) promotes the word one star right away, without waiting for the FSRS stability threshold,
 * and logs a clean review. Failing changes nothing — automatic FSRS promotion still runs as before.
 */
export function passMasteryTest(state: GameState, wordId: WordId, attempts: readonly AttemptSignal[], now: number): TransitionResult {
  const target = masteryTestTarget(state, wordId);
  if (target === null) return refuse("No Mastery Test is open for this word yet.");
  if (attempts.length === 0 || !attempts.every((a) => a.correct && isCleanAttempt(a))) return refuse("Not passed this time — the test is free to retake.");
  const p = state.unlockedWords[wordId]!;
  const reviewed = applyReview(p, attempts[0], now);
  const promoted: WordProgress = { ...reviewed, starTier: Math.max(reviewed.starTier, target) as WordProgress["starTier"] };
  return ok({ ...state, unlockedWords: { ...state.unlockedWords, [wordId]: promoted } }, now);
}

/* ---------- Dev QA helpers (?dev=1 only) ---------- */

/** Makes up to `count` unlocked cards due right now. */
export function devForceDue(state: GameState, now: number, count = 6): GameState {
  const unlockedWords = { ...state.unlockedWords };
  for (const id of unlockedWordIds(state).slice(0, count)) {
    const p = unlockedWords[id]!;
    unlockedWords[id] = { ...p, fsrsCard: forceDue(p.fsrsCard, now) };
  }
  return finalize({ ...state, unlockedWords }, now);
}

/** Dev QA: unlocks words through real lesson completions until `count` exist, then makes `count` cards due, each a day more overdue than the last. */
export function devSeedOverdue(state: GameState, now: number, count = 12): GameState {
  let s = state;
  while (unlockedWordIds(s).length < count) {
    const next = nextLessonId(s);
    if (!next) break;
    const result = completeLesson(s, next, now);
    if (!result.ok) break;
    s = result.state;
  }
  const unlockedWords = { ...s.unlockedWords };
  unlockedWordIds(s)
    .slice(0, count)
    .forEach((id, i) => {
      const p = unlockedWords[id]!;
      unlockedWords[id] = { ...p, fsrsCard: forceDue(p.fsrsCard, now, (i + 1) * DAY_MS) };
    });
  return finalize({ ...s, unlockedWords }, now);
}

/** Dev QA: today's warm-up and boost lock cleared (the next finished batch earns the boost again). */
export function devResetDailyBoost(state: GameState): GameState {
  return { ...state, mastery: { ...state.mastery, boostExpiresAt: null, lastBoostEarnedDate: null } };
}

/** Dev QA: the 2× Boost running with `remainingMs` left (e.g. 15s, to test a boost that ends mid-lesson). */
export function devSetBoost(state: GameState, now: number, remainingMs: number, localDate: string): GameState {
  return { ...state, mastery: { ...state.mastery, boostExpiresAt: new Date(now + remainingMs).toISOString(), lastBoostEarnedDate: localDate } };
}

/**
 * Dev QA: the first practiced root (else the first unlocked one) lifted to just above 2★ and last practiced
 * `days` ago, so /roots shows the gentle decay and the next session shows the Muscle Memory rebound.
 */
export function devSimulateInactivity(state: GameState, now: number, days = 14): GameState {
  const unlockedRoots = unlockedWordIds(state).map((id) => WORDS[id].rootId).filter((r): r is RootId => r !== null);
  const rootId = (Object.keys(state.mastery.roots) as RootId[])[0] ?? unlockedRoots[0];
  if (!rootId) return state;
  const cur = state.mastery.roots[rootId];
  const points = Math.max(cur?.masteryPoints ?? 0, MASTERY.tierPoints[2] + 20);
  const peakPoints = Math.max(cur?.peakPoints ?? 0, points);
  const root = { masteryPoints: points, currentTier: tierOf(points), peakPoints, peakTier: tierOf(peakPoints), lastPracticedAt: new Date(now - days * DAY_MS).toISOString() };
  return { ...state, mastery: { ...state.mastery, roots: { ...state.mastery.roots, [rootId]: root } } };
}

export const ALL_VAULT_INDICES = VAULTS.map((v) => v.vaultIndex);
