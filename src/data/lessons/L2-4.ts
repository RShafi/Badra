import type { LessonManifest } from "./types";

/**
 * Lesson 2-4: two new letters, ن and ر, and the root ن-ظ-ر (looking). The learner hears نَظَرَ, نَاظِر and
 * مَنْظَر, meets ن and ر, spots ن inside نَظَرَ, spells نَظَرَ by ear, deduces نَاظِر from كَاتِب and حَافِظ
 * (person), hears the sun-letter blend الكَاتِب / النَّاظِر (an-nāẓir), tells نَاظِر from النَّاظِر by ear,
 * deduces مَنْظَر from مَكْتَب and مَعْلَم (place), finds the root inside النَّاظِر (الـ plain, ا green), then a
 * blind ن-ظ-ر payoff (the FSRS signal for all three new words), the vetted phrase هٰذَا مَنْظَر مَعْلُوم
 * (existing clips only) and the ن-ظ-ر family as a root-to-family stack. Old L2-4's glue مِنْ and مِنْظَار are
 * dropped: L2-P needs neither. Every line of copy is the human-written brief, verbatim (Arabic as `{kind:id}`
 * tokens: النَّاظِر is `{definite:nazir}`; ظ is letter and glossary term `dha`; `{wordref:id}` popovers only
 * on supporting words, never on a drill's target or a word still to be deduced).
 */
