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

## QA & Bug Queue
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
- [ ] `QA-12` Dev hygiene: the repo lives under `~/Documents`, and a sync service (likely iCloud "Desktop & Documents") created `* 2` conflict copies inside `.next/`, which broke `tsc`. Deleting `.next` fixed it. Consider excluding the repo from sync.

## Deferred Backlog (`v0.2+`)
- [ ] Supabase Auth & cloud sync (swap `src/store/storage.ts` adapter)
- [ ] Tiered Async Arena (ghost squad JSON snapshots)
- [ ] Shifting/Weak Roots (`ق-و-ل`, `ب-ي-ع`) & Verb Forms II–X
- [ ] Collectible calligraphy scripts (*Thuluth* / *Ruq'ah*) & ink shaders
