import type { LessonManifest } from "./types";

/**
 * Lesson 3-1, the Chapter 3 opener: two new letters, د and س, and the root د-ر-س (studying). The learner hears
 * دَرَسَ, دَارِس and دَرْس, meets د (a non-connecting letter, like ا و ر) and س (which joins forward), sees that
 * دَرَسَ never joins at all, spots س inside it, spells it by ear, deduces دَارِس from كَاتِب and عَالِم (person)
 * and places its ا (a long ā, with a kasra under the ر), spells دَرْس by ear from its voweled clusters (the same
 * three letters with a sukun on a tile), tells دَرَسَ (da-ra-sa) from دَرْس (one beat) by ear, meets الدَّارِس on its own
 * no-test beat (the silent ل and the shadda, next to الكَاتِب), finds the root inside it, then a blind payoff, the phrase
 * دَرَسَ الدَّارِس الكِتَاب and the د-ر-س family. The copy follows the Chapter 2 style; it was written for the 2026-12-13
 * brief and revised after the owner's L3-1 reviews (TASKS QA-60, QA-64). Arabic only as `{kind:id}` tokens; `{wordref:id}` popovers only on
 * supporting words, never on a drill's target or a word still to be deduced. دَرَسَ and دَرْس share their bare
 * letters, so they only ever appear side by side fully voweled, in Beat 9's ear check (`sameLetters`).
 */
