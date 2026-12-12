/**
 * Shared, vetted prompt templates (v0.1.8). Every routine line a lesson step shows comes from here or
 * from the entity tables; a lesson manifest passes a `note` only when a specific human remark adds value.
 *
 * Rules (checked by `scripts/validate-content.ts`): sentence case, at most 2 short sentences (~32 words),
 * plain teaching terms, no filler lead-ins. `{{param}}` slots are filled by the lesson compiler with copy
 * tokens (`{word:bab}`), plain English, or both; Arabic is never typed here.
 */
import type { CopyLine } from "./copy";

/** Graded-step prompts, by manifest step kind. */
export const PROMPT_TEMPLATES = {
  preview_words: "In this lesson you'll learn to read {{words}}.",
  preview_root: "This lesson's root is {{root}} ({{rootLatin}}), which is all about “{{core}}”.",
  dot_place: "Place the dots to make {{name}} ({{letter}}).",
  connect_break: "Reading right to left, does {{first}} connect to {{second}}?",
  letter_spot: "Tap the {{letters}} in {{word}} ({{english}}).",
  shape_shifter: "When {{letter}} joins the next letter, it changes shape to {{start}}. It's still the same letter.",
  audio_pick: "Listen, then tap the word you heard.",
  vowel_contrast: "Listen closely, then tap the word you heard.",
  word_build: "Tap the letters from right to left to spell {{word}} ({{english}}).",
  word_forge: "Tap the root letters {{root}} into the word pattern, from right to left.",
  analogy_mirror: "Turn {{from}} ({{fromEnglish}}) into {{word}} ({{english}}) by placing {{insert}} in the right gap.",
  root_spot: "Tap the three root letters inside {{word}}.",
  decode_word: "Listen to {{word}}. What do you think it means?",
  deduce_word: "Use the root and the word pattern. What does {{word}} mean?",
  meaning_pick: "Which word means “{{english}}”?",
  phrase_fill: "Tap the word that completes the phrase.",
  phrase_read: "Read the phrase out loud. Tap any word to hear it.",
  passage_read: "Read each line to yourself first, then tap to listen and check.",
  comprehension: "What does this line mean?",
  read_check: "Read the Arabic, then pick what it means.",
  story_read: "Read the whole story from right to left. Tap any word to hear it.",
  sentence_read: "Read this sentence from right to left. Tap any word to hear it, or toggle the Root lens if you want a nudge.",
  payoff: "Now all of them, with no hints. Listen and tap each word.",
  /** A spelling build, right after a wrong tap: one clue for the slot being filled (slot 1 is the rightmost). */
  slot_clue: "Not that one. Slot {{slot}} needs {{letter}}.",
  cousin_check: "Which word comes from the same root as {{anchor}} ({{rootLatin}})?",
  sound_duel: "Listen, then tap the sound you heard.",
  /*
   * A component's own feedback after Check, used only when a step has no guided copy (`guidedFeedback`).
   * Copy lines like the rest, so every answer box renders through `CopyText` and names words with popovers.
   */
  root_found: "Root found: {{root}}.",
  root_missed: "The root of this word is {{root}}.",
  joins_yes: "A connecting letter joins the letter after it. These letters never do:",
  joins_no: "A non-connecting letter never joins the letter after it. These letters never do:",
  dot_reveal: "{{letter}} has {{dots}}.",
  meaning_drift: "Meanings can drift a little from the root: {{word}} means “{{english}}”.",
  cousin_root: "The family root is {{root}}.",
  impostor_letters: "{{word}} shares some letters, but its root is {{root}}.",
  impostor_shape: "{{word}} shares a word pattern, but its root is {{root}}.",
  impostor_role: "{{word}} is the same kind of word, but its root is {{root}}.",
  impostor_rootless: "{{word}} looks close, but it has no 3-letter root.",
} as const satisfies Record<string, CopyLine>;

