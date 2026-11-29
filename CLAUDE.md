# CLAUDE.md — Badra Repository Guide

## Canonical Docs
- Read `SPEC.md` before designing or implementing any feature. It holds:
  - the exact Tactile Ceramic palette and responsive layouts;
  - the vetted Arabic lexicon (21 words, 5 roots, 5 glue words);
  - the lesson map (`L1-1a`, `L1-1b`, `L1-1c`, `L1-2` … `L2-P`) and the Word-Forge Vault table (`1-1` to `2-5`);
  - the FSRS and Vault math (§6, §10D) and the stabilization rules (§10E). §10 (`v0.1.5`) supersedes the old 3×2 auto-battler.
- Read and update `TASKS.md` after every task (`[x]` on verified completion; append bugs to **QA & Bug Queue**).

## Non-Negotiable Guardrails
1. **Tactile Ceramic Only:**
   - Use CSS variables from `src/app/globals.css` and the 6 locked primitives in `src/components/ceramic/` (`SurfacePlate`, `CeramicButton`, `WordTile`, `CustomGlyph`, `ProgressBar`, `ArabicText`; `ArabicText.tsx` also exports `ArabicSegments` for in-word highlights).
   - Banned: `slate-*`, `gray-*`, `zinc-*`, `indigo-*`, `purple-*`, `violet-*`, `cyan-*`, `backdrop-blur`, `blur-3xl`, neon glows, dark glassmorphism, and UI button emojis.
   - Info plates stay flat (zero shadow); only `CeramicButton` and `WordTile` use the `3px` ink press-lip.
2. **Zero Invented Arabic:**
   - Never generate new Arabic words, roots, or harakat. Pull strictly from `src/data/mvpLexicon.ts` and `src/data/mvpCurriculum.ts`.
   - Render every Arabic string through `ArabicText`, which enforces `dir="rtl"`, `[unicode-bidi:isolate]`, `leading-[1.9]`, and Amiri / Noto Naskh Arabic so harakat never clip. Never type Arabic into English copy strings.
   - Highlight letters inside a word only with `ArabicSegments` (color only — no weight, padding, background, opacity or display changes) so iOS Safari keeps cursive joins.
   - `ttsOverride`, `phrasePartial` and the letter-clip `tts` syllables in `LETTER_NOTES` are vetted fields used verbatim (never computed). `phraseTargetIndex` (0-based whitespace token) locates the target word in `phraseVoweled`, `phrasePartial`, and `phraseUnvoweled`.
   - The only derived Arabic is `stripHarakat()` output (strips `U+064B–U+065F`, `U+0610–U+061A`, `U+06D6–U+06ED` + dagger alif `U+0670`) for 3★ phrases and answer matching. Pure splits of vetted text are also allowed: `letterClusters()` (index by base-letter cluster, never by UTF-16 unit), `splitArabicTokens()`, `splitSentences()`, `stripPunctuation()`, `splitDefiniteArticle()`, and `letterForms()` (Start / Middle / End built with the invisible ZWJ only).
3. **Pure Deterministic Engines:** `src/engine/*` (incl. `vaultSim.ts`) must have zero React imports and zero timers (`setTimeout`/`setInterval`).
4. **Global Audio Mutex:** All audio goes through `src/lib/audio.ts` (`/audio/{key}.mp3?v=2` → `/api/tts` → `speechSynthesis`), one shared `<audio>` element unlocked by the first tap (iOS). Bump `AUDIO_VERSION` after re-voicing MP3s.
5. **Plain-English Progressive UX:**
   - Follow cumulative, monotonic Milestone `0–4` gating strictly (gates use `milestone >= N`, never `===`), including staggered Workbench Charm kinds (M1 Place, M2 Ward, M3 Tool) and slots (1 / 2 / 3).
   - Use `src/lib/uiLabels.ts` (never fantasy jargon) and direct teaching terms only: letter, dot (*nuqta*), short vowel (fatha / kasra / damma), long vowel, sukun, connecting vs. non-connecting letter, 3-letter root, word pattern. No metaphors (boat, hinge, stopper, mold, bridge, wall).
   - Main Learn path nodes are always free and unlock sequentially (`L1-1a` → `L2-P`). Lessons run full-screen at `/learn/[lessonId]` (`min-h-[100dvh]` + safe-area bottom padding). No more than 2 graded steps of one mechanic in a row (`paceSteps`).
6. **Vaults = Real Words Only (SPEC §10C), at `/battle` (tab visible from M0; the Practice Vault, built from the five vetted L1-1 words and never saved, runs until `L1-1c`):**
   - Every unlocked word is a Vault hand tile; only the 9 `place`/`tool`/`ward` words can be slotted as Workbench Charms (max 3), and slotted charms stay in the hand too. Hand tiles show Arabic only (no English) during play, and the Lock multiplier stays hidden (`?×`) until a Forge commits.
   - `bab` (no root) sits on the Everyday Words shelf in the Root Garden. Early Craft exists only for the 5 words with non-null `craftInkCost`.
7. **Teach → Touch → Build (SPEC §10A):** Never quiz an untaught letter, vowel, dot rule, joining rule, root or Word Shape. Planner steps declare their concepts (`stepConcepts`); the `Teacher` in `lessonPlan.ts` inserts Micro-Teach cards, and `test-sprint2-lessons.ts` fails on any untaught concept.

## Standard Commands
- Dev server: `npm run dev`
- Type/production check: `npm run build`
- Engine + vetted-content test (re-checks lexicon/stages against SPEC.md): `npx tsx scripts/test-sprint1-engines.ts`
- Engine / content tests: `npx tsx scripts/test-sprint1-engines.ts` and `npx tsx scripts/test-sprint2-lessons.ts` (pacing cap, full curriculum option audit, `الـ` alignment, Mastery Test)
- Deterministic Vault engine test (rules, zero dead hands, anti-random calibration, `migrateV1ToV2`): `npx tsx scripts/test-vault-engine.ts`
- Generate static ElevenLabs MP3s: `npx tsx scripts/generate-audio.ts` (`--dry-run` lists clips without calling the API; `--force --keys=bab,kitab` re-voices specific clips)
