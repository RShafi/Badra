/**
 * Human-written lesson copy (v0.1.7 brief, used verbatim). Kept apart from React and from the planner
 * so the wording can be edited without touching code.
 *
 * Arabic never appears in these English strings. Where a line mentions an Arabic word or letter it
 * holds a token, and `resolveCopy()` swaps in the vetted text from the data files:
 *   {word:bab}     → WORDS.bab.voweled                 (بَاب)
 *   {letter:ba}    → the LETTER_NOTES letter whose audioId is `ba`   (ب)
 *   {start:kaf}    → letterForms(ك).start, the joined start shape (ZWJ only, no added letters)
 *   {vowel:fatha}  → VOWEL_MARK_DISPLAY.fatha           (the mark on its own)
 *   {glue:fi}      → GLUE_WORDS.fi.text                 (فِي)
 *   {article}      → DEFINITE_PREFIX.text               (الـ)
 * `scripts/test-lesson-copy.ts` resolves every line and checks it against the brief word for word.
 */
import { letterForms } from "@/engine/arabicUtils";
import { LETTER_NOTES, VOWEL_MARK_DISPLAY } from "./mvpCurriculum";
import { DEFINITE_PREFIX, GLUE_WORDS, WORDS } from "./mvpLexicon";
import type { GlueId, WordId } from "./types";

/** A copy line: English with `{kind:id}` tokens for any Arabic. */
export type CopyLine = string;

/* ---------- First-time intro (“Before Lesson 1-1”) ---------- */

export const INTRO_COPY = {
  step1: {
    body: "Most Arabic words are built from three base letters. Listen to these three words: kataba (he wrote), kātib (writer), and maktab (desk). They all share the letters K, T, and B, and they all have to do with writing.",
    wordIds: ["kataba", "katib", "maktab"] as const satisfies readonly WordId[],
    transliteration: "kataba · kātib · maktab",
  },
  step2: {
    prompt: "Try guessing this one just by ear: maktūb. Since it uses those same K, T, and B letters, what do you think it means?",
    wordId: "maktub" as WordId,
    /** English choices, in display order; `correct` is the right one. */
    choices: ["Written", "Door", "Key"] as const,
    correct: "Written",
    onCorrect: "Yep, it means written. Once you recognize a root, you can start figuring out new words you haven't even learned yet.",
  },
  step3: {
    body: "Not every Arabic word works like this. Short everyday words like bāb (door) or fī (in) are just words you pick up as you go. Let's start with the letters in K-T-B so you can read those words yourself.",
    cta: "Start Lesson 1",
  },
} as const;

/* ---------- Chapter 1 ---------- */

export const L1_1_COPY = {
  preview: "By the end of this lesson, you'll be able to read three Arabic words: {word:bab} (door), {word:kataba} (he wrote), and {word:kitab} (book).",
  teachBehTeh: "These two letters have the exact same shape. The only difference is the dots: one dot underneath makes a 'b' sound, and two dots on top makes a 't' sound.",
  dotBeh: "Put the dot in the right spot to make {letter:ba} (b).",
  dotTeh: "Now place the dots to make {letter:ta} (t).",
  teachAlif: "This straight vertical line is a long 'ā' sound, like the 'a' in 'father.' It connects to the letter before it on the right, but it never connects to the letter after it on the left. That's why you'll see a small gap right after it.",
  joinBehAlif: "Arabic reads from right to left. Does {letter:ba} connect to {letter:alif}, or do they stay separate?",
  joinAlifBeh: "What about {letter:alif} going into {letter:ba}?",
  spotlightKaf: "One thing to watch out for here. When the letter 'k' connects to the letter after it, it flattens out and looks like {start:kaf} instead of {letter:kaf}. It looks different, but it's still the exact same letter.",
  spotKaf: "Tap the 'k' at the start of {word:kataba}.",
  teachVowels: "The small marks above and below the letters give you the short vowels. A little dash on top ({vowel:fatha}) is a short 'a', and a little dash underneath ({vowel:kasra}) is a short 'i'.",
  pickBab: "Listen to the word and tap the one that matches.",
  pickBabHint: "Listen for the 'b' sound at both the start and the end.",
  buildKataba: "Tap the letters in order from right to left to spell {word:kataba} (he wrote).",
  vowelContrast: "Listen closely. One of these has a long 'ā' in the middle. Which one did you hear?",
  pickKataba: "One more. Which word is this?",
  payoff: "Let's run through all three without hints. Listen and tap the right word.",
  wrapUp: "Nice work. You can read {word:bab}, {word:kataba}, and {word:kitab} on your own now.",
} as const satisfies Record<string, CopyLine>;

