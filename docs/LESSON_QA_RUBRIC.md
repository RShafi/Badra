# Lesson QA rubric

Badra's beginner-first quality bar for a lesson. Every lesson is checked against it before it ships.

**How to run a review:**
1. `npm run crawl -- <lessonId>` walks every step at 1440x900 and 390x844 in Dev Mode. It writes screenshots and `lesson-dump.md` to `tmp/qa/<lessonId>/`.
2. Read the dump and look at every screenshot against the sections below. In Cursor, `/qa-lesson <lessonId>` asks a critic model to do this.
3. Sort findings into **Must Fix** (breaks a rule below or would confuse a beginner), **Polish** (works, but could read or look better) and **Manual Ear-Check List** (clips to listen to).

The learner is an adult English speaker with no Arabic. They read on a phone first. If a line would make them stop and wonder what a word means, it fails.

Human-written lesson copy is used verbatim (CLAUDE.md). A finding on owner copy is a note for the owner. The fix is never a silent rewrite.

## 1. Copy and tone

- **Everyday English, no textbook jargon.** Never "voiced", "voiceless", "pharyngeal", "fricative", "glottal", or "voice turned on". Describe what the mouth or throat does ("gently squeeze the back of your throat") and anchor to a sound already taught.
- **Short intros.** At most 1–2 short sentences, about 25–30 words, above the exercise or the cards.
- **Task-first scannability.** An interactive step leads with one clear action line of at most 12 words ("Tap the 3 root letters in الدَّارِس."). Any supporting note after it stays at most 20 words, and a callout is one sentence. The learner sees what to do before any explanation.
- **Human voice filter.** No cheerleader openers ("Sharp ear—", "Spot on—", "Exactly—", "Nice—") and no em-dash praise-plus-lecture formulas in feedback. Say the concrete thing calmly ("That was دَرْس: the sukun on ra makes it one beat"). No metaphor bloat ("squeezes", "does real work", "quietly reshapes"). A lone calm line on a mechanical drill ("Got it.") is still fine; "Nice ear!", "Sharp ear—" and "Spot on—" are not. Back-to-back right-answer lines vary: two neighbouring steps never share the same line.
- **No slogans.** No punchy two-part aphorisms ("One shape, different dots", "Same pattern, new root", "Small mark, big difference", "Same root, same family"), in lesson copy or in shared component chrome (eyebrows, headings, subtitles, row labels, fallback prompts). Label plainly ("Dot family", "Letters that share one shape") or drop the label when the Arabic on screen already shows it, and say a comparison as a full sentence ("Compare كَاتِب and عَالِم, which use the same pattern.").
- **Delete before rewriting.** If a box header, eyebrow or caption adds nothing beyond the visual or the main prompt, delete the slot instead of inventing a placeholder label ("Dot family", "your dots" and "Your target" were deleted, not reworded).
- **Zero inline component micro-copy.** Lesson chrome strings live in `src/data/uiCopy.ts`, never inline in JSX (`test-sprint2-lessons.ts` checks `src/components/lesson/`). A change that adds or edits a `uiCopy.ts` string lists it in its summary for review.
- **Trust the glossary after Chapter 1.** From Chapter 3 on, `{kasra}`, `{fatha}`, `{damma}` (and every other glossary term) stand alone: never re-explain one inline ("{kasra}, a short i", "a soft a"). The dotted-underline popover already defines it. Name the result instead ("the -a ending").
- **Anchor every sound note to a visible word.** No ambiguous single-letter English in a title or card header (a lone "l", "n" or "t" in quotes reads as a typo). Say which letter by its glossary term and glyph ("Silent {letter:lam}"), and tie the sound to an Arabic word on screen ("ad-dāris, not al-dāris").
- **Say each thing once.** The intro never repeats what a card, callout or footnote explains. The intro names what is new and says what to tap. The cards explain.
- **One idea per line.** Feedback is one line.
- **Self-contained, natural sentences.** Every prompt, hint, footnote and feedback line must sound like natural everyday English and make complete sense on its own. Never use robotic one-word status fragments ("Built.", "Matched."), ambiguous pronouns ("It" without clearly naming the word, letter or root), or vague meta-filler ("It comes back once more at the end"). Reinforce the actual Arabic concept or meaning instead.
  - Write "{word:maktub} means written", not "It means written".
  - A short punchy praise line on a mechanical drill ("Nice!", "Got it!") is fine. A named bridge to a later lesson ("In Lesson 2, you'll unlock the rest of this word family") is fine.
  - Component fallbacks follow the same rule. When a step has its own right-answer line, the component shows that line instead of a generic one.
  - `npm run validate` enforces this on lesson, template and UI copy (`vagueCopyErrors` in `src/data/copyLint.ts`). `test-sprint2-lessons.ts` checks the step components' hardcoded strings.
