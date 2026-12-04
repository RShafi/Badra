import type { LessonManifest } from "./types";

/** Lesson 1-1: three words, four letters, the a-pair, and the k-t-b root reveal at the end. */
export const L1_1: LessonManifest = {
  id: "L1-1",
  steps: [
    { kind: "preview", words: ["bab", "kataba", "kitab"] },
    {
      kind: "teach_letter",
      letters: ["ba", "ta"],
      wordId: "bab",
      dots: "beh",
      note: "These two letters share one shape. One dot below makes “b”, and two dots above make “t”.",
    },
    { kind: "dot_place", wordId: "bab", letter: "ba" },
    { kind: "dot_place", wordId: "kataba", letter: "ta" },
    { kind: "teach_vowel_pair", pair: "a" },
    { kind: "teach_join", letter: "alif", wordId: "bab" },
    { kind: "connect_break", wordId: "bab", position: 0 },
    { kind: "connect_break", wordId: "bab", position: 1 },
    { kind: "teach_shape_shifter", letter: "kaf", wordId: "kataba" },
    { kind: "teach_vowels", marks: ["kasra"], wordId: "kitab" },
    { kind: "audio_pick", wordId: "bab", options: ["bab", "kataba", "kitab"], hint: "Listen for the “b” sound at both the start and the end." },
    { kind: "word_build", wordId: "kataba" },
    { kind: "vowel_contrast", wordId: "kitab", options: ["kitab", "kataba"], note: "One of these has a long “ā” in the middle. Which one do you hear?" },
    { kind: "audio_pick", wordId: "kataba", options: ["bab", "kataba", "kitab"] },
    { kind: "payoff" },
    {
      kind: "root_reveal",
      rootId: "ktb",
      wordIds: ["kataba", "kitab"],
      note: "{word:kataba} and {word:kitab} share the letters {letter:kaf}, {letter:ta} and {letter:ba}: a 3-letter root about writing. Everyday words like {word:bab} (door) are simply learned on sight.",
    },
    {
      kind: "guess",
      wordId: "maktub",
      options: ["maktub", "bab", "miftah"],
      note: "Just by ear: {word:maktub} uses the same root. What might it mean?",
      onCorrect: "Yes, it means “written”. Spotting a root lets you guess words you haven't learned yet.",
      hint: "It means “written”. Words that share a root share its meaning.",
    },
  ],
  wrapUp: "You can now read {word:bab}, {word:kataba} and {word:kitab} on your own.",
};
