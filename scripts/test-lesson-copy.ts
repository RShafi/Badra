/**
 * v0.1.7 copy check: every line in `src/data/lessonCopy.ts`, with its Arabic tokens resolved from the
 * vetted data, must equal the brief's wording exactly (the expected strings below are the brief's own
 * quoted lines). The only normalization: a joined start shape may be written with a tatweel (`مـ`) in
 * the brief and is built with the invisible ZWJ (`letterForms`) in the app.
 * Run: npx tsx scripts/test-lesson-copy.ts
 */
import assert from "node:assert/strict";
import { INTRO_COPY, L1_1_COPY, L1_2_COPY, L1_3_COPY, L1_P_COPY, copyText, resolveCopy } from "../src/data/lessonCopy";

const ZWJ = "\u200D";
const TATWEEL = "\u0640";
const normalize = (s: string) => s.split(ZWJ).join(TATWEEL);

/** [key, app line, the brief's exact wording] */
const LINES: ReadonlyArray<readonly [string, string, string]> = [
  ["INTRO_COPY.step1.body", INTRO_COPY.step1.body, "Most Arabic words are built from three base letters. Listen to these three words: kataba (he wrote), kātib (writer), and maktab (desk). They all share the letters K, T, and B, and they all have to do with writing."],
  ["INTRO_COPY.step2.prompt", INTRO_COPY.step2.prompt, "Try guessing this one just by ear: maktūb. Since it uses those same K, T, and B letters, what do you think it means?"],
  ["INTRO_COPY.step2.onCorrect", INTRO_COPY.step2.onCorrect, "Yep, it means written. Once you recognize a root, you can start figuring out new words you haven't even learned yet."],
  ["INTRO_COPY.step3.body", INTRO_COPY.step3.body, "Not every Arabic word works like this. Short everyday words like bāb (door) or fī (in) are just words you pick up as you go. Let's start with the letters in K-T-B so you can read those words yourself."],
  ["INTRO_COPY.step3.cta", INTRO_COPY.step3.cta, "Start Lesson 1"],
  ["L1_1_COPY.preview", L1_1_COPY.preview, "By the end of this lesson, you'll be able to read three Arabic words: بَاب (door), كَتَبَ (he wrote), and كِتَاب (book)."],
  ["L1_1_COPY.teachBehTeh", L1_1_COPY.teachBehTeh, "These two letters have the exact same shape. The only difference is the dots: one dot underneath makes a 'b' sound, and two dots on top makes a 't' sound."],
  ["L1_1_COPY.dotBeh", L1_1_COPY.dotBeh, "Put the dot in the right spot to make ب (b)."],
  ["L1_1_COPY.dotTeh", L1_1_COPY.dotTeh, "Now place the dots to make ت (t)."],
  ["L1_1_COPY.teachAlif", L1_1_COPY.teachAlif, "This straight vertical line is a long 'ā' sound, like the 'a' in 'father.' It connects to the letter before it on the right, but it never connects to the letter after it on the left. That's why you'll see a small gap right after it."],
  ["L1_1_COPY.joinBehAlif", L1_1_COPY.joinBehAlif, "Arabic reads from right to left. Does ب connect to ا, or do they stay separate?"],
  ["L1_1_COPY.joinAlifBeh", L1_1_COPY.joinAlifBeh, "What about ا going into ب?"],
  ["L1_1_COPY.spotlightKaf", L1_1_COPY.spotlightKaf, "One thing to watch out for here. When the letter 'k' connects to the letter after it, it flattens out and looks like كـ instead of ك. It looks different, but it's still the exact same letter."],
  ["L1_1_COPY.spotKaf", L1_1_COPY.spotKaf, "Tap the 'k' at the start of كَتَبَ."],
  ["L1_1_COPY.teachVowels", L1_1_COPY.teachVowels, "The small marks above and below the letters give you the short vowels. A little dash on top (ـَ) is a short 'a', and a little dash underneath (ـِ) is a short 'i'."],
  ["L1_1_COPY.pickBab", L1_1_COPY.pickBab, "Listen to the word and tap the one that matches."],
  ["L1_1_COPY.pickBabHint", L1_1_COPY.pickBabHint, "Listen for the 'b' sound at both the start and the end."],
  ["L1_1_COPY.buildKataba", L1_1_COPY.buildKataba, "Tap the letters in order from right to left to spell كَتَبَ (he wrote)."],
  ["L1_1_COPY.vowelContrast", L1_1_COPY.vowelContrast, "Listen closely. One of these has a long 'ā' in the middle. Which one did you hear?"],
  ["L1_1_COPY.pickKataba", L1_1_COPY.pickKataba, "One more. Which word is this?"],
  ["L1_1_COPY.payoff", L1_1_COPY.payoff, "Let's run through all three without hints. Listen and tap the right word."],
  ["L1_1_COPY.wrapUp", L1_1_COPY.wrapUp, "Nice work. You can read بَاب, كَتَبَ, and كِتَاب on your own now."],
  ["L1_2_COPY.preview", L1_2_COPY.preview, "Now we're going to add just one new letter, م (m), and use it to turn the K-T-B root into three new words: كَاتِب (writer), مَكْتَب (desk), and مَكْتُوب (written)."],
  ["L1_2_COPY.spotlightMim", L1_2_COPY.spotlightMim, "This is the letter 'm'. By itself it hangs down with a tail (م), but at the start or middle of a word it tucks into a small circle (مـ). Tap the 'm' at the start of مَكْتَب."],
  ["L1_2_COPY.patternKatib", L1_2_COPY.patternKatib, "Listen to كَتَبَ (he wrote) and كَاتِب (writer) side by side. When you stretch the first vowel with a long 'ā' and put an 'i' after it, it usually names a person tied to that root, a lot like adding '-er' in English."],
  ["L1_2_COPY.patternMaktab", L1_2_COPY.patternMaktab, "Put a 'ma-' sound at the front of the same three letters with short vowels, and you get مَكْتَب. Starting a root with 'ma-' like this is a common way Arabic names a place."],
  ["L1_2_COPY.patternMaktub", L1_2_COPY.patternMaktub, "Start with 'ma-' again, and add a long 'ū' near the end: مَكْتُوب. That 'ma-...-ū-' sound works a lot like '-ed' or '-en' in English, turning write into written."],
  ["L1_2_COPY.soundContrast", L1_2_COPY.soundContrast, "These two look pretty close. Listen and pick the one that means writer."],
  ["L1_2_COPY.soundContrastHint", L1_2_COPY.soundContrastHint, "In كَاتِب, the long 'ā' comes right after the first letter."],
  ["L1_2_COPY.analogy", L1_2_COPY.analogy, "Turn كَتَبَ (he wrote) into كَاتِب (writer) by putting the long 'ā' in the right place."],
  ["L1_2_COPY.rootSpot", L1_2_COPY.rootSpot, "Tap the three root letters (ك, ت, ب) inside مَكْتُوب."],
  ["L1_2_COPY.rootSpotReveal", L1_2_COPY.rootSpotReveal, "The مـ at the front and the و near the end are the pattern. The K, T, and B carry the meaning."],
  ["L1_2_COPY.meaningMatch", L1_2_COPY.meaningMatch, "Which of these words means desk or office?"],
  ["L1_2_COPY.payoff", L1_2_COPY.payoff, "Here's a short phrase using the words you just learned. Quick heads-up: الـ at the front of a word means 'the', and فِي means 'in'. Tap any word if you want to hear it."],
  ["L1_3_COPY.preview", L1_3_COPY.preview, "Time for a new root. You're going to learn two new letters, ف (f) and ح (ḥ), and use the patterns you already know to figure out four words from the F-T-Ḥ root, which is all about opening."],
  ["L1_3_COPY.teachFa", L1_3_COPY.teachFa, "This is ف, and it makes a regular 'f' sound. It has one dot on top and connects on both sides."],
  ["L1_3_COPY.teachHha", L1_3_COPY.teachHha, "This is ح. It has no dots at all, and it makes a smooth, breathy 'h' sound from deeper in your throat than an English 'h'. Tap to listen to it a couple of times."],
  ["L1_3_COPY.anchor", L1_3_COPY.anchor, "Here's the base word: فَتَحَ (he opened). Tap the ف and the ح inside it."],
  ["L1_3_COPY.decodeFatih", L1_3_COPY.decodeFatih, "Try guessing this one before we tell you. Listen to فَاتِح. It has the exact same stretched vowel as كَاتِب (writer), just with the 'open' root. What do you think it means?"],
  ["L1_3_COPY.decodeFatihCorrect", L1_3_COPY.decodeFatihCorrect, "Yep, opener. Same pattern, different root."],
  ["L1_3_COPY.decodeMaftuh", L1_3_COPY.decodeMaftuh, "Try one more. Listen to مَفْتُوح. It has the same 'ma-...-ū-' sound as مَكْتُوب (written). What does it mean?"],
  ["L1_3_COPY.decodeMaftuhCorrect", L1_3_COPY.decodeMaftuhCorrect, "Right, opened or unlocked. You're already figuring out words you haven't even studied yet."],
  ["L1_3_COPY.toolPattern", L1_3_COPY.toolPattern, "Here's one last pattern for this chapter. Start a root with 'mi-' and add a long 'ā' near the end, and you usually get a tool or object used for that action. Put the 'open' root into it and you get مِفْتَاح: a key."],
  ["L1_3_COPY.audioContrast", L1_3_COPY.audioContrast, "Listen and pick the word you hear."],
  ["L1_3_COPY.rootFamily", L1_3_COPY.rootFamily, "Which of these words comes from the same root as كَاتِب (K-T-B)?"],
  ["L1_3_COPY.rootFamilyReveal", L1_3_COPY.rootFamilyReveal, "مَكْتُوب is the only one with ك, ت, and ب. The other two come from the 'open' root, even though they share similar patterns."],
  ["L1_3_COPY.phraseFill", L1_3_COPY.phraseFill, "Pick the word that completes this sentence."],
  ["L1_3_COPY.payoff", L1_3_COPY.payoff, "Put it all together and read this sentence out loud. Tap any word if you want to hear it."],
  ["L1_P_COPY.intro", L1_P_COPY.intro, "No new letters in this one. You're just going to read a few short lines using the words from Chapter 1, plus two small words you'll see constantly in Arabic: هٰذَا (this) and فِي (in)."],
  ["L1_P_COPY.articleNote", L1_P_COPY.articleNote, "Remember, whenever you see الـ attached to the front of a word, it just means 'the'."],
  ["L1_P_COPY.sentencePrompt", L1_P_COPY.sentencePrompt, "Try reading this line to yourself first, then tap to listen and check."],
  ["L1_P_COPY.showEnglish", L1_P_COPY.showEnglish, "Show English"],
  ["L1_P_COPY.hideEnglish", L1_P_COPY.hideEnglish, "Hide English"],
  ["L1_P_COPY.wrapUp", L1_P_COPY.wrapUp, "That's Chapter 1 done. You can read two full word families, recognize four common patterns, and read short Arabic sentences on your own."],
];

