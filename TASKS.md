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
- [ ] `S3-01` `/roots` Living Root Garden:
  - Mobile 2-col + drawer / PC 40-60 Split Codex; 5 Roots only.
  - Everyday Words shelf (`bab` inspector + Glue Word chips).
  - `1★/2★/3★` inspector, Early Ink Craft micro-flow (5 off-path words, "or unlock free in Lesson X" sub-label), Level Upgrade.
- [ ] `S3-02` `src/engine/battleSim.ts` (pure deterministic reducer: targeting order, healer, `Exposed`, Family scope, `miftah` perk) + `scripts/test-battle-sim.ts` passing
- [ ] `S3-03` `/battle` 3×2 Arena:
  - Mobile vertical / PC Left-vs-Right layouts.
  - Tabbed Bench with derived words only; staggered slot gating (M1 Unit + Place, M2 Ward, M3 Tool).
  - `BossSealModal` (`RootSpotter` / counter-root shatter); Framer Motion playback (`1×/2×`).
- [ ] `S3-04` Verify early Root crafting, Family Bonus `2/2`, and Stage `1-5` Boss Lock-Break victory via Playwright MCP

## Sprint 4: Hardening, Audio Generation & Full-Loop QA Sweep
- [ ] `S4-01` Full `.cursorrules` audit:
  - Zero banned classes, zero raw `new Audio`.
  - All Arabic via `ArabicText`; harakat headroom.
  - Zero computed `ttsOverride` / `phrasePartial`.
- [ ] `S4-02` `SettingsDrawer` (Sound toggle, UI Tier preview, MSA note) + tab-visibility battle safety + "Auto-Deploy Best Squad" empty-state helper
- [ ] `S4-03` Run `npx tsx scripts/generate-audio.ts` (if key present) & verify offline/fallback chain
- [ ] `S4-04` Full New-User Golden Path Playwright MCP sweep (`390x844` & `1440x900`) + MVP Readiness Report

## QA & Bug Queue
- [x] `QA-01` (verified in S2-06: automated clip checks pass on WordTiles, phrases, morph stage and option tiles in both fonts at both viewports) Confirm zero harakat clipping in `Amiri` and `Noto Naskh Arabic` across all ceramic tiles. Home chips, seal words, root rows, and the Tier 3 label pass automated clip checks in S1-06. `WordTile` still has no rendering surface until S2-03.
- [x] `QA-02` (fixed in Sprint 1: `AppShell` now feeds the store milestone) `NavShell` got `SHELL_PREVIEW_MILESTONE = 4` from `src/app/layout.tsx`, so all 4 tabs show. Replace with the store-derived milestone in S1-04/S1-05 (M0 = Home + Learn only).
- [ ] `QA-03` `CeramicButton`/`WordTile` author `border-[1.5px]`, but headless Chromium reports a computed `1px` (at 1x and 2x). Eyeball on a real high-DPI device.
- [x] `QA-04` (rendered in S2-03/S2-06. Fixed one bug: the absolutely positioned badge row let a long role label such as "Place (Row Buff)" wrap over the word; badges now sit in normal flow) `WordTile` (1★ root highlight / 2★ / 3★ + required context phrase) type-checks but has not been rendered yet. The lexicon landed in S1-02, but no screen renders `WordTile` until S2-03. Verify visually then.
- [x] `QA-05` (wired in S2-04) Home CTAs for features not built yet are rendered disabled: `Already read Arabic? 60s Skip` (Placement Gate, S2-04) and `Start Review` (Quick Review modal, S2-04). Wire them up in Sprint 2.
- [ ] `QA-06` Product decisions made in Sprint 1 that need sign-off:
  - Quick Review queue takes due cards only, capped at 8, with no top-up to 6.
  - A clean review = correct with 0 hints/replays.
  - Hints 1–2 under 6s grade as Good.
  - Stage Ink pays on first clear only.
  - L1-1 auto-deploys `katib` + `maktab` when the board is empty.
  - Cousin foil sets use `maktub`/`malum`/`malam` with same-pattern impostors.
  - FSRS runs with short-term learning steps off.
- [ ] `QA-07` Product decisions made in Sprint 2 that need sign-off:
  - A lesson's FSRS grade per word comes from its first Deploy & Bloom blind-audio attempt; the gentle retry never changes the grade.
  - Missed graded items are re-queued once, at the end of the lesson or review.
  - Passage phrase taps (`L1-P`, `L2-P`) don't log FSRS reviews (they would review cards early). Taps use `phraseTapWordIds`: `bab`, `katib` / `miftah`, `maftuh`, `mahfuz`.
  - `sound_dot_match` letter mode uses the SPEC §5 family `ب ت ث` (added verbatim as `DOT_FAMILIES`). `L2-3` uses word mode (hear a word, pick it from same-role look-alikes) because no vetted dot-sibling exists for `ظ`.
  - Beat 3 adds one Deduce item in lessons without a duel or cousin check (`L1-4`, `L2-3`, `L2-4`). Root Spotter uses the next boss's seal word (`maftuh` in `L1-4`, `malum` in `L2-2`).
  - Quick Review items by tier: 1★ blind audio pick, 2★ partial-vowel phrase fill (counts toward 3★), 3★ unvoweled phrase fill.
  - Placement taps answer immediately (no Check step) so 5 items fit in 60s; time-out scores the taps made so far.
- [ ] `QA-08` Audio is only verified up to the fallback path: `/audio/index.json` is empty and `/api/tts` answers `204` without a key, so headless runs fall through to `speechSynthesis`. Add `ELEVENLABS_API_KEY` / `ELEVENLABS_VOICE_ID` to `.env.local`, then check `/api/tts` and `generate-audio.ts` against the real API in S4-03.

## Deferred Backlog (`v0.2+`)
- [ ] Supabase Auth & cloud sync (swap `src/store/storage.ts` adapter)
- [ ] Tiered Async Arena (ghost squad JSON snapshots)
- [ ] Shifting/Weak Roots (`ق-و-ل`, `ب-ي-ع`) & Verb Forms II–X
- [ ] Collectible calligraphy scripts (*Thuluth* / *Ruq'ah*) & ink shaders
