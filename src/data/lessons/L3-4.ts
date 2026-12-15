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
      note: "Tap each word to hear it. All three share the {root:dkhl} {root}.",
    },
    // 2. Meet خ: the ح · ج · خ family side by side, خ's card (its sound cue, where its dot goes and its joined Start /
    // Middle shapes, seen before Step 3 finds it inside دَخَلَ), and the full-width حَال / خَال "Hear the difference" strip
    // (owner-supplied pair, QA-56).
    {
      kind: "teach_letter",
      letters: ["kha"],
      contrast: "kha",
      dots: "hah",
      familyRow: true,
      isolatedOnly: true,
      forms: { kha: ["start", "middle"] },
      note: "Tap {letter:kha} to hear {kha}. It belongs to the same family as {letter:hha} and {letter:jim}.",
      cards: {
        kha: "A raspy “kh” made right where you say “k”. Leave a tiny gap at the back of your tongue and breathe steadily through.",
      },
    },
    // 3. Spot the middle ـخـ in دَخَلَ (no popover before Check: دَخَلَ is spelled by ear next).
    {
      kind: "letter_spot",
      wordId: "dakhala",
      letters: ["kha"],
      joinedTiles: true,
      note: "Tap {kha} in {word:dakhala}.",
      hint: "Look in the middle of the word for the {hha} shape with one dot on top.",
      onCorrect: "In {wordref:dakhala}, {kha} sits in the middle, joined to the {lam} after it, with its dot on top.",
    },
    // 4. Place خ's dot: one dot above (ح has none, ج one below).
    {
      kind: "dot_place",
      wordId: "dakhala",
      letter: "kha",
      note: "Where does the dot go on {kha}?",
      hint: "{jim|Jīm} has a dot below. {kha|Khāʼ} has a dot above.",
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
      hint: "Start on the right with {dal}, then {kha}, then {lam}.",
      onCorrect: "The {root} {root:dkhl} means going in.",
    },
    // 6. Deduction: دَارِس and جَالِس above دَاخِل (person pattern, new root); the new word stays ink until Check.
    {
      kind: "decode_word",
      wordId: "dakhil",
      compareWith: ["daris", "jalis"],
      plainUntilCheck: true,
      choices: ["An entrance", "Someone inside", "He entered"],
      answer: "Someone inside",
      fixedOrder: true,
      note: "What does {word:dakhil} mean?",
      hint: "Like {wordref:daris} and {wordref:jalis}, the {alif} after the first {root} letter marks the person {pattern}: someone doing the action.",
      onCorrect: "{wordref:dakhil} follows the person {pattern}: someone who is inside.",
      // QA-55 lightbulb: the person word is also how Arabic says inside (shown after Check, right or wrong).
      reveal: "In everyday Arabic, the same word also just means “inside.”",
    },
    // 7. Sound and sight: دَخَلَ against دَاخِل (the long ā), Arabic only until Check.
    {
      kind: "vowel_contrast",
      wordId: "dakhil",
      options: ["dakhala", "dakhil"],
      fixedOrder: true,
      tapToPlayOnly: true,
      note: "Which word did you hear? Listen to the first vowel.",
      hint: "Compare the long ā in {wordref:dakhil} with the short a in {wordref:dakhala}.",
      onCorrect: "The stretched ā after {dal} comes from {alif}: that was {wordref:dakhil}.",
    },
    // 8. Deduction: مَكْتَب and مَجْلِس above مَدْخَل (place pattern); the new word stays ink until Check.
    {
      kind: "decode_word",
      wordId: "madkhal",
      compareWith: ["maktab", "majlis"],
      plainUntilCheck: true,
      compareGloss: { maktab: "Office" },
      choices: ["Someone inside", "He entered", "An entrance"],
      answer: "An entrance",
      fixedOrder: true,
      note: "What does {word:madkhal} mean?",
      hint: "Look at the {cluster:madkhal:0} at the front. Just like {wordref:maktab} and {wordref:majlis}, it points to a place: here, the place where you go in.",
      onCorrect: "{wordref:madkhal} means an entrance.",
    },
    // 9. Root spotter on مَدْخَل: مَـ pattern (green), د خ ل the root (gold).
    {
      kind: "root_spot",
      wordId: "madkhal",
      note: "Tap the three {root} letters inside {word:madkhal}.",
      hint: "Skip the {cluster:madkhal:0} at the beginning. It marks the place {pattern}.",
      onCorrect: "The three {root} letters are {root:dkhl}.",
    },
    // 10. Blind payoff: the د-خ-ل words against ج-ل-س and د-ر-س foils (the FSRS signal for all three).
    {
      kind: "payoff",
      words: ["dakhala", "dakhil", "madkhal"],
      foils: ["jalasa", "daris", "majlis"],
      tapToPlayOnly: true,
      note: "Which word did you hear?",
      roundHints: {
        dakhala: "Listen for three quick beats, da-kha-la.",
        dakhil: "Listen for the rough kh after dā in dā-khil.",
        madkhal: "Listen for ma- at the start, then d and the rough kh: madkhal.",
      },
      onCorrect: "Got it.",
    },
    // 11. Phrase payoff: الدَّارِس فِي مَدْخَل المَكْتَبَة (every word has its own clip). The heading is the instruction; one
    //     compact line under it explains the bare noun before a definite one ("library entrance"), with no grammar term.
    {
      kind: "phrase_read",
      wordId: "madkhal",
      prompt: "Tap any word to hear it, right to left.",
      note: "Arabic puts entrance first in {wordref:madkhal} {definiteref:maktaba}. Only library gets {al}.",
    },
    // 12. Wrap-up: the د-خ-ل family as a root-to-family stack.
    {
      kind: "family_compare",
      families: [{ rootId: "dkhl", wordIds: ["dakhala", "dakhil", "madkhal"] }],
      stack: {
        subtitle: "Entering · Inside",
        rows: {
          dakhala: { role: "Action", gloss: "He entered" },
          dakhil: { role: "Person pattern", gloss: "Someone inside · also: inside" },
          madkhal: { role: "Place pattern", gloss: "An entrance" },
        },
      },
      note: "You can now read three words from {root:dkhl}. Next, you'll see {letter:kha} and {letter:jim} together in one {root}.",
    },
  ],
};
