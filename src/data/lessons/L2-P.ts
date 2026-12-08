import type { LessonManifest } from "./types";

/**
 * Lesson 2-P, the Chapter 2 finale (SPEC §12R): a calm opener naming the three Chapter 2 roots, a
 * three-sentence scene read one sentence at a time (tap-to-hear words, "Hear the whole sentence" in reading
 * order, no English before the comprehension check), two story-meaning questions, the whole scene together (one "Hear the
 * full passage", one Show / Hide English, an optional roots-and-patterns highlight with its key), and the
 * three Chapter 2 families as one root-to-family stack. The scene is `LessonNode.story` in `mvpCurriculum.ts`:
 *   1. النَّاظِر فِي المَعْلَم — The observer is at the landmark.
 *   2. الكِتَاب مَحْفُوظ فِي المَعْلَم — The book is protected at the landmark.
 *   3. فَتَحَ النَّاظِر وَ الكَاتِب الكِتَاب — The observer and the writer opened the book (وَالكَاتِب shown joined).
 * Every word is unlocked by L2-4 and plays an existing clip. Beats 1, 2, 3, 4, 6 and 7 carry the owner's
 * brief verbatim; Beat 5's questions and feedback are routine copy (Arabic as `{kind:id}` tokens).
 */
export const L2_P: LessonManifest = {
  id: "L2-P",
  steps: [
    // 1. Passage setup: the three Chapter 2 roots in neutral ink (each a root popover); nothing from the story.
    {
      kind: "preview",
      rootIds: ["alm", "hfz", "nzr"],
      note: "You've learned every {root} and {pattern} in Chapters 1 and 2. Next, you'll read a short three-sentence Arabic scene using only words you already know. You'll read it one sentence at a time, tapping any word to hear it, then answer two quick questions. Finally, you'll read the whole passage with the English and the {root} and {pattern} highlights unlocked.",
    },
    // 2–4. Guided reads: one sentence each, tap-to-hear words, "Hear the whole sentence" (word 0 first,
    // shown rightmost). No English before the comprehension check: it unlocks in the full passage (Beat 6).
    {
      kind: "sentence_read",
      sentence: 0,
      note: "Read this first sentence from right to left. Tap any word to hear it, then continue when you've got the gist.",
    },
    {
      kind: "sentence_read",
      sentence: 1,
      note: "Read the next sentence from right to left. Tap any word to hear it, then continue when you've got the gist.",
    },
    {
      kind: "sentence_read",
      sentence: 2,
      note: "Read the final sentence from right to left to complete the scene. Tap any word to hear it, then continue when you've got the gist.",
    },
    // 5. Comprehension: two story questions, one at a time, each above its tap-to-hear sentence (no English).
    {
      kind: "story_check",
      questions: [
        {
          sentence: 1,
          prompt: "What does this sentence tell you about the book?",
          choices: ["The book is kept safe at the landmark", "The book is open at the landmark", "The book is written in the office"],
          hint: "Look at the word right after {wordref:kitab}: {wordref:mahfuz} comes from {root:hfz} and describes something kept safe, and {fi} {wordref:malam} tells you where.",
          onCorrect: "Right—{wordref:mahfuz} means protected, so the book is kept safe {fi} {wordref:malam}, at the landmark.",
        },
        {
          sentence: 2,
          prompt: "Who opened the book?",
          choices: ["The observer and the writer", "The guardian and the scholar", "The writer and the scholar"],
          hint: "The two words right after {wordref:fataha} name who opened the book: the first comes from {root:nzr}, and the one joined to {wa} comes from {root:ktb}.",
          onCorrect: "Exactly—{definiteref:nazir} and {wordref:katib}, linked by {wa}, opened the book together.",
        },
      ],
    },
    // 6. The whole scene: every word tap-to-hear, one "Hear the full passage" (every sentence in reading
    // order), one Show / Hide English, and the roots-and-patterns highlight (off at first; the key shows only while on).
    {
      kind: "story_read",
      fullPassage: true,
      highlight: true,
      note: "Read the full scene from start to finish. Tap any word if you want a quick reminder, or listen to the whole passage straight through. The English and the {root} and {pattern} highlights are unlocked now.",
    },
    // 7. Chapter 2 summary: the three families as one root-to-family stack (root on top, one row per word).
    {
      kind: "family_compare",
      families: [
        { rootId: "alm", wordIds: ["alima", "alim", "malam", "malum"] },
        { rootId: "hfz", wordIds: ["hafiza", "hafiz", "mahfuz"] },
        { rootId: "nzr", wordIds: ["nazara", "nazir", "manzar"] },
      ],
      stack: {
        subtitle: {
          alm: "Knowing · Knowledge",
          hfz: "Guarding · Keeping safe",
          nzr: "Looking · Seeing",
        },
        rows: {
          alima: { role: "Action", gloss: "He knew" },
          alim: { role: "Person", gloss: "A scholar" },
          malam: { role: "Place pattern", gloss: "A landmark" },
          malum: { role: "Already done", gloss: "Known" },
          hafiza: { role: "Action", gloss: "He guarded" },
          hafiz: { role: "Person", gloss: "A guardian" },
          mahfuz: { role: "Already done", gloss: "Protected" },
          nazara: { role: "Action", gloss: "He looked" },
          nazir: { role: "Person", gloss: "The observer", definite: true },
          manzar: { role: "Place pattern", gloss: "A view" },
        },
      },
      note: "Chapter 2 complete—you just read a connected Arabic passage built from roots and patterns you can now break down on sight.",
    },
  ],
  wrapUp: "That's Chapter 2 done. Keep every word fresh with a quick daily review.",
};
