import type { LessonManifest } from "./types";

/** Lesson 2-4: nūn and rāʼ, a non-connecting letter, the root about watching, and “from”. */
export const L2_4: LessonManifest = {
  id: "L2-4",
  steps: [
    { kind: "teach_letter", letters: ["nun", "ra"], wordId: "nazara" },
    { kind: "teach_joins", letters: ["ra"], wordId: "nazara" },
    { kind: "connect_break", wordId: "nazir", position: 1 },
    { kind: "connect_break", wordId: "nazara", position: 0 },
    { kind: "word_build", wordId: "nazara" },
    { kind: "root_reveal", rootId: "nzr", wordIds: ["nazara"] },
    { kind: "word_build", wordId: "nazir" },
    { kind: "word_build", wordId: "minzar" },
    { kind: "root_spot", wordId: "nazir" },
    { kind: "word_build", wordId: "manzar" },
    { kind: "deduce_word", wordId: "nazir" },
    { kind: "teach_glue", glue: ["min"] },
    { kind: "teach_sun_letter", wordId: "nazara" },
    { kind: "phrase_fill", wordId: "nazara" },
    { kind: "phrase_fill", wordId: "nazir" },
    { kind: "audio_pick", wordId: "nazara" },
    { kind: "audio_pick", wordId: "nazir" },
    { kind: "phrase_fill", wordId: "minzar" },
    { kind: "phrase_fill", wordId: "manzar" },
    { kind: "audio_pick", wordId: "minzar" },
    { kind: "audio_pick", wordId: "manzar" },
  ],
};
