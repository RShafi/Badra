import type { LessonManifest } from "./types";

/** Lesson 2-3: ẓāʼ, the root about guarding, and three of its words. */
export const L2_3: LessonManifest = {
  id: "L2-3",
  steps: [
    { kind: "teach_letter", letters: ["dha"], wordId: "hafiza" },
    { kind: "teach_dots", family: "hah", wordId: "hafiza" },
    { kind: "dot_place", wordId: "hafiza", letter: "hha" },
    { kind: "word_build", wordId: "hafiza" },
    { kind: "root_reveal", rootId: "hfz", wordIds: ["hafiza"] },
    { kind: "word_build", wordId: "hafiz" },
    { kind: "word_build", wordId: "mahfuz" },
    { kind: "deduce_word", wordId: "hafiz" },
    { kind: "phrase_fill", wordId: "hafiza" },
    { kind: "phrase_fill", wordId: "hafiz" },
    { kind: "audio_pick", wordId: "hafiza" },
    { kind: "audio_pick", wordId: "hafiz" },
    { kind: "phrase_fill", wordId: "mahfuz" },
    { kind: "audio_pick", wordId: "mahfuz" },
  ],
};
