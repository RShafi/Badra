# Badra MVP Task Board

> Update checkboxes (`[x]`) directly upon verified completion. Log regressions under **QA & Bug Queue**.

## Pre-Sprint: Spec Lock
- [x] `SL-01` Resolve audit findings in `SPEC.md` / `CLAUDE.md` / `.cursorrules` / `TASKS.md`:
  - Foundational vs. Battle Bench split; vetted `ttsOverride` / `phrasePartial` / `phraseTargetIndex`; `stripHarakat()` dagger alif.
  - Combat spec (healer, `Exposed`, Family scope, `miftah`, targeting); Early Craft rules + `craftInkCost: number | null`.
  - Sequential path + Placement; Lesson Ink + `stageIndex`; lesson cadence; staggered equip-slot gating.
  - Everyday Words shelf; `ArabicText`; `/learn/[lessonId]`; `generate-audio.ts`.

## Sprint 0: Clean-Room Scaffold, Tactile Ceramic Kit & Shell
- [x] `S0-01` Fresh Next.js (App Router, TS strict, Tailwind v4) scaffold + `framer-motion`, `zustand`, `ts-fsrs`, `tsx` (dev) + `.env.local.example`
- [x] `S0-02` Google Fonts (`Plus Jakarta Sans`, `Amiri`, `Noto Naskh Arabic`) + locked Tactile Ceramic `@theme inline` tokens in `globals.css`
- [x] `S0-03` 6 Ceramic primitives (`SurfacePlate`, `CeramicButton`, `WordTile`, `CustomGlyph`, `ProgressBar`, `ArabicText`). `ArabicText` enforces `dir="rtl"`, `[unicode-bidi:isolate]`, `leading-[1.9]`, and the Amiri / Noto Naskh Arabic variants.
- [x] `S0-04` Responsive `NavShell` (Mobile 4-tab bottom bar / PC `220px` left rail; hidden on `/learn/[lessonId]`) + placeholder routes (`/`, `/learn`, `/learn/[lessonId]`, `/roots`, `/battle`)
- [x] `S0-05` Verify `npm run build` + Playwright MCP at `390x844` and `1440x900`
  - Verified 2026-11-25 with a Playwright script (no Playwright MCP in that session) against dev and production builds.
  - All 5 routes plus `/learn/L2-P` and `/?dev=1` at both viewports: 0 console errors, 0 horizontal overflow, palette-only colors, press-lip-only shadows, 4-tab bottom bar (>=48px targets) vs. 220px rail.

## Sprint 1: Vetted Lexicon, Pure Engines, Store & Smart Launchpad
- [x] `S1-01` `src/engine/arabicUtils.ts` (`stripHarakat` stripping `U+064B–U+065F`, `U+0610–U+061A`, `U+06D6–U+06ED` + dagger alif `U+0670`; `NON_CONNECTORS`; `splitArabicTokens`; `getRootLetterMask`)
- [x] `S1-02` Data files:
  - `src/data/mvpLexicon.ts`: 21 `WordEntity` records with verbatim `ttsOverride`, `phrasePartial`, `phraseTargetIndex`, and `craftInkCost: number | null` (non-null only on `maktub`, `miftah`, `maftuh`, `malam`, `malum`); glue words; duel syllables.
  - `mvpCurriculum.ts` (`L1-1`–`L2-P`, sequential).
  - `mvpStages.ts` (`1-1`–`2-5` with `stageIndex: 1..10`).
- [x] `S1-03` Pure engines: `idleEconomy.ts` (Foundational Words count toward `totalWordStars` + completed families), `fsrsEngine.ts` (`ts-fsrs` + implicit grading), `uiLabels.ts`
- [x] `S1-04` Local-first `storage.ts` (`badra-storage`, `schemaVersion: 1`) + `useBadraStore.ts` + `?dev=1` `DevQaDrawer`
- [x] `S1-05` Home Screen (`/`) Smart Launchpad with cumulative Milestone `0–4` gating (Mobile stack / PC 65-35)
- [x] `S1-06` Verify Milestones `0–4` & `+6h` Idle Claim via Playwright MCP (`390x844` & `1440x900`)
  - `npx tsx scripts/test-sprint1-engines.ts`: 37/37 pass. The lexicon and stages are re-parsed against SPEC §7B/§7E verbatim.
  - Browser QA (Playwright script against the production build, 2026-11-25) at both viewports:
    - M0–M4 tabs, hero, and cards are gated correctly.
    - +6h claim = 186 Ink (31/hr × 6h) and persists across reload (`badra-storage`, `schemaVersion: 1`).
    - Force-6-due → Quick Review hero; the Tier 3 label renders in Arabic.
    - 0 console errors, 0 overflow, palette-only colors.
    - Every Arabic node is RTL-isolated with leading ≥ 1.9 and unclipped.

## Sprint 2: Audio Pipeline, Cursive Morph, Lessons & Quick Review
- [x] `S2-01` `scripts/generate-audio.ts` (`npx tsx`, imports `mvpLexicon.ts` / `mvpCurriculum.ts`, sends `ttsOverride` verbatim), `/api/tts/route.ts`, and `src/lib/audio.ts` global mutex
- [x] `S2-02` `CursiveMorphStage.tsx` (isolated tiles + stopper edge → RTL sweep + golden bridge → delayed *nuqat*)
- [x] `S2-03` 6 exercise components (`SoundDotMatch`, `JoinOrBreak`, `MorphCraft`, `RootSpotter`, `PhraseFill` using `phraseTargetIndex`, `AcousticOrCousin`) + PC keyboard shortcuts
- [x] `S2-04` `LessonRunner` (`L1-1` guided arc, standard 5-beat loop once per lesson, mini-passages, Mastery Check, per-lesson Ink), `PlacementGate` (60s skip → `L1-1`+`L1-2` complete, M2), `QuickReviewModal` (6–8 card FSRS sprint + `2×` Boost)
- [x] `S2-05` `/learn` sequential Chapter Path (Mobile vertical / PC 60-40 Master-Detail) + `/learn/[lessonId]` full-screen lesson route (locked IDs redirect to `/learn`)
- [x] `S2-06` Verify `L1-1` golden path, Placement Gate, and Quick Review `2×` Boost via Playwright MCP (deep-link `/learn/L1-1?dev=1`)
  - Verified 2026-11-28 on macOS with a Playwright script (no Playwright MCP in that session) against the production build, at `390x844` (taps) and `1440x900` (keyboard: `1-4`, `Enter`, `Esc`): 83/83 checks.
  - `npx tsx scripts/test-sprint2-lessons.ts`: 31/31 pass (plans deterministic and 100% vetted Arabic, `phraseTargetIndex` blanks in all 3 star forms, dagger alif stripped at 3★, economy). Sprint 1 suite still 37/37. `npm run build` + `eslint`: 0 errors.
  - Browser: locked `/learn/L1-3` redirects to `/learn`. Full `L1-1` run hides the NavShell, plays the Cursive Morph (tiles with stopper/notch edges → sweep → nuqat → done), re-queues a deliberately missed item once, then shows +25 Ink and M0 → M1 (Home/Learn/Battle) with `katib` + `maktab` deployed. Placement 4/5 → +60 Ink, `L1-1`+`L1-2` done, `maktub` ward, M2, `L1-3` next. M3 + "Force 6 due" → 6-card review → +30 Ink, boost ≈ 12h, `2× Boost` badge on Idle Reward.
  - 0 console errors / hydration warnings, 0 horizontal overflow; every visible Arabic node RTL-isolated, leading ≥ 1.9, and inside its clipping ancestor.
  - Not covered: real ElevenLabs audio (no key on this machine, see `QA-08`).

## Sprint 3: Living Root Garden & Deterministic 3×2 Auto-Battler
- [x] `S3-01` `/roots` Living Root Garden:
  - Mobile 2-col + drawer / PC 40-60 Split Codex; 5 Roots only.
  - Everyday Words shelf (`bab` inspector + Glue Word chips).
  - `1★/2★/3★` inspector, Early Ink Craft micro-flow (5 off-path words, "or unlock free in Lesson X" sub-label), Level Upgrade.
- [x] `S3-02` `src/engine/battleSim.ts` (pure deterministic reducer: targeting order, healer, `Exposed`, Family scope, `miftah` perk) + `scripts/test-battle-sim.ts` passing
- [x] `S3-03` `/battle` 3×2 Arena:
  - Mobile vertical / PC Left-vs-Right layouts.
  - Tabbed Bench with derived words only; staggered slot gating (M1 Unit + Place, M2 Ward, M3 Tool).
  - `BossSealModal` (`RootSpotter` / counter-root shatter); Framer Motion playback (`1×/2×`).
- [x] `S3-04` Verify early Root crafting, Family Bonus `2/2`, and Stage `1-5` Boss Lock-Break victory via Playwright MCP
  - Verified 2026-11-28 on macOS with a Playwright script (no Playwright MCP in that session) against the production build at `390x844` and `1440x900`: 112/112 Sprint 3 checks, and the Sprint 2 suite re-run at 83/83.
  - `npx tsx scripts/test-battle-sim.ts`: 18/18 (determinism, multipliers, targeting, alim healing, Exposed, Shield, Tool perks, seal reasons, `1-5` sealed = defeat / broken = victory). Sprint 1 37/37 and Sprint 2 33/33 after the refinements. `npm run build` + `eslint`: 0 errors.
  - Roots: exactly 5 root tiles; Everyday shelf shows `بَاب` and the glue chips once `L1-2` is done; `maktub` Early Craft at M2 runs Forge + Phrase Fill, then 60 → 15 Ink; `ك-ت-ب` shows the mastered badge with `+5% Idle Ink`; the 1★/2★/3★ previews render (3★ only inside its phrase); Upgrade Lv1 → Lv2 costs 40 Ink; shelf words have no Upgrade or Craft.
  - Battle: M1 bench shows Units + Places only, with no Ward slot or Family bar; guided `1-1` win pays +35 Ink and takes M1 → M2 (Wards tab, Ward slot, `ك-ت-ب 2/2 · +20%`); M3 adds Tools and equips `miftah`; Stage `1-5` with no `fth` tile opens `BossSealModal`, cracking `مَفْتُوح` shows "Seal shattered", the win pays +100 Ink and takes M3 → M4.
  - 0 console errors, 0 overflow, Arabic unclipped, shadows only on buttons and tiles. Fixed during QA: battle playback dropped the page padding on PC (NavShell takeover vs. full-screen routes).

