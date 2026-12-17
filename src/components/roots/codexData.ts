/**
 * Read-only lookups for the Root Codex, gathered from vetted data: the lexicon, the pattern table and the
 * owner-written family stacks in the lesson manifests (their root subtitles and word glosses). Nothing here
 * writes or rewrites lesson content. Pure, no React.
 */
import { PATTERN_ENTITIES } from "@/data/entities/patterns";
import { LESSON_MANIFESTS } from "@/data/lessons";
import { LESSONS, LESSONS_BY_ID, rootHomeWords } from "@/data/mvpCurriculum";
import { ROOT_IDS, wordsOfRoot } from "@/data/mvpLexicon";
import { CODEX_UI } from "@/data/promptTemplates";
import { teachingGloss } from "@/data/entities/wordRef";
import type { CopyLine } from "@/data/copy";
import type { LessonId, PatternId, RootId, WordEntity, WordId } from "@/data/types";

type Stacks = { subtitles: Partial<Record<RootId, CopyLine>>; glosses: Partial<Record<WordId, CopyLine>> };

let cache: Stacks | null = null;

function stacks(): Stacks {
  if (cache) return cache;
  const out: Stacks = { subtitles: {}, glosses: {} };
  for (const manifest of Object.values(LESSON_MANIFESTS)) {
    for (const step of manifest.steps) {
      if (step.kind !== "family_compare" || !step.stack) continue;
      const { subtitle, rows } = step.stack;
      if (typeof subtitle === "string") {
        const rootId = step.families[0]?.rootId;
        if (rootId) out.subtitles[rootId] ??= subtitle;
      } else {
        for (const [rootId, line] of Object.entries(subtitle) as [RootId, CopyLine][]) out.subtitles[rootId] ??= line;
      }
      // A definite row's gloss names its الـ form (`The observer`), not the bare word a recap or the Codex shows.
      for (const [wordId, row] of Object.entries(rows) as [WordId, { gloss: CopyLine; definite?: boolean }][]) if (!row.definite) out.glosses[wordId] ??= row.gloss;
    }
  }
  cache = out;
  return out;
}

/** The root's owner-written subtitle (`Writing · Written things`), if a family stack gives one. */
export function rootSubtitle(rootId: RootId): CopyLine | null {
  return stacks().subtitles[rootId] ?? null;
}

/**
 * A word's standalone gloss: its owner-written family gloss (`A writer`), falling back to its teaching gloss (`An
 * observer` for a bare نَاظِر, never the lexicon's game meaning or a `Desk / Office` alternative).
 */
export function wordGloss(word: WordEntity): CopyLine {
  return stacks().glosses[word.id] ?? teachingGloss(word.id);
}

/**
 * The words of a root the Codex shows: its home family (the chapter where the root first grows) always, and a word
 * a later chapter adds to it (Chapter 3's مَكْتَبَة on ك-ت-ب) only once it is open (`isOpen`: unlocked, or Dev Mode),
 * so an older family never spoils a later lesson.
 */
export function codexWords(rootId: RootId, isOpen: (word: WordEntity) => boolean): WordEntity[] {
  const home = new Set(rootHomeWords(rootId).map((w) => w.id));
  return wordsOfRoot(rootId).filter((w) => home.has(w.id) || isOpen(w));
}

export type SlotId = "action" | "person" | "placeOrTool" | "result";

export interface FamilySlot {
  id: SlotId;
  /** The slot's word, or null when the root has no word for it among the vetted words. */
  word: WordEntity | null;
  /** `place` or `tool` for the third slot (whichever the root has), so its label can say which. */
  kind: "action" | "person" | "place" | "tool" | "result";
}

/**
 * A root's family as four slots, one word per pattern: Action (the verb), Person (فَاعِل), Place or Tool
 * (مَفْعَل / مِفْعَال) and Result (مَفْعُول). Every other word of the root is listed under `also`. A word a later
 * chapter adds to the family is listed only once `isOpen` (see `codexWords`).
 */
export function familySlots(rootId: RootId, isOpen: (word: WordEntity) => boolean = () => true): { slots: FamilySlot[]; also: WordEntity[] } {
  const words = codexWords(rootId, isOpen);
  // The four slots hold the home family; a later chapter's word (مَكْتَبَة next to مَكْتَب) joins `also`.
  const home = rootHomeWords(rootId);
  const pick = (test: (w: WordEntity) => boolean) => home.find(test) ?? null;
  const place = pick((w) => w.role === "place");
  const tool = pick((w) => w.role === "tool");
  const third = place ?? tool;
  const slots: FamilySlot[] = [
    { id: "action", word: pick((w) => w.role === "verb"), kind: "action" },
    { id: "person", word: pick((w) => w.role === "unit"), kind: "person" },
    { id: "placeOrTool", word: third, kind: third?.role === "tool" ? "tool" : "place" },
    { id: "result", word: pick((w) => w.role === "ward"), kind: "result" },
  ];
  const used = new Set(slots.map((s) => s.word?.id).filter(Boolean));
  return { slots, also: words.filter((w) => !used.has(w.id)) };
}

/** The patterns a root's words use, in slot order. */
export function rootPatterns(rootId: RootId): PatternId[] {
  const ids = wordsOfRoot(rootId)
    .map((w) => w.pattern)
    .filter((p): p is PatternId => p !== undefined && p in PATTERN_ENTITIES);
  return [...new Set(ids)];
}

/** The lesson that teaches a word (the lesson listing it), for "Unlocks in Lesson 2-4"; null when none does yet. */
export function lessonOfWord(word: WordEntity): LessonId | null {
  return LESSONS.find((l) => l.wordIds.includes(word.id))?.id ?? null;
}

/** A word's place in its family in plain words: Action, Person, Place, Tool, Result or Thing. */
export function wordSlotLabel(word: WordEntity): string {
  if (word.role === "tool") return CODEX_UI.slotTool;
  if (word.role === "place") return CODEX_UI.slotPlace;
  if (word.role === "verb") return CODEX_UI.slotAction;
  if (word.role === "unit") return CODEX_UI.slotPerson;
  if (word.role === "ward") return CODEX_UI.slotResult;
  return CODEX_UI.slotThing;
}

/** The chapter a root first grows in (its home family's lesson). */
export function rootChapter(rootId: RootId): 1 | 2 | 3 {
  const first = rootHomeWords(rootId)[0];
  const lesson = first?.lessonId ? LESSONS_BY_ID[first.lessonId] : undefined;
  return lesson?.chapter ?? 1;
}

/** The chapters the Codex index groups its roots under, in path order. */
export const CODEX_CHAPTERS: readonly (1 | 2 | 3)[] = [...new Set(ROOT_IDS.map(rootChapter))].sort((a, b) => a - b);
