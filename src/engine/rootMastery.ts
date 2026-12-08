/**
 * Root Mastery (SPEC §13): earned 0★–3★ tiers per root, a gentle long-term decay computed from
 * `lastPracticedAt` (no background job), a Muscle Memory catch-up back to a root's peak, and the once-a-day
 * 60-minute 2× Root Mastery Boost. Pure and deterministic: zero React, zero timers, `now` always injected.
 *
 * Points live on one scale (0–450). Tier thresholds rise (100 / 250 / 450), so lessons alone carry a root to
 * about 2★ and the last star is earned through Daily Warm-Ups over several days.
 */
import { LESSONS_BY_ID } from "@/data/mvpCurriculum";
import { GLUE_WORDS, ROOT_IDS, WORDS, WORD_IDS } from "@/data/mvpLexicon";
import type { LessonId, RootId, WordId } from "@/data/types";
import { splitArabicTokens, splitDefiniteArticle, stripPunctuation } from "./arabicUtils";

export const MINUTE_MS = 60_000;
export const DAY_MS = 24 * 60 * MINUTE_MS;

export const MASTERY = {
  /** Points at which each tier starts: 0★, 1★, 2★, 3★. */
  tierPoints: [0, 100, 250, 450] as const,
  maxPoints: 450,
  /** First completion of a lesson, per root it practices. */
  lessonGain: 60,
  /** Plus this much per new word of that root the lesson unlocks. */
  newWordGain: 20,
  /** First completion of a mini-passage, per root in its story. */
  passageGain: 40,
  /** A warm-up card answered right on the first try. */
  cardGain: 15,
  /** A missed warm-up card answered right on its one retry (the learner still finishes on a win). */
  retryCardGain: 8,
  /** Clean run (no hints, no Root lens): +20% on the session's base gain. Using help never subtracts. */
  cleanRunBonus: 0.2,
  boostMultiplier: 2,
  /** Gains that win back points lost to decay, until the root is at its peak again. */
  muscleMemoryMultiplier: 1.5,
  /** Clean run × 2× Boost × Muscle Memory stack multiplicatively, capped at 3× in total. */
  maxMultiplier: 3,
  /** Full days after the last practice with zero decay (a missed weekend never costs anything). */
  graceDays: 7,
  /** After the grace period, points drift down this slowly per day. */
  decayPerDay: 4,
  boostDurationMs: 60 * MINUTE_MS,
} as const;

export type MasteryTier = 0 | 1 | 2 | 3;

export interface RootMastery {
  masteryPoints: number;
  currentTier: MasteryTier;
  peakTier: MasteryTier;
  peakPoints: number;
  /** UTC ISO timestamp of the last practice, or null before any. */
  lastPracticedAt: string | null;
}

export interface MasteryState {
  roots: Partial<Record<RootId, RootMastery>>;
  /** UTC ISO end of the 2× Root Mastery Boost, or null. */
  boostExpiresAt: string | null;
  /** Local `YYYY-MM-DD` of the day the boost was last earned (one per local day). */
  lastBoostEarnedDate: string | null;
}

export function createMasteryState(): MasteryState {
  return { roots: {}, boostExpiresAt: null, lastBoostEarnedDate: null };
}

const iso = (ms: number) => new Date(ms).toISOString();
const clampPoints = (points: number) => Math.max(0, Math.min(MASTERY.maxPoints, Math.round(points)));

/* ---------- Tiers ---------- */

export function tierOf(points: number): MasteryTier {
  const t = MASTERY.tierPoints;
  if (points >= t[3]) return 3;
  if (points >= t[2]) return 2;
  if (points >= t[1]) return 1;
  return 0;
}

/** Where `points` sit inside their tier: 0–1 toward the next star (1 at 3★). */
export function tierProgress(points: number): { tier: MasteryTier; fraction: number } {
  const tier = tierOf(points);
  if (tier === 3) return { tier, fraction: 1 };
  const lo = MASTERY.tierPoints[tier];
  const hi = MASTERY.tierPoints[tier + 1];
  return { tier, fraction: Math.max(0, Math.min(1, (points - lo) / (hi - lo))) };
}

export function emptyRootMastery(): RootMastery {
  return { masteryPoints: 0, currentTier: 0, peakTier: 0, peakPoints: 0, lastPracticedAt: null };
}

