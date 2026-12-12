/**
 * The Atlas: the word sky and its eight Observatory plates, read straight from saved progress. Pure: no React,
 * no timers, nothing saved. A plate is earned by something the learner has already done (a lesson finished, a
 * word charted, a root's stars), so it can never be lost and needs no state of its own, except "Unassisted
 * Eye", which reads `unassistedStoryIds`.
 */
import { LESSONS } from "@/data/mvpCurriculum";
import { ROOT_IDS, WORDS } from "@/data/mvpLexicon";
import type { LessonId, RootId, WordEntity, WordId } from "@/data/types";
import type { GameState } from "./gameTypes";
import { storyWordIds } from "./rootMastery";

/* ---------- The word sky ---------- */

/** The Pattern Lens groups, matching the Root Codex stations (Action, Person, Place, Result). */
export type LensId = "all" | "action" | "person" | "place" | "result";
export const LENS_IDS: readonly LensId[] = ["all", "action", "person", "place", "result"];

/** The lens group a word belongs to (a plain verb is Action), or null (e.g. a tool or a plain noun). */
export function lensOf(word: WordEntity): Exclude<LensId, "all"> | null {
  if (word.role === "verb") return "action";
  if (word.pattern === "faail") return "person";
  if (word.pattern === "mafal") return "place";
  if (word.pattern === "mafool") return "result";
  return null;
}

/** The lesson that teaches a word, or null when no lesson teaches it yet. */
export function lessonTeaching(wordId: WordId): LessonId | null {
  return LESSONS.find((l) => l.wordIds.includes(wordId))?.id ?? null;
}

/** Every rooted word a lesson teaches, in lesson order: the words the sky can ever chart. */
export const SKY_WORD_IDS: readonly WordId[] = LESSONS.flatMap((l) => l.wordIds).filter((id) => WORDS[id].rootId !== null);

/** The words charted so far (rooted and unlocked), grouped by root in root order. */
export function chartedByRoot(state: Pick<GameState, "unlockedWords">): Array<{ rootId: RootId; words: WordId[] }> {
  return ROOT_IDS.map((rootId) => ({ rootId, words: SKY_WORD_IDS.filter((id) => WORDS[id].rootId === rootId && state.unlockedWords[id]) })).filter(
    (g) => g.words.length > 0,
  );
}

/* ---------- Plates ---------- */

export type PlateId =
  | "firstLight"
  | "rootAwakened"
  | "spacesPlaces"
  | "chapterOneEclipse"
  | "fixedStar"
  | "personPattern"
  | "courtyardReader"
  | "unassistedEye";

export const PLATE_IDS: readonly PlateId[] = [
  "firstLight",
  "rootAwakened",
  "spacesPlaces",
  "chapterOneEclipse",
  "fixedStar",
  "personPattern",
  "courtyardReader",
  "unassistedEye",
];

export interface PlateStatus {
  id: PlateId;
  earned: boolean;
  /** Progress toward it (done of total), for the progress bar. */
  done: number;
  total: number;
  /** The charted words that earned it (or count toward it): what "Spotlight in Sky" lights up. */
  words: WordId[];
  /** A pattern whose words the spotlight joins with bridges. */
  bridge: Exclude<LensId, "all"> | null;
  /** The root it is about, when there is one (its letters show on the plate). */
  rootId: RootId | null;
  /** The lesson that would move it on next, when there is one. */
  next: LessonId | null;
}

const PASSAGES = LESSONS.filter((l) => l.kind === "passage").map((l) => l.id);
const CHAPTER_ONE_STORY: LessonId = PASSAGES[0];
const COURTYARD_STORY: LessonId = PASSAGES[PASSAGES.length - 1];
/** The Place pattern on this many roots earns "Spaces & Places". */
const PLACE_ROOTS = 2;

const charted = (state: GameState, ids: readonly WordId[]) => ids.filter((id) => state.unlockedWords[id] && WORDS[id].rootId !== null);
const firstMissingLesson = (state: GameState, ids: readonly WordId[]) =>
  ids.filter((id) => !state.unlockedWords[id]).map(lessonTeaching).find((l): l is LessonId => l !== null) ?? null;

function plate(id: PlateId, done: number, total: number, rest: Partial<Omit<PlateStatus, "id" | "done" | "total" | "earned">>): PlateStatus {
  const capped = Math.min(done, total);
  const earned = capped >= total;
  // An earned plate has nothing left to point at.
  return { id, earned, done: capped, total, words: [], bridge: null, rootId: null, ...rest, next: earned ? null : (rest.next ?? null) };
}

function storyPlate(state: GameState, id: PlateId, story: LessonId): PlateStatus {
  const done = state.completedLessonIds.includes(story);
  return plate(id, done ? 1 : 0, 1, { words: charted(state, storyWordIds(story)), next: done ? null : story });
}

/** Every plate's status for a saved state, in display order. */
export function plateStatuses(state: GameState): PlateStatus[] {
  const sky = charted(state, SKY_WORD_IDS);
  const byUnlock = [...sky].sort((a, b) => state.unlockedWords[a]!.unlockedAt - state.unlockedWords[b]!.unlockedAt);

  // The root family closest to fully charted (ties: root order).
  const families = ROOT_IDS.map((rootId) => {
    const all = SKY_WORD_IDS.filter((id) => WORDS[id].rootId === rootId);
    return { rootId, all, have: charted(state, all) };
  });
  const family = families.reduce((best, f) => (f.have.length / f.all.length > best.have.length / best.all.length ? f : best), families[0]);

  const placeWords = SKY_WORD_IDS.filter((id) => WORDS[id].pattern === "mafal");
  const personWords = SKY_WORD_IDS.filter((id) => WORDS[id].pattern === "faail");

  // The root with the most stars so far (a root's best tier stays: a plate is never lost to a quiet week).
  const starRoot = ROOT_IDS.reduce<RootId | null>((best, r) => {
    const tier = state.mastery.roots[r]?.peakTier ?? 0;
    return tier > 0 && tier > (best ? (state.mastery.roots[best]?.peakTier ?? 0) : 0) ? r : best;
  }, null);
  const starTier = starRoot ? (state.mastery.roots[starRoot]?.peakTier ?? 0) : 0;

  const unassisted = state.unassistedStoryIds[0] ?? null;

  return [
    plate("firstLight", sky.length, 1, { words: byUnlock.slice(0, 1), next: sky.length ? null : firstMissingLesson(state, SKY_WORD_IDS) }),
    plate("rootAwakened", family.have.length, family.all.length, { words: family.have, rootId: family.rootId, next: firstMissingLesson(state, family.all) }),
    plate("spacesPlaces", charted(state, placeWords).length, PLACE_ROOTS, { words: charted(state, placeWords), bridge: "place", next: firstMissingLesson(state, placeWords) }),
    storyPlate(state, "chapterOneEclipse", CHAPTER_ONE_STORY),
    plate("fixedStar", starTier, 3, { words: starRoot ? charted(state, SKY_WORD_IDS.filter((id) => WORDS[id].rootId === starRoot)) : [], rootId: starRoot }),
    plate("personPattern", charted(state, personWords).length, personWords.length, { words: charted(state, personWords), bridge: "person", next: firstMissingLesson(state, personWords) }),
    storyPlate(state, "courtyardReader", COURTYARD_STORY),
    plate("unassistedEye", unassisted ? 1 : 0, 1, { words: unassisted ? charted(state, storyWordIds(unassisted)) : [] }),
  ];
}
