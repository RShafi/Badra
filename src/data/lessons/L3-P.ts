import type { LessonManifest } from "./types";

/**
 * Lesson 3-P, the Chapter 3 finale "Morning at the Library": the progressive story (SPEC §12T) with four sentences.
 * A calm framing card naming the four Chapter 3 roots; the scene read one line at a time (earlier lines dimmed above
 * the active one, tap-to-hear words, "Hear the sentence" in reading order, the Root lens off at first, no English),
 * with a light story check under every line (the owner's four questions); the whole scene as one victory read
 * ("Hear the whole story", the Root lens, Show / Hide English); and the four Chapter 3 families as one stack.
 * The scene is `LessonNode.story` in `mvpCurriculum.ts` (the owner's text):
 *   1. دَخَلَ الدَّارِس المَكْتَبَة — The learner entered the library.
 *   2. العَالِمَة فِي المَجْلِس مَعَ الكَاتِب — The scholar is in the hall with the writer.
 *   3. جَلَسَ الدَّارِس وَ دَرَسَ الكِتَاب — The learner sat and studied the book (وَدَرَسَ shown joined, one tile).
 *   4. خَرَجَ الدَّارِس مِنَ المَكْتَبَة مَعَ العَالِمَة — The learner left the library with the scholar.
 * Every word is unlocked by L3-5 and plays its own clip. The questions and choices are the brief's; the rest of the
 * copy was written for it and awaits the owner's review (TASKS QA-55).
 */
export const L3_P: LessonManifest = {
  id: "L3-P",
  steps: [
    // 1. Framing: the four Chapter 3 roots in neutral ink (each a root popover); nothing from the story.
    {
      kind: "preview",
      rootIds: ["drs", "jls", "dkhl", "khrj"],
      note: "Read a four-sentence Chapter 3 scene one line at a time, with the Root lens if you want a hint. Answer a quick check after each line, then reveal the English for the whole scene.",
    },
    // 2. Sentence 1 + a light story check (where the learner went).
    {
      kind: "sentence_read",
      sentence: 0,
      note: "Read the first line from right to left. Tap any word to hear it, or toggle the Root lens if you want a nudge.",
      check: {
        prompt: "Where did the learner go?",
        choices: ["The library", "The school"],
        hint: "Turn on the Root lens and tap the last word to see its {root}.",
        onCorrect: "Right—{wordref:dakhala} {definiteref:daris} {definiteref:maktaba}: the learner entered the library.",
      },
    },
    // 3. Sentence 2 (sentence 1 dimmed above) + a light story check (who is in the hall).
    {
      kind: "sentence_read",
      sentence: 1,
      note: "Read the next line from right to left to see who else is here. Tap any word to hear it, or toggle the Root lens if you want a nudge.",
      check: {
        prompt: "Who is in the hall with the writer?",
        choices: ["The scholar", "The guardian"],
        hint: "Turn on the Root lens and tap the first word to see its {root}.",
        onCorrect: "Exactly—{definiteref:alima_f} {fi} {definiteref:majlis}: the scholar is in the hall with the writer.",
      },
    },
    // 4. Sentence 3 (sentences 1–2 dimmed above) + a light story check (what the learner did); وَدَرَسَ is one tile.
    {
      kind: "sentence_read",
      sentence: 2,
      note: "Read the next line from right to left to see what the learner does. Tap any word to hear it, or toggle the Root lens if you want a nudge.",
      check: {
        prompt: "What did the learner do after sitting down?",
        choices: ["Studied the book", "Opened the door"],
        hint: "Turn on the Root lens and tap the word joined to {wa} to see its {root}.",
        onCorrect: "Right—{wordref:jalasa} {definiteref:daris} {waref:darasa} {definiteref:kitab}: the learner sat down and studied the book.",
      },
    },
    // 5. Sentence 4 (sentences 1–3 dimmed above) + a light story check (who left with the learner).
    {
      kind: "sentence_read",
      sentence: 3,
      note: "Read the final line from right to left to see how the morning ends. Tap any word to hear it, or toggle the Root lens if you want a nudge.",
      check: {
        prompt: "Who walked out of the library with the learner?",
        choices: ["The scholar", "The writer"],
        hint: "Turn on the Root lens and tap the word after the last {maa} to see its {root}.",
        onCorrect: "Exactly—{maa} {definiteref:alima_f}: the learner left the library with the scholar.",
      },
    },
    // 6. The victory read: every sentence, "Hear the whole story", the Root lens and Show / Hide English (both off at first).
    {
      kind: "story_read",
      fullPassage: true,
      rootLens: true,
      note: "Read the full scene from start to finish. Listen straight through, toggle the Root lens, or reveal the English to double-check every line.",
    },
    // 7. Chapter 3 summary: the four new families as one root-to-family stack (root on top, one row per word).
    {
      kind: "family_compare",
      families: [
        { rootId: "drs", wordIds: ["darasa", "daris", "dars", "madrasa"] },
        { rootId: "jls", wordIds: ["jalasa", "jalis", "majlis"] },
        { rootId: "dkhl", wordIds: ["dakhala", "dakhil", "madkhal"] },
        { rootId: "khrj", wordIds: ["kharaja", "kharij", "makhraj"] },
      ],
      stack: {
        subtitle: {
          drs: "Studying · Learning",
          jls: "Sitting · Gathering",
          dkhl: "Entering · Inside",
          khrj: "Leaving · Outside",
        },
        rows: {
          darasa: { role: "Action", gloss: "He studied" },
          daris: { role: "Person", gloss: "A learner" },
          dars: { role: "Thing", gloss: "A lesson" },
          madrasa: { role: "Place pattern", gloss: "A school" },
          jalasa: { role: "Action", gloss: "He sat" },
          jalis: { role: "Person", gloss: "Seated" },
          majlis: { role: "Place pattern", gloss: "A hall" },
          dakhala: { role: "Action", gloss: "He entered" },
          dakhil: { role: "Person", gloss: "Entering / inside" },
          madkhal: { role: "Place pattern", gloss: "An entrance" },
          kharaja: { role: "Action", gloss: "He left" },
          kharij: { role: "Person", gloss: "Leaving / outside" },
          makhraj: { role: "Place pattern", gloss: "An exit" },
        },
      },
      note: "Chapter 3 complete—you just read a whole morning in Arabic, built from four new {root|roots}, the quiet {tamarbuta} ending and two new glue words.",
    },
  ],
  wrapUp: "That's Chapter 3 done. Keep every word fresh with a quick daily review.",
};
