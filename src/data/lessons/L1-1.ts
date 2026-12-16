import type { LessonManifest } from "./types";

/**
 * Lesson 1-1, the 12-beat gold-standard lesson: three words, four letters (ب ت ا ك), the a-pair, two
 * builds, a blind payoff (the FSRS signal), the k-t-b root reveal, and an ungraded teaser for Lesson 1-2.
 * Every line of copy is the human-written brief, verbatim (Arabic as `{kind:id}` tokens; supporting words as
 * `{wordref:id}` popovers instead of bracketed English glosses, never on a drill's own word).
 */
export const L1_1: LessonManifest = {
  id: "L1-1",
  steps: [
    // 1. Welcome & preview: tap-to-hear word tiles.
    {
      kind: "preview",
      words: ["bab", "kataba", "kitab"],
      note: "Welcome to Badra. In the next few minutes, you'll learn four letters and read your first three Arabic words. Tap any word to hear it, then let's jump in.",
    },
    // 2. ب and ت: one base shape, tap-to-hear letter cards.
    {
      kind: "teach_letter",
      letters: ["ba", "ta"],
      dots: "beh",
      note: "These two letters have the exact same shape. {ba|Bāʼ} ({letter:ba}) has one dot underneath and makes a 'b' sound. {ta|Tāʼ} ({letter:ta}) has two dots on top and makes a 't' sound. Tap each letter to hear it.",
    },
    // 3. Dot check, two rounds.
    {
      kind: "dot_place",
      wordId: "bab",
      letter: "ba",
      note: "Put the dot in the right spot to make {ba} ({letter:ba}).",
      onCorrect: "Nice!",
      hint: "One dot underneath makes {ba} ({letter:ba}).",
    },
    {
      kind: "dot_place",
      wordId: "kataba",
      letter: "ta",
      note: "Now place the dots to make {ta} ({letter:ta}).",
      onCorrect: "Spot on!",
      hint: "Two dots on top make {ta} ({letter:ta}); one dot underneath would be {ba}.",
    },
    // 4. ا and the gap rule, then one connect-or-break check on ا + ب.
    {
      kind: "teach_join",
      letter: "alif",
      wordId: "bab",
      note: "Arabic reads from right to left. This straight line is {alif} ({letter:alif})—it connects to the letter before it, but never to the letter after it, which is why you'll see a small gap.",
    },
    {
      kind: "connect_break",
      wordId: "bab",
      position: 1,
      onCorrect: "Got it!",
      hint: "{alif|Alif} never connects to the letter after it, so a small gap always follows it.",
    },
    // 5. The 3-part vowel card: ـَ / ا / ـَا.
    {
      kind: "teach_vowel_pair",
      pair: "a",
      note: "A {fatha} ({vowel:fatha}) is a short 'a'. Put an {alif} ({letter:alif}) right after it, and they team up to stretch it into a long 'ā'. Tap each card to hear the difference.",
    },
    // 6. First word win: build بَاب.
    {
      kind: "word_build",
      wordId: "bab",
      note: "You already know every letter in your first word. Tap them from right to left to spell {word:bab}.",
      onCorrect: "Nice!",
      hint: "Start on the right: Arabic is spelled from right to left.",
    },
    // 7. Shape-shifter spotlight: ك vs. كـ, then tap it inside كَتَبَ.
    {
      kind: "teach_shape_shifter",
      letter: "kaf",
      wordId: "kataba",
      prompt: "This letter is {kaf} ({letter:kaf}), and it makes a 'k' sound. When it connects to the next letter, it flattens out into {start:kaf}. Tap the {kaf} ({start:kaf}) at the start of {wordref:kataba}.",
      onCorrect: "Spot on!",
      hint: "At the start of a word, {kaf} flattens into {start:kaf}. Look for that shape on the far right.",
    },
    // 8. Contrast drill 1: كَتَبَ vs. كِتَاب, introducing ـِ in context.
    {
      kind: "vowel_contrast",
      wordId: "kitab",
      options: ["kataba", "kitab"],
      fixedOrder: true,
      note: "Listen closely—one of these starts with a {kasra} ({vowel:kasra}) and has an {alif} ({letter:alif}) in the middle. Which word did you hear?",
      callout: { vowel: "kasra", wordId: "kitab", text: "A {kasra} ({vowel:kasra}) underneath makes a short 'i'." },
      onCorrect: "Right—the short 'i' from the {kasra} and the long 'ā' from the {alif} make it {wordref:kitab}, not {wordref:kataba}.",
      hint: "Listen to the very first sound: a short 'i' means a {kasra}, and a short 'a' means a {fatha}.",
    },
    // 9. Contrast drill 2: build كَتَبَ.
    {
      kind: "word_build",
      wordId: "kataba",
      note: "Now spell {word:kataba} from right to left.",
      onCorrect: "Got it!",
      hint: "Start with {kaf} on the far right and work left, one letter at a time.",
    },
    // 10. Blind payoff: all three words, no hints (the lesson's FSRS signal).
    {
      kind: "payoff",
      words: ["bab", "kitab", "kataba"],
      note: "No hints this time. Tap play and pick the word you hear.",
      onCorrect: "Nice!",
      hint: "Listen for the vowel sounds. They're what tell these words apart.",
    },
    // 11. Root reveal: ك-ت-ب in gold.
    {
      kind: "root_reveal",
      rootId: "ktb",
      wordIds: ["kataba", "kitab"],
      tone: "gold",
      note: "Look closely at {wordref:kataba} and {wordref:kitab}. They share the exact same three letters: {letter:kaf}, {letter:ta}, and {letter:ba}. Arabic builds whole word families from three-letter {root|roots} like this—while short everyday words like {wordref:bab} you just learn on sight.",
    },
    // 12. Teaser guess for Lesson 1-2 (ungraded, never scheduled).
    {
      kind: "guess",
      wordId: "maktub",
      options: ["maktub", "bab", "miftah"],
      fixedOrder: true,
      note: "Quick guess before Lesson 2: listen to {word:maktub}. Since it uses those same three letters ({letter:kaf} - {letter:ta} - {letter:ba}), what do you think it means?",
      onCorrect: "Right—{wordref:maktub} means written. In Lesson 2, you'll unlock the rest of this word family.",
      hint: "{wordref:maktub} means written: it shares the three letters of {wordref:kataba}, so it belongs to the same family.",
    },
  ],
  wrapUp: "You can now read {wordref:bab}, {wordref:kataba} and {wordref:kitab} on your own.",
};
