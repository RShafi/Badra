import type { LessonManifest } from "./types";

/**
 * Lesson 1-2: one new letter (م) and three word patterns turn the root ك-ت-ب into writer, desk and
 * written; the u-pair card; two builds; a blind payoff (the FSRS signal for the three new words); the
 * first real phrase; the whole word family in gold; then an ungraded deduction of the unseen word
 * مَفْتُوح from the مَكْتُوب pattern (never scheduled). Every line of copy is the human-written brief,
 * verbatim (Arabic as `{kind:id}` tokens; supporting words as `{wordref:id}` popovers instead of bracketed English
 * glosses, never on a drill's own word; roots by their letters, `{root:ktb}`).
 */
export const L1_2: LessonManifest = {
  id: "L1-2",
  steps: [
    // 1. Preview: tap-to-hear word tiles.
    {
      kind: "preview",
      words: ["katib", "maktab", "maktub"],
      note: "In this lesson, you'll add one new letter—{mim} ({letter:mim})—and use the {root:ktb} {root} you already know to read three new words. Tap each word to hear it.",
    },
    // 2. Pattern 1, person: place the ا in كَتَبَ to make كَاتِب.
    {
      kind: "analogy_mirror",
      from: "kataba",
      wordId: "katib",
      insert: "alif",
      teachesPattern: true,
      note: "Notice the {alif} added right after the first letter? That turns {wordref:kataba} into {wordref:katib}—just like adding '-er' turns 'write' into 'writer'.",
      prompt: "Place the {alif} ({letter:alif}) in {wordref:kataba} to turn 'wrote' into 'writer'.",
      onCorrect: "Spot on!",
      hint: "The {alif} goes right after the first letter, {kaf}.",
    },
    // 3. Sound contrast: كَاتِب vs. كِتَاب.
    {
      kind: "vowel_contrast",
      wordId: "katib",
      options: ["katib", "kitab"],
      fixedOrder: true,
      note: "These two look very close. Tap play and pick the one that means writer.",
      hint: "In {wordref:katib}, the {alif} comes right after the first letter, not in the middle.",
      onCorrect: "Right—{wordref:katib} has its {alif} right after the first letter, while {wordref:kitab} has it in the middle.",
    },
    // 4. Shape-shifter spotlight: م vs. مـ, then tap it inside مَكْتَب.
    {
      kind: "teach_shape_shifter",
      letter: "mim",
      wordId: "maktab",
      prompt: "This letter is {mim} ({letter:mim}), and it makes an 'm' sound. By itself it hangs down with a tail, but at the start or middle of a word it tucks into a small circle ({start:mim}). Tap the {mim} ({start:mim}) at the start of {wordref:maktab}.",
      onCorrect: "Nice!",
      hint: "At the start of a word, {mim} tucks into a small circle ({start:mim}). Look on the far right.",
    },
    // 5. Pattern 2, place: spell مَكْتَب from its letters, right to left.
    {
      kind: "word_build",
      wordId: "maktab",
      tiles: "letters",
      teachesPattern: true,
      note: "Adding {cluster:maktab:0} ('ma-') to the front of a {root} often names a place. With {root:ktb}, that gives you {word:maktab}—a desk or office.",
      prompt: "Tap the letters from right to left to spell {word:maktab}.",
      onCorrect: "Got it!",
      hint: "Start with the {mim} on the far right, then follow the letters leftward.",
      callout: {
        vowel: "sukun",
        wordId: "maktab",
        text: "See the small circle ({vowel:sukun}) over {cluster:maktab:1}? That's a {sukun}—it means no vowel follows that letter, so you stop right on the 'k' sound (mak-tab). Long-vowel letters ({letter:alif}, {letter:waw}, {letter:ya}) and the last letter of a word usually stay blank.",
      },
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
      note: "Adding {cluster:maktub:0} ('ma-') at the front and {waw} near the end describes something that has already been done—like a written book ({word:maktub}).",
      prompt: "Tap the three {root} letters ({kaf}, {ta}, {ba}) inside {word:maktub}.",
      reveal: "The {mim} at the front and {waw} near the end are the {pattern}. The {kaf}, {ta}, and {ba} carry the meaning.",
      hint: "Skip the letters the {pattern} adds and look for the three you met in Lesson 1.",
    },
    // 8. Contrast drill 1: meaning match.
    {
      kind: "meaning_pick",
      wordId: "maktab",
      options: ["katib", "maktab", "maktub"],
      fixedOrder: true,
      note: "Which of these words means desk or office?",
      onCorrect: "Right—{cluster:maktab:0} at the front often names a place, so {wordref:maktab} is a desk or office.",
      hint: "Look for the word that starts with {cluster:maktab:0}, the {pattern} that names a place.",
    },
    // 9. Contrast drill 2: spell كَاتِب from its letters.
    {
      kind: "word_build",
      wordId: "katib",
      tiles: "letters",
      note: "Spell {word:katib} from right to left.",
      onCorrect: "Nice!",
      hint: "Remember the {alif} comes right after the first letter, {kaf}.",
    },
    // 10. Blind payoff: the three new words, no hints (the lesson's FSRS signal).
    {
      kind: "payoff",
      words: ["maktab", "katib", "maktub"],
      inOrder: true,
      note: "No hints this time. Tap play and pick the word you hear.",
      onCorrect: "Got it!",
      hint: "Listen to how each word starts: 'ma-' or 'kā-'. Then listen for a long 'ū' near the end.",
    },
    // 11. Phrase payoff: the first real Arabic phrase, as an active check. الكَاتِب (0) only plays before Check;
    //     فِي and المَكْتَب open their popovers. The blank tests the person word.
    {
      kind: "phrase_read",
      wordId: "katib",
      introduces: { glue: ["fi"], article: true },
      wholeClip: true,
      lockedWordIndices: [0],
      prompt: "Complete the translation.",
      note: "New words: {al} at the front means the, and {fi} means in. Tap older words to peek.",
      blankTemplate: "The _____ is in the office.",
      choices: ["writer", "book", "door"],
      answer: "writer",
      hint: "The first word uses the {root:ktb} {root} in the person {pattern}.",
      onCorrect: "{definiteref:katib} {fi} {definiteref:maktab} means: the writer is in the office.",
    },
    // 12. Word-family wrap-up: all five ك-ت-ب words, root letters in gold.
    {
      kind: "root_reveal",
      rootId: "ktb",
      wordIds: ["kataba", "kitab", "katib", "maktab", "maktub"],
      tone: "gold",
      note: "You can now read five different words from a single three-letter {root}. In Lesson 3, you'll use these exact same {pattern|patterns} to figure out a brand-new word family on your own.",
    },
    // 13. Unseen-word deduction: مَفْتُوح from the مَكْتُوب pattern (ungraded, never scheduled, like L1-1's teaser).
    {
      kind: "guess",
      wordId: "maftuh",
      compareWith: "maktub",
      newRoot: true,
      choices: ["Opened", "Opener", "A place for opening"],
      fixedOrder: true,
      note: "Here's a brand-new {root} you haven't learned yet: {letter:fa} - {letter:ta} - {letter:hha} means opening. Looking at the {pattern} you just learned from {wordref:maktub}, what does {word:maftuh} mean?",
      onCorrect: "Exactly—you just decoded a brand-new Arabic word using its {root} and {pattern}. In Lesson 3, you'll unlock the rest of the {letter:fa} - {letter:ta} - {letter:hha} family.",
      hint: "{wordref:maftuh} means opened: it has the same {pattern} as {wordref:maktub}, which describes something already done.",
    },
  ],
};