## Sprint 4: Hardening, Audio Generation & Full-Loop QA Sweep
- [x] `S4-01` Full `.cursorrules` audit:
  - Zero banned classes, zero raw `new Audio`.
  - All Arabic via `ArabicText`; harakat headroom.
  - Zero computed `ttsOverride` / `phrasePartial`.
  - Verified 2026-11-28: static scan of `src/` + `scripts/` found zero banned color classes, zero `backdrop-blur` / `blur-3xl`, zero `new Audio()` / `speechSynthesis` outside `src/lib/audio.ts` (eslint also enforces this), and zero emojis (`★` in star labels is the spec's text notation). `ttsOverride` / `phrasePartial` are only written in `mvpLexicon.ts`, and everywhere else only read. The only Arabic outside `src/data/` is the `NON_CONNECTORS` / `DOTTED_LETTERS` letter classes (`QA-09`) and vetted test fixtures. At runtime, the golden-path sweep walks every visible Arabic text node and confirms it sits in an `ArabicText` node (`dir="rtl"`, `unicode-bidi: isolate`, leading ≥ 1.9, unclipped).
- [x] `S4-02` `SettingsDrawer` (Sound toggle, UI Tier preview, MSA note) + tab-visibility battle safety + "Auto-Deploy Best Squad" empty-state helper
  - `SettingsDrawer` opens from the PC rail and a new mobile top-bar button: Sound On/Off, label tier Auto / 1 / 2 / 3 with a live preview, and the MSA note.
  - Battle playback pauses its timer (and stops audio) while the tab is hidden and resumes from the same tick; page padding is kept during playback.
  - `/battle` with no Units shows "Auto-Deploy Best Squad" (pure `src/engine/autoDeploy.ts`, built through the normal squad transitions so slot gating holds) and disables `Battle`.
  - Fixed during QA: a second battle in one session skipped its playback, because the arena read the previous battle's `finished` flag. Playback state is now tagged with its result.
- [x] `S4-03` Run `npx tsx scripts/generate-audio.ts` (if key present) & verify offline/fallback chain
  - Key present in `.env.local` (gitignored): 57/57 clips generated (1.9 MB, valid MP3s), `index.json` lists 57, and a re-run skips all 57.
  - Live `/api/tts`: a known key → `200 audio/mpeg`; an unknown key → `404`; free text → `400`.
  - Fallback: with `/audio/index.json` empty and `/api/tts` → `204`, the lesson speaks the vetted `ttsOverride` through `speechSynthesis` with `lang="ar-SA"`, with zero console errors.
- [x] `S4-04` Full New-User Golden Path Playwright MCP sweep (`390x844` & `1440x900`) + MVP Readiness Report
  - Verified 2026-11-28 with a Playwright script (no Playwright MCP in that session) against the production build, as one continuous playthrough per viewport with no state patching: M0 → `L1-1` → M1 → Stage `1-1` (tab hidden/visible mid-fight) → M2 → +6h Idle claim (+186 Ink) → `/roots` 3★ inspector → `L1-2`..`L1-4` → M3 → Quick Review (6 cards) → 2× Boost → empty board → Auto-Deploy → Stages `1-2`..`1-4` → Stage `1-5` Seal cracked + won → M4 → Settings.
  - 82/82 checks: zero console errors and hydration warnings, zero horizontal overflow, static MP3s served with zero failures. Regression: Sprint 2 browser QA 83/83, Sprint 3 112/112. Tests: Sprint 1 37/37, Sprint 2 33/33, battle sim 20/20. `npm run build` + `tsc` + `eslint`: 0 errors.

## Sprint 5 (`v0.1.5`): Teach-First Lessons, Final-`ب` Audio & Word-Forge Vaults (SPEC §10)
- [x] `S5-01` SPEC §10 added (brief verbatim + §10D rules as built); §1–§9 and `CLAUDE.md` synced (Vaults replace the 3×2 auto-battler; teach-first guardrail; Vault table in §7E).
- [x] `S5-02` Final-`ب` audio (§10B):
  - `ttsOverride` for `bab`, `kitab`, `katib`, `maktab`, `maktub` now ends in a period (`بَاب.` …), in both `mvpLexicon.ts` and SPEC §7B.
  - `generate-audio.ts` gained `--keys=a,b` and `--force`. ElevenLabs voice settings are now `stability 0.70`, `similarity_boost 0.75`, `style 0.0` (shared by `/api/tts`).
  - Re-voiced the 5 clips with `--force --keys=…`: 5/5 valid MP3s; `bab` went from 1.49s to 1.15s. How they sound still needs ears (`QA-11`).
- [x] `S5-03` Teach → Touch → Build lessons (§10A):
  - A `Teacher` in `lessonPlan.ts` inserts Micro-Teach cards for any letter, vowel mark, dot rule, joining rule, root, Word Shape, sound pair or cousin rule a step needs.
  - New exercises: Dot-Placer (`ٮ` / `ح` / `ع` bases, zones above / below, 1–3 dots), Live Letter Hinge (toggleable seam), RTL Word Builder, and the root-slot Forge.
  - Paced `L1-1` arc. Early Craft is teach-first too.
  - `npx tsx scripts/test-sprint2-lessons.ts`: 37/37. It walks the whole path in order and fails on any untaught concept.
- [x] `S5-04` Word-Forge Vaults engine (§10C):
  - Pure `vaultEngine.ts` with `mvpVaults.ts` (10 Vaults, 9 charms) and `workbench.ts` (Auto-Slot suggestion + v1 → v2 save migration).
  - Removed `battleSim.ts`, `autoDeploy.ts`, `mvpStages.ts` and the battle test.
  - `npx tsx scripts/test-vault-engine.ts`: 19/19. Covers the rules, guardrails, charms and Boss Locks. A careful reader cracks ≥ 90% (final boss ≥ 80%); random clicking ≤ 25% in the 4-tile tutorial Vaults and ≤ 5% after.
- [x] `S5-05` `/vaults` UI (`/battle` redirects):
  - Vault picker, Vault card and Workbench (3 charm slots, rack by kind, Auto-Slot).
  - Full-screen Vault: Lock panel, Arabic-only hand with star / root markers, structural preview with `?×`, Forge / Redraw, post-Forge reveal, result modal with a free retry.
  - `BossLockModal`. Home Workbench Strip and Next Boss Vault. Roots inspector shows Vault Power and charm effects. Nav tab and `vault` glyph.
- [x] `S5-06` Verify:
  - Verified 2026-11-28 with a Playwright script against the production build at `390x844` (taps) and `1440x900` (keyboard): 298/298 checks.
  - One continuous playthrough per viewport: M0 → `L1-1` (a deliberately bounced build re-queues once) → Vault 1-1 → M2 → `/battle` redirect → +6h Idle claim (+186) → Roots inspector → `L1-2` → Vault 1-2 (Redraw once, 3 misses hold it, "Try again" cracks it) → `L1-3`, `L1-4` → M3 → Quick Review (charms first) + 2× Boost → Vaults 1-3, 1-4 → Boss Vault 1-5 (Boss Lock modal + RootSpotter breaks it) → M4 → Chapter 2 open → Settings.
  - Also checked: a v1 save migrates (charms kept, `schemaVersion 2`, Ink kept), and the `speechSynthesis` fallback speaks `بَاب.`.
  - Zero console errors, zero failed audio requests, zero overflow. Arabic is RTL-isolated and unclipped; shadows only on buttons and tiles.
  - Tests: Sprint 1 36/36, Sprint 2 37/37, Vault 19/19. `npm run build` + `tsc` + `eslint`: 0 errors.
  - The Sprint 2–4 browser scripts drove the old battler and are retired; this sweep replaces them.

## Sprint 6 (`v0.1.5` stabilization): Persistence, Arabic Rendering, Paced Lessons, Audio & Vault Balance
- [x] `S6-01` Persistence & stability:
  - `schemaVersion: 2` with `migrateV1ToV2()` + `normalizeState()` in `src/store/storage.ts` (keeps stars / levels / FSRS cards, lessons, Ink, claim / boost times, milestone, tier, sound; v1 board → charms; legacy `L1-1` → `L1-1a`–`L1-1c`; junk saves fall back to fresh instead of crashing).
  - Monotonic milestones on every store write (`commit()` = `Math.max`); no `milestone ===` gates anywhere.
  - `hasHydrated` store flag; Home / Learn / Roots / Vaults render fixed-height placeholders until it is true.
  - `min-h-[100dvh]` + `pb-[max(1rem,env(safe-area-inset-bottom))]` on lessons, full-screen overlays and the bottom bar.
  - Key layers ordered by render; Settings, Dev QA, Quick Review, Vaults and dialogs are modal for shortcuts; `Space` stays native on buttons / links / fields.
- [x] `S6-02` Arabic rendering:
  - `letterClusters()` (`[base, ...marks]` by code point) behind every index; shadda + vowel order never shifts `getRootLetterMask()` / `RootSpotter`.
  - `ArabicSegments` (color-only spans) now draws every in-word highlight (`WordTile`, Micro-Teach cards, Root Spotter, Dot-Placer and connect-or-break reveals).
  - `PhraseFill`: definite answers show `الـ[___]`, and every option shares the answer's `الـ` status. `L2-4` adds a one-card sun-letter note before its first `النَّاظِر` phrase.
- [x] `S6-03` Lessons:
  - `L1-1` split into `L1-1a` (بَاب, كَتَبَ) / `L1-1b` (كِتَاب + Root Reveal + spotting) / `L1-1c` (forge كَاتِب, مَكْتَب); 13 / 7 / 10 steps.
  - Dot-Placer has 5 explicit choices (no dots · 1 / 2 / 3 above · 1 below). **Bug fixed:** `ت` = "two dots above" was only reachable by tapping "Above" twice; it is now one direct tile and the asserted answer.
  - Metaphors removed from all learner copy (boat / hinge / stopper / mold / bridge / wall). `Word Shape` → `Word Pattern`; "Letter hinge" → "Connect or break".
  - 3-form Start / Middle / End strips (ZWJ only) on letter cards for `ب ت ك م ن ع ه`; tap-to-hear isolated letters.
  - `paceSteps` caps any graded mechanic at 2 in a row (`L1-1a`–`L2-4`); phrase / blind checks alternate in pairs.
  - Passages run one sentence at a time with tap-to-hear words, a sentence clip and a meaning toggle.
  - Cousin reveals print each option's root (or "no root").
- [x] `S6-04` Audio:
  - `?v=2` cache-busting; one shared `<audio>` element unlocked by the first tap (iOS); Speakers turn Terracotta "Tap to hear" when autoplay is blocked; inline notice when the device has no Arabic voice.
  - 27 new clips generated with ElevenLabs (14 isolated letters, 6 passage sentences, 7 `الـ` passage words), and the 5 final-`ب` words re-voiced with `--force` (period endings): 84 / 84 valid MP3s, 0 failures.
- [x] `S6-05` Vaults at `/battle` (`/vaults` redirects) on pure `src/engine/vaultSim.ts`:
  - `1-1`–`1-3`: 2 Forges, no Redraw, Meaning / Whisper only. `1-4`–`2-5`: 3 Forges + 1 Redraw, Root Chains, Boss Locks; per-Forge `lockKinds`.
  - Zero dead hands (tested on every opening hand, refill and Redraw). Meaning Locks are labelled by role ("Action:", "Object:", "Place:", "State:", "Person:").
  - Charms stay in the deck; slots open 1 / 2 / 3 at M1 / M2 / M3. Level = +10% base Forge Power, shown per tile in the pre-Forge preview. Tutorial Vaults show a chaining tip from the visible root markers.
  - Targets recalibrated: 420 / 460 / 460 / 560 / 600 / 660 / 680 / 700 / 720 / 720.
  - `/roots` optional "Test for 2★ / 3★" (partial / unvoweled Phrase Fill + read-for-meaning; clean pass promotes now; FSRS promotion unchanged).
- [x] `S6-06` Verify:
  - Tests: Sprint 1 37/37 (incl. base-letter clusters, SPEC §7E per-Forge Locks), Sprint 2 47/47 (pacing cap, full curriculum option audit over every lesson / review / craft / Mastery item, `ت`, `الـ`, sun letter, ZWJ strips, Mastery Test), Vault 21/21 (zero dead hands, 2-Forge tutorials, slots, `migrateV1ToV2`). `npm run build` + `eslint`: 0 errors, 0 warnings.
  - Browser (Playwright script against the production build, 2026-11-29) at `390x844` (taps) and `1440x900` (keyboard): 209/209 checks (the count varies a little run to run, since dev Vault hands are time-seeded). `/learn/L1-1` → `L1-1a`; `L1-1a`–`L1-1c` played step by step (`ت` "two dots above", forms strips, `الـ` blanks, cousin roots, zero metaphors on every step) → M1, `schemaVersion 2`; `/vaults` → `/battle`; Vault 1-1 (2 Forges, no Redraw, 1 open slot, Arabic-only hand, role-labelled Meaning Locks, `?×` until Forge, `×2` on reveal) cracked; keys blocked while the Dev QA drawer is open (PC); M4 → Boss 1-5 Lock-Break → cracked; `/roots` Everyday shelf, Level Upgrade → Lv 2, Mastery Test → katib 2★; `L1-P` sentence by sentence. Zero console errors, zero hydration warnings, zero horizontal overflow.

## Sprint 7: Vaults Visible From Day 1 & Letter Audio Fix
- [x] `S7-01` Why the game felt missing: nothing was broken. Vaults were gated to Milestone 1, and since `S6` split `L1-1`, M1 needs all three sub-lessons (~10–14 min); until then the nav showed only Home + Learn and `/battle` was a one-line dead end. Locked Vaults were also hidden from the picker.
  - Vaults tab visible from M0 (`TAB_MILESTONE.vaults = 0`, `NavShell`). Before `L1-1c`, `/battle` opens the **Practice Vault** (`PRACTICE_VAULT` / `PRACTICE_WORDS` in `mvpVaults.ts`): teach panel with the 5 vetted L1-1 words (Arabic + English + audio), then a 2-Forge Vault (Meaning → Whisper, target 340, no Redraw) with an Arabic-only hand. Nothing is saved. Result offers "Play again" / "Start Lesson 1-1a".
  - Home rail at M0 shows a "Practice Vault" card (`PracticeVaultCard.tsx`); the Next Boss Vault card takes over from M1.
  - The picker always shows all 10 Vaults (`1-1` … `2-5`); locked chips are disabled with a lock and the reason ("opens after Vault 1-2", "opens after Boss Vault 1-5").
- [x] `S7-02` Letter clips (`QA-16`): re-voiced the 14 isolated-letter clips with vetted syllables (letter + fatha, `آ` for alif) instead of bare letters; `AUDIO_VERSION` → 3.
- [x] `S7-03` Verify: Sprint 1 37/37, Sprint 2 48/48 (+ letter clips send their vetted syllable), Vault 22/22 (+ Practice Vault: ≥ 90% careful, ≤ 10% random, saves nothing). `npm run build` + `eslint`: 0 errors. Browser (Playwright, production build) at `390x844` and `1440x900`: 247/247 checks — M0 nav shows Vaults, Home Practice card → `/battle` → teach panel → Practice Vault cracked (Arabic-only hand, `?×` until Forge, `×2` on reveal) → nothing saved; clips load with `?v=3`; ladder shows 10 Vaults (9 locked at M1); then the full S6 golden path. Zero console errors, zero hydration warnings, zero horizontal overflow.

## Sprint 8 (`v0.1.7`): Scheherazade Font, Human Chapter 1 Rewrite, Intro & ElevenLabs v4 Audio (SPEC §11)
- [x] `S8-01` Font: `Scheherazade_New` (400 / 700, `arabic` + `latin`) via `next/font` as `--font-arabic`; `ArabicText` (both variants), `[lang="ar"]` and the morph stage use it. Amiri and Noto Naskh Arabic removed.
- [x] `S8-02` Vaults parked: `VAULTS_PARKED` (`src/lib/featureFlags.ts`) hides the Vaults tab, Home Practice / Boss / Workbench CTAs, the boss-ready hero and the lesson-summary Vault CTA. `/battle`, `vaultSim.ts` and the Vault tests are untouched; `/battle` renders by URL and the `?dev=1` drawer links to it.
- [x] `S8-03` Copy: `src/data/lessonCopy.ts` holds the brief's Chapter 1 + intro copy verbatim; `CopyText` renders Arabic tokens through `ArabicText`; every exercise takes its title / hint / feedback from `step.copy`. `scripts/test-lesson-copy.ts` (57/57) checks all 54 brief lines.
- [x] `S8-04` Intro: `/learn/intro` (3 steps → **Start Lesson 1**), `hasSeenIntro` (schemaVersion stays 2; existing saves with progress count as seen), `markIntroSeen`, Replay intro link on `/learn`; `/learn/L1-1` redirects to the intro until it is seen.
- [x] `S8-05` Chapter 1 = `L1-1`, `L1-2`, `L1-3`, `L1-P` (`chapterOnePlan`): new step kinds `story`, `letter_spot`, `listen_contrast`, `analogy`, `decode`, `meaning_pick`, `payoff_run`, `comprehension`. M1 = `L1-2`, M3 = `L1-3`. Saves migrate via `curriculumVersion` + `LEGACY_CHAPTER_1`; legacy URLs redirect (`L1-1a|b|c` → `L1-1`, `L1-4` → `L1-3`). Placement marks `L1-1` + `L1-2`.
- [x] `S8-06` ElevenLabs: clean `ttsOverride` (= voweled) for all 21 words; `eleven_v4` default (`--model=`), `language_code "ar"`, 0.70 / 0.75 / 0.0; `previous_text` / `next_text` context for isolated clips (script and `/api/tts`); `--slice` carrier mode via `/with-timestamps` + ffmpeg (30 / 60 ms pads, 20 ms fade), default for bab / kitab / katib / maktab / maktub, with a one-line fallback warning when ffmpeg is missing. `AUDIO_VERSION` → 4.
- [x] `S8-07` Re-voiced 18 Chapter 1 clips on `eleven_v4` in context mode, 0 failures: bab, kataba, kitab, katib, maktab, maktub, fataha, fatih, miftah, maftuh + letter_ba, letter_ta, letter_alif, letter_kaf, letter_mim, letter_waw, letter_fa, letter_hha. **ffmpeg is not installed**, so slicing fell back to context mode (`QA-18`).
- [x] `S8-08` Verify: Sprint 1 39/39, Sprint 2 58/58, Vault 22/22, lesson copy 57/57; `npm run build`, `tsc`, `eslint` clean. Browser (Playwright, production build) at `390x844` and `1440x900`: 102/102 — no Vaults tab or battle CTAs, Replay intro, fresh `L1-1` → intro → `L1-1` → `L1-2` → `L1-3` → `L1-P` played step by step (spotlights show distinct shapes, `ت` two-dots step, Show / Hide English, wrap-up copy, no Vault CTA), clips load with `?v=4`, `/battle` still renders, zero clipped harakat in Scheherazade, zero console errors, hydration warnings or horizontal overflow.

## Sprint 9 (`v0.1.8`): Entity Schema, Vowel Pair Cards, Tap-to-Play Audio & ffmpeg-static (SPEC §12)
- [x] `S9-01` ffmpeg-static: `generate-audio.ts` finds ffmpeg as `FFMPEG_PATH` → `ffmpeg-static` → `PATH`. Slice mode cut all 5 carrier clips with zero warnings (bab 1.250–1.740 s; kitab, katib, maktab 1.250–1.900 s; maktub 1.410–2.140 s). `AUDIO_VERSION` → 5.
- [x] `S9-02` Entities in `src/data/entities/` (letters, vowels, roots, patterns, lexicon); `generate-audio.ts` derives its clip list from them. New clips: `letter_ya`, `syl_taa`, `syl_tu`, `syl_tuu`, `syl_ki`.
- [x] `S9-03` One manifest per lesson in `src/data/lessons/`, shared prompts / teach cards / UI lines in `src/data/promptTemplates.ts`, compiled by `compileManifest`. All 9 lessons compile with zero auto-inserted teach cards; `LessonRunner` has no lesson-ID branches. `lessonCopy.ts` and `test-lesson-copy.ts` deleted.
- [x] `S9-04` `scripts/validate-content.ts` (`npm run validate`): entities, audio keys, copy style (sentence case, ≤ 2 sentences / 32 words, no filler or typed Arabic), manifests, option validity, no lesson IDs in `LessonRunner`. Result: 9 lessons, 19 letters, 3 vowel pairs, 89 clips, 212 copy lines — 0 errors, 0 warnings.
- [x] `S9-05` Intro removed (`IntroFlow`, `/learn/intro` → redirect to `/learn/L1-1`, `hasSeenIntro` dropped from saves, Replay intro link and Dev intro button gone). `L1-1` opens with a one-sentence preview and ends with the `ك-ت-ب` root reveal (with the bāb-on-sight line) and an ungraded ear guess on `مَكْتُوب`.
- [x] `S9-06` Tap-to-play audio: nothing plays on mount; prominent Play audio → Play again on listening drills; silent first morph run with a Hear it button; Settings → "Auto-play listening drills" (`autoPlayDrills`, default off) also gates the Vault whisper.
- [x] `S9-07` `VowelPairCard` (short vowel / letter on its own / together, each tap-to-play): a-pair in `L1-1`, u-pair right before `مَكْتُوب` in `L1-2`, i-pair before the first `فِي`. Connect rule shows `بَا` (joined) vs. `اب` (gap after alif).
- [x] `S9-08` Capitalization audit: UI labels in sentence case except proper nouns (SPEC §12F); label tests updated.
- [x] `S9-09` Verify: Sprint 1 39/39, Sprint 2 60/60, Vault 22/22, validate 0 errors / 0 warnings; `npm run build`, `tsc`, `eslint` clean. Playwright (production build) at `390x844` and `1440x900`: `/learn/intro` lands in `L1-1`; fresh `L1-1` and `L1-2` played step by step with correct answers; a-pair card (each example plays on tap); `ك-ت-ب` reveal second-to-last and the guess last; u-pair card directly before the `مَكْتُوب` step; zero sounds during a 0.8 s idle on every step; Play audio taps play; old save with `hasSeenIntro: false` opens lessons directly; zero console errors, hydration warnings or horizontal overflow.

- [x] `S9-10` Audio-only pass: ffmpeg slicing is opt-in (`--slice` needs `--keys`; `ffmpeg-static` loads lazily), every clip is voiced on its own in context mode, and a guard refuses any letter clip that isn't letter + fatha (alif = `آ`). Re-voiced `bab`, `kataba`, `kitab`, `katib`, `maktab`, `maktub`, `letter_ba`, `letter_ta`, `letter_alif`, `letter_kaf`, `syl_taa`, `syl_ki` (0 failures). `AUDIO_VERSION` → 6.

- [x] `S9-11` L1-1 locked as the 12-beat gold-standard lesson (SPEC §12G): verbatim human copy (word-for-word test), tap-to-hear letter cards, a 3-column a-pair card, a kasra callout, a gold root reveal, an ordered teaser (Written / Door / Key), payoff-only FSRS. Validator: no length cap and no filler list; integrity and sentence case kept. Every other lesson's compiled plan is unchanged. Playwright at 390x844 and 1440x900: all 12 beats pass end to end with zero auto-play, zero console or hydration issues and zero overflow; every tap plays its intended clip; L1-1 + L1-2 regression passes.
- [x] `S9-12` L1-2 locked to its 12-beat blueprint (SPEC §12H): verbatim human copy (word-for-word test), bare-letter builds of `مَكْتَب` and `كَاتِب`, the three patterns taught by the steps that explain them, a 3-column u-pair card, a root spotter with Hear the word, Arabic-only meaning tiles with speaker icons, an in-order payoff (the only FSRS signal), the phrase payoff and the five-word gold family; the i-pair card left L1-2. Alif card line updated. Lesson Back button (no double grading, no second retry, audio stopped). `?dev=1` Reset all progress with a confirm tap. Every other lesson's compiled plan is unchanged. Playwright at 390x844 and 1440x900: all 12 beats, Back, reset and the L1-1 a-pair pass with zero auto-play, zero console or hydration issues and zero overflow; L1-1 12-beat check still passes.
- [x] `S9-13` Reusable glossary tooltips (SPEC §12I): a 9-entry glossary (`glossary.ts`, vetted Arabic, existing clips only), `{termId}` / `{termId|label}` copy tokens, a dotted-underline `GlossaryTerm` with a viewport-safe popover (hover/focus on desktop, tap-toggle on touch, outside tap / Escape / one-at-a-time, tap-to-play speaker only), intro plates for a `note` + `prompt` step. L1-1 and L1-2 vowel and pattern copy updated verbatim. Validator: unknown terms, bad labels, missing clips. Unit tests for parsing, the validator token checks and the entries. Every other lesson's compiled plan is unchanged. Playwright at 390x844 and 1440x900: terms shown in both lessons; hover, focus, tap, switch, outside tap, Escape (no exit dialog) and the speaker pass; the popover stays in the viewport and on top, with zero auto-play and zero overflow; all 12 beats of L1-1 and L1-2 pass with zero console or hydration issues.
- [x] `S9-14` Logical-order phrase audio (word by word, index 0 first and rightmost, live highlight, cancel on tap / Back / leave; `phrasePlayback.ts` unit-tested), semantic base-letter highlights (`letterRoles` / `wordLetterRoles`: root / pattern / prefix from the root and pattern template; every highlighter uses them), letter-name glossary entries (`ba`, `ta`, `kaf`, `mim`) used in the L1-1 / L1-2 copy, pattern copy without inline formulas plus a colored pattern word card, and the ungraded `مَفْتُوح` deduction as L1-2 beat 13 (SPEC §12J). Every other lesson's plan is unchanged. Playwright at 390x844 and 1440x900: phrase plays and marks words 0 → 2 and cancels on a word tap; every colored letter is a whole cluster with color-only styling; letter-name tooltips open on hover / tap with their letter clip and no overflow; no `+` formula in L1-2; the deduction plays only on tap, its on-correct line is verbatim and nothing about `maftuh` is saved; zero console or hydration issues; L1-1, L1-2 and glossary regressions pass.
- [x] `S9-15` One shared root-highlight rule (`getWordClusterRoles`: base-letter clusters, tatweel / joiners kept on their letter, letter-variant normalization, `الـ` prefix, template-checked `مَـ` / `مِـ`; root gold and pattern green via `ROLE_TONE` / `ArabicRoles` in every highlighter; the morph no longer lights letters by dots, so `ك` and `ح` light up), inline word popovers (`{wordref:id}`: transliteration and meaning, tap-to-play clip, gold-root letter strip; shared `InlinePopover` with the glossary; validator checks word tokens, clips and the spoiler rule), glossary `fa` / `hha`, and the 12-beat `L1-3` blueprint with verbatim copy (new generic `teachesRoot`, `decode_word` `compareWith` / `choices`, `family_compare`) (SPEC §12K). Only `L1-3` compiles differently, and it teaches the same concepts as before. Tests cover the 12 brief words’ exact root clusters, normalization, transliterations of all 21 words, popover tokens, validator errors and the L1-3 blueprint and copy. Playwright, Chromium and WebKit, 390x844 and 1440x900: L1-1 → L1-2 → L1-3 run end to end (39 steps) with zero auto-play, zero console / hydration issues and no overflow; the `katib` / `fataha` / `maktub` popovers open on hover (desktop) and tap (mobile), show all three parts, stay inside 390 px, play only on the speaker, and close on Escape / outside tap; `ك` and every other root letter is gold in L1-1, L1-2 and L1-3.
- [x] `S9-16` Free-navigation Replay Mode, game copy stripped, simpler pattern copy, word / root popovers.
  - Replay: the step queue is now pure (`src/engine/stepQueue.ts`, wrapped by `useStepQueue`). A completed lesson opens in Replay Mode: it always starts on step 0, shows a "Reviewing" pill, Back works from the second step and Next on every step but the last, exercises stay playable, and nothing is graded, re-queued or saved (no `completeLesson`, so no completion, Ink or FSRS change). `LessonRoute` re-keys the runner every time Next shows the kept-alive route, so a lesson never reopens on its old wrap-up. The wrap-up has "Replay lesson" (a fresh session on step 0).
  - Game copy: the wrap-up reads "Lesson 1-1 complete" and "3 new words added to your library" (a replay says "reviewed" plus a no-change note). Ink is hidden while `VAULTS_PARKED`: the nav counter, the Idle Ink card, the `/learn` preview, the wrap-up, Quick Review (+ boost) and Placement (+ charms). Home's all-done hero no longer says "glazed" or "Root Garden". The review label drops "(2× boost)" while parked.
  - Root popovers: `{root:id}` now renders as a `RootRef` popover (shared `InlinePopover`): the root letters, "Core meaning", and a row of the root's words taught before this step, minus the step's own drill words (`wordsTaughtBefore` / `stepDrillWords`, given to copy through `CopyScope`).
  - Copy: the owner's new pattern lines for L1-2 beats 2 / 5 / 7 and L1-3 beat 8, verbatim (Arabic as tokens). No root is called "the writing root" any more. Bracketed English glosses after Arabic are gone from L1-1 to L1-3: supporting words are `{wordref:id}` popovers, and drill targets stay plain `{word:id}`. L1-2 beat 2's intro plate stacks كَتَبَ → كَاتِب.
  - Validator (`src/data/copyLint.ts`): unknown `{root:id}`; game terms in manifests, templates and UI lines; `<…ing> root`; an English gloss in brackets after Arabic in manifest copy (letter-sound glosses exempt). The case check now splits words on dashes.
  - Verify: Sprint 1 39/39, Sprint 2 74/74 (new tests: the replay queue and zero save change, root popover parsing and scoping, the three guardrails), Vault 22/22, validate 0 errors / 0 warnings (248 lines), `tsc`, `eslint` and `npm run build` clean.
  - Playwright (Edge, production build) at 390x844 and 1440x900, 86/86 checks: completing L1-1 shows the clean wrap-up; Replay lesson and a revisit from `/learn` both open on step 0 with the pill; Next walks all 14 L1-1 steps and Back walks them back with zero sounds; finishing a replay leaves the save byte-identical; the `{root:ktb}` / `{wordref:kataba}` / `{root:fth}` popovers open on hover / tap, stay in the viewport, play nothing and close on Escape; the L1-3 beat 8 root popover leaves out مِفْتَاح; L1-1 to L1-3 (every screen, feedback included), Home and `/learn` have no game terms or bracketed glosses; zero console errors or hydration warnings.
- [x] `S9-17` Centered lesson nav, replay Finish, sukun note, asymmetric feedback, root / pattern popover consistency.
  - Nav: the header (× Exit, progress bar, "Reviewing" pill right beside the bar) and a new sticky bottom footer share the card's centered `max-w-2xl` column, with safe-area padding. The footer holds Back on the left and the step's primary button on the right: each step sends its Check / Continue / Next sentence there through `FooterAction` (`LessonFooter.tsx`, a portal; outside a lesson it renders inline, so Quick Review, Mastery Test and modals are unchanged). In a replay, Next sits on the far right. New `close` glyph.
  - Replay: Next stays enabled on every slide and reads "Finish" on the last one (`queueCanGoNext` / `queueOnLastStep`), leading to the completion screen. Nothing is graded or saved.
  - Sukun: `word_build` steps take a vowel `callout`, and `{vowel:sukun}` resolves to the sukun mark. L1-2 beat 5 shows the owner's sukun line under the spelling prompt and teaches `vowel:sukun`.
  - Feedback: every graded or guess step in L1-1 to L1-3 has a one-line wrong-answer hint. A right answer gets "Nice!" / "Got it!" / "Spot on!" on mechanical drills (dots, joining, letter spotting, spelling, payoff, analogy gap), shown as the headline, or a one-line "why" on contrasts, the meaning match and the deductions. The root spotters keep their reveal. Owner lines stay verbatim. The shape-shifter compiler now passes `onCorrect` through.
  - Popovers: the word popover strip colors root letters gold and pattern letters green. A patterned word gets a "Pattern: Person / Place / Already done / Tool" tag (`tagLabel` in `patterns.ts`) and the new `RoleKey` micro-key ("● Root ● Pattern"). The key shows only where both colors do: the Analogy Mirror (finished word after Check, and its intro), the Root Spotter after Check, family wrap-ups (the gold L1-2 wrap-up now colors pattern letters too), compare plates and patterned-word popovers. Glossary symbols: root gold, pattern green, the rest ink. The root and pattern example words are colored the same way.
  - Wrapping and spoilers: the spoiler rule (`stepSpoilerWords`) now counts only lines shown before Check (intro, prompt, callout, choices), and analogy, letter-spot, dot and joining steps have no spoiler words. Every other Arabic word in L1-1 to L1-3 copy is now a `{wordref}`: كَاتِب (L1-2 beat 2), فَاتِح (L1-3 beat 6), the spotlight words, the L1-1 wrap-up and words in feedback. Spelling, Root Spotter, blind listening and unseen-deduction targets stay plain before the answer.
  - Glossary: `al` (الـ, "the door" example, no clip) and `fi` (فِي, "in the office", the existing `glue_fi` clip), named by their own vetted text with an English `englishName` for screen readers. The validator allows an Arabic name only when it equals the symbol and has an `englishName`. L1-3 beat 11 uses `{al}`; L1-2 beat 11 stays plain.
  - Verify: Sprint 1 39/39, Sprint 2 76/76 (new: the replay Finish walk, asymmetric feedback coverage of 26 steps, gold / green popover colors and the key, pattern tags, the relaxed spoiler rule, the sukun callout, 17 glossary entries), Vault 22/22, validate 0 errors / 0 warnings (282 lines), `tsc`, `eslint` and `npm run build` clean. No changes to L1-P, Chapter 2, `/battle`, `vaultSim.ts`, `public/audio/`, `generate-audio.ts` or `audio.ts`.
  - Playwright (Edge, production build) at 390x844 and 1440x900, 178/178 checks: the header, footer and card share one centered column (Exit and Back at the card's left edge, the primary button at its right, the pill beside the bar); a replay walks every slide with Next, the last reads "Finish" and leads to the completion screen, and the save is unchanged; the L1-2 beat 5 sukun callout sits directly under the prompt and fits at 390; the كَاتِب popover (beat 2) has a gold / green strip, "Pattern: Person" and the key, with zero overflow and no audio; بَاب has no tag or key; the `{root:ktb}` popover and the `{root}` card show gold root letters and nothing green; the L1-2 wrap-up shows the key; فَاتِح (L1-3 beat 6) and `{al}` (beat 11) open as popovers; L1-2 beat 11 keeps الـ / فِي plain; L1-1 to L1-3 complete end to end at both sizes; zero console errors, hydration warnings or auto-play.
- [x] `S9-18` Lesson 1-P blueprint (SPEC §12L): the i-pair card, the sight word هٰذَا, a four-sentence read-along story, and the plain L2-3 `/learn` summary.
  - i-pair (`vowels.ts`): `ـِ` "Short 'i'" (`كِ`), `ي` "On its own, makes a 'y' sound", `ـِي` "Combined: Stretches 'i' into a long 'ī'." (`فِي`), side by side like the a- and u-pairs. Existing clips only (`syl_ki`, `letter_ya`, `glue_fi`).
  - `L1-P.ts`, 12 beats with the owner's copy verbatim: preview; i-pair card; فِي vs فَاتِح by ear; كَاتِب / فَاتِح pattern transfer; هٰذَا on sight (card + 2-tile check, teaches `glue:hatha`); four sentence reading checks; the whole story with per-sentence Play and Show / Hide English; payoff كِتَاب / مِفْتَاح / مَكْتُوب; both families plus بَاب, الـ, فِي, هٰذَا.
  - New generic steps (compiler + renderer, no lesson-ID branches): `listen_pick` (word or glue options, `introduces` for sight words), `read_check` (a word pair or a story sentence, English choices, ungraded), `story_read`, and `family_compare.extras`. Shared read-along parts live in `ReadAlong.tsx` (`usePhraseRuns`, `TokenButtons`, `EnglishToggle`).
  - Story data: `LessonNode.story` (owner-vetted, `STORIES`). The old L1-P passage text is unchanged, so no clip key moved. Story words reuse word, glue and passage clips; only المَكْتُوب is new (`story_L1-P_s3_w1`, in `CLIPS_AWAITING_VOICE`: `/api/tts` → device voice until voiced). Whole-sentence playback skips an unavailable clip instead of stopping.
  - `completeLesson` also reviews earlier, already-unlocked words that a lesson checks (L1-P's payoff). Glossary `hatha` (18 entries). L2-3 summary: "One new letter, ẓāʼ, and a root about guarding: he guarded, a guardian, and protected."
  - Verify: Sprint 1 39/39, Sprint 2 79/79 (new: the 12-beat blueprint line by line, story playback order and the unavailable-clip skip, payoff reviews, `/learn` summaries, 18 glossary entries), Vault 22/22, validate 0 errors / 0 warnings (327 lines, 90 clips), `tsc`, `eslint` and `npm run build` clean. L1-1 to L1-3 and all of Chapter 2 compile byte-identical to before.
  - Playwright (Edge, production build) at 390x844 and 1440x900: L1-P 209/209 (all 12 beats with no sound on entry; the i-pair columns and their three clips; فِي / هٰذَا picks; the pair with the key; sentences 1–4 play word by word in logical order with the playing word marked and fit one line; the story's per-sentence Play, word taps and Show / Hide English; the families and everyday tiles; payoff reviews in the save; replay from step 0 with the pill to Finish; the `{hatha}` card; L2-3's summary on `/learn`; zero console errors, hydration warnings or overflow), plus the previous suite 178/178.
- [x] `S9-19` Pausal TTS endings, padded clips (v7), a clickable `الـ` with its own clip, pattern-aligned L1-P beat 12 rows, and every copy slot validated (SPEC §12M).
  - `generate-audio.ts`: pausal TTS text (`بَابْ.`, `البَابْ.`; verbs keep `كَتَبَ.`; `فِي.`, `هٰذَا.`), ffmpeg on every clip (100 ms trailing silence, no trimming; slices 150 ms tail pad + 25 ms fade), `--dry-run` prints the exact TTS text. 31 clips re-voiced (Chapter 1 words, all `الـ` words, فِي / هٰذَا / عَلَى, `al`, 9 letters); each is non-empty and 100 ms longer than its source, with silence at the end. `AUDIO_VERSION` 6 → 7.
  - `al` clip (`DEFINITE_PREFIX.tts` = `أَلْ`), on the `{al}` glossary card and the `الـ` tiles (beat 12 everyday words, glue teach card).
  - `familyPatternRows` + row labels (`tagLabel`, `rowCue`): one pattern per row, empty slots, "More words" last.
  - L1-P `{word:x}` → `{wordref:x}`, `{glue:hatha}` → `{hatha}`; vowel-card labels / explanations through `CopyText`; the validator checks every string in a step (`checkCopyStrings`).
  - Verify: Sprint 1 39/39, Sprint 2 83/83 (new: v7 + the al clip on disk, pausal TTS text, beat 12 row alignment incl. L1-3, every copy slot), Vault 22/22, validate 0 errors / 0 warnings (333 lines, 91 clips), `tsc`, `eslint` and `npm run build` clean. Playwright (Edge, production) at 390x844 and 1440x900: L1-P 275/275 (every audio request `?v=7`; الـ is a button that plays `al.mp3?v=7`; rows Action · Person · Already done · Place · Tool · More words with مَكْتَب and مِفْتَاح on separate rows and empty slots opposite; 28 popover terms per viewport, dotted and opening on hover / tap, in view, silent, no overflow; the `{al}` card's speaker; zero console errors, hydration warnings or auto-play), the previous suite 178/178, and the L1-3 grid rows at both sizes.
- [x] `S9-20` Lesson 2-1 blueprint (SPEC §12N): the hard-letter ʿayn standard, the `أَ` / `عَ` ear contrast, and consistent transliteration.
  - CLAUDE.md "Hard Arabic Letters & Transliteration Standard": known-sound + physical anchoring, a one-tap ear contrast, no `alim` / `3alim`, one symbol per sound (ʿ ḥ kh gh q ṣ ḍ ṭ ẓ ā ī ū), letters named by term + glyph, each new symbol explained once.
  - `L2-1.ts`, 12 beats with the owner's copy verbatim (Arabic as tokens): preview; ع + ل with the ear contrast; the ل / ا look-alike spot; the start عـ; build عَلِمَ (teaches ع-ل-م, kasra callout explains ʿ); decode عَالِم from كَاتِب + فَاتِح; Analogy Mirror; عَلِمَ vs. عَالِم by ear; Root Spotter; blind payoff with Chapter 1 foils; the phrase with وَ; the ungraded مَعْلُوم teaser with a footnote.
  - Glue `وَ` kept: the old L2-1 taught it and the L2-P passage reads it twice, so Beat 11 introduces it with one sentence and a new `{wa}` glossary entry.
  - New generic features (compiler + renderer, no lesson-ID branches): `EAR_CONTRASTS` + `contrast_*` clips, `{contrast:id}`, `{middle:id}`, step `footnote`, `lookAlike` pairs, `compareWith` lists, payoff `foils`. Glossary `ayn` (ʿayn), `lam`, `wa` (21 entries). L2-1 node is now guided (~4–6 min).
  - Audio: generated `contrast_alif_a` (`أَ.`) and `contrast_ayn_a` (`عَ.`); no existing clip overwritten, `AUDIO_VERSION` stays 7.
  - Fix: a glossary caption that already holds its own gloss ("ʿālim (scholar)") is no longer double-wrapped in parentheses.
  - Verify: validate 0/0 (93 clips), Sprint 1 39/39, Sprint 2 90/90 (new: the 12-beat blueprint, verbatim copy, highlights, the ʿayn standard, the ear contrast, Beat 11 order, the Beat 12 teaser), Vault 22/22, tsc, eslint, `npm run build`. L1-1..L1-P and L2-2..L2-P compile byte-identical to HEAD.
  - Playwright (production build) at 390x844 and 1440x900: all 12 beats with no sound on entry, both contrast buttons play their clips, popovers render ʿ inside the viewport, the micro-key only on two-color words, Beat 11 plays عَلِمَ → العَالِم → وَ → الكَاتِب, Replay starts on step 0 with the pill and ends via Finish after 11 Next taps, no console errors.
- [x] `S9-21` Opt-in Dev Mode (SPEC §9): full lesson unlock and a step jumper, without touching user progress.
  - `src/store/devMode.ts`: `devMode` (default off, own `badra-dev-mode` key) + `setDevMode` / `toggleDevMode` / `exitDev`, and the `?dev=1` / 5-tap Settings-title reveal. Nothing in `GameState`.
  - `src/engine/devAccess.ts` (`lessonAccess`, `canOpenLesson`) and `queueJump` (free-navigation runs only).
  - `/learn`: every node opens, "Unlocked (Dev)" on bypassed nodes, real checkmarks only. Lessons: ungraded dev preview (free Back / Next, step jumper in a DEV MODE strip, nothing saved). `/roots`: every root, "Dev preview" labels, tap-to-play on locked words. Drawer: the switch + quick links (Learn, Roots, Vaults); the Vaults link only shows with Dev Mode on.
  - "DEV MODE" pill + 1-tap "Exit Dev" under the app header and in the lesson header; Exit Dev re-locks at once (a dev-only lesson returns to `/learn`).
  - Verify: validate 0/0, Sprint 1 42/42 (new: default off and progress untouched across on / off / Exit; real locks back with Dev Mode off; the jumper only in ungraded runs), Sprint 2 90/90, Vault 22/22, tsc, eslint, `npm run build`.
  - Playwright (production build) at 390x844 and 1440x900: no Dev UI or bypass by default (locked deep link redirects), `?dev=1` + switch opens every node with 4 "Unlocked (Dev)" badges, Dev Mode survives a reload, the jumper reaches step 12 of L2-1 and L1-P with no overflow and no audio, Finish saves nothing, `/roots` dev previews, Exit Dev from inside L2-3 restores the real locks with progress byte-identical, the 5-tap gesture reveals the drawer, and no console errors.

- [x] `S9-22` L2-1 Beat 2 redesign (SPEC §12N), the أَلَم / عَلَم minimal pair, quote-free ʿayn formatting, and the lesson QA crawler.
  - Beat 2 has these parts:
    - a one-line intro, shown as the title;
    - two balanced letter cards with the owner's card copy, headers `ʿayn · deep throat` and `lām · l`, isolated letters only;
    - a full-width "Hear the difference" strip under the cards.
  - New generic step fields: `cards` and `isolatedOnly` on `teach_letter` (compiler + renderer, no lesson-ID branches).
  - Beat 5 footnote rewritten to the owner's new copy, with no quotes.
  - `EAR_CONTRASTS` is now a real minimal pair:
    - `أَلَم` (*alam*, pain) vs. `عَلَم` (*ʿalam*, flag);
    - each side has a `translit` and a `meaning`;
    - the validator checks that it is a minimal pair.
  - Audio:
    - removed `contrast_alif_a` / `contrast_ayn_a`;
    - generated `contrast_alam` (`أَلَمْ.`) and `contrast_alam_ayn` (`عَلَمْ.`) in pausal form;
    - re-cut `letter_ayn` from the onset of the same `عَلَمْ.` take (new onset mode in `generate-audio.ts`, `--no-onset` to opt out);
    - `AUDIO_VERSION` is now 8.
    - No Chapter 1 clip touched.
  - Quote-free ʿ / ḥ:
    - `transliterationQuoteErrors` / `soundLabelErrors` (`copyLint.ts`) run in the validator on every copy line, entity note, glossary label and contrast caption, and a component scan fails on quoted `latin`;
    - `letterCardLabel()` + `LETTERS.ayn.soundLabel`;
    - the ʿayn sound note no longer says "voiced";
    - the `dot_place` template and the Dot-Placer fallback no longer quote the symbol (it fixed L2-3's `(“ḥ”)` prompt).
  - QA tooling:
    - `docs/LESSON_QA_RUBRIC.md`;
    - `scripts/crawl-lesson.ts` (`npm run crawl -- L2-1`): Dev Mode + step jumper at 1440x900 and 390x844, screenshots + `lesson-dump.md` in `tmp/qa/<id>/` (git-ignored);
    - `.cursor/commands/qa-lesson.md`;
    - `playwright` added as a devDependency.
  - Verify:
    - validate 0/0, Sprint 1 42/42, Sprint 2 91/91 (new: the minimal pair and onset cut, the quote-free lint and card labels), Vault 22/22;
    - tsc, eslint, `npm run build`;
    - `npm run crawl -- L2-1`: 12 steps × 2 viewports, 0 console / hydration / overflow / auto-play problems, 0 clips flagged.
- [x] `S9-23` First `/qa-lesson L2-1` review: the engineering fixes (no owner copy or vetted Arabic changed).
  - Preview tiles run right to left: the first clip played (`عَلِمَ`) is the rightmost tile (CLAUDE.md order rule).
  - A preview no longer gives away a later deduction. A word a later `decode` / `guess` step asks about shows "New word" instead of its meaning (`withoutPreviewSpoilers` in the compiler). This affects L2-1 (`عَالِم`) and also Chapter 1's L1-3 preview (`فَاتِح`).
  - The "New word" plate's screen-reader label is its caption, not the English answer.
  - Root Spotter: Hint on a full tray drops the latest wrong pick, so Check can't get stuck with 4 picks, and hinted letters count toward the tray limit. This is a shared component, so it fixes Chapter 1 too.
  - Ear-contrast words are ink, not green, because green means pattern.
  - Crawler: header and footer are static for the screenshot, so a full-page shot no longer paints the sticky footer over content.
  - Checked: the footer covers nothing at 390x844 or 1440x900 once you scroll. The "covered" reports came from the screenshots.
  - Verify: validate 0/0, Sprint 1 42/42, Sprint 2 91/91, eslint, `npm run crawl -- L2-1` 0 problems.
- [x] `S9-25` Natural joined `wa_al_katib` clip, crisp standalone `glue_wa`, smoother `letter_ayn` decay (`AUDIO_VERSION` 9).
  - `wa_al_katib` (`وَالكَاتِبْ.`): 1490 ms. Beat 11's joined tile and "Hear the whole phrase" play it (`joinedAudioKey()` / `chunkPlayback()`).
  - `glue_wa`: 550 ms (about 380 ms audible), a trimmed copy of `letter_waw` (same vetted `وَ`): its first 0.42 s with a 60 ms fade, then 100 ms of silence. Two cuts from the `wa_al_katib` take were rejected at the owner's ear check: the `ل` follows the `وَ` too closely, so they sounded short and clipped, with a trailing `l`.
  - `letter_ayn`: 500 ms (about 355 ms audible), the `عَ` cut from the carrier `عَامْ.` before the `م`, 55 ms fade, 100 ms pad.
  - Ear check: see `QA-31`.
- [x] `S9-24` QA-32 owner calls applied to L2-1.
  - Prompts no longer give the answer away; each clue moved to the wrong-answer hint:
    - Beat 3: "inside", not "in the middle";
    - Beat 4: "inside", not "at the start";
    - Beat 7: "Place the {alif} into {word:alima} to build the person word.";
    - Beat 8: no alif-gap clue in the prompt; the hint now mentions the gap;
    - Beat 9: no letter list or "skip the alif".
  - Beat 5 says "The first slot is on the right." (no "from right to left"). The bounce + Hint behavior is unchanged.
  - Beat 2: "Tap each letter to hear it."; the ʿayn card says "just spoken out loud instead of whispered".
  - Beat 11:
    - the intro only names `{al}`, since هٰذَا and فِي aren't in the phrase;
    - `وَ` is shown joined to `الكَاتِب` as one word (`phraseChunks()` in `src/lib/phrasePlayback.ts`, used by the phrase card only; the L2-P passage is untouched);
    - playback still plays each word's own clip, `عَلِمَ` first; tapping `وَالكَاتِب` plays both.
  - Glossary `ayn`: the owner's plain-English definition, and the example is now `عَلَم` *ʿalam* (flag), not `عَالِم`.
  - Kept as is: Analogy Mirror still plays the finished word on Check (intentional feedback).
  - Verify:
    - validate 0/0, Sprint 1 42/42, Sprint 2 92/92 (new QA-32 test), Vault 22/22;
    - tsc, eslint, `npm run build`;
    - `npm run crawl -- L2-1`: 0 problems.
- [x] `S9-26` Lesson 2-2 locked to its 12-beat blueprint (SPEC §12O).
  - Owner copy verbatim (word-for-word test), Arabic as tokens; `L2-2` is now a guided lesson (its 5-beat loop and cousin checks are gone).
  - Glue-word check: old `L2-2` introduced none, so Beat 11 reads the vetted `هٰذَا مَعْلَم مَعْلُوم` (`glue_hatha`, `malam`, `malum`: existing clips, no new audio).
  - New manifest features: `teach_letter_forms` (neutral-ink `ع` · `عـ` · `ـعـ`), `joinedTiles` on `letter_spot`, `hideTarget` on `word_build`, `plainUntilCheck` on `decode_word`; payoff prompt de-duplicated; root popovers hide words deduced later.
  - Root Spotter: index-based selection logic moved to `src/engine/rootSpot.ts` (pure), with tests for the two `م` of `مَعْلُوم` and Hint on a full tray.
  - Verify: validate 0/0, Sprint 1 42/42, Sprint 2 100/100, Vault 22/22, tsc, eslint, `npm run build`, `npm run crawl -- L2-2` 0 problems.
- [x] `S9-27` L2-2 QA review fixes (owner review of the S9-26 crawl).
  - Beat 7: letters and gaps stay on one RTL row at 390 px; the prompt says the لُ now carries a damma and asks for the gap where و makes the long ū.
  - Beats 4–6: مَكْتَب is captioned "Office" (`compareGloss`); the answer is "A landmark"; hints and feedback credit the whole pattern, not the first م.
  - Beat 5: a wrong tap shows one clue for the current slot at once ("Slot 2 needs ʿayn", `slotClue()`); the end line no longer counts bounced tiles (all word builds).
  - Audio: decode steps never auto-play (they are read, not heard); `tapToPlayOnly` keeps Beats 7, 8 and 10 silent on entry and on Check (L2-1's analogy keeps its QA-32 play-on-Check).
  - Screen readers: word-option tiles are named by their Arabic (`lang="ar"`), the English only after Check (no more "Option 1").
  - Beat 11: هٰذَا gets a "this" glossary lookup under its tile (any phrase glue word with a glossary entry). Beat 12: each root heading opens its root popover; empty cells read "Not covered here"; the copy says "words you've learned so far".
  - Verify: validate 0/0, Sprint 1 42/42, Sprint 2 101/101, Vault 22/22, tsc, eslint, `npm run build`, crawls of L2-2, L2-1, L1-P, L1-2: 0 problems.
- [x] `S9-28` L2-2 landmark copy refinement (owner copy, verbatim).
  - Beat 4 right answer: "Right—a landmark is something that helps you know where you are, built on the {root:alm} idea of knowing."
  - Beat 5 footnote (under the build, before Check, meaning only, no spelled word): "A landmark marks a spot so you know where you are—literally a place of knowing from {root:alm}."
  - Beats 1–3 and Beat 4's prompt / hint stay unchanged (test-enforced).
  - Verify: validate 0/0, Sprint 1 42/42, Sprint 2 101/101, Vault 22/22, tsc, eslint, `npm run build`, `npm run crawl -- L2-2` 0 problems.
- [x] `S9-29` Lesson 2-3 locked to its 12-beat blueprint (SPEC §12P): heavy `ظ`, the start / middle `حـ` `ـحـ`, and the `ح-ف-ظ` family.
  - Owner copy verbatim (word-for-word test), Arabic as tokens; `L2-3` is now a guided lesson (its 5-beat loop, `ح` Dot-Placer, forges and phrase fills are gone).
  - Vetted IDs: `ظ` is letter and glossary term `dha` (the brief's `{zaa}` is written `{dha}`, shown as *ẓa*); root `hfz`; words `hafiza`, `hafiz`, `mahfuz` (transliterated *ḥafiẓa*, *ḥāfiẓ*, *maḥfūẓ*).
  - Glossary `dha` (new): the owner's plain-English definition, example `ظَلَّ` *ẓalla* (stayed), clip `letter_dha`. Card headers `ẓāʼ · heavy th` and `ḥāʼ · breathy h` (`soundLabel`).
  - Ear contrast `ذَلَّ` / `ظَلَّ` (`EAR_CONTRASTS.dha`, owner-supplied) with sound cues `light th` / `heavy th` (new optional `cue`); clips `contrast_dhalla` and `contrast_zalla` voiced (`eleven_v4`, context mode, `ذَلَّ.` / `ظَلَّ.`, 100 ms trailing silence), 1.019 s each. No existing clip overwritten, so `AUDIO_VERSION` stays 9.
  - Quote-free `ẓ`: `transliterationQuoteErrors` / `soundLabelErrors` now cover `ẓ` alongside `ʿ` and `ḥ`.
  - Glue-word check: old `L2-3` introduced none (`L2-4` teaches `مِنْ`; `L2-P` needs only `L2-3`'s words), so Beat 11 reads the vetted `الكِتَاب مَحْفُوظ فِي المَكْتَب` (all existing clips). The brief's `هٰذَا الكِتَاب مَحْفُوظ` is not a vetted phrase, so it was not added.
  - New manifest features: `introducesRoot` on a words preview; `meaning` on a `hideTarget` word build ("He guarded / kept safe"); a second letter spot on the same word gets a unique id.
  - Verify: validate 0/0, Sprint 1 42/42, Sprint 2 110/110, Vault 22/22, tsc, eslint, `npm run build`, `npm run crawl -- L2-3`: 0 problems (24 screenshots); flagged only the existing `hafiz` clip (1.52 s, unchanged).

- [x] `S9-30` L2-3 QA review fixes (owner review of the S9-29 crawl at `c42e46e`).
  - Beats 3–4: a letter spot's prompt names its target letter plainly until Check (no glossary card showing the shape); the card comes back after Check (`plainTerms` in the copy scope, LetterSpot only, not shape spotlights). This also applies to L2-2 Beat 3 and Chapter 1 letter spots.
  - Beats 6 / 8: choices "Something protected · A guardian · A landmark" and "A guardian · He guarded · Protected" (`answer` on `decode_word`; the answer is never first and never in the same slot twice); every option in a choice row has the same height (all choice grids).
  - Beat 2 and glossary `dha`: the owner's new mouth cue ("Start with the th in this. Keep your tongue tip at your teeth and draw the back of your tongue slightly back."); isolated letters on letter cards are neutral ink (all lessons).
  - Beat 7: silent on Check (`tapToPlayOnly`); the finished word plays from its own button.
  - Glossary examples: the English caption sits on its own line, never in brackets after the Arabic (`هٰذَا البَاب`, `فِي المَكْتَب`, every entry).
  - Beat 11 (every phrase card): each vetted word, with or without الـ, gets an English word lookup under its tile, like a glue word's.
  - Beat 5: "Listen, then tap the letters. Start on the right."; feedback reads "means he guarded or kept safe".
  - Beat 12: "Tap each word to hear how the same three {root} letters sound in all three." (no "You just unlocked"), plus the L2-4 bridge.
  - Verify: validate 0/0, Sprint 1 42/42, Sprint 2 111/111, Vault 22/22, tsc, eslint, `npm run build`, crawls of L2-3, L2-2, L2-1: 0 problems.
- [x] `S9-31` L2-3 polish: ear-only Beat 2 contrast and a Beat 12 root-to-family stack (no audio regenerated).
  - Beat 2: the ذَلَّ / ظَلَّ strip gets a muted subline under "Hear the difference" ("Just listen for the light vs. heavy th—you've heard the light one in {hatha}.") and its own side labels, `dhalla · light th` and `ẓalla · heavy th (new)`. These are new opt-in `teach_letter` fields (`contrastNote`, `contrastLabels`). Without them the strip renders as before, so L2-1's أَلَم / عَلَم captions are unchanged. Same `contrast_dhalla` / `contrast_zalla` clips.
  - Beat 12: a new opt-in `family_compare` `stack` (one family only; the compiler requires a row for every word). It shows the gold root `ح · ف · ظ` with "Guarding · Keeping safe" on top, then three full-width tap-to-hear rows ordered by `familyPatternRows`: Action / He guarded, Person / A guardian, Already done / Protected, each word gold / green with a speaker. The `● Root ● Pattern` key sits at the bottom. The intro copy is unchanged, and the other wrap-ups keep `FamilyGrid`.
  - Validator: ear-contrast labels may start lowercase (sound cues, like the lexicon's `cue`), and ` · ` separates labels for the Title Case check.
  - Verify: validate 0/0, Sprint 1 42/42, Sprint 2 112/112 (new L2-3 polish test), Vault 22/22, tsc, eslint, `npm run build`, `npm run crawl -- L2-3`: 0 problems (24 screenshots; flagged only the existing `hafiz` clip, 1.52 s, unchanged). The crawler needs Playwright 1200's Chromium headless shell; `playwright install` hung on unzip under Node 26, so it was unpacked by hand.
- [x] `S9-32` L2-3 Beat 2: the ḥa card's copy names its start / middle shapes, but the card was isolated-only, so those shapes appeared only inline at text size (the middle one wrapping alone). A new opt-in `teach_letter` `forms` (`hha: ["start", "middle"]`) gives that one card a larger labeled Start · Middle strip (`حـ` / `ـحـ`, ZWJ-built, neutral ink). ظ stays isolated-only and the copy is unchanged. No real-word example on purpose: ḥ marked in حَفِظَ / مَحْفُوظ would give away Beat 4's spot and Beat 9's root spot. Other lessons don't set `forms`, so their strips are unchanged.
  - Verify: validate 0/0, Sprint 1 42/42, Sprint 2 112/112, Vault 22/22, tsc, eslint, `npm run build`, `npm run crawl -- L2-3`: 0 problems (only the existing `hafiz` clip flagged).
- [x] `S9-33` Self-contained copy: no robotic fragments, bare "It" openers or meta-filler (owner report: L2-3 Beat 5 showed "Built. It comes back once more at the end.").
  - Root cause: `BuildDone` (`exercises/BuildParts.tsx`) swapped in that hardcoded line whenever the learner made any mistake. It also put "Built in one go." / "Built — with a little help." above the lesson's own line. Now a clean build shows the lesson's `onCorrect` as its headline, and the fallbacks are whole sentences. After a mistake the headline reads "Not quite in one go—here is the finished word and its meaning.", then the wrong-answer hint. The miss queue is unchanged.
  - Copy: L2-3 Beat 5 uses the owner's locked line ("Nice—{word:hafiza} means to guard or keep safe, …"). Wrong-answer hints and lines that opened on a bare "It" now name their word: L1-1 #14 (right-answer line and hint), L1-2 #13 hint, L1-3 #5 hint, and the shared `article` teach body. Shared strings: `LESSON_UI.correct`, the `read_check` template, the Quick Review retry line, and MorphCraft's drift line.
  - Rule: `docs/LESSON_QA_RUBRIC.md` §1 "Self-contained, natural sentences". `vagueCopyErrors` (`src/data/copyLint.ts`) fails `npm run validate` on status fragments, bare "It" openers and meta-filler in lesson, template and UI copy. A Sprint 2 test runs the same checks on the step components' hardcoded strings.
  - Verify: validate 0/0, Sprint 1 42/42, Sprint 2 113/113, Vault 22/22, tsc, eslint (`src`, `scripts`, `next.config.ts`), `npm run build`, `npm run crawl -- L2-3`: 0 problems (only the existing `hafiz` clip flagged).

- [x] `S9-34` Lock the Lesson 2-4 blueprint (SPEC §12Q): `ن` / `ر`, the `النَّاظِر` blend, and a shadda-safe Root Spotter.
  - Content: L2-4 is a guided 12-beat lesson on `نَظَرَ`, `نَاظِر` and `مَنْظَر`, using the owner's copy verbatim. `ر` is new here. Its card copy states the joining rule, so `teach_letter` `joins: ["ra"]` teaches `join:ر`. The glossary has 24 entries with `{nun}` / `{ra}`, and both examples are `نَظَرَ`, never a word the learner deduces. `مِنْظَار` and glue `مِنْ` left the path, since L2-P needs neither. `minzar` stays a parked Vault charm.
  - New features: the `{definite:id}` token and `definiteForm()` (an `الـ` form that is a vetted phrase token, never built); `definiteAudioKey()`; the `teach_sun_letter` `contrastWith` blend strip; the `article_contrast` step; `root_spot` / stack rows / `payoff` `definite`.
  - Audio: one new clip, `al_nazir` (`النَّاظِرْ.`, 1330 ms). No existing clip was overwritten and `AUDIO_VERSION` is unchanged.
  - Fixes from the crawl:
    - the Root Spotter uses narrower phone tiles for words over 5 letters, so `النَّاظِر` fits one row at 390px;
    - Beat 8 captions `مَكْتَب` "Office", as L2-2 does;
    - stack rows' aria-labels read the row gloss;
    - `SunLetterCard` no longer calls a hook conditionally.
  - Verify: validate 0/0, Sprint 1 42/42, Sprint 2 121/121, Vault 22/22, tsc, eslint (`src`, `scripts`, `next.config.ts`), `npm run build`, and `npm run crawl -- L2-4` with 0 problems. The crawl flags only the existing L2-3 `hafiz` clip.
  - Open: the lexicon English for `nazir` is still "Watcher", while the owner's copy says "observer". The lexicon was left unchanged.
- [x] `S9-35` L2-4 QA review fixes, plus a re-voiced `manzar` clip (owner report: it sounded like "manzarii").
  - Audio: `manzar.mp3` dated from Sprint 4, before the pausal pass (S9-17 / `b46e9c6`), so the voice added a vowel after the final `ر`. Re-voiced from `مَنْظَرْ.` (1.100 s). The old take stays loud to the end; the new one decays by about 0.55 s. `AUDIO_VERSION` 9 → 10. See `QA-36`.
  - Beat 4: the prompt is now "Listen, then fill the slots from right to left." A glossary card leaves out any example word the current drill asks for (`GlossaryTerm` checks `CopyScope.hidden`), so the `{nun}` card in the wrong-answer hint no longer shows `نَظَرَ` mid-build. This applies to every lesson.
  - Beat 2: a `teach_letter` step's picked shapes (`forms`) are one full-width strip under all the letter cards (`LetterShapesStrip`, "nūn inside a word"), never inside one card. The ن card no longer repeats `{start:nun}` / `{middle:nun}` inline. L2-3's ḥa strip moved the same way; its owner copy is unchanged.
  - Beats 6–7: the note says you skip the l and hold the n (no "silent" / "blended"), with one explanation of the mark. The footnote is cut. Labels: "Hear the l" / "Hold the n". The Beat 7 hint and right-answer line say "held n", not "doubled an-n".
  - Beat 5: the answer is "An observer". The hint and right-answer line name the whole pattern shared by `كَاتِب`, `حَافِظ` and `نَاظِر` (long ā, then short i), not "adding alif".
  - Beats 8, 11, 12: `مَنْظَر` means "view" everywhere. The lexicon English "View / Lookout" became "View" (SPEC §row too). The Beat 8 answer is "A view" and the stack row reads "Place pattern · A view". A decode step's `compareGloss` now also sets the meaning its word popovers show (`CopyScope.glosses`, from `LessonRunner`), so the `مَكْتَب` popover says "office", like its card.
  - Beat 10: new `payoff` `roundHints`: each round's wrong-answer hint names the cue of the word it played (three short a's in naẓara, the held n in an-nāẓir, the opening ma- in manẓar). The compiler rejects a hint for a word that isn't a round. The shared hint is gone.
  - Verify: validate 0/0, Sprint 1 42/42, Sprint 2 122/122 (new L2-4 review test), Vault 22/22, tsc, eslint, `npm run build`, `npm run crawl -- L2-4` and `-- L2-3`: 0 problems (only the existing `hafiz` clip flagged).
- [x] `S9-36` Describe the Arabic, not the UI paint (owner copy fix and rubric rule).
  - L2-4 Beat 9 uses the owner's line verbatim, with its Arabic as a token: "Nice work—even with {al} at the front and {alif} in the middle, the core {root:nzr} root is right there inside {definite:nazir}."
  - Sweep of L1-1 → L2-4: right-answer lines that narrated highlight colors are rewritten (L2-1, L2-2 and L2-3 Beat 9). Wrong-answer hints that point to a green letter on screen (L1-P, L2-1 Beats 5 / 12, L2-3 Beat 5) stay, because they help a stuck learner.
  - Rule: `docs/LESSON_QA_RUBRIC.md` §1, "Describe the Arabic, not the UI paint". A Sprint 2 test fails on gold / green in any manifest's `onCorrect`.
  - Verify: validate 0/0, Sprint 1 42/42, Sprint 2 123/123, Vault 22/22, tsc, eslint, `npm run build`, `npm run crawl -- L2-4`: 0 problems (only the existing `hafiz` clip flagged).
- [x] `S9-37` L2-P is a 7-beat Chapter 2 mini-passage (SPEC §12R): a root opener, three guided sentence reads, two story questions, the whole scene, and a Chapter 2 family stack.
  - Scene (`LessonNode.story`): `النَّاظِر فِي المَعْلَم` (The observer is at the landmark.) · `الكِتَاب مَحْفُوظ فِي المَعْلَم` (The book is protected at the landmark.) · `فَتَحَ النَّاظِر وَ الكَاتِب الكِتَاب` (The observer and the writer opened the book.). Every word is unlocked by L2-4 and is vetted text with an existing clip. `وَ` always shows joined (`وَالكَاتِب`, clip `wa_al_katib`). The old L2-P passage stays verbatim, because its clips are shared.
  - New opt-in features: `preview` `rootIds`, `sentence_read`, `story_check` (questions one at a time, ungraded), `story_read` `fullPassage` / `highlight` (`playPassage`, `phraseTokenRoles`, the key only while the highlight is on), and a multi-family `stack` (one subtitle per root). Read-along views render `phraseChunks`, so a story `وَ` is never a lone tile (L1-P has no `وَ`, so it renders as before). `ExerciseFooter` takes an optional `continueLabel`.
  - Audio: no clip generated or overwritten; `AUDIO_VERSION` stays `10`. Definite forms are keyed before story words, so `النَّاظِر` keeps `al_nazir`. The validator fails on a lone `وَ` tile or a joined word without a clip.
  - Crawl: `npm run crawl` also captures the highlight-on state (and checks the key) and later `story_check` questions.
  - Verify: validate 0/0, Sprint 1 42/42, Sprint 2 129/129 (6 new L2-P tests; the old L2-P passage test now checks that both passages stay verbatim), Vault 22/22, tsc, eslint (`src`, `scripts`, `next.config.ts`), `npm run build`, `npm run crawl -- L2-P`: 0 problems. Regression crawls of L1-P, L2-3 and L2-4 also show 0 problems; the only flagged clip is the existing `hafiz`. L1-1 to L2-4 compile byte-identical to before.
- [x] `S9-38` Answer boxes as copy, answer-box validator rules, and no English before a mini-passage's check (SPEC §12S).
  - Audit of `src/components/lesson/`: every feedback, hint and reveal box renders through `CopyText`. The generic right / wrong / retry lines and the component fallbacks (Root Spotter result, joining rule, dot reveal, meaning drift, cousin / impostor notes) are copy lines in `PROMPT_TEMPLATES` with `{root:id}` / `{wordref:id}` / `{letter:id}` tokens. New token `{definiteref:id}` (a word's `الـ` form as its popover).
  - Validator (`copyLint.ts`): `bareArabicWordErrors` (typed vetted words anywhere; plain `{word:}` / `{definite:}` after Check), `uiColorNarrationErrors`, an orphaned "Built. It" and a bare "at the end" in `vagueCopyErrors`, and `Arabic (English)` glosses in every feedback line. 14 post-check lines in L1-1, L1-2, L1-3, L2-3, L2-4 and L2-P now name their word with a popover (same English, same Arabic).
  - L1-P / L2-P: Beat 1 states the plan; the L2-P sentence beats have no Show English (`SentencePlate` never shows English) and read "…then continue when you've got the gist."; L1-P's story read gets `fullPassage` + `highlight` like L2-P. Vetted sentences, English and clips unchanged; no audio generated, `AUDIO_VERSION` stays `10`.
  - Rubric: the answer-box rule, the mini-passage rule and the validator guarantees (`docs/LESSON_QA_RUBRIC.md` §1, §4, §5).
  - Verify: validate 0/0, Sprint 1 42/42, Sprint 2 130/130 (a new answer-box validator test), Vault 22/22, tsc, eslint (`src`, `scripts`, `next.config.ts`), `npm run build`, `npm run crawl -- L1-P` and `-- L2-P`: 0 console errors, 0 hydration warnings, 0 overflow at 1440x900 and 390x844 (only the existing `hafiz` clip flagged).
- [x] `S9-39` L1-P and L2-P as a 6-beat progressive story with the Root lens (SPEC §12T); answer-box validator rules confirmed.
  - Answer boxes: the §12S validator rules (`bareArabicWordErrors`, robotic fragments, `uiColorNarrationErrors`, vague filler, quote / gloss hygiene) already flagged nothing across `L1-1`–`L2-P`; a story beat's light check is now linted like any answer box (validator + a new unit probe). `L1-1`–`L2-4` untouched.
  - Architecture (reusable, no lesson-ID branches): `sentence_read` compiles to `story_sentence` (`StoryBeat`: earlier lines dimmed above, tap-to-hear words, "Hear the sentence", the Root lens, an optional `check`); `story_check` removed; `story_read` `highlight` → `rootLens`; `RootLensToggle` / `useRootLens` / `RootLensPanel` (key only while on and both colors show, root nudge from `ROOTS[id].core`), `phraseTokenWord()`; `family_compare` stacks now take `extras` (everyday words under the stack).
  - `L1-P` (11 steps): the four teaching beats, then framing, sentences 1–4 (checks under 1 and 4), the victory read, a Chapter 1 stack with بَاب / الـ / فِي / هٰذَا. The payoff ear check is gone (owner decision). `L2-P` (6 steps): framing, sentences 1–3 (checks under 1 and 3), the victory read, the Chapter 2 stack.
  - Docs: SPEC §12T (+ pointers in the lesson map, §12L, §12R), rubric §4 / §5, CLAUDE.md. Crawl: Root lens and root-nudge states per step.
  - Verify: validate 0/0, Sprint 1 42/42, Sprint 2 131/131, Vault 22/22, tsc, eslint (`src`, `scripts`, `next.config.ts`), `npm run build`, `npm run crawl -- L1-P` and `-- L2-P`: 0 console errors, 0 hydration warnings, 0 overflow, 0 auto-play at 1440x900 and 390x844 (only the existing `hafiz` clip flagged). No audio generated; `AUDIO_VERSION` stays `10`.

- [x] `S9-40` Owner review of L1-P / L2-P: no spoilers before a check, sentence-true feedback, neutral playback, readable line breaks, shorter intros, keys and root lookups where needed (SPEC §12T "Owner review fixes").
  - L1-P step 2 prompt "Listen and choose the word you hear."; step 3 pair tiles named by their Arabic (no English aria-label) and the whole person pattern in its hint / why; step 4 teaches هٰذَا, then hides the card before the check (two phases for any listening pick that `introduces` a sight word), no raw `('in')` gloss.
  - Feedback: step 6 why "this sentence starts with … فَتَحَ … الكَاتِب"; one-clue Root lens hints in L1-P 6 / 9 and L2-P 2 / 4; why-lines keep the sentence's forms (`{definiteref:malam}`, `{definiteref:maktub}`, new `{waref:katib}` = وَالكَاتِب via `joinedWaForm`).
  - Root lens on بَاب / glue words: "You learned this as a whole word."
  - Playback mark: an ink outline on a sand tile (`PLAYING`), Arabic in neutral ink, in story beats, the victory read and phrase cards.
  - Line breaks: `chunkLineGroups` keeps فِي / هٰذَا with the next word; rows start right, continuation rows right-aligned, a one-row sentence centered.
  - Intros: L1-P step 1 one line ("Tap each speaker…"), vowel-pair cards stacked on phones (every pair); both framing lines two short sentences.
  - Family stacks: the key right under the first two-color row; root plates open the root popover; preview / grid / stack root headings draw the popover's dotted line under the letters (closes QA-39).
  - Tests: a new review-fix test; the L1-P / L2-P copy assertions and the story-check rule (one clue, sentence-true why) updated. Crawl: a sight word's check phase (`-check.png`, warns if the card stays).
  - Verify: see the commit summary.

## Sprint 10: Daily Warm-Up, 2× Root Mastery Boost & Root Mastery tiers (SPEC §13)
- [x] `S10-1` Root Mastery engine (`rootMastery.ts`): earned 0★–3★ tiers per root, +20% clean-run bonus with no penalty for help, 7-day grace then gentle decay with a 1★ / 2★ floor, Muscle Memory (1.5× back to the peak), stacking capped at 3×, `SessionMasterySummary`; saved in `GameState.mastery` (old saves seeded from their lessons).
- [x] `S10-2` 60-minute 2× Root Mastery Boost: once per local day from the first finished warm-up, never restarted or extended the same day, honored for a lesson that started while it ran; live `BoostPill` in the top bar, rail and Home card.
- [x] `S10-3` Daily Warm-Up (`warmUp.ts`, `DailyWarmUpModal`, `meaning_recall` / `MeaningRecall`): 8-card cap (most overdue first), Ear Check / Meaning Recall / Quick Root Spot rotation, invisible Good / Hard / Again grading, one retry after a miss, per-card saves; four entry states on Home and `/learn`; the momentum handoff.
- [x] `S10-4` Quiet in flow (`SessionSignals` tallies Root lens taps and story-check hints), `RootMasteryPanel` on every lesson, mini-passage and warm-up wrap-up, and the `/roots` tier plus "Ready to sharpen · muscle memory active".
- [x] `S10-5` Dev QA: Seed 12 overdue, Reset today, Boost 60m / 15s, Simulate 14 days away. Tests: `test-mastery-warmup.ts` (20). Browser walk: `crawl-mastery.ts` (both sizes, 0 problems).

## Sprint 11: Warm Obsidian & Warm Ceramic dual-theme UI
- [x] `S11-1` Dual theme: one token set in `globals.css` with Warm Obsidian (dark, default) and Warm Ceramic (light) values under `html[data-theme]`, mapped to Tailwind; saved in `badra-theme` and applied before first paint by an inline script (`src/lib/themeBoot.ts`), so there is no flash and no hydration warning; Dark / Light switch in Settings → Appearance (`src/lib/theme.ts`).
- [x] `S11-2` Motion: framer-motion with `MotionConfig reducedMotion="user"`; one spring (`src/lib/motion.ts`: stiffness 380, damping 30), 0.97 press, 180 ms Root lens color fade, 60 ms stagger.
- [x] `S11-3` Shell: 56px top bar (Badra mark, Journey / Root Codex segmented pill with a shared-layout highlight, live 2× Mastery pill (compact `2× · 54m` on a phone), Settings), hidden in lessons. Journey workspace at `/` and `/learn` (`src/components/workspace/`): journey header with the quick-start button (secondary while a warm-up is ready), chapter timeline with collapsed finished chapters and root chips, focus card with tap-to-hear letter chips, story milestones, Chapter 3 teaser; right rail with the Daily Warm-Up card and Root mastery rings. Replaces `HomeLaunchpad`, `SmartHeroCard`, `RecentRoots` and `LearnPath`.
- [x] `S11-4` Root Codex at `/roots` (`RootCodex.tsx`, replaces `RootGarden` / `FamilyTree`): searchable chapter-grouped index with rings and filters, specimen sheet (tap-to-hear root letters, core meaning, stars, family grid by pattern with empty "Unlocks in a later lesson" slots, Also in this family, How each pattern shapes the root, the word card); a full-screen sheet with "All roots" on a phone. Vault stats, levels and Early Craft in `WordInspector` stay hidden while Vaults are parked.
- [x] `S11-5` Lesson stage: 780px column, × / progress / 2× pill / Root lens pill in the top bar, story manuscript card (earlier lines dimmed above a divider, ghost word pills with a playing wave, key in the card header only while the lens is on), feedback sheet that slides up inside the dock (`FooterFeedback`) with room made above it; Root Mastery panel with rings and staggered spring fills.
- [x] `S11-6` Checks: validate 0/0, unit tests (42 / 132 / 20 / 22), tsc, eslint, build; `crawl -- L1-P`, `L2-4`, `L2-P` 0 problems; `crawl-mastery` 0 problems in both themes at both sizes (it now waits for the QA button after `?dev=1`, a race the new Home exposed on mobile).

## Sprint 12: Celestial Observatory UI (Eclipse Observatory & Daylight Astrolabe)
- [x] `S12-1` Tokens: Eclipse Observatory (dark, default) and Daylight Astrolabe (light) from one semantic token set in `globals.css` (`--bg`, `--glass`, `--raise`, `--well`, `--line`, `--ink` / `--mut` / `--faint`, `--cta`, `--sec`, `--gold` / `--gold-sm`, `--em`, …), old names kept only as aliases; `.glass` / `.raise` / `.well` / `.satin-*` utilities, flat satin buttons with a `scale(.98)` spring press (no lips), radii remapped to 12 / 18 / 999px; one fixed `SkyLayer` (two whisper arcs, 16 seeded stars). CLAUDE.md guardrail 1 rewritten; SPEC §2 marked superseded.
- [x] `S12-2` Shell: floating 52px glass pill header (crescent-seed mark, Journey / Root Codex with a shared-layout pill, live `2× Mastery · MM:SS` pill, crescent-sun appearance menu with Dark / Light, Dev Mode and Settings), hidden in lessons.
- [x] `S12-3` Constellation at `/` and `/learn`: readout with gold progress pills and an adaptive cue, finished chapters as a gold magnitude cluster with root chips and an inline "View N lessons" drawer, the chapter chart (gold spline between finished lessons, gold into ink to the next, dashed after, a breathing two-ring reticle, the Eclipse Armillary capstone, a dotted Chapter 3 hint, no legend), the focal card docked bottom-left with tap-to-hear letter chips; the deck: Daily Warm-Up in four states (Locked / Ready / Boost with the emerald ring and MM:SS clock / All caught up) and equal Root mastery rows with the muscle-memory pill. Phone order: warm-up, Up Next (above the fold), chapter cluster, Chapter 2 arc, root mastery.
- [x] `S12-4` Root Astrolabe at `/roots`: glass rail (search, filters, chapter groups, Root / Pattern definitions) and the astrolabe (two rings, four spokes ending at a solid halo, tap-to-hear hub letters, stars and muscle memory, four opaque stations, the selected spoke lit gold or gold → emerald, recessed locked wells "Unlocks in a later lesson"), "How this pattern shapes the root" and "Also in this family"; a full-width sheet with "All roots" on a phone.
- [x] `S12-5` Lesson stage: 780 / 900px column with the safe-area dock, emerald 2× badge only while a boost runs, the Root lens as a glass switch, the story card in glass with borderless word pills (spring press, ripple, playing wave), feedback sheet on the raise surface; step components and the warm-up modal moved onto the tokens (right answers neutral ink).
- [x] `S12-6` Celebrations (no sound, no layout shift, static under reduced motion): ignition emblem (lesson star, story armillary corona, warm-up emerald 2× ring), Root Mastery panel in two surges (rows 80ms apart fill to the base gain with a golden sweep, bonus pills pop, a second surge to the final points with a `+N` counter, tier-ups pause at 100% with a gold halo, a bounce and `Tier up · N★`), Root to family recap (tap-to-hear family chips, key only when a pattern letter shows), "Continue to Lesson X" / "Back to your journey"; warm-up handoff "Jump into Lesson X" with quiet "Back to your journey" and "Review more".
- [x] `S12-7` Checks: validate 0 / 0; unit tests 42 / 132 / 20 / 22; tsc; eslint; build; `crawl -- L1-P`, `L2-P`, `L2-4` 0 problems in both themes; `crawl-mastery` 0 problems in both themes (both crawls take `--theme=light`; the mastery walk waits for the visible Next step card and reads the MM:SS pill); Observatory audit (dark + light at 1440, 1280, 390: drawer and label collisions, lit spline, armillary, Up Next above the fold, halo clearance, spoke switching, locked wells, phone sheet, lens key on / off, dock, popovers, two-stage surge with tier-up and zero layout movement) 0 problems.
- [x] `S12-8` Constellation arc: the chapter chart is now one sweeping Catmull-Rom arc across the whole stage in the stage's own pixels (`src/components/observatory/arc.ts`, `src/components/workspace/constellationLayout.ts`). It starts at the left edge, crests at about 40% of the width and flows into the Eclipse Armillary, and the next-chapter teaser continues on the same tangent. Lessons sit at even arc-length steps. Every label is centred one fixed gap below its node. The mini-passage caption sits up-right of the armillary and the teaser caption is right-aligned under its dot. The focal card is docked bottom-left inside `ChapterStage`, joined to Up next by a hairline. The layout finds the least stage height that keeps the card clear, and the capstone rises until the path clears every label. Finished-chapter clusters sit beside the readout, and the drawer pushes the stage down. The phone shows a gentle bow with one label column.
- [x] `S12-9` Root mastery rail: rows are top-aligned with a fixed height and padding and 1px dividers (no `flex-1` stretch). Under four roots, a muted "New roots appear here as you finish lessons." line follows (`WORKSPACE_UI.rootsAppearHint`).
- [x] `S12-10` Living Observatory idle motion (transform / opacity / stroke-dashoffset only, all frozen under reduced motion): the sky's two astrolabe rings with fine degree ticks turn every 180s / 150s as composited HTML layers. 18 pinpoint stars twinkle 0.18–0.52 on staggered 4.5–9s periods with negative delays (softer in light via `--pin-k`). A gold glint glides the finished path into Up next every 5.5s. A gold satellite (`r=2.2`) circles the reticle's breathing ring every 11s.
- [x] `S12-11` Checks: validate 0 / 0; unit tests 42 / 132 / 20 / 22; tsc; eslint (`src`, `scripts`, `next.config.ts`); build; `crawl-mastery` 0 problems in both themes. Observatory audit (`L1-3` and `L2-4` states, dark + light, 1440 / 1280 / 390, normal and reduced motion, dev and production): label / node / card overlaps, lines through labels, viewport clipping, the Chapter 1 drawer open, horizontal overflow, console and hydration, all four motions running, and none under reduced motion. 0 problems. Both audited states fit 1440×900 and 1280×800 with no page scroll.
- [x] `S12-12` Selective screen and state transitions (transform / opacity / SVG path length only, 160–420ms, never blocking a tap or Back / Forward). An in-memory transition store (`src/lib/transitionStore.ts`: `intent`, `justCompletedLessonId`, the live ignition, the capstone pulse) that a refresh always clears; timings live in `src/lib/motion.ts`. **Optical Aperture Focus**: a plain tap on any lesson link on the Journey leans it in (1 → 1.035) and dims it (→ 0.35) while the header glides up and out for 100ms, then the lesson stage settles from 0.97 in 220ms. **Eclipse Reveal**: the same, held for 140ms, plus a brushed-gold ring spreading once from the capstone node (1 → 1.9, 0.65 → 0, `TransitionLayer`) while the story glides up. **Crisp Sheet Spring** for the Daily Warm-Up: the backdrop fades in over 160ms, the panel springs from 0.96 / y 10 (stiffness 420, damping 32), and one emerald hairline sheen settles to the standard line (`FullScreenOverlay entrance="sheet"`). **Whisper Crossfade** for Journey ↔ Root Codex: 160ms with a 6px settle, while the header and its pill stay put. **Tight Directional Glide** between steps (AnimatePresence `popLayout`): in from +16px over 180ms, out to −12px over 140ms, mirrored for Back. The outgoing step is an inert ghost with no data hooks, dock button, feedback sheet, Root lens or keys (`StepPresenceContext`), and `completeStep` ignores a stale step, so the dock and progress bar never move. **Post-Lesson Constellation Ignition**: leaving a lesson just finished for the Journey arms it (never a replay, a preview or a failed save), and the Constellation consumes it once on arrival. The Journey pulls back (1.03 / 0.6 → rest, 240ms). After 150ms the node ignites: the reticle fades into a gold magnitude star (0.85 → 1.18 → 1) with a halo (0.8 → 1.8, 0.7 → 0, 500ms); a capstone armillary turns gold under a corona sweep instead, and a chapter just closed by `L1-P` ignites in its cluster. 120ms before the halo ends, the gold leg draws on to Up next (550ms) and Up next breathes into focus. The Dev drawer gets "Preview Constellation Ignition" (it uses the last finished lesson and saves nothing). Under reduced motion every transition is a 120ms opacity fade or instant, with no exit delay and no ignition. Held exit beats are released by reference (`routeTransitions.ts`): when Next shows a kept-alive Journey again, Chrome can drop a filled animation from `getAnimations()` while its pose still applies.
- [x] `S12-13` Checks: validate 0 / 0; unit tests 42 / 132 / 20 / 22; tsc; eslint (`src`, `scripts`, `next.config.ts`); build; `crawl -- L1-P` and `L2-P` 0 problems (one existing clip note: `hafiz` is 1520ms against the 1500ms ear-check cap); `crawl-mastery` 0 problems. Transitions audit on the production build (dark + light, 1440×900 and 390×844, normal and reduced motion, 80 runs) covering:
  - entering `L1-3` and `L2-4`: the exit beat, the route change 100ms after the tap, the stage at rest;
  - entering `L2-P`: the pulse and the eclipse entrance;
  - browser Back: Journey and header at rest, quick-start tappable;
  - the step glide: one live step, no doubled dock button, dock and header fixed, the right direction;
  - the warm-up sheet: fade, spring and sheen, nothing left after Esc;
  - the tab crossfade;
  - the ignition for `L1-3`, `L2-4`, `L1-P` and `L2-P`: star or armillary, leg drawing, pull-back, cleared after 1.6s, no replay on reload, nothing under reduced motion.

  0 problems, 0 console errors, 0 hydration warnings.
- [x] `S12-14` The Atlas (`/atlas`), the third header tab (Journey | Root Codex | Atlas, from M2 like the Codex, `TAB_MILESTONE.atlas`; below M2 it shows a gate). Everything is read from saved progress by a pure engine (`src/engine/plates.ts`), so nothing is invented and a plate is never lost.
  - **Readout**: "Your Atlas · N words charted · N roots" (19 words and 5 roots once Chapter 2 is done; `bab` has no root and stays off the sky).
  - **Desktop (sky 65% | plates 35%)**: each root is a cluster with its gold chip in the middle and its charted words as gold magnitude stars on a ring (a word grows brighter from 1★ to 3★). Labels are plain ink at rest. A pure layout (`src/components/atlas/atlasLayout.ts`) keeps every label above or below its star and pushes clusters apart until nothing touches, the docked card's corner stays clear and four faint uncharted rings sit at the far right. The chart grows taller rather than overlap.
  - **Pattern lens** (a floating glass pill: All words | Action | Person | Place | Result, the Codex station names): non-matching stars dim to 0.2, matching labels take their role colors, emerald arcs draw in once between the words that share the pattern, and the key appears at the top right ("● Root ● Pattern", or "● Root" alone for the Action lens, whose plain verbs have no pattern letters). Tool and plain-noun words (`miftah`, `kitab`) show under All words only.
  - **Tapping a star** plays its own clip (tap-to-play only, through `useTapAudio`), sends two gold rings out once and docks a glass word card at the bottom left with its letters in role colors, transliteration, meaning, a replay button with the equalizer and "Open in Root Codex →" (`/roots?root=…`). Esc closes it.
  - **Plates rail**: "Observatory plates · N of 8 earned", the All | Earned | In progress filter and a 2-column grid. Earned plates are token-only metal (obsidian and gold in dark, alabaster and gold in light) with a concentric astrolabe emblem each (`PlateEmblem`: rings, ticks, dots, arcs; no sparkles, polygon stars or archways), a ±7° pointer tilt and a gold diagonal sheen that follows it (mouse only). In-progress plates are matte wells with a dim emblem, their progress line (e.g. "4 of 5 roots · next in 2-4", "Opens in 2-P") and a progress bar. All 8 fit at 1440×900.
  - **Plate-to-sky spotlight**: a plate gets a gold ring and lights the words that earned it (or already count toward it). Pattern plates join them with emerald arcs, root plates with gold spokes from the chip and story plates with a quiet gold chain. A glass banner reads "Showing: Chapter 1 Eclipse · Clear". A lens and a spotlight clear each other.
  - **The eight plates**:
    - First Light: a first rooted word.
    - Root Awakened: the first root family fully charted (its letters show).
    - Spaces & Places: the place pattern on 2 roots.
    - Chapter 1 Eclipse: `L1-P` finished.
    - Fixed Star: a root's best tier reaches 3★ (its letters and 3★ show).
    - The Person Pattern: the person pattern on all 5 roots.
    - Courtyard Reader: `L2-P` finished.
    - Unassisted Eye: a story's first read with the Root lens never on. This is new saved state, `unassistedStoryIds`, set by `completeLesson` (never on a replay) and normalized to completed stories by `storage.ts`.
  - **Phone (390×844)**: the 3-tab header, then a Sky | Plates switcher. Sky is a tall stacked atlas with clusters alternating sides, a horizontally scrolling lens bar fixed at the bottom and the word card as a sheet just above it. Plates is a 2-column gallery; a plate opens a raised inspection sheet (touch tilt, one shimmer as it opens, Esc or the scrim closes it) with "Spotlight in the sky →", which switches to the sky with that plate lit.
  - **Header**: while the 2× pill runs on a phone, the crescent mark steps aside, tab padding drops to 8px and the pill drops its bolt, so the three tabs and the pill fit. Nothing changes otherwise.
  - Copy is `ATLAS_UI` and `PLATE_NAMES` (Title Case titles), linted by the validator. Under reduced motion there is no tilt, sheen, ripple, arc drawing or sheet spring (opacity only).
- [x] `S12-15` Checks: validate 0 / 0 (685 copy lines); unit tests 42 / 132 / 20 / 22, plus the new `npx tsx scripts/test-atlas.ts` (11: plates in the brief's scenario and the full path, Fixed Star tiers, the Unassisted Eye signal including replay and lens cases, storage normalization, no overlaps and no card-corner intrusions in the desktop sky at 880×750, 820×640 and 700×600 and the phone sky at six progress stages, arc counts); tsc; eslint (`src`, `scripts`, `next.config.ts`); build. Atlas audit on the production build: dark + light, 1440×900 and 390×844, normal and reduced motion, the brief's scenario (through `L2-3`, ʿ-l-m at 3★: 5 of 8 earned) and the full path (8 of 8), plus the gate. It covers:
  - the tabs;
  - label, chip, star, card, lens, banner and key overlaps measured from the DOM;
  - horizontal overflow, the sky never scrolling and the rail fitting at 1440×900;
  - lens arcs and dimming, the keys, a star tap requesting `/audio/katib.mp3`, the card and its Codex link, Esc;
  - spotlight banner, ring, chain and spokes, Clear, the filters;
  - tilt on, and off under reduced motion;
  - phone lens bar, card sheet, gallery columns, the inspection sheet and Spotlight in the sky.

  0 problems. Also 0 problems on the transitions audit, `crawl-mastery` and the phone header with a live 2× pill on `/`, `/roots` and `/atlas`.
- [x] `S12-16` The Atlas redesigned as an open-sky star chart (owner brief, with its strict connection grammar):
  - **Open sky.** No panel around the sky. The Atlas has its own fixed `GalaxyBackdrop` over the global `SkyLayer`: a luminance band from lower left to upper right (dark: sapphire `rgba(36,62,120,0.18)` with a gold core `rgba(240,185,82,0.055)`; light: `rgba(168,110,10,0.045)`), 70 deterministic stars in three sizes (the 8 brightest haloed, breathing on 4.5–10 s cycles), and two hairline coordinate arcs turning once every 160 s. All of it is static under reduced motion. Tokens: `--galaxy-band`, `--galaxy-dust`, `--galaxy-ring-o`, `--galaxy-star-k`.
  - **Root systems** (`atlasLayout.ts`, pure). Each root is a radiant gold core (r6.5, an r22 halo, a fine horizontal glint) inside a hairline orbit open at the bottom, with its letters (`ك · ت · ب`) and core meaning written beneath it, no box. Its words sit on the orbit's upper arc as r3.8 stars with an r11 glow, labeled at 22px (21px on phones) straight out along their radius, so a word's tapered gold filament to its own core never crosses a label. Systems start on sweeping curves and are pushed apart part by part until nothing touches. The banner (top left), the key (top right), the lens pill (bottom center) and the word card's corner (bottom left) stay clear. A chart too short for that grows taller rather than overlap. Faint clumps of uncharted star dust stand for words still to come. Phones stack the systems as a vertical spiral arm.
  - **Connection grammar.** Gold filaments only join a word to its own root; there are never word-to-word gold chains or a spine between cores. Emerald arcs only join words that share a pattern, and only while a Pattern lens or a pattern plate is on. They draw in over 420 ms with a travelling glint, and are routed (bows, then a smooth waypoint detour) so they never enter a root core or root label.
  - **Lens.** Words that don't match recede to 0.28 opacity, matching words get emerald halos and role-colored labels, and the key fades in at top right.
  - **Spotlights.** Chapter, root and mastery plates (First Light, Root Awakened, Chapter 1 Eclipse, Fixed Star) light their roots' cores and their own filaments, adding no lines. Pattern plates (Spaces & Places, The Person Pattern) light their words and draw emerald arcs. Story plates (Courtyard Reader, Unassisted Eye) ring the story's words in gold, each keeping its filament. A spotlit plate's medallion lights up, and a "Showing: … · Clear" pill sits top left.
  - **Plates.** Two-column tiles, each with a centered 56px circular medallion (its own emblem). There are no progress bars: a gold hairline arc around the medallion is full when earned, partial over a dim ring in progress, and just the dim ring at zero. Text is the title plus one status line (gold "Earned", root letters for Root Awakened / Fixed Star, or the progress line). Earned tiles are obsidian-to-gold (alabaster-and-gold in light) with the ±6° tilt and sheen. The rail scrolls behind a thin, near-invisible scrollbar (`.thin-scroll`). Grid rows keep their content height, so a two-line status is never clipped. The phone sheet's eyebrow now reads "Observatory plates", so "Earned" isn't said twice, and an in-progress plate whose status already is its description doesn't repeat it.
- [x] `S12-17` Checks:
  - validate 0 / 0; unit tests 42 / 132 / 20 / 22; `test-atlas.ts` rewritten for the new layout (13). Its layout tests cover, at the measured 1440×900 and 1280×800 chart sizes, 700×600 and the phone, across all nine progress stages: no label, star or core touching; nothing under the overlays; the 1440 sky never growing; filaments crossing no label; and every lens's arcs (n − 1 for n words) never entering a root core or label, densely sampled.
  - tsc, eslint, build.
  - Audit on the production build: dark + light at 1440×900, 1280×800 and 390×844, normal and reduced motion, the brief's scenario and the full path. It checks that nothing between the sky and the page draws a border, fill, shadow or blur; label / star / core overlaps from the DOM; filaments and arcs sampled in screen space against every label; galaxy star count and animation (off under reduced motion); the thin scrollbar; lens arcs, receding, the key; a star tap requesting audio; the card docking bottom left; each plate type's spotlight by the grammar; medallions centered with at most one arc and no bars; tilt; the phone lens bar, sheets and Spotlight in the sky.
  - 0 problems.
- [x] `S12-18` The Atlas and the Observatory Plates removed completely (owner's call; S12-14 to S12-17 are history). The header is back to two tabs, Journey · Root Codex, and `/atlas` is a 404. Removed:
  - the route, `src/components/atlas/` and `src/engine/plates.ts`;
  - `ATLAS_UI` / `PLATE_NAMES` and their validator checks;
  - `TAB_MILESTONE.atlas`;
  - the saved field `unassistedStoryIds`. `normalizeState` drops it from old saves, so nothing crashes;
  - the galaxy tokens and Atlas-only CSS (`.sky-ripple`, `.galaxy-*`, `.bridge-glint`, `.thin-scroll`, `.no-scrollbar`);
  - the phone header tweaks made for a third tab;
  - `scripts/test-atlas.ts`, and the CLAUDE.md galaxy exception and Atlas test line.

  Checks: validate 0 / 0; unit tests 42 / 132 / 20 / 22; tsc; eslint; build. Playwright, dark + light at 1440×900 and 390×844: two tabs, the active pill moves Journey → Root Codex → Journey, no overflow, `/atlas` returns 404, and there are no console or hydration errors beyond the browser's own 404 resource line.

## Sprint 13: Chapter 3 (`L3-1` to `L3-P`), four new roots & the Chapter 3 path (SPEC §12U)
- [x] `S13-1` Content: 5 letters (`dal`, `sin`, `ta_marbuta`, `jim`, `kha`), 4 roots (`drs`, `jls`, `dkhl`, `khrj`), 16 words, the glue word `مَعَ` and `مِنْ` / `مِنَ` (moved from the stale `L2-4` to `L3-5`, which teaches it; `مِنَ` gets its own clip `glue_mina` through `variantClips` and `{glue:min:1}`). Seven glossary terms (`{dal}`, `{sin}`, `{tamarbuta}`, `{jim}`, `{kha}`, `{maa}`, `{min}`). SPEC §6, §7A–D and §12U, and the CLAUDE.md counts, updated.
- [x] `S13-2` Six manifests: `L3-1` The Study Root, `L3-2` The Quiet Ending, `L3-3` The Gathering Hall, `L3-4` Inside the Door, `L3-5` Out Through the Exit (12 / 12 / 12 / 12 / 11 beats) and `L3-P` Morning at the Library (framing, four sentences each with a light story check, the victory read, a 13-row four-family stack). `وَ دَرَسَ` shows as one tile, `وَدَرَسَ`, with its own clip `wa_darasa`. No Chapter 1–2 manifest changed.
- [x] `S13-3` Zero untaught glyphs: every Chapter 3 lesson shows only letters taught by then (a new `test-sprint2-lessons.ts` test walks each compiled lesson, its copy, glossary popovers and story). `هٰذَا` is not used, `خ` first shows in `L3-4`, and `دَرَسَ` / `دَرْس` are never options together (the same letters without harakat).
- [x] `S13-4` No spoilers in older families: `rootHomeWords()` is a root's family from the chapter where it first grows. Root popovers outside a lesson list only that family; the Codex shows `مَكْتَبَة` / `كَاتِبَة` (`ktb`) and `عَالِمَة` (`alm`) under "Also in this family" only once they are unlocked (or in Dev Mode), and its four slots always hold the home family; `completedRootFamilyCount` counts home families, so `L3-2` never un-completes `ktb`.
- [x] `S13-5` Root Codex: a Chapter 3 section (`CODEX_CHAPTERS`), the empty Result slot as a well reading "Unlocks in a later lesson", `unit` words labeled Person and `ward` words Result, search over English, Latin codes and Arabic letters, hub letters on the real `letter_*` clips. `wordTransliteration` drops `ة` after a fatha (`madrasa`, never `madrasaa`).
- [x] `S13-6` Journey: Chapter 3 replaces the placeholder (the path is generic over chapters): "X of 15 lessons finished", Chapters 1 and 2 fold into gold clusters, the teaser reads "Opens after Chapter 2" while Chapter 2 is the current one and "Chapter 4 · Still being written" from Chapter 3 on. To keep Chapter 3 on one screen: a finished chapter's cluster shows only the roots that chapter grew (Chapter 2: three chips on one row, no longer the Chapter 1 roots its story reviews) at 340px, so Chapter 1's sits beside the readout at 1280px; the deck's Root mastery rows turn single-line past six roots, and on a desktop the deck is capped at the screen height (a longer list scrolls inside it). Dev QA drawer: "Jump to Chapter 3 (L3-3)" and "Jump to L3-P Capstone" (`buildLessonFixture`).
- [x] `S13-7` Audio: 46 new clips generated without `--force` (5 letters, `glue_maa`, `glue_mina`, 16 words, 16 phrases, 6 `al_*` forms, `wa_darasa`); no existing clip changed, `AUDIO_VERSION` stays `10`.
- [x] `S13-8` Checks: validate 0 / 0; unit tests 42 / 139 / 20 / 22; tsc; eslint; build.
  - Crawls on the production build: `L1-P`, `L2-P` (its one flagged clip is `hafiz`, QA-48), `L3-1` to `L3-5` and `L3-P` report 0 problems; `L3-1`, `L3-2` and `L3-P` again in the light theme, 0 problems. `crawl-mastery.ts`: 0 problems.
  - Playwright audit, dark + light at 1440×900, 1280×800 and 390×844, 0 problems. It covers the Journey in five states (Chapter 1, Chapter 2, `L3-3` next, `L3-P` next, all done): the readout, the teaser, six Chapter 3 nodes and two clusters, no chart overlaps, every drawer alone and together. It covers the `L3-P` ignition, and the Codex: the Chapter 3 section, the `د-ر-س` Result well and "Thing · A lesson", `ك-ت-ب` / `ع-ل-م` with and without the `L3-2` words, search by English, Latin code and Arabic letter, and a hub letter playing `letter_dal`. It also covers `L3-1`, `L3-2` and `L3-P` step by step (dock inside 100dvh), with `L3-P`'s joined `وَدَرَسَ` tile, the key only with the Root lens on and a right-answer popover. No console errors, hydration warnings or horizontal overflow.
  - `git diff --stat`: no Chapter 1–2 manifest, existing clip, `/battle` or `vaultSim.ts` changed.
- [x] `S13-9` Chapter 3 polish (QA-55, QA-56, QA-59): `دَاخِل` / `خَارِج` keep the Person label and read "Entering / inside" / "Leaving / outside" (`جَالِس` stays "Seated"; lexicon, SPEC §7B, the `L3-4` / `L3-5` / `L3-P` stacks). `L3-4` Beat 6 explains it after Check: "Arabic uses the same person {pattern} here—'the one entering' is also how you say 'inside'." `L3-4` Beat 2 gets the `حَال` / `خَال` "Hear the difference" strip (`EAR_CONTRASTS.kha`, `contrast_hal` / `contrast_khal`, generated without `--force`), and `{kha}`'s glossary example is now `خَال` (uncle), never `دَخَلَ`.
- [x] `S13-10` The Journey fits 1280×800: a `lg-short` variant (lg width, at most 820px tall) tightens the stage's gaps, the finished-chapter clusters and the focal card (padding, gaps, letter chips and root box at 48px, the button at 44px), so every state, fresh to all done, has no page scroll (at least 13px to spare). 1440×900 and 390×844 are unchanged: the stage, card and deck geometry of all 16 states matched before and after.
- [x] `S13-11` Checks: validate 0 / 0 (145 clips); unit tests 42 / 139 / 20 / 22; tsc; eslint; build. `npm run crawl -- L3-4` on the production build, dark and light: 0 problems. The Playwright fit check (16 Journey states × 1280×800, 1440×900, 390×844 × dark and light, 96 pages): `scrollHeight` is 800 at 1280×800 in every state, with no horizontal overflow, no label / focal card overlap and no console errors. No Chapter 1–2 manifest, existing clip (checksums unchanged), `/battle` or `vaultSim.ts` changed.

## QA & Bug Queue
- [x] (fixed in S13-10 with QA-59) At 1280×800 the Journey stage grew rather than overlap in two states: a brand-new learner (42px of page scroll, from the tall first-word card) and `L2-1` up next (about 12px). Both now fit with no page scroll; both already fit at 1440×900.
- [ ] `tsconfig.json` includes `**/*.ts`, so a local git-ignored `tmp/*.ts` scratch script (e.g. `tmp/ui-audit-walk.ts`) can fail `npm run build` on this machine. Consider adding `"tmp"` to `exclude`.
- [ ] On a phone the post-lesson ignition plays where its node sits on the chapter arc, which can be below the fold (e.g. `L2-P`, since the page loads scrolled to the top). Consider scrolling the ignited node into view on arrival.
- [x] `QA-01` (verified in S2-06: automated clip checks pass on WordTiles, phrases, morph stage and option tiles in both fonts at both viewports) Confirm zero harakat clipping in `Amiri` and `Noto Naskh Arabic` across all ceramic tiles. Home chips, seal words, root rows, and the Tier 3 label pass automated clip checks in S1-06. `WordTile` still has no rendering surface until S2-03.
- [x] `QA-02` (fixed in Sprint 1: `AppShell` now feeds the store milestone) `NavShell` got `SHELL_PREVIEW_MILESTONE = 4` from `src/app/layout.tsx`, so all 4 tabs show. Replace with the store-derived milestone in S1-04/S1-05 (M0 = Home + Learn only).
- [ ] `QA-03` `CeramicButton`/`WordTile` author `border-[1.5px]`, but headless Chromium reports a computed `1px` (at 1x and 2x). Eyeball on a real high-DPI device.
- [x] `QA-04` (rendered in S2-03/S2-06. Fixed one bug: the absolutely positioned badge row let a long role label such as "Place (Row Buff)" wrap over the word; badges now sit in normal flow) `WordTile` (1★ root highlight / 2★ / 3★ + required context phrase) type-checks but has not been rendered yet. The lexicon landed in S1-02, but no screen renders `WordTile` until S2-03. Verify visually then.
- [x] `QA-05` (wired in S2-04) Home CTAs for features not built yet are rendered disabled: `Already read Arabic? 60s Skip` (Placement Gate, S2-04) and `Start Review` (Quick Review modal, S2-04). Wire them up in Sprint 2.
- [x] `QA-06` (signed off 2026-11-28; two items revised by the S3 grading refinement, noted inline) Product decisions made in Sprint 1:
  - Quick Review queue takes due cards only, capped at 8, with no top-up to 6.
  - ~~A clean review = correct with 0 hints/replays.~~ Revised: clean = 0 hints and ≤ 1 audio replay.
  - ~~Hints 1–2 under 6s grade as Good.~~ Revised: 1 hint ≤ 6000ms → Good; 2+ hints at any latency → Hard.
  - Stage Ink pays on first clear only.
  - L1-1 auto-deploys `katib` + `maktab` when the board is empty.
  - ~~Cousin foil sets use `maktub`/`malum`/`malam` with same-pattern impostors.~~ Replaced: anchor-based sets with look-alike impostors (SPEC §7C table).
  - FSRS runs with short-term learning steps off.
- [x] `QA-07` (signed off 2026-11-28) Product decisions made in Sprint 2:
  - A lesson's FSRS grade per word comes from its first Deploy & Bloom blind-audio attempt; the gentle retry never changes the grade.
  - Missed graded items are re-queued once, at the end of the lesson or review.
  - Passage phrase taps (`L1-P`, `L2-P`) don't log FSRS reviews (they would review cards early). Taps use `phraseTapWordIds`: `bab`, `katib` / `miftah`, `maftuh`, `mahfuz`.
  - `sound_dot_match` letter mode uses the SPEC §5 family `ب ت ث` (added verbatim as `DOT_FAMILIES`). `L2-3` uses word mode (hear a word, pick it from same-role look-alikes) because no vetted dot-sibling exists for `ظ`.
  - Beat 3 adds one Deduce item in lessons without a duel or cousin check (`L1-4`, `L2-3`, `L2-4`). Root Spotter uses the next boss's seal word (`maftuh` in `L1-4`, `malum` in `L2-2`).
  - Quick Review items by tier: 1★ blind audio pick, 2★ partial-vowel phrase fill (counts toward 3★), 3★ unvoweled phrase fill.
  - Placement taps answer immediately (no Check step) so 5 items fit in 60s; time-out scores the taps made so far.
- [x] `QA-09` (signed off 2026-11-28) Sprint 2 decisions that were made but not logged in QA-07:
  - `/api/tts` voices only manifest keys (never free text) and answers `204` when no key is set, so the client falls through quietly.
  - `public/audio/index.json` lists the generated clips; the runtime only requests MP3s on that list, so missing files never 404.
  - `WordTile` (a locked primitive) gained an optional `showGloss` prop for audio-first checks, and its badge row moved into normal flow.
  - The `L1-1` arc runs phrase fills on 2 of its 5 words (`katib`, `kitab`) to stay inside 5–8 min; blind audio still covers all 5.
  - Phrase-fill foils are verbatim target tokens from other vetted phrases in the same star form, preferring the same `الـ` status.
  - The *nuqat* pulse colors existing dotted letters gold (a `DOTTED_LETTERS` character class, like `NON_CONNECTORS`); no glyph paths.
- [x] `QA-08` (resolved in S4-03: 57 clips generated, live `/api/tts` and the `speechSynthesis` fallback verified) Audio is only verified up to the fallback path: `/audio/index.json` is empty and `/api/tts` answers `204` without a key, so headless runs fall through to `speechSynthesis`. Add `ELEVENLABS_API_KEY` / `ELEVENLABS_VOICE_ID` to `.env.local`, then check `/api/tts` and `generate-audio.ts` against the real API in S4-03.
- [x] `QA-10` (signed off 2026-11-28; the two combat rules are synced into SPEC §6) Combat and Root Garden decisions made in Sprint 3:
  - Family Bonus on a host: a Unit gets the better of its own root's bonus and its Tool's root bonus (no stacking); Resonance applies if either family has 3+ tiles.
  - Star × Level scale Unit HP, ATK, heal and the Ward shield amount. Tool, Place and Exposed percentages stay flat.
  - Tick order: wards, then player units by slot, then enemies by slot. Damage rounds to whole numbers (min 1). No win by tick 80 = defeat.
  - The Family Bonus is off at M1 (it's an M2 feature), so the guided `1-1` fight uses raw stats.
  - A failed Seal crack goes straight to a sealed fight (no retry inside the modal); "Fight it sealed" is also offered.
  - Bench taps auto-place: Units go to the selected empty slot or the first empty one; Places fill Front, then Back; Tools go on the selected Unit or the first one without a Tool; tapping a deployed tile benches it.
  - The stage picker lists only unlocked stages. Each battle's seed is the stage id + time, so the engine stays deterministic per seed.
  - The locked-word inspector shows the vetted word faded, plus its English and free lesson.
- [ ] `QA-11` Listen through the 57 generated clips on a real device (word stress, the final sukun on isolated nouns, `ح`/`ه` and `ع`/`ا` duel syllables, passage pacing). Headless QA confirms the files exist and play, not how they sound.
  - S5-02 re-voiced `bab`, `kitab`, `katib`, `maktab`, `maktub` (period ending, new voice settings). Check first that the final `ب` no longer drags. The other 52 clips still use the old voice settings; re-voice them with `--force` if the new delivery sounds better.
- [x] `QA-12` (resolved 2026-11-28: the repo now lives at `~/dev/Badra`, outside the synced Documents folder) Dev hygiene: the repo lived under `~/Documents`, and a sync service (likely iCloud "Desktop & Documents") created `* 2` conflict copies inside `.next/`, which broke `tsc`. Deleting `.next` fixed it.

- [ ] `QA-13` (awaiting sign-off) Design decisions made building `v0.1.5`, where SPEC §10 left the detail open:
  - **Forge rule:** 1–3 tiles per Forge. A Meaning or Whisper Lock hits when the target is included and every extra tile shares its root. A Root Chain Lock hits with 2+ tiles all from its root (1 if the hand has no pair). Anything else is a miss and scores 0 ("burns the Forge").
  - **Glaze:** a Forge scores at the streak value from before it. A hit then climbs one step, and a 2+ same-root chain climbs one more (max ×2.5). Two glaze-guard Wards don't stack.
  - **Numbers:** hidden Lock multiplier ×2 everywhere. Tile base Power 30 for Foundational words, 40 for derived. Star 1.0 / 1.45 / 2.0; level +8% (derived words only). Targets 300 / 380 / 400 / 450 / 500 / 520 / 530 / 550 / 580 / 600, set by simulation. Hand size 5.
  - **Locks per Vault:** 1-1 Meaning, 1-2 Whisper, 1-3 Root Chain, 1-4 Meaning, 1-5 Whisper (boss), 2-1 Root Chain, 2-2 Whisper, 2-3 Meaning, 2-4 Root Chain, 2-5 Meaning (boss). A new Lock is drawn each Forge from the current hand, so it's always answerable.
  - **Boss Lock:** kept the v0.1 seal words (`مَفْتُوح` / `مَعْلُوم`) and the 60% reduction, now as ×0.4 on Forge scores. It breaks by spotting the root, by a `مِفْتَاح` charm (`fth` only), or by a hit containing a counter-root tile. The `+30` lock-breaker bonus is added straight to the score.
  - **Redraw:** swaps the selected tiles, or the whole hand if none are selected, and always draws a fresh Lock, so it can't hint at the old answer.
  - **Hand and charms:** the hand is every unlocked word, including Foundational words (`bab` must be playable for `مِفْتَاح`'s ×1.5), minus slotted charms. `L1-1` auto-slots `مَكْتَب`; Placement auto-slots `مَكْتَب` + `مَكْتُوب` (the old Unit slot has no Vault equivalent).
  - **Markers and reveals:** hand tiles show the root letters as a small marker, as §10C.1 asks. That makes Root Chain Locks a visual match; Meaning and Whisper Locks still need reading. English appears only after a Forge commits.
  - **Removed:** the Family Bonus milestone feature (no Vault equivalent). M2 now unlocks Ward charms, the Workbench Strip, Idle Ink and Roots.
  - **Labels:** tier-1 labels are now `Doer` / `Tool (Charm)` / `Place (Charm)` / `State (Ward Charm)` (SPEC §4).
  - **Dot families:** the `ح` (`ح ج خ`) and `ع` (`ع غ`) families and the dotless base `ٮ` come from §10A's "`ٮ` or `ح`/`ع` family". `ج خ غ ث` appear only as family siblings, never as answers. Dot-Placers are added to `L1-3` and `L2-1`. `L2-3` reviews the `ح` family because `ظ` has no vetted sibling.
  - **Letter Hinge:** `L1-2` now uses it for `و`. `ر` never has a following letter in the vetted words, so its joining rule is taught by card only.
  - **Teach cards:** the letter, vowel and dot notes are plain-English copy written for this (in `LETTER_NOTES` and `TeachBeat.tsx`). The Word Builder shows a muted target word as a guide. A build counts as correct only with zero bounces; FSRS grades still come only from blind audio.
  - **Lesson foils:** blind-audio and phrase foils now prefer words already learned.
  - **Saves:** `schemaVersion` bumped to 2 with a v1 migration. A v1 board's Places, Ward and Tools become charms; Units are dropped.

- [ ] `QA-14` (awaiting sign-off) Decisions made in the `v0.1.5` stabilization pass:
  - `L1-1` split into 3 nodes; each pays +25 Ink (the path now pays 350 lesson Ink, was 300). M1 = `L1-1c` done.
  - Early Vaults have **no** Redraw (the brief said "2 Forges" for `1-1`–`1-3` and "3 Forges + 1 Redraw" from `1-4`).
  - With 2 Forges, forging only the target tile can't crack Vault 1-1 (420): chaining same-root tiles is required (a careful chaining reader cracks ≥ 90%). Kept to hold random clicking ≤ 25%; a chaining tip appears in `1-1`–`1-3`.
  - Meaning Lock roles: verb → Action, noun / tool → Object, place → Place, ward → State, `فَاعِل` → Person. The vetted English gloss follows unchanged ("State: Open / Unlocked").
  - Mastery Test is available from M2 (where the Roots tab opens), not M4; passing a 2★ test triggers M4 like any first 2★ promotion.
  - Passage meanings for `L2-P` sentences 2–3 were composed from vetted glosses ("The opener opened the door, and the book is open." / "The scholar is at the landmark, and the book is protected."). Please check the wording.
  - Passage words with `الـ` got their own ElevenLabs clips (sent verbatim from the passage); letter clips send the bare vetted letter.
  - New engine letter-class constants (`ALIF`, `LAM`, `SHADDA`) for article detection, like `NON_CONNECTORS`.
- [ ] `QA-15` Real-device checks still needed: listen to the 5 re-voiced final-`ب` clips and the 27 new clips (do the bare letters say the letter name or its sound?); iOS Safari: cursive joins with highlighted root letters, ZWJ Start / Middle / End strips (Scheherazade New since v0.1.7), first-tap audio unlock, safe-area padding on a notched phone.

- [x] `QA-16` (signed off by the product owner 2026-11-29) Isolated-letter clips send a vetted syllable, not the bare letter: `بَ تَ كَ مَ وَ فَ حَ عَ لَ ظَ نَ رَ هَ` (letter + fatha) and `آ` for alif (already vetted in Duel 2). Reason: a bare letter made ElevenLabs guess a vowel that came out too deep / back. Still listen on a device (`QA-15`).

- [x] `QA-17` (fixed in S8) Bugs found by the S8 browser run: (1) a stale `next.config.ts` redirect sent `/learn/L1-1` to `/learn/L1-1a` (now a 404); replaced with legacy redirects. (2) Next keeps a visited route's state, so `LessonRoute` kept its first open / redirect decision; it now re-decides each time the route is shown.
- [ ] `QA-18` ~~Install ffmpeg~~ (done in S9 via `ffmpeg-static`; the five carrier clips are sliced). Chapter 2 word clips (their `ttsOverride` lost the sukun / period too) and passage / phrase clips are still on the old model; re-voice with `--force` after listening to Chapter 1.
- [ ] `QA-19` (awaiting sign-off) v0.1.7 decisions: guided Chapter 1 lessons don't auto-insert Micro-Teach cards (story cards teach instead, and the test still fails on any untaught concept); FSRS grades in `L1-1`–`L1-3` come from the payoff run first, then blind audio; inline Arabic in copy is 1.35em, which makes line spacing slightly uneven in long copy paragraphs.
- [ ] `QA-20` (awaiting sign-off) v0.1.8 decisions: Chapter 1 copy is no longer the verbatim brief text — it is shorter template / manifest copy checked by `npm run validate`; the i-pair card sits in `L1-2` before the `فِي` phrase (the first `فِي`); `L2-P` gained a comprehension step between its phrase fills so no 3 phrase fills run in a row; the ear guess on `مَكْتُوب` is ungraded and never re-queued. Listen to the new syllable clips (`syl_taa`, `syl_tu`, `syl_tuu`, `syl_ki`, `letter_ya`) on a device (`QA-15`).
- [x] `QA-21` (fixed in S9-11) Dot-placing steps play the word, not the letter: `DotPlacer.tsx:62` uses `wordAudioKey(step.wordId)`, so in `L1-1` “Place the dots to make ب (“b”)” plays `bab` and the `ت` step plays `kataba` (their manifest `wordId`s). The letter clips themselves are correct. Fix (UI, out of scope for the audio-only pass): play `letterAudioKey(step.letter)` for the prompt, keeping the word clip only if you want the word heard after a correct answer.
- [ ] `QA-22` (awaiting sign-off) S9-12 decisions: (1) the i-pair card (`ـِ` / `ي` / `ـِي`) left `L1-2` and is not shown in any lesson until the `L1-P` pass adds it; (2) the u card's combined part reads "Combined" + "Stretches 'u' into a long 'ū'." (the brief's "Combined: stretches…" split like the a-card, capitalized, with a period); (3) the alif line has no final period, as written in the brief; (4) the Analogy Mirror shows كَتَبَ, the ا to place and the gap row (not a ـَاـ slot glyph), and plays كَاتِب on a right Check.
- [ ] `QA-23` (awaiting sign-off) S9-13 decisions:
  1. The glossary examples and clips (SPEC §12I table). `root` has no speaker, because no clip says all three words.
  2. The brief's tatweel joined shapes render as ZWJ-joined letters, with no tatweel.
  3. A pattern explanation given with a prompt shows as an intro plate above the exercise.
  4. Keyboard: Tab from a focused term leaves it (the card closes on blur), so the speaker inside the card can't be reached by keyboard. Possible fix: move focus into the card on Enter.
- [ ] `QA-24` (awaiting sign-off) S9-14 decisions:
  1. "Hear the whole phrase" now plays the word clips in sequence (a 250 ms gap), not the single phrase MP3.
  2. The pattern word card under each pattern explanation shows the finished word (كَاتِب, مَكْتَب, مَكْتُوب), with its pattern letters colored. It sits above the exercise, so it also previews the answer.
  3. The `مَـ` of مَكْتَب / مَكْتُوب is a `pattern` letter, not a `prefix`. `prefix` is only `الـ`, so `مَـ` and `و` share one accent color.
  4. The deduction comes after the gold word family (beat 13). Its choices are English copy in the order given, so "Opened" is always first.
  5. The letter-entry speaker plays the letter clip, not the example word (as the brief's `audioKey`s say).
  6. At 390 px the three phrase words wrap onto two rows (reading order holds).

- [ ] `QA-25` (awaiting sign-off) S9-15 decisions:
  1. Root letters are gold everywhere and pattern letters green everywhere. Before, word tiles, the morph and the root spotter showed roots in green.
  2. Word popovers use a new opt-in token, `{wordref:id}`. `{word:id}` stays plain Arabic, because the locked L1-1 / L1-2 manifests use it on drill targets (for example the L1-2 root spotter on `{word:maktub}`).
  3. The kasra in فَاتِح (and every haraka) takes its letter's color: a cluster is never split, for Safari's cursive joins. The brief asked for the kasra in the pattern color.
  4. L1-3 beat 8's single copy paragraph is shown as an intro plate (the explanation and the colored مِفْتَاح) above the instruction "Tap the letters from right to left to spell مِفْتَاح." The words are verbatim, split at the sentence break.
  5. The preview (beat 1) shows each word's English meaning on its tile (as in L1-2), so "Opener" is visible before the beat 5 deduction.
  6. The `L1-3-ktb` cousin set is no longer used by any lesson. It stays in the data.
  7. In headless WebKit the existing silent iOS unlock clip (`audio.ts`) is retried on every tap. It makes no sound. Check unlock on a real iPhone.

- [ ] `QA-26` (awaiting sign-off) S9-16 decisions:
  1. The kasra (ـِ) in كَاتِب can't be colored on its own: a cluster is never split (Safari joins). Beat 2 colors the ا green and the ت (with its kasra) gold.
  2. The new copy writes `{root:k-t-b}` / `{root:f-t-h}`. The tokens use the vetted root ids, `{root:ktb}` / `{root:fth}`, and render the same letters.
  3. Popovers in the new copy: كَتَبَ (L1-2 beat 2) and مَكْتُوب (beat 13 deduction, a compare word) are `{wordref:id}`. Every drill target stays plain, so كَاتِب, مَكْتَب, مَكْتُوب (beat 7) and مِفْتَاح have no popover.
  4. Removing glosses leaves some lines with no English meaning beside the word (for example L1-3 beat 6, "…into فَاتِح."). The preview tiles and the word cards carry it.
  5. A root popover's word row follows the Teacher's bookkeeping, so the preview tiles count as "taught". At L1-2 beat 5 the ك-ت-ب row shows كَتَبَ, كِتَاب, كَاتِب and مَكْتُوب. It never shows the step's own word.
  6. Core meaning shows the vetted `core` as written ("write", "open"), not "writing".
  7. Replay commits nothing, so a replay is no longer a Mastery Check and pays no replay Ink (`LESSON_REPLAY_INK` is unused while parked). The engine rule is unchanged.
  8. Not changed (guarded): the Chapter 2 summary "a Ward that protects your Glaze Streak" (`mvpCurriculum.ts`, L2-3, shown on `/learn`), and the shared templates that still write "Arabic (english)" for L1-P / Chapter 2 compiled steps (`word_build`, `letter_spot`, `analogy_mirror`, `preview_root`). The gloss check covers manifest copy only. The "Roots" tab and `/roots` page keep their names.
  9. `LessonRoute` bumps its key in a layout effect, which has a scoped `eslint-disable` (`react-hooks/set-state-in-effect`). A microtask would let one stale frame paint.
- [ ] `QA-27` (awaiting sign-off) S9-17 decisions:
  1. The sukun line's "كْ" is written `{cluster:maktab:1}`, so it shows the joined shape it has inside مَكْتَب (كْـ). The callout plate next to it shows the plain كْ with the sukun mark.
  2. In a replay, an exercise's own Check / Continue and the review's Next / Finish both sit in the footer (Back · primary · Next). On a teach card, Continue and Next do the same thing.
  3. All feedback lines except the owner's existing ones were written for this pass (plain English, Arabic as tokens): 26 graded or guess steps across L1-1 to L1-3. Please read them in the manifests. A short line (three words or fewer) replaces "That's it." as the headline; a longer one sits under it.
  4. Mechanical vs. conceptual: the brief's lists, plus the Analogy Mirror gap as mechanical. Root spotters get a wrong-answer hint and keep their reveal as the explanation, with no extra right-answer line.
  5. The spoiler rule now covers lines shown before Check only. So feedback after Check may name the answer as a popover, and an analogy or letter-spot word is always a popover.
  6. `{al}` has no speaker: there is no clip of الـ on its own. `{fi}` plays the existing فِي glue clip.
  7. The "Pattern: Already done" tag is the brief's label for `مَفْعُول` (the vetted category stays "State").
- [ ] `QA-28` (awaiting sign-off) S9-18 decisions:
  1. The `hatha` glossary clip is `glue_hatha`: no clip is named `hatha`. It is the existing هٰذَا glue clip.
  2. Reading checks (beat 4 and beats 6–9) are ungraded, like the ear guess: a wrong answer shows the hint, and the step is never re-queued or scheduled. Four graded checks in a row would break the pacing cap (two of one kind). The two listening picks and the payoff are graded.
  3. Beat 12 rows are aligned by pattern (كَتَبَ, كَاتِب, مَكْتُوب, مَكْتَب, كِتَاب next to فَتَحَ, فَاتِح, مَفْتُوح, مِفْتَاح), not in the brief's listed order, so each person / state / place-tool word sits beside its partner.
  4. "مَـ" in the beat 7 and 8 hints is `{cluster:maftuh:0}` / `{cluster:maktab:0}`: the joined first letter of that word.
  5. The الـ tile in the wrap-up is a flat plate with no sound: there is no clip of الـ on its own.
  6. عَلَى is no longer taught anywhere (the old L1-P card taught it). It still appears as a look-alike option in L2-2's cousin check (that plan is unchanged and never required the glue card), and Quick Review may show كِتَاب's phrase `الكِتَاب عَلَى المَكْتَب` at 2★ / 3★.
  7. The completion-screen line is still the old `wrapUp` ("That's Chapter 1 done…"), right after the beat 12 "Chapter 1 complete" card. Replace or drop it if you prefer.
  8. Story English for the toggle: sentences 1 and 3 reuse the vetted phrase meanings with a full stop added; sentence 2 is "This door is open."; sentence 4 is "The written book is in the office."
  9. The L2-3 summary wording is new (plain English, no game terms). SPEC's L2-3 table row still describes the parked Vault Ward.
  10. QA stubbed `/api/tts` (no ElevenLabs spend), so المَكْتُوب played through the device voice. To voice it: `npx tsx scripts/generate-audio.ts --keys=story_L1-P_s3_w1`, then remove the key from `CLIPS_AWAITING_VOICE` (the validator fails until you do).
  11. `cn()` doesn't merge classes, so a `px-*` given to a sized `CeramicButton` loses to its preset. The compact story words use `px-1.5!`. Older overrides of this kind (for example the vowel-card example buttons' `px-2.5`) never applied; they were left as they are.
- [ ] `QA-29` (awaiting sign-off) S9-19 notes:
  1. `AUDIO_VERSION` was already 6, so the re-voice bumped it to 7 (requests load `?v=7`).
  2. Listen to the 31 re-voiced clips (pausal endings, no "al-bābi"): the waveforms end in silence after the final consonant release, but the pronunciation still needs your ear. Chapter 2 word clips and the phrase / sentence clips were not re-voiced (`npx tsx scripts/generate-audio.ts --force --keys=…` does more).
  3. `أَلْ` (the `al` clip text) is the brief's spoken form, stored as `DEFINITE_PREFIX.tts` (TTS only, never shown).
  4. The pattern rows also apply to L1-3's comparison (shared renderer, manifest unchanged): مِفْتَاح now sits on a labeled Tool row with an empty slot opposite.
  5. Row labels: "Action (verb)", "Person" + "ا after the 1st root letter", "Already done" + "مَـ + و", "Place" + "مَـ", "Tool" + "مِـ + ا", "More words" (كِتَاب). The cue Arabic is pattern green.
  6. The deeper validator walk found the shared `word_build` template ("Tap the letters from right to left to spell {{word}} ({{english}}).") renders an `Arabic (English)` gloss in L2-1, L2-3 and L2-4 build steps. The template is vetted shared copy and its target is a spelling spoiler (no popover allowed), so it is left as is and the gloss rule stays on manifest copy. Reword it if you want those three prompts gloss-free.
  7. L1-P beat 5's hint keeps "That's {fi} ('in')." verbatim: a quoted one-word gloss after a term popover (the validator treats it as a sound gloss).
  8. The glue teach card's `الـ` tile is now a button too, but no current lesson shows it (only a Teacher-inserted article card would).
- [ ] `QA-30` (awaiting sign-off) S9-20 notes:
  1. ~~Listen to `letter_ayn` / `contrast_ayn_a`~~: superseded by S9-22 (`letter_ayn` re-cut, the contrast is now `أَلَم` / `عَلَم`, `AUDIO_VERSION` 8). See `QA-31`.
  2. ~~Listen to `contrast_alif_a` vs. `contrast_ayn_a`~~: both clips were removed in S9-22.
  3. Beat 9's "on-reveal" line opens with "Nice!", so it is the step's `onCorrect` (shown after a right answer); a wrong answer shows the hint.
  4. Beat 11's note adds the one-sentence `وَ` intro in front of the brief's line: "Meet one new glue word: {wa} means 'and'."
  5. Lam's shape note now reads "Unlike alif, it connects to the letter after it." (letter name in words, not a bare glyph).
- [ ] `QA-31` (awaiting sign-off) S9-22 ear check, about 10 s on a phone speaker:
  1. Listen to `letter_ayn` (S9-25: 0.50 s; speech 0–0.355 s, then silence). It is the start of an `عَامْ.` take, cut before the `م`. Check two things:
     - there is a clear throat squeeze, not a plain "a";
     - the vowel fades out smoothly, with no `m`.
     If it is off, re-run `npx tsx scripts/generate-audio.ts --force --keys=letter_ayn` (a new take; timing differs per take).
  1b. ~~Ear check~~ approved by the owner 2026-12-06: `wa_al_katib` (1.49 s), `letter_ayn` (0.50 s) and `glue_wa` (0.55 s, a trimmed copy of `letter_waw`). If `letter_waw` is re-voiced, re-run `--force --keys=glue_wa` afterward.
  2. Listen to `contrast_alam` (1.10 s) vs. `contrast_alam_ayn` (1.02 s). They should differ only in the first sound, with a clean final `m` and no trailing vowel.
  3. Header spelling: Beat 2's card header shows `lām` (the letter entity's name, as the brief asked), while the intro's glossary term shows `lam` (`GLOSSARY.lam.displayName`). Should they match?
- [x] `QA-32` (resolved 2026-12-06 in `S9-24`) owner decisions from the first `/qa-lesson L2-1` review:
  1. **Beat 11:** `وَ` should be written attached to the next word (`وَالكَاتِب`). The vetted phrase and the L2-P passage store it as a separate token, so fixing this means changing vetted text and clip tokens.
  2. **Glossary:** `{ayn}`'s definition says "Voiced … with your voice turned on" (rubric §1). Its example `عَالِم` "ʿālim (scholar)" also answers Beat 6. This needs new definition wording and an example choice.
  3. **Prompts that give the answer** (locked copy):
     - Beat 7 names where the alif goes and links the finished word;
     - Beat 8 says to watch for the alif gap;
     - Beat 9 lists the three letters and the one to skip;
     - Beats 3–4 say "in the middle" / "at the start".
     Should those clues move to the hints?
  4. **Beat 5:** `عَلِمَ` appears in the prompt, the callout and "Your target". The critic also reads "from right to left" as pointing to `م`, the rightmost tile in the tray. Should the copy say "the first slot is on the right" (copy change)? And should a wrong tap show the hint right away (a mechanic change that would also affect Chapter 1)?
  5. **Beat 2:** "Tap each card" — only the letter button plays. Should it be "Tap each letter", or should the whole card play? The critic also thinks "hummed" may suggest a closed-mouth hum.
  6. **Spotlight highlights:** letter-spot and shape examples highlight in the same green as pattern letters, in Chapter 1 as well. Should they switch to ink or another token?
  7. **Analogy Mirror** (L2-1 Beat 7 and Chapter 1): plays the finished word when you press Check. It was a deliberate design; should it be tap-only instead?
  8. **Auto-play:** the opt-in "Auto-play listening drills" setting plays drills as they open, as CLAUDE.md allows. Keep it?
  9. **Long English choices** on 390px phones wrap into 3 narrow columns (Beat 6). Should they use a full-width row each?

- [x] `QA-33` (found in S9-28; fixed: `RootRef` trigger is `whitespace-nowrap`, the root now wraps whole) A `{root:..}` token inside wrapping prose can break at its hyphens: on desktop the L2-2 Beat 5 footnote shows `ع-` at the end of line 1 and `ل-م` on line 2. `RootRef`'s trigger needs `whitespace-nowrap` (a shared component, so it was left for a separate change). Also, the footnote is one sentence but two lines at 390 px and 1440 px, because the owner copy is longer than one line at 14 px.
- [ ] `QA-34` (found in S9-29) Owner ear check of the new L2-3 ear-contrast clips `contrast_dhalla` (`ذَلَّ`, light th) and `contrast_zalla` (`ظَلَّ`, heavy th), both 1.019 s. They were voiced with the account's only Arabic voice (Yousef, `ZCXYdzd5Evtsll2EdoCi`), assumed to match the existing clips. Check the `ظ` is clearly heavy (never a plain z or a light ذ), the two differ only in that sound, and each ends cleanly (no added vowel or breath). `letter_dha` (0.862 s) is unchanged.

- [x] `QA-35` Captured the current Home, Learn, Roots, Quick Review, and four active L2-4 beats in `tmp/ui-audit/` at 1440×900 and 390×844. Verified 21 PNGs and zero console errors, page errors, hydration warnings, or horizontal overflow on the clean capture run. The existing server on port 3100 returned HTTP 500 for static assets, so the pack was captured on a separate local dev server.
- [ ] `QA-36` (found in S9-35) Owner ear check of the re-voiced `manzar` clip (`مَنْظَرْ.`, 1.100 s): it should end on a clean r with no vowel after it.
- [ ] `QA-37` (awaiting sign-off, S9-37) Owner review of the L2-P copy and story that were not in the brief:
  - the three story sentences and their English (SPEC §12R);
  - the two Beat 5 questions, their choices, hints and right-answer lines;
  - the `ع-ل-م` stack rows ("Knowing · Knowledge"; Action / He knew, Person / A scholar, Place pattern / A landmark, Already done / Known);
  - the wrap-up line ("That's Chapter 2 done. Keep every word fresh with a quick daily review.").
  Ear check `wa_al_katib` inside sentence 3 ("Hear the whole sentence"). The same pre-pausal Sprint 4 batch still holds the Chapter 2 word clips `alim`, `alima`, `hafiz` (1.52 s, flagged by every crawl), `hafiza`, `mahfuz`, `malam`, `malum`, `minzar`, `nazara`, `nazir`, every `*_phrase` clip, `glue_min` and the duel clips. Ear-check them, and re-voice any with a trailing vowel (`--force --keys=…`, then bump `AUDIO_VERSION`).
- [ ] `QA-38` (awaiting sign-off, S9-39; partly superseded by the S9-40 review, which rewrote the framing lines, the L1-P sentence-1 why and every story-check hint) Owner review of the progressive-story copy that was not in the brief:
  - "Root lens" in sentence case everywhere (the brief wrote "Root Lens"; the validator requires sentence case);
  - the framing line ends "…and unlock the full English once the scene is complete." ("at the end" is on the vague-filler list), and L1-P's says "four-sentence";
  - L1-P sentence 1's check is now "Who did the opening in this first sentence?" (The writer / The opener / The door): the old right answer was the sentence's own English;
  - L1-P's sentence 1 prompt and both checks' hints now point to the Root lens;
  - the L2-P checks ("Where does this first line take place?", "Who opened the book?") with their hints and right-answer lines;
  - the L1-P stack rows and subtitles ("Writing · Written things", "Opening · Unlocking"; Thing / A book, Tool pattern / A key, …).
- [x] `QA-39` (found in S9-39, fixed in S9-40) The L2-P framing card's root popover triggers drew a dotted underline through the root letters on mobile: root headings now use `RootRef` `heading` (a dotted line under the whole letter row).
- [ ] `QA-40` (awaiting sign-off, S9-40) Owner review of the wording written for the review fixes (the review set the direction, not the exact text):
  - L1-P step 1: "You've already seen فِي in phrases—here's how its long 'ī' works. Tap each speaker to hear the difference.";
  - L1-P step 2 hint: "…versus the long 'ā' in فَاتِح" (the old "the alif at the start of فَاتِح" put the alif in the wrong place);
  - L1-P step 3 hint and why (the alif-plus-kasra person pattern);
  - both framing lines ("Read a four- / three-sentence Chapter N scene one line at a time, with the Root lens if you want a hint. Answer two quick checks, then reveal the English for the whole scene.");
  - the one-clue hints ("Turn on the Root lens and tap … to see its root") and the why-lines "النَّاظِر فِي المَعْلَم: the observer is at the landmark." / "النَّاظِر وَالكَاتِب: the observer and the writer opened the book together.";
  - "Sight word" as the eyebrow of هٰذَا's teach phase.
- [ ] `QA-41` (awaiting sign-off, S10) Owner review of the warm-up and mastery wording (`MASTERY_UI`) and its numbers:
  - The brief's names are kept ("Daily Warm-Up", "Start Warm-Up", "2× Mastery · 54m left") with "Warm-Up" and "Boost" added to the sentence-case product names; the handoff clock reads "2× Root Mastery active · 59:58" (sentence case, not "Active").
  - Lines written here: the boost-active title and body, "Today's warm-up is done", the miss hints ("The word you heard was …", "… comes from …. Tap the root to see its core idea."), "Your roots are sharper", the boost notes on the handoff.
  - Tuning: tiers at 100 / 250 / 450, gains (lesson 60 + 20 per new word, passage 40, card 15), 7-day grace, 4 points a day, the 3× cap.
- [ ] `QA-42` (found in S10) Supabase sync is not active (local-first only, see Deferred Backlog): `GameState.mastery` will need a column when sync lands.
- [x] `QA-43` (resolved in S12: the owner asked for the Celestial Observatory rules, now CLAUDE.md guardrail 1; SPEC §2 is marked superseded) The dual theme departs from CLAUDE.md's Tactile Ceramic rules: the palette is no longer the SPEC §2 ceramic palette; primary info cards carry a 1px top-edge light (dark) or a faint shadow (light), and the focus card and feedback sheet a soft raised shadow, where the rule says info plates stay flat; the 3px press-lip keeps its shape on `CeramicButton` / `WordTile` but takes theme colors instead of ink (the CTA is alabaster on dark, ink on light) and adds a 0.97 press. CLAUDE.md and SPEC §2 still describe the old look; update them once the owner signs off.
- [ ] `QA-44` (awaiting sign-off, S11) New UI wording written for the workspace and Codex (`WORKSPACE_UI`, `CODEX_UI`, `MASTERY_UI.lockedBody` / `boostLeft` / `muscleMemoryShort` / `starsOf` / `boostPillShort`, `LESSON_UI.tapWordAlone`), and "Codex" added to the validator's product-name list.
- [ ] `QA-45` (found in S11) In English UI text, `ʿ` (U+02BF, e.g. the L2-1 title "Sound of ʿAyn & Scholars", which the data spells correctly) renders like a straight apostrophe: `Plus_Jakarta_Sans` in `layout.tsx` loads only the `latin` subset, which has no U+02BF, so the browser falls back to a system font. Proposed one-line fix: add `"latin-ext"` to its `subsets`.
- [ ] `QA-46` (awaiting sign-off, S12) New UI wording for the Observatory: `MASTERY_UI` `continueTo`, `familyRecap`, `newWords`, `newTag`, `pointsGained`, `tierUp`, `backHome` ("Back to your journey": the validator flags the Title Case "Back to Journey", so the spec's wording is kept in sentence case), `start`; `WORKSPACE_UI` cue / node / up-next lines; `CODEX_UI` `shapeTitle`, `actionRule`, `actionBridge`, `alsoNone`, `stationHear`, `rootsCount`. Fragment feedback replaced: `PROMPT_TEMPLATES.root_missed` "The root of this word is {{root}}.", `LESSON_UI.wrong` "Your pick missed this time, so the right answer is highlighted.", the spelling build's "The word took more than one try, so here is the finished word and its meaning."
- [ ] `QA-47` (owner call, S12) Vowel marks on teaching cards (`VowelCallout`, `VowelPairCard`, the vowel signs in `TeachBeat`) are still emerald. Under the strict rule emerald is only for pattern letters and the live boost; decide whether taught vowel marks turn neutral ink (a one-class change per component).
- [ ] `QA-48` (found in S12, pre-existing) The lesson crawl flags the `hafiz` clip (1520 ms) as suspiciously long on L2-P and L2-4; no audio changed in S12. Ear-check it.

- [x] `QA-49` (closed: the Atlas was removed in S12-18; was awaiting sign-off, S12) The Atlas wording (`ATLAS_UI`, `PLATE_NAMES`) and these calls made from the brief:
  - "earned", not "forged": the validator bans "forge" as a game term, so the rail reads "5 of 8 earned" and the filter "Earned".
  - The brief's fixed numbers ("19 words · 5 roots" next to "5 of 8 forged" and "4 of 5 roots · next in 2-4") cannot all be true at once, so every count comes from saved progress. The brief's plate picture is the state after `L2-3` with ʿ-l-m at 3★.
  - Plate rules: Root Awakened = the first root family fully charted; Spaces & Places = the place pattern on 2 roots; Fixed Star = any root's best tier at 3★ (it shows that root's letters); Unassisted Eye = a story's first read with the Root lens never on (replays save nothing, so a re-read can't earn it; it needs the new saved field `unassistedStoryIds`).
  - The Pattern lens uses the Codex station names (Action, Person, Place, Result); Tool and plain-noun words appear under All words only.
  - Labels are plain ink at rest; role colors and the key appear when a lens or spotlight lights words.
  - The arcs between words are called "arcs" in code and docs; "bridge" is a banned metaphor in copy and never appears on screen.
- [x] `QA-50` (found and fixed in S12-14) With three tabs, the phone header's live 2× pill sat on top of the Atlas tab (the tab list was 60px short). Fixed by hiding the mark, tightening tab padding and dropping the pill's bolt, on phones and only while the pill runs.
- [x] `QA-51` (closed: the Atlas was removed in S12-18; was awaiting sign-off, S12-16) The Atlas galaxy goes beyond the CLAUDE.md sky rule (one `SkyLayer`, about 16 stars, no nebulas): the owner's brief asked for the luminance band, 70 stars and the turning coordinate arcs on the Atlas only. CLAUDE.md now records that exception. The band is a soft sapphire / gold gradient, not a colored cloud.
- [x] `QA-52` (closed: the Atlas was removed in S12-18; was open, S12-16) At 1280×800 with all 19 words charted, the sky needs about 80px more than the window, so the page scrolls 49px; the plates rail also scrolls about 50px behind its thin scrollbar. 1440×900 fits at every stage. Labels were kept at 22px rather than shrunk to fit.
- [x] `QA-53` (closed: the Atlas was removed in S12-18; was open, S12-16) 18 of the 162 emerald arcs in the layout sweep (every lens, every stage, three chart sizes) still touch a word label's collision box. Each is a one-sample corner of the padded box, or a phone arc passing 3 samples through `maftuh` under the Place lens. No arc enters a root core or root label (tested). Root letters on the chart and the plates are spaced `ك · ت · ب`.
- [ ] `QA-54` (awaiting sign-off, S13) The 16 Chapter 3 2★ partials and context phrases were drafted from vetted tokens only, following the Chapter 1–2 partial convention (SPEC §7B). The owner signs off on each, or replaces it.
- [x] `QA-55` (done in S13-9) The Person call: `dakhil`, `kharij` and `jalis` keep the Person label, with the glosses "Entering / inside", "Leaving / outside" and "Seated", and `L3-4` Beat 6 now explains the pattern after Check ("Arabic uses the same person {pattern} here—'the one entering' is also how you say 'inside'."; lowercase "person" mid-sentence, as the sentence-case check requires). The rest of the Chapter 3 copy (manifests, node titles and summaries, glossary definitions) is still the drafted text, open to the owner's edits.
- [x] `QA-56` (done in S13-9) `L3-4` Beat 2 has the owner's pair: `حَال` *ḥāl* (condition) vs. `خَال` *khāl* (uncle), as `EAR_CONTRASTS.kha` with `contrast: "kha"`, the same schema and `contrast_{id}` clips as `L2-1` / `L2-3` (`contrast_hal`, `contrast_khal`, 1.10 s each, voiced `حَالْ.` / `خَالْ.`). `letter_kha` keeps its plain `خَ` take: an onset cut (like `letter_ayn`) would re-voice an existing clip, so it is left for the ear check (QA-57).
- [ ] `QA-57` (ear check, S13) Listen to the 46 new clips and the two `خ` ear-pair clips (`contrast_hal`, `contrast_khal`, S13-9), above all `letter_ta_marbuta` (sent as `ةَ`), `letter_kha` (if it sounds soft next to `contrast_khal`, cut it from an onset carrier like `letter_ayn`), `glue_mina` and the joined `wa_darasa`. Durations looked normal: words 0.94–1.49 s, `al_*` 1.33–1.49 s, letters 0.71–0.78 s, phrases 1.9–3.5 s.
- [ ] `QA-58` (behavior change, S13) `مِنْ` moved from `L2-4` (which dropped it) to `L3-5`: a learner who finished `L2-4` no longer sees `مِنْ` on the Everyday Words shelf until `L3-5`. Checked in S13-9 for a learner who finished `L2-4` but not `L3-5`: no lesson before `L3-5` shows `نَظَرَ`'s phrase as a tappable phrase card (`L2-4`'s phrase card is `مَنْظَر`'s, `هٰذَا مَنْظَر مَعْلُوم`). `مِنَ` shows only inside the whole phrase `نَظَرَ النَّاظِر مِنَ البَاب` on the Root Codex word sheet, with its English ("The watcher looked from the door") right under it; it is not a tile or a lookup of its own, and "Hear the phrase" plays the existing `nazara_phrase` clip, not `glue_mina`. Once `نَظَرَ` reaches 2★, review and Test phrase fills show the same phrase as context (unchanged since Chapter 2). The Everyday Words shelf has no `مِنْ` until `L3-5`.
- [x] `QA-59` (done in S13-10) At 1280×800 the Journey grew 41–77px while a regular Chapter 3 lesson was next (and 42px fresh, 12px with `L2-1` next). The `lg-short` spacing now fits every state with no page scroll; 1440×900 and 390×844 are unchanged.
## Deferred Backlog (`v0.2+`)
- [ ] Supabase Auth & cloud sync (swap `src/store/storage.ts` adapter)
- [ ] Tiered Async Arena (ghost squad JSON snapshots)
- [ ] Shifting/Weak Roots (`ق-و-ل`, `ب-ي-ع`) & Verb Forms II–X
- [ ] Collectible calligraphy scripts (*Thuluth* / *Ruq'ah*) & ink shaders