/** A root record with its tiers recomputed from its points. */
function withPoints(rm: RootMastery, points: number, lastPracticedAt: string | null): RootMastery {
  const masteryPoints = clampPoints(points);
  const peakPoints = Math.max(rm.peakPoints, masteryPoints);
  return { masteryPoints, currentTier: tierOf(masteryPoints), peakPoints, peakTier: tierOf(peakPoints), lastPracticedAt };
}

/* ---------- Gentle decay & Muscle Memory ---------- */

/**
 * Decay never takes a root below this: once a root has reached 1★ it stays at 1★ or more, and a 3★ root
 * never falls under 2★, so earned progress is never erased.
 */
export function decayFloor(rm: RootMastery): number {
  if (rm.peakTier < 1) return 0;
  return MASTERY.tierPoints[Math.max(1, rm.peakTier - 1)];
}

/** Whole days since the last practice (0 when never practiced). */
export function daysSincePractice(rm: RootMastery, now: number): number {
  return rm.lastPracticedAt ? Math.max(0, (now - Date.parse(rm.lastPracticedAt)) / DAY_MS) : 0;
}

/**
 * The root as it stands at `now`: the stored points minus any decay after the grace period, never below the
 * floor (or below what it already was). Pure: the stored record is never rewritten by time passing.
 */
export function effectiveRoot(rm: RootMastery, now: number): RootMastery {
  const over = daysSincePractice(rm, now) - MASTERY.graceDays;
  if (over <= 0) return rm;
  const floor = Math.min(decayFloor(rm), rm.masteryPoints);
  const points = Math.max(floor, rm.masteryPoints - Math.floor(over * MASTERY.decayPerDay));
  return points === rm.masteryPoints ? rm : { ...rm, masteryPoints: points, currentTier: tierOf(points) };
}

/** Muscle Memory is on while a root sits below its recorded peak. */
export function muscleMemoryActive(rm: RootMastery, now: number): boolean {
  return effectiveRoot(rm, now).masteryPoints < rm.peakPoints;
}

export interface AwardOptions {
  /** The 2× Root Mastery Boost applies. */
  boost?: boolean;
  /** Clean run: no hints and no Root lens (+20%). */
  cleanRun?: boolean;
}

export interface AwardResult {
  root: RootMastery;
  gained: number;
  muscleMemoryApplied: boolean;
}

/**
 * Adds `basePoints` to a root, starting from its effective (decayed) points. Clean run, Boost and Muscle Memory
 * multiply together, capped at `maxMultiplier`; Muscle Memory only speeds up the part of the gain that wins
 * back points under the peak.
 */
export function awardRoot(rm: RootMastery | undefined, basePoints: number, opts: AwardOptions, now: number): AwardResult {
  const stored = rm ?? emptyRootMastery();
  const current = effectiveRoot(stored, now);
  if (basePoints <= 0) return { root: current, gained: 0, muscleMemoryApplied: false };
  const clean = opts.cleanRun ? 1 + MASTERY.cleanRunBonus : 1;
  const boost = opts.boost ? MASTERY.boostMultiplier : 1;
  const normal = Math.min(MASTERY.maxMultiplier, clean * boost);
  const rebound = Math.min(MASTERY.maxMultiplier, clean * boost * MASTERY.muscleMemoryMultiplier);
  const deficit = Math.max(0, stored.peakPoints - current.masteryPoints);
  const rawForDeficit = Math.min(basePoints, deficit / rebound);
  const gain = rawForDeficit * rebound + (basePoints - rawForDeficit) * normal;
  const root = withPoints(current, current.masteryPoints + gain, iso(now));
  // The peak is never lowered by the decayed starting point.
  const kept = { ...root, peakPoints: Math.max(root.peakPoints, stored.peakPoints) };
  const final = { ...kept, peakTier: tierOf(kept.peakPoints) };
  return { root: final, gained: final.masteryPoints - current.masteryPoints, muscleMemoryApplied: rawForDeficit > 0 };
}

/* ---------- The once-a-day 60-minute 2× Root Mastery Boost ---------- */

export function isBoostActive(m: MasteryState, now: number): boolean {
  return m.boostExpiresAt !== null && now < Date.parse(m.boostExpiresAt);
}

