import type { LessonManifest } from "./types";

/**
 * Lesson 1-3: two new letters (ف and ح) unlock the root ف-ت-ح (opening). The learner spells the verb,
 * deduces the doer from كَاتِب, places the ا to make it, finds the root inside مَفْتُوح, builds the new tool
 * pattern مِفْتَاح, tells the tool from the result by ear, then a blind payoff (the FSRS signal for the
 * four words), a phrase, and both word families side by side. Every line of copy is the human-written
 * brief, verbatim (Arabic as `{kind:id}` tokens; `{wordref:id}` word popovers only on supporting words,
 * never on a drill's target; no bracketed English glosses; roots by their letters, `{root:fth}`).
 */
export const L1_3: LessonManifest = {
  id: "L1-3",
  steps: [
    // 1. Preview: tap-to-hear word tiles.
    {
      kind: "preview",
      words: ["fataha", "fatih", "miftah", "maftuh"],
      note: "You already know most of the {pattern|patterns} in this lesson from Lesson 2. Now add two new letters—{fa} ({letter:fa}) and {hha} ({letter:hha})—to unlock a whole new word family built around opening. Tap any word to hear it.",
    },
    // 2. Teach ف and ح: two tap-to-hear letter cards.
    {
      kind: "teach_letter",
      letters: ["fa", "hha"],
      note: "{fa|Fāʼ} ({letter:fa}) is a small loop with one dot on top, and it makes an 'f' sound. {hha|Ḥāʼ} ({letter:hha}) has no dots and makes a crisp, breathy 'h' from deep in your throat. Tap each letter to hear it.",
    },
    // 3. Spot ف: ف next to فـ, then tap it at the start of فَتَحَ.
    {
      kind: "teach_shape_shifter",
      letter: "fa",
      wordId: "fataha",
      prompt: "When {fa} ({letter:fa}) connects to the next letter, it drops its tail and stays a small loop with one dot on top ({start:fa}). Tap the {fa} at the start of {wordref:fataha}.",
      onCorrect: "Spot on!",
      hint: "At the start of a word, {fa} keeps its small loop and single dot. Look on the far right.",
    },
    // 4. Build فَتَحَ from its three root letters, right to left (names the root, so it teaches ف-ت-ح).
    {
      kind: "word_build",
      wordId: "fataha",
      tiles: "letters",
      teachesRoot: true,
      note: "You already know {ta} ({letter:ta}) from Lesson 1. Tap the three {root} letters from right to left to spell {word:fataha}.",
      onCorrect: "Nice!",
      hint: "Start with {fa} on the far right, then {ta}, then {hha}.",
    },
    // 5. Deduction 1: كَاتِب above فَاتِح, same pattern, new root.
    {
      kind: "decode_word",
      wordId: "fatih",
      compareWith: "katib",
      choices: ["Opener", "Opened", "Key"],
      fixedOrder: true,
      note: "Look at {wordref:katib} from Lesson 2, then look at {word:fatih}. Same {pattern}, new {root}—what does {word:fatih} mean?",
      onCorrect: "Right—an opener. Just like adding '-er' in English turned 'write' into 'writer', it turns 'open' into 'opener'.",
      hint: "{wordref:fatih} has the same {pattern} as {wordref:katib}, so it names the one who does the action: an opener.",
    },
    // 6. Analogy Mirror: place the ا in فَتَحَ to make فَاتِح.
    {
      kind: "analogy_mirror",
      from: "fataha",
      wordId: "fatih",
      insert: "alif",
      note: "Place an {alif} ({letter:alif}) after {fa} in {wordref:fataha} to turn 'he opened' into {wordref:fatih}.",
      onCorrect: "Got it!",
      hint: "The {alif} goes right after the first letter, {fa}, just like in {wordref:katib}.",
    },
    // 7. Root spotter: the three root letters inside مَفْتُوح (no popover on the target).
    {
      kind: "root_spot",
      wordId: "maftuh",
      prompt: "Remember {word:maftuh} from the end of Lesson 2? It uses the same {cluster:maftuh:0} and {waw} {pattern} as {wordref:maktub}. Tap the three {root} letters ({fa}, {ta}, {hha}) inside {word:maftuh}.",
      reveal: "The {mim} at the front and {waw} near the end are the {pattern}. The {fa}, {ta}, and {hha} carry the meaning of opening.",
      hint: "Skip the {mim} and the {waw} that the {pattern} adds, and look for {fa}, {ta}, and {hha}.",
    },
    // 8. New tool pattern: spell مِفْتَاح from its letters, right to left.
    {
      kind: "word_build",
      wordId: "miftah",
      tiles: "letters",
      teachesPattern: true,
      note: "Adding {cluster:miftah:0} ('mi-') at the front and {alif} near the end names a tool. With {root:fth}, the tool for opening is {word:miftah}—a key.",
      prompt: "Tap the letters from right to left to spell {word:miftah}.",
      onCorrect: "Nice!",
      hint: "Start with the {mim} on the far right, and remember the {alif} near the end.",
    },
    // 9. Sound contrast: مِفْتَاح vs. مَفْتُوح (no popovers).
    {
      kind: "vowel_contrast",
      wordId: "miftah",
      options: ["miftah", "maftuh"],
      fixedOrder: true,
      note: "These two both start with {mim}, but one is a tool and one describes something already opened. Tap play and pick the word you hear.",
      hint: "Listen for the {alif} near the end in {wordref:miftah} versus the {waw} in {wordref:maftuh}.",
      onCorrect: "Right—the {alif} near the end makes {wordref:miftah} a tool, while the {waw} in {wordref:maftuh} marks something already opened.",
    },
    // 10. Blind payoff: all four words, no hints (the lesson's FSRS signal).
    {
      kind: "payoff",
      words: ["fatih", "maftuh", "fataha", "miftah"],
      inOrder: true,
      note: "No hints this time. Tap play and pick the word you hear.",
      onCorrect: "Spot on!",
      hint: "Listen to how each word starts, then for a long 'ā' or 'ū' near the end.",
    },
    // 11. Phrase payoff: البَاب مَفْتُوح, as an active check. Two short words, so whole-phrase choices instead of a
    //     blank: مَفْتُوح (1) only plays before Check; البَاب opens its popover.
    {
      kind: "phrase_read",
      wordId: "maftuh",
      wholeClip: true,
      lockedWordIndices: [1],
      prompt: "What does this phrase mean?",
      note: "This phrase has no Arabic word for is. Tap older words to peek.",
      choices: ["The door is open", "He opened the door", "The key to the door"],
      answer: "The door is open",
      hint: "The second word uses the {root:fth} {root} in the same {pattern} as {wordref:maktub}.",
      onCorrect: "{definiteref:bab} {wordref:maftuh} means: the door is open.",
    },
    // 12. Cross-root wrap-up: ك-ت-ب next to ف-ت-ح, the same patterns in matching rows.
    {
      kind: "family_compare",
      families: [
        { rootId: "ktb", wordIds: ["kataba", "katib", "maktub"] },
        { rootId: "fth", wordIds: ["fataha", "fatih", "maftuh", "miftah"] },
      ],
      note: "Look at both families side by side. Across two different {root|roots}, the exact same {pattern|patterns} keep repeating. Next up, you'll read your first full Arabic mini-passage in Lesson 1-P.",
    },
  ],
};
