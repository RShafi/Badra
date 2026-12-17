import type { LessonManifest } from "./types";

/**
 * Lesson 3-5: no new letters. The root خ-ر-ج (leaving) pairs خ and ج in one word, and the glue word مِنْ (from) joins
 * the path, with its light a link before الـ (مِنَ). The learner hears خَرَجَ, خَارِج and مَخْرَج, spots خ and ج inside
 * خَرَجَ, spells it by ear, deduces خَارِج (outside: the same pattern as جَالِس and دَاخِل, a state) and places its ا,
 * deduces مَخْرَج (place, the partner of مَدْخَل) and finds its root, then a blind payoff against د-خ-ل, a comprehension
 * check on the phrase خَرَجَ الدَّارِس مِنْ مَخْرَج المَكْتَبَة (it introduces مِنْ; مِنَ before الـ lives in the مِنْ / مِنَ
 * glossary card) and the خ-ر-ج family (Action / State / Place).
 * Copy written for the 2026-12-13 brief (TASKS QA-55), tightened in the Chapter 3 sweep (QA-64), rewritten from
 * the owner's L3-5 audit (2026-12-16) and reshaped by the owner's phrase-check brief the same day (the second phrase
 * step, خَرَجَ الدَّارِس مِنَ المَكْتَبَة, was cut; its clip and the مِنَ card stay).
 */
export const L3_5: LessonManifest = {
  id: "L3-5",
  steps: [
    // 1. Preview: tap-to-hear tiles; all three words show a quiet `?` badge (meanings worked out next). It names the new root.
    {
      kind: "preview",
      words: ["kharaja", "kharij", "makhraj"],
      introducesRoot: "khrj",
      allNew: true,
      mystery: true,
      note: "Tap each word to hear the {root:khrj} family. You'll work out what all three mean next.",
    },
    // 2. Spot خ and ج inside خَرَجَ: the same shape, dots on opposite sides (no popover: خَرَجَ is spelled next).
    {
      kind: "letter_spot",
      wordId: "kharaja",
      letters: ["kha", "jim"],
      joinedTiles: true,
      note: "Tap {kha} and {jim} in {word:kharaja}.",
      hint: "Look for the dot above {kha} and the dot below {jim}.",
      onCorrect: "{wordref:kharaja} starts with {kha} on the right and ends with {jim} on the left.",
    },
    // 3. Build خَرَجَ by ear from its bare letters: sound + meaning only, the spelling shows after the last tile.
    {
      kind: "word_build",
      wordId: "kharaja",
      tiles: "letters",
      hideTarget: true,
      meaning: "He left",
      note: "Listen, then fill the slots from right to left.",
      hint: "Start with {kha}, then {ra}, then {jim}.",
      onCorrect: "The {root} {root:khrj} means leaving.",
    },
    // 4. Deduction: دَاخِل and جَالِس above خَارِج (the same pattern, a state); the new word stays ink until Check.
    {
      kind: "decode_word",
      wordId: "kharij",
      compareWith: ["dakhil", "jalis"],
      plainUntilCheck: true,
      choices: ["An exit", "Outside", "He left"],
      answer: "Outside",
      fixedOrder: true,
      note: "What does {word:kharij} mean?",
      hint: "{wordref:dakhil} means inside. Look for its opposite.",
      onCorrect: "{wordref:kharij} means outside, the opposite of {wordref:dakhil}.",
    },
    // 5. Analogy Mirror: place the ا in خَرَجَ to make خَارِج (silent Check; tap to hear it). The right-answer line
    //    names both changes: the ا's long ā and the kasra (short i) the ر takes.
    {
      kind: "analogy_mirror",
      from: "kharaja",
      wordId: "kharij",
      insert: "alif",
      tapToPlayOnly: true,
      note: "Tap the gap where {letter:alif} belongs to make the word for outside.",
      hint: "Tap the gap immediately after {kha}.",
      onCorrect: "{alif|Alif} makes the long ā, and {ra} takes a {kasra} in {wordref:kharij}.",
    },
    // 6. Deduction: مَدْخَل and مَجْلِس above مَخْرَج (place pattern); the new word stays ink until Check.
    {
      kind: "decode_word",
      wordId: "makhraj",
      compareWith: ["madkhal", "majlis"],
      plainUntilCheck: true,
      choices: ["Outside", "He left", "An exit"],
      answer: "An exit",
      fixedOrder: true,
      note: "What does {word:makhraj} mean?",
      hint: "Like {wordref:madkhal} and {wordref:majlis}, {wordref:makhraj} starts with {cluster:makhraj:0} because it names a place.",
      onCorrect: "{wordref:makhraj} means an exit. {wordref:madkhal} means an entrance.",
    },
    // 7. Root spotter on مَخْرَج: مَـ pattern (green), خ ر ج the root (gold).
    {
      kind: "root_spot",
      wordId: "makhraj",
      note: "Tap the three {root} letters inside {word:makhraj}.",
      hint: "Skip {cluster:makhraj:0}. It marks the place {pattern}.",
      onCorrect: "The three {root} letters are {root:khrj}.",
    },
    // 8. Blind payoff: the خ-ر-ج words against their د-خ-ل partners (the FSRS signal for all three).
    {
      kind: "payoff",
      words: ["kharaja", "kharij", "makhraj"],
      foils: ["dakhala", "dakhil", "madkhal"],
      tapToPlayOnly: true,
      note: "Which word did you hear?",
      roundHints: {
        kharaja: "Listen for kh at the start of kha-ra-ja.",
        kharij: "Listen for the long ā right after the kh: khārij.",
        makhraj: "Listen for makh- in makh-raj, compared with mad- in mad-khal.",
      },
      onCorrect: "Got it.",
    },
    // 9. Phrase check: خَرَجَ الدَّارِس مِنْ مَخْرَج المَكْتَبَة. It introduces مِنْ; no English before Check. The tested words
    //    (خَرَجَ, مَخْرَج) only play; the older ones (الدَّارِس, مِنْ, المَكْتَبَة) play and open their popover. Choices fill the
    //    blanks of the English template; "Hear phrase" plays the whole recording, every tile its own word.
    {
      kind: "phrase_read",
      wordId: "makhraj",
      introduces: { glue: ["min"] },
      wholeClip: true,
      lockedWordIndices: [0, 3],
      prompt: "Complete the translation.",
      note: "New word: {min} means from. Tap older words to peek.",
      blankTemplate: "The learner _____ through the library _____.",
      choices: ["left · exit", "entered · entrance", "sat · lounge"],
      answer: "left · exit",
      hint: "Check {wordref:kharaja} and {wordref:makhraj}. Both use the {root:khrj} {root} for leaving.",
      onCorrect: "{wordref:kharaja} {definiteref:daris} {min} {wordref:makhraj} {definiteref:maktaba} means: the learner left through the library exit.",
    },
    // 10. Wrap-up: the خ-ر-ج family as a root-to-family stack (Action / State / Place, like L3-4's د-خ-ل).
    {
      kind: "family_compare",
      families: [{ rootId: "khrj", wordIds: ["kharaja", "kharij", "makhraj"] }],
      stack: {
        subtitle: "Leaving · Outside",
        rows: {
          kharaja: { role: "Action", gloss: "He left" },
          kharij: { role: "State", gloss: "Outside" },
          makhraj: { role: "Place", gloss: "An exit" },
        },
      },
      note: "You can now read all four new {root|roots} from Chapter 3. Next, read a short story set in a library.",
    },
  ],
};
