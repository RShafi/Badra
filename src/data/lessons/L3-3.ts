import type { LessonManifest } from "./types";

/**
 * Lesson 3-3: one new letter, ج (the ح shape with one dot underneath), and the root ج-ل-س (sitting). The learner
 * hears جَلَسَ, جَالِس and مَجْلِس, meets ج, spots it inside جَلَسَ, spells جَلَسَ by ear, deduces جَالِس (person), hears
 * جَلَسَ against جَالِس, sees ج join the letter after it, deduces مَجْلِس (place; its second vowel is a short i, but
 * the ma- place pattern holds) and finds its root, then a blind payoff, the phrase جَلَسَ الدَّارِس وَ دَرَسَ الكِتَاب
 * (وَدَرَسَ joined, as the L3-P story writes it) and the ج-ل-س family. ج's dot family card waits for L3-4, so no
 * screen here shows خ (or names it). Copy written for the 2026-12-13 brief (TASKS QA-55), tightened in the Chapter 3
 * sweep (QA-64) and the QA-72 / QA-73 reviews: bare deduction prompts, the place pattern's kasra taught before Beat 8.
 */
export const L3_3: LessonManifest = {
  id: "L3-3",
  steps: [
    // 1. Preview: tap-to-hear tiles; جَالِس and مَجْلِس read "New word" (deduced later). It names the new root.
    {
      kind: "preview",
      words: ["jalasa", "jalis", "majlis"],
      introducesRoot: "jls",
      note: "Meet the {root:jls} {root}: sitting and gathering. Tap each word to hear it.",
    },
    // 2. Meet ج: one card, the isolated letter plus its start shape (its copy names it).
    {
      kind: "teach_letter",
      letters: ["jim"],
      isolatedOnly: true,
      forms: { jim: ["start", "middle"] },
      note: "Tap {letter:jim} to hear {jim}.",
      cards: {
        jim: "Sounds like the j in jam. It has the same shape as {hha}, with one dot underneath. At the start or middle of a word it drops its tail.",
      },
    },
    // 3. Spot the start-of-word جـ in جَلَسَ (no popover: جَلَسَ is spelled by ear next).
    {
      kind: "letter_spot",
      wordId: "jalasa",
      letters: ["jim"],
      joinedTiles: true,
      note: "Tap the {jim} inside {word:jalasa}.",
      hint: "Look on the right side of the word for the {hha} shape with one dot underneath.",
      onCorrect: "Look for the dot beneath {letter:jim} at the start of {wordref:jalasa}.",
    },
    // 4. Build جَلَسَ by ear from its bare letters: sound + meaning only, the spelling shows after the last tile.
    {
      kind: "word_build",
      wordId: "jalasa",
      tiles: "letters",
      hideTarget: true,
      meaning: "He sat",
      note: "Listen, then fill the slots from right to left.",
      hint: "Start on the right with {jim}, then {lam}, then {sin}.",
      onCorrect: "{wordref:jalasa} means he sat. Its {root} letters are {jim}, {lam} and {sin}.",
    },
    // 5. Deduction: كَاتِب and دَارِس above جَالِس (person pattern, new root); the new word stays ink until Check.
    {
      kind: "decode_word",
      wordId: "jalis",
      compareWith: ["katib", "daris"],
      plainUntilCheck: true,
      choices: ["A lounge", "Seated", "He sat"],
      answer: "Seated",
      fixedOrder: true,
      note: "What does {word:jalis} mean?",
      hint: "Compare {wordref:katib} and {wordref:daris}: the {alif} after the first {root} letter and the {kasra} under the second name the one doing the action.",
      onCorrect: "{wordref:jalis} means seated. The same {pattern} that names a person (writer, learner) also describes the state they're in.",
    },
    // 6. Sound and sight: جَلَسَ against جَالِس (the long ā), Arabic only until Check.
    {
      kind: "vowel_contrast",
      wordId: "jalis",
      options: ["jalasa", "jalis"],
      fixedOrder: true,
      tapToPlayOnly: true,
      note: "Which word did you hear? Listen to the first vowel.",
      hint: "Listen for the stretched ā right after {jim} in {wordref:jalis} versus the quick a in {wordref:jalasa}.",
      onCorrect: "The stretched ā after {jim} comes from {alif}: that was {wordref:jalis}, seated.",
    },
    // 7. Connect or break: ج joins the ا after it in جَالِس (only ا then leaves a gap).
    {
      kind: "connect_break",
      wordId: "jalis",
      position: 0,
      note: "Look at {wordref:jalis}. Does {jim} join the {alif} after it?",
      hint: "{letter:jim} joins {letter:alif}. The gap comes after {letter:alif}.",
      onCorrect: "{jim|Jīm} joins the {alif} after it, and then {alif} leaves its usual gap.",
    },
    // 8. Deduction: مَكْتَب and مَعْلَم above مَجْلِس (place pattern); the new word stays ink until Check. An ungraded intro
    //    first teaches that the place pattern can take a kasra on its second root letter (no mark ambush, QA-73).
    {
      kind: "decode_word",
      wordId: "majlis",
      compareWith: ["maktab", "malam"],
      plainUntilCheck: true,
      compareGloss: { maktab: "Office" },
      choices: ["Seated", "He sat", "A lounge"],
      answer: "A lounge",
      fixedOrder: true,
      note: "The place {pattern} usually puts a {fatha} on the second {root} letter, as in {wordref:maktab}. It can also take a {kasra} there instead, and the {pattern} stays the same.",
      prompt: "What does {word:majlis} mean?",
      hint: "Look at the {cluster:majlis:0} at the front. Just like {wordref:maktab} and {wordref:malam}, it marks a place: here, a sitting place.",
      onCorrect: "{wordref:majlis} is a lounge, literally a sitting place where people gather. The {kasra} under {lam} does not change the place {pattern}.",
    },
    // 9. Root spotter on مَجْلِس: مَـ pattern (green), ج ل س the root (gold).
    {
      kind: "root_spot",
      wordId: "majlis",
      note: "Tap the three {root} letters inside {word:majlis}.",
      hint: "Skip {cluster:majlis:0} at the front: it belongs to the place {pattern}, not the {root}.",
      onCorrect: "The place {pattern} starts with {cluster:majlis:0}, and {root:jls} follows right after it.",
    },
    // 10. Blind payoff: the ج-ل-س words against د-ر-س and Chapter 2 foils (the FSRS signal for all three).
    {
      kind: "payoff",
      words: ["jalasa", "jalis", "majlis"],
      foils: ["darasa", "daris", "malam"],
      tapToPlayOnly: true,
      note: "Which word did you hear?",
      roundHints: {
        jalasa: "Listen for three beats, ja-la-sa.",
        jalis: "Listen for the long ā after the j, as in {wordref:katib}: jā-lis.",
        majlis: "Listen for ma- at the start, as in {wordref:maktab}: maj-lis.",
      },
      onCorrect: "Got it.",
    },
    // 11. Phrase payoff: جَلَسَ الدَّارِس وَ دَرَسَ الكِتَاب, with وَدَرَسَ shown joined (its own clip).
    {
      kind: "phrase_read",
      wordId: "jalasa",
      // Active check: جَلَسَ (0) only plays before Check; الدَّارِس, وَدَرَسَ and الكِتَاب open their popovers.
      wholeClip: true,
      lockedWordIndices: [0],
      prompt: "Complete the translation.",
      note: "{wa} is written joined to the word after it. Tap older words to peek.",
      blankTemplate: "The learner _____ and studied the book.",
      choices: ["sat", "looked", "wrote"],
      answer: "sat",
      hint: "The first word uses the {root:jls} {root}.",
      onCorrect: "{wordref:jalasa} {definiteref:daris} {waref:darasa} {definiteref:kitab} means: the learner sat and studied the book.",
    },
    // 12. Wrap-up: the ج-ل-س family as a root-to-family stack.
    {
      kind: "family_compare",
      families: [{ rootId: "jls", wordIds: ["jalasa", "jalis", "majlis"] }],
      stack: {
        subtitle: "Sitting · Gathering",
        rows: {
          jalasa: { role: "Action", gloss: "He sat" },
          jalis: { role: "State", gloss: "Seated" },
          majlis: { role: "Place pattern", gloss: "A lounge" },
        },
      },
      note: "You can now read three words from {root:jls}.",
    },
  ],
};
