/**
 * Read-only lookups for the Root Codex, gathered from vetted data: the lexicon, the pattern table and the
 * owner-written family stacks in the lesson manifests (their root subtitles and word glosses). Nothing here
 * writes or rewrites lesson content. Pure, no React.
 */
import { PATTERN_ENTITIES } from "@/data/entities/patterns";
import { LESSON_MANIFESTS } from "@/data/lessons";
import { LESSONS, LESSONS_BY_ID } from "@/data/mvpCurriculum";
import { wordsOfRoot } from "@/data/mvpLexicon";
import { CODEX_UI } from "@/data/promptTemplates";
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
      for (const [wordId, row] of Object.entries(rows) as [WordId, { gloss: CopyLine }][]) out.glosses[wordId] ??= row.gloss;
    }
  }
  cache = out;
  return out;
}

/** The root's owner-written subtitle (`Writing · Written things`), if a family stack gives one. */
export function rootSubtitle(rootId: RootId): CopyLine | null {
  return stacks().subtitles[rootId] ?? null;
}

/** A word's owner-written family gloss (`A writer`), falling back to its lexicon meaning. */
export function wordGloss(word: WordEntity): CopyLine {
  return stacks().glosses[word.id] ?? word.english.split(" / ")[0];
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
 * (مَفْعَل / مِفْعَال) and Result (مَفْعُول). Every other word of the root is listed under `also`.
 */
export function familySlots(rootId: RootId): { slots: FamilySlot[]; also: WordEntity[] } {
  const words = wordsOfRoot(rootId);
  const pick = (test: (w: WordEntity) => boolean) => words.find(test) ?? null;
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

/** A word's place in its family in plain words: Action, Place, Tool or Thing. */
export function wordSlotLabel(word: WordEntity): string {
  if (word.role === "tool") return CODEX_UI.slotTool;
  if (word.role === "place") return CODEX_UI.slotPlace;
  if (word.role === "verb") return CODEX_UI.slotAction;
  return CODEX_UI.slotThing;
}

/** The chapter a root first grows in (its first word's lesson). */
export function rootChapter(rootId: RootId): 1 | 2 {
  const first = wordsOfRoot(rootId)[0];
  const lesson = first?.lessonId ? LESSONS_BY_ID[first.lessonId] : undefined;
  return lesson?.chapter ?? 1;
}