export function boostRemainingMs(m: MasteryState, now: number): number {
  return m.boostExpiresAt === null ? 0 : Math.max(0, Date.parse(m.boostExpiresAt) - now);
}

/** The learner's local calendar day (`YYYY-MM-DD`) for `now`, given `Date#getTimezoneOffset()` minutes. */
export function localDateKey(now: number, tzOffsetMinutes: number): string {
  return new Date(now - tzOffsetMinutes * MINUTE_MS).toISOString().slice(0, 10);
}

export function boostEarnedOn(m: MasteryState, localDate: string): boolean {
  return m.lastBoostEarnedDate === localDate;
}

/**
 * The first finished Daily Warm-Up of a local day starts a 60-minute boost. Any later batch that day still
 * counts for reviews and mastery, but never restarts or extends the boost (anti-farming).
 */
export function earnDailyBoost(m: MasteryState, now: number, localDate: string): { mastery: MasteryState; earned: boolean } {
  if (boostEarnedOn(m, localDate)) return { mastery: m, earned: false };
  return { mastery: { ...m, boostExpiresAt: iso(now + MASTERY.boostDurationMs), lastBoostEarnedDate: localDate }, earned: true };
}

/** `54m left`, switching to seconds under a minute (`42s left`). */
export function formatBoostLeft(ms: number): string {
  if (ms >= MINUTE_MS) return `${Math.ceil(ms / MINUTE_MS)}m left`;
  return `${Math.max(0, Math.ceil(ms / 1000))}s left`;
}

/** `60:00` style minutes and seconds. */
export function formatBoostClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/* ---------- What a session practices ---------- */

const bare = (text: string) => text.replace(/ّ/gu, "");

/** The vetted word a story token is (behind `الـ`, a joined `وَ`, or a sun-letter shadda), if any. */
function storyTokenWord(token: string): WordId | undefined {
  let t = stripPunctuation(token);
  const wa = GLUE_WORDS.wa.text;
  if (t.startsWith(wa) && t.length > wa.length) t = t.slice(wa.length);
  const { stem } = splitDefiniteArticle(t);
  return WORD_IDS.find((id) => bare(WORDS[id].voweled) === bare(stem));
}

/** The vetted words a lesson's read-along story uses. */
export function storyWordIds(lessonId: LessonId): WordId[] {
  const sentences = LESSONS_BY_ID[lessonId].story?.sentences ?? [];
  const ids = sentences.flatMap((s) => splitArabicTokens(s.text).map(storyTokenWord)).filter((id): id is WordId => Boolean(id));
  return [...new Set(ids)];
}

/** The roots a lesson practices, in root order: its own words' roots, or its story's for a mini-passage. */
export function lessonPracticeRoots(lessonId: LessonId): RootId[] {
  const lesson = LESSONS_BY_ID[lessonId];
  const words = lesson.wordIds.length > 0 ? lesson.wordIds : storyWordIds(lessonId);
  const roots = new Set(words.map((id) => WORDS[id].rootId).filter((r): r is RootId => r !== null));
  return ROOT_IDS.filter((r) => roots.has(r));
}

/** A first completion's base gain per root: the lesson (or passage) gain, plus the new words it unlocked. */
export function lessonMasteryGains(lessonId: LessonId, newWordIds: readonly WordId[]): Array<{ rootId: RootId; base: number }> {
  const passage = LESSONS_BY_ID[lessonId].wordIds.length === 0;
  return lessonPracticeRoots(lessonId).map((rootId) => ({
    rootId,
    base: (passage ? MASTERY.passageGain : MASTERY.lessonGain) + MASTERY.newWordGain * newWordIds.filter((id) => WORDS[id].rootId === rootId).length,
  }));
}

/** Applies one session's base gains, each root once. */
export function applyGains(m: MasteryState, gains: ReadonlyArray<{ rootId: RootId; base: number }>, opts: AwardOptions, now: number): MasteryState {
  const roots = { ...m.roots };
  for (const { rootId, base } of gains) roots[rootId] = awardRoot(roots[rootId], base, opts, now).root;
  return { ...m, roots };
}

/* ---------- The end-of-session breakdown ---------- */

