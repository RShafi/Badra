# Lesson QA rubric

Badra's beginner-first quality bar for a lesson. Every lesson is checked against it before it ships.

**How to run a review:**
1. `npm run crawl -- <lessonId>` walks every step at 1440x900 and 390x844 in Dev Mode. It writes screenshots and `lesson-dump.md` to `tmp/qa/<lessonId>/`.
2. Read the dump and look at every screenshot against the five sections below. In Cursor, `/qa-lesson <lessonId>` asks a critic model to do this.
3. Sort findings into **Must Fix** (breaks a rule below or would confuse a beginner), **Polish** (works, but could read or look better) and **Manual Ear-Check List** (clips to listen to).

The learner is an adult English speaker with no Arabic. They read on a phone first. If a line would make them stop and wonder what a word means, it fails.

Human-written lesson copy is used verbatim (CLAUDE.md). A finding on owner copy is a note for the owner. The fix is never a silent rewrite.

## 1. Copy and tone

- **Everyday English, no textbook jargon.** Never "voiced", "voiceless", "pharyngeal", "fricative", "glottal", or "voice turned on". Describe what the mouth or throat does ("gently squeeze the back of your throat") and anchor to a sound already taught.
- **Short intros.** At most 1–2 short sentences, about 25–30 words, above the exercise or the cards.
- **Say each thing once.** The intro never repeats what a card, callout or footnote explains. The intro names what is new and says what to tap. The cards explain.
- **One idea per line.** Feedback is one line.
- **Self-contained, natural sentences.** Every prompt, hint, footnote and feedback line must sound like natural everyday English and make complete sense on its own. Never use robotic one-word status fragments ("Built.", "Matched."), ambiguous pronouns ("It" without clearly naming the word, letter or root), or vague meta-filler ("It comes back once more at the end"). Reinforce the actual Arabic concept or meaning instead.
  - Write "{word:maktub} means written", not "It means written".
  - A short punchy praise line on a mechanical drill ("Nice!", "Got it!") is fine. A named bridge to a later lesson ("In Lesson 2, you'll unlock the rest of this word family") is fine.
  - Component fallbacks follow the same rule. When a step has its own right-answer line, the component shows that line instead of a generic one.
  - `npm run validate` enforces this on lesson, template and UI copy (`vagueCopyErrors` in `src/data/copyLint.ts`). `test-sprint2-lessons.ts` checks the step components' hardcoded strings.
- **Describe the Arabic, not the UI paint.** Never narrate highlight colors in success feedback ("stand out as gold", "the green {pattern}"): the highlight already shows them. Say what the letters are or do ("{alif} belongs to the {pattern}"). Never pile up three transliterated letter names right before a `{root:..}` token when naming the root itself is cleaner. Write "the core {root:nzr} root is right there inside {definite:nazir}", not "{nun}, {dha}, and {ra} still stand out as gold {root:nzr}".
  - A wrong-answer hint may point to a color the learner can see on screen ("Look at the green {alif} right after the first {root} letter"), because that helps a stuck learner. A right-answer line never does.
- **Only direct teaching terms.** Use: letter, dot, short vowel, long vowel, sukun, connecting / non-connecting letter, 3-letter root, word pattern.
- **No metaphors.** Not boat, hinge, stopper, mold, bridge or wall.
- **Sentence case** everywhere, including labels and buttons.

## 2. Visual balance and ceramic polish

- **Balanced cards.** Side-by-side cards have the same visual height on desktop and stack cleanly on mobile. No card carries extra widgets that make it taller than its neighbour.
- **Extras go full width underneath.** An ear-contrast strip, a "Hear it in" button or a word strip sits full width below the cards, never cramped inside one of them.
- **No horizontal overflow** at 390x844 or 1440x900. The crawl checks this.
- **Centered columns.** The header (× Exit, progress, pill) and the sticky footer (Back left, primary button right) share the card's centered column. The footer clears the safe area. Nothing hides behind it.
- **No clipped Arabic.** Harakat above and below are fully visible, with nothing cut by a card edge or line box. All Arabic renders in Scheherazade New through `ArabicText`.
- **Tactile Ceramic only.** Locked palette tokens only. Info plates are flat, with zero shadow. Only buttons and word tiles have the ink press-lip. No banned colors, no blur, no glass, no emoji buttons.

## 3. Arabic and transliteration discipline

- **No quotes touching ʿ or ḥ.** Write *ʿalima*, never `'ʿalima'` or `“ʿ”`.
- **No lone ʿ as a sound label.** A card header says `ʿayn · deep throat`. Use ʿ only inside a whole word (*ʿālim*), in a one-character RTL letter strip, and once in the footnote that explains it.
- **One symbol per sound.** ʿ ḥ kh gh q ṣ ḍ ṭ ẓ, and ā ī ū for long vowels. No chat numerals (`3alim`). Never a plain-English fake (`alim`).
- **Popovers on supporting Arabic.**
  - Supporting words use `{wordref:…}` popovers.
  - Roots use `{root:…}` popovers.
  - Terms (fatha, ʿayn, root…) use glossary popovers.
- **No raw `Arabic (English)` glosses.** The meaning lives in the popover or the word's own tile.
- **Colors carry roles.** Gold = root letter, green = pattern letter.
  - The `● Root ● Pattern` micro-key appears only where both colors show.
  - In-word highlights change color only, so cursive joins survive.

## 4. Pedagogy and flow

- **No spoilers.** Before Check, never show a popover, meaning or highlight that gives away the answer of the following:
  - a listening target;
  - a spelling target;
  - a Root Spotter word;
  - a word to deduce.
- **Asymmetric feedback.**
  - Every wrong answer gets a one-line hint that explains.
  - A right answer gets a one-line *why* on concept and contrast beats, and a punchy line ("Nice!") on mechanical drills.
- **Teach before asking.** No step quizzes an untaught letter, vowel, rule, root or pattern.
- **Logical reading order.** Phrases and sentences play word 0 first, shown rightmost.
- **No leaked game words.** Garden, planted, forge, vault, ink and glaze never appear.
- **Tap-to-play only.** Nothing plays when a step opens. The crawl reports any auto-play.
- **Pacing.** No more than 2 graded steps of one mechanic in a row.

## 5. Audio sanity

- **Flag for a manual ear check:**
  - any single letter, syllable or short word clip longer than **1.5 s**;
  - any clip shorter than **0.2 s**.
- The crawl lists both in the dump's summary.
- Hard letters (ع ح ق ص ض ط ظ) get a by-ear check whenever their clip changes. The sound must be unmistakable, never a plain vowel or a plain h / s / d / t.
- Each side of an ear-contrast pair is a real word, and the two words differ only in the hard letter.
- Clips end cleanly: no clipped final consonant, no extra case vowel ("al-bābi"), no trailing breath.
