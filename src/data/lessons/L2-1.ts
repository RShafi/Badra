import type { LessonManifest } from "./types";

/** Lesson 2-1: ʿayn and lām, the root about knowing, the ʿayn / alif sound pair, and “and”. */
export const L2_1: LessonManifest = {
  id: "L2-1",
  steps: [
    { kind: "teach_letter", letters: ["ayn", "lam"], wordId: "alima" },
    { kind: "teach_dots", family: "ain", wordId: "alima" },
    { kind: "dot_place", wordId: "alima", letter: "ayn" },
    { kind: "word_build", wordId: "alima" },
    { kind: "root_reveal", rootId: "alm", wordIds: ["alima"] },
    { kind: "word_build", wordId: "alim" },
    { kind: "teach_sounds", duel: "duel2" },
    { kind: "sound_duel", duel: "duel2" },
    { kind: "teach_glue", glue: ["wa"] },
    { kind: "phrase_fill", wordId: "alima" },
    { kind: "phrase_fill", wordId: "alim" },
    { kind: "audio_pick", wordId: "alima" },
    { kind: "audio_pick", wordId: "alim" },
  ],
};
