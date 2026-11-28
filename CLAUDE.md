# CLAUDE.md — Badra Repository Guide

## Canonical Docs
- Read `SPEC.md` before designing or implementing any feature. It holds:
  - the exact Tactile Ceramic palette and responsive layouts;
  - the vetted Arabic lexicon (21 words, 5 roots, 5 glue words);
  - the lesson map (`L1-1` to `L2-P`) and the Word-Forge Vault table (`1-1` to `2-5`);
  - the FSRS and Vault math (§6, §10D). §10 (`v0.1.5`) supersedes the old 3×2 auto-battler.
- Read and update `TASKS.md` after every task (`[x]` on verified completion; append bugs to **QA & Bug Queue**).

## Non-Negotiable Guardrails
1. **Tactile Ceramic Only:**
   - Use CSS variables from `src/app/globals.css` and the 6 locked primitives in `src/components/ceramic/` (`SurfacePlate`, `CeramicButton`, `WordTile`, `CustomGlyph`, `ProgressBar`, `ArabicText`).
   - Banned: `slate-*`, `gray-*`, `zinc-*`, `indigo-*`, `purple-*`, `violet-*`, `cyan-*`, `backdrop-blur`, `blur-3xl`, neon glows, dark glassmorphism, and UI button emojis.
   - Info plates stay flat (zero shadow); only `CeramicButton` and `WordTile` use the `3px` ink press-lip.
2. **Zero Invented Arabic:**
   - Never generate new Arabic words, roots, or harakat. Pull strictly from `src/data/mvpLexicon.ts` and `src/data/mvpCurriculum.ts`.
   - Render every Arabic string through `ArabicText`, which enforces `dir="rtl"`, `[unicode-bidi:isolate]`, `leading-[1.9]`, and Amiri / Noto Naskh Arabic so harakat never clip.
   - `ttsOverride` and `phrasePartial` are vetted fields used verbatim (never computed). `phraseTargetIndex` (0-based whitespace token) locates the target word in `phraseVoweled`, `phrasePartial`, and `phraseUnvoweled`.
   - The only derived Arabic is `stripHarakat()` output (strips `U+064B–U+065F`, `U+0610–U+061A`, `U+06D6–U+06ED` + dagger alif `U+0670`) for 3★ phrases and answer matching.
3. **Pure Deterministic Engines:** `src/engine/*` must have zero React imports and zero timers (`setTimeout`/`setInterval`).
4. **Global Audio Mutex:** All audio goes through `src/lib/audio.ts` (`/audio/{key}.mp3` → `/api/tts` → `speechSynthesis`).
5. **Plain-English Progressive UX:**
   - Follow cumulative Milestone `0–4` gating strictly, including staggered Workbench Charm kinds: M1 Place, M2 Ward, M3 Tool.
   - Use `src/lib/uiLabels.ts` (never fantasy jargon).
   - Main Learn path nodes are always free and unlock sequentially (`L1-1` → `L2-P`). Lessons run full-screen at `/learn/[lessonId]`.
6. **Vaults = Real Words Only (SPEC §10C):**
   - Every unlocked word is a Vault hand tile; only the 9 `place`/`tool`/`ward` words can be slotted as Workbench Charms (max 3). Hand tiles show Arabic only (no English) during play, and the Lock multiplier stays hidden (`?×`) until a Forge commits.
   - `bab` (no root) sits on the Everyday Words shelf in the Root Garden. Early Craft exists only for the 5 words with non-null `craftInkCost`.
7. **Teach → Touch → Build (SPEC §10A):** Never quiz an untaught letter, vowel, dot rule, joining rule, root or Word Shape. Planner steps declare their concepts (`stepConcepts`); the `Teacher` in `lessonPlan.ts` inserts Micro-Teach cards, and `test-sprint2-lessons.ts` fails on any untaught concept.

## Standard Commands
- Dev server: `npm run dev`
- Type/production check: `npm run build`
- Engine + vetted-content test (re-checks lexicon/stages against SPEC.md): `npx tsx scripts/test-sprint1-engines.ts`
- Engine / content tests: `npx tsx scripts/test-sprint1-engines.ts` and `npx tsx scripts/test-sprint2-lessons.ts`
- Deterministic Vault engine test (rules + anti-random calibration): `npx tsx scripts/test-vault-engine.ts`
- Generate static ElevenLabs MP3s: `npx tsx scripts/generate-audio.ts` (`--dry-run` lists clips without calling the API; `--force --keys=bab,kitab` re-voices specific clips)