/** Teach-card titles and bodies, by card. */
export const TEACH_TEMPLATES = {
  letters_one: { eyebrow: "New letter", title: "Meet a new letter", body: "Arabic is written right to left. Tap the letter to hear it." },
  letters_many: { eyebrow: "New letters", title: "Meet {{count}} new letters", body: "Arabic is written right to left. Tap each letter to hear it." },
  dots: {
    eyebrow: "Dots (nuqta)",
    title: "One shape, different dots",
    body: "These letters share one base shape. Only the dots tell them apart: how many, and above or below.",
  },
  joins: {
    eyebrow: "Joining rule",
    title: "Connecting and non-connecting letters",
    body: "Most letters join the letter after them. Six never do, so the next letter starts a new group.",
  },
  forms: { eyebrow: "Letter shapes", title: "{{letter}} changes shape as it connects" },
  connect_rule: {
    eyebrow: "Joining rule",
    title: "A non-connecting letter",
    body: "{{letter}} never connects to the letter after it, so a small gap follows it.",
  },
  vowels: {
    eyebrow: "Short vowels",
    title: "Small marks for short vowels",
    body: "Short vowels are small marks above or below a letter. Here's the word, letter by letter.",
  },
  vowel_pair: { eyebrow: "Vowel pair", body: "Tap each part to hear it." },
  pattern: { eyebrow: "Word pattern", title: "The {{category}} pattern" },
  sounds: {
    eyebrow: "Listen closely",
    title: "Two sounds that are easy to mix up",
    body: "Tap each pair a few times. Next, you'll tell them apart by ear.",
  },
  cousins: {
    eyebrow: "True cousins",
    title: "Same root, same family",
    body: "A true cousin has all three root letters, in order. A look-alike may share a letter or a pattern, but not the whole root.",
  },
  glue: {
    eyebrow: "Everyday words",
    title: "Small everyday words",
    body: "These short words link other words into phrases. Tap each one to hear it.",
  },
  sun_letter: {
    eyebrow: "Sound note",
    title: "Why you won't hear the “l” here",
    body: "In an-nāẓir (“the watcher”), the “l” of “the” blends into the “n” after it. That's normal Arabic, not an audio glitch.",
  },
  article: { eyebrow: "The word for “the”", title: "{{article}} means “the”", body: "{{article}} joins the front of a word, and it's never written on its own." },
  root_reveal: {
    eyebrow: "Root reveal",
    title: "The 3-letter root {{root}}",
    body: "These words share the same three letters, in the same order. That shared set is their 3-letter root.",
  },
  preview: { eyebrow: "Lesson preview" },
  phrase_read: { eyebrow: "Read a phrase" },
  families: { eyebrow: "Word families" },
  story: { eyebrow: "The whole story" },
  /** Followed by "n of count" (`Sentence 2 of 3`). */
  sentence: { eyebrow: "Sentence" },
} as const satisfies Record<string, { eyebrow: string; title?: CopyLine; body?: CopyLine }>;

/** Small UI strings shared by lesson components. */
export const LESSON_UI = {
  showEnglish: "Show English",
  hideEnglish: "Hide English",
  playAudio: "Play audio",
  playAgain: "Play again",
  tapToHear: "Tap to hear",
  justAGuess: "Just a guess",
  patternLetters: "Pattern letters",
  rootLetters: "Root letters",
  newWord: "New word",
  everydayWords: "Everyday words",
  /** Word-family comparison row labels (a row with a word pattern shows the pattern's tag label instead). */
  familyRowVerb: "Action (verb)",
  familyRowOther: "More words",
  /** An empty cell in a word-family grid: a root with no word for that pattern among the words taught. */
  familyEmpty: "Not covered here",
  /** The one-tap ear contrast under a hard letter's card. */
  hearDifference: "Hear the difference",
  /** A look-alike trap: the look-alike letter leaves a gap; the spotted letter joins the next one. */
  gapAfter: "Gap after it",
  joinsNext: "Joins the next letter",
  hearSentence: "Hear the whole sentence",
  /** One beat of a progressive story: its active sentence, word by word in reading order. */
  hearStorySentence: "Hear the sentence",
  /** The listening footer of a story card. */
  tapWordAlone: "Tap any word to hear it on its own.",
  /** A read-along story with one play button for every sentence, in reading order. */
  hearPassage: "Hear the whole story",
  /**
   * The Root lens pill on a story (SPEC §12T): off at first; while on, root letters are gold, pattern letters
   * green, the “● Root ● Pattern” key shows, and a tapped word shows its root's letters and core idea.
   */
  rootLens: "Root lens",
  rootLensOn: "On",
  rootLensOff: "Off",
  /** The Root lens nudge before any word is tapped (a copy line). */
  rootLensTap: "Tap any word to peek at its {root}.",
  /** The Root lens nudge for a word with no root (an everyday word, a glue word; a copy line). */
  rootLensNoRoot: "You learned this as a whole word.",
  /** Eyebrow of a sight word's teach phase (a listening pick that `introduces` it shows the check only after it). */
  sightWord: "Sight word",
  /** Before a root's core meaning in the Root lens nudge ("Core idea: write"). */
  coreIdea: "Core idea",
  /** The sentences already read, dimmed above the active one in a progressive story. */
  storySoFar: "The story so far",
  /** The eyebrow over a light story check under a sentence beat. */
  storyCheck: "Quick story check",
  /** The default title of a listening pick. */
  whichWord: "Which word did you hear?",
  /** A letter-shapes strip (right to left): the letter on its own, then joined at the start / middle / end of a word. */
  formAlone: "On its own",
  formStart: "Start",
  formMiddle: "Middle",
  formEnd: "End",
  /** A spelling-by-ear build: the word's meaning, shown instead of its spelling. */
  meaning: "Meaning",
  correct: "Yes, that's the right answer.",
  wrong: "Your pick missed this time, so the right answer is highlighted.",
  retry: "One more try. You've got this.",
} as const;

