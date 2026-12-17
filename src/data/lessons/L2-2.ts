import type { LessonManifest } from "./types";

/**
 * Lesson 2-2: the rest of the root ع-ل-م. The learner hears مَعْلَم and مَعْلُوم, sees ع close into its small
 * middle loop ـعـ and spots it inside مَعْلَم, deduces مَعْلَم from مَكْتَب (place) and spells it by ear, deduces
 * مَعْلُوم from مَكْتُوب and مَفْتُوح (already done), places its و, tells the two apart by ear, finds the root in
 * مَعْلُوم (whose two م are told apart by position: the first is the pattern's, the last the root's), then a
 * blind ع-ل-م payoff (the FSRS signal for both new words), the vetted phrase هٰذَا مَعْلَم مَعْلُوم, and the three
 * roots side by side, one pattern per row. Old L2-2 introduced no glue word (L2-3 to L2-P need nothing from it).
 * Every line of copy is the human-written brief, verbatim (Arabic as `{kind:id}` tokens; `{wordref:id}`
 * popovers only on supporting words, never on a drill's target or a word still to be deduced).
 */
export const L2_2: LessonManifest = {
  id: "L2-2",
  steps: [
    // 1. Preview: tap-to-hear tiles, مَعْلَم on the right (played first); both read "New word" (deduced later).
    {
      kind: "preview",
      words: ["malam", "malum"],
      note: "Two more words from {root:alm} are up next—built with {pattern|patterns} you already know. Tap each word to hear it.",
    },
    // 2. Shape shift: ع on its own · عـ at the start · ـعـ in the middle, neutral ink; hear ع and مَعْلَم.
    {
      kind: "teach_letter_forms",
      letter: "ayn",
      forms: ["alone", "start", "middle"],
      wordId: "malam",
      note: "When {ayn} connects on both sides, its open curve closes into a small flat loop: {middle:ayn}. Tap to hear it inside a word.",
    },
    // 3. Spot the middle ـعـ inside مَعْلَم (tiles in their joined shapes; no popover: its meaning is deduced next).
    {
      kind: "letter_spot",
      wordId: "malam",
      letters: ["ayn"],
      joinedTiles: true,
      note: "Tap the {ayn} inside {word:malam}.",
      hint: "Look between {mim} and {lam} for the small closed loop {middle:ayn}.",
      onCorrect: "Nice—that small closed loop is {ayn} connecting to {mim} before it and {lam} after it.",
    },
    // 4. Deduction: مَكْتَب above مَعْلَم (place pattern, new root); the new word stays ink until Check.
    {
      kind: "decode_word",
      wordId: "malam",
      compareWith: "maktab",
      plainUntilCheck: true,
      // مَكْتَب is "Desk / Office": the place meaning is the one that carries the deduction.
      compareGloss: { maktab: "Office" },
      choices: ["A landmark", "A scholar", "Something already known"],
      fixedOrder: true,
      note: "Compare {wordref:maktab} with {word:malam}. Same {pattern}, now with {root:alm}—what does {word:malam} mean?",
      hint: "Remember what the {pattern} did in {wordref:maktab}—it turned the action into a place.",
      onCorrect: "Right—a landmark is something that helps you know where you are, built on the {root:alm} idea of knowing.",
    },
    // 5. Build مَعْلَم by ear from its bare letters: sound + meaning only, the spelling shows after the last tile.
    {
      kind: "word_build",
      wordId: "malam",
      tiles: "letters",
      hideTarget: true,
      note: "Tap the letters to build the Arabic word for landmark. Remember, the first slot is on the right.",
      hint: "Start on the right with the {pattern} letter {mim}, then add the three {root:alm} letters ({ayn}, {lam}, {mim}).",
      onCorrect: "Exactly—the whole {pattern} makes a place, and {ayn}, {lam}, and the final {mim} carry the {root:alm} meaning.",
      // One line under the build, before Check: the meaning only, never the spelled word.
      footnote: "A landmark marks a spot so you know where you are—literally a place of knowing from {root:alm}.",
    },
    // 6. Deduction: مَكْتُوب and مَفْتُوح above مَعْلُوم (already-done pattern); the new word stays ink until Check.
    {
      kind: "decode_word",
      wordId: "malum",
      compareWith: ["maktub", "maftuh"],
      plainUntilCheck: true,
      choices: ["Known", "A landmark", "A scholar"],
      fixedOrder: true,
      note: "Compare {wordref:maktub} and {wordref:maftuh} with {word:malum}. What does {word:malum} mean?",
      hint: "Look for {cluster:malum:0} at the start and {waw} near the end—that {pattern} describes something already done.",
      onCorrect: "Right—something already known, using the exact same {pattern} as {wordref:maktub} and {wordref:maftuh}.",
    },
    // 7. Analogy Mirror: place the و in مَعْلَم to make مَعْلُوم (plays مَعْلُوم on a right Check, colors + key).
    {
      kind: "analogy_mirror",
      from: "malam",
      wordId: "malum",
      insert: "waw",
      tapToPlayOnly: true,
      // The tiles are مَعْلُوم's own letters, so its لُ already carries the damma: the prompt says so.
      note: "Turn {wordref:malam} into the word for known by adding one {pattern} letter. Its {lam} now has a {damma}—tap the gap where {waw} makes the long ū.",
      hint: "Drop {waw} right before the final {mim} to shift from a place to something already done.",
      onCorrect: "Nice—adding {waw} before the final {mim} shifts the {pattern} from a place ({wordref:malam}) to a state ({wordref:malum}).",
    },
    // 8. Sound & sight contrast: مَعْلَم vs. مَعْلُوم (Arabic-only tiles, no popovers before Check).
    {
      kind: "vowel_contrast",
      wordId: "malum",
      options: ["malam", "malum"],
      fixedOrder: true,
      tapToPlayOnly: true,
      note: "Which word did you hear?",
      hint: "Listen for the long ū from {waw} near the end of {wordref:malum}, compared to the short vowels in {wordref:malam}.",
      onCorrect: "Right—that stretched ū from {waw} is part of the whole {pattern} that shifts {wordref:malam} into {wordref:malum}.",
    },
    // 9. Root spotter on مَعْلُوم: two م, told apart by position (the prefix is pattern, the last is root).
    {
      kind: "root_spot",
      wordId: "malum",
      note: "Tap the three {root} letters inside {word:malum}.",
      hint: "Watch the two {mim} letters—the first {cluster:malum:0} belongs to the {pattern}, while the last {mim} belongs to {root:alm}. Skip {waw} too.",
      // The brief's on-reveal line opens with praise ("Sharp eye"), so it shows after a right answer only.
      onCorrect: "Sharp eye—the first {mim} and {waw} belong to the {pattern}, while the final {mim} is part of the {root:alm} root.",
    },
    // 10. Blind payoff: the ع-ل-م mix against Chapter 1 / L2-1 foils (the FSRS signal for مَعْلَم and مَعْلُوم).
    {
      kind: "payoff",
      words: ["malam", "malum", "alim"],
      foils: ["alima", "maktab", "maktub"],
      tapToPlayOnly: true,
      note: "Which word did you hear?",
      hint: "Listen for the deep {ayn} sound and check whether you hear a long ā, a long ū, or all short vowels.",
      onCorrect: "Got it!",
    },
    // 11. Phrase payoff: the vetted هٰذَا مَعْلَم مَعْلُوم (no new glue word), word by word in reading order.
    {
      kind: "phrase_read",
      wordId: "malam",
      // Active check: مَعْلَم (1) and مَعْلُوم (2) only play before Check; هٰذَا opens its popover.
      wholeClip: true,
      lockedWordIndices: [1, 2],
      prompt: "Complete the translation.",
      note: "Tap older words to peek.",
      blankTemplate: "This is a _____ _____.",
      choices: ["known · landmark", "written · landmark", "known · office"],
      answer: "known · landmark",
      hint: "Both words after {hatha} come from the {root:alm} {root}.",
      onCorrect: "{hatha} {wordref:malam} {wordref:malum} means: this is a known landmark.",
    },
    // 12. Wrap-up: ع-ل-م, ك-ت-ب and ف-ت-ح side by side, one pattern per row (action, person, place, already done).
    {
      kind: "family_compare",
      families: [
        { rootId: "alm", wordIds: ["alima", "alim", "malam", "malum"] },
        { rootId: "ktb", wordIds: ["kataba", "katib", "maktab", "maktub"] },
        { rootId: "fth", wordIds: ["fataha", "fatih", "maftuh"] },
      ],
      note: "These are the {root:alm} words you've learned so far, lined up with two more {root|roots} by {pattern}. Next, you'll add a new letter and start a brand-new {root}.",
    },
  ],
};
