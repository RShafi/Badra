import type { LessonManifest } from "./types";

/**
 * Lesson 3-2: one new letter, ة (tāʼ marbūṭa), a quiet a at the very end of a word, and the glue word مَعَ. No new
 * root: ة turns مَكْتَب into مَكْتَبَة (a library) and gives د-ر-س its place word, مَدْرَسَة (a school); on a person word
 * it makes that person female (كَاتِب → كَاتِبَة, عَالِم → عَالِمَة). The learner deduces مَكْتَبَة from مَكْتَب, spots its
 * ة, deduces مَدْرَسَة from مَكْتَبَة and finds its root, deduces كَاتِبَة, adds ة to عَالِم, hears عَالِم against عَالِمَة,
 * then a blind payoff, the phrase العَالِمَة مَعَ الكَاتِب (it introduces مَعَ) and the four new words by family.
 * Copy written for the 2026-12-13 brief, awaiting the owner's review (TASKS QA-55); tightened in the Chapter 3 sweep (QA-64).
 */
export const L3_2: LessonManifest = {
  id: "L3-2",
  steps: [
    // 1. Preview: tap-to-hear tiles; the words deduced later read "New word".
    {
      kind: "preview",
      words: ["madrasa", "maktaba", "katiba", "alima_f"],
      note: "No new {root} this time. One new letter, a quiet ending, shows up on some familiar words. Tap each word to hear it.",
    },
    // 2. Meet ة: one card, the isolated letter only.
    {
      kind: "teach_letter",
      letters: ["ta_marbuta"],
      isolatedOnly: true,
      note: "Meet {tamarbuta} ({letter:ta_marbuta}), a quiet ending. Tap the letter to hear it.",
      cards: {
        ta_marbuta: "A small round loop with the two dots of {ta} on top. It only ever ends a word, and you say it as a soft a.",
      },
    },
    // 3. Deduction: مَكْتَب above مَكْتَبَة (the place pattern, plus ة); the new word stays ink until Check.
    {
      kind: "decode_word",
      wordId: "maktaba",
      compareWith: ["maktab"],
      plainUntilCheck: true,
      compareGloss: { maktab: "Office" },
      choices: ["A writer", "A library", "He wrote"],
      answer: "A library",
      fixedOrder: true,
      note: "What does {word:maktaba} mean? It is {wordref:maktab} with {tamarbuta} added to the end.",
      hint: "Start from {wordref:maktab}, a place where writing happens. With {tamarbuta} on the end it is still a place on {root:ktb}: a place full of books.",
      onCorrect: "{wordref:maktaba} is a library: a place full of books, with {tamarbuta} at the end of the word.",
    },
    // 4. Spot ة at the end of مَكْتَبَة (tiles in their joined shapes).
    {
      kind: "letter_spot",
      wordId: "maktaba",
      letters: ["ta_marbuta"],
      joinedTiles: true,
      note: "Tap the {tamarbuta} inside {word:maktaba}.",
      hint: "Look at the far left end of the word for the small loop with two dots on top.",
      onCorrect: "{tamarbuta|Tāʼ marbūṭa} ends {wordref:maktaba} as a small loop, joined to the {ba} before it.",
    },
    // 5. Deduction: مَكْتَبَة above مَدْرَسَة (place pattern + ة, new root); the new word stays ink until Check.
    {
      kind: "decode_word",
      wordId: "madrasa",
      compareWith: ["maktaba"],
      plainUntilCheck: true,
      choices: ["A learner", "A lesson", "A school"],
      answer: "A school",
      fixedOrder: true,
      note: "What does {word:madrasa} mean? Compare {wordref:maktaba}: same place {pattern}, same ending, now on {root:drs}.",
      hint: "Look for {cluster:madrasa:0} at the front of the word and {tamarbuta} at the end of it, wrapped around {root:drs}: a place for studying.",
      onCorrect: "{wordref:madrasa} is the place where studying happens: a school.",
    },
    // 6. Root spotter on مَدْرَسَة: مَـ and ة are pattern (green), د ر س the root (gold).
    {
      kind: "root_spot",
      wordId: "madrasa",
      note: "Tap the three {root} letters inside {word:madrasa}.",
      hint: "Skip {cluster:madrasa:0} at the front and {tamarbuta} at the end of the word: both belong to the place {pattern}, not the {root}.",
      onCorrect: "The {pattern} wraps around {root:drs}: {cluster:madrasa:0} in front and {tamarbuta} at the end of the word.",
    },
    // 7. Deduction: كَاتِب above كَاتِبَة (the person pattern, plus ة); the new word stays ink until Check.
    {
      kind: "decode_word",
      wordId: "katiba",
      compareWith: ["katib"],
      plainUntilCheck: true,
      choices: ["A school", "A writer (female)", "A library"],
      answer: "A writer (female)",
      fixedOrder: true,
      note: "What does {word:katiba} mean? Start from {wordref:katib}, a writer, and add {tamarbuta} to the end.",
      hint: "The person {pattern} is still there: a long ā, then a short i. {tamarbuta} on the end of a person word makes that person female.",
      onCorrect: "{wordref:katiba} is a female writer: on a person word, {tamarbuta} makes that person female.",
    },
    // 8. Analogy Mirror: place ة at the end of عَالِم to make عَالِمَة (silent Check; tap to hear it).
    {
      kind: "analogy_mirror",
      from: "alim",
      wordId: "alima_f",
      insert: "ta_marbuta",
      tapToPlayOnly: true,
      note: "Turn {wordref:alim} into a female scholar by adding one letter.",
      hint: "{tamarbuta|Tāʼ marbūṭa} only ever goes at the end of a word, after its last letter.",
      onCorrect: "{tamarbuta|Tāʼ marbūṭa} at the end of the word turns {wordref:alim} into {wordref:alima_f}, a female scholar.",
    },
    // 9. Sound and sight: عَالِم against عَالِمَة, the quiet a at the end (Arabic only until Check).
    {
      kind: "vowel_contrast",
      wordId: "alima_f",
      options: ["alim", "alima_f"],
      fixedOrder: true,
      tapToPlayOnly: true,
      note: "Which word did you hear? Listen to the very end.",
      hint: "Listen for a soft a at the end of the word: that is {tamarbuta}, as in {wordref:alima_f}. {wordref:alim} stops on the m.",
      onCorrect: "That soft a at the end of {wordref:alima_f} is {tamarbuta}.",
    },
    // 10. Blind payoff: the four new words against their Chapter 1 and 2 partners without ة.
    {
      kind: "payoff",
      words: ["madrasa", "maktaba", "katiba", "alima_f"],
      foils: ["maktab", "katib"],
      tapToPlayOnly: true,
      note: "Which word did you hear?",
      roundHints: {
        madrasa: "Listen for ma- at the start and a soft a at the end of the word: madrasa.",
        maktaba: "Listen for maktab with a soft a added to the end of the word: maktaba.",
        katiba: "Listen for the long ā after the k and a soft a at the end of the word: kātiba.",
        alima_f: "Listen for the deep throat sound at the start and a soft a at the end of the word: ʿālima.",
      },
      onCorrect: "Nice ear!",
    },
    // 11. Phrase payoff: العَالِمَة مَعَ الكَاتِب. It introduces مَعَ, which the L3-P story reads.
    {
      kind: "phrase_read",
      wordId: "alima_f",
      introduces: { glue: ["maa"] },
      note: "Meet one new glue word: {maa} means 'with'. Tap any word or hear the whole phrase, then check the English.",
    },
    // 12. Wrap-up: the four new words by family (one root-to-family stack).
    {
      kind: "family_compare",
      families: [
        { rootId: "drs", wordIds: ["madrasa"] },
        { rootId: "ktb", wordIds: ["maktaba", "katiba"] },
        { rootId: "alm", wordIds: ["alima_f"] },
      ],
      stack: {
        subtitle: {
          drs: "Studying · Learning",
          ktb: "Writing · Written things",
          alm: "Knowing · Knowledge",
        },
        rows: {
          madrasa: { role: "Place pattern", gloss: "A school" },
          maktaba: { role: "Place pattern", gloss: "A library" },
          katiba: { role: "Person", gloss: "A writer (female)" },
          alima_f: { role: "Person", gloss: "A scholar (female)" },
        },
      },
      note: "{tamarbuta|Tāʼ marbūṭa} ends some place words, like {wordref:madrasa}, and makes a person word female, like {wordref:katiba}. Next up, one new letter and a {root} about sitting.",
    },
  ],
};
