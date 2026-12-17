/**
 * Every piece of lesson chrome a component shows: eyebrows, button and box labels, captions, accessible names and
 * small status lines. Components never type English inline in JSX (CLAUDE.md, "Zero inline component micro-copy";
 * `test-sprint2-lessons.ts` scans `src/components/lesson/` for it), so every label is reviewable here at a glance.
 *
 * Rules: plain everyday English, no slogans, no filler. A label that adds nothing beyond the visual or the prompt is
 * deleted, never reworded ("Delete before rewriting"). `{{param}}` slots are filled with `uiText()`; Arabic never
 * appears here. `LESSON_UI` lines may hold copy tokens and render through `CopyText`; `UI_COPY` lines are plain text.
 * Checked by `scripts/validate-content.ts` (jargon, metaphors, game terms, mid-sentence Title Case).
 */
import { fillTemplate } from "./copy";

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
  /** The small centered badge a preview's hidden word shows in place of its meaning (a later step works it out). */
  mysteryMark: "?",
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
  atWordEnd: "At the end of a word",
  /** A spelling-by-ear build: the word's meaning, shown instead of its spelling. */
  meaning: "Meaning",
  correct: "Yes, that's the right answer.",
  wrong: "Your pick missed this time, so the right answer is highlighted.",
  retry: "One more try. You've got this.",
} as const;

/** Fills a `{{param}}` slot in a `UI_COPY` line (numbers are written as digits). */
export function uiText(template: string, params: Readonly<Record<string, string | number>> = {}): string {
  return fillTemplate(template, Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])));
}