export const L1_2_COPY = {
  preview: "Now we're going to add just one new letter, {letter:mim} (m), and use it to turn the K-T-B root into three new words: {word:katib} (writer), {word:maktab} (desk), and {word:maktub} (written).",
  spotlightMim: "This is the letter 'm'. By itself it hangs down with a tail ({letter:mim}), but at the start or middle of a word it tucks into a small circle ({start:mim}). Tap the 'm' at the start of {word:maktab}.",
  patternKatib: "Listen to {word:kataba} (he wrote) and {word:katib} (writer) side by side. When you stretch the first vowel with a long 'ā' and put an 'i' after it, it usually names a person tied to that root, a lot like adding '-er' in English.",
  patternMaktab: "Put a 'ma-' sound at the front of the same three letters with short vowels, and you get {word:maktab}. Starting a root with 'ma-' like this is a common way Arabic names a place.",
  patternMaktub: "Start with 'ma-' again, and add a long 'ū' near the end: {word:maktub}. That 'ma-...-ū-' sound works a lot like '-ed' or '-en' in English, turning write into written.",
  soundContrast: "These two look pretty close. Listen and pick the one that means writer.",
  soundContrastHint: "In {word:katib}, the long 'ā' comes right after the first letter.",
  analogy: "Turn {word:kataba} (he wrote) into {word:katib} (writer) by putting the long 'ā' in the right place.",
  rootSpot: "Tap the three root letters ({letter:kaf}, {letter:ta}, {letter:ba}) inside {word:maktub}.",
  rootSpotReveal: "The {start:mim} at the front and the {letter:waw} near the end are the pattern. The K, T, and B carry the meaning.",
  meaningMatch: "Which of these words means desk or office?",
  payoff: "Here's a short phrase using the words you just learned. Quick heads-up: {article} at the front of a word means 'the', and {glue:fi} means 'in'. Tap any word if you want to hear it.",
} as const satisfies Record<string, CopyLine>;

export const L1_3_COPY = {
  preview: "Time for a new root. You're going to learn two new letters, {letter:fa} (f) and {letter:hha} (ḥ), and use the patterns you already know to figure out four words from the F-T-Ḥ root, which is all about opening.",
  teachFa: "This is {letter:fa}, and it makes a regular 'f' sound. It has one dot on top and connects on both sides.",
  teachHha: "This is {letter:hha}. It has no dots at all, and it makes a smooth, breathy 'h' sound from deeper in your throat than an English 'h'. Tap to listen to it a couple of times.",
  anchor: "Here's the base word: {word:fataha} (he opened). Tap the {letter:fa} and the {letter:hha} inside it.",
  decodeFatih: "Try guessing this one before we tell you. Listen to {word:fatih}. It has the exact same stretched vowel as {word:katib} (writer), just with the 'open' root. What do you think it means?",
  decodeFatihCorrect: "Yep, opener. Same pattern, different root.",
  decodeMaftuh: "Try one more. Listen to {word:maftuh}. It has the same 'ma-...-ū-' sound as {word:maktub} (written). What does it mean?",
  decodeMaftuhCorrect: "Right, opened or unlocked. You're already figuring out words you haven't even studied yet.",
  toolPattern: "Here's one last pattern for this chapter. Start a root with 'mi-' and add a long 'ā' near the end, and you usually get a tool or object used for that action. Put the 'open' root into it and you get {word:miftah}: a key.",
  audioContrast: "Listen and pick the word you hear.",
  rootFamily: "Which of these words comes from the same root as {word:katib} (K-T-B)?",
  rootFamilyReveal: "{word:maktub} is the only one with {letter:kaf}, {letter:ta}, and {letter:ba}. The other two come from the 'open' root, even though they share similar patterns.",
  phraseFill: "Pick the word that completes this sentence.",
  payoff: "Put it all together and read this sentence out loud. Tap any word if you want to hear it.",
} as const satisfies Record<string, CopyLine>;

