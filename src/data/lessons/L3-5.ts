import type { LessonManifest } from "./types";

/**
 * Lesson 3-5: no new letters. The root خ-ر-ج (leaving) pairs خ and ج in one word, and the glue word مِنْ (from) joins
 * the path, with its light a link before الـ (مِنَ). The learner hears خَرَجَ, خَارِج and مَخْرَج, spots خ and ج inside
 * خَرَجَ, spells it by ear, deduces خَارِج (person) and places its ا, deduces مَخْرَج (place, the partner of مَدْخَل) and
 * finds its root, then a blind payoff against د-خ-ل, the phrase خَرَجَ الدَّارِس مِنْ مَخْرَج المَكْتَبَة (it introduces
 * مِنْ), the phrase خَرَجَ الدَّارِس مِنَ المَكْتَبَة مَعَ العَالِمَة (مِنَ before الـ) and the خ-ر-ج family.
 * Copy written for the 2026-12-13 brief, awaiting the owner's review (TASKS QA-55); tightened in the Chapter 3 sweep (QA-64):
 * the خَارِج analogy names both changes (the ا's long ā and the kasra under ر), as L3-1's does.
 */
export const L3_5: LessonManifest = {
  id: "L3-5",
  steps: [
    // 1. Preview: tap-to-hear tiles; خَارِج and مَخْرَج read "New word" (deduced later). It names the new root.
    {
      kind: "preview",
      words: ["kharaja", "kharij", "makhraj"],
      introducesRoot: "khrj",
      note: "No new letters this time. Your last new {root} in Chapter 3 is {root:khrj}, built around leaving and being outside. Tap each word to hear it.",
    },
    // 2. Spot خ and ج inside خَرَجَ: the same shape, dots on opposite sides (no popover: خَرَجَ is spelled next).
    {
      kind: "letter_spot",
      wordId: "kharaja",
      letters: ["kha", "jim"],
      joinedTiles: true,
      note: "Tap {kha} and {jim} inside {word:kharaja}. This {root} puts both in one word.",
      hint: "Both share the {hha} shape. {kha} has its dot on top and starts the word; {jim} has its dot underneath and ends it.",
      onCorrect: "In {wordref:kharaja}, {kha} starts on the right and {jim} ends on the left: one shape, with the dot on opposite sides.",
    },
    // 3. Build خَرَجَ by ear from its bare letters: sound + meaning only, the spelling shows after the last tile.
    {
      kind: "word_build",
      wordId: "kharaja",
      tiles: "letters",
      hideTarget: true,
      meaning: "He left",
      note: "Listen, then fill the slots from right to left.",
      hint: "Start on the right with rough {kha}, then {ra}, and finish on the left with {jim}.",
      onCorrect: "Together, {kha}, {ra} and {jim} carry the core idea of leaving in {wordref:kharaja}.",
    },
    // 4. Deduction: دَاخِل and جَالِس above خَارِج (person pattern, new root); the new word stays ink until Check.
    {
      kind: "decode_word",
      wordId: "kharij",
      compareWith: ["dakhil", "jalis"],
      plainUntilCheck: true,
      choices: ["An exit", "Outside", "He left"],
      answer: "Outside",
      fixedOrder: true,
      note: "What does {word:kharij} mean? Compare {wordref:dakhil} and {wordref:jalis}: same {pattern}, new {root}.",
      hint: "Look at the {alif} right after the first {root} letter. {wordref:dakhil} is the one who has gone in; this word is its opposite.",
      onCorrect: "{wordref:kharij} names the one who has gone out, so it means outside: the opposite of {wordref:dakhil}.",
    },
    // 5. Analogy Mirror: place the ا in خَرَجَ to make خَارِج (silent Check; tap to hear it). The copy names both
    //    changes: the ا's long ā and the kasra (short i) the ر takes.
    {
      kind: "analogy_mirror",
      from: "kharaja",
      wordId: "kharij",
      insert: "alif",
      tapToPlayOnly: true,
      note: "Place one letter to turn {wordref:kharaja} into outside. The new letter makes a long ā, and {ra} takes a {kasra}, a short i.",
      hint: "Drop {alif} right after {kha}: that makes the long ā, and the {kasra} under {ra} gives the short i, khā-rij.",
      onCorrect: "{alif|Alif} after {kha} makes the long ā and the {kasra} under {ra} makes the short i, so the action {wordref:kharaja} becomes {wordref:kharij}.",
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
      note: "What does {word:makhraj} mean? Compare {wordref:madkhal} and {wordref:majlis}.",
      hint: "Look at the {cluster:makhraj:0} at the front. Just like {wordref:madkhal}, it points to a place: here, the place where you leave.",
      onCorrect: "{wordref:makhraj} is the place you go out through: an exit, the partner of {wordref:madkhal}.",
    },
    // 7. Root spotter on مَخْرَج: مَـ pattern (green), خ ر ج the root (gold).
    {
      kind: "root_spot",
      wordId: "makhraj",
      note: "Tap the three {root} letters inside {word:makhraj}.",
      hint: "Skip {cluster:makhraj:0} at the front: it belongs to the place {pattern}, not the {root}.",
      onCorrect: "The place {pattern} starts with {cluster:makhraj:0}, and {root:khrj} follows right after it.",
    },
    // 8. Blind payoff: the خ-ر-ج words against their د-خ-ل partners (the FSRS signal for all three).
    {
      kind: "payoff",
      words: ["kharaja", "kharij", "makhraj"],
      foils: ["dakhala", "dakhil", "madkhal"],
      tapToPlayOnly: true,
      note: "Which word did you hear?",
      roundHints: {
        kharaja: "Listen for the rough kh at the start and three quick short a sounds: kharaja.",
        kharij: "Listen for the long ā right after the kh: khārij.",
        makhraj: "Listen for ma- at the start, then the rough kh: makhraj.",
      },
      onCorrect: "Nice ear!",
    },
    // 9. Phrase payoff: خَرَجَ الدَّارِس مِنْ مَخْرَج المَكْتَبَة. It introduces مِنْ.
    {
      kind: "phrase_read",
      wordId: "makhraj",
      introduces: { glue: ["min"] },
      note: "Meet one new glue word: {min} means 'from'. Tap any word or hear the whole phrase, then check the English.",
    },
    // 10. A second phrase: before الـ, مِنْ links into the next word with a light a (مِنَ).
    {
      kind: "phrase_read",
      wordId: "kharaja",
      note: "Before {al}, {min} picks up a light a and becomes {glue:min:1}, so it links smoothly into the next word. Tap any word or hear the whole phrase.",
    },
    // 11. Wrap-up: the خ-ر-ج family as a root-to-family stack.
    {
      kind: "family_compare",
      families: [{ rootId: "khrj", wordIds: ["kharaja", "kharij", "makhraj"] }],
      stack: {
        subtitle: "Leaving · Outside",
        rows: {
          kharaja: { role: "Action", gloss: "He left" },
          kharij: { role: "Person", gloss: "Leaving / outside" },
          makhraj: { role: "Place pattern", gloss: "An exit" },
        },
      },
      note: "You just grew the {root:khrj} family and finished every new {root} in Chapter 3. Next up, a short morning at the library that uses everything you know.",
    },
  ],
};