export interface RootSessionDelta {
  rootId: RootId;
  pointsBefore: number;
  pointsAfter: number;
  pointsGained: number;
  previousTier: MasteryTier;
  newTier: MasteryTier;
  tieredUp: boolean;
  /** Part of this session's gain won back decayed points at the faster Muscle Memory rate. */
  muscleMemoryApplied: boolean;
  /** The peak this root was climbing back toward (its peak tier before the session). */
  peakTierBefore: MasteryTier;
  /** 0–1 inside the tier, before and after (for the progress bar). */
  fractionBefore: number;
  fractionAfter: number;
}

export interface SessionMasterySummary {
  kind: "lesson" | "warmup";
  roots: RootSessionDelta[];
  /** The 2× Boost was active when the session started or when it finished. */
  boostApplied: boolean;
  /** Zero hints and zero Root lens taps (a miss shows a hint, so it counts too). */
  cleanRunNoHints: boolean;
  /** Root lens taps, tracked neutrally: never shown as a penalty. */
  rootLensCount: number;
}

/**
 * Compares the roots a session touched, from their effective points when it started to their points when it
 * finished. Roots that gained nothing are left out.
 */
export function summarizeSession(
  before: MasteryState,
  after: MasteryState,
  flags: Omit<SessionMasterySummary, "roots">,
  startedAt: number,
  now: number,
): SessionMasterySummary {
  const roots: RootSessionDelta[] = [];
  for (const rootId of ROOT_IDS) {
    const a = after.roots[rootId];
    if (!a) continue;
    const b = before.roots[rootId] ?? emptyRootMastery();
    const start = effectiveRoot(b, startedAt);
    const end = effectiveRoot(a, now);
    const pointsGained = end.masteryPoints - start.masteryPoints;
    if (pointsGained <= 0) continue;
    roots.push({
      rootId,
      pointsBefore: start.masteryPoints,
      pointsAfter: end.masteryPoints,
      pointsGained,
      previousTier: start.currentTier,
      newTier: end.currentTier,
      tieredUp: end.currentTier > start.currentTier,
      muscleMemoryApplied: start.masteryPoints < b.peakPoints,
      peakTierBefore: b.peakTier,
      fractionBefore: tierProgress(start.masteryPoints).fraction,
      fractionAfter: tierProgress(end.masteryPoints).fraction,
    });
  }
  return { ...flags, roots };
}

/* ---------- Persistence ---------- */

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const isoOrNull = (v: unknown) => (typeof v === "string" && Number.isFinite(Date.parse(v)) ? v : null);

/** Normalizes a saved mastery block (any shape) into a valid one. */
export function normalizeMastery(raw: unknown): MasteryState {
  if (!isObject(raw)) return createMasteryState();
  const roots: MasteryState["roots"] = {};
  if (isObject(raw.roots)) {
    for (const rootId of ROOT_IDS) {
      const r = raw.roots[rootId];
      if (!isObject(r)) continue;
      const points = clampPoints(typeof r.masteryPoints === "number" && Number.isFinite(r.masteryPoints) ? r.masteryPoints : 0);
      const peak = clampPoints(Math.max(points, typeof r.peakPoints === "number" && Number.isFinite(r.peakPoints) ? r.peakPoints : 0));
      roots[rootId] = { masteryPoints: points, currentTier: tierOf(points), peakPoints: peak, peakTier: tierOf(peak), lastPracticedAt: isoOrNull(r.lastPracticedAt) };
    }
  }
  const date = typeof raw.lastBoostEarnedDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.lastBoostEarnedDate) ? raw.lastBoostEarnedDate : null;
  return { roots, boostExpiresAt: isoOrNull(raw.boostExpiresAt), lastBoostEarnedDate: date };
}

/**
 * A save from before Root Mastery: each completed lesson's first-completion gain, as if earned when the
 * root's newest word was last reviewed (so long-idle roots show their gentle decay honestly).
 */
export function seedMasteryFromLessons(
  completedLessonIds: readonly LessonId[],
  lastSeenAt: (rootId: RootId) => number | null,
): MasteryState {
  let m = createMasteryState();
  for (const lessonId of completedLessonIds) {
    const gains = lessonMasteryGains(lessonId, LESSONS_BY_ID[lessonId].wordIds);
    for (const { rootId, base } of gains) {
      const at = lastSeenAt(rootId) ?? 0;
      m = { ...m, roots: { ...m.roots, [rootId]: awardRoot(m.roots[rootId], base, {}, at).root } };
    }
  }
  return m;
}
