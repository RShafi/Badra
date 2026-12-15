/**
 * The Journey's short names (UI copy, plain English, no Arabic): one name per chapter for the chapter switcher's
 * subtitle, and one short label per lesson for its star on the Constellation (`3-2 · Quiet Ending`). Lesson
 * titles stay in `mvpCurriculum.ts`; these only keep neighbouring stars distinct and short enough to sit on the
 * sky without a box. Like lesson titles they are names, so they keep their capitals. `npm run validate` checks
 * that every chapter and lesson has one, that they are quote-free and Arabic-free, and that no two stars in a
 * chapter share a label.
 */
import type { LessonId } from "./types";

export const CHAPTER_TITLES: Readonly<Record<number, string>> = {
  1: "First Words",
  2: "Scholars & Guardians",
  3: "Movement & Places",
};

export const NODE_LABELS: Readonly<Record<LessonId, string>> = {
  "L1-1": "First Words",
  "L1-2": "Word Patterns",
  "L1-3": "Opening Doors",
  "L1-P": "Chapter 1 Reading",
  "L2-1": "Scholars",
  "L2-2": "Landmarks",
  "L2-3": "Guardians",
  "L2-4": "Lookout",
  "L2-P": "Courtyard Reading",
  "L3-1": "Study",
  "L3-2": "Quiet Ending",
  "L3-3": "Gathering Hall",
  "L3-4": "Inside",
  "L3-5": "Exit",
  "L3-P": "Morning at the Library",
};
