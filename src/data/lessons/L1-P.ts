import type { LessonManifest } from "./types";

/** Chapter 1 reading: short lines built from Chapter 1's words, plus two everyday words. */
export const L1_P: LessonManifest = {
  id: "L1-P",
  steps: [
    { kind: "teach_glue", glue: ["hatha", "ala"], note: "No new letters here, just two everyday words you'll see in the lines ahead." },
    { kind: "teach_article", wordId: "katib" },
    { kind: "passage_read" },
    { kind: "comprehension", sentence: 2 },
  ],
  wrapUp: "That's Chapter 1 done. You can read two root families, four word patterns and short sentences on your own.",
};
