import type { LessonManifest } from "./types";

/**
 * Lesson 2-1, the Chapter 2 opener: two new letters (ع and ل) unlock the root ع-ل-م (knowing). The learner
 * hears the minimal pair أَلَم / عَلَم, spots the ل / ا trap and the start shape عـ inside عَلِمَ, spells it from its
 * root letters, deduces عَالِم from كَاتِب and فَاتِح, places the ا, tells عَلِمَ from عَالِم by ear, finds the
 * root inside عَالِم, then a blind payoff (the FSRS signal for both words, with Chapter 1 foils), a phrase
 * that keeps the glue word وَ taught here (the L2-P passage reads it), and an ungraded مَعْلُوم teaser for
 * L2-2. Every line of copy is the human-written brief, verbatim (Arabic as `{kind:id}` tokens; `{wordref:id}`
 * popovers only on supporting words, never on a drill's target; roots by their letters, `{root:alm}`).
 */
export const L2_1: LessonManifest = {
  id: "L2-1",
  steps: [
    // 1. Chapter 2 preview: tap-to-hear tiles.
    {
      kind: "preview",
      words: ["alima", "alim"],
      note: "Welcome to Chapter 2. You'll add two new letters—{ayn} ({letter:ayn}) and {lam} ({letter:lam})—and combine them with {mim} to unlock a brand-new {root}: {root:alm}. Tap each word to hear it.",
    },
    // 2. Teach ع and ل: a one-line intro, two balanced tap-to-hear letter cards (isolated letters only; the
    // middle shape waits for L2-2), and a full-width أَلَم / عَلَم ear-contrast strip under both cards.
    {
      kind: "teach_letter",
      letters: ["ayn", "lam"],
      contrast: "ayn",
      isolatedOnly: true,
      note: "Meet two new letters: {ayn} ({letter:ayn}) and {lam} ({letter:lam}). Tap each letter to hear it.",
      cards: {
        ayn: "Say 'aah' while gently squeezing the back of your throat—same spot as {hha}, just spoken out loud instead of whispered.",
        lam: "Clear 'l' sound. Tall like {alif}, but connects forward with no gap.",
      },
    },
    // 3. Spot the trap: ا leaves a gap, ل joins forward; tap the ل in the middle of عَلِمَ.
    {
      kind: "teach_shape_shifter",
      letter: "lam",
      wordId: "alima",
      lookAlike: { letter: "alif", wordId: "katib" },
      prompt: "Easy trap to avoid: {lam} looks tall just like {alif}, except {lam} connects to the letter after it—no gap. Tap the {lam} inside {wordref:alima}.",
      hint: "Look for the tall vertical stroke in the middle that stays connected on both sides—{alif} would leave a gap after it.",
      onCorrect: "Nice! When a tall stroke connects straight into the next letter, it's {lam}, not {alif}.",
    },
    // 4. Spot ع: ع next to عـ, then tap it at the start of عَلِمَ.
    {
      kind: "teach_shape_shifter",
      letter: "ayn",
      wordId: "alima",
      prompt: "When {ayn} starts a word, it drops its lower curve and sits on the line as {start:ayn}. Tap the {ayn} inside {wordref:alima}.",
      hint: "Start on the right side of the word and look for the small open hook {start:ayn}.",
      onCorrect: "Got it!",
    },
    // 5. Build عَلِمَ from its three root letters, right to left (names the root, so it teaches ع-ل-م).
    {
      kind: "word_build",
      wordId: "alima",
      tiles: "letters",
      teachesRoot: true,
      note: "You already know {mim} from Chapter 1. Tap the three {root} letters to spell {word:alima}—he knew. The first slot is on the right.",
      callout: {
        vowel: "kasra",
        wordId: "alima",
        text: "Notice the {kasra} under {cluster:alima:1} instead of a {fatha}? That gives {word:alima} its ʿalima sound—where ʿ marks the deep throat squeeze of {ayn} so you never skip it like a plain a.",
      },
      hint: "Start on the right with {ayn}, then {lam}, and finish with {mim} on the left.",
      onCorrect: "Got it!",
    },
    // 6. Deduction: كَاتِب and فَاتِح above عَالِم, same person pattern, new root (no popover on عَالِم).
    {
      kind: "decode_word",
      wordId: "alim",
      compareWith: ["katib", "fatih"],
      choices: ["A scholar (one who knows)", "A place for knowing", "Something already known"],
      note: "Look at {wordref:katib} and {wordref:fatih} from Chapter 1, then look at {word:alim}. Same {pattern}, new {root}—what does {word:alim} mean?",
      hint: "Look at the green {alif} right after the first {root} letter—that's the person {pattern} from Chapter 1.",
      onCorrect: "Exactly—literally a 'knower', which in Arabic means a scholar or scientist.",
    },
    // 7. Analogy Mirror: place the ا in عَلِمَ to make عَالِم.
    {
      kind: "analogy_mirror",
      from: "alima",
      wordId: "alim",
      insert: "alif",
      note: "Place the {alif} into {word:alima} to build the person word.",
      hint: "Drop the {alif} right after the first {root} letter ({ayn}).",
      onCorrect: "Spot on!",
    },
    // 8. Sound & sight contrast: عَلِمَ vs. عَالِم (Arabic-only tiles, no popovers before Check).
    {
      kind: "vowel_contrast",
      wordId: "alim",
      options: ["alima", "alim"],
      fixedOrder: true,
      note: "Listen closely to the length of the first vowel. Tap play and pick the word you hear.",
      hint: "Listen for the stretched 'ā' right after {ayn} in {wordref:alim} versus the quick 'a' in {wordref:alima}—and look for the small gap the {alif} leaves after it.",
      onCorrect: "Right—that stretched 'ā' comes from the {alif} turning the action into a person.",
    },
    // 9. Root spotter: the three root letters inside عَالِم, skipping the ا (no popover on the target).
    {
      kind: "root_spot",
      wordId: "alim",
      prompt: "This word puts {alif} and {lam} standing right next to each other. Tap the three {root} letters inside {word:alim}.",
      hint: "Remember: {alif} leaves a gap after it and belongs to the {pattern}, while {lam} connects straight into {mim}.",
      // The brief's on-reveal line opens with "Nice!", so it shows after a right answer only.
      onCorrect: "Nice! {alif} is the {pattern} letter, and the other three letters are the {root:alm} root.",
    },
    // 10. Blind payoff with Chapter 1 foils (the FSRS signal for عَلِمَ and عَالِم).
    {
      kind: "payoff",
      words: ["alima", "alim"],
      foils: ["katib", "fataha"],
      prompt: "No hints this time. Tap play and pick the word you hear.",
      hint: "Listen for the deep {ayn} sound at the start and check whether the first vowel is short or stretched.",
      onCorrect: "Got it!",
    },
    // 11. Phrase payoff: عَلِمَ العَالِم وَ الكَاتِب. It introduces وَ, which the L2-P passage reads.
    {
      kind: "phrase_read",
      wordId: "alima",
      introduces: { glue: ["wa"] },
      // Active check: عَلِمَ (0) and العَالِم (1) only play before Check; وَالكَاتِب opens its popover.
      wholeClip: true,
      lockedWordIndices: [0, 1],
      prompt: "Complete the translation.",
      note: "New word: {wa} means and. Tap older words to peek.",
      blankTemplate: "The _____ and writer _____.",
      choices: ["scholar · knew", "scholar · wrote", "opener · knew"],
      answer: "scholar · knew",
      hint: "Both words before {wa} come from the {root:alm} {root}.",
      onCorrect: "{wordref:alima} {definiteref:alim} {waref:katib} means: the scholar and writer knew.",
    },
    // 12. Unseen-word teaser: مَعْلُوم from مَكْتُوب and مَفْتُوح (ungraded, never scheduled; L2-2 teaches it).
    {
      kind: "guess",
      wordId: "malum",
      compareWith: ["maktub", "maftuh"],
      choices: ["Known", "Scholar", "A place for knowing"],
      note: "One quick sneak peek before Lesson 2-2. Look at {wordref:maktub} and {wordref:maftuh}, then look at {word:malum}—same {pattern}, now with {root:alm}. What does {word:malum} mean?",
      footnote: "Notice how {ayn} closes into a small triangle ({middle:ayn}) in the middle of a word—you'll practice that shape next in Lesson 2-2.",
      hint: "Look at the green {cluster:malum:0} at the front and {waw} near the end—that's the 'already done' {pattern} from Chapter 1.",
      onCorrect: "Exactly—something already known. You'll unlock {wordref:malum} and the rest of the {root:alm} family in Lesson 2-2.",
    },
  ],
};
