import type { LessonManifest } from "./types";

/**
 * Lesson 2-P, the Chapter 2 finale: the 6-beat progressive story (SPEC §12T). A calm framing card naming the
 * three Chapter 2 roots; the three-sentence scene read one line at a time (earlier lines dimmed above the active
 * one, tap-to-hear words, "Hear the sentence" in reading order, the Root lens off at first, no English), with a
 * light story check under the first and the last line; the whole scene as one victory read ("Hear the whole
 * story", the Root lens, Show / Hide English); and the three Chapter 2 families as one root-to-family stack.
 * The scene is `LessonNode.story` in `mvpCurriculum.ts`:
 *   1. النَّاظِر فِي المَعْلَم — The observer is at the landmark.
 *   2. الكِتَاب مَحْفُوظ فِي المَعْلَم — The book is protected at the landmark.
 *   3. فَتَحَ النَّاظِر وَ الكَاتِب الكِتَاب — The observer and the writer opened the book (وَالكَاتِب shown joined).
 * Every word is unlocked by L2-4 and plays an existing clip. Beats 1, 3 and 5 and the summary carry the owner's
 * brief verbatim; the story checks are routine copy (Arabic as `{kind:id}` tokens).
 */
export const L2_P: LessonManifest = {
  id: "L2-P",
  steps: [
    // 1. Framing: the three Chapter 2 roots in neutral ink (each a root popover); nothing from the story.
    {
      kind: "preview",
      rootIds: ["alm", "hfz", "nzr"],
      note: "Time to put Chapter 2 to work. You'll read a short three-sentence Arabic scene one line at a time—toggle the Root lens anytime if you want a hint, answer two quick checks as the scene unfolds, and unlock the full English once the scene is complete.",
    },
    // 2. Sentence 1 + a light story check (where the scene takes place).
    {
      kind: "sentence_read",
      sentence: 0,
      note: "Read the first line from right to left. Tap any word to hear it, or toggle the Root lens if you want a nudge.",
      check: {
        prompt: "Where does this first line take place?",
        choices: ["At the landmark", "In the office", "At the door"],
        hint: "Turn on the Root lens and tap the word after {fi}: {wordref:malam} comes from {root:alm}, and the {cluster:malam:0} at its start marks a place.",
        onCorrect: "Right—{definiteref:nazir} is {fi} {wordref:malam}, so the observer is at the landmark.",
      },
    },
    // 3. Sentence 2: the scene unfolds (sentence 1 dimmed above), pure reading, no question.
    {
      kind: "sentence_read",
      sentence: 1,
      note: "Read the next line from right to left to see what happens next. Tap any word to hear it, or toggle the Root lens if you want a nudge.",
    },
    // 4. Sentence 3 (sentences 1–2 dimmed above) + a light story check (how the scene resolves).
    {
      kind: "sentence_read",
      sentence: 2,
      note: "Read the final line from right to left to see how the scene ends. Tap any word to hear it, or toggle the Root lens if you want a nudge.",
      check: {
        prompt: "Who opened the book?",
        choices: ["The observer and the writer", "The guardian and the scholar", "The writer and the scholar"],
        hint: "Turn on the Root lens and tap the two words right after {wordref:fataha}: the first comes from {root:nzr}, and the one joined to {wa} comes from {root:ktb}.",
        onCorrect: "Exactly—{definiteref:nazir} and {wordref:katib}, linked by {wa}, opened the book together.",
      },
    },
    // 5. The victory read: every sentence, "Hear the whole story", the Root lens and Show / Hide English (both off at first).
    {
      kind: "story_read",
      fullPassage: true,
      rootLens: true,
      note: "Read the full scene from start to finish. Listen straight through, toggle the Root lens, or reveal the English to double-check every line.",
    },
    // 6. Chapter 2 summary: the three families as one root-to-family stack (root on top, one row per word).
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
