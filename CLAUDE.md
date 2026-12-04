# CLAUDE.md — Badra Repository Guide

## Canonical Docs
- Read `SPEC.md` before designing or implementing any feature. It holds:
  - the exact Tactile Ceramic palette and responsive layouts;
  - the vetted Arabic lexicon (21 words, 5 roots, 5 glue words);
  - the lesson map (`L1-1`, `L1-2`, `L1-3`, `L1-P`, `L2-1` … `L2-P`) and the Word-Forge Vault table (`1-1` to `2-5`);
  - the FSRS and Vault math (§6, §10D) and the stabilization rules (§10E). §10 (`v0.1.5`) supersedes the old 3×2 auto-battler; §11 (`v0.1.7`) supersedes the `L1-1a`–`L1-1c` split, the old fonts and the old audio rules; §12 (`v0.1.8`) supersedes `lessonCopy.ts` and the intro.
  - Lessons are data (SPEC §12): entities in `src/data/entities/`, one manifest per lesson in `src/data/lessons/{lessonId}.ts` (only entity IDs plus optional copy: `note`, `prompt`, `hint`, `onCorrect`, `reveal`, a vowel `callout`), shared prompts and UI lines in `src/data/promptTemplates.ts`, compiled by `compileManifest` in `src/engine/lessonPlan.ts`. Never branch on a lesson ID in `LessonRunner` or lesson components; add or edit a manifest instead. Run `npm run validate` after any content or copy change (it must report 0 errors and 0 warnings).
  - **Human-written lesson copy is used verbatim.** Never rewrite, shorten or paraphrase copy the product owner wrote (e.g. the 12-beat `L1-1` and `L1-2` briefs in `src/data/lessons/L1-1.ts` and `L1-2.ts`, checked line by line by `test-sprint2-lessons.ts`). Only its Arabic is written as copy tokens that resolve to the same vetted text. The validator checks integrity and sentence case only: no length cap, no style word list.
  - `L1-1` is the gold-standard lesson (`L1-2` follows the same 12-beat shape): every beat has something to tap, nothing plays on entry. New reusable step features live in the renderer and the compiler, never as lesson-ID branches.
- Read and update `TASKS.md` after every task (`[x]` on verified completion; append bugs to **QA & Bug Queue**).

## Non-Negotiable Guardrails
1. **Tactile Ceramic Only:**
   - Use CSS variables from `src/app/globals.css` and the 6 locked primitives in `src/components/ceramic/` (`SurfacePlate`, `CeramicButton`, `WordTile`, `CustomGlyph`, `ProgressBar`, `ArabicText`; `ArabicText.tsx` also exports `ArabicSegments` for in-word highlights).
   - Banned: `slate-*`, `gray-*`, `zinc-*`, `indigo-*`, `purple-*`, `violet-*`, `cyan-*`, `backdrop-blur`, `blur-3xl`, neon glows, dark glassmorphism, and UI button emojis.
   - Info plates stay flat (zero shadow); only `CeramicButton` and `WordTile` use the `3px` ink press-lip.
2. **Zero Invented Arabic:**
   - Never generate new Arabic words, roots, or harakat. Pull strictly from `src/data/mvpLexicon.ts` and `src/data/mvpCurriculum.ts`.
   - Render every Arabic string through `ArabicText`, which enforces `dir="rtl"`, `[unicode-bidi:isolate]`, `leading-[1.9]`, and Scheherazade New (`font-scheherazade`, `--font-arabic`) so harakat never clip. Never type Arabic into English copy strings: use copy tokens (`{word:x}`, `{letter:id}`, `{start:id}`, `{vowel:..}`, `{root:..}`, `{glue:..}`, `{article}`, `{cluster:word:i}` = letter cluster `i` of a vetted word in its joined shape, e.g. `مَـ`), which `CopyText` resolves from vetted data and renders in `ArabicText`. Vowel-pair syllables are cluster slices of vetted words (`src/data/entities/vowels.ts`).
   - Highlight letters inside a word only with `ArabicSegments` (color only — no weight, padding, background, opacity or display changes) so iOS Safari keeps cursive joins.
   - `ttsOverride`, `phrasePartial` and the letter-clip `tts` syllables (`LETTER_NOTES` / `src/data/entities/letters.ts`) are vetted fields used verbatim (never computed). `phraseTargetIndex` (0-based whitespace token) locates the target word in `phraseVoweled`, `phrasePartial`, and `phraseUnvoweled`.
   - The only derived Arabic is `stripHarakat()` output (strips `U+064B–U+065F`, `U+0610–U+061A`, `U+06D6–U+06ED` + dagger alif `U+0670`) for 3★ phrases and answer matching. Pure splits of vetted text are also allowed: `letterClusters()` (index by base-letter cluster, never by UTF-16 unit), `splitArabicTokens()`, `splitSentences()`, `stripPunctuation()`, `splitDefiniteArticle()`, and `letterForms()` (Start / Middle / End built with the invisible ZWJ only).
