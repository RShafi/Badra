import type { LessonManifest } from "./types";

/** Lesson 2-2: the place and state patterns on the root about knowing, and true cousins vs. look-alikes. */
export const L2_2: LessonManifest = {
  id: "L2-2",
  steps: [
    { kind: "teach_vowels", marks: ["sukun"], wordId: "malam" },
    { kind: "word_build", wordId: "malam" },
    { kind: "word_build", wordId: "malum" },
    { kind: "teach_cousins", rootId: "alm", wordIds: ["alima", "alim"], lookAlikeId: "maktab" },
    { kind: "cousin_check", setId: "L2-2-alm-1" },
    { kind: "cousin_check", setId: "L2-2-alm-2" },
    { kind: "root_spot", wordId: "malum" },
    { kind: "phrase_fill", wordId: "malam" },
    { kind: "phrase_fill", wordId: "malum" },
    { kind: "audio_pick", wordId: "malam" },
    { kind: "audio_pick", wordId: "malum" },
  ],
};
