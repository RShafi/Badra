import type { LessonManifest } from "./types";

/** Chapter 2 reading: a longer passage, then phrase checks at the learner's current star form. */
export const L2_P: LessonManifest = {
  id: "L2-P",
  steps: [
    { kind: "passage_read" },
    { kind: "phrase_fill", wordId: "miftah", currentStar: true },
    { kind: "phrase_fill", wordId: "maftuh", currentStar: true },
    { kind: "comprehension", sentence: 1 },
    { kind: "phrase_fill", wordId: "mahfuz", currentStar: true },
  ],
};
