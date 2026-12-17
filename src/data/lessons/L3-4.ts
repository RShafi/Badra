import type { LessonManifest } from "./types";

/**
 * Lesson 3-4: one new letter, خ, the last of the ح family (ح no dot, ج one dot below, خ one dot above), and the root
 * د-خ-ل (entering). The learner hears دَخَلَ, دَاخِل and مَدْخَل, meets خ (a physical cue anchored to ح, and the حَال / خَال
 * ear-contrast strip) with the three-letter dot family under it, spots خ
 * inside دَخَلَ, places its dot, spells دَخَلَ by ear, meets دَاخِل (inside, the same pattern as جَالِس) and hears it against دَخَلَ, deduces مَدْخَل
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
      note: "Tap {letter:kha} to hear {kha}.",
      cards: {
        kha: "Start to say k, but leave a tiny gap at the back of your tongue. Breathe out through it.",
      },
    },
    // 3. Spot خ in دَخَلَ: د leaves a gap, so خ takes its start shape and joins the ل (no popover before Check: دَخَلَ
    //    is spelled by ear next).
    {
      kind: "letter_spot",
      wordId: "dakhala",
      letters: ["kha"],
      joinedTiles: true,
      note: "Tap {kha} in {word:dakhala}.",
      hint: "Look in the middle of the word for the {hha} shape with one dot on top.",
      onCorrect: "{dal|Dāl} leaves a gap, so {kha} uses its starting shape and joins the {lam} after it.",
    },
    // 4. Place خ's dot: one dot above (ح has none, ج one below).
    {
      kind: "dot_place",
      wordId: "dakhala",
      letter: "kha",
      note: "Where does the dot go on {kha}?",
      hint: "{kha|Khāʼ} has one dot above.",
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
    // 6. دَاخِل taught directly as "inside", next to جَالِس (same pattern, root letters gold, pattern ا green, a speaker
    //    on each card, tap to hear). No eyebrow: the heading says what to tap. Step 7 (sound contrast) and Step 10
    //    (payoff) are its checks.
    {
      kind: "pattern_intro",
      pattern: "faail",
      wordIds: ["jalis", "dakhil"],
      compare: true,
      prompt: "Tap both words to hear them.",
      note: "{wordref:dakhil} has the same {pattern} as {wordref:jalis}. Here, it means inside.",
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
      onCorrect: "The {alif} in {wordref:dakhil} makes the first vowel longer.",
    },
    // 8. Deduction: مَكْتَب and مَجْلِس above مَدْخَل (place pattern); the new word stays ink and reads "New word" until
    //    Check, then shows its colors and "An entrance".
    {
      kind: "decode_word",
      wordId: "madkhal",
      compareWith: ["maktab", "majlis"],
      plainUntilCheck: true,
      compareGloss: { maktab: "Office" },
      choices: ["Inside", "He entered", "An entrance"],
      answer: "An entrance",
      fixedOrder: true,
      note: "What does {word:madkhal} mean?",
      hint: "Like {wordref:maktab} and {wordref:majlis}, {wordref:madkhal} starts with {cluster:madkhal:0} because it names a place.",
      onCorrect: "{wordref:madkhal} means an entrance.",
    },
    // 9. Root spotter on مَدْخَل: مَـ pattern (green), د خ ل the root (gold).
    {
      kind: "root_spot",
      wordId: "madkhal",
      note: "Tap the three {root} letters inside {word:madkhal}.",
      hint: "Skip {cluster:madkhal:0}. It marks the place {pattern}.",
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
        dakhala: "Listen for the rough kh in the middle of da-kha-la.",
        dakhil: "Listen for the rough kh after dā in dā-khil.",
        madkhal: "Listen for ma- at the start, then d and the rough kh: madkhal.",
      },
      onCorrect: "Got it.",
    },
    // 11. Phrase payoff: الدَّارِس فِي مَدْخَل المَكْتَبَة, as an active check. مَدْخَل (2) only plays before Check; the
    //     other words open their popovers. The note keeps the pair rule (no grammar term) without naming the target.
    {
      kind: "phrase_read",
      wordId: "madkhal",
      wholeClip: true,
      lockedWordIndices: [2],
      prompt: "Complete the translation.",
      note: "In a two-word pair like this, {al} goes only on the second word. Tap older words to peek.",
      blankTemplate: "The learner is at the library _____.",
      choices: ["entrance", "lounge", "office"],
      answer: "entrance",
      hint: "The word before {definiteref:maktaba} uses the {root:dkhl} {root}.",
      onCorrect: "{definiteref:daris} {fi} {wordref:madkhal} {definiteref:maktaba} means: the learner is at the library entrance.",
    },
    // 12. Wrap-up: the د-خ-ل family as a root-to-family stack.
    {
      kind: "family_compare",
      families: [{ rootId: "dkhl", wordIds: ["dakhala", "dakhil", "madkhal"] }],
      stack: {
        subtitle: "Entering · Inside",
        rows: {
          dakhala: { role: "Action", gloss: "He entered" },
          dakhil: { role: "State", gloss: "Inside" },
          madkhal: { role: "Place", gloss: "An entrance" },
        },
      },
      note: "Next, you'll see {letter:kha} and {letter:jim} in one {root}.",
    },
  ],
};
