import type { LessonManifest } from "./types";

/**
 * Lesson 1-P, the Chapter 1 finale. First the last things the story needs: the last vowel pair (ـِ + ي → ـِي),
 * a listening pick, the person pattern carried across both roots and the sight word هٰذَا. Then the 6-beat
 * progressive story (SPEC §12T): a calm framing card naming both roots, the owner-vetted four-sentence story read
 * one line at a time (earlier lines dimmed above the active one, the Root lens off at first, a light story check
 * under the first and the last line, no English), the whole story as one victory read (English and the Root lens
 * unlocked) and both word families as one root-to-family stack with the everyday words.
 *
 * The teaching beats, the framing card's line, the sentence-1 why-line, the sentence-4 question,
 * choices and why-line, and the wrap-up are the owner's copy, verbatim (Arabic as `{kind:id}` tokens; roots by
 * their letters, `{root:ktb}` / `{root:fth}`). The story's sentences are `LessonNode.story` in `mvpCurriculum.ts`.
 */
export const L1_P: LessonManifest = {
  id: "L1-P",
  steps: [
    // 1. The i-pair card: ـِ · ي · ـِي, three tap-to-hear cards side by side.
    {
      kind: "teach_vowel_pair",
      pair: "i",
      note: "You've already seen {fi} in phrases—here's how its long 'ī' works. Tap each speaker to hear the difference.",
    },
    // 2. Audio pick: فِي or فَاتِح (Arabic-only tiles, prominent Play).
    {
      kind: "listen_pick",
      target: { glue: "fi" },
      options: [{ glue: "fi" }, { word: "fatih" }],
      prompt: "Listen and choose the word you hear.",
      hint: "Listen for the long 'ī' in {fi} versus the long 'ā' in {wordref:fatih}.",
      onCorrect: "Exactly—{kasra} plus {ya} stretches the vowel into 'fī'.",
    },
    // 3. Pattern transfer: كَاتِب and فَاتِح side by side, root gold, pattern green.
    {
      kind: "read_check",
      show: { pair: ["katib", "fatih"] },
      choices: ["A person who does the action", "A tool used for the action", "A place where it happens"],
      prompt: "Both words share the same {pattern}. What do they both describe?",
      hint: "Look at the whole {pattern} both words share: an {alif} after the first {root} letter and a {kasra} under the second. You met it in Lesson 2.",
      onCorrect: "Right—{wordref:katib} and {wordref:fatih} share one {pattern}: an {alif} after the first {root} letter and a {kasra} under the second. It names the person who does the action: a writer and an opener.",
    },
    // 4. Sight word هٰذَا: a tap-to-hear card, then a 2-tile check (هٰذَا or فِي).
    {
      kind: "listen_pick",
      target: { glue: "hatha" },
      options: [{ glue: "hatha" }, { glue: "fi" }],
      introduces: ["hatha"],
      note: "Before we read the story, meet one last everyday glue word: {hatha} means 'this'. You'll learn its letters later—for now, learn it on sight just like {wordref:bab}. Tap to hear it.",
      prompt: "Tap play and pick the word that means 'this'",
      hint: "That's {fi}. Listen for 'hādhā' and pick {hatha}.",
      onCorrect: "Got it!",
    },
    // 5. Story Beat 1: framing. Both Chapter 1 roots in neutral ink (each a root popover); nothing from the story.
    {
      kind: "preview",
      rootIds: ["ktb", "fth"],
      note: "Read a four-sentence Chapter 1 scene one line at a time, with the Root lens if you want a hint. Answer two quick checks, then reveal the English for the whole scene.",
    },
    // 6. Story Beat 2: sentence 1 (فَتَحَ الكَاتِب البَاب) + a light story check.
    {
      kind: "sentence_read",
      sentence: 0,
      note: "Read this first sentence from right to left. Remember {al} means 'the'. Tap any word to hear it, or toggle the Root lens if you want a nudge.",
      check: {
        prompt: "Who did the opening in this first sentence?",
        choices: ["The writer", "The opener", "The door"],
        hint: "Turn on the Root lens and tap the word right after {wordref:fataha} to see its {root}.",
        onCorrect: "Spot on—this sentence starts with the action, {wordref:fataha}, followed by who did it: {definiteref:katib}.",
      },
    },
    // 7–8. Story Beat 3: the scene unfolds (هٰذَا البَاب مَفْتُوح, then الكَاتِب فِي المَكْتَب), pure reading, no question.
    {
      kind: "sentence_read",
      sentence: 1,
      note: "Read the next line from right to left to see what happens next. Tap any word to hear it, or toggle the Root lens if you want a nudge.",
    },
    {
      kind: "sentence_read",
      sentence: 2,
      note: "Read the next line from right to left to see what happens next. Tap any word to hear it, or toggle the Root lens if you want a nudge.",
    },
    // 9. Story Beat 4: the last sentence (الكِتَاب المَكْتُوب فِي المَكْتَب) + a light story check.
    {
      kind: "sentence_read",
      sentence: 3,
      note: "Read the last line from right to left to see how the scene ends. Tap any word to hear it, or toggle the Root lens if you want a nudge.",
      check: {
        prompt: "Look closely at the first two words—what is in the office?",
        choices: ["The written book", "The open key", "The writer's door"],
        hint: "Turn on the Root lens and tap the first two words to see the {root} they share.",
        onCorrect: "Exactly—in Arabic, describing words like {definiteref:maktub} come right after the noun they describe.",
      },
    },
    // 10. Story Beat 5: the victory read. Every sentence, "Hear the whole story", the Root lens and Show / Hide English (both off at first).
    {
      kind: "story_read",
      fullPassage: true,
      rootLens: true,
      note: "Read the full scene from start to finish. Listen straight through, toggle the Root lens, or reveal the English to double-check every line.",
    },
    // 11. Story Beat 6: both Chapter 1 families as one root-to-family stack, then the everyday words.
    {
      kind: "family_compare",
      families: [
        { rootId: "ktb", wordIds: ["kataba", "katib", "maktub", "maktab", "kitab"] },
        { rootId: "fth", wordIds: ["fataha", "fatih", "maftuh", "miftah"] },
      ],
      extras: { words: ["bab"], article: true, glue: ["fi", "hatha"] },
      stack: {
        subtitle: {
          ktb: "Writing · Written things",
          fth: "Opening · Unlocking",
        },
        rows: {
          kataba: { role: "Action", gloss: "He wrote" },
          katib: { role: "Person", gloss: "A writer" },
          maktub: { role: "Already done", gloss: "Written" },
          maktab: { role: "Place pattern", gloss: "An office" },
          kitab: { role: "Thing", gloss: "A book" },
          fataha: { role: "Action", gloss: "He opened" },
          fatih: { role: "Person", gloss: "An opener" },
          maftuh: { role: "Already done", gloss: "Open" },
          miftah: { role: "Tool pattern", gloss: "A key" },
        },
      },
      note: "Chapter 1 complete. You just read a full Arabic story using 8 letters, 3 vowel pairs, and two three-letter {root|roots}. In Chapter 2, you'll add new letters and unlock even more {pattern|patterns} the exact same way.",
    },
  ],
  wrapUp: "That's Chapter 1 done. You can read two root families, four word patterns and short sentences on your own.",
};