/**
 * Daily Warm-Up, the 2× Root Mastery Boost and the end-of-session Root Mastery breakdown (SPEC §13). Calm,
 * self-contained everyday English: no rating words, no scheduler jargon, no penalty lines. `{{param}}` slots are
 * filled with `fillTemplate`; Arabic only ever arrives as copy tokens (`{wordref:id}`, `{root:id}`).
 */
export const MASTERY_UI = {
  warmUp: "Daily Warm-Up",
  /** The Home / Learn card while cards are due and today's boost is still to earn. */
  readyTitle: "Daily Warm-Up · {{count}} {{cards}} (~{{minutes}} min)",
  readyBody: "Complete to activate 1 hour of 2× Root Mastery.",
  start: "Start",
  /** The live countdown pill in the header and the lesson bar (`2× Mastery · 54:12`). */
  boostPill: "2× Mastery · {{left}}",
  /** The header pill on a phone: `2× · 54:12` (the full line stays in the accessible text). */
  boostPillShort: "2× · {{time}}",
  boostTitle: "2× Root Mastery is on",
  boostBody: "Lessons and extra cards grow your roots twice as fast until the timer runs out.",
  practiceExtra: "Practice {{count}} extra {{cards}}",
  caughtUpTitle: "All caught up for today—your roots are locked in.",
  caughtUpBody: "Your next review cards are due {{when}}.",
  doneTitle: "Today's warm-up is done",
  doneBody: "Today's 2× boost is used up, and extra practice still keeps every root sharp.",
  continueLesson: "Continue Lesson {{lesson}}",
  allLessonsDone: "See your roots",
  /** Inside a batch. */
  earPrompt: "Which word did you hear?",
  meaningPrompt: "What does this word mean?",
  rootSpotPrompt: "Tap the 3 root letters",
  retry: "One more try at a card you missed.",
  /** After a miss (each Arabic word a popover), before the card's one retry. */
  missEar: "The word you heard was {{word}}. You get one more try with this card before the warm-up ends.",
  missMeaning: "{{word}} comes from {{root}}. Tap the root to see its core idea.",
  missMeaningWhole: "{{word}} is a word you learned as a whole, without a 3-letter root.",
  nothingDueTitle: "Nothing is due right now",
  nothingDueBody: "Every word is up to date, so check back later.",
  /** The batch's wrap-up. */
  completeEyebrow: "Daily Warm-Up complete",
  completeTitle: "Your roots are sharper",
  boostActive: "2× Root Mastery active · {{clock}}",
  boostEarned: "Every lesson you finish in the next hour grows your roots twice as fast.",
  boostAlreadyEarned: "Today's boost was already earned, so this batch sharpened your roots without a new timer.",
  jumpInto: "Jump into Lesson {{lesson}}",
  backHome: "Back to your journey",
  /** The lesson wrap-up's primary button and its family recap. */
  continueTo: "Continue to Lesson {{lesson}}",
  familyRecap: "Root to family",
  /** Under the family recap: how many words this lesson added. */
  newWords: "{{count}} new {{words}} added to your library",
  /** A quiet tag on a recap word this lesson added. */
  newTag: "New",
  /** The points a root just gained, counted up during the wrap-up (`+84`). */
  pointsGained: "+{{points}}",
  reviewMore: "Review {{count}} more {{cards}}",
  /** The shared Root Mastery panel at the end of every lesson, mini-passage and warm-up. */
  rootsProgressed: "Roots progressed",
  /** `{{tier}}` is the new star tier, e.g. `2★`. */
  tierUp: "Tier up · {{tier}}",
  boostApplied: "2× Mastery Boost applied",
  /** `{{peak}}` is the star tier being won back, e.g. `2★`. */
  muscleMemory: "Muscle memory rebound · faster climb back to {{peak}}",
  cleanRun: "Clean run · no hints used",
  /** `/roots`: a root that drifted below its peak. */
  readyToSharpen: "Ready to sharpen · muscle memory active",
  rootTier: "Root tier",
  /** The warm-up card before any review cards exist. */
  lockedBody: "Finish Lesson 1-1 to unlock a short daily review. Each day's warm-up switches on one hour of 2× Root Mastery.",
  /** The boost card's countdown, read aloud by screen readers. */
  boostLeft: "{{clock}} left on 2× Root Mastery",
  /** Inline on a root row in the Journey workspace while a root is below its peak. */
  muscleMemoryShort: "Muscle memory · fast climb to {{peak}}",
  /** A root's stars as words, e.g. "2 of 3 stars". */
  starsOf: "{{tier}} of 3 stars",
} as const;