- **Describe the Arabic, not the UI paint.** Never narrate highlight colors in success feedback ("stand out as gold", "the green {pattern}"): the highlight already shows them. Say what the letters are or do ("{alif} belongs to the {pattern}"). Never pile up three transliterated letter names right before a `{root:..}` token when naming the root itself is cleaner. Write "the core {root:nzr} root is right there inside {definiteref:nazir}", not "{nun}, {dha}, and {ra} still stand out as gold {root:nzr}".
  - A wrong-answer hint may point to a color the learner can see on screen ("Look at the green {alif} right after the first {root} letter"), because that helps a stuck learner. A right-answer line never does.
- **Answer boxes render copy, and name words with popovers.** Every feedback, hint, reveal and footnote box renders through `CopyText` / `GlossaryText`, never a raw string: the generic "Yes, that's the right answer." headline and each component's own fallback (Root Spotter's "Root found: {root:ktb}.", the joining, dot and meaning-drift explanations) are copy lines in `promptTemplates.ts`. After Check a known Arabic word is no longer masked, so feedback names it as a popover: `{wordref:id}`, or `{definiteref:id}` for its `الـ` form, never a plain `{word:id}` / `{definite:id}` and never typed Arabic. Isolated letters and letter-shape demos (`{letter:nun}`, `{start:nun}`, `نـ / ـنـ`, `{cluster:maktab:0}`) are not words and stay plain. Prompts shown before Check keep plain tokens, because a popover could give the answer away.
- **Only direct teaching terms.** Use: letter, dot, short vowel, long vowel, sukun, connecting / non-connecting letter, 3-letter root, word pattern.
- **No metaphors.** Not boat, hinge, stopper, mold, bridge or wall.
- **Sentence case** everywhere, including labels and buttons.

## 2. Visual balance and ceramic polish

- **Balanced cards.** Side-by-side cards have the same visual height on desktop and stack cleanly on mobile. No card carries extra widgets that make it taller than its neighbour.
- **Extras go full width underneath.** An ear-contrast strip, a "Hear it in" button or a word strip sits full width below the cards, never cramped inside one of them.
- **Letter forms under their own letter.** A teach card's Start / Middle / End forms sit centered at the foot of that letter's own card (`د` → `ـد` under `د`; `سـ ـسـ ـس` under `س`), never in a shared strip below both cards.
- **Task first, callout second.** The action prompt is the primary line. A vowel or sukun callout under it is a compact, muted secondary card (13–14px text), never a second headline.
- **Selections are unmistakable.** A tapped Root Spotter tile shows at once, in both themes: a crisp gold border, a soft gold tint and a ring with a slight lift. The same letter turns gold inside the word above at once (a `letter_spot` pick of a non-root letter stays ink while the rest of the word quiets). Tapping it again clears both. The cursive joins never break.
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
  - On a wrap-up or word-families list the key sits once at the top of the list, never between rows, and only when some word in it shows both colors.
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
- **No mark ambushes.** A new mark, symbol or sound quirk (the sukun, the shadda and silent ل of a sun-letter الـ, ة, a vowel that shifts inside a known pattern, مِنْ becoming مِنَ) is explained in 1–2 plain lines on a no-test preview or intro moment before it appears in a quiz or a Root Spotter. The Root Spotter prompt then stays task-only, and its wrong-answer hint gives one clue (what to skip), never the root letters.
- **Logical reading order.** Phrases and sentences play word 0 first, shown rightmost.
- **No leaked game words.** Garden, planted, forge, vault, ink and glaze never appear.
- **Tap-to-play only.** Nothing plays when a step opens. The crawl reports any auto-play.
- **Pacing.** No more than 2 graded steps of one mechanic in a row.
- **Mini-passages (`L1-P`, `L2-P`): a 6-beat progressive story with an optional Root lens** (SPEC §12T).
  1. **Framing.** Beat 1 names the chapter's roots in neutral ink (each a root popover) and tells the learner what to expect in two short sentences: the scene one line at a time with the optional Root lens, then two quick checks and the English for the whole scene. No navigation tour. Nothing from the story shows.
  2. **Sentence 1 + a light story check.** 3. **The scene unfolds** (no question: let the story breathe). 4. **The last sentence + a light story check.** A longer story gets one Beat-3 reading beat per middle sentence.
     - Each sentence beat shows the lines already read, dimmed above the active one, in natural RTL flow, so the passage builds like a scene rather than flashcards.
     - The active sentence: every word tap-to-hear (a joined `وَ…` tile, never a lone `وَ`), "Hear the sentence" (word 0 first, shown rightmost) and the Root lens pill.
     - **Line breaks read like Arabic text** at 390px: a row starts on the right, continuation rows are right-aligned, and a glue word never ends a row alone (فِي stays with المَعْلَم).
     - **Phrase cards** (`phrase_read`) also keep a bare noun with the الـ word it belongs to (مَدْخَل المَكْتَبَة never splits, and never leaves المَكْتَبَة alone on a third row). That pair outranks the glue rule, so فِي may end the row before it. The card holds its own controls in one row (Hear phrase · Show English), and its heading stays one line on a phone.
     - **Playback is not a color.** The word playing is outlined on its tile with its Arabic in neutral ink; gold and green only ever mean root and pattern.
     - **No full-sentence English before Beat 5.** A sentence beat has no Show English toggle, and no check choice is the sentence's own English translation.
     - A light check asks one plain-English question about what just happened. Its wrong-answer hint gives **one clue**: turn on the Root lens and tap a named word, never the root letters, the word's meaning or the answer, so the learner infers it. Its right-answer line is natural English with every Arabic word a popover **written exactly as the sentence writes it** (`{definiteref:id}` for الكَاتِب / المَعْلَم, `{waref:id}` for a joined وَالكَاتِب; never a bare stem or a lone وَ), and it describes this sentence rather than stating a general grammar rule.
  5. **The victory read.** All sentences as one roomy passage (no clipped harakat or shadda), "Hear the whole story" (every sentence in reading order), the Root lens and Show / Hide English (both off at first). No question.
  6. **Chapter complete.** The chapter's root families as one spacious single-column root-to-family stack (like the L2-3 / L2-4 wrap-ups), every word tap-to-hear, no grid, no horizontal overflow, with any everyday words under it. The “● Root ● Pattern” key sits once at the top of the stack (only when some word shows both colors), and each root plate opens the same root popover as the framing card.
