import type { LessonManifest } from "./types";

/** Lesson 1-3: a new root about opening, two new letters, and words decoded from known patterns. */
export const L1_3: LessonManifest = {
  id: "L1-3",
  steps: [
    { kind: "preview", rootId: "fth" },
    { kind: "teach_letter", letters: ["fa", "hha"], wordId: "fataha" },
    { kind: "letter_spot", wordId: "fataha", letters: ["fa", "hha"] },
    {
      kind: "decode_word",
      wordId: "fatih",
      options: ["fatih", "katib", "bab"],
      note: "{word:fatih} has the same pattern as {word:katib} (writer), with the “open” root. What might it mean?",
      onCorrect: "Yes, “opener”. Same pattern, different root.",
    },
    {
      kind: "decode_word",
      wordId: "maftuh",
      options: ["maftuh", "maktub", "fataha"],
      note: "{word:maftuh} has the same pattern as {word:maktub} (written). What might it mean?",
      onCorrect: "Right, “open”. You just read a word nobody taught you.",
    },
    { kind: "pattern_intro", pattern: "mifaal", wordIds: ["miftah"] },
    { kind: "audio_pick", wordId: "miftah", options: ["miftah", "maftuh", "fataha"] },
    {
      kind: "cousin_check",
      setId: "L1-3-ktb",
      reveal: "Only {word:maktub} has {letter:kaf}, {letter:ta} and {letter:ba}. The other two come from the “open” root.",
    },
    { kind: "phrase_fill", wordId: "maftuh" },
    { kind: "phrase_read", wordId: "fataha" },
  ],
};