/**
 * The Journey workspace (`/` and `/learn`) and the Root Codex (`/roots`). Everyday English, sentence case;
 * Arabic only ever comes from vetted data, rendered through `ArabicText`.
 */
export const WORKSPACE_UI = {
  journeyTitle: "Your journey",
  lessonsFinished: "{{done}} of {{total}} lessons finished",
  chapter: "Chapter {{n}}",
  chapterComplete: "Complete",
  chapterProgress: "In progress · {{done}} of {{total}} finished",
  chapterLocked: "Opens after Chapter {{prev}}",
  chapterDoneNote: "Every lesson and story in this chapter is finished.",
  showLessons: "Show lessons",
  hideLessons: "Hide lessons",
  lessonDone: "Finished · tap to replay",
  lessonLocked: "Unlocks after Lesson {{prev}}",
  lessonDev: "Open for preview while testing",
  focusMeta: "Lesson {{lesson}} · about {{min}} to {{max}} minutes",
  startLesson: "Start Lesson {{lesson}}",
  newLetter: "New letter",
  hearLetter: "Hear the letter {{name}}",
  root: "Root",
  storyEyebrow: "Chapter {{n}} milestone · Progressive story",
  storyLocked: "{{count}}-sentence reading · Unlocks after Lesson {{prev}}",
  storyReady: "{{count}}-sentence reading · Ready when you are",
  storyDone: "{{count}}-sentence reading · Finished",
  readStory: "Read the story",
  readAgain: "Read again",
  preview: "Preview",
  chapterNextTitle: "Chapter {{n}}",
  chapterNextTag: "Coming soon",
  chapterNextBody: "Chapter {{n}} is still being written. Finish Chapter {{prev}} and you'll be ready the day it opens.",
  rootMastery: "Root mastery",
  openCodex: "Open Root Codex",
  newestRoot: "See your newest root",
  noRootsYet: "Finish Lesson 1-1 to grow your first root.",
  /** Under a short Root mastery list (fewer than four roots). */
  rootsAppearHint: "New roots appear here as you finish lessons.",
  allDone: "Every lesson is finished. Replay any lesson, or keep your roots sharp with the daily warm-up.",
  /** The Constellation readout's quick-start cue (`{{lesson}}` = `2-4`). */
  cueWarmUp: "Warm up first to switch on 2× Root Mastery, then continue Lesson {{lesson}}.",
  cueBoost: "2× Root Mastery is on, so Lesson {{lesson}} grows your roots twice as fast.",
  viewLessons: "View {{count}} lessons",
  upNext: "Up next",
  upNextMeta: "Up next · Lesson {{lesson}} · {{title}} · {{min}} to {{max}} min",
  newLetters: "New letters",
  lessonFinished: "Finished",
  storyOpens: "Opens after Lesson {{prev}}",
  chapterStillWriting: "Still being written",
  /** The mini-passage node's tooltip and label (`2-P · Chapter 2 Reading`). */
  nodeLabel: "{{lesson}} · {{title}}",
  /** A journey node's accessible name, e.g. "Lesson 2-3, The Guardian, finished". */
  nodeFinished: "Lesson {{lesson}}, {{title}}, finished",
  nodeNext: "Lesson {{lesson}}, {{title}}, up next",
  nodeLocked: "Lesson {{lesson}}, {{title}}, unlocks after Lesson {{prev}}",
  nodePreview: "Lesson {{lesson}}, {{title}}, open for preview",
} as const;