let passed = 0;
const failures: string[] = [];
function test(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
  } catch (error) {
    failures.push(`✗ ${name}\n    ${error instanceof Error ? error.message : String(error)}`);
  }
}

test("every brief line is covered once", () => {
  assert.equal(LINES.length, 54);
  assert.equal(new Set(LINES.map(([key]) => key)).size, LINES.length);
  const all = [INTRO_COPY.step1.body, INTRO_COPY.step2.prompt, INTRO_COPY.step2.onCorrect, INTRO_COPY.step3.body, INTRO_COPY.step3.cta, ...Object.values(L1_1_COPY), ...Object.values(L1_2_COPY), ...Object.values(L1_3_COPY), ...Object.values(L1_P_COPY)];
  // The one non-brief line is L1_P_COPY.comprehension (the brief asked for a check but gave no wording).
  assert.equal(all.length, LINES.length + 1);
});

for (const [key, line, brief] of LINES) {
  test(`${key} is verbatim`, () => assert.equal(normalize(copyText(line)), normalize(brief)));
}

test("English runs never contain Arabic (Arabic only arrives through vetted tokens)", () => {
  const ARABIC = /[\u0600-\u06FF]/;
  for (const [key, line] of LINES) for (const part of resolveCopy(line)) if (part.lang === "en") assert.ok(!ARABIC.test(part.text), key);
});

test("intro step 2: three English choices, the correct one listed", () => {
  assert.deepEqual([...INTRO_COPY.step2.choices], ["Written", "Door", "Key"]);
  assert.ok((INTRO_COPY.step2.choices as readonly string[]).includes(INTRO_COPY.step2.correct));
});

if (failures.length) {
  console.error(failures.join("\n"));
  console.error(`\n${passed} passed, ${failures.length} failed`);
  process.exit(1);
}
console.log(`${passed} passed, 0 failed`);
