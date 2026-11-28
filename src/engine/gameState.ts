/**
 * Pure game-state transitions (SPEC §4–§6). Zero React, zero timers; `now` is always injected.
 * Every transition returns a new state (or a reason it was refused) and re-evaluates the milestone.
 */
import { GUIDED_FIRST_SQUAD, LESSONS, LESSONS_BY_ID, PLACEMENT_GATE } from "@/data/mvpCurriculum";
import { WORDS, isBattleRole } from "@/data/mvpLexicon";
import { STAGES, stageByIndex } from "@/data/mvpStages";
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
import {
  MAX_ACTIVE_UNITS,
  SQUAD_SLOTS,
  type GameState,
  type SquadState,
  type TransitionResult,
  type WordProgress,
} from "./gameTypes";
import { isEquipSlotUnlocked, isFeatureUnlocked, nextMilestone } from "./milestones";

/* ---------- Construction ---------- */

export function createEmptySquad(): SquadState {
  return {
    units: Array<WordId | null>(SQUAD_SLOTS).fill(null),
    tools: Array<WordId | null>(SQUAD_SLOTS).fill(null),
    frontTerrain: null,
    backTerrain: null,
    ward: null,
  };
}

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
    squad: createEmptySquad(),
    highestStageCleared: 0,
    soundEnabled: true,
    devClockOffsetMs: 0,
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

export function isStageUnlocked(state: GameState, stageIndex: number): boolean {
  const stage = stageByIndex(stageIndex);
  if (!stage || state.milestone < 1) return false;
  if (stage.chapter === 2 && !isFeatureUnlocked("chapter2Stages", state.milestone)) return false;
  return stageIndex <= state.highestStageCleared + 1;
}

export function deployedWordIds(state: GameState): Set<WordId> {
  const { units, tools, frontTerrain, backTerrain, ward } = state.squad;
  return new Set([...units, ...tools, frontTerrain, backTerrain, ward].filter((id): id is WordId => id !== null));
}

