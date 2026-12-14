import type { LessonManifest } from "./types";

/**
 * Lesson 3-4: one new letter, خ, the last of the ح family (ح no dot, ج one dot below, خ one dot above), and the root
 * د-خ-ل (entering). The learner hears دَخَلَ, دَاخِل and مَدْخَل, meets خ (a physical cue anchored to ح, and the حَال / خَال
 * ear-contrast strip) with the three-letter dot family under it, spots خ
 * inside دَخَلَ, places its dot, spells دَخَلَ by ear, deduces دَاخِل (person) and hears it against دَخَلَ, deduces مَدْخَل
 * (place) and finds its root, then a blind payoff, the phrase الدَّارِس فِي مَدْخَل المَكْتَبَة and the د-خ-ل family.
 * Copy written for the 2026-12-13 brief, awaiting the owner's review (TASKS QA-55); tightened in the Chapter 3 sweep (QA-64).
 */
export const L3_4: LessonManifest = {
  id: "L3-4",
  steps: [
    // 1. Preview: tap-to-hear tiles; دَاخِل and مَدْخَل read "New word" (deduced later). It names the new root.
    {
      kind: "preview",
      words: ["dakhala", "dakhil", "madkhal"],
      introducesRoot: "dkhl",
      note: "Time for a new {root}: {root:dkhl}, built around entering and being inside. Tap each word to hear it.",
    },
    // 2. Meet خ: its card, with the ح / ج / خ dot family (one shape, three dot choices) under it, and the full-width
    // حَال / خَال "Hear the difference" strip (owner-supplied pair, QA-56).
    {
      kind: "teach_letter",
      letters: ["kha"],
      contrast: "kha",
      dots: "hah",
      isolatedOnly: true,
      note: "Meet {kha} ({letter:kha}), the last letter of the {hha} family. Tap the letter to hear it.",
      cards: {
        kha: "Start from {hha}, then lift the back of your tongue so the air scrapes through, like gently clearing your throat: a rough kh. Same shape as {hha}, with one dot on top.",
      },
    },
    // 3. Spot the middle ـخـ in دَخَلَ (no popover before Check: دَخَلَ is spelled by ear next).
    {
      kind: "letter_spot",
      wordId: "dakhala",
      letters: ["kha"],
      joinedTiles: true,
      note: "Tap the {kha} inside {word:dakhala}.",
      hint: "Look in the middle of the word for the {hha} shape with one dot on top.",
      onCorrect: "In {wordref:dakhala}, {kha} sits in the middle, joined to the {lam} after it, with its dot on top.",
    },
    // 4. Place خ's dot: one dot above (ح has none, ج one below).
    {
      kind: "dot_place",
      wordId: "dakhala",
      letter: "kha",
      note: "Where does the dot go on {kha}?",
      hint: "{hha} has no dot and {jim} has one dot underneath. {kha} is the one with its dot on top.",
      onCorrect: "One dot on top makes {kha}.",
    },
    // 5. Build دَخَلَ by ear from its bare letters: sound + meaning only, the spelling shows after the last tile.
    {
      kind: "word_build",
      wordId: "dakhala",
      tiles: "letters",
      hideTarget: true,
      meaning: "He entered",
      note: "Listen, then fill the slots from right to left.",
      hint: "Start on the right with {dal}, then rough {kha}, and finish on the left with {lam}.",
      onCorrect: "Together, {dal}, {kha} and {lam} carry the core idea of entering in {wordref:dakhala}.",
    },
    // 6. Deduction: دَارِس and جَالِس above دَاخِل (person pattern, new root); the new word stays ink until Check.
    {
      kind: "decode_word",
      wordId: "dakhil",
      compareWith: ["daris", "jalis"],
      plainUntilCheck: true,
      choices: ["An entrance", "Inside", "He entered"],
      answer: "Inside",
      fixedOrder: true,
      note: "What does {word:dakhil} mean? Compare {wordref:daris} and {wordref:jalis}: same {pattern}, new {root}.",
      hint: "Look at the {alif} right after the first {root} letter: that {pattern} names the one doing the action. Someone who has entered is inside.",
      onCorrect: "{wordref:dakhil} names the one who has gone in.",
      // QA-55 lightbulb: why a Person-pattern word answers "inside" (shown after Check, right or wrong).
      reveal: "Arabic uses this person {pattern} word for inside, too: the one who has gone in is inside.",
    },
    // 7. Sound and sight: دَخَلَ against دَاخِل (the long ā), Arabic only until Check.
    {
      kind: "vowel_contrast",
      wordId: "dakhil",
      options: ["dakhala", "dakhil"],
      fixedOrder: true,
      tapToPlayOnly: true,
      note: "Which word did you hear? Listen to the first vowel.",
      hint: "Listen for the stretched ā right after {dal} in {wordref:dakhil} versus the quick a in {wordref:dakhala}.",
      onCorrect: "The stretched ā after {dal} comes from {alif}: that was {wordref:dakhil}.",
    },
    // 8. Deduction: مَكْتَب and مَجْلِس above مَدْخَل (place pattern); the new word stays ink until Check.
    {
      kind: "decode_word",
      wordId: "madkhal",
      compareWith: ["maktab", "majlis"],
      plainUntilCheck: true,
      compareGloss: { maktab: "Office" },
      choices: ["Inside", "He entered", "An entrance"],
      answer: "An entrance",
      fixedOrder: true,
      note: "What does {word:madkhal} mean? Compare {wordref:maktab} and {wordref:majlis}.",
      hint: "Look at the {cluster:madkhal:0} at the front. Just like {wordref:maktab} and {wordref:majlis}, it points to a place: here, the place where you go in.",
      onCorrect: "{wordref:madkhal} is the place you go in through: an entrance.",
    },
    // 9. Root spotter on مَدْخَل: مَـ pattern (green), د خ ل the root (gold).
    {
      kind: "root_spot",
      wordId: "madkhal",
      note: "Tap the three {root} letters inside {word:madkhal}.",
      hint: "Skip {cluster:madkhal:0} at the front: it belongs to the place {pattern}, not the {root}.",
      onCorrect: "The place {pattern} starts with {cluster:madkhal:0}, and {root:dkhl} follows right after it.",
    },
    // 10. Blind payoff: the د-خ-ل words against ج-ل-س and د-ر-س foils (the FSRS signal for all three).
    {
      kind: "payoff",
      words: ["dakhala", "dakhil", "madkhal"],
      foils: ["jalasa", "daris", "majlis"],
      tapToPlayOnly: true,
      note: "Which word did you hear?",
      roundHints: {
        dakhala: "Listen for three quick short a sounds with the rough kh in the middle: dakhala.",
        dakhil: "Listen for the long ā right after the d: dākhil.",
        madkhal: "Listen for ma- at the start, then d and the rough kh: madkhal.",
      },
      onCorrect: "Nice ear!",
    },
    // 11. Phrase payoff: الدَّارِس فِي مَدْخَل المَكْتَبَة (every word has its own clip).
    {
      kind: "phrase_read",
      wordId: "madkhal",
      note: "Read this phrase from right to left. Tap any word or hear the whole phrase, then check the English.",
    },
    // 12. Wrap-up: the د-خ-ل family as a root-to-family stack.
    {
      kind: "family_compare",
      families: [{ rootId: "dkhl", wordIds: ["dakhala", "dakhil", "madkhal"] }],
      stack: {
        subtitle: "Entering · Inside",
        rows: {
          dakhala: { role: "Action", gloss: "He entered" },
          dakhil: { role: "Person", gloss: "Entering / inside" },
          madkhal: { role: "Place pattern", gloss: "An entrance" },
        },
      },
      note: "You just grew the {root:dkhl} family and met all three letters of the {hha} family. Next up, a {root} that puts {kha} and {jim} in one word.",
    },
  ],
};
