import type { LessonManifest } from "./types";

/**
 * Lesson 2-3: one new letter, ظ, and the root ح-ف-ظ (guarding). The learner hears حَفِظَ, حَافِظ and مَحْفُوظ,
 * meets heavy ظ (with the ذَلَّ / ظَلَّ ear contrast) next to ح dropping its tail at the start of a word, spots
 * both inside حَفِظَ, spells حَفِظَ by ear, deduces حَافِظ from كَاتِب and عَالِم (person) and places its ا,
 * deduces مَحْفُوظ from مَكْتُوب and مَعْلُوم (already done), finds the root inside مَحْفُوظ, then a blind ح-ف-ظ
 * payoff (the FSRS signal for all three new words), the vetted phrase الكِتَاب مَحْفُوظ فِي المَكْتَب (existing
 * clips only) and the ح-ف-ظ family, one pattern per row. Old L2-3 introduced no glue word (L2-4 teaches مِنْ
 * itself; L2-P needs nothing from L2-3 but its words). Every line of copy is the human-written brief, verbatim
 * (Arabic as `{kind:id}` tokens; `{wordref:id}` popovers only on supporting words, never on a drill's target or
 * a word still to be deduced). ظ is letter (and glossary term) `dha`.
 */
export const L2_3: LessonManifest = {
  id: "L2-3",
  steps: [
    // 1. Preview: tap-to-hear tiles, حَفِظَ on the right (played first, "He guarded"); حَافِظ and مَحْفُوظ read
    // "New word" (deduced later). Its copy names the new root, so it teaches ح-ف-ظ.
    {
      kind: "preview",
      words: ["hafiza", "hafiz", "mahfuz"],
      introducesRoot: "hfz",
      note: "Time for a new {root}: {root:hfz}, built around guarding and keeping things safe. Tap each word to hear it.",
    },
    // 2. Meet ظ and the start-of-word ح: two balanced cards (isolated letters, neutral ink), then a full-width
    // ذَلَّ / ظَلَّ "Hear the difference" strip under both.
    {
      kind: "teach_letter",
      letters: ["dha", "hha"],
      contrast: "dha",
      // Ear-only framing: the learner hears light vs. heavy th, and is not expected to know ذ yet.
      contrastNote: "Just listen for the light vs. heavy th—you've heard the light one in {hatha}.",
      contrastLabels: { plain: "light th", hard: "heavy th (new)" },
      isolatedOnly: true,
      // The ḥa card's copy names its start / middle shapes, so its card shows them as a labeled strip too.
      forms: { hha: ["start", "middle"] },
      note: "Meet one new letter—{dha} ({letter:dha})—and see how {hha} ({letter:hha}) changes when it starts a word. Tap each letter to hear it.",
      cards: {
        dha: "Start with the th in this. Keep your tongue tip at your teeth and draw the back of your tongue slightly back.",
        hha: "You met {hha} at the end of {wordref:fataha}. At the start or middle of a word, it drops its tail and stays flat: {start:hha} / {middle:hha}.",
      },
    },
    // 3. Spot ظ at the end of حَفِظَ (tiles in their joined shapes; no popover: حَفِظَ is spelled by ear next).
    {
      kind: "letter_spot",
      wordId: "hafiza",
      letters: ["dha"],
      joinedTiles: true,
      note: "Tap the {dha} inside {word:hafiza}.",
      hint: "Look on the left end of the word for the loop with a tall vertical stick and one dot above it.",
      onCorrect: "Nice—{dha} keeps its tall stick and single dot no matter where it sits in a word.",
    },
    // 4. Spot the start-of-word حـ in حَفِظَ.
    {
      kind: "letter_spot",
      wordId: "hafiza",
      letters: ["hha"],
      joinedTiles: true,
      note: "Tap the {hha} inside {word:hafiza}.",
      hint: "Look on the right side of the word—at the start, {hha} drops its lower curve and sits flat as {start:hha} with no dots.",
      onCorrect: "Right—without its tail, {hha} sits flat on the line as {start:hha}, still with zero dots.",
    },
    // 5. Build حَفِظَ by ear from its bare letters: sound + meaning only, the spelling shows after the last tile.
    {
      kind: "word_build",
      wordId: "hafiza",
      tiles: "letters",
      hideTarget: true,
      meaning: "He guarded / kept safe",
      note: "Listen, then tap the letters. Start on the right.",
      // The one footnote that explains the under-dot symbols ẓ / ḥ (no Arabic: no spelling leak).
      footnote: "In pronunciation guides, a dot underneath like ẓ or ḥ marks a deep sound. Even though it's written ẓ, it sounds like a heavy th in standard Arabic—and shifts to a heavy z in many everyday dialects.",
      hint: "Start on the right with {hha}, then {fa} (from {wordref:fataha}), and finish on the left with {dha}.",
      onCorrect: "Nice—{wordref:hafiza} means to guard or keep safe, including keeping words safe in your memory.",
    },
    // 6. Deduction: كَاتِب and عَالِم above حَافِظ (person pattern, new root); the new word stays ink until Check.
    {
      kind: "decode_word",
      wordId: "hafiz",
      compareWith: ["katib", "alim"],
      plainUntilCheck: true,
      // No visual tell: equal-length choices, the answer in the middle here and last in Beat 8.
      choices: ["Something protected", "A guardian", "A landmark"],
      answer: "A guardian",
      fixedOrder: true,
      note: "Compare {wordref:katib} and {wordref:alim} with {word:hafiz}. Same {pattern}, new {root}—what does {word:hafiz} mean?",
      hint: "Look at the green {alif} right after the first {root} letter—that {pattern} names the person who does the action.",
      onCorrect: "Exactly—someone who guards or keeps something safe, including someone who has memorized a text by heart.",
    },
    // 7. Analogy Mirror: place the ا in حَفِظَ to make حَافِظ (silent Check, then colors + key; tap to hear it).
    {
      kind: "analogy_mirror",
      from: "hafiza",
      wordId: "hafiz",
      insert: "alif",
      // Silent on Check: the finished word plays from its own speaker button.
      tapToPlayOnly: true,
      note: "Turn {wordref:hafiza} into the word for guardian by adding one {pattern} letter.",
      hint: "Drop {alif} right after {hha} to shift from the action to the person doing it.",
      onCorrect: "Right—adding {alif} turns the action ({wordref:hafiza}) into the person ({wordref:hafiz}).",
    },
    // 8. Deduction: مَكْتُوب and مَعْلُوم above مَحْفُوظ (already-done pattern); the new word stays ink until Check.
    {
      kind: "decode_word",
      wordId: "mahfuz",
      compareWith: ["maktub", "malum"],
      plainUntilCheck: true,
      choices: ["A guardian", "He guarded", "Protected"],
      answer: "Protected",
      fixedOrder: true,
      note: "Compare {wordref:maktub} and {wordref:malum} with {word:mahfuz}. What does {word:mahfuz} mean?",
      hint: "Look for {cluster:mahfuz:0} at the start and {waw} near the end—that {pattern} describes something already done.",
      onCorrect: "Spot on—something already guarded or kept safe, with {hha} sitting flat in the middle as {middle:hha}.",
    },
    // 9. Root spotter on مَحْفُوظ: the middle ـحـ and the final ظ are root, مَـ and و are pattern.
    {
      kind: "root_spot",
      wordId: "mahfuz",
      note: "Tap the three {root} letters inside {word:mahfuz}.",
      hint: "Skip the {pattern} letters {cluster:mahfuz:0} at the front and {waw} near the end—look for {hha}, {fa}, and {dha}.",
      // The brief's on-reveal line opens with praise ("Sharp eye"), so it shows after a right answer only.
      onCorrect: "Sharp eye—{cluster:mahfuz:0} and {waw} belong to the {pattern}, and the {root:hfz} root sits right between them.",
    },
    // 10. Blind payoff: the ح-ف-ظ words against L2-1 / L2-2 / Chapter 1 foils (the FSRS signal for all three).
    {
      kind: "payoff",
      words: ["hafiza", "hafiz", "mahfuz"],
      foils: ["alim", "malum", "fataha"],
      tapToPlayOnly: true,
      note: "Which word did you hear?",
      hint: "Listen for breathy {hha} and heavy {dha}, then check whether you hear short vowels, a long ā, or a long ū.",
      onCorrect: "Got it!",
    },
    // 11. Phrase payoff: the vetted الكِتَاب مَحْفُوظ فِي المَكْتَب (no new glue word; every word has its own clip).
    {
      kind: "phrase_read",
      wordId: "mahfuz",
      // Active check: مَحْفُوظ (1) only plays before Check; the other three words open their popovers. Every choice
      // has the same already-done pattern, so the root decides.
      wholeClip: true,
      lockedWordIndices: [1],
      prompt: "Complete the translation.",
      note: "Tap older words to peek.",
      blankTemplate: "The book is _____ in the office.",
      choices: ["protected", "written", "open"],
      answer: "protected",
      hint: "The word after {definiteref:kitab} uses the {root:hfz} {root}.",
      onCorrect: "{definiteref:kitab} {wordref:mahfuz} {fi} {definiteref:maktab} means: the book is protected in the office.",
    },
    // 12. Wrap-up: the ح-ف-ظ family as a root-to-family stack (root on top, one row per word, then the key).
    {
      kind: "family_compare",
      families: [{ rootId: "hfz", wordIds: ["hafiza", "hafiz", "mahfuz"] }],
      stack: {
        subtitle: "Guarding · Keeping safe",
        rows: {
          hafiza: { role: "Action", gloss: "He guarded" },
          hafiz: { role: "Person", gloss: "A guardian" },
          mahfuz: { role: "Already done", gloss: "Protected" },
        },
      },
      note: "Tap each word to hear how the same three {root} letters sound in all three. Next, heavy {dha} comes right back in Lesson 2-4 with one new letter.",
    },
  ],
};