export function idleRatePerHour(state: GameState): number {
  const unlocked = new Set(unlockedWordIds(state));
  return baseRatePerHour({
    highestStageCleared: state.highestStageCleared,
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
export function completeLesson(
  state: GameState,
  lessonId: LessonId,
  now: number,
  attempts: Partial<Record<WordId, AttemptSignal>> = {},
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

  let squad = state.squad;
  const boardEmpty = deployedWordIds(state).size === 0;
  if (lessonId === "L1-1" && !isReplay && boardEmpty) {
    squad = { ...createEmptySquad(), frontTerrain: GUIDED_FIRST_SQUAD.frontTerrainId };
    squad.units[0] = GUIDED_FIRST_SQUAD.unitId;
  }

  return ok(
    {
      ...state,
      unlockedWords,
      squad,
      completedLessonIds: isReplay ? state.completedLessonIds : [...state.completedLessonIds, lessonId],
      ink: state.ink + lessonCompletionInk(lessonId, isReplay),
    },
    now,
  );
}

/**
 * 60s Placement Gate. Scoring ≥ 4/5 completes L1-1 + L1-2, unlocks their 6 words at 1★,
 * auto-deploys katib + maktab + maktub, awards +60 Ink (no lesson Ink), and sets Milestone 2.
 */
export function passPlacement(state: GameState, score: number, now: number): TransitionResult {
  if (state.milestone > 0 || state.completedLessonIds.length > 0) return refuse("Placement is only offered at Milestone 0.");
  if (score < PLACEMENT_GATE.passScore) return refuse(`Placement needs ${PLACEMENT_GATE.passScore}/5.`);

  const unlockedWords = { ...state.unlockedWords };
  for (const lessonId of PLACEMENT_GATE.completesLessonIds) {
    for (const wordId of LESSONS_BY_ID[lessonId].wordIds) unlockedWords[wordId] = newProgress(now, "placement");
  }
  const squad = createEmptySquad();
  squad.units[0] = PLACEMENT_GATE.autoDeploy.unitId;
  squad.frontTerrain = PLACEMENT_GATE.autoDeploy.frontTerrainId;
  squad.ward = PLACEMENT_GATE.autoDeploy.wardId;

  return ok(
    {
      ...state,
      unlockedWords,
      squad,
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

/** Ceramic Level Upgrade (battle tiles only): `40 * currentLevel` Ink, max Lv 5. */
export function upgradeLevel(state: GameState, wordId: WordId, now: number): TransitionResult {
  const progress = state.unlockedWords[wordId];
  if (!progress) return refuse(`${wordId} is not unlocked.`);
  if (!isBattleRole(WORDS[wordId].role)) return refuse("Only Battle tiles have ceramic levels.");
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

/** Records a stage victory: first clear pays the stage's Ink reward and raises highestStageCleared. */
export function recordStageClear(state: GameState, stageIndex: number, now: number): TransitionResult {
  if (!isStageUnlocked(state, stageIndex)) return refuse(`Stage ${stageIndex} is locked.`);
  const stage = stageByIndex(stageIndex)!;
  const firstClear = stageIndex > state.highestStageCleared;
  return ok(
    {
      ...state,
      highestStageCleared: Math.max(state.highestStageCleared, stageIndex),
      ink: state.ink + (firstClear ? stage.inkReward : 0),
    },
    now,
  );
}

/* ---------- Squad (staggered equip slots) ---------- */

function cloneSquad(squad: SquadState): SquadState {
  return { ...squad, units: [...squad.units], tools: [...squad.tools] };
}

/** Removes a word from wherever it is deployed (a tile can only be in one place). */
function withoutWord(squad: SquadState, wordId: WordId): SquadState {
  const next = cloneSquad(squad);
  next.units = next.units.map((id) => (id === wordId ? null : id));
  next.tools = next.tools.map((id) => (id === wordId ? null : id));
  // A unit leaving its slot takes its tool back to the bench.
  next.tools = next.tools.map((tool, slot) => (next.units[slot] === null ? null : tool));
  if (next.frontTerrain === wordId) next.frontTerrain = null;
  if (next.backTerrain === wordId) next.backTerrain = null;
  if (next.ward === wordId) next.ward = null;
  return next;
}

function checkDeployable(state: GameState, wordId: WordId, role: "unit" | "tool" | "place" | "ward"): string | null {
  if (!isWordUnlocked(state, wordId)) return `${wordId} is not unlocked.`;
  if (WORDS[wordId].role !== role) return `${wordId} is not a ${role}.`;
  const kind = role === "place" ? "place" : role;
  if (!isEquipSlotUnlocked(kind, state.milestone)) return `${role} slots are still locked.`;
  return null;
}

export function deployUnit(state: GameState, slot: number, wordId: WordId, now: number): TransitionResult {
  if (slot < 0 || slot >= SQUAD_SLOTS) return refuse("Invalid slot.");
  const problem = checkDeployable(state, wordId, "unit");
  if (problem) return refuse(problem);
  const squad = withoutWord(state.squad, wordId);
  const activeElsewhere = squad.units.filter((id, i) => id !== null && i !== slot).length;
  if (activeElsewhere >= MAX_ACTIVE_UNITS) return refuse(`Max ${MAX_ACTIVE_UNITS} active Units.`);
  squad.units[slot] = wordId;
  return ok({ ...state, squad }, now);
}

export function clearSlot(state: GameState, slot: number, now: number): TransitionResult {
  if (slot < 0 || slot >= SQUAD_SLOTS) return refuse("Invalid slot.");
  const squad = cloneSquad(state.squad);
  squad.units[slot] = null;
  squad.tools[slot] = null;
  return ok({ ...state, squad }, now);
}

export function equipTool(state: GameState, slot: number, toolId: WordId | null, now: number): TransitionResult {
  if (slot < 0 || slot >= SQUAD_SLOTS) return refuse("Invalid slot.");
  if (toolId === null) {
    const squad = cloneSquad(state.squad);
    squad.tools[slot] = null;
    return ok({ ...state, squad }, now);
  }
  const problem = checkDeployable(state, toolId, "tool");
  if (problem) return refuse(problem);
  if (state.squad.units[slot] === null) return refuse("Tools attach to a Unit.");
  const squad = withoutWord(state.squad, toolId);
  squad.tools[slot] = toolId;
  return ok({ ...state, squad }, now);
}

export function setTerrain(state: GameState, row: "front" | "back", placeId: WordId | null, now: number): TransitionResult {
  const key = row === "front" ? "frontTerrain" : "backTerrain";
  if (placeId === null) return ok({ ...state, squad: { ...cloneSquad(state.squad), [key]: null } }, now);
  const problem = checkDeployable(state, placeId, "place");
  if (problem) return refuse(problem);
  const squad = withoutWord(state.squad, placeId);
  squad[key] = placeId;
  return ok({ ...state, squad }, now);
}

export function setWard(state: GameState, wardId: WordId | null, now: number): TransitionResult {
  if (wardId === null) return ok({ ...state, squad: { ...cloneSquad(state.squad), ward: null } }, now);
  const problem = checkDeployable(state, wardId, "ward");
  if (problem) return refuse(problem);
  const squad = withoutWord(state.squad, wardId);
  squad.ward = wardId;
  return ok({ ...state, squad }, now);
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

export const ALL_STAGE_INDICES = STAGES.map((s) => s.stageIndex);