export const CODEX_UI = {
  indexLabel: "Root index",
  search: "Search roots or meanings",
  filterAll: "All roots",
  filterClimbing: "Still climbing",
  filterMastered: "Mastered",
  noMatch: "No root matches that search yet.",
  backToIndex: "All roots",
  hearRoot: "Hear the root letters one by one",
  coreMeaning: "Core meaning",
  masteryStars: "{{tier}} of 3 stars",
  familyTitle: "The family, one word per pattern",
  slotAction: "Action",
  slotPerson: "Person",
  slotPlace: "Place",
  slotTool: "Tool",
  slotResult: "Result",
  slotLater: "Unlocks in a later lesson",
  slotLocked: "Unlocks in Lesson {{lesson}}",
  alsoTitle: "Also in this family",
  slotThing: "Thing",
  shapesTitle: "How each pattern shapes the root",
  /** The astrolabe's explainer for the chosen station (`How this pattern shapes the root · Place`). */
  shapeTitle: "How this pattern shapes the root · {{slot}}",
  actionRule: "Just the three root letters, each with a short vowel, tell you the action happened.",
  actionBridge: "The action word works a lot like a plain past-tense verb in English, such as wrote or opened.",
  alsoNone: "No other words from this root yet. More arrive in later lessons.",
  hearLetter: "Hear the letter {{name}}",
  stationHear: "{{slot}}: {{meaning}}, hear the word",
  rootsCount: "{{count}} roots",
  codexTitle: "Root Codex",
  notGrown: "Grows in Lesson {{lesson}}",
  devPreview: "Dev preview",
  gateTitle: "The Root Codex opens soon",
  gateBody: "Finish Lesson 1-3 to open the Root Codex, where every root you learn keeps its whole word family.",
  everyday: "Everyday words",
  everydayBody: "Words you learn as a whole, without a 3-letter root.",
} as const;

/**
 * The Atlas (`/atlas`): the word sky (every charted word as a star, grouped by root, with the Pattern Lens) and the
 * eight Observatory plates. Plain words only: a plate is "earned", never forged or unlocked like a game prize.
 */
export const ATLAS_UI = {
  tab: "Atlas",
  title: "Your Atlas",
  wordsCharted: "{{count}} words charted",
  wordCharted: "{{count}} word charted",
  roots: "{{count}} roots",
  root: "{{count}} root",
  tapHint: "Tap any star to hear its word.",
  moreRoots: "More roots join the sky as you finish lessons.",
  uncharted: "Words still to come",
  lensLabel: "Pattern lens",
  lensAll: "All words",
  rootKey: "Root",
  hearWord: "Hear {{translit}}, {{meaning}}",
  openInCodex: "Open in Root Codex",
  closeCard: "Close",
  switchLabel: "Atlas view",
  sky: "Sky",
  plates: "Plates",
  platesTitle: "Observatory plates",
  platesCount: "{{done}} of {{total}} earned",
  filterAll: "All",
  filterEarned: "Earned",
  filterProgress: "In progress",
  showing: "Showing: {{plate}}",
  clear: "Clear",
  nothingYet: "Nothing charted toward this one yet.",
  spotlightInSky: "Spotlight in the sky",
  plateEarned: "Earned",
  plateInProgress: "In progress",
  progressRoots: "{{done}} of {{total}} roots",
  progressWords: "{{done}} of {{total}} words",
  progressStars: "{{done}} of {{total}} stars",
  progressNext: "{{progress}} · next in {{lesson}}",
  opensIn: "Opens in {{lesson}}",
  gateTitle: "Your Atlas opens soon",
  gateBody: "Finish Lesson 1-3 to open your Atlas, where every word you learn becomes a star in the sky.",
  firstLightLine: "Your first word charted.",
  rootAwakenedLine: "Every word of one root charted.",
  spacesPlacesLine: "The same place pattern on two roots.",
  chapterOneEclipseLine: "The Chapter 1 story, read start to finish.",
  fixedStarLine: "A root held at 3★.",
  personPatternLine: "The person pattern on every root.",
  courtyardReaderLine: "The Chapter 2 courtyard story, read through.",
  unassistedEyeLine: "Read any story with the Root lens off.",
} as const;

/** The plates' names: titles, like lesson titles (Title Case), checked for game terms by the validator. */
export const PLATE_NAMES = {
  firstLight: "First Light",
  rootAwakened: "Root Awakened",
  spacesPlaces: "Spaces & Places",
  chapterOneEclipse: "Chapter 1 Eclipse",
  fixedStar: "Fixed Star",
  personPattern: "The Person Pattern",
  courtyardReader: "Courtyard Reader",
  unassistedEye: "Unassisted Eye",
} as const;
