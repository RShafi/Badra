import type { LessonManifest } from "./types";

/**
 * Lesson 1-2, 12 beats: one new letter (م) and three word patterns turn the root ك-ت-ب into writer, desk
 * and written; the u-pair card; two builds; a blind payoff (the FSRS signal for the three new words); the
 * first real phrase; and the whole word family in gold. Every line of copy is the human-written brief,
 * verbatim (Arabic as `{kind:id}` tokens).
 */
export const L1_2: LessonManifest = {
  id: "L1-2",
  steps: [
    // 1. Preview: tap-to-hear word tiles.
    {
      kind: "preview",
      words: ["katib", "maktab", "maktub"],
      note: "In this lesson, you'll add just one new letter ({letter:mim}) and use the {root:ktb} {root} you already know to read three new words. Tap each word to hear it.",
    },
    // 2. Pattern 1, person: place the ا in كَتَبَ to make كَاتِب.
    {
      kind: "analogy_mirror",
      from: "kataba",
      wordId: "katib",
      insert: "alif",
      teachesPattern: true,
      note: "Put an {alif} after the first {root} letter and a {kasra} under the second ({start:kaf} + {letter:alif} + {cluster:katib:2} + {letter:ba}). This {pattern} works like adding '-er' in English to name a person, so {word:kataba} (wrote) becomes {word:katib} (writer).",
      prompt: "Place the {letter:alif} in {word:kataba} to turn 'wrote' into 'writer'.",
    },
    // 3. Sound contrast: كَاتِب vs. كِتَاب.
    {
      kind: "vowel_contrast",
      wordId: "katib",
      options: ["katib", "kitab"],
      fixedOrder: true,
      note: "These two look very close. Tap play and pick the one that means writer.",
      hint: "In {word:katib} (writer), the {alif} comes right after the first letter, not in the middle.",
    },
    // 4. Shape-shifter spotlight: م vs. مـ, then tap it inside مَكْتَب.
    {
      kind: "teach_shape_shifter",
      letter: "mim",
      wordId: "maktab",
      prompt: "This is {letter:mim} (m). By itself it hangs down with a tail, but at the start or middle of a word it tucks into a small circle ({start:mim}). Tap the {start:mim} at the start of {word:maktab}.",
    },
    // 5. Pattern 2, place: spell مَكْتَب from its letters, right to left.
    {
      kind: "word_build",
      wordId: "maktab",
      tiles: "letters",
      teachesPattern: true,
      note: "Put {cluster:maktab:0} (ma-) in front of the three {root} letters ({cluster:maktab:0} + {cluster:maktab:1} + {cluster:maktab:2} + {letter:ba}). This {pattern} turns a {root} into a place, so the writing root gives you {word:maktab} (desk or office).",
      prompt: "Tap the letters from right to left to spell {word:maktab}.",
    },
    // 6. The 3-part vowel card: ـُ / و / ـُو.
    {
      kind: "teach_vowel_pair",
      pair: "u",
      note: "A {damma} ({vowel:damma}) is a short 'u'. Put a {waw} ({letter:waw}) right after it, and they team up to stretch it into a long 'ū'. Tap each card to hear the difference.",
    },
    // 7. Pattern 3, result: tap the three root letters inside مَكْتُوب.
    {
      kind: "root_spot",
      wordId: "maktub",
      teachesPattern: true,
      note: "Start with {cluster:maktub:0} (ma-) and put a {waw} before the last {root} letter ({cluster:maktub:0} + {cluster:maktub:1} + {cluster:maktub:2} + {letter:waw} + {letter:ba}). This {pattern} works like adding '-ed' or '-en' in English, turning 'write' into {word:maktub} (written).",
      prompt: "Tap the three root letters ({letter:kaf}, {letter:ta}, {letter:ba}) inside {word:maktub}.",
      reveal: "The {start:mim} at the front and {letter:waw} near the end are the pattern. The {letter:kaf}, {letter:ta}, and {letter:ba} carry the meaning.",
    },
    // 8. Contrast drill 1: meaning match.
    {
      kind: "meaning_pick",
      wordId: "maktab",
      options: ["katib", "maktab", "maktub"],
      fixedOrder: true,
      note: "Which of these words means desk or office?",
    },
    // 9. Contrast drill 2: spell كَاتِب from its letters.
    { kind: "word_build", wordId: "katib", tiles: "letters", note: "Spell {word:katib} (writer) from right to left." },
    // 10. Blind payoff: the three new words, no hints (the lesson's FSRS signal).
    { kind: "payoff", words: ["maktab", "katib", "maktub"], inOrder: true, note: "No hints this time. Tap play and pick the word you hear." },
    // 11. Phrase payoff: the first real Arabic phrase.
    {
      kind: "phrase_read",
      wordId: "katib",
      introduces: { glue: ["fi"], article: true },
      note: "Try reading this short phrase on your own. {article} at the front of a word means 'the', and {glue:fi} means 'in'. Tap any word if you want to hear it.",
    },
    // 12. Word-family wrap-up: all five ك-ت-ب words, root letters in gold.
    {
      kind: "root_reveal",
      rootId: "ktb",
      wordIds: ["kataba", "kitab", "katib", "maktab", "maktub"],
      tone: "gold",
      note: "You can now read five different words from a single three-letter {root}. In Lesson 3, you'll use these exact same {pattern|patterns} to figure out a brand-new word family on your own.",
    },
  ],
};
