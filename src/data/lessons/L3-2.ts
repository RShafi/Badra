import type { LessonManifest } from "./types";

/**
 * Lesson 3-2: one new letter, ة (tāʼ marbūṭa), a quiet a at the very end of a word, and the glue word مَعَ. No new
 * root: ة turns مَكْتَب into مَكْتَبَة (a library) and gives د-ر-س its place word, مَدْرَسَة (a school); on a person word
 * it makes that person female (كَاتِب → كَاتِبَة, عَالِم → عَالِمَة). The learner deduces مَكْتَبَة from مَكْتَب, spots its
 * ة, deduces مَدْرَسَة from مَكْتَبَة and finds its root, deduces كَاتِبَة, adds ة to عَالِم, hears عَالِم against عَالِمَة,
 * then a blind payoff, the phrase العَالِمَة مَعَ الكَاتِب (it introduces مَعَ) and the four new words by family.
 * Copy written for the 2026-12-13 brief, tightened in the Chapter 3 sweep (QA-64) and revised after the owner's L3-2
 * review (QA-65): ة's card says what it does (a soft a; some words for places and for women) and shows its joined
 * end shape, deduction prompts leave the work to the comparison cards, and each wrong-answer hint gives one clue.
 * QA-66: every preview tile reads "New word", ة is an "-a" ending whose t stays silent (and the letter's own clip
 * plays that hidden t), and the right-answer lines vary.
 */
export const L3_2: LessonManifest = {
  id: "L3-2",
  steps: [
    // 1. Preview: tap-to-hear tiles, every one "New word" (no meaning before its step).
    {
      kind: "preview",
      words: ["madrasa", "maktaba", "katiba", "alima_f"],
      allNew: true,
      note: "Tap each word and listen for the same -a ending.",
    },
    // 2. Meet ة: one card, the letter on its own and its joined end shape ـة ("At the end of a word"), before any
    //    recognition drill. The letter's clip says its hidden t; مَكْتَبَة (tap-to-hear) shows the "-a" ending.
    {
      kind: "teach_letter",
      letters: ["ta_marbuta"],
      wordId: "maktaba",
      isolatedOnly: true,
      forms: { ta_marbuta: ["end"] },
      note: "Meet {tamarbuta} ({letter:ta_marbuta}). Tap it to hear its hidden t, then hear the -a ending in {word:maktaba}.",
      cards: {
        ta_marbuta: "This letter only sits at the end of a word. By itself, its \"t\" sound stays silent—you just hear an \"-a\" ending (as in {word:maktaba}, maktaba). Later, when another word attaches right after it, that hidden \"t\" comes back.",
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
      note: "What does {word:maktaba} mean? Compare the two words.",
      hint: "Only the ending is new: the rest is still {wordref:maktab}.",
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
      note: "What does {word:madrasa} mean? Compare the two words.",
      hint: "Look at what the two words share at the front and the end.",
      onCorrect: "{wordref:madrasa} is the place where studying happens: a school.",
    },
    // 6. Root spotter on مَدْرَسَة: مَـ and ة are pattern (green), د ر س the root (gold).
    {
      kind: "root_spot",
      wordId: "madrasa",
      note: "Tap the three {root} letters inside {word:madrasa}.",
      hint: "Skip the first {cluster:madrasa:0} and the final {letter:ta_marbuta}.",
      onCorrect: "The first letter, {cluster:madrasa:0}, and the last, {letter:ta_marbuta}, belong to the place {pattern}. {root:drs} sits between them.",
    },
    // 7. Deduction: كَاتِب above كَاتِبَة (the person pattern, plus ة); the new word stays ink until Check.
    {
      kind: "decode_word",
      wordId: "katiba",
      compareWith: ["katib"],
      plainUntilCheck: true,
      choices: ["A school", "A female writer", "A library"],
      answer: "A female writer",
      fixedOrder: true,
      note: "What does {word:katiba} mean? Compare the two words.",
      hint: "Look at what {tamarbuta} adds to {wordref:katib}.",
      onCorrect: "Here, adding {tamarbuta} tells us the writer is a woman.",
    },
    // 8. Analogy Mirror: place ة at the end of عَالِم to make عَالِمَة (silent Check; tap to hear it). One action line
    //    (QA-66); the right-answer line names the fatha the م takes (the row already shows مَ).
    {
      kind: "analogy_mirror",
      from: "alim",
      wordId: "alima_f",
      insert: "ta_marbuta",
      tapToPlayOnly: true,
      note: "Place one letter to make the word for a female scholar.",
      hint: "Try the gap on the far left.",
      onCorrect: "With {tamarbuta} on the end and a {fatha} on {mim}, {wordref:alim} becomes {wordref:alima_f}, a female scholar.",
    },
    // 9. Sound and sight: عَالِم against عَالِمَة, the quiet a at the end (Arabic only until Check).
    {
      kind: "vowel_contrast",
      wordId: "alima_f",
      options: ["alim", "alima_f"],
      fixedOrder: true,
      tapToPlayOnly: true,
      note: "Which word did you hear? Listen to the very end.",
      hint: "Listen for the extra a after the m.",
      onCorrect: "That -a ending on {wordref:alima_f} is {tamarbuta}.",
    },
    // 10. Blind payoff: the four new words against their Chapter 1 and 2 partners without ة.
    {
      kind: "payoff",
      words: ["madrasa", "maktaba", "katiba", "alima_f"],
      foils: ["maktab", "katib"],
      tapToPlayOnly: true,
      note: "Which word did you hear?",
      roundHints: {
        madrasa: "Listen for the dr in madrasa.",
        maktaba: "Listen for maktab with an -a ending: maktaba.",
        katiba: "Listen for the long ā after the k and an -a ending: kātiba.",
        alima_f: "Listen for the deep throat sound at the start and an -a ending: ʿālima.",
      },
      onCorrect: "Got it.",
    },
    // 11. Phrase payoff: العَالِمَة مَعَ الكَاتِب. It introduces مَعَ, which the L3-P story reads.
    {
      kind: "phrase_read",
      wordId: "alima_f",
      introduces: { glue: ["maa"] },
      // Active check: العَالِمَة (0) only plays before Check; مَعَ and الكَاتِب open their popovers.
      wholeClip: true,
      lockedWordIndices: [0],
      prompt: "Complete the translation.",
      note: "New word: {maa} means with. Tap older words to peek.",
      blankTemplate: "The _____ is with the writer.",
      choices: ["scholar", "learner", "guardian"],
      answer: "scholar",
      hint: "The first word comes from the {root:alm} {root}.",
      onCorrect: "{definiteref:alima_f} {maa} {definiteref:katib} means: the scholar is with the writer.",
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
          katiba: { role: "Person", gloss: "A female writer" },
          alima_f: { role: "Person", gloss: "A female scholar" },
        },
      },
      note: "You've seen {letter:ta_marbuta} in words for places and people. Tap each word to review.",
    },
  ],
};
