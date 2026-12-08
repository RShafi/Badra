import type { LessonManifest } from "./types";

/**
 * Lesson 1-P, the Chapter 1 finale: a word refresher, the last vowel pair (ـِ + ي → ـِي), a listening pick,
 * the person pattern carried across both roots, the sight word هٰذَا, then a four-sentence story read one
 * sentence at a time (each sentence tap-to-hear with its own meaning check, no English before it) and then all
 * together (English and the roots-and-patterns highlight unlocked), an ear check across both roots (the FSRS signal for its words) and
 * both word families side by side with the everyday words. Every line of copy is the human-written brief,
 * verbatim (Arabic as `{kind:id}` tokens; roots by their letters, `{root:ktb}` / `{root:fth}`). The story's
 * sentences are owner-vetted text in `mvpCurriculum.ts` (`story`), read by `read_check` / `story_read`.
 */
export const L1_P: LessonManifest = {
  id: "L1-P",
  steps: [
    // 1. Preview: tap-to-hear word tiles.
    {
      kind: "preview",
      words: ["katib", "miftah", "bab", "maktab", "kitab"],
      note: "Welcome to the Chapter 1 finale. Today you'll learn one last vowel pair, then read your first Arabic mini-passage using the two {root|roots} you unlocked: {root:ktb} and {root:fth}. You'll read it one sentence at a time, tapping any word to hear it, and answer a quick question about each sentence. Then you'll read the whole passage with the English and the {root} and {pattern} highlights unlocked. Tap any word for a quick refresher.",
    },
    // 2. The i-pair card: ـِ · ي · ـِي, three tap-to-hear cards side by side.
    {
      kind: "teach_vowel_pair",
      pair: "i",
      note: "You've already seen {fi} in phrases—now see how it works. A {kasra} ({vowel:kasra}) makes a short 'i'. Put {ya} ({letter:ya}) right after it, and they team up to stretch it into a long 'ī'. Tap each card to hear the difference.",
    },
    // 3. Audio pick: فِي or فَاتِح (Arabic-only tiles, prominent Play).
    {
      kind: "listen_pick",
      target: { glue: "fi" },
      options: [{ glue: "fi" }, { word: "fatih" }],
      prompt: "Both words start with {fa}, but one uses {ya} to make a long 'ī' sound. Tap play and pick the word you hear.",
      hint: "Listen for the long 'ī' in {fi} versus the {alif} ('ā') at the start of {wordref:fatih}.",
      onCorrect: "Exactly—{kasra} plus {ya} stretches the vowel into 'fī'.",
    },
    // 4. Pattern transfer: كَاتِب and فَاتِح side by side, root gold, pattern green.
    {
      kind: "read_check",
      show: { pair: ["katib", "fatih"] },
      choices: ["A person who does the action", "A tool used for the action", "A place where it happens"],
      prompt: "Both words share the same {pattern}. What do they both describe?",
      hint: "Look at the green {alif} right after the first {root} letter—that's the person {pattern} from Lesson 2.",
      onCorrect: "Right—an {alif} right after the first {root} letter turns both {root|roots} into a person: a writer and an opener.",
    },
    // 5. Sight word هٰذَا: a tap-to-hear card, then a 2-tile check (هٰذَا or فِي).
    {
      kind: "listen_pick",
      target: { glue: "hatha" },
      options: [{ glue: "hatha" }, { glue: "fi" }],
      introduces: ["hatha"],
      note: "Before we read the story, meet one last everyday glue word: {hatha} means 'this'. You'll learn its letters later—for now, learn it on sight just like {wordref:bab}. Tap to hear it.",
      prompt: "Tap play and pick the word that means 'this'",
      hint: "That's {fi} ('in'). Listen for 'hādhā' and pick {hatha}.",
      onCorrect: "Got it!",
    },
    // 6. Sentence 1: فَتَحَ الكَاتِب البَاب.
    {
      kind: "read_check",
      show: { sentence: 0 },
      choices: ["The writer opened the door", "The door is written", "The opener wrote a book"],
      prompt: "Read this first sentence from right to left. Remember {al} means 'the'. Tap any word if you want to hear it, then pick what it means.",
      hint: "Start on the right with {wordref:fataha}, then check who did it ({wordref:katib}) and what they opened ({wordref:bab}).",
      onCorrect: "Spot on—Arabic puts the action ({wordref:fataha}) first, followed by who did it ({wordref:katib}).",
    },
    // 7. Sentence 2: هٰذَا البَاب مَفْتُوح.
    {
      kind: "read_check",
      show: { sentence: 1 },
      choices: ["This door is open", "The door has a key", "The writer is at the door"],
      prompt: "Now read the next sentence. Remember Arabic doesn't need a separate word for 'is'. Tap any word or listen to the whole sentence.",
      hint: "Look at the {pattern} in {wordref:maftuh}—starting with {cluster:maftuh:0} and {waw} describes a state that's already done.",
      onCorrect: "Nice! Putting {hatha} before {wordref:bab} gives you 'This door is open'.",
    },
    // 8. Sentence 3: الكَاتِب فِي المَكْتَب.
    {
      kind: "read_check",
      show: { sentence: 2 },
      choices: ["In the office", "At the door", "Holding a key"],
      prompt: "Read sentence three from right to left—where is the writer? Tap any word or play the whole sentence.",
      hint: "Check the word after {fi}—the {cluster:maktab:0} prefix on {wordref:maktab} marks a place.",
      onCorrect: "Right—{wordref:katib} is {fi} {wordref:maktab}—the writer is in the office.",
    },
    // 9. Sentence 4: الكِتَاب المَكْتُوب فِي المَكْتَب.
    {
      kind: "read_check",
      show: { sentence: 3 },
      choices: ["The written book", "The open key", "The writer's door"],
      prompt: "Last sentence of the story. Look closely at the first two words—what is in the office? Tap any word or listen to the whole sentence.",
      hint: "{wordref:maktub} describes something already written, and it follows {wordref:kitab} to tell you which book.",
      onCorrect: "Exactly—in Arabic, describing words like {wordref:maktub} come right after the noun they describe.",
    },
    // 10. The whole story, after every sentence's check: every word tap-to-hear, one "Hear the full passage"
    // (every sentence in reading order), Show / Hide English (hidden at first) and the roots-and-patterns
    // highlight (off at first; the key shows only while it is on).
    {
      kind: "story_read",
      fullPassage: true,
      highlight: true,
      note: "Here is the whole story together. Try reading all four sentences from right to left on your own before you show the English or highlight the {root|roots} and {pattern|patterns}.",
    },
    // 11. Payoff across both roots (FSRS signal for these words).
    {
      kind: "payoff",
      words: ["kitab", "miftah", "maktub"],
      prompt: "One last ear check across both {root|roots}. Tap play and pick the word you hear.",
      hint: "Listen closely to the vowel sounds and try again.",
      onCorrect: "Got it!",
    },
    // 12. Wrap-up: both families side by side (rows aligned by pattern), then the everyday words.
    {
      kind: "family_compare",
      families: [
        { rootId: "ktb", wordIds: ["kataba", "katib", "maktub", "maktab", "kitab"] },
        { rootId: "fth", wordIds: ["fataha", "fatih", "maftuh", "miftah"] },
      ],
      extras: { words: ["bab"], article: true, glue: ["fi", "hatha"] },
      note: "Chapter 1 complete. You just read a full Arabic story using 8 letters, 3 vowel pairs, and two three-letter {root|roots}. In Chapter 2, you'll add new letters and unlock even more {pattern|patterns} the exact same way.",
    },
  ],
  wrapUp: "That's Chapter 1 done. You can read two root families, four word patterns and short sentences on your own.",
};