export const L3_1: LessonManifest = {
  id: "L3-1",
  steps: [
    // 1. Preview: tap-to-hear tiles; دَارِس reads "New word" (deduced later). Its copy names the new root.
    {
      kind: "preview",
      words: ["darasa", "daris", "dars"],
      introducesRoot: "drs",
      note: "Welcome to Chapter 3. Your first new {root} is {root:drs}, built around studying and learning. Tap each word to hear it.",
    },
    // 2. Meet د and س: two balanced cards. د states its joining rule; س shows its start / middle shapes.
    {
      kind: "teach_letter",
      letters: ["dal", "sin"],
      isolatedOnly: true,
      forms: { sin: ["start", "middle"] },
      joins: ["dal"],
      note: "Meet two new letters: {dal} ({letter:dal}) and {sin} ({letter:sin}). Tap each letter to hear it.",
      cards: {
        dal: "Sounds like the d in desk. Like {alif}, {waw} and {ra}, {dal} connects on the right but always leaves a clean break after it.",
        sin: "Sounds like the s in sun: three small teeth on a curved base. Unlike {dal}, {sin} joins the letter after it and drops its tail: {start:sin} / {middle:sin}.",
      },
    },
    // 3. Two non-connecting letters in a row: د never joins the ر after it, so دَرَسَ stays in pieces.
    {
      kind: "connect_break",
      wordId: "darasa",
      position: 0,
      note: "Look at {word:darasa}. Does {dal} join the {ra} after it?",
      hint: "{dal|Dal} is a non-connecting letter, just like {ra}: it always leaves a clean break after it.",
      onCorrect: "{dal|Dal} and {ra} are both non-connecting letters, so every letter in {wordref:darasa} stands on its own.",
    },
    // 4. Spot س at the end of دَرَسَ (tiles in their joined shapes; no popover: دَرَسَ is spelled by ear next).
    {
      kind: "letter_spot",
      wordId: "darasa",
      letters: ["sin"],
      joinedTiles: true,
      note: "Tap the {sin} inside {word:darasa}.",
      hint: "Look on the left end of the word for the three small teeth on a curved base.",
      onCorrect: "{sin|Sin} ends {wordref:darasa} with its three teeth and its full curved tail.",
    },
    // 5. Build دَرَسَ by ear from its bare letters: sound + meaning only, the spelling shows after the last tile.
    {
      kind: "word_build",
      wordId: "darasa",
      tiles: "letters",
      hideTarget: true,
      meaning: "He studied",
      note: "Listen, then fill the slots from right to left.",
      hint: "Start on the right with {dal}, then {ra}, and finish on the left with {sin}.",
      onCorrect: "Together, {dal}, {ra} and {sin} carry the core idea of studying in {wordref:darasa}.",
    },
    // 6. Deduction: كَاتِب and عَالِم above دَارِس (person pattern, new root); the new word stays ink until Check.
    {
      kind: "decode_word",
      wordId: "daris",
      compareWith: ["katib", "alim"],
      plainUntilCheck: true,
      choices: ["A lesson", "A learner", "He studied"],
      answer: "A learner",
      fixedOrder: true,
      note: "What does {word:daris} mean? Compare {wordref:katib} and {wordref:alim}: same {pattern}, new {root}.",
      hint: "Look at the {alif} right after the first {root} letter and the short i after the second. That {pattern} names the person doing the action.",
      onCorrect: "{wordref:daris} has the same {pattern} as {wordref:katib} and {wordref:alim}, so it names the person who studies: a learner.",
    },
    // 7. Analogy Mirror: place the ا in دَرَسَ to make دَارِس (silent Check, then colors + key; tap to hear it). The
    //    copy names both changes: the ا's long ā and the kasra (short i) the ر takes.
    {
      kind: "analogy_mirror",
      from: "darasa",
      wordId: "daris",
      insert: "alif",
      tapToPlayOnly: true,
      note: "Place one letter to turn {wordref:darasa} into learner. The new letter makes a long ā, and {ra} takes a {kasra}, a short i.",
      hint: "Drop {alif} right after {dal}: that makes the long ā, and the {kasra} under {ra} gives the short i, dā-ris.",
      onCorrect: "{alif|Alif} after {dal} makes the long ā and the {kasra} under {ra} makes the short i, so the action {wordref:darasa} becomes the person {wordref:daris}.",
    },
    // 8. Spell دَرْس by ear from its voweled clusters (دَ رْ س: the sukun sits on a tile), from its sound and meaning
    //    only; the word shows after the last tile. Unlike Beat 5's bare letters, the vowels are part of the answer. A
    //    one-line action, then a one-sentence sukun callout (QA-64: the task reads first, never a wall of text).
    {
      kind: "word_build",
      wordId: "dars",
      hideTarget: true,
      meaning: "A lesson",
      callout: {
        vowel: "sukun",
        wordId: "dars",
        text: "The small circle ({vowel:sukun}) is a {sukun}: no vowel, so you stop right on the letter.",
      },
      note: "Listen, then spell the word for a lesson, right to left.",
      hint: "Start on the right with {dal}, then the {ra} that carries the {sukun}, and finish with {sin} on the left.",
      onCorrect: "That spells {wordref:dars}: {dal}, then {ra} with its {sukun}, then {sin}.",
    },
    // 9. Ear check: دَرَسَ (three short beats) against دَرْس (one beat), both fully voweled (Arabic only until Check).
    {
      kind: "vowel_contrast",
      wordId: "dars",
      options: ["darasa", "dars"],
      sameLetters: true,
      fixedOrder: true,
      tapToPlayOnly: true,
      note: "Listen. Is it three beats, da-ra-sa, or one, dars?",
      hint: "Count the beats. {wordref:darasa} has a vowel on every letter: da-ra-sa. The {sukun} on {ra} makes {wordref:dars} one beat.",
      onCorrect: "That was {wordref:dars}: the {sukun} on {ra} makes it one beat, while {wordref:darasa} has three.",
    },
    // 10. No-test beat: meet الدَّارِس before spotting its root (QA-64: the silent ل and the shadda never first appear
    //     inside a quiz). الكَاتِب (clear l) next to الدَّارِس (held d), both tap-to-hear in neutral ink.
    {
      kind: "teach_sun_letter",
      wordId: "daris",
      contrastWith: "katib",
      contrastLabels: { plain: "Hear the l", hard: "Hold the d" },
      note: "Before {dal}, the {lam} in {al} goes silent—you hear ad-dāris, not al-dāris. The tiny w mark ({vowel:shadda}) above {dal} means hold that sound a beat longer.",
    },
    // 11. Root spotter on الدَّارِس: الـ plain ink, the root gold, the ا green.
    {
      kind: "root_spot",
      wordId: "daris",
      definite: true,
      note: "Tap the 3 {root} letters in {definite:daris}.",
      hint: "Skip {al} at the front: it is never part of the {root}.",
      onCorrect: "Even with {al} in front and {alif} in the middle, {root:drs} is right there inside {definiteref:daris}.",
    },
    // 12. Blind payoff: دَارِس and دَرْس against Chapter 1 and 2 foils (a payoff round never offers two words that
    //     share their bare letters, so دَرَسَ stays out).
    {
      kind: "payoff",
      words: ["daris", "dars"],
      foils: ["nazir", "kataba", "kitab"],
      tapToPlayOnly: true,
      note: "Which word did you hear?",
      roundHints: {
        daris: "Listen for the long ā right after the d: dāris.",
        dars: "Listen for one quick beat with no vowel after the r: dars.",
      },
      onCorrect: "Nice ear!",
    },
    // 13. Phrase payoff: دَرَسَ الدَّارِس الكِتَاب (every word has its own clip).
    {
      kind: "phrase_read",
      wordId: "darasa",
      note: "Read this phrase from right to left. Tap any word or hear the whole phrase, then check the English.",
    },
    // 14. Wrap-up: the د-ر-س family as a root-to-family stack.
    {
      kind: "family_compare",
      families: [{ rootId: "drs", wordIds: ["darasa", "daris", "dars"] }],
      stack: {
        subtitle: "Studying · Learning",
        rows: {
          darasa: { role: "Action", gloss: "He studied" },
          daris: { role: "Person", gloss: "A learner" },
          dars: { role: "Thing", gloss: "A lesson" },
        },
      },
      note: "You just grew the {root:drs} family: an action, a person and a thing from the same three letters. Next, you'll meet a new ending on some familiar words.",
    },
  ],
};