/** Plain-text lesson chrome, by where it shows. */
export const UI_COPY = {
  /** Keyboard hints beside a button on a desktop. */
  keys: { space: "Space", enter: "Enter", esc: "Esc" },
  /** Shared buttons and accessible names. */
  common: {
    continue: "Continue",
    check: "Check",
    checkCount: "Check ({{picked}}/{{need}})",
    back: "Back",
    next: "Next",
    finish: "Finish",
    close: "Close",
    hint: "Hint",
    choices: "Choices",
    letters: "Letters",
    letterN: "Letter {{n}}",
    optionN: "Option {{n}}",
    tileN: "Tile {{n}}",
    hear: "Hear {{what}}",
    /** A preview tile whose meaning a later step works out (its caption is the `?` badge). */
    hearMysteryWord: "Hear a word you will work out next",
    hearQuoted: "Hear “{{what}}”",
    hearWordN: "Hear word {{n}}",
    hearTheWord: "Hear the word",
    hearTheLetter: "Hear the letter",
    hearTheLetterNamed: "Hear the letter {{name}}",
    hearIt: "Hear it",
    hearItIn: "Hear it in",
    hearThemInOrder: "Hear them in order",
    hearThisExample: "Hear this example",
    noArabicVoice: "This device has no Arabic voice installed, so some sounds may be missing. Read along with the text.",
    wordPattern: "Word pattern",
    patternCaption: "{{category}} pattern",
    root: "root",
    /** A word popover's letter strip: the sound label under a letter that is written but not said (the ل of الدَّارِس). */
    silentLetter: "silent",
  },
  /** The lesson frame: header, dock, exit sheet, Dev step jumper and the completion screen. */
  runner: {
    exit: "Exit lesson",
    exitTitle: "Exit lesson (Esc)",
    progress: "Lesson {{lesson}} progress",
    reviewing: "Reviewing",
    reviewingTitle: "You've finished this lesson, so you can move freely. Nothing here changes your progress.",
    backAria: "Back to the previous step",
    nextAria: "Skip to the next step",
    finishAria: "Finish the review",
    step: "Step",
    jumpToStep: "Jump to step",
    leaveTitle: "Leave this lesson?",
    leaveBody: "You can start it again any time. It's always free.",
    keepGoing: "Keep going",
    leave: "Leave lesson",
    notSaved: "This lesson couldn't be saved",
    previewed: "Lesson {{lesson}} previewed",
    reviewed: "Lesson {{lesson}} reviewed",
    complete: "Lesson {{lesson}} complete",
    inkEarned: "+{{ink}} Ink",
    devNothingSaved: "Dev preview: nothing was saved. Your progress and review schedule stay as they were.",
    replayNothingSaved: "Replays are for practice: your progress and review schedule stay as they were.",
    vaultHand: "New words also joined your Vault hand.",
    masteryCheck: "Mastery check",
    masteryCheckLine: "Mastery check: {{words}}, logged as a review toward 2★.",
    masteryCheckNow: "Mastery check: {{words}}, logged as a review toward 2★ (now 2★).",
    vaultsUnlocked: "Vaults unlocked: your words are your hand, and {{words}} is slotted as your first charm.",
    firstVault: "Crack your first Vault",
    replay: "Replay lesson",
    locked: "This lesson is locked. Returning to Learn.",
    loading: "Loading lesson",
  },
  /** Teaching cards (`TeachBeat`). */
  teach: {
    letterShapes: "Letter shapes",
    formsList: "{{forms}} forms",
    sharedBaseShape: "Shared base shape",
    sameBaseShape: "same base shape",
    baseShape: "Base shape",
    dotFamily: "Letters and their dots",
    nonConnecting: "Non-connecting letters:",
    exampleWord: "Example word, letter by letter",
    edgeKey: "A gold edge connects to the next letter. A dark edge is a non-connecting letter.",
    joined: "Joined",
    gapAfter: "Gap after it",
    lettersAndVowels: "Letters and their vowels",
    newVowelMarks: "New vowel marks",
    patternGives: "(“{{core}}”) in this pattern gives “{{english}}”.",
    hearSound: "Hear sound {{n}}{{side}}",
    cousins: "Cousins",
    share: "share",
    lookAlike: "Look-alike",
    lookAlikeLine: "shares a letter, not the root.",
    everydayWords: "Everyday words",
    articleCaption: "“{{english}}”, joined to the front of a word",
    theWord: "“the {{english}}”",
    hearInPhrase: "Hear it in the phrase",
    hearThePhrase: "Hear the phrase",
    vowelPair: "Vowel pair",
    shortVowel: "Short vowel",
    letterAlone: "Letter on its own",
    nonConnectingBadge: "Non-connecting",
    longVowel: "Together: long vowel",
  },
  /** Place the dots (`DotPlacer`). */
  dots: {
    eyebrow: "Place the dots",
    title: "Where do the dots go for the {{letter}} you hear?",
    body: "Pick how many dots the letter has and where they sit.",
    choices: "Dot choices",
    glyphBefore: "Base shape",
    glyphPicked: "The picked dots on the base shape",
    glyphAfter: "The right letter",
    theLetter: "the letter {{name}}",
    /** A wrong pick that makes another letter of the family: what those dots make, by the letter's name. */
    madeNone: "With no dots, you get {{name}}.",
    madeOne: "{{dots}} makes {{name}}.",
    madeMany: "{{dots}} make {{name}}.",
    noLetter: "{{dots}} on this shape don't make an Arabic letter.",
    inWord: "In",
    /** Each dot choice, by zone and count. */
    none: "no dots",
    "above-1": "one dot above",
    "above-2": "two dots above",
    "above-3": "three dots above",
    "below-1": "one dot below",
    "below-2": "two dots below",
    "below-3": "three dots below",
  },
  /** Finding letters, Root Spotter and building words. */
  spot: {
    findEyebrow: "Find the letters",
    spotlightEyebrow: "Shape spotlight",
    tapLetter: "Tap the letter",
    tapLetters: "Tap the {{n}} letters",
    lettersInWord: "Letters in the word",
    onItsOwn: "On its own",
    joinedToNext: "Joined to the next letter",
    rootEyebrow: "Root spotter",
    tapRoot: "Tap the 3 root letters",
    tapRootAgain: "Try again: tap the 3 root letters",
    rootFound: "Root found:",
    rootIs: "The root of this word is",
  },
  build: {
    eyebrow: "Build",
    title: "Build “{{english}}”",
    body: "Tap the letters right to left. The first letter goes on the right.",
    targetWord: "Target word",
    slots: "Word slots",
    tiles: "Letter tiles",
    playAgain: "Play again",
    showNextTile: "Show me the next tile",
    doneWithHint: "You spelled the whole word, with help from a hint.",
    done: "You spelled the whole word correctly.",
    revealed: "The word took more than one try, so here is the finished word and its meaning.",
  },
  join: {
    eyebrow: "Connect or break",
    title: "Does the first letter connect to the next one?",
    body: "Arabic reads right to left, so the first letter is on the right. Is it a connecting or a non-connecting letter?",
    pair: "Letter pair",
    unset: "Join: not set",
    connectsAria: "Join: connects",
    breaksAria: "Join: does not connect",
    connects: "Connects",
    breaks: "Does not connect",
    inWord: "In the word",
  },
  /** Phrases, sentences and the read-along story. */
  read: {
    wordsInPhrase: "Words in this phrase",
    wordsInSentence: "Words in this sentence",
    hearPhrase: "Hear phrase",
    /** A phrase check's peek tile (an older word, before Check): a tap plays it and opens its meaning. */
    peekWordN: "Hear word {{n}} and see what it means",
    /** A phrase check's line under its note, from the number of peek tiles on the card (before Check). */
    peekHelp: "Tap underlined words for help.",
    peekHelpOne: "Tap the underlined word for help.",
    /** An empty blank in a fill-in-the-blank line, read by a screen reader. */
    blank: "Blank",
    hearSentence: "Hear the sentence",
    hearSentenceN: "Hear sentence {{n}}",
    story: "Story",
    rootLetters: "Root {{letters}}",
    listenFirst: "Listen first",
    readingCheck: "Reading check",
    readThenPick: "Read it, then pick what it means",
    passageEyebrow: "Mini-passage · sentence {{n}} of {{count}}",
    passageTitle: "Read it, then tap a word to hear it",
    nextSentence: "Next sentence",
    sayPassage: "Now say the whole passage aloud once",
    sayAloud: "Say it aloud once",
    said: "Nice",
    lessonsList: "Lessons {{lessons}}",
    lessonOne: "Lesson {{lesson}}",
    and: "and",
  },
  /** Meaning, pattern and sound checks. */
  decode: {
    figureItOut: "Figure it out",
    whatMeans: "What do you think it means?",
    matchMeaning: "Match the meaning",
    whichMeans: "Which word means “{{english}}”?",
    wordRound: "Word {{n}} of {{count}}",
    whatLineMeans: "What does this line mean?",
    soundContrast: "Sound contrast",
    definiteEnglish: "The {{english}}",
    turnInto: "Turn “{{from}}” into “{{to}}”",
    placeThis: "Place this",
    lettersAndGaps: "Letters and gaps",
    putInGap: "Put it in gap {{n}}",
  },
  /** Steps no current lesson uses (kept for the parked game layer and older plans). */
  legacy: {
    duelEyebrow: "Listening duel",
    duelTitle: "Which sound did you hear?",
    listenFor: "Listen for",
    versus: "vs",
    cousinEyebrow: "True cousin or impostor?",
    cousinTitle: "Which word is a true cousin of this one?",
    cousinBody: "True cousins share the same 3-letter {{root}}, in the same order.",
    forgeEyebrow: "Forge",
    forgeTitle: "Forge “{{english}}”",
    forgeTap: "Tap the",
    forgeInto: "(“{{core}}”) into the word pattern, right to left.",
    rootSlots: "Root letter slots",
    letterTray: "Letter tray",
    ordinals: "1st|2nd|3rd",
    deduceEyebrow: "Deduce",
    deduceTitle: "Use the clues. What does this word mean?",
    star1: "Fully voweled",
    star2: "Some vowels removed",
    star3: "No vowels",
    star3Phrase: "No vowels, use the phrase",
    phraseFillEyebrow: "Phrase fill · {{level}}",
    phraseFillTitle: "Tap the missing word",
    missingWord: "missing word",
    missingWordAl: "missing word, starting with al-",
    showEnglishHint: "Show English (hint)",
    readItEyebrow: "Read it · {{level}}",
    readItTitle: "What does the colored word mean?",
  },
  /** The 60-second placement check (`PlacementGate`). */
  placement: {
    label: "Placement check",
    timeLeft: "Time left",
    seconds: "{{n}}s",
    title: "Already read Arabic?",
    body: "Hear {{count}} words and tap each one. Get {{pass}} of {{count}} in {{seconds}} seconds to skip ahead to Lesson {{lesson}}.",
    start: "Start the 60s check",
    progress: "{{n}} of {{count}}",
    eyebrow: "Placement",
    passed: "{{score}} of {{count}}: you can skip ahead",
    welcome: "Welcome in",
    marked: "Lessons {{lessons}} marked complete",
    ink: "+{{ink}} Ink",
    charms: "{{words}} slotted as workbench charms",
    startOver: "Let's start from the first lesson",
    startOverBody: "Lesson 1-1 only takes a few minutes, and it's where your first root appears.",
    startLesson: "Start lesson 1-1",
    notNow: "Not now",
  },
  /** The Daily Warm-Up sheet. */
  warmUp: {
    progress: "Warm-up progress",
    notSaved: "This warm-up couldn't be saved",
  },
} as const;