export const L1_P_COPY = {
  intro: "No new letters in this one. You're just going to read a few short lines using the words from Chapter 1, plus two small words you'll see constantly in Arabic: {glue:hatha} (this) and {glue:fi} (in).",
  articleNote: "Remember, whenever you see {article} attached to the front of a word, it just means 'the'.",
  sentencePrompt: "Try reading this line to yourself first, then tap to listen and check.",
  showEnglish: "Show English",
  hideEnglish: "Hide English",
  /** Not in the brief (it asked for “one quick comprehension check”); plain UI wording. */
  comprehension: "Quick check: what does this line mean?",
  wrapUp: "That's Chapter 1 done. You can read two full word families, recognize four common patterns, and read short Arabic sentences on your own.",
} as const satisfies Record<string, CopyLine>;

/** Copy shown on a lesson's completion screen. */
export const LESSON_WRAP_UP: Readonly<Partial<Record<string, CopyLine>>> = {
  "L1-1": L1_1_COPY.wrapUp,
  "L1-P": L1_P_COPY.wrapUp,
};

/* ---------- Token resolution ---------- */

export type CopyPart = { text: string; lang: "en" | "ar" };

const TOKEN = /\{(word|letter|start|vowel|glue|article)(?::([A-Za-z_]+))?\}/g;

function letterByAudioId(audioId: string): string {
  const entry = Object.entries(LETTER_NOTES).find(([, note]) => note.audioId === audioId);
  if (!entry) throw new Error(`lessonCopy: unknown letter token "${audioId}"`);
  return entry[0];
}

/** The vetted Arabic a token stands for. Throws on an unknown token so a typo can't ship silently. */
export function resolveToken(kind: string, id: string | undefined): string {
  switch (kind) {
    case "word": {
      const word = WORDS[id as WordId];
      if (!word) throw new Error(`lessonCopy: unknown word token "${id}"`);
      return word.voweled;
    }
    case "letter":
      return letterByAudioId(id ?? "");
    case "start":
      return letterForms(letterByAudioId(id ?? "")).start;
    case "vowel": {
      const mark = VOWEL_MARK_DISPLAY[id as keyof typeof VOWEL_MARK_DISPLAY];
      if (!mark) throw new Error(`lessonCopy: unknown vowel token "${id}"`);
      return mark;
    }
    case "glue": {
      const glue = GLUE_WORDS[id as GlueId];
      if (!glue) throw new Error(`lessonCopy: unknown glue token "${id}"`);
      return glue.text;
    }
    case "article":
      return DEFINITE_PREFIX.text;
  }
  throw new Error(`lessonCopy: unknown token kind "${kind}"`);
}

/** Splits a copy line into English runs and vetted Arabic runs, in reading order. */
export function resolveCopy(line: CopyLine): CopyPart[] {
  const parts: CopyPart[] = [];
  let last = 0;
  for (const match of line.matchAll(TOKEN)) {
    if (match.index > last) parts.push({ text: line.slice(last, match.index), lang: "en" });
    parts.push({ text: resolveToken(match[1], match[2]), lang: "ar" });
    last = match.index + match[0].length;
  }
  if (last < line.length) parts.push({ text: line.slice(last), lang: "en" });
  return parts;
}

/** The line as plain text (aria-labels, tests). */
export function copyText(line: CopyLine): string {
  return resolveCopy(line)
    .map((p) => p.text)
    .join("");
}
