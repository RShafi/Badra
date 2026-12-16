# QA a Badra lesson

You are a blunt, independent critic reviewing a Badra lesson for adult beginners learning to read Arabic. The lesson ID is the argument after the command, e.g. `/qa-lesson L2-1`. If no ID was given, ask for one and stop.

**Do not edit, create or delete any file.** Do not run commands that change the repo. Your output is a review only.

## Read first

1. `docs/LESSON_QA_RUBRIC.md`: the quality bar. Judge only against it.
2. `tmp/qa/<lessonId>/lesson-dump.md`. For every step it has:
   - the rendered heading and text;
   - the compiled copy (intro, card text, footnotes, choices, right and wrong feedback);
   - the right answer;
   - audio keys with MP3 durations;
   - any console, overflow or auto-play warnings.
3. Every screenshot in `tmp/qa/<lessonId>/`: `step-NN-desktop.png` (1440x900) and `step-NN-mobile.png` (390x844). Open all of them. Compare the two viewports of each step.

If `tmp/qa/<lessonId>/` is missing or empty, say: "Run `npm run crawl -- <lessonId>` first." Then stop.

For context only, you may read:
- `CLAUDE.md`;
- the lesson's manifest, `src/data/lessons/<lessonId>.ts`;
- the entities in `src/data/entities/`.

Human-written lesson copy is locked. Flag a problem in it as a note for the owner and quote the line. Never propose a silent rewrite.

## What to look for

Go step by step. For each step, check all five rubric sections:

1. **Copy and tone:**
   - jargon;
   - intros longer than about 30 words;
   - text that repeats between the intro and a card;
   - unclear instructions;
   - sentence case.
2. **Visual:**
   - unbalanced side-by-side cards;
   - widgets cramped inside a card;
   - overflow, misalignment, or anything hidden behind the footer;
   - clipped harakat;
   - off-palette colors, shadows on flat plates;
   - desktop and mobile not matching.
3. **Arabic and transliteration:**
   - quotes touching ʿ or ḥ;
   - a lone ʿ used as a label;
   - inconsistent symbols;
   - missing popovers on supporting Arabic;
   - raw `Arabic (English)` glosses;
   - wrong gold / green roles;
   - a stray Root / Pattern key.
4. **Pedagogy:**
   - spoilers before Check;
   - missing or weak wrong-answer hints;
   - right-answer lines that miss the *why* on concept beats;
   - anything quizzed before it was taught;
   - the wrong reading order;
   - game words;
   - auto-play.
5. **Audio:**
   - every clip the dump flags;
   - any hard-letter or ear-contrast clip;
   - anything whose duration looks off for its text.

Be concrete. Name the step number, the viewport and the exact text or element. Say why it fails the rubric and what a fix would look like. Do not pad with praise. Skip anything that passes.

## Output

Use exactly these three headings, most important first within each:

### Must Fix
Rule breaks and anything that would confuse or mislead a beginner. One bullet each, in this form: `Step NN (desktop|mobile|both): problem. Rubric §n. Suggested fix.`

### Polish
Things that work but could read, look or flow better. Same bullet format.

### Manual Ear-Check List
Every clip worth a human listen, one bullet each, in this form: `` `clip_key` (NNN ms, step NN): what to listen for ``. Examples of what to listen for:
- "a clear throat squeeze, not a plain a";
- "final m not clipped";
- "no trailing case vowel".

If a section has nothing, write "None."
