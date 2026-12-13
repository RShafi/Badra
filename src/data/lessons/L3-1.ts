import type { LessonManifest } from "./types";

/**
 * Lesson 3-1, the Chapter 3 opener: two new letters, د and س, and the root د-ر-س (studying). The learner hears
 * دَرَسَ, دَارِس and دَرْس, meets د (a non-connecting letter, like ا و ر) and س (which joins forward), sees that
 * دَرَسَ never joins at all, spots س inside it, spells it by ear, deduces دَارِس from كَاتِب and عَالِم (person)
 * and places its ا, builds دَرْس (the same three letters with a sukun), finds the root inside الدَّارِس (a sun-
 * letter blend, like النَّاظِر), then a blind payoff, the phrase دَرَسَ الدَّارِس الكِتَاب and the د-ر-س family.
 * The copy follows the Chapter 2 style; it was written for the 2026-12-13 brief and awaits the owner's review
 * (TASKS QA-55). Arabic only as `{kind:id}` tokens; `{wordref:id}` popovers only on supporting words, never on a
 * drill's target or a word still to be deduced. دَرَسَ and دَرْس read the same without harakat, so no step offers
 * both as options.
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
      onCorrect: "Right—{dal} and {ra} are both non-connecting letters, so every letter in {wordref:darasa} stands on its own.",
    },
    // 4. Spot س at the end of دَرَسَ (tiles in their joined shapes; no popover: دَرَسَ is spelled by ear next).
    {
      kind: "letter_spot",
      wordId: "darasa",
      letters: ["sin"],
      joinedTiles: true,
      note: "Tap the {sin} inside {word:darasa}.",
      hint: "Look on the left end of the word for the three small teeth on a curved base.",
      onCorrect: "Nice—{sin} ends {wordref:darasa} with its three teeth and its full curved tail.",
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
      onCorrect: "Right—{wordref:darasa} puts {dal}, {ra} and {sin} together to carry the core idea of studying.",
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
      note: "Compare {wordref:katib} and {wordref:alim} with {word:daris}. Same {pattern}, new {root}—what does {word:daris} mean?",
      hint: "Look at the {alif} right after the first {root} letter and the short i after the second. That {pattern} names the person doing the action.",
      onCorrect: "Exactly—{wordref:daris} has the same {pattern} as {wordref:katib} and {wordref:alim}, so it names the person who studies: a learner.",
    },
    // 7. Analogy Mirror: place the ا in دَرَسَ to make دَارِس (silent Check, then colors + key; tap to hear it).
    {
      kind: "analogy_mirror",
      from: "darasa",
      wordId: "daris",
      insert: "alif",
      tapToPlayOnly: true,
      note: "Turn {wordref:darasa} into the word for learner by adding one {pattern} letter.",
      hint: "Drop {alif} right after {dal} to shift from the action to the person doing it.",
      onCorrect: "Right—adding {alif} turns the action ({wordref:darasa}) into the person ({wordref:daris}).",
    },
    // 8. Build دَرْس from its letters (shown): the same three root letters, with a sukun on the ر.
    {
      kind: "word_build",
      wordId: "dars",
      tiles: "letters",
      callout: {
        vowel: "sukun",
        wordId: "dars",
        text: "See the small circle over {cluster:dars:1}? That {sukun} means no vowel there, so {word:dars} is said in one quick beat: dars.",
      },
      note: "Same three {root} letters, new vowels. Tap the letters to spell {word:dars}, a lesson. The first slot is on the right.",
      hint: "Start on the right with {dal}, then {ra}, and finish with {sin} on the left.",
      onCorrect: "Got it!",
    },
    // 9. Root spotter on الدَّارِس: الـ plain ink (it blends into the held د), the root gold, the ا green.
    {
      kind: "root_spot",
      wordId: "daris",
      definite: true,
      note: "{dal|Dal} blends with {al} just like {nun} does: you say ad-dāris. Tap the three {root} letters inside {definite:daris}.",
      hint: "Skip {al} at the front and the long {alif} {pattern} letter—look for {dal}, {ra} and {sin}.",
      onCorrect: "Nice work—even with {al} blended in front and {alif} in the middle, {root:drs} is right there inside {definiteref:daris}.",
    },
    // 10. Blind payoff: دَارِس and دَرْس against Chapter 1 and 2 foils (دَرَسَ stays out: it reads like دَرْس).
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
    // 11. Phrase payoff: دَرَسَ الدَّارِس الكِتَاب (every word has its own clip).
    {
      kind: "phrase_read",
      wordId: "darasa",
      note: "Read this phrase from right to left. Tap any word or hear the whole phrase, then check the English.",
    },
    // 12. Wrap-up: the د-ر-س family as a root-to-family stack.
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
      note: "You just grew the {root:drs} family: an action, a person and a thing from the same three letters. Next up, a quiet ending turns words into places and people.",
    },
  ],
};