- **No spoiler before a check.** A listening prompt never points at the one option with the sound to listen for; a tile's accessible name never carries the meaning the check asks for (pair tiles are named by their Arabic); and a word taught on sight is shown, then hidden before its own check.
- **The Root lens.** Off at first on every story screen: plain neutral-ink Arabic, no colors, no key. Turned on: root letters gold and pattern letters green across every visible sentence, the `● Root ● Pattern` key (only while the lens is on and both colors show), and a nudge. A tapped word still plays; under the lens it also shows only that word's root letters and core idea (`ن · ظ · ر` · Core idea: watch), never the word's English or the sentence's.

## 5. What the validator guarantees

`npm run validate` must report 0 errors and 0 warnings. It walks every copy string in every manifest step (any depth), every compiled step's copy, the templates and the UI lines, and fails on each of these (`src/data/copyLint.ts`, unit-tested in `test-sprint2-lessons.ts`):

- **Bare Arabic words.** A vetted word typed outside a token, anywhere (`bareArabicWordErrors`). In feedback after Check (`onCorrect`, `hint`, `reveal`), also a plain `{word:id}` / `{definite:id}` where a `{wordref:id}` / `{definiteref:id}` popover belongs. Letter-shape demos and pre-check prompts are exempt.
- **Robotic fragments.** "Built.", "Matched.", "Spotted.", "Done.", "Placed." (and "Solved.", "Finished.", "Forged.") anywhere in a line, an orphaned "Built. It…", and a line opening on a bare "It" (`vagueCopyErrors`).
- **UI colour narration in feedback.** "stand out as gold", "as gold", "in gold", "in green" in an `onCorrect`, `hint` or `reveal` (`uiColorNarrationErrors`).
- **Vague filler.** "comes back once more", "see it again", "at the end" on its own (`at the end of a word` names a place and passes), "later in this lesson" (`vagueCopyErrors`).
- **Transliteration and glosses.** Quotation marks touching ʿ, ḥ or ẓ, a lone bracketed ʿ (`transliterationQuoteErrors`), and a raw `Arabic (English)` gloss in manifest copy and in any feedback line (`parentheticalGlossErrors`).
- **Story checks.** A mini-passage's light check (`sentence_read` `check`) is linted like any answer box: its hint and right-answer line are post-Check lines, its prompt and choices pre-Check lines; it needs a prompt, a hint and a right-answer line, two distinct choices, and a story sentence whose every word plays a clip. `test-sprint2-lessons.ts` also checks that no check choice is the sentence's own English, that every hint opens on "Turn on the Root lens and tap" and names no root letters, that every Arabic word in a right-answer line is written as the sentence writes it, and that no sentence beat renders English.
- **Chapter 3 onward** (`test-sprint2-lessons.ts`): the task-first word limits, no cheerleader opener or em-dash in feedback, Root Spotter hints that name no root letter, and a no-test beat before any Root Spotter on a sun-letter الـ word.
- Plus unknown tokens, glossary terms and clips, typed Arabic, sentence case, game terms, roots named by meaning, and pre-check popover spoilers (`wordRefSpoilers`).

## 6. Audio sanity

- **Flag for a manual ear check:**
  - any single letter, syllable or short word clip longer than **1.5 s**;
  - any clip shorter than **0.2 s**.
- The crawl lists both in the dump's summary.
- Hard letters (ع ح ق ص ض ط ظ) get a by-ear check whenever their clip changes. The sound must be unmistakable, never a plain vowel or a plain h / s / d / t.
- Each side of an ear-contrast pair is a real word, and the two words differ only in the hard letter.
- Clips end cleanly: no clipped final consonant, no extra case vowel ("al-bābi"), no trailing breath.
