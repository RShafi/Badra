import type { LessonManifest } from "./types";

/** Lesson 1-2: one new letter and three word patterns turn k-t-b into writer, desk and written. */
export const L1_2: LessonManifest = {
  id: "L1-2",
  steps: [
    {
      kind: "preview",
      words: ["katib", "maktab", "maktub"],
      note: "One new letter, {letter:mim}, turns the root {root:ktb} into {word:katib} (writer), {word:maktab} (desk) and {word:maktub} (written).",
    },
    {
      kind: "teach_shape_shifter",
      letter: "mim",
      wordId: "maktab",
      note: "On its own, {letter:mim} hangs down with a tail. At the start of a word it tucks into a small loop: {start:mim}.",
    },
    { kind: "pattern_intro", pattern: "faail", wordIds: ["kataba", "katib"] },
    { kind: "pattern_intro", pattern: "mafal", wordIds: ["maktab"] },
    { kind: "teach_vowel_pair", pair: "u" },
    { kind: "pattern_intro", pattern: "mafool", wordIds: ["maktub"] },
    {
      kind: "vowel_contrast",
      wordId: "katib",
      options: ["katib", "kitab"],
      note: "These two look alike. Listen, then tap the one you hear.",
      hint: "In {word:katib}, the long “ā” comes right after the first letter.",
    },
    { kind: "analogy_mirror", from: "kataba", wordId: "katib", insert: "alif" },
    {
      kind: "root_spot",
      wordId: "maktub",
      reveal: "The {start:mim} in front and the {letter:waw} near the end belong to the word pattern. The root letters carry the meaning.",
    },
    { kind: "meaning_pick", wordId: "maktab", options: ["katib", "maktab", "maktub"] },
    { kind: "teach_vowel_pair", pair: "i" },
    {
      kind: "phrase_read",
      wordId: "katib",
      introduces: { glue: ["fi"], article: true },
      note: "{article} on the front of a word means “the”, and {glue:fi} means “in”. Tap any word to hear it.",
    },
  ],
};