3. **Pure Deterministic Engines:** `src/engine/*` (incl. `vaultSim.ts`) must have zero React imports and zero timers (`setTimeout`/`setInterval`).
4. **Global Audio Mutex:** All audio goes through `src/lib/audio.ts` (`/audio/{key}.mp3?v=6` → `/api/tts` → `speechSynthesis`), one shared `<audio>` element unlocked by the first tap (iOS). Bump `AUDIO_VERSION` (now `6`) after re-voicing MP3s. Audio is **tap-to-play only**: nothing plays on mount; listening drills show a prominent Play audio button (`ListenButton prominent`), and only the "Auto-play listening drills" setting (`autoPlayDrills`, default off) may play a drill's sound as it opens. ElevenLabs requests go through `src/lib/elevenLabs.ts` (`eleven_v4`, `language_code: "ar"`, `TTS_CONTEXT` previous/next text for isolated clips); `ttsOverride` is the clean voweled form.
5. **Plain-English Progressive UX:**
   - Follow cumulative, monotonic Milestone `0–4` gating strictly (gates use `milestone >= N`, never `===`), including staggered Workbench Charm kinds (M1 Place, M2 Ward, M3 Tool) and slots (1 / 2 / 3).
   - Use `src/lib/uiLabels.ts` (never fantasy jargon) and direct teaching terms only: letter, dot (*nuqta*), short vowel (fatha / kasra / damma), long vowel, sukun, connecting vs. non-connecting letter, 3-letter root, word pattern. No metaphors (boat, hinge, stopper, mold, bridge, wall).
   - Main Learn path nodes are always free and unlock sequentially (`L1-1` → `L2-P`); a fresh player starts directly in `L1-1` (the intro and `hasSeenIntro` were removed in v0.1.8; `/learn/intro` redirects to `/learn/L1-1`). Lessons run full-screen at `/learn/[lessonId]` (`min-h-[100dvh]` + safe-area bottom padding). No more than 2 graded steps of one mechanic in a row (`paceSteps`).
6. **Vaults = Real Words Only (SPEC §10C), at `/battle` — parked since v0.1.7 (`VAULTS_PARKED` in `src/lib/featureFlags.ts`: no tab, no Home CTAs; `/battle` still works by URL and from the `?dev=1` drawer). Don't delete `/battle`, `vaultSim.ts` or the Vault tests. Unparked, the Practice Vault (five vetted words, never saved) runs until `L1-2`:**
   - Every unlocked word is a Vault hand tile; only the 9 `place`/`tool`/`ward` words can be slotted as Workbench Charms (max 3), and slotted charms stay in the hand too. Hand tiles show Arabic only (no English) during play, and the Lock multiplier stays hidden (`?×`) until a Forge commits.
   - `bab` (no root) sits on the Everyday Words shelf in the Root Garden. Early Craft exists only for the 5 words with non-null `craftInkCost`.
7. **Teach → Touch → Build (SPEC §10A):** Never quiz an untaught letter, vowel, dot rule, joining rule, root or Word Shape. Planner steps declare their concepts (`stepConcepts`); the `Teacher` in `lessonPlan.ts` inserts Micro-Teach cards, and `test-sprint2-lessons.ts` fails on any untaught concept.

## Standard Commands
- Dev server: `npm run dev`
- Type/production check: `npm run build`
- Engine + vetted-content test (re-checks lexicon/stages against SPEC.md): `npx tsx scripts/test-sprint1-engines.ts`
- Engine / content tests: `npx tsx scripts/test-sprint1-engines.ts` and `npx tsx scripts/test-sprint2-lessons.ts` (pacing cap, full curriculum option audit, `الـ` alignment, Mastery Test)
- Deterministic Vault engine test (rules, zero dead hands, anti-random calibration, `migrateV1ToV2`): `npx tsx scripts/test-vault-engine.ts`
- Content validator (entities, audio keys, copy tokens and sentence case, manifests, option validity, no lesson IDs in `LessonRunner`): `npm run validate`
- Generate static ElevenLabs MP3s: `npx tsx scripts/generate-audio.ts` (`--dry-run` lists clips and their mode without calling the API; `--force --keys=bab,kitab` re-voices specific clips; `--model=` overrides `eleven_v4`; every clip is voiced on its own with `previous_text` / `next_text` context; `--slice` (opt-in, needs `--keys`, off by default because harakat throw off ElevenLabs' character timestamps) cuts those clips from a carrier sentence with ffmpeg (`FFMPEG_PATH` → `ffmpeg-static` → `PATH`); letter clips must send letter + fatha (alif = `آ`), never a bare consonant or a word; the clip list is derived from the entities)