export const L2_4: LessonManifest = {
  id: "L2-4",
  steps: [
    // 1. Preview: tap-to-hear tiles, نَظَرَ on the right (played first, "He looked"); نَاظِر and مَنْظَر read
    // "New word" (deduced later). Its copy names the new root, so it teaches ن-ظ-ر.
    {
      kind: "preview",
      words: ["nazara", "nazir", "manzar"],
      introducesRoot: "nzr",
      note: "Your final {root} in Chapter 2 is {root:nzr}, built around looking and seeing—bringing back heavy {dha} alongside {nun}. Tap each word to hear it.",
    },
    // 2. Meet ن and ر: two balanced cards (isolated letters, neutral ink); the ن card also shows its start /
    // middle shapes, which its copy names. ر is new in this lesson (no earlier lesson uses it).
    {
      kind: "teach_letter",
      letters: ["nun", "ra"],
      isolatedOnly: true,
      forms: { nun: ["start", "middle"] },
      // The ر card states its joining rule (connects on the right, a clean break after it).
      joins: ["ra"],
      note: "Meet two clean, familiar sounds to complete {root:nzr}. Tap each letter to hear it.",
      cards: {
        nun: "Sounds just like the n in noon. At the start or middle of a word, {nun} shrinks to a small tooth with one dot above: {start:nun} / {middle:nun} (opposite of {ba}, whose dot sits below).",
        ra: "A light, quick tap of the tip of your tongue—like the quick tt in butter. Like {alif} and {waw}, {ra} connects on the right but leaves a clean break after it.",
      },
    },
    // 3. Spot the start-of-word نـ in نَظَرَ (tiles in their joined shapes; no popover: نَظَرَ is spelled by ear next).
    {
      kind: "letter_spot",
      wordId: "nazara",
      letters: ["nun"],
      joinedTiles: true,
      note: "Tap the {nun} inside {word:nazara}.",
      hint: "Look on the right side of {word:nazara} for the small starter tooth with a single dot above it.",
      onCorrect: "Nice—{nun} starts {word:nazara} as a small tooth with one dot on top before connecting straight into {dha}.",
    },
    // 4. Build نَظَرَ by ear from its bare letters: sound + meaning only, the spelling shows after the last tile.
    {
      kind: "word_build",
      wordId: "nazara",
      tiles: "letters",
      hideTarget: true,
      meaning: "He looked",
      note: "Tap the letters to build the Arabic word for he looked. Remember, the first slot is on the right.",
      hint: "Start on the right with {nun}, add heavy {dha} in the middle, and finish on the left with {ra}.",
      onCorrect: "Right—{word:nazara} combines {nun}, heavy {dha}, and {ra} to carry the core idea of looking.",
    },
    // 5. Deduction: كَاتِب and حَافِظ above نَاظِر (person pattern, new root); the new word stays ink until Check.
    {
      kind: "decode_word",
      wordId: "nazir",
      compareWith: ["katib", "hafiz"],
      plainUntilCheck: true,
      // The answer is never first and never in the same slot twice (middle here, last in Beat 8).
      choices: ["A view or scene", "An observer (someone looking)", "He looked"],
      answer: "An observer (someone looking)",
      fixedOrder: true,
      note: "Compare {wordref:katib} and {wordref:hafiz} with {word:nazir}. Same {pattern}, new {root}—what does {word:nazir} mean?",
      hint: "Look for the green {alif} right after the first {root} letter—that {pattern} names the person doing the action.",
      onCorrect: "Exactly—adding {alif} after {nun} turns the action of looking into an observer or onlooker.",
    },
    // 6. The sun-letter blend: الكَاتِب (clear l) next to النَّاظِر (blended l), both tap-to-hear in neutral ink.
    {
      kind: "teach_sun_letter",
      wordId: "nazir",
      contrastWith: "katib",
      contrastLabels: { plain: "clear l", hard: "blended l" },
      note: "When {al} sits before {nun}, the {lam} goes silent and blends straight into {nun}—so {definite:nazir} sounds like an-nāẓir, not al-nāẓir. That small w-shaped mark above {nun} tells you to hold the n sound slightly longer, like the double n in unnatural.",
      footnote: "The {lam} is still written in {article} so you can always spot the word 'the' on the page—your voice just glides straight into {nun}.",
    },
    // 7. Sound and sight: hear النَّاظِر, pick it next to نَاظِر (Arabic only until Check).
    {
      kind: "article_contrast",
      wordId: "nazir",
      fixedOrder: true,
      tapToPlayOnly: true,
      note: "Listen closely—which word did you hear?",
      hint: "Listen at the very start for the doubled an-n sound—that tells you {al} is attached to {word:nazir}, even though the {lam} stays silent.",
      onCorrect: "Sharp ear—that held an-n opening is {al} blending smoothly into {word:nazir} to mean the observer.",
    },
    // 8. Deduction: مَكْتَب and مَعْلَم above مَنْظَر (place pattern); the new word stays ink until Check.
    {
      kind: "decode_word",
      wordId: "manzar",
      compareWith: ["maktab", "malam"],
      plainUntilCheck: true,
      // مَكْتَب is captioned by its place sense (as in L2-2's place deduction), never "Desk".
      compareGloss: { maktab: "Office" },
      choices: ["An observer", "He looked", "A view or scene"],
      answer: "A view or scene",
      fixedOrder: true,
      note: "Compare {wordref:maktab} and {wordref:malam} with {word:manzar}. What does {word:manzar} mean?",
      hint: "Look at the {cluster:manzar:0} prefix at the front—just like in {wordref:maktab} and {wordref:malam}, that {pattern} points to a place tied to the action.",
      onCorrect: "Right—literally a place you look at, which in Arabic means a view, sight, or scene.",
    },
    // 9. Root spotter on النَّاظِر: الـ plain ink, the held نَّ / ظِ / ر gold root, the ا green pattern.
    {
      kind: "root_spot",
      wordId: "nazir",
      definite: true,
      note: "Tap the three {root} letters inside {definite:nazir}.",
      hint: "Skip {al} at the front and the long {alif} pattern letter—look for {nun}, {dha}, and {ra}.",
      // The brief's on-reveal line opens with praise ("Nice work"), so it shows after a right answer only.
      onCorrect: "Nice work—even with {al} blended onto the front and {alif} stretching the {pattern}, {nun}, {dha}, and {ra} still stand out as gold {root:nzr}.",
    },
    // 10. Blind payoff: the ن-ظ-ر words (النَّاظِر with its blend) against L2-3 / L2-2 foils; the FSRS signal for all three.
    {
      kind: "payoff",
      words: ["nazara", "nazir", "manzar"],
      definite: ["nazir"],
      foils: ["hafiza", "hafiz", "malam"],
      tapToPlayOnly: true,
      note: "Which word did you hear?",
      hint: "Listen for {nun}, heavy {dha}, and {ra}—then check whether you hear short vowels, the blended an-n opening, or the {cluster:manzar:0} prefix.",
      onCorrect: "Nice ear!",
    },
    // 11. Phrase payoff: the vetted هٰذَا مَنْظَر مَعْلُوم (no new glue word; every word has its own clip).
    {
      kind: "phrase_read",
      wordId: "manzar",
      note: "Read this phrase from right to left. Tap any word or hear the whole phrase, then check the English.",
    },
    // 12. Wrap-up: the ن-ظ-ر family as a root-to-family stack (root on top, one row per word, then the key).
    {
      kind: "family_compare",
      families: [{ rootId: "nzr", wordIds: ["nazara", "nazir", "manzar"] }],
      stack: {
        subtitle: "Looking · Seeing",
        rows: {
          nazara: { role: "Action", gloss: "He looked" },
          nazir: { role: "Person", gloss: "The observer", definite: true },
          manzar: { role: "Place", gloss: "A view or scene" },
        },
      },
      note: "You just completed the {root:nzr} family and finished every new {root} in Chapter 2. Next up, you'll read a short Arabic passage combining everything you've learned so far.",
    },
  ],
};
