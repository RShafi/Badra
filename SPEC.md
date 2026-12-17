# BADRA — MVP Technical & Product Specification (`v0.1` Clean-Room Build + `v0.1.5` Playtest Overhaul + `v0.1.7` Chapter 1 Rewrite + `v0.1.8` Entity Schema)

> **`v0.1.5` (§10) supersedes the `v0.1` 3×2 auto-battler** with Word-Forge Vaults, makes every lesson teach-first, and fixes final-`ب` audio. The `v0.1.5` stabilization pass (§10E) splits `L1-1` into three sub-lessons (`L1-1a`–`L1-1c`), keeps every lesson to 2 same-mechanic steps in a row, moves Vaults to `/battle`, and adds the optional Mastery Test. Sections 1–9 are updated to match; §10 holds the overhaul brief and the exact rules as built.
>
> **`v0.1.7` (§11) supersedes the `L1-1a`–`L1-1c` split:** Chapter 1 is four hand-scripted nodes (`L1-1`, `L1-2`, `L1-3`, `L1-P`) with verbatim copy in `src/data/lessonCopy.ts`, a 3-step intro before Lesson 1, Scheherazade New for all Arabic, ElevenLabs `eleven_v4` audio with carrier context, and the Vaults tab **parked** (`/battle` still works by URL). Where §1–§10 still mention `L1-1a`–`L1-1c` or the Vaults tab, §11 wins.
>
> **§13 supersedes the Quick Review Sprint for learners:** a capped Daily Warm-Up with invisible grading, earned Root Mastery tiers with gentle decay and Muscle Memory, and a once-a-day 60-minute 2× Root Mastery Boost.
>
> **`v0.1.8` (§12) supersedes `lessonCopy.ts` and the intro:** every lesson is a typed manifest in `src/data/lessons/` built from entities in `src/data/entities/` and shared copy in `src/data/promptTemplates.ts`, validated by `npm run validate`. The 3-step intro is gone (a fresh player starts in `L1-1`), audio is tap-to-play only, and the a / u / i vowels are taught as 3-part pair cards. Where §1–§11 disagree, §12 wins.

## 1. Product Vision & Core Principle
**Badra** (stylized from Arabic **بَذْرَة**, *seed*) teaches High-Frequency Everyday Modern Standard Arabic (MSA) morphology—specifically how 3-letter roots (**الجذر**) combine with word patterns (**الأوزان**)—through **Intrinsic Gamification**:
- **Zero cognitive interference:** Active Arabic reading, cursive morphing, and listening happen in calm, untimed ceramic stages. Vaults are untimed, turn-based reading puzzles; background Ink generation runs automatically.
- **Intrinsic integration:** Every unlocked word becomes a playable ceramic tile in the **Vault hand** (§10C): players crack Sealed Vaults by reading real Arabic tiles against a Lock (meaning, whisper, or root chain). The 9 derived `place` / `tool` / `ward` words can also be slotted as **Workbench Charms** (passive modifiers; the word stays in the hand too). All 21 words count toward `totalWordStars` (`+3 Ink/hr` per star) and completed Root Family mastery (`+5%` Idle Ink) — see §6. Reading harder Arabic (partial vowels at 2★, unvoweled phrases at 3★) is literally the strongest Vault Power multiplier.
- **Zero energy/paywall gates:** Every node on the main **Learn** path is 100% free at all times and unlocks sequentially (`L1-1` → `L2-P`). Idle Ink purchases **early Root Garden crafts** (unlocking derived branches ahead of the main path) and ceramic stat levels.

### Anti-Regression Context (Explicitly Do NOT Build)
- **NO real-time falling-words or hotkey combat:** Previous playtesting proved twitch/hotkey translation causes severe cognitive overload. All active Arabic reading is untimed; Vaults are turn-based (2–3 Forges, no clock).
- **NO auto-battler (removed in `v0.1.5`):** Replaced after playtesting by Word-Forge Vaults (§10C), where every point comes from reading a real word.
- **NO hand-authored per-word SVG Bézier paths:** Use authentic `Scheherazade New` font glyphs (§11) with RTL clip-path sweeps, golden ligature bridge pulses, and delayed *nuqat* highlights.
- **NO throat/emphatic consonants in Lesson 1:** Lesson 1 (`L1-1`) uses English-friendly letters (`ب ت ا ك`) so beginners read 3 real words, and Lesson 2 (`L1-2`) reveals the first root (`ك-ت-ب`) within the first 15 minutes.
- **NO invented teaching metaphors:** Lessons, Micro-Teach cards, hints and feedback use direct terms only: **letter**, **dot** (*nuqta*), **short vowel** (*fatha* = short *a* above, *kasra* = short *i* below, *damma* = short *u* above), **long vowel** (alif / wāw / yāʼ), **sukun** (no vowel sound on that letter), **connecting vs. non-connecting letter** (`ا د ذ ر ز و`), **3-letter root**, and **word pattern**. (No "boat", "hinge", "stopper", "mold", "bridge" or "wall" in learner-facing copy.)
- **NO generic dark-mode AI SaaS UI:** Zero dark slate canvases, glassmorphism, blurred glow orbs, or button emojis.

### Tech Stack (Fresh Repository)
- **Framework:** Next.js (App Router), React, TypeScript (strict), Tailwind CSS v4 (`@theme inline` in `globals.css`), Framer Motion, Zustand, `ts-fsrs`.
- **Persistence:** Local-first `localStorage` (`badra-storage`, `schemaVersion: 2`) behind an async-ready adapter (`src/store/storage.ts`) for clean `v0.2` Supabase sync. `migrateV1ToV2()` upgrades v1 (auto-battler) saves and `normalizeState()` cleans every load (§10E).
- **Audio:** Pre-generated static MP3s in `/public/audio/{key}.mp3` (via `scripts/generate-audio.ts`, run with `npx tsx`, importing `mvpLexicon.ts` / `mvpCurriculum.ts` directly and calling ElevenLabs with strict phonetic pause overrides), falling back to `/api/tts` and `window.speechSynthesis` (`ar-SA`) behind a global `AbortController` audio mutex.
- **QA:** Local Playwright MCP crawling `http://localhost:3000?dev=1` across `390x844` (Mobile) and `1440x900` (PC).

---

## 2. Visual System: "Tactile Ceramic" (Anti-AI-Slop Spec)
> **Superseded (Sprint 12):** the app now uses the Celestial Observatory tokens: Eclipse Observatory (dark, default) and Daylight Astrolabe (light), flat satin buttons with a `scale(.98)` press, glass panels, 12 / 18 / 999px radii. The live rules are CLAUDE.md guardrail 1 and `src/app/globals.css`; the table and press-lip rules below are kept for history. Typography and the `ArabicText` rules still hold.

Badra uses a sunlit, flat ceramic aesthetic inspired by Moroccan tile pigments and flagship consumer polish.

### Locked CSS Custom Properties (`src/app/globals.css`)
Define these in `:root` and expose them via Tailwind v4 `@theme inline`:

| Token | Hex | Role |
| :--- | :--- | :--- |
| `--canvas` | `#F7F3EA` | Warm sunlit limestone background |
| `--surface` | `#EFE8DA` | Flat borderless/hairline sand containers |
| `--surface-elevated` | `#FFFDF8` | Alabaster ceramic active tiles & cards |
| `--ink` | `#1B2432` | Deep charcoal-navy text & interactive outlines |
| `--ink-muted` | `#5A6370` | Secondary English helper copy |
| `--divider` | `#DDD4C3` | Quiet `1px` structural dividers |
| `--learn` / `--learn-lip` | `#1E6B5C` / `#144A3F` | Fez Emerald (Learning, Roots, 2× Review Boost) |
| `--play` / `--play-lip` | `#C85A38` / `#943F25` | Baked Terracotta (Vaults, Bosses, Forge CTAs) |
| `--gold` / `--gold-lip` | `#E5A93B` / `#B27E1E` | Saffron Gold (Idle Ink, Golden Bridge, 3★ Mastery) |
| `--error` / `--error-lip` | `#B9382C` / `#85251C` | Cinnabar (Wrong tap feedback, Boss Seal) |

### Typography (`next/font/google`)
- **UI & English:** `Plus Jakarta Sans` (weights 500, 600, 700, 800) → `--font-ui`
- **All Arabic (`v0.1.7`):** `Scheherazade New` (weights 400, 700; subsets `arabic` + `latin`, `display: swap`) → `--font-arabic`, exposed as the Tailwind family `font-scheherazade` and applied to `[lang="ar"]`. Its tall line metrics and open harakat keep marks from clipping. (Replaces `Amiri` + `Noto Naskh Arabic`.)
- **`ArabicText` primitive (`src/components/ceramic/ArabicText.tsx`):** Every Arabic string renders through `ArabicText`, which enforces `dir="rtl"`, `[unicode-bidi:isolate]`, `leading-[1.9]`, and Scheherazade New for both variants (`calligraphy` and `body` differ only in size defaults). Feature code never hand-styles Arabic spans.

### Surface & Interaction Rules
1. **The One Tactile Rule:** Passive containers and info panels are completely flat (`background: var(--surface)` or `var(--surface-elevated)`, `1px solid var(--divider)`, **zero shadow**). **Only clickable buttons (`CeramicButton`) and interactive Arabic Word Tiles (`WordTile`)** have ceramic press-depth:
   - Rest: `border-[1.5px] border-[var(--ink)] shadow-[0_3px_0_var(--ink)]`
   - Active/Press: `translate-y-[2px] shadow-[0_1px_0_var(--ink)]` (`transition: 120ms ease-out`, zero rubbery spring bounce)
2. **Hard Ban List:** Zero `slate-*`, `gray-*`, `zinc-*`, `indigo-*`, `purple-*`, `violet-*`, `cyan-*`, `backdrop-blur`, `blur-3xl`, neon glows, dark-mode glassmorphism, decorative fake architectural clip-art SVGs, or emojis inside UI buttons/labels.
3. **Icons:** Minimal custom single-color `1.75px` stroke SVGs in `CustomGlyph.tsx` (`home`, `learn`, `roots`, `vault`, `ink`, `seed`, `speaker`, `lock`, `star`, `check`, `bolt`, `arrowRight`, `settings`).

---

## 3. Responsive Layout Architecture (Mobile + PC)

### Navigation Shell (`src/components/nav/NavShell.tsx`)
- **Mobile (`< 1024px`):** Minimal read-only top bar (`BADRA` + `Words · Ink`) and pinned labeled bottom bar (`Home`, `Learn`, `Roots`; the `Vaults` tab is parked since `v0.1.7`, §11) with `48px+` touch targets. Automatically hides during full-screen Lessons and an open Vault. Full-screen routes and pinned bars use `min-h-[100dvh]` and `pb-[max(1rem,env(safe-area-inset-bottom))]` so iOS Safari toolbars never cover a primary CTA.
- **PC (`>= 1024px`):** Fixed `220px` left sidebar (`BADRA`, labeled nav tabs — Vaults parked, Words/Ink summary, Settings button). Main content centers inside `max-w-5xl mx-auto px-8 py-8`.

### Section Layouts
1. **Home (`/` — Smart Launchpad):**
   - *Mobile:* Vertical stack: (1) Compact Workbench Strip (read-only next Vault + slotted charm chips), (2) Full-width **Smart Hero Card** (single primary CTA adapting automatically: `Start your first word` → `Quick Review (2× boost)` → `Boss Vault ready` → `Next lesson`), (3) Two compact thumb-zone tiles (`Idle reward: +Ink [Claim]` | `Next Boss Vault [Open Vault]`).
   - *PC:* `65% / 35%` asymmetric grid. Left column: Workbench Strip + dominant Smart Hero Card. Right rail: Idle Reward card, Next Boss Vault card, and 3 Recent roots tiles.
2. **Learn (`/learn` — Path & Full-Screen Lesson):**
   - *Mobile:* Vertical stepping-stone Chapter Path. Tapping an unlocked node navigates to `/learn/[lessonId]` (e.g. `/learn/L1-1`), a distraction-free full-screen Lesson Stage (NavShell hides on this route). Locked nodes cannot be deep-linked; the route redirects to `/learn`.
   - *PC:* `60% / 40%` Master-Detail split (scrollable path left, sticky Lesson Preview + `Start lesson` CTA right). `Start lesson` navigates to `/learn/[lessonId]`. Active Lessons center in a calm `max-w-2xl` stage with keyboard shortcuts (`Space` = audio, `1-4` = pick tile, `Enter` = confirm/continue, `Esc` = exit confirm). Shortcuts are scoped: while any modal or drawer is open (`SettingsDrawer`, `DevQaDrawer`, `QuickReviewModal`, a Vault, the exit dialog) the layers underneath hear no keys, and `Space` is left to the browser when focus is on a button, link or form field.
3. **Roots (`/roots` — Living Root Garden / Split Codex):**
   - *Mobile:* 2-column grid of Ceramic Root Tiles (`ك-ت-ب · Write · 3/5`). Tapping opens a detail sheet showing derived words, 1★/2★/3★ inspector, phrase audio, `Upgrade Level`, and `Craft` buttons for locked branches.
   - *PC:* `40% / 60%` Split Codex (filterable Root grid left, live Family Tree & Word Inspector right).
   - **Root grid scope:** The grid shows **only** the 5 three-letter Roots (`ktb`, `fth`, `alm`, `hfz`, `nzr`).
   - **Everyday Words shelf (both layouts):** A quiet flat shelf directly below the Root grid:
     - Unlocked non-root words (`bab`, `rootId: null`), each with the full `1★/2★/3★` inspector + audio.
   - **Mastery Test (inspector, from M2):** any unlocked word with `>= 1` clean review shows an optional `Test for 2★` button (2★ words: `Test for 3★`). It runs two in-context checks at that star form (a Phrase Fill + a read-for-meaning pick); passing both cleanly promotes the word one star immediately. Automatic FSRS promotion is unchanged.
     - Compact read-only reference chips for unlocked Glue Words (`فِي`, `مِنْ`, `عَلَى`, `هٰذَا`, `وَ`), with tap-to-hear audio. A Glue Word unlocks when the lesson that introduces it is completed (§7D: `L1-2` → `فِي`, `عَلَى`, `هٰذَا`; `L2-1` → `وَ`; `مِنْ` left the path with old `L2-4` in §12Q).
     - Shelf items have no Upgrade or Craft actions.
4. **Vaults (`/battle` — Word-Forge Vaults, §10C; **parked in `v0.1.7`**: no tab and no Home CTAs while `VAULTS_PARKED` is true, but `/battle` and `/battle?dev=1` still render. Unparked, it is the Practice Vault until `L1-2`, then the real ladder; `/vaults` redirects here):**
   - *Mobile:* Vertical stack: Vault picker chips (all 10, `1-1` … `2-5`; locked chips show a lock and what opens them) → Vault card (headline Lock, the Lock for each Forge, target, Forges / Redraw, Boss Lock word) → Workbench (charm slots opening 1 / 2 / 3 at M1 / M2 / M3 + charm rack by kind) → pinned Terracotta `Open Vault` CTA. An open Vault runs full-screen: status (score / target, Forge n of 2–3, Redraw when the Vault has one, Glaze, Boss Lock) → Lock panel → 5-tile Hand (Arabic only) → structural preview (base × star × Lv +10% + charms, Lock `?×`) → `Forge` / `Redraw`.
   - *PC:* Vault card + Workbench side by side; the open Vault centers in a calm `max-w-2xl` stage with keys `1`–`5` pick tiles, `Enter` forge / next, `Space` hear the whisper, `Esc` leave (free).

---

## 4. Progressive Disclosure & Adaptive Terminology

### Plain-English UX Rule
Never invent confusing fantasy jargon (*Scriptorium*, *Pattern Prism*, *Attunement*, *Unwritten Guardian*). Use direct language scaling automatically via `uiTier` (with manual override in Settings & `?dev=1`):

| Concept | Tier 1: Beginner (0–10 words) | Tier 2: Growing (11–18 words) | Tier 3: Fluent (19+ words) |
| :--- | :--- | :--- | :--- |
| Root | `Root` | `Root (الجذر)` | `الجذر` *(hover: Root)* |
| Pattern | `Word pattern` | `Pattern (الوزن)` | `الوزن` *(hover: Pattern)* |
| `فَاعِل` | `Doer` | `فَاعِل · Doer` | `فَاعِل` |
| `مِفْعَال` | `Tool (Charm)` | `مِفْعَال · Tool` | `مِفْعَال` |
| `مَفْعَل` | `Place (Charm)` | `مَفْعَل · Place` | `مَفْعَل` |
| `مَفْعُول` | `State (Ward Charm)` | `مَفْعُول · State` | `مَفْعُول` |
| Review | `Quick Review (2× boost)` | `Quick Review (2× boost)` | `مُرَاجَعَة (2× boost)` |

### Behavior-Gated Milestones (Zero Day-1 Overwhelm)
- **Milestone 0 (0 Words):** Home's Smart Hero (`Start your first word` + `Already read Arabic? Take the 60-second skip`) and the `Learn` tab are visible (the Practice Vault card and `Vaults` tab only when Vaults are unparked, §11). Before Lesson `L1-2`, `/battle` opens the **Practice Vault**: it first shows the five vetted Lesson 1-1 words (`بَاب`, `كَتَبَ`, `كِتَاب`, `كَاتِب`, `مَكْتَب`) with Arabic, English and audio, then plays a 2-Forge Vault (Meaning → Whisper, target `340`, no Redraw, no charms) with an Arabic-only hand. Nothing is saved (no Ink, no milestone, no Vault progress). Workbench Strip, Idle Ink and Roots stay hidden.
- **Milestones are cumulative and monotonic:** Reaching a milestone directly (e.g. M2 via Placement) also grants every earlier milestone's unlocks. The store enforces `Math.max(state.milestone, nextMilestone)` on every write, so replaying an earlier lesson or passing Placement never lowers it, and every UI gate tests `milestone >= N` (never `===`).
- **Milestone 1 (Lesson `L1-2` Complete — 6 Words, `ك-ت-ب` Root Revealed; `FIRST_ROOT_LESSON_ID`):** Unlocks the real Vault ladder (`1-1` first), **Place charms** and **1 charm slot**, supporting the guided Vault `1-1` crack (the `مَكْتَب` charm is auto-slotted; the hand is `بَاب`, `كَتَبَ`, `كِتَاب`, `كَاتِب`, `مَكْتَب`).
- **Milestone 2 (Vault `1-1` Cracked OR Placement Gate Passed):** Passing the Placement Gate sets Milestone 2 directly, intentionally skipping M1's guided Vault `1-1` tutorial (Vault `1-1` stays playable on `/vaults`). Unlocks **Ward charms** and a **2nd charm slot** (supports `maktub` via Placement or `L1-2`), the Workbench Strip, `Idle reward` (`Claim Ink`), the `Roots` tab, and the optional Mastery Test.
- **Milestone 3 (Lesson `L1-3` Complete / First Tool `مِفْتَاح` OR First FSRS Review Due; `FIRST_TOOL_LESSON_ID`):** Unlocks **Tool charms** and the **3rd charm slot** (supports `miftah`) and the `Quick Review (2× boost)` Hero state, and auto-shifts to Tier 2 labels at 11 words.
- **Milestone 4 (Boss Vault `1-5` Cracked OR First `2★` Promotion):** Unlocks Chapter 2 Vaults, `2★` Partial-Vowel & `3★` Unvoweled Phrase Mastery challenges, and Tier 3 auto-unlock at 19 words.

---

## 5. Arabic Pedagogy, Lesson Engine & FSRS-6

### Sequential Learn Path
Main Learn path nodes are 100% free and unlock strictly in order: `L1-1` → `L1-2` → `L1-3` → `L1-P` → `L2-1` → `L2-2` → `L2-3` → `L2-4` → `L2-P`. Completed nodes can be replayed at any time.

### Placement Gate (60s Optional Skip at Milestone 0)
5 audio-to-word taps (`بَاب`, `كِتَاب`, `مَكْتَب`, `مِفْتَاح`, `عَالِم`). Scoring `>= 4/5`:
- Marks `L1-1` and `L1-2` complete, unlocking `bab`, `kataba`, `kitab`, `katib`, `maktab`, `maktub` at `1★` (initializing their FSRS cards) and the `ktb` Root.
- Opens `L1-3` as the next Learn node.
- Auto-slots `maktab` + `maktub` as Workbench Charms.
- Awards `+60 Ink` (no separate lesson-completion Ink for the two skipped nodes).
- Sets Milestone 2 directly, intentionally skipping M1's guided tutorial while leaving Vault `1-1` playable on `/vaults`.

### Lesson Cadence
- **Chapter 1 (`v0.1.7`, §11; `v0.1.8`, §12) — four guided nodes of ~4–6 min each** (`L1-1`, `L1-2`, `L1-3`, `L1-P`) following Preview → Teach & Spot → Contrast Practice → Payoff. A fresh player starts directly in `L1-1`; each lesson's steps and copy come from its manifest in `src/data/lessons/` (§12).
- **`L2-1` (§12N), `L2-2` (§12O), `L2-3` (§12P) and `L2-4` (§12Q) are guided ~4–6 min lessons like Chapter 1.** **Standard lessons (none on the path since §12Q, ~2.5–3.5 min):** Run the teach-first 5-beat loop below **once per lesson**, cycling Beats 1–2 swiftly across all target words before Beats 3–5.
- **Pacing (`L1-1`..`L2-4`):** never more than **2 graded steps of the same mechanic in a row** (`paceSteps` in `lessonPlan.ts`; teach cards don't count). Beat 3 items slot between long runs of Forges, and Phrase Fills / blind checks alternate in pairs, reusing familiar words across dot placement, connect-or-break, audio-to-word, root spotting, pattern choice and contextual phrase fill.
- **Passages (`L1-P`, `L2-P`):** shown **one sentence at a time**, with tap-to-hear on every word and a "Hear the sentence" clip, but no English before the victory read: the story unfolds one sentence at a time with earlier lines dimmed above, an optional Root lens and two light story checks, and the plain-English meaning unlocks only in the full passage at the end (§12T); then the phrase taps (see §7D).

### The 5-Beat "Forge & Deploy" Lesson (Standard Lessons, 2.5–3.5 Minutes)
0. **Teach (Micro-Teach Beats, §10A):** Before anything is asked, each new letter, vowel, dot rule, joining rule, root and word pattern gets a concise card (isolated letter / rule + audio + plain English). Letters whose shape changes a lot in a word (`ب ت ك م ن ع ه`) also show a compact **Start / Middle / End** strip. Then **Touch** (Dot-Placer, Connect-or-Break) before **Build**.
1. **Imprint (15s):** Building a word ends in its Cursive Morph: `CursiveMorphStage` executes RTL baseline sweep → golden ligature bridge → delayed *nuqat* highlight, with audio. Zero quiz pressure.
2. **Forge (30s):** Foundational words: tap Letter + Vowel tiles in RTL order (**RTL Word Builder**). Derived words: tap the 3 root letters into the glowing slots of the word pattern (the pattern's own letters bounce). Non-connecting letters (`ا د ذ ر ز و`) show a dark left edge on their tile; connecting letters show a gold edge where they join the next letter.
3. **Deduce or Duel (25s):** Plain-English root + shape clues above 3 meaning choices (explicitly flagging mild semantic drift like `مَكْتَب` = desk/office), OR an **Acoustic Duel**, OR a **True Cousin vs. Impostor** root check.
4. **Phrase & Echo (35s):** Drop the new ceramic tile into a natural 2–4 word MSA phrase with prosodic audio + lightweight `"Say it aloud once"` echo cue.
5. **Deploy & Bloom (30s):** Blind audio-first check (no English). Passing glazes each new word to `1★`, adds it to the Root Garden and the Vault hand, and initializes its FSRS card. Lesson-completion Ink is awarded once per completed lesson node (see §6 *Lesson Ink*).
   - **Mastery Check:** If a target word was already unlocked via Early Craft, the lesson runs normally but skips the duplicate unlock and instead logs a clean FSRS review for that word (counting toward 2★).

### The 6 Exercise Types
1. `sound_dot_match` — **Dot-Placer** (§10A): hear the word, look at the bare base shape (`ٮ` for `ب ت ث`; `ح` for `ح ج خ`; `ع` for `ع غ`), then pick one of 5 explicit dot choices: no dots · 1 / 2 / 3 dots above · 1 dot below (keys `1`–`5`). `ت` = "2 dots above" is one direct tap. Check reveals the real letter.
2. `join_or_break` — **Connect or Break** (§10A): two tiles with a seam; choose "Connects" or "Does not connect" to say whether the first letter joins the next (`ا د ذ ر ز و` never do).
3. `morph_craft` — **Root-slot Forge** (§10A): tap the 3 root letters into the word pattern's slots, right to left → triggers `CursiveMorphStage`. Foundational words use the **RTL Word Builder** instead.
4. `root_spotter` — Tap the 3 root letters inside a joined word (reused in Boss Lock-Break).
5. `phrase_fill` — Hear 2–4 word MSA phrase → tap missing tile (`1★` voweled, `2★` partial, `3★` unvoweled). When the answer starts with `ال`, the blank shows `الـ[___]` and every option carries `ال` too, so the phrase is grammatical with any tile. A phrase whose audio has a sun-letter article (`النَّاظِر` = *an-nāẓir*) is preceded by a one-card sound note (`L2-4`).
6. `acoustic_or_cousin` — Minimal-pair listening duel (`ح/ه`, `ع/ا`, short/long vowel) OR pick the true root cousin over 2 look-alike impostors; the reveal prints each option's 3 root letters (or "no root").

### Implicit FSRS-6 Engine (`src/engine/fsrsEngine.ts` via `ts-fsrs`)
- **Zero self-rating buttons.** Auto-grades from accuracy, response latency (`ms`), hint taps, and audio replays:
  - Incorrect → `Rating.Again` (re-queued softly at end of sprint with root highlight).
  - Correct with `2+ hints` (any latency), OR `latency > 6000ms`, OR `> 2` audio replays → `Rating.Hard`.
  - Correct with exactly `1 hint` and `latency <= 6000ms` → `Rating.Good`.
  - Correct, `< 1500ms`, zero hints, zero replays → `Rating.Easy`.
  - Every other correct answer → `Rating.Good`.
- **Clean review** (counts toward `2★`): correct, `hints === 0`, and `audioReplays <= 1`.
- **Quick Review Sprint:** Always capped at **6–8 due cards** (prioritizing slotted Workbench Charms first, then lowest retrievability). Completion awards `+30 Ink` and activates **2× Idle Ink Boost for 12 hours** (zero punishing decay).
- **3-Star Ceramic Ascension:**
  - `1★` (Raw Clay): Full *harakat* + color-coded root + English gloss (`1.0×` Vault Power).
  - `2★` (Glazed): Auto-promotes at `FSRS stability >= 5 days` & `>= 2 clean reviews` (clean = zero hints, at most 1 replay) (or passing a 2★ Challenge). Uses **Partial Vowelization** (zero English) + Tile Assembly / Root Spotter (`1.45×` Vault Power).
  - `3★` (Master Ceramic): Auto-promotes at `FSRS stability >= 14 days` & `>= 2 clean 2★ Phrase Fills`. Uses **Unvoweled MSA strictly inside a contextual phrase** (`2.0×` Vault Power).
  - **Optional Mastery Test (`/roots`, M2+):** `Test for 2★` opens once a word has `>= 1` clean review; `Test for 3★` once it is 2★. Two in-context checks at the target form (Phrase Fill + read-for-meaning); both must be correct and clean on the first try. Passing promotes one star now and logs a clean review; failing changes nothing and can be retried.

---

## 6. Economy & Word-Forge Vault Math

### Idle Ink (`src/engine/idleEconomy.ts`)
- Pure timestamp-delta math (zero `setInterval` persistence):
  - `completedRootsBonus = 1 + (0.05 * completedRootFamilyCount)`
  - `baseRatePerHour = (12 + 4 * highestVaultCleared + 3 * totalWordStars) * completedRootsBonus`
  - `offlineCapHours = 12`
  - `effectiveMultiplier = now < boostExpiresAt ? 2 : 1`
  - `claimableInk = Math.floor(Math.min(elapsedHours, 12) * baseRatePerHour * effectiveMultiplier)`
- **Input definitions:**
  - `highestVaultCleared`: integer `0..10` — the highest `vaultIndex` (§7E) cracked; `0` = none.
  - `totalWordStars`: sum of current stars (`1–3`) across **all 37** unlocked words, Foundational Words included (`+3 Ink/hr` per star).
  - `completedRootFamilyCount`: number of Roots whose every home-family word (Foundational + derived, from the chapter where the root first grows: `rootHomeWords`) is unlocked; each adds `+5%` via `completedRootsBonus`. A later chapter's addition (Chapter 3's `maktaba`, `katiba` on `ktb`, `alima_f` on `alm`) never un-completes a family. `bab` (root `null`) counts toward `totalWordStars` only.
- **Lesson Ink (per completed lesson node, not per word):**
  - `+25 Ink` on first completion of `L1-1`..`L2-4` and `L3-1`..`L3-5`
  - `+40 Ink` on first completion of `L1-P`
  - `+60 Ink` on first completion of `L2-P` and of `L3-P`
  - `+10 Ink` for replaying an already-completed lesson
- **Ink Sinks:**
  - **Early Root Garden Craft:**
    - A Root unlocks in `/roots` as soon as any 1 word of that Root is unlocked.
    - Once a Root is unlocked, any still-locked word in that family with a non-`null` `craftInkCost` (§7B) can be crafted early for its listed cost (still runs a brisk Forge + Phrase micro-flow so learning is never skipped).
    - Early Craft applies **only** to the 5 genuinely off-path words: `maktub` (`45`), `miftah` (`55`), `maftuh` (`55`), `malam` (`60`), `malum` (`60`). Every other word has `craftInkCost: null` and shows no Craft button.
    - Every Early Craft button shows a quiet sub-label naming the free Learn node that unlocks the same word (e.g., `or unlock free in Lesson 1-2`). All words remain 100% free via the main Learn path.
    - Reaching or replaying a Learn lesson whose word was already crafted runs normally as a **Mastery Check** (skips the duplicate unlock, logs a clean FSRS review toward 2★, grants lesson Ink, and advances the path).
  - **Ceramic Level Upgrade (derived pattern words, `Lv 1 → Lv 5`, `+10%` base Forge Power per level, shown in the pre-Forge preview):** `40 * currentLevel Ink`.

### Word-Forge Vaults (`src/engine/vaultSim.ts`)
- Pure, deterministic functions (zero React imports, zero timers; every shuffle and Lock pick comes from the run's string seed): `startVault(setup)`, `previewForge`, `commitForge`, `redraw`, `bestPlay`.
- The full rules and numbers are in §10D. In short: 2 Forges (Vaults `1-1`–`1-3`) or 3 Forges + 1 Redraw (`1-4`–`2-5`); each Forge commits 1–3 real word tiles from a 5-tile Hand against the Vault's Lock; a hit scores `round(power × lockMultiplier × glaze × sealFactor)`; a miss burns the Forge and resets the Glaze Streak.
- **Boss Lock-Break:** Boss Vaults (`1-5`, `2-5`) open an untimed `BossLockModal` before the first Forge. Spotting the seal word's 3 root letters (`RootSpotter`) breaks the Boss Lock; so does a slotted `مِفْتَاح` for the `fth` lock, or a Forge that hits the Lock with a counter-root tile. While it holds, every Forge scores `×0.4`.
- **First crack only** pays the Vault's Ink reward and raises `highestVaultCleared`. Failing is free: replay instantly, no stamina.

---

## 7. Vetted MVP Content Pack (Zero Hallucinated Arabic)
Cursor & Claude Code MUST import 100% of Arabic strings exclusively from the vetted data below.

### A. 9 Regular Roots (`src/data/mvpLexicon.ts`)
1. `ktb` — `['ك','ت','ب']` — Core: `Write` — Archetype: `DPS`
2. `fth` — `['ف','ت','ح']` — Core: `Open` — Archetype: `Breaker`
3. `alm` — `['ع','ل','م']` — Core: `Know` — Archetype: `Support`
4. `hfz` — `['ح','ف','ظ']` — Core: `Guard` — Archetype: `Tank`
5. `nzr` — `['ن','ظ','ر']` — Core: `Watch` — Archetype: `Scout`
6. `drs` — `['د','ر','س']` — Core: `Study` — Archetype: `Support` *(Chapter 3, §12U)*
7. `jls` — `['ج','ل','س']` — Core: `Sit` — Archetype: `Tank` *(Chapter 3)*
8. `dkhl` — `['د','خ','ل']` — Core: `Enter` — Archetype: `Breaker` *(Chapter 3)*
9. `khrj` — `['خ','ر','ج']` — Core: `Leave` — Archetype: `Scout` *(Chapter 3)*

### B. 37 Vetted Core Words
**Foundational Words vs. Pattern Words (`v0.1.5`):**
- The **7 Foundational Words** (role `verb` / `noun`: `bab`, `kataba`, `kitab`, `fataha`, `alima`, `hafiza`, `nazara`) and the **14 derived pattern words** (role `unit` / `tool` / `place` / `ward`) are all playable Vault hand tiles (base Power `30` Foundational, `40` derived). All count toward `totalWordStars` (`+3 Ink/hr` per star) and completed Root Family mastery (`+5%` Idle Ink).
- The **9** `place` / `tool` / `ward` words can also be slotted as **Workbench Charms** (§10C.5); a slotted charm is a passive modifier and stays in the Forge deck. Only derived pattern words have ceramic levels.
- **Chapter 3 (§12U)** adds 16 words: 5 Foundational (`darasa`, `dars`, `jalasa`, `dakhala`, `kharaja`) and 11 pattern words. They are hand tiles like any unlocked word, but the Workbench Charms stay the 9 Chapter 1–2 words above (the Vaults are parked, §11E). `maktaba` and `katiba` join `ktb`, and `alima_f` joins `alm`: they extend those families once learned, never before (`rootHomeWords`).

**`WordEntity` shape (`src/data/mvpLexicon.ts`):**
```ts
interface WordEntity {
  id: string;                 // e.g. 'katib'
  rootId: RootId | null;      // 'ktb' | 'fth' | 'alm' | 'hfz' | 'nzr' | null
  role: 'verb' | 'noun' | 'unit' | 'tool' | 'place' | 'ward';
  voweled: string;            // 1★ form
  partial: string;            // 2★ form
  unvoweled: string;          // 3★ form
  english: string;
  phraseVoweled: string;      // 1★ context phrase (fully voweled)
  phraseEnglish: string;
  phrasePartial: string;      // 2★ context phrase (vetted verbatim; never computed)
  phraseUnvoweled: string;    // 3★ context phrase = stripHarakat(phraseVoweled), derived at load (never hand-authored)
  phraseTargetIndex: number;  // 0-based whitespace-token index of this word inside phraseVoweled / phrasePartial / phraseUnvoweled
  ttsOverride: string;        // vetted string sent to TTS (verbatim; never computed) = the clean 1★ voweled word since v0.1.7
  pattern?: PatternId;        // derived words only: faail | mifaal | mafal | mafool
  craftInkCost: number | null; // null = not early-craftable (only maktub, miftah, maftuh, malam, malum are non-null)
  lessonId: LessonId;         // free Learn node that unlocks this word
}
```

**Phrase rules:**
- The 3★ phrase is always `stripHarakat(phraseVoweled)` (§8). It is never hand-authored.
- `phraseTargetIndex` is the 0-based whitespace-token index of the target word. It is identical across `phraseVoweled`, `phrasePartial`, and `phraseUnvoweled`, and is what `phrase_fill` blanks out.
- The target token at `phraseTargetIndex` may carry the `الـ` prefix (e.g. `الكِتاب`).

| ID | Root | Role (`Pattern`) | 1★ Voweled | 2★ Partial | 3★ Unvoweled | English | Context Phrase (1★) | Phrase English | Vault use (§10C) | `craftInkCost` | `ttsOverride` | `phrasePartial` (2★) | `phraseTargetIndex` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `bab` | `null` | `noun` | `بَاب` | `باب` | `باب` | Door | `هٰذَا بَاب المَكْتَب` | This is the office door | Hand tile (30) | `null` | `بَاب` | `هذا باب المكتب` | `1` |
| `kataba` | `ktb` | `verb` | `كَتَبَ` | `كَتَب` | `كتب` | He wrote | `كَتَبَ الكَاتِب الكِتَاب` | The writer wrote the book | Hand tile (30) | `null` | `كَتَبَ` | `كَتَب الكاتب الكتاب` | `0` |
| `kitab` | `ktb` | `noun` | `كِتَاب` | `كِتاب` | `كتاب` | Book | `الكِتَاب عَلَى المَكْتَب` | The book is on the desk | Hand tile (30) | `null` | `كِتَاب` | `الكِتاب على المكتب` | `0` |
| `katib` | `ktb` | `unit` (`فَاعِل`) | `كَاتِب` | `كاتِب` | `كاتب` | Writer | `الكَاتِب فِي المَكْتَب` | The writer is in the office | Hand tile (40) | `null` | `كَاتِب` | `الكاتِب في المكتب` | `0` |
| `maktab` | `ktb` | `place` (`مَفْعَل`) | `مَكْتَب` | `مَكتَب` | `مكتب` | Desk / Office | `هٰذَا مَكْتَب الكَاتِب` | This is the writer's desk | Hand tile (40) · Place charm: `+25` per `ktb` tile | `null` | `مَكْتَب` | `هذا مَكتَب الكاتب` | `1` |
| `maktub` | `ktb` | `ward` (`مَفْعُول`) | `مَكْتُوب` | `مَكتُوب` | `مكتوب` | Written / Letter | `هٰذَا كِتَاب مَكْتُوب` | This is a written book | Hand tile (40) · Ward charm: guards the Glaze Streak once | `45` | `مَكْتُوب` | `هذا كتاب مَكتُوب` | `2` |
| `fataha` | `fth` | `verb` | `فَتَحَ` | `فَتَح` | `فتح` | He opened | `فَتَحَ الكَاتِب البَاب` | The writer opened the door | Hand tile (30) | `null` | `فَتَحَ` | `فَتَح الكاتب الباب` | `0` |
| `fatih` | `fth` | `unit` (`فَاعِل`) | `فَاتِح` | `فاتِح` | `فاتح` | Opener | `هٰذَا فَاتِح البَاب` | This is the door opener | Hand tile (40) | `null` | `فَاتِح` | `هذا فاتِح الباب` | `1` |
| `miftah` | `fth` | `tool` (`مِفْعَال`) | `مِفْتَاح` | `مِفتاح` | `مفتاح` | Key | `هٰذَا مِفْتَاح البَاب` | This is the door key | Hand tile (40) · Tool charm: breaks the `fth` Boss Lock, `×1.5` on `fth` / `bab` tiles | `55` | `مِفْتَاح` | `هذا مِفتاح الباب` | `1` |
| `maftuh` | `fth` | `ward` (`مَفْعُول`) | `مَفْتُوح` | `مَفتُوح` | `مفتوح` | Open / Unlocked | `البَاب مَفْتُوح` | The door is open | Hand tile (40) · Ward charm: `+30` on a Boss Lock break | `55` | `مَفْتُوح` | `الباب مَفتُوح` | `1` |
| `alima` | `alm` | `verb` | `عَلِمَ` | `عَلِم` | `علم` | He knew | `عَلِمَ العَالِم وَ الكَاتِب` | The scholar and the writer knew | Hand tile (30) | `null` | `عَلِمَ` | `عَلِم العالم و الكاتب` | `0` |
| `alim` | `alm` | `unit` (`فَاعِل`) | `عَالِم` | `عالِم` | `عالم` | Scholar | `العَالِم فِي المَكْتَب` | The scholar is in the office | Hand tile (40) | `null` | `عَالِم` | `العالِم في المكتب` | `0` |
| `malam` | `alm` | `place` (`مَفْعَل`) | `مَعْلَم` | `مَعلَم` | `معلم` | Landmark | `هٰذَا مَعْلَم مَعْلُوم` | This is a known landmark | Hand tile (40) · Place charm: `+25` per `alm` tile | `60` | `مَعْلَم` | `هذا مَعلَم معلوم` | `1` |
| `malum` | `alm` | `ward` (`مَفْعُول`) | `مَعْلُوم` | `مَعلُوم` | `معلوم` | Known | `هٰذَا الكِتَاب مَعْلُوم` | This book is known | Hand tile (40) · Ward charm: `+30` on a Boss Lock break | `60` | `مَعْلُوم` | `هذا الكتاب مَعلُوم` | `2` |
| `hafiza` | `hfz` | `verb` | `حَفِظَ` | `حَفِظ` | `حفظ` | He guarded | `حَفِظَ الحَافِظ البَاب` | The guardian guarded the door | Hand tile (30) | `null` | `حَفِظَ` | `حَفِظ الحافظ الباب` | `0` |
| `hafiz` | `hfz` | `unit` (`فَاعِل`) | `حَافِظ` | `حافِظ` | `حافظ` | Guardian | `الحَافِظ فِي المَعْلَم` | The guardian is at the landmark | Hand tile (40) | `null` | `حَافِظ` | `الحافِظ في المعلم` | `0` |
| `mahfuz` | `hfz` | `ward` (`مَفْعُول`) | `مَحْفُوظ` | `مَحفُوظ` | `محفوظ` | Protected | `الكِتَاب مَحْفُوظ فِي المَكْتَب` | The book is protected in the office | Hand tile (40) · Ward charm: guards the Glaze Streak once | `null` | `مَحْفُوظ` | `الكتاب مَحفُوظ في المكتب` | `1` |
| `nazara` | `nzr` | `verb` | `نَظَرَ` | `نَظَر` | `نظر` | He looked | `نَظَرَ النَّاظِر مِنَ البَاب` | The watcher looked from the door | Hand tile (30) | `null` | `نَظَرَ` | `نَظَر الناظر من الباب` | `0` |
| `nazir` | `nzr` | `unit` (`فَاعِل`) | `نَاظِر` | `ناظِر` | `ناظر` | Watcher | `النَّاظِر فِي المَنْظَر` | The watcher is at the lookout | Hand tile (40) | `null` | `نَاظِر` | `الناظِر في المنظر` | `0` |
| `minzar` | `nzr` | `tool` (`مِفْعَال`) | `مِنْظَار` | `مِنظار` | `منظار` | Lens / Spyglass | `هٰذَا مِنْظَار النَّاظِر` | This is the watcher's spyglass | Hand tile (40) · Tool charm: `+35` on 2★ / 3★ tiles | `null` | `مِنْظَار` | `هذا مِنظار الناظر` | `1` |
| `manzar` | `nzr` | `place` (`مَفْعَل`) | `مَنْظَر` | `مَنظَر` | `منظر` | View | `هٰذَا مَنْظَر مَعْلُوم` | This is a view we know | Hand tile (40) · Place charm: `+25` per `nzr` tile | `null` | `مَنْظَر` | `هذا مَنظَر معلوم` | `1` |
| `darasa` | `drs` | `verb` | `دَرَسَ` | `دَرَس` | `درس` | He studied | `دَرَسَ الدَّارِس الكِتَاب` | The learner studied the book | Hand tile (30) | `null` | `دَرَسَ` | `دَرَس الدارس الكتاب` | `0` |
| `daris` | `drs` | `unit` (`فَاعِل`) | `دَارِس` | `دارِس` | `دارس` | Learner | `الدَّارِس فِي المَكْتَب` | The learner is in the office | Hand tile (40) | `null` | `دَارِس` | `الدارِس في المكتب` | `0` |
| `dars` | `drs` | `noun` | `دَرْس` | `دَرس` | `درس` | Lesson | `دَرَسَ الدَّارِس الدَّرْس` | The learner studied the lesson | Hand tile (30) | `null` | `دَرْس` | `درس الدارس الدَرس` | `2` |
| `madrasa` | `drs` | `place` (`مَفْعَل`) | `مَدْرَسَة` | `مَدرَسَة` | `مدرسة` | School | `الدَّارِس فِي المَدْرَسَة` | The learner is at the school | Hand tile (40) | `null` | `مَدْرَسَة` | `الدارس في المَدرَسَة` | `2` |
| `maktaba` | `ktb` | `place` (`مَفْعَل`) | `مَكْتَبَة` | `مَكتَبَة` | `مكتبة` | Library | `الكِتَاب فِي المَكْتَبَة` | The book is in the library | Hand tile (40) | `null` | `مَكْتَبَة` | `الكتاب في المَكتَبَة` | `2` |
| `katiba` | `ktb` | `unit` (`فَاعِل`) | `كَاتِبَة` | `كاتِبَة` | `كاتبة` | Female writer | `العَالِمَة كَاتِبَة` | The scholar is a writer | Hand tile (40) | `null` | `كَاتِبَة` | `العالمة كاتِبَة` | `1` |
| `alima_f` | `alm` | `unit` (`فَاعِل`) | `عَالِمَة` | `عالِمَة` | `عالمة` | Female scholar | `العَالِمَة مَعَ الكَاتِب` | The scholar is with the writer | Hand tile (40) | `null` | `عَالِمَة` | `العالِمَة مع الكاتب` | `0` |
| `jalasa` | `jls` | `verb` | `جَلَسَ` | `جَلَس` | `جلس` | He sat | `جَلَسَ الدَّارِس وَ دَرَسَ الكِتَاب` | The learner sat and studied the book | Hand tile (30) | `null` | `جَلَسَ` | `جَلَس الدارس و درس الكتاب` | `0` |
| `jalis` | `jls` | `unit` (`فَاعِل`) | `جَالِس` | `جالِس` | `جالس` | Seated | `الكَاتِب جَالِس فِي المَجْلِس` | The writer is seated in the lounge | Hand tile (40) | `null` | `جَالِس` | `الكاتب جالِس في المجلس` | `1` |
| `majlis` | `jls` | `place` (`مَفْعَل`) | `مَجْلِس` | `مَجلِس` | `مجلس` | Lounge | `العَالِمَة فِي المَجْلِس مَعَ الكَاتِب` | The scholar is in the lounge with the writer | Hand tile (40) | `null` | `مَجْلِس` | `العالمة في المَجلِس مع الكاتب` | `2` |
| `dakhala` | `dkhl` | `verb` | `دَخَلَ` | `دَخَل` | `دخل` | He entered | `دَخَلَ الدَّارِس المَكْتَبَة` | The learner entered the library | Hand tile (30) | `null` | `دَخَلَ` | `دَخَل الدارس المكتبة` | `0` |
| `dakhil` | `dkhl` | `unit` (`فَاعِل`) | `دَاخِل` | `داخِل` | `داخل` | Inside | `الكِتَاب دَاخِل المَكْتَب` | The book is inside the office | Hand tile (40) | `null` | `دَاخِل` | `الكتاب داخِل المكتب` | `1` |
| `madkhal` | `dkhl` | `place` (`مَفْعَل`) | `مَدْخَل` | `مَدخَل` | `مدخل` | Entrance | `الدَّارِس فِي مَدْخَل المَكْتَبَة` | The learner is at the library entrance | Hand tile (40) | `null` | `مَدْخَل` | `الدارس في مَدخَل المكتبة` | `2` |
| `kharaja` | `khrj` | `verb` | `خَرَجَ` | `خَرَج` | `خرج` | He left | `خَرَجَ الدَّارِس مِنَ المَكْتَبَة مَعَ العَالِمَة` | The learner left the library with the scholar | Hand tile (30) | `null` | `خَرَجَ` | `خَرَج الدارس من المكتبة مع العالمة` | `0` |
| `kharij` | `khrj` | `unit` (`فَاعِل`) | `خَارِج` | `خارِج` | `خارج` | Outside | `الدَّارِس خَارِج المَدْرَسَة` | The learner is outside the school | Hand tile (40) | `null` | `خَارِج` | `الدارس خارِج المدرسة` | `1` |
| `makhraj` | `khrj` | `place` (`مَفْعَل`) | `مَخْرَج` | `مَخرَج` | `مخرج` | Exit | `خَرَجَ الدَّارِس مِنْ مَخْرَج المَكْتَبَة` | The learner left through the library exit | Hand tile (40) | `null` | `مَخْرَج` | `خرج الدارس من مَخرَج المكتبة` | `3` |

*Chapter 3 rows (2026-12-13): the 2★ partials and the context phrases are drafted from vetted tokens only, following the Chapter 1–2 partial convention, and await the owner's sign-off (TASKS QA-54). `majlis` keeps the `ma-` place pattern with a short i under its `ل`.*

### C. Glue Words, Acoustic Duels & Mini-Passages
- **6 Glue Words:** `فِي` (*in*), `مِنْ` (*from*), `عَلَى` (*on*), `هٰذَا` (*this*), `وَ` (*and*), `مَعَ` (*with*) since `L3-2`, plus prefix `الـ` (*the*).
  - **Note:** Glue word `مِنْ` appears as `مِنَ` before `الـ` (`نَظَرَ النَّاظِر مِنَ البَاب`). Phrase-token matching must accept this vetted form and must never rewrite it. `مِنَ` plays its own clip, `glue_mina` (`variantClips`, `{glue:min:1}`). Old `L2-4` dropped `مِنْ`: `L3-5` teaches it (§12U).
- **True Cousin vs. Impostor sets** (vetted IDs only; given the anchor, pick the word sharing its root):

  | Set | Lesson | Anchor | True Cousin | Impostors (why they look related) |
  | :--- | :--- | :--- | :--- | :--- |
  | `L1-3-ktb` | `L1-3` | `كَاتِب` (`ktb`) | `مَكْتُوب` (`ktb`) | `مَفْتُوح` (`fth`, shared middle `ت`) · `فَاتِح` (`fth`, shared `فَاعِل` shape) |
  | `L2-2-alm-1` | `L2-2` | `عَالِم` (`alm`) | `مَعْلَم` (`alm`) | `مَكْتَب` (`ktb`, shared `مَفْعَل` shape) · `مَحْفُوظ` (`hfz`) |
  | `L2-2-alm-2` | `L2-2` | `عَلِمَ` (`alm`) | `مَعْلُوم` (`alm`) | `عَلَى` (glue word sharing `ع-ل`, no root) · `نَظَرَ` (`nzr`) |
- **Acoustic Duel 1 (Ch 1):** `حَا` vs `هَا`, `حِي` vs `هِي`.
- **Acoustic Duel 2 (Ch 2):** `عَا` vs `آ`, `عِي` vs `إِي`.
- **Ch 1 Passage (`L1-P`):** `هٰذَا بَاب المَكْتَب. الكَاتِب فِي المَكْتَب. الكِتَاب عَلَى المَكْتَب.` *(kept verbatim so its clip keys stay stable; since §12L, `L1-P` reads its owner-vetted story instead)*
- **Ch 2 Passage (`L2-P`):** `هٰذَا مِفْتَاح البَاب. فَتَحَ الفَاتِح البَاب وَ الكِتَاب مَفْتُوح. العَالِم فِي المَعْلَم وَ الكِتَاب مَحْفُوظ.`
- **Ch 3 Story (`L3-P`, §12U):** `دَخَلَ الدَّارِس المَكْتَبَة` · `العَالِمَة فِي المَجْلِس مَعَ الكَاتِب` · `جَلَسَ الدَّارِس وَ دَرَسَ الكِتَاب` · `خَرَجَ الدَّارِس مِنَ المَكْتَبَة مَعَ العَالِمَة` (the reader shows `وَ دَرَسَ` joined as one tile, `وَدَرَسَ`, with its own clip `wa_darasa`).

### D. Explicit Lesson-by-Lesson Map (`src/data/mvpCurriculum.ts`)
Every lesson is 100% free on the Learn path and nodes unlock sequentially in table order. Chapter 1 (`v0.1.7`, §11) is four hand-scripted nodes: `L1-1`–`L1-3` are **guided** lessons (Preview → Teach & Spot → Contrast Practice → Payoff) whose steps and copy live in their manifests in `src/data/lessons/` (§12), and `L1-P` is the guided Chapter 1 reading. `L2-1`, `L2-2`, `L2-3` and `L2-4` are guided 12-beat lessons with their own manifests (§12N, §12O, §12P, §12Q); Chapter 3 (`L3-1`–`L3-5`, `L3-P`) follows the same shape (§12U). Saves from the old Chapter 1 map (`L1-1a`–`L1-1c`, `L1-2`–`L1-4`) are migrated by `normalizeLessonIds` (§11). Lesson Ink per node is defined in §6.
| Node ID | Chapter | Title | Letters / Focus | Words Unlocked | Featured Exercises |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `L1-1` | Ch 1 | Your First Three Words *(~4–6 min)* | `ب ت` (same shape, dots), `ا` (long ā, non-connecting), `ك` shape-shifter spotlight, fatha + kasra | `bab`, `kataba`, `kitab` | Dot-Placer, connect-or-break, letter spot, word build, vowel contrast, payoff run |
| `L1-2` | Ch 1 | One New Letter, Three New Words *(~4–6 min)* | `م` spotlight; patterns `فَاعِل` / `مَفْعَل` / `مَفْعُول` (`و`, damma, long ū) on `ك-ت-ب`; glue `فِي` + `الـ` | `katib`, `maktab`, `maktub` | letter spot, sound contrast, Analogy Mirror, `root_spotter`, meaning match, phrase payoff |
| `L1-3` | Ch 1 | Opening Doors *(~4–6 min)* | `ف ح`; root `ف-ت-ح`; decode `فَاتِح` / `مَفْتُوح` from known patterns; Tool pattern `مِفْعَال` | `fataha`, `fatih`, `maftuh`, `miftah` | letter spot, decode-before-told, audio pick, True Cousin (`L1-3-ktb`), `phrase_fill`, sentence payoff |
| `L1-P` | Ch 1 | Chapter 1 Reading | i-pair card (`ـِ` · `ي` · `ـِي`); sight word `هٰذَا`; a 4-sentence story on `ك-ت-ب` + `ف-ت-ح`, read as a progressive story with the Root lens (§12L, §12T) | — *(Bonus +40 Ink)* | listening picks, pattern transfer, sight word, framing card, 4 sentence beats (2 light story checks), victory read, Chapter 1 family stack |
| `L2-1` | Ch 2 | Sound of `ع` & Scholars (`ع-ل-م`) *(~4–6 min, guided, §12N)* | `ع` (deep throat, same spot as `ح`; `أَلَم` vs. `عَلَم` ear contrast) + `ل` (the `ا` look-alike trap); glue `وَ` | `alima`, `alim` | letter spot, word build, decode, Analogy Mirror, sound contrast, `root_spotter`, payoff run, phrase payoff, `مَعْلُوم` teaser |
| `L2-2` | Ch 2 | Landmarks & Knowledge *(~4–6 min, guided, §12O)* | the middle `ـعـ` + `مَفْعَل` + `مَفْعُول` on `ع-ل-م` | `malam`, `malum` | letter spot (joined tiles), decode ×2, spell by ear, Analogy Mirror, sound contrast, `root_spotter`, payoff run, phrase payoff, 3-root pattern grid |
| `L2-3` | Ch 2 | Guardians (`ح-ف-ظ`) *(~4–6 min, guided, §12P)* | heavy `ظ` (`ذَلَّ` vs. `ظَلَّ` ear contrast) + the start / middle `حـ` `ـحـ` (the `/learn` summary names no game terms, §12L) | `hafiza`, `hafiz`, `mahfuz` | letter spot ×2 (joined tiles), spell by ear, decode ×2, Analogy Mirror, `root_spotter`, payoff run, phrase payoff, `ح-ف-ظ` family |
| `L2-4` | Ch 2 | The Lookout (`ن-ظ-ر`) *(~4–6 min, guided, §12Q)* | `ن` (start / middle `نـ` `ـنـ`) + `ر` (non-connecting) + the sun-letter blend (`الكَاتِب` vs. `النَّاظِر` = *an-nāẓir*) | `nazara`, `nazir`, `manzar` (`minzar` stays a parked Vault Tool charm) | letter spot (joined tiles), spell by ear, decode ×2, blend contrast, `root_spotter` on `النَّاظِر`, payoff run, phrase payoff, `ن-ظ-ر` family stack |
| `L2-P` | Ch 2 | Courtyard Reading II *(~3–4 min, §12R, §12T)* | a three-sentence scene on `ن-ظ-ر`, `ح-ف-ظ` and Chapter 1, read one sentence at a time (joined `وَالكَاتِب`) | — *(Bonus +60 Ink)* | framing card, 3 sentence beats (2 light story checks), victory read (whole-story audio, Root lens, Show / Hide English), Chapter 2 family stack |
| `L3-1` | Ch 3 | The Study Root *(~4–6 min, guided, §12U)* | `د` (non-connecting) + `س`; root `د-ر-س` | `darasa`, `daris`, `dars` | connect-or-break, letter spot, spell by ear, decode, Analogy Mirror, sukun callout, `root_spotter` on `الدَّارِس`, payoff run, phrase payoff, `د-ر-س` family stack |
| `L3-2` | Ch 3 | The Quiet Ending *(~4–6 min, guided)* | `ة` (the quiet a ending); place and person words with `ة` on `د-ر-س`, `ك-ت-ب`, `ع-ل-م`; glue `مَعَ` | `madrasa`, `maktaba`, `katiba`, `alima_f` | decode ×3, letter spot, `root_spotter`, Analogy Mirror, sound contrast, payoff run, phrase payoff, 3-root stack |
| `L3-3` | Ch 3 | The Lounge *(~4–6 min, guided)* | `ج`; root `ج-ل-س`; `مَجْلِس` keeps the `ma-` place pattern with a short i | `jalasa`, `jalis`, `majlis` | letter spot, spell by ear, decode ×2, sound contrast, connect-or-break, `root_spotter`, payoff run, phrase payoff (joined `وَدَرَسَ`), `ج-ل-س` family stack |
| `L3-4` | Ch 3 | Inside the Door *(~4–6 min, guided)* | `خ` (start from `ح`, one dot on top; `حَال` vs. `خَال` ear contrast); root `د-خ-ل` | `dakhala`, `dakhil`, `madkhal` | letter spot, Dot-Placer, spell by ear, pattern note (`دَاخِل` next to `جَالِس`), decode, sound contrast, `root_spotter`, payoff run, phrase payoff, `د-خ-ل` family stack |
| `L3-5` | Ch 3 | Out Through the Exit *(~4–6 min, guided)* | no new letters; root `خ-ر-ج`; glue `مِنْ` / `مِنَ` | `kharaja`, `kharij`, `makhraj` | letter spot, spell by ear, decode ×2, Analogy Mirror, `root_spotter`, payoff run, phrase payoff ×2, `خ-ر-ج` family stack |
| `L3-P` | Ch 3 | Morning at the Library *(~3–4 min, §12T, §12U)* | a four-sentence scene on the four Chapter 3 roots, read one sentence at a time (joined `وَدَرَسَ`) | — *(Bonus +60 Ink)* | framing card, 4 sentence beats (each with a light story check), victory read, Chapter 3 family stack |

### E. Word-Forge Vaults (`src/data/mvpVaults.ts`, §10C)
Each Vault carries an explicit integer `vaultIndex` (`1..10`). `highestVaultCleared` (§6) stores the highest cracked `vaultIndex` (`0` = none). Every Vault has a hidden `×2` Lock multiplier. Early Vaults (`1-1`–`1-3`) are 2-Forge tutorials with Meaning and Whisper Locks only and no Redraw; `1-4`–`2-5` give 3 Forges + 1 Redraw and add Root Chain Locks (and the Boss Locks). Targets were calibrated (`v0.1.5` stabilization) so a careful reader cracks each Vault (≥ 90%, the final boss ≥ 80%) at 1★ Lv 1 with suggested charms, while random clicking rarely does (≤ 25% in the two tutorial Vaults `1-1`/`1-2`, ≤ 5% after) — `scripts/test-vault-engine.ts` enforces both.

| `vaultIndex` | Vault | Name | Lock | Target | Forges / Redraw | Boss Lock (seal word · counter-root) | Reward | Lock per Forge |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `1` | `1-1` | First Step | Meaning | `420` | 2 / 0 | — | `+35 Ink` (Unlocks M2) | Meaning · Meaning |
| `2` | `1-2` | Courtyard Dust | Whisper | `460` | 2 / 0 | — | `+40 Ink` | Whisper · Whisper |
| `3` | `1-3` | Shadow Scribe | Meaning | `460` | 2 / 0 | — | `+45 Ink` | Meaning · Whisper |
| `4` | `1-4` | Locked Hallway | Root Chain | `560` | 3 / 1 | — | `+50 Ink` | Meaning · Root Chain · Whisper |
| `5` | `1-5` | **Boss: The Sealed Gate** | Whisper | `600` | 3 / 1 | `مَفْتُوح` · `fth` · `×0.4` while it holds | `+100 Ink` (Unlocks M4) | Whisper · Root Chain · Meaning |
| `6` | `2-1` | Outer Steps | Root Chain | `660` | 3 / 1 | — | `+60 Ink` | Root Chain · Meaning · Whisper |
| `7` | `2-2` | Whispering Arch | Whisper | `680` | 3 / 1 | — | `+65 Ink` | Whisper · Root Chain · Whisper |
| `8` | `2-3` | Stone Sentinel | Meaning | `700` | 3 / 1 | — | `+70 Ink` | Meaning · Root Chain · Meaning |
| `9` | `2-4` | Archive Guard | Root Chain | `720` | 3 / 1 | — | `+80 Ink` | Root Chain · Whisper · Root Chain |
| `10` | `2-5` | **Boss: The Silent Archive** | Meaning | `720` | 3 / 1 | `مَعْلُوم` · `alm` · `×0.4` while it holds | `+150 Ink` | Meaning · Root Chain · Whisper |

---

## 8. Audio Pipeline & Cursive Morph Choreography

### Audio (`src/lib/audio.ts` + `scripts/generate-audio.ts`)
- `.env.local.example` defines `ELEVENLABS_API_KEY=` and `ELEVENLABS_VOICE_ID=`.
- `scripts/generate-audio.ts` runs via `npx tsx scripts/generate-audio.ts`. It imports `src/data/mvpLexicon.ts` and `src/data/mvpCurriculum.ts` directly and never keeps its own copy of any Arabic string.
- It sends each word's vetted `ttsOverride` from §7B **verbatim** to ElevenLabs (`v0.1.7`: `eleven_v4` by default, `--model=` to override; `language_code: "ar"`; `stability: 0.70`, `similarity_boost: 0.75`, `style: 0.0`). `ttsOverride` now equals the clean voweled form (no added sukun or period). Isolated words, glue words, duel syllables, letters and passage tokens are sent with carrier **context** — `previous_text: "الكلمة هي "`, `next_text: " وهي كلمة عربية."` (`TTS_CONTEXT` in `mvpLexicon.ts`) — so they get finished, falling prosody without the context being voiced. Phrases, sentences and passages are sent plain. The script never computes or appends harakat itself.
- **Slice mode (`--slice`, opt-in with `--keys`; off by default since the v0.1.8 audio pass, §12E, because harakat throw off the character alignment and slices cut mid-syllable):** the word is voiced inside `الكلمة هي {word}، والآن نكمل.` via `/with-timestamps`, its span is found in the character alignment (`wordSpan`), and ffmpeg cuts it out (30 ms head pad, 60 ms tail pad, 20 ms fade-out). If ffmpeg is missing (not on PATH and no `FFMPEG_PATH`), those clips fall back to context mode with a one-line warning.
- It also sends each 1★ phrase, glue word, acoustic-duel syllable, mini-passage, **each passage sentence** (`passage_{lesson}_s{n}`), **each passage word that has no clip of its own** (the `الـ` forms, `passage_{lesson}_s{n}_w{m}`, deduped by text) and **each isolated letter taught in Lessons 1–2** (`letter_{name}`: `ب ا ك ت م و ف ح ع ل ظ ن ر` + duel `ه`; each sends its vetted `tts` syllable from `LETTER_NOTES` — the letter + fatha, e.g. `بَ`, and `آ` for alif — because a bare letter made the voice guess a vowel that came out too deep), writing `/public/audio/{id}.mp3` and `/public/audio/{id}_phrase.mp3` (and keyed clips for the rest), skipping files that already exist. `--keys=a,b` limits a run to those clips, `--force` regenerates them (e.g. `--force --keys=bab,kitab,katib,maktab,maktub`), `--model=` picks the model, `--slice` slices every `--keys` clip, and `--dry-run` lists each clip's mode without calling the API.
- Runtime fallback chain: `/audio/{key}.mp3?v=9` (`AUDIO_VERSION` in `audio.ts`, `7` since §12M, `8` since §12N's Beat 2 redesign, `9` for the joined `wa_al_katib` clip and the re-cut `glue_wa` / `letter_ayn`; the version param busts stale caches after re-voicing) → `/api/tts` → `window.speechSynthesis` (`ar-SA`) behind a singleton `AbortController` mutex. Static clips play through one shared `<audio>` element that the first tap anywhere unlocks (iOS Safari); if a play is still refused, Speaker buttons switch to Terracotta "Tap to hear". If a clip falls back to `speechSynthesis` and the device has no Arabic voice, a quiet inline notice says so. Audio is tap-to-play only (§12C). In Vaults, audio plays only for Whisper Locks (player-triggered, plus once when a new Whisper Lock appears only if "Auto-play listening drills" is on) and the Boss Lock-Break cue (max 1 cue per `2500ms`).

### Harakat Normalization (`src/engine/arabicUtils.ts`)
- `stripHarakat()` removes all Arabic tashkeel/harakat: `U+064B–U+065F` (tanwin, fatha, damma, kasra, shadda, sukun and extended marks), `U+0610–U+061A`, `U+06D6–U+06ED`, **and** the dagger alif `U+0670`, so `هٰذَا` normalizes cleanly to `هذا`.
- It is the only sanctioned way to derive unvoweled text (3★ phrases, answer matching). It never adds or reorders letters.

### Cursive Morph (`src/components/morph/CursiveMorphStage.tsx`)
1. Isolated ceramic letter tiles slide together (non-connectors `ا د ذ ر ز و` show a crisp flat left stopper edge; connectors show an open golden notch).
2. RTL baseline reveal of the authentic `Scheherazade New` glyph synced with a golden ligature bridge pulse across joints.
3. Delayed *nuqat* accent pulse strictly after the baseline sweep finishes, synced to audio onset: the dotted letters in the joined word pulse gold, and the matching letter chips shown below the joined word light up gold so learners connect each *nuqat* to the finished word (same font glyphs, zero hand-drawn paths).
4. All Arabic renders through `ArabicText` (`dir="rtl"`, `unicode-bidi: isolate`, `leading-[1.9]`).

---

## 9. Folder Structure & QA Harness (`?dev=1`)

```text
scripts/
├── generate-audio.ts           # ElevenLabs static MP3 generator (npx tsx; --keys / --force / --dry-run)
├── test-sprint1-engines.ts     # engines + vetted content vs SPEC (incl. base-letter clusters)
├── test-sprint2-lessons.ts     # plans, pacing, curriculum option audit, الـ alignment, Mastery Test
└── test-vault-engine.ts        # vaultSim rules, zero dead hands, calibration, v1 → v2 migration
src/
├── app/
│   ├── globals.css             # Tailwind v4 @theme inline + Tactile Ceramic tokens
│   ├── layout.tsx              # Google Fonts + NavShell + DevQaDrawer
│   ├── page.tsx                # Home (Smart Launchpad)
│   ├── learn/
│   │   ├── page.tsx            # Chapter Path (+ PC Lesson Preview pane)
│   │   └── [lessonId]/page.tsx # Full-screen LessonRunner (deep-linkable, e.g. /learn/L1-1?dev=1)
│   ├── roots/page.tsx          # Root Garden (5 Roots) + Everyday Words shelf / PC Split Codex
│   ├── battle/page.tsx         # Word-Forge Vaults (/vaults redirects here)
│   └── api/tts/route.ts        # ElevenLabs fallback route
├── components/
│   ├── ceramic/                # 6 locked primitives: SurfacePlate, CeramicButton, WordTile,
│   │                           #   CustomGlyph, ProgressBar, ArabicText
│   ├── nav/                    # NavShell + SettingsDrawer
│   ├── morph/                  # CursiveMorphStage
│   ├── lesson/                 # LessonRunner, TeachBeat, PlacementGate, QuickReviewModal, exercises
│   ├── roots/                  # RootDetailInspector, EarlyCraftModal, EverydayWordsShelf
│   ├── vault/                  # VaultArena, VaultPlay, Workbench, HandTile, BossLockModal
│   └── dev/                    # DevQaDrawer (?dev=1)
├── data/
│   ├── mvpLexicon.ts
│   ├── mvpCurriculum.ts
│   └── mvpVaults.ts
├── engine/
│   ├── arabicUtils.ts
│   ├── fsrsEngine.ts
│   ├── idleEconomy.ts
│   ├── lessonPlan.ts           # teach-first planners (Teacher)
│   ├── vaultSim.ts             # pure Word-Forge Vault simulation
│   └── workbench.ts            # Auto-Slot charm suggestions
├── lib/
│   ├── audio.ts
│   └── uiLabels.ts
└── store/
    ├── storage.ts              # schemaVersion 2, migrateV1ToV2(), normalizeState()
    └── useBadraStore.ts        # monotonic milestones, hasHydrated
```

### QA Harness (`?dev=1`) & Dev Mode
Hidden unless opted in (`?dev=1`, or the Settings gesture below): 1-click buttons to jump to Milestone `0 / 1 / 2 / 3 / 4`, add `+500 Ink`, fast-forward idle clock `+6h`, force `6 FSRS cards due`, switch `UI Tier 1 / 2 / 3`, and `Reset all progress` (two taps: `Reset all progress` → `Confirm reset?`; clears every `badra…` localStorage key, resets the store to the fresh-player state, closes the drawer and routes to `/`).

**Dev Mode (Unlock All)** (`src/store/devMode.ts`, kept out of `GameState`): the drawer opens only after an opt-in, either `?dev=1` (per tab; `?dev=0` hides it) or five quick taps on the Settings title. Its prominent **Dev Mode (Unlock All)** switch is off by default and is persisted in its own `badra-dev-mode` localStorage key, so a phone reload stays in Dev Mode. While it is on:
- A slim **DEV MODE** pill with a one-tap **Exit Dev** shows under the app header and inside the lesson header. Exit Dev turns Dev Mode off, hides the drawer and drops `?dev` from the URL.
- `/learn` opens every node. Nodes the learner hasn't reached are marked "Unlocked (Dev)", and checkmarks stay only on real completions (`lessonAccess()` in `src/engine/devAccess.ts`).
- Any lesson deep link opens as an ungraded **dev preview**: free Back / Next like Replay Mode, a **Step jumper** (`1 / 12 · …`, `queueJump`), and nothing completed, unlocked, reviewed or awarded. Finishing offers the next lesson in path order.
- `/roots` opens before Milestone 2 and shows every root family. Roots and words the learner hasn't grown are labeled "Dev preview", and locked words get a tap-to-play button.
- The drawer adds quick links to `/learn`, `/roots` and `/battle`; Vaults stay out of the learner nav.

Turning Dev Mode off re-checks the real locks at once: a dev-only lesson returns to `/learn`, and an unlocked one restarts as a normal run. Progress, FSRS cards and completion are never touched. "Reset all progress" keeps the Dev Mode setting.
---

## 10. v0.1.5 Playtest Overhaul: Teach-First Lessons, Final-Ba Audio & Word-Forge Vaults

### A. Teach-First Interactive Lessons (No Cold Guessing)
- **Teach -> Touch -> Build Rule:** Never quiz a learner on an unintroduced letter, vowel, dot rule, joining rule, or root. Every new concept begins with a concise **Micro-Teach Beat** (showing the isolated shape/rule + audio + plain-English explanation) before asking the learner to act on it.
- **Hands-On Mechanics Replace Passive MCQs:**
  - **Dot-Placer (`SoundDotMatch` upgrade):** Render a bare ceramic letter base (`ٮ` or `ح`/`ع` family tile) and let the learner tap the dot zone (below, above, 1/2/3 dots) or hear the target sound rather than guessing arbitrary text options.
  - **Live Letter Hinge (`JoinOrBreak` upgrade):** Show two adjacent ceramic tiles with a toggleable seam (`Golden Bridge` vs. `Stopper Wall`) so learners physically test whether `ا د ذ ر ز و` connect forward or break.
  - **RTL Word Builder Tray (`MorphCraft` & `L1-1` upgrade):** Tap ceramic tiles in Right-to-Left order (`ب` -> `ا` -> `ب`) to snap them into live cursive script, or tap the 3 root letters into the glowing slots of a Word Shape mold.
  - **Paced `L1-1` Onboarding:** Teach `ب` + `ا` -> build `بَاب` first; then `ك` + `ت` -> build `كَتَبَ` -> `كِتَاب` -> reveal `ك-ت-ب` root -> forge `كَاتِب` & `مَكْتَب` -> phrase & blind audio check.

### B. Final-`ب` ElevenLabs Audio Fix *(superseded in `v0.1.7`, §11D: clean `ttsOverride` + `eleven_v4` context / slice mode)*
- For isolated words ending in `ب` (`bab`, `kitab`, `katib`, `maktab`, `maktub`), set `ttsOverride` to end with a clean period instead of a trailing voiced-stop sukun that drags out (`بَاب.`, `كِتَاب.`, `كَاتِب.`, `مَكْتَب.`, `مَكْتُوب.`).
- Configure `scripts/generate-audio.ts` to support `--force` (or `--keys=...`) to regenerate specific clips cleanly using `eleven_multilingual_v2` with `stability: 0.70`, `similarity_boost: 0.75`, and `style: 0.0` (no trailing vocal-fry exaggeration).

### C. Word-Forge Vaults (Replacing the Auto-Battler)
- **Mental Model:** Instead of words fighting "Ink Drops," players crack **Sealed Vaults** across **3 Forges** (turns) + **1 Redraw** per Vault by playing real unlocked Arabic Word Tiles from their Hand and slotting **Workbench Charms** (Places, Tools, Wards).
- **Anti-Random-Click Guardrails:**
  1. **Arabic-Only Hand Tiles During Vaults:** Hand tiles display Arabic script (`1★` voweled, `2★` partial, `3★` unvoweled phrase) + Star/Root markers—**no English gloss** on hand tiles during active Vault play. The Vault displays the objective (Meaning Lock, Audio Whisper Lock, or Root Chain Lock) and target score.
  2. **Strict Budget & Glaze Streak:** Each Vault has `3 Forges` and `1 Redraw`. Hitting a Lock or chaining 2+ words of the same Root raises the **Glaze Streak** (`×1.0` -> `×1.5` -> `×2.5`). Missing a Lock or playing an off-target tile burns 1 Forge and resets Glaze Streak to `×1.0` (free instant replay on Vault failure—zero stamina timers).
  3. **No Hover/Preview Lock-Spoiling:** Pre-Forge preview shows only structural base/star/charm math; **Lock multipliers (`?×`) resolve upon committing `Forge`** so players read the Arabic rather than probing preview numbers.
  4. **Real Words Only:** Players play real unlocked words from their Hand (never inventing fake root+mold strings).
  5. **Workbench Charms:** Up to 3 active Charms slotted from unlocked `place` (`مَكْتَب` = `+25` Power per `ktb` word; `مَعْلَم` = `+25` Power per `alm` word; `مَنْظَر` = `+25` Power per `nzr` word), `tool` (`مِفْتَاح` = auto-breaks `fth` Boss Lock + `×1.5` on `fth`/`bab`; `مِنْظَار` = `+35` Power on `2★`/`3★` tiles), and `ward` (`مَحْفُوظ` / `مَكْتُوب` = protects Glaze Streak once per Vault; `مَفْتُوح` / `مَعْلُوم` = `+30` Power when breaking a Boss Lock).

### D. Rules as Built (`v0.1.5`)
**Teach-first planner (`src/engine/lessonPlan.ts`):**
- Every step declares the concepts it needs (`letter:ب`, `vowel:kasra`, `dots:beh`, `join:ا`, `root:ktb`, `pattern:faail`, `sounds:duel1`, `cousins`, `word:katib`). A `Teacher` inserts a Micro-Teach card (or a Root Reveal) for anything not yet taught, in the order letters → joining rule → dot rule → vowel marks → root → Word Shape → sounds → cousins. A test walks the whole path in order and fails if any step needs an untaught concept (Early Craft included).
- Micro-Teach cards: **Letters** (shape, name, sound, the example word with the letters marked, audio) · **Joining rule** (the six never-join letters, the example word letter by letter with stopper / notch edges) · **Dot rule** (the bare base and each family member's dots) · **Vowel marks** (the example word's letters, each captioned fatha / kasra / damma / sukun / long ā / long ū) · **Word Shape** (the mold + its plain-English meaning) · **Sounds** (the duel's two letters + every syllable to hear) · **Cousins** · **Glue words**.
- Dot families: `ٮ` → `ب` (1 below), `ت` (2 above), `ث` (3 above); `ح` → `ح` (none), `ج` (1 below), `خ` (1 above); `ع` → `ع` (none), `غ` (1 above). Dot-Placers run in `L1-1` (`ب`, `ت`) and `L1-3` (`ح`); `L2-3` dropped its `ح` review in §12P; `L2-1` dropped its `ع` Dot-Placer and Acoustic Duel 2 in §12N. The base glyphs and sibling letters come from these vetted families.
- RTL Word Builder: the tray holds the word's own letter + vowel clusters, scrambled (never pre-solved); taps that aren't the next letter bounce. Root-slot Forge: the tray holds the 3 root letters plus up to 2 of the word's own shape letters (or one letter from another vetted root). A build is graded correct only with zero bounces; a missed build re-queues once at the end, like every graded step. FSRS grades still come only from the Deploy & Bloom blind-audio check.
- Blind-audio and phrase foils prefer words the learner already knows.

**Vault math (`src/engine/vaultSim.ts`):**
- **Hand:** 5 tiles drawn (seeded) from every unlocked word, slotted charms included; played tiles go to a discard that reshuffles in when the draw pile runs out.
- **Lock per Forge** follows the Vault's `lockKinds` (§7E) and is always answerable from the current hand (zero dead hands: on the opening deal, every refill and every Redraw): Meaning (role + English meaning of a hand tile, e.g. "Action: He opened", "Object: Key", "Place: Desk / Office", "State: Open / Unlocked", "Person: Writer"), Whisper (a hand tile's audio), or Root Chain (a root with 2+ hand tiles; 1 if none has 2). A Lock rarely repeats a past target.
- **A Forge hits** when it contains the Lock's target and every other tile shares the target's root (Meaning / Whisper), or every tile is from the Lock's root and there are at least `minTiles` (Root Chain). Anything else is a miss.
- **Tile Power** = `round((base × star × level + flat charm power) × charm multiplier)`; base `30` Foundational / `40` derived; star `1.0 / 1.45 / 2.0`; level `1 + 0.10 × (level − 1)` (derived words only).
- **Score:** hit = `round(Σ tile power × lockMultiplier (×2, hidden) × glaze × sealFactor)`; miss = `0`. Glaze applies its value from before the Forge, then climbs one step on a hit, plus one more for a 2+ same-root chain (max `×2.5`). A miss resets it to `×1.0` unless a glaze-guard Ward absorbs it (once per Vault; two guards don't stack).
- **Redraw** (once, Vaults `1-4`+ only): swap the selected tiles, or the whole hand if none are selected; a fresh Lock is always drawn so a redraw never hints at the old answer.
- **Boss Lock:** `sealFactor = 0.4` while it holds. It breaks before the first Forge if the seal word's root is spotted or a `مِفْتَاح` charm is slotted (`fth` only), or as a Forge lands that hits with a counter-root tile (that Forge scores in full). A lock-breaker Ward adds `+30` to the score when it breaks.
- **Cracked** as soon as the score reaches the target; **held** when the 3rd Forge misses it. Replay is free and instant.
- **Charm gating:** M1 Places, M2 Wards, M3 Tools; slots open 1 / 2 / 3 at M1 / M2 / M3 (max 3). Charms are passive and stay in the deck. `L1-2` (`FIRST_ROOT_LESSON_ID`; `L1-1c` before `v0.1.7`) auto-slots `مَكْتَب`; Placement auto-slots `مَكْتَب` + `مَكْتُوب`. "Auto-slot best charms" picks the Key for the `fth` boss, the Place matching your biggest root family, and one guard Ward.
- **Saves:** `schemaVersion: 2`. `migrateV1ToV2()` (`src/store/storage.ts`) keeps all learning progress (`unlockedWords` with `starTier` / `level` / `fsrsCard`, `completedLessonIds`, `ink`, `lastInkClaimAt`, `boostExpiresAt`, `milestone`, the tier override, `soundEnabled`); its board's Places / Ward / Tools become charms (respecting gating and slots) and `highestStageCleared` becomes `highestVaultCleared`. It never throws: unreadable data falls back to a fresh state.

### E. `v0.1.5` Stabilization Pass (rules as built)
- **Sub-lessons (superseded by §11B):** `L1-1` → `L1-1a`, `L1-1b`, `L1-1c`, +25 Ink each on first completion. Milestone 1 = `L1-1c` complete. `normalizeState()` maps a saved `L1-1` to all three, and `/learn/L1-1a` is the deep link for the first lesson.
- **Lesson checks only use words already built:** blind-audio foils in lessons come from known words only (2 options in `L1-1a`, where only 2 words exist).
- **Unicode:** `letterClusters()` groups text by code point into `[base, ...marks]`; every index (`getRootLetterMask`, `RootSpotter`, Dot-Placer position) is a cluster index, so shadda + vowel order never shifts it. `splitDefiniteArticle()` and `isSunLetterArticle()` split / read existing text only. `letterForms()` builds Start / Middle / End strips with the invisible zero-width joiner (U+200D) only — no tatweel, no added letters.
- **iOS-safe highlights:** `ArabicSegments` (in `ArabicText.tsx`) recolors marked clusters with `color` only — never font-weight, padding, background, opacity or display — so WebKit keeps one cursive run.
- **Hydration:** the store exposes `hasHydrated`; storage- and time-dependent UI (claimable Ink, an active boost, counters, Vaults, Roots, Learn) renders a fixed-height placeholder until it is true.
- **Keyboard scoping:** key layers are ordered by render; a modal layer blocks everything beneath it; `Space` is native when focus is on a button / link / field.
- **Passage meanings** (`sentenceEnglish` in `mvpCurriculum.ts`) are composed from the vetted glosses; `L1-P` reuses the vetted `phraseEnglish` lines verbatim.

## 11. v0.1.7: Scheherazade Font, Human Chapter 1 Rewrite, Intro & ElevenLabs v4 Audio

### A. Font
- `src/app/layout.tsx` loads `Scheherazade_New` (`next/font/google`, weights 400 / 700, subsets `arabic` + `latin`, `display: swap`) as `--font-arabic`. `globals.css` maps it to `--font-scheherazade` (Tailwind `font-scheherazade`) and to `[lang="ar"]`. `ArabicText` uses it for both variants, so every Arabic string in the app shares one font. Amiri and Noto Naskh Arabic are removed.

### B. Chapter 1 (four guided nodes)
- **Path:** `L1-1` → `L1-2` → `L1-3` → `L1-P` → `L2-1` … (`order` 1–4, Chapter 2 is 5–9). `FIRST_ROOT_LESSON_ID = "L1-2"` (Milestone 1) and `FIRST_TOOL_LESSON_ID = "L1-3"` (Milestone 3).
- **Copy** *(superseded in `v0.1.8`, §12A: manifests + `promptTemplates.ts`; `lessonCopy.ts` and `test-lesson-copy.ts` are deleted)***:** every learner-facing line of Chapter 1 and the intro lived verbatim in `src/data/lessonCopy.ts`. Steps carry a `copy` object (`intro`, `prompt`, `wrongHint`, `onCorrect`, `reveal`); `CopyText` renders Arabic tokens inside copy through `ArabicText`. `scripts/test-lesson-copy.ts` checks the file against the brief line by line.
- **Planner:** `chapterOnePlan(lessonId)` in `lessonPlan.ts` builds each guided lesson from new step kinds — `story` (teach card), `letter_spot` (one letter's shape on its own vs. joined, highlighted in a known word), `listen_contrast`, `analogy` (Analogy Mirror: place the long vowel into a gap), `decode` (read a new word from a known pattern before being told), `meaning_pick`, `payoff_run` (read every lesson word in a row; feeds per-word FSRS attempts) and `comprehension`. Teach → Touch → Build still applies: story cards declare what they teach and `stepConcepts` checks every graded step.
  - `L1-1`: `ب`/`ت` share a shape and differ by dots → `ا` (long ā, non-connecting) → connect-or-break → `ك` spotlight → fatha / kasra → build and hear `بَاب`, `كَتَبَ`, `كِتَاب` → payoff run.
  - `L1-2` (superseded by §12H): `م` spotlight → patterns `كَاتِب` / `مَكْتَب` / `مَكْتُوب` (`و`, damma, long ū) on `ك-ت-ب` → sound contrast → Analogy Mirror → spot the root → meaning match → phrase payoff (`فِي` + `الـ`).
  - `L1-3`: `ف`, `ح` → root `ف-ت-ح` → decode `فَاتِح` and `مَفْتُوح` from known patterns → `مِفْتَاح` (Tool pattern) → True Cousin (`L1-3-ktb`) → phrase fill → payoff.
  - `L1-P` *(superseded by §12L)*: glue `هٰذَا` / `عَلَى` and a `الـ` reminder → the Chapter 1 passage one sentence at a time with Show / Hide English → one comprehension check.
- **Migration:** saves store `curriculumVersion` (`CURRICULUM_VERSION = 2`; missing = the old map). `normalizeLessonIds` maps old IDs through `LEGACY_CHAPTER_1` (`L1-1b`/`L1-1c` → `L1-1`; old `L1-2`/`L1-3` → `L1-1` + `L1-2`; old `L1-4` → `L1-1`–`L1-3`; `L1-1a` alone gives no credit). `schemaVersion` stays `2`. `next.config.ts` redirects `/learn/L1-1a|b|c` → `/learn/L1-1` and `/learn/L1-4` → `/learn/L1-3`.
- **Placement** now marks `L1-1` + `L1-2` complete (same 6 words, `+60 Ink`, Milestone 2).

### C. Intro (`/learn/intro`) *(removed in `v0.1.8`, §12B)*
- `GameState.hasSeenIntro` (default `false`; `normalizeState` sets it `true` for any save with progress, so returning players never see it). Opening `/learn/L1-1` before the intro redirects to `/learn/intro`.
- Three steps: (1) `كَتَبَ`, `كَاتِب`, `مَكْتَب` with the shared root letters highlighted and "Hear the three words"; (2) guess a word's meaning by ear; (3) a short "how lessons work" card ending in **Start Lesson 1** → `/learn/L1-1`. Exiting or finishing calls `markIntroSeen`. The Learn page has a **Replay intro** link.

### D. ElevenLabs Audio
- `ttsOverride` equals the clean voweled form for all 21 words (no added sukun, no trailing period); §10B is superseded.
- Model `eleven_v4` (`--model=` overrides), `language_code: "ar"`, voice settings 0.70 / 0.75 / 0.0. Isolated clips (word, glue, duel, letter, token) send `previous_text` / `next_text` from `TTS_CONTEXT`; `/api/tts` sends the same request.
- `generate-audio.ts --slice` (default for `bab`, `kitab`, `katib`, `maktab`, `maktub` until the v0.1.8 audio pass; now opt-in, §12E) voices the word in a carrier sentence via `/with-timestamps` and cuts it with ffmpeg (30 ms / 60 ms pads, 20 ms fade); without ffmpeg it falls back to context mode with a one-line warning (§8).
- `AUDIO_VERSION = 4` (`6` since the `v0.1.8` audio pass, §12E).

### E. Vaults Parked
- `VAULTS_PARKED = true` in `src/lib/featureFlags.ts` hides the Vaults tab, the Home Practice / Boss / Workbench CTAs, the boss-ready hero state and the lesson-summary Vault CTA. `/battle`, `vaultSim.ts`, `mvpVaults.ts` and the Vault tests are unchanged; `/battle` still renders by URL, and the `?dev=1` drawer links to it. Set the flag to `false` to restore §10C as written.

## 12. v0.1.8: Entity Schema, Lesson Manifests, Tap-to-Play Audio, Vowel Pair Cards & ffmpeg-static

### A. Entities, manifests and shared copy
- **Entities** (`src/data/entities/`): `letters.ts` (19 letters: glyph, name, sound, dots, `connectsLeft`, `forms` built with ZWJ only, vetted `tts` syllable or `null`), `vowels.ts` (short marks, long-vowel displays, the 3 vowel pairs and their syllable slices), `roots.ts`, `patterns.ts` and `lexicon.ts` (words, phrases, passages re-exported from `mvpLexicon.ts` / `mvpCurriculum.ts`). Every Arabic string is still vetted text or a pure slice of it (§11, CLAUDE.md guardrail 2).
- **Manifests** (`src/data/lessons/{lessonId}.ts`, `LESSON_MANIFESTS` in `index.ts`): each lesson is an ordered list of `StepSpec`s (`types.ts`) that only reference entity IDs — teach specs (`teach_letter`, `teach_vowel_pair`, `teach_join`, `pattern_intro`, `root_reveal`, `phrase_read`, `passage_read` …) and practice specs (`dot_place`, `connect_break`, `letter_spot`, `audio_pick`, `vowel_contrast`, `word_build`, `analogy_mirror`, `root_spot`, `decode_word`, `guess`, `meaning_pick`, `phrase_fill`, `cousin_check`, `comprehension`, `payoff` …). A spec may add `note`, `hint`, `onCorrect` or `reveal` only where it adds something the template can't. A manifest also holds its `wrapUp` line.
- **Shared copy** (`src/data/promptTemplates.ts`): `PROMPT_TEMPLATES` (one prompt per practice kind, `{{param}}` filled by `fillTemplate`), `TEACH_TEMPLATES` (eyebrow / title / body per teach card) and `LESSON_UI` (Play audio, Play again, feedback lines, retry). Copy tokens (`{word:x}`, `{letter:id}`, `{vowel:..}`, `{root:..}`, `{glue:..}`, `{article}`) resolve to vetted Arabic in `src/data/copy.ts` and render through `CopyText` → `ArabicText`.
- **Compiler** (`compileManifest` / `compileLesson` in `lessonPlan.ts`): turns specs into `LessonStep`s, runs the `Teacher` (any missing teach card is auto-inserted and reported as `autoTaught`) and the pacing cap. `LessonRunner` never branches on a lesson ID; adding a lesson means adding a manifest.
- **`npm run validate`** (`scripts/validate-content.ts`) checks entities (glyphs vetted, forms, dots, `connectsLeft` vs. non-connectors, slices), audio keys (well-formed, MP3 on disk, in `index.json`), every copy line (no typed Arabic, no unfilled `{{}}`, tokens resolve, no banned metaphors, sentence case; since the L1-1 gold-standard pass there is no length cap or filler list, §12G), every manifest (references exist, compiles, zero `autoTaught`, unique step IDs, pacing) and every step (one unambiguous correct option, answers match the entities), and that `LessonRunner` mentions no lesson ID. It exits non-zero on any error or warning.

### B. Lesson flow (intro removed)
- The 3-step intro, `IntroFlow`, `/learn/intro` and `GameState.hasSeenIntro` are removed. `next.config.ts` redirects `/learn/intro` → `/learn/L1-1`; `normalizeState` drops `hasSeenIntro` from old saves, so every save goes straight to its next lesson. The Learn page's "Replay intro" link and the Dev drawer's intro button are gone.
- **`L1-1`** *(superseded by the 12-beat blueprint, §12G)* opened with a one-sentence preview ("In this lesson you'll learn to read بَاب (door), كَتَبَ (he wrote) and كِتَاب (book).") and ends with (1) a **root reveal** of `ك-ت-ب` over `كَتَبَ` and `كِتَاب`, which also says that everyday words like `بَاب` are learned on sight, then (2) an **ungraded ear guess** on `مَكْتُوب` (one tap, never re-queued, no FSRS signal).
- The connect rule teaches `ا` with the vetted slices `بَا` (joined) vs. `اب` (a gap after alif).
- Planner order: `L1-1` 17 steps (14 since §12G), `L1-2` 12 (12 again since §12H), `L1-3` 10, `L1-P` 4 (12 since §12L, 11 since §12T), `L2-1` 14 (12 since §12N), `L2-2` 11 (12 since §12O), `L2-3` 14 (12 since §12P), `L2-4` 21 (12 since §12Q), `L2-P` 5 (7 since §12R, 6 since §12T) — all with zero auto-inserted teach cards.

### C. Tap-to-play audio
- No sound plays on mount. Audio plays only from a Speaker / Play button tap or `Space`. Listening drills (`audio_pick`, sound duels, `guess`, decode) show a prominent **Play audio** button that turns into **Play again** after the first play; the latency clock starts at the first play. `CursiveMorphStage` animates silently and has a **Hear it** button.
- **Settings → "Auto-play listening drills"** (`GameState.autoPlayDrills`, default **off**): when on, a listening drill (and a new Vault Whisper Lock) plays its sound once as it opens.

### D. Vowel pair cards
- `VowelPairCard` teaches each long vowel in 3 tap-to-play parts: the short vowel (fatha / damma / kasra), the letter on its own (`ا` / `و` / `ي`, with a Non-connecting badge where it applies), and together as the long vowel, each with vetted example syllables or words.
- Placement: the **a**-pair in `L1-1` (before the connect rule); the **u**-pair in `L1-2` right before `مَكْتُوب` (the مَفْعُول pattern); the **i**-pair left `L1-2` in §12H and opens `L1-P` since §12L (labels `Short 'i'` · `On its own, makes a 'y' sound` · `Combined`, side by side like the a- and u-pairs).

### E. Audio clips and ffmpeg-static
- `generate-audio.ts` derives its clip list from the entities and finds ffmpeg as `FFMPEG_PATH` → `ffmpeg-static` → `PATH`. With `ffmpeg-static` installed, slice mode cut all 5 carrier clips with no warnings: `bab` 1.250–1.740 s, `kitab` / `katib` / `maktab` 1.250–1.900 s, `maktub` 1.410–2.140 s.
- New clips: `letter_ya` (`يَ`) and the vowel-pair syllables `syl_taa` (`تَا`), `syl_tu` (`تُ`), `syl_tuu` (`تُو`), `syl_ki` (`كِ`).
- **Audio pass (slicing off):** ElevenLabs' character timestamps drift on harakat, so the ffmpeg slices cut mid-syllable. Slicing is now opt-in (`--slice --keys=…`) and every clip is voiced on its own (`eleven_v4`, `language_code: "ar"`, 0.70 / 0.75 / 0.0, `TTS_CONTEXT` previous / next text). Re-voiced this way: `bab`, `kataba`, `kitab`, `katib`, `maktab`, `maktub`, `letter_ba` (`بَ`), `letter_ta` (`تَ`), `letter_alif` (`آ`), `letter_kaf` (`كَ`), `syl_taa` (`تَا`), `syl_ki` (`كِ`). `generate-audio.ts` refuses any letter clip that isn't letter + fatha (alif = `آ`). `AUDIO_VERSION = 6`.

### F. UI copy
- UI labels use sentence case except proper nouns (Vault, Boss Vault, Quick Review, Root Garden, Ink, Practice Vault, lock and vault names, lesson titles, nav tabs): e.g. `Start lesson`, `Next lesson`, `Word pattern`, `Idle reward`, `Recent roots`, `Auto-slot best charms`, `Root foundation`, `Raw clay`, `No redraw`, `Reset all progress`. Correct / wrong feedback is `That's it.` / `Not quite. The right answer is highlighted.`

### G. Lesson 1-1: the 12-beat gold-standard lesson
- **Copy is verbatim.** Every L1-1 line is the product owner's human-written copy, unchanged. Arabic inside it is written as copy tokens that resolve to the same vetted text. The joined `كـ` resolves to `ك` + ZWJ, the project's only start-form spelling. `test-sprint2-lessons.ts` compares each compiled line with the brief. The validator no longer caps sentences or words and no longer bans "filler" phrases; it still checks tokens, IDs, options and sentence case. `Badra` is an allowed proper noun.
- **Beats** (14 compiled steps, zero auto-inserted teach cards):
  1. Welcome & preview: tap-to-hear tiles `بَاب` / `كَتَبَ` / `كِتَاب`.
  2. `ب` & `ت`: the bare base shape plus two tappable letter cards (`letter_ba`, `letter_ta`).
  3. Dot check: `ب` (one dot below), then `ت` (two dots above).
  4. `ا` and the gap rule (`بَا` vs. `اب`), then one connect-or-break check on `ا` + `ب`.
  5. The a-pair vowel card: three cards side by side (`ـَ` "Short 'a'" `تَ` · `ا` "Vertical letter" `آ` · `ـَا` "Combined" `تَا` `بَاب`).
  6. Build `بَاب`.
  7. The `ك` / `كـ` spotlight, then tap `ك` in `كَتَبَ`.
  8. Contrast `كَتَبَ` vs. `كِتَاب`, with a kasra callout (`كِ` · `ـِ` "A dash underneath is a short 'i'.").
  9. Build `كَتَبَ`.
  10. Blind payoff: `بَاب`, `كِتَاب`, `كَتَبَ`, Arabic-only tiles. This is the lesson's only FSRS signal.
  11. Root reveal: `ك-ت-ب` in gold.
  12. Teaser guess on `مَكْتُوب` (Written / Door / Key), with the root in gold. It is ungraded and never scheduled.
- **Reusable features this added:**
  - spec `prompt` (the instruction when `note` is a spotlight's intro);
  - `callout` on `vowel_contrast` / `audio_pick` (`VowelCalloutPlate`), whose vowel counts as taught by that step;
  - `fixedOrder` on fixed-option picks;
  - `tone: "gold"` on `root_reveal`;
  - `teach_letter` without `wordId` (no example word), with letters as tap-to-hear ceramic cards;
  - an optional `label` on vowel-pair parts: a pair whose parts all have labels renders as three columns, so the u- and i-pairs keep their rows;
  - the connect-rule card introduces its letter;
  - the Dot-Placer speaker plays the letter's own clip, falling back to the word (fixes QA-21);
  - the guess shows the known root in gold;
  - the listening-contrast eyebrow is now "Sound contrast".
- Every other lesson compiles to exactly the same plan as before this pass.

### H. Lesson 1-2: the 12-beat blueprint, lesson Back button & dev reset
- **Copy is verbatim** (same rule as §12G): every L1-2 line is the product owner's brief. `مـ` resolves to `{start:mim}` and `مَـ` to `{cluster:maktab:0}` (cluster 0 of `مَكْتَب` + ZWJ, a pure split). The a-pair's `ا` card now reads "No consonant sound of its own—it's a vowel helper that stretches 'a'".
- **Beats** (12 compiled steps, zero auto-inserted teach cards):
  1. Preview: tap-to-hear tiles `كَاتِب` / `مَكْتَب` / `مَكْتُوب`.
  2. Person pattern: Analogy Mirror, place `ا` in `كَتَبَ` → `كَاتِب`; a right answer plays `كَاتِب` on the Check tap. Teaches `فَاعِل`.
  3. Sound contrast `كَاتِب` vs. `كِتَاب` (listed order), with the verbatim wrong-answer hint.
  4. `م` / `مـ` spotlight (one line, no separate intro), then tap `مـ` in `مَكْتَب`.
  5. Place pattern: spell `مَكْتَب` from its bare letters `م ك ت ب`, right to left. Teaches `مَفْعَل`.
  6. The u-pair card in three columns (`ـُ` "Short 'u'" `تُ` · `و` "On its own, makes a 'w' sound" · `ـُو` "Combined" / "Stretches 'u' into a long 'ū'." `تُو` `مَكْتُوب`).
  7. Result pattern: tap the root letters in `مَكْتُوب` (with a Hear the word button), verbatim reveal. Teaches `مَفْعُول`.
  8. Meaning match: "desk or office" among `كَاتِب` / `مَكْتَب` / `مَكْتُوب`, Arabic-only tiles with speaker icons; picking a tile (tap or number key) plays it.
  9. Spell `كَاتِب` from its bare letters `ك ا ت ب`.
  10. Blind payoff, rounds in order `مَكْتَب`, `كَاتِب`, `مَكْتُوب`: the only FSRS signal for the three new words.
  11. Phrase payoff: `الكَاتِب فِي المَكْتَب`, tap any word, Show / Hide English. Introduces `فِي` and `الـ`.
  12. Word family: all five `ك-ت-ب` words, root letters in gold, tap-to-hear.
- The i-pair card is no longer in `L1-2` (it goes to `L1-P` later). No later lesson needed it: every other lesson compiles to the same plan.
- **Reusable features this added:**
  - `word_build` `tiles: "letters"`: spell any word (pattern words too) from its bare letters; such a build requires only the letters, not the vowel marks (the voweled word appears in the morph);
  - `teachesPattern` on `word_build` / `analogy_mirror` / `root_spot`: the step's own copy explains its word's pattern, so it teaches it;
  - `payoff` `inOrder`: rounds in the listed order (options still shuffled);
  - a shape-shifter spotlight given only a `prompt` shows no separate intro;
  - `{cluster:word:i}` copy token (`joinedCluster()`, ZWJ only);
  - `useChoiceExercise` `onChecked` (runs inside the Check tap);
  - the root spotter takes an optional `audioKey` (Hear the word); meaning-match tiles show a speaker icon and play on key picks too.
- **Lesson Back button** (`LessonRunner` header, next to Exit): hidden on the first step and on the summary. It stops any sound and steps back one item, which remounts fresh. A step answered again keeps its first attempt for grading (`useStepQueue` never overwrites it) and never queues a second retry, so FSRS grades, completion and Ink are counted once.
- **Dev reset** (`?dev=1` drawer): `Reset all progress` → `Confirm reset?` → `dev.reset()` (fresh `createInitialState()`, every `badra…` localStorage key removed) → drawer closes → `/`.


### I. Glossary tooltips & the L1-1 / L1-2 vowel and pattern copy
- **Glossary** (`src/data/entities/glossary.ts`): the single source for the nine terms the copy names: fatha, kasra, damma, sukun, alif, waw, ya, root, pattern. Each entry has `id`, `displayName`, `arabicSymbol?`, a one-sentence `shortDef` (the product owner's text, verbatim), an `example` and an optional `audioKey` that names an existing clip. Every Arabic string is read from vetted data: the marks (`MARK_DISPLAY`, `SUKUN_DISPLAY`), letter glyphs, the `ك-ت-ب` root letters, the `فَاعِل` template, vetted words, glue words and pure cluster slices.

  | Term | Symbol | Example | Clip |
  |---|---|---|---|
  | fatha | `ـَ` | `تَ` (ta) | `letter_ta` |
  | kasra | `ـِ` | `كِ` (ki) | `syl_ki` |
  | damma | `ـُ` | `تُ` (tu) | `syl_tu` |
  | sukun | `ـْ` | `كْ` in `مَكْتَب` (mak-tab) | `maktab` |
  | alif | `ا` | `بَاب` (bāb) | `bab` |
  | waw | `و` | `مَكْتُوب` (maktūb) | `maktub` |
  | ya | `ي` | `فِي` (fī) | `glue_fi` |
  | root | `ك - ت - ب` | `كَتَبَ`, `كِتَاب`, `كَاتِب` | none |
  | pattern | `فَاعِل` | `كَاتِب` (writer) | `katib` |
- **Copy tokens:** `{termId}` renders the entry's `displayName`, and `{termId|label}` renders a custom label (e.g. `{root|roots}`, `{pattern|patterns}`). A glossary token has no colon, so `{root}` is the term and `{root:ktb}` the root letters. `{{param}}` template slots never match.
- **Rendering:** `CopyText` → `GlossaryText` renders each term as a `GlossaryTerm`:
  - a `span role="button"` with a dotted underline (`underline decoration-dotted underline-offset-4`), green when open;
  - **desktop:** opens on hover or focus, and closes on pointer leave (after 140 ms, kept open while the pointer is in the card), on blur, or on Escape;
  - **click / tap:** toggles a pinned card, with `stopPropagation` so nothing behind it reacts;
  - **one card at a time:** an outside tap or opening another term closes it;
  - **Escape:** a capture-phase listener closes the card without opening the lesson's exit dialog.
- **Card:** portaled to `<body>`, `fixed`, `z-30` (above lesson cards, below the `z-40` lesson overlays, exit dialog and drawers), `min(288px, 100vw - 16px)` wide, clamped 8 px from the edges, below the term or flipped above it.
  - It's a flat elevated `SurfacePlate` with the name, the symbol (Scheherazade, via `ArabicText`), the definition and the example row.
  - It never plays on open. The speaker button appears only when the entry has an `audioKey` and plays only on tap.
- **Intro plates:** a manifest step given both `note` and `prompt` now compiles `copy.intro` (the note), shown on a flat plate above the exercise (any step except the shape-shifter spotlight, which places its own intro).
- **Copy (verbatim):**
  - **L1-1:**
    - the a-pair card ("A {fatha} ({vowel:fatha}) is a short 'a'. Put an {alif} …");
    - the sound contrast prompt and its kasra callout;
    - `{root|roots}` in the root reveal.
  - **L1-2:**
    - the preview's `{root}` and the contrast hint ("…the {alif} comes right after the first letter…");
    - the person, place and result pattern explanations, now intros above their exercises, which keep their prompts;
    - the u-pair card ("A {damma} … a {waw} …");
    - `{root}` / `{pattern|patterns}` in the wrap-up.
  - The brief's joined shapes (`كـ`, `تِـ`, `مَـ`, `كْـ`, `تُـ`) are `{start:kaf}` / `{cluster:word:i}` tokens, joined with ZWJ.
- **Validator:** it fails on an unknown `{termId}`, an empty or padded label, and an entry whose `audioKey` isn't in the audio manifest. It checks each definition like copy, and terms count as their labels in the sentence-case checks. There is still no length cap.
- Only `L1-1` and `L1-2` compile differently; every other lesson's plan is unchanged.

### J. Logical-order phrase audio, semantic letter highlights, letter names & the مَفْتُوح deduction
- **"Hear the whole phrase"** (phrase step, e.g. `L1-2` beat 11):
  - It plays each word's own clip, one after another, in logical reading order. The words are `splitArabicTokens()` of the vetted phrase: index 0 is spoken first and shown rightmost by `dir="rtl"`, and the array is never reversed for layout.
  - The word playing is marked on its tile, an ink outline on a sand background (`PLAYING`); its Arabic stays neutral ink, because gold and green mean root and pattern (§12T).
  - Tapping a word, Back, or leaving the step cancels the run at once, and a stale run never clears a newer highlight.
  - `src/lib/phrasePlayback.ts` (`phraseWords`, `playPhrase`, `PHRASE_GAP_MS` = 250) takes its player as an argument, so the order is unit-tested.
  - The single phrase MP3 is no longer used by this button. It stays in the manifest.
- **Semantic highlights:** `letterRoles(word, rootLetters, template?)` gives every base-letter cluster (0-indexed in reading order) a role:
  - `prefix`: a leading `الـ`, two clusters;
  - `root`: the template's ف / ع / ل slots when the vetted template lines up with the word, otherwise the root letters matched in order;
  - `pattern`: every other letter of a rooted word (e.g. the `مَـ` and `و` of `مَكْتُوب`);
  - `plain`: a rootless word.

  `wordLetterRoles(wordId)` reads the root and template from the entities. `getRootLetterMask`, the root spotter, the build morph, the root reveal, the guess and the new pattern cards all use these roles. For all 21 vetted words the template and in-order results agree (unit-tested).
- **Pattern cards:** a pattern-teaching step (`teachesPattern`) with an intro shows its word under the explanation, with the pattern letters in `--learn` and a "Pattern letters" key. This replaces the removed inline `(… + …)` formulas.
- **Letter names in the glossary:** `ba` (`ب`), `ta` (`ت`), `kaf` (`ك`), `mim` (`م`).
  - Each uses the product owner's definition.
  - Examples: `بَاب`, `كَتَبَ`, `كِتَاب`, `مَكْتَب`.
  - The speaker plays the letter clip (`letter_ba` …, `audioOf: "letter"`, labelled "Hear ba").
  - A definition is a copy line: Arabic only as tokens (`{start:kaf}`), never another term.
- **Copy (verbatim):**
  - **L1-1:** letter names in beats 2, 3 and 4; the `ك` spotlight is one line.
  - **L1-2:**
    - the preview and the `م` spotlight name `mim`;
    - the three pattern explanations, with no inline formulas;
    - the root-spot prompt and reveal use `{kaf}`, `{ta}`, `{ba}`, `{mim}`, `{waw}`, `{pattern}`.
- **`مَفْتُوح` deduction** (`L1-2` beat 13, after the gold word family):
  - It's an ungraded `guess` with:
    - `compareWith: "maktub"`: both words stacked, the same pattern clusters (0 and 3) in `--learn`;
    - `newRoot`: the copy introduces `ف - ت - ح`, and it requires only `word:maktub`;
    - English `choices` ("Opened", "Opener", "A place for opening"; the first is right, in fixed order).
  - The `maftuh` clip plays on tap only. It's never re-queued, graded or scheduled: `maftuh` and `root:fth` stay untaught until `L1-3`, and nothing about it is saved.
- Only `L1-1` and `L1-2` compile differently; every other lesson's plan is unchanged.

### K. One shared root-highlight rule, inline word popovers & the Lesson 1-3 blueprint
- **Why `ك` didn't light up:** the vetted data and the role masks were always right. The Cursive Morph (every `word_build`) lit its letter chips and its word pulse gold by **dots** (`hasNuqat`), and the chips stayed gold after the run. So after building `كَتَبَ`, `مَكْتَب` or `كَاتِب`, `ت` and `ب` showed gold while the dotless `ك` (and `ح`, `م`) stayed plain. Root color was also split: gold in the root reveal and guess, green in tiles, the morph and the root spotter (the same green as pattern letters). `CousinsCard` matched root letters ad hoc, so it would also mark a pattern `م`.
- **One shared rule:** `getWordClusterRoles(word, rootLetters, { template?, templates? })` in `src/engine/arabicUtils.ts` (pure).
  - It works by base-letter cluster. A tatweel `U+0640` and the ZWJ / ZWNJ ride on the letter before them, so `مَـ` is one cluster.
  - Letter variants are normalized before matching (`normalizeArabicLetter`: `ک ڪ` → `ك`, `ی ى` → `ي`, `ٱ` → `ا`).
  - A leading `ال` is `prefix` and is never a root letter.
  - A vetted template decides the roles only when both its ف / ع / ل slots (the root) and its own letters (`م`, `ا`, `و`) line up with the word, so the `مَـ` / `مِـ` prefixes are `pattern`. Otherwise the root letters are matched from the end of the word backwards.
  - `letterRoles` and `getRootLetterMask` are thin wrappers. `wordLetterRoles(wordId)` tries the word's own template, then every vetted template. `wordClusterRoles(text, root)` (`patterns.ts`) is the version for text with no word id.
  - It is unit-tested on the brief's 12 words, including `الكَاتِب`, `المَكْتَب` and `الكِتَاب` (phrase tokens).
- **One color per role:** `ROLE_TONE` (`ArabicText.tsx`): root = `--gold-lip`, pattern = `--learn`.
  - `ArabicRoles` renders a role list as color-only spans, so it stays Safari-safe.
  - Every consumer uses it: `WordTile`, the morph, the root spotter (picks in gold; after Check, roots gold and pattern green), the root reveal, the guess / decode word, `PatternWord`, `CousinsCard`, and every "root" label.
  - The morph's dot pulse is now only a transient bounce. When done, the word and its chips settle to their roles, so `ك` and `ح` light gold.
  - `PatternWord showRoot` adds the gold root letters and a "Root letters" key. It is off on root-spotter intros, so the answer isn't shown.
  - A kasra stays with its letter's cluster (atomic, Safari-safe), so in `فَاتِح` the kasra takes its root letter's gold.
- **Inline word popovers:** `{wordref:id}`.
  - `{word:id}` stays plain Arabic, because the locked `L1-1` / `L1-2` manifests use it on drill targets.
  - The trigger is the whole word with a dotted underline. It uses the shared `InlinePopover`, the glossary's own interaction (hover / focus on desktop, tap on touch, viewport-clamped, `Escape` / outside tap closes, one open at a time, never auto-plays). `GlossaryTerm` now uses the same component.
  - The card (`WordRef`, data from `src/data/entities/wordRef.ts`) shows:
    1. the transliteration (built from the vetted harakat and `LETTERS[].latin`) — the meaning;
    2. a tap-to-play speaker for the word's clip;
    3. a right-to-left strip of its letters on their own with sound labels (`ā` / `ū` / `ī` for long vowels), root letters gold.
  - Spoiler rule: popovers go on supporting words only. The validator (`wordRefSpoilers`) fails when a graded step or guess shows a popover for its target, an option or a payoff word. It also fails when a `{word:}` / `{wordref:}` token names an unknown word or a word with no clip. Popover tokens count as Arabic in the sentence-case checks.
- **Glossary:** `fa` (`ف`, "Makes an 'f' sound. A small loop with one dot on top.") and `hha` (`ح`, shown as "ḥa", "Makes a crisp, breathy 'h' from deep in your throat. No dots."). Both use `فَتَحَ` (*fataḥa*) as the example and play `letter_fa` / `letter_hha`.
- **`L1-3`: 12 beats, verbatim copy:**
  1. preview tiles (`فَتَحَ فَاتِح مِفْتَاح مَفْتُوح`);
  2. `ف` / `ح` letter cards;
  3. `ف` next to `فـ`, then tap it in `فَتَحَ`;
  4. spell `فَتَحَ` (new generic `teachesRoot`: teaches `ف-ت-ح`);
  5. graded deduction `فَاتِح` under `{wordref:katib}`: `decode_word` gains `compareWith` and English `choices` (Opener / Opened / Key);
  6. place `ا` in `{wordref:fataha}`;
  7. root spotter on `مَفْتُوح` (popover only on `{wordref:maktub}`);
  8. spell `مِفْتَاح`, which teaches the Tool pattern (`مِـ` and `ا` green, root gold);
  9. `مِفْتَاح` vs `مَفْتُوح` by ear;
  10. blind payoff of all four words (the FSRS signal);
  11. phrase `البَاب مَفْتُوح`;
  12. `family_compare` (new generic story): `ك-ت-ب` next to `ف-ت-ح` in matching pattern rows, every word tap-to-hear, roots gold and patterns green.

  It has zero auto-taught cards. `L1-3` teaches the same concepts as before, and every other lesson compiles exactly as before.

### L. Lesson 1-P: the 12-beat Chapter 1 finale, the i-pair card & the read-along story
- *Its story beats (6–12) are superseded by the progressive story in §12T.*
- **Manifest** `src/data/lessons/L1-P.ts`, 12 beats, every line of the owner's brief verbatim (Arabic as tokens):
  1. preview tiles `كَاتِب`, `مِفْتَاح`, `بَاب`, `مَكْتَب`, `كِتَاب`;
  2. the i-pair card: `ـِ` *Short 'i'* (`كِ`, `syl_ki`) · `ي` *On its own, makes a 'y' sound* (`letter_ya`) · `ـِي` *Combined: Stretches 'i' into a long 'ī'.* (`فِي`, `glue_fi`), three cards side by side;
  3. `listen_pick` (new): hear `فِي`, pick it from `فِي` / `فَاتِح` (Arabic-only tiles, prominent Play);
  4. `read_check` (new) pair: `كَاتِب` and `فَاتِح` side by side, roots gold, patterns green, tap to hear, the micro-key; pick "A person who does the action";
  5. `هٰذَا` on sight: a tap-to-hear card under the intro, then a 2-tile `listen_pick` (`هٰذَا` / `فِي`). The step teaches `glue:hatha` (`introduces`), so Chapter 2 compiles exactly as before;
  6–9. `read_check` on each story sentence: every word tap-to-hear, "Hear the whole sentence" word by word in logical order with the playing word marked, three English choices;
  10. `story_read` with `fullPassage` and `highlight` (since §12S): all four sentences, every word tap-to-hear, one "Hear the full passage", one Show / Hide English (hidden at first) and "Highlight roots & patterns" (off at first, the key only while it is on). It comes after the four sentence checks, so no English shows before them;
  11. payoff `كِتَاب`, `مِفْتَاح`, `مَكْتُوب` (graded; the FSRS signal);
  12. `family_compare` with `extras`: `ك-ت-ب` (`كَتَبَ`, `كَاتِب`, `مَكْتُوب`, `مَكْتَب`, `كِتَاب`) next to `ف-ت-ح` (`فَتَحَ`, `فَاتِح`, `مَفْتُوح`, `مِفْتَاح`) in rows aligned by pattern, then "Everyday words": `بَاب`, `الـ` (a flat tile: no clip of its own; a tap-to-hear tile since §12M), `فِي`, `هٰذَا`.
- **The story** (owner-vetted, `LessonNode.story` in `mvpCurriculum.ts`, `STORIES` in `entities/lexicon.ts`), in reading order:
  - `فَتَحَ الكَاتِب البَاب` — The writer opened the door.
  - `هٰذَا البَاب مَفْتُوح` — This door is open.
  - `الكَاتِب فِي المَكْتَب` — The writer is in the office.
  - `الكِتَاب المَكْتُوب فِي المَكْتَب` — The written book is in the office.

  Every word is vetted text (a word, a glue word, a passage or phrase word) or, for `المَكْتُوب`, `ال` + a vetted word (owner-approved). The old `L1-P` passage stays in the data unchanged, so no clip key moves.
- **Audio:** a story word plays an existing clip (word, glue or passage word with the same text). Story words come after every passage word in the token map, so only `المَكْتُوب` gets a new clip, `story_L1-P_s3_w1`. It is listed in `CLIPS_AWAITING_VOICE` (`audioManifest.ts`): it plays through `/api/tts`, then the device voice, until `generate-audio.ts` voices it; the validator accepts its missing MP3 and fails once the MP3 exists (drop the entry then). Whole-sentence playback skips a word whose clip is only unavailable and still cancels when another sound cuts in.
- **Reading checks are ungraded** (like `guess`): feedback after Check, never re-queued or scheduled, so four in a row never trips the pacing cap. `listen_pick` is graded.
- **FSRS:** `completeLesson` also reviews attempts on words taught earlier that are already unlocked (L1-P's payoff); it never unlocks a word this way.
- **Glossary:** `hatha` (`هٰذَا`, "A common sight word meaning 'this'.", example `هٰذَا البَاب` — this door, a pure split of story sentence 2, clip `glue_hatha`): 18 entries.
- **`/learn`:** the `L2-3` summary reads "One new letter, ẓāʼ, and a root about guarding: he guarded, a guardian, and protected." No Chapter 2 step changed.

### M. Pausal TTS endings, padded clips (v7), the `al` clip, pattern-aligned family rows & every copy slot checked

- **Pausal TTS text (generator only):** `scripts/generate-audio.ts` sends every isolated noun, adjective, `الـ` form and passage / story word in its pausal form (*waqf*): a sukun on a final bare consonant plus a full stop (`بَابْ.`, `البَابْ.`, `المَكْتُوبْ.`), so the voice stops on the consonant instead of adding a case vowel ("al-bābi"). Past-tense verbs keep their final fatha (`كَتَبَ.`), vowel-final words only get the full stop (`فِي.`, `هٰذَا.`, `عَلَى.`), and letters stay letter + fatha (`بَ.`). The vetted data, the clip manifest and every displayed string are untouched; the generator refuses TTS text that adds anything but a final sukun and a full stop. The prosody framing (`TTS_CONTEXT`) is unchanged: after the full stop, `next_text` starts a new sentence, so it no longer pulls the word into a case ending.
- **Clip finishing:** every exported MP3 is re-encoded through ffmpeg with 100 ms of clean trailing silence (`apad`) and no silence trimming, so browsers and iOS Safari never swallow a short clip's final consonant release. Opt-in slices keep a 30 ms head pad and a 150 ms tail pad past the last character (clamped to the source length) with a 25 ms fade-out. ffmpeg is now required (the `ffmpeg-static` devDependency).
- **Re-voiced (`eleven_v4`, context mode):** the 10 Chapter 1 words, all 8 `الـ` word clips (`passage_L1-P_s0_w2`, `_s1_w0`, `_s2_w0`, `passage_L2-P_s0_w2`, `_s1_w1`, `_s2_w0`, `_s2_w2`, `story_L1-P_s3_w1`), `glue_fi`, `glue_hatha`, `glue_ala`, the new `al` and the 9 Chapter 1 letters (31 clips). `story_L1-P_s3_w1` is voiced, so `CLIPS_AWAITING_VOICE` is empty. `AUDIO_VERSION = 7` (it was already `6`).
- **`al`:** the article on its own gets a clip, `al` (kind `article`, text `DEFINITE_PREFIX.tts` = `أَلْ`, owner-supplied, TTS only; the UI always shows `الـ`). The `{al}` glossary card has a speaker for it (tap only), and the `الـ` tile in a `family_compare` wrap-up and on the glue teach card is a tap-to-hear button like `فِي` and `هٰذَا`.
- **Family rows:** `family_compare` aligns strictly by pattern (`familyPatternRows`): verbs share an "Action (verb)" row, each word pattern has its own row labeled with its `tagLabel` and a `rowCue` copy line (Person: `ا` after the 1st root letter · Already done: `مَـ` + `و` · Place: `مَـ` · Tool: `مِـ` + `ا`, in pattern green), a root with no word for a row shows an empty dashed slot, and words with no taught pattern come last ("More words": `كِتَاب`). In `L1-P` beat 12, `مَكْتَب` (Place) and `مِفْتَاح` (Tool) are on separate rows; `L1-3`'s comparison (manifest unchanged) gets the same labeled rows.
- **Copy slots:** `L1-P` names its words with `{wordref:id}` popovers and `هٰذَا` with `{hatha}` (same text, now dotted popovers). Vowel-card labels and explanations render through `CopyText`. The validator walks every string in a manifest step at any depth (any key that isn't an ID field is copy: footnotes, captions and subtexts added later are checked like `note` / `hint`) and every field of each compiled step's copy: tokens, glossary terms, sentence case, typed Arabic, game terms and roots named by meaning everywhere; `Arabic (English)` glosses in manifest copy (the shared, vetted templates are exempt).

### N. Lesson 2-1: the 12-beat Chapter 2 opener, the hard-letter standard & the `أَلَم` / `عَلَم` ear contrast

- **Hard-letter standard (CLAUDE.md, "Hard Arabic Letters & Transliteration Standard"):** a sound English lacks is taught by anchoring it to a sound already taught (`ع` is the voiced twin of `ح`, same throat spot) plus a physical cue, never IPA jargon, never as "the 'a' sound", never a plain-English fake (`alim`) or chat numerals (`3alim`). One symbol per sound: `ع` → `ʿ` (`LETTERS.ayn.latin`, one character; *ʿalima*, *ʿālim*, *maʿlūm*, *maʿlam*; root label `ʿ-L-M`), `ح` → `ḥ`, `خ` / `غ` → `kh` / `gh`, `ق` → `q`, `ص ض ط ظ` → `ṣ ḍ ṭ ẓ`, long vowels `ā ī ū`. Each new symbol is explained once where it first appears (`L2-1` Beat 5 callout).
- **Ear contrast (revised 2026-12-06, Beat 2 redesign):** `EAR_CONTRASTS` (`src/data/mvpLexicon.ts`, owner-supplied words) is a real two-syllable minimal pair per hard letter: `أَلَم` (`alam`, *alam*, pain) vs. `عَلَم` (`alam_ayn`, *ʿalam*, flag). The validator requires the hard side to start with the letter, the plain side not to contain it, and both to be the same word after the first letter. A `teach_letter` step with `contrast: "ayn"` shows a full-width "Hear the difference" strip under the letter cards (never inside one); each side is a tap-to-play button (RTL: plain first) showing the word, its italic transliteration and its meaning, playing `contrast_{side}` (clip kind `contrast`, voiced in pausal form like an isolated noun: `أَلَمْ.` / `عَلَمْ.`). `{contrast:id}` prints a side's word in copy. The old one-syllable pair (`contrast_alif_a` `أَ`, `contrast_ayn_a` `عَ`) was removed: the lone `أَ` came out as an unrelated word and the `عَ` was weak.
- **`letter_ayn` (re-cut):** voiced on its own, `عَ.` softened into a plain vowel, so the generator's onset mode cuts it from the start of a take of the owner-supplied, generator-only carrier `عَامْ.` (a long open vowel, so the `عَ` decays naturally): about 0.36 s audible, before the `م`, 55 ms fade-out, 100 ms silence. Its vetted `tts` stays `عَ`. `AUDIO_VERSION = 9`.
- **Joined `وَالكَاتِب` (v9):** Beat 11's joined tile and "Hear the whole phrase" play one natural clip, `wa_al_katib` (`وَالكَاتِبْ.`, pausal), derived in `audioManifest.ts` (`joinedAudioKey()`) from any vetted phrase where `وَ` precedes a taught word. The standalone `glue_wa` is a trimmed copy of `letter_waw` (the same vetted `وَ`; `TRIM_COPIES` in the generator, no API call): its first 0.42 s with a 60 ms fade-out, then 100 ms of silence, so it keeps the letter take's natural decay. A cut from the `wa_al_katib` take was tried and rejected at the owner's ear check: the `ل` follows the `وَ` too closely, so it came out short with a trailing `l`.
- **Beat 2 layout (Option A, no wall of text):** a one-line intro (the step's `note`, shown as the title; the template title and body are dropped so nothing repeats), two balanced cards side by side (stacked on mobile), each with its own owner copy (`cards`), the header `name · sound label` (`letterCardLabel()`: `ʿayn · deep throat` from `LETTERS.ayn.soundLabel`, `lām · l`), isolated letters only (`isolatedOnly`; the middle `ـعـ` waits for `L2-2`), then the contrast strip.
- **Quote-free `ʿ` / `ḥ`:** no quotation mark touches `ʿ` or `ḥ`, no quoted word carries one, and a lone `ʿ` is never a sound label. Card headers and the Dot-Placer fallback no longer quote `latin` (`bāʼ · b`, "Where do the dots go for the ḥāʼ you hear?"), and the `dot_place` template reads "Place the dots to make {name} ({letter})." (`L2-3`'s prompt is now "Place the dots to make ḥāʼ (ح)."). The validator enforces this on every copy line, entity note, glossary label and ear-contrast caption, and fails any component that wraps `latin` in quotes.
- **QA-32 (owner calls, 2026-12-06):**
  - No `L2-1` prompt gives the answer away; position and gap clues live in the wrong-answer hints.
  - A preview hides the meaning of a word a later step asks you to deduce ("New word").
  - Preview tiles run right to left.
  - The `{ayn}` glossary example is `عَلَم` (*ʿalam*, flag).
  - The phrase card shows a proclitic `وَ` joined to the next word (`وَالكَاتِب`), while playback keeps each word's own clip in reading order.
- **Lesson QA:** `docs/LESSON_QA_RUBRIC.md` (copy and tone, visual balance, Arabic and transliteration, pedagogy, audio sanity), `npm run crawl -- <lessonId>` (screenshots and a lesson dump in `tmp/qa/<lessonId>/`), and the Cursor command `/qa-lesson`.
- **Glossary (21 entries):** `ayn` (shown `ʿayn`, `letter_ayn`, example `عَالِم`, "ʿālim (scholar)"), `lam` (`letter_lam`, example `عَلِمَ`, "ʿalima (he knew)") and the glue word `wa` (`{wa}` shows `وَ`, plays `glue_wa`, example `وَ الكَاتِب`). A caption that already carries its own parenthetical gloss is shown as written, not wrapped in a second pair.
- **New manifest features (renderer + compiler, no lesson-ID branches):** `footnote` (any step: a small flat plate under the step), `lookAlike: { letter, wordId }` on `teach_shape_shifter` (a gapped / joined pair: the non-connecting look-alike's first two clusters in a vetted word next to the spotted letter's, labeled "Gap after it" / "Joins the next letter"), `compareWith` lists on `decode_word` / `guess` (every compare word shares the target's pattern), `foils` on `payoff` (extra known words in the blind options, never graded), and `{middle:id}` (a letter's middle shape).
- **The 12 beats** (`src/data/lessons/L2-1.ts`; the owner's copy verbatim, Arabic as tokens): 1 preview `عَلِمَ` / `عَالِم` · 2 teach `ع` + `ل` with the ear contrast · 3 spot `ل` in `عَلِمَ` with the `ا` / `ل` look-alike pair · 4 spot the start `عـ` · 5 build `عَلِمَ` from its root letters (teaches `ع-ل-م`, kasra callout explaining `ʿ`) · 6 decode `عَالِم` from `كَاتِب` + `فَاتِح` · 7 Analogy Mirror (place the `ا`) · 8 `عَلِمَ` vs. `عَالِم` by ear · 9 Root Spotter in `عَالِم` (the brief's on-reveal line is its `onCorrect`) · 10 blind payoff with Chapter 1 foils `كَاتِب`, `فَتَحَ` (the FSRS signal for both words) · 11 phrase `عَلِمَ العَالِم وَ الكَاتِب`, which keeps teaching `وَ` (the `L2-P` passage reads it twice) with a one-sentence intro · 12 ungraded `مَعْلُوم` teaser from `مَكْتُوب` + `مَفْتُوح` with a footnote on the middle `ع` (`مَعْلُوم` stays locked until `L2-2`).

### O. Lesson 2-2: medial ʿayn, the place and already-done patterns on `ع-ل-م`, and the 3-root wrap-up

- **`L2-2` is a guided 12-beat lesson** (~4–6 min, `kind: "guided"`), like `L2-1`. Its old 5-beat loop and two cousin checks are gone; the `L2-2-alm-*` cousin sets stay in the vetted table (§7). Old `L2-2` introduced no glue word, so `L2-3` to `L2-P` need nothing new from it.
- **New manifest features (renderer + compiler, no lesson-ID branches):**
  - `teach_letter_forms { letter, forms, wordId }`: a letter's shapes side by side, right to left (`alone` · `start` · `middle` · `end`, ZWJ-built, no added letters), in neutral ink (a shape is not a root or pattern role, so never green), then "Hear the letter" and "Hear it in" the word, tap-to-play only. The `note` is the title.
  - `joinedTiles` on `letter_spot`: each tile shows its letter in its in-word shape (`contextualCluster()`: a ZWJ before it when the letter before joins forward, after it when it joins the next letter). The word stays neutral ink until Check, then the spotted letter takes its role color.
  - `hideTarget` on `word_build`: spell a word by ear (a prominent Play audio and its meaning); the spelled word appears only after the last tile.
  - `plainUntilCheck` on `decode_word`: the new word stays ink until Check, then shows its root and pattern colors.
  - A payoff `prompt` that only repeats the round title ("Which word did you hear?") becomes that title, so it never shows twice.
  - Root popovers in a lesson also hide words a later step asks the learner to deduce (`wordsDeducedAfter()`), so a preview never makes a meaning show early.
- **Root Spotter is index-based** (`src/engine/rootSpot.ts`): picks, hints and the check work on base-letter cluster indices, never on letter equality. In `مَعْلُوم` the first `م` (pattern `مَـ`) and the last `م` (root) are told apart by position. Hint on a full tray drops the latest wrong pick first, so the tray never holds 4.
- **The 12 beats** (`src/data/lessons/L2-2.ts`; the owner's copy verbatim, Arabic as tokens): 1 preview `مَعْلَم` / `مَعْلُوم` ("New word" tiles) · 2 the shapes `ع` · `عـ` · `ـعـ`, hear `مَعْلَم` · 3 spot the middle `ـعـ` inside `مَعْلَم` (joined tiles) · 4 decode `مَعْلَم` from `مَكْتَب` · 5 spell `مَعْلَم` by ear · 6 decode `مَعْلُوم` from `مَكْتُوب` + `مَفْتُوح` · 7 Analogy Mirror (place the `و`) · 8 `مَعْلَم` vs. `مَعْلُوم` by ear · 9 Root Spotter in `مَعْلُوم` (the brief's on-reveal line is its `onCorrect`) · 10 blind payoff `مَعْلَم`, `مَعْلُوم`, `عَالِم` with foils `عَلِمَ`, `مَكْتَب`, `مَكْتُوب` (the FSRS signal for both new words) · 11 the vetted phrase `هٰذَا مَعْلَم مَعْلُوم` (existing clips only) · 12 `ع-ل-م`, `ك-ت-ب`, `ف-ت-ح` side by side, one pattern per row (action, person, place, already done; an empty slot for `ف-ت-ح`'s place).
- **QA review (S9-27):** `compareGloss` on `decode_word` (a compared word's caption picks one of its own vetted meanings); `tapToPlayOnly` on `vowel_contrast`, `analogy_mirror` and `payoff` (no sound on entry, even with auto-play drills on, and none on Check); `decode_word` is never treated as a listening drill; word builds give one clue for the missed slot right away (`slotClue()`); word options are named by their Arabic for screen readers; phrase glue words with a glossary entry get a lookup under their tile; word-family root headings are root popovers and empty cells read "Not covered here".

### P. Lesson 2-3: heavy `ظ`, the start-of-word `حـ`, and the `ح-ف-ظ` family

- **`L2-3` is a guided 12-beat lesson** (~4–6 min, `kind: "guided"`), like `L2-1` and `L2-2`. Its old 5-beat loop (the `ح` dot-family Dot-Placer, word forges, phrase fills, deduce item) is gone. Old `L2-3` introduced no glue word (`L2-4` teaches `مِنْ` itself; `L2-P` needs only `L2-3`'s words), so Beat 11 reads a vetted phrase with existing clips.
- **`ظ` is letter and glossary term `dha`** (`{dha}` shows *ẓa*; card header `ẓāʼ · heavy th`; strip symbol `ẓ`, one character). Its glossary card is plain English ("Like the th in this, but deep and heavy—pull the back of your tongue down slightly. Written ẓ in guides.") and its example is the ear-contrast word `ظَلَّ` *ẓalla* (stayed), never `حَافِظ` or `مَحْفُوظ` (Beats 6 and 8 deduce them). `ح`'s card header reads `ḥāʼ · breathy h` (`soundLabel`).
- **Ear contrast `ذَلَّ` / `ظَلَّ`** (`EAR_CONTRASTS.dha`, owner-supplied, 2026-12-06): plain `ذَلَّ` *dhalla* (yielded, `contrast_dhalla`) vs. hard `ظَلَّ` *ẓalla* (stayed, `contrast_zalla`), voiced `ذَلَّ.` / `ظَلَّ.` (verb-final fatha kept, a full stop). An ear-contrast side may carry a plain-English `cue` (`light th`, `heavy th`), shown under its button in place of the meaning (the meaning stays in its label).
- **Quote-free `ẓ`:** the transliteration checks (`transliterationQuoteErrors`, `soundLabelErrors`) treat `ẓ` like `ʿ` and `ḥ`: no quotation mark touches it and no quoted word carries it.
- **New manifest features (renderer + compiler, no lesson-ID branches):** `introducesRoot` on a words `preview` (its copy names a brand-new root with a `{root:id}` popover, so the step teaches that root); `meaning` on a `hideTarget` `word_build` (owner copy for the meaning shown, default the word's first vetted meaning); a second `letter_spot` on the same word gets its letters in its id.
- **The 12 beats** (`src/data/lessons/L2-3.ts`; the owner's copy verbatim, Arabic as tokens): 1 preview `حَفِظَ` ("He guarded") · `حَافِظ` · `مَحْفُوظ` ("New word") · 2 `ظ` and `ح` cards (isolated letters, neutral ink) + the full-width `ذَلَّ` / `ظَلَّ` strip · 3 spot `ظ` in `حَفِظَ` (joined tiles) · 4 spot the start `حـ` in `حَفِظَ` · 5 spell `حَفِظَ` by ear ("He guarded / kept safe"; the one footnote that explains `ẓ` / `ḥ`) · 6 decode `حَافِظ` from `كَاتِب` + `عَالِم` · 7 Analogy Mirror (place the `ا`; plays `حَافِظ` on Check) · 8 decode `مَحْفُوظ` from `مَكْتُوب` + `مَعْلُوم` · 9 Root Spotter in `مَحْفُوظ` (middle `ـحـ`, final `ظ`) · 10 blind payoff `حَفِظَ`, `حَافِظ`, `مَحْفُوظ` with foils `عَالِم`, `مَعْلُوم`, `فَتَحَ` (the FSRS signal for all three words) · 11 the vetted phrase `الكِتَاب مَحْفُوظ فِي المَكْتَب` (existing clips only) · 12 the `ح-ف-ظ` family, one pattern per row (action, person, already done).
- **QA review (S9-30):** a letter spot names its target letter plainly until Check (`plainTerms` in the copy scope); `answer` on `decode_word` places the right English choice anywhere in a `fixedOrder` list, and choice rows are equal height; isolated letters on letter cards are neutral ink; Beat 7 is silent on Check; glossary example captions sit on their own line (never `Arabic (English)`); phrase cards give every vetted word an English word lookup under its tile.

### Q. Lesson 2-4: `ن` and `ر`, the `النَّاظِر` blend, and a shadda-safe Root Spotter

- **`L2-4` is a guided 12-beat lesson** (~4–6 min, `kind: "guided"`), like `L2-1`–`L2-3`. Its old loop (`join_or_break`, the `مِنْظَار` Forge, phrase fills) is gone. Old `L2-4` taught glue `مِنْ` and `مِنْظَار`; `L2-P` needs neither, so both leave the Learn path (`gluesIntroduced: []`, 20 path words). `minzar` stays in the lexicon and as the parked Vault Tool charm (§10C).
- **`ن` and `ر` are new here** (no earlier lesson uses `ر`). Glossary terms `{nun}` / `{ra}` (24 entries), both with the example `نَظَرَ` *naẓara* (he looked), which Beat 4 builds and glosses; never `نَاظِر` or `مَنْظَر` (Beats 5 and 8 deduce them). `ر`'s card header reads `rāʼ · tapped r` (`soundLabel`). `teach_letter` `joins: ["ra"]` marks a card whose own copy states a non-connector's joining rule, so the beat teaches `join:ر` as well as the letter (the compiler requires card copy for it).
- **Definite forms are vetted tokens, never built.** `definiteForm(wordId)` (`src/data/entities/lexicon.ts`) finds a word's `الـ` form as a token of vetted phrase / passage / story text (`النَّاظِر` in `نَاظِر`'s own phrase). `{definite:id}` shows it; `definiteAudioKey()` plays it (`al_nazir`, voiced `النَّاظِرْ.`, listed by `DEFINITE_FORM_WORDS`; `الكَاتِب` reuses `passage_L1-P_s1_w0`); `definiteTransliteration()` gives *an-nāẓir* / *al-kātib*.
- **The blend strip.** `teach_sun_letter` with `contrastWith: "katib"` shows a full-width "Hear the difference" strip under the note: `الكَاتِب` *al-kātib* · clear l (right) and `النَّاظِر` *an-nāẓir* · blended l, neutral ink, tap-to-play only. `article_contrast` (Beat 7) plays one form (`نَاظِر` or `النَّاظِر`) and asks which was heard; tap-to-play only.
- **Shadda-safe, index-safe Root Spotter.** `root_spot` with `definite: true` spots the root inside `النَّاظِر`: clusters `ا` `ل` `نَّ` `ا` `ظِ` `ر` (the shadda and fatha stay on their `ن`), roles prefix · prefix · root · pattern · root · root, so the article `ا` (index 0) and the pattern `ا` (index 3) are told apart by position. Words longer than 5 letters get narrower tiles on phones (one row at 390px).
- **The 12 beats** (`src/data/lessons/L2-4.ts`; the owner's copy verbatim, Arabic as tokens): 1 preview `نَظَرَ` ("He looked") · `نَاظِر` · `مَنْظَر` ("New word") · 2 `ن` (with its Start · Middle strip) and `ر` cards · 3 spot the start `نـ` in `نَظَرَ` (joined tiles) · 4 spell `نَظَرَ` by ear · 5 decode `نَاظِر` from `كَاتِب` + `حَافِظ` · 6 the blend note + strip · 7 `نَاظِر` vs. `النَّاظِر` by ear · 8 decode `مَنْظَر` from `مَكْتَب` ("Office") + `مَعْلَم` · 9 Root Spotter in `النَّاظِر` · 10 blind payoff `نَظَرَ`, `النَّاظِر`, `مَنْظَر` with foils `حَفِظَ`, `حَافِظ`, `مَعْلَم` (the FSRS signal for all three words) · 11 the vetted phrase `هٰذَا مَنْظَر مَعْلُوم` (existing clips only) · 12 the `ن-ظ-ر` root-to-family stack (Action · He looked / Person · The observer, shown `النَّاظِر` / Place · A view or scene).

### R. Lesson 2-P: the 7-beat Chapter 2 mini-passage
- *Its beats are superseded by the 6-beat progressive story in §12T (the scene, its clips and the family stack stay).*

- **`L2-P` reads a three-sentence story** (`LessonNode.story`, like `L1-P` since §12L). Its old passage (§7C) stays verbatim in the data, because its clips (`passage_L2-P_s0_w2` البَاب, `_s1_w1`, `_s2_w0`, `_s2_w2` المَعْلَم) are shared with other lessons' stories and phrase cards. The old passage read, phrase fills and comprehension step are gone. It is a reading lesson and grades nothing: no FSRS signal and no re-queue.
- **The scene** (every word unlocked by `L2-4`, every token vetted text, every word an existing clip):
  - `النَّاظِر فِي المَعْلَم` — The observer is at the landmark. (`al_nazir`, `glue_fi`, `passage_L2-P_s2_w2`)
  - `الكِتَاب مَحْفُوظ فِي المَعْلَم` — The book is protected at the landmark. (`passage_L1-P_s2_w0`, `mahfuz`, `glue_fi`, `passage_L2-P_s2_w2`)
  - `فَتَحَ النَّاظِر وَ الكَاتِب الكِتَاب` — The observer and the writer opened the book. (`fataha`, `al_nazir`, `wa_al_katib`, `passage_L1-P_s2_w0`)

  `وَ` is stored as its own token (as in vetted phrases), but it is never a tile on its own. Every read-along view (`read_check` sentence, `sentence_read`, `story_check`, `story_read`) shows it joined to the next word (`phraseChunks`): `وَالكَاتِب`, one tile with one natural clip, `wa_al_katib`. The validator fails on a lone `وَ` tile and on a joined word without its own clip. Definite forms (`al_nazir`) are keyed before story words in the clip map, so a story that reads `النَّاظِر` never renames that clip. No clip was generated and `AUDIO_VERSION` is unchanged (`10`).
- **The 7 beats** (`src/data/lessons/L2-P.ts`; the owner's copy verbatim for Beats 1–4, 6 and 7):
  1. `preview` with `rootIds` (new): the three Chapter 2 roots in neutral ink, each a root popover with the lessons that taught it. It teaches nothing and needs `root:alm`, `root:hfz` and `root:nzr`;
  2–4. `sentence_read` (new): one story sentence each ("Sentence n of 3"): tap-to-hear words, "Hear the whole sentence" (word 0 first, shown rightmost), no English (since §12S: the English unlocks in Beat 6, after the comprehension check);
  5. `story_check` (new): two plain-English story questions, one at a time ("Question 1 of 2", then "Next question"), each above its tap-to-hear sentence with no English. Ungraded like `read_check`. Each question has its own wrong-answer hint (pointing back to `{wordref:mahfuz}` / `{root:hfz}`, `{wordref:fataha}` / `{root:nzr}` / `{root:ktb}`) and right-answer line;
  6. `story_read` with `fullPassage` and `highlight` (new, opt-in): one "Hear the full passage" (every sentence in reading order, word by word, a 600 ms pause between sentences, `playPassage`) instead of one button per sentence, one Show / Hide English, and "Highlight roots & patterns" (off at first). While it is on, the words show root letters in gold and pattern letters in green (`phraseTokenRoles`: the shared rule, `الـ`, glue words and a joined `وَ` in plain ink), and the `● Root ● Pattern` key shows only then;
  7. `family_compare` `stack` over three families (`ع-ل-م`, `ح-ف-ظ`, `ن-ظ-ر`): one root plate and one full-width row per word for each family, one column at every width, one key (since QA-66: once at the top of the stack, only when some word draws both colors). A multi-family stack takes one subtitle per root (`subtitle: { alm, hfz, nzr }`) and no extras. The `ح-ف-ظ` / `ن-ظ-ر` rows reuse the L2-3 / L2-4 labels. Then the completion screen ("Back to Learn", Home for the daily review).
- **Crawl:** besides each step's first screen, `npm run crawl` captures a step's later states: the highlight switched on (`-highlight.png`, which fails if the key is missing, or if it shows before the toggle) and every later question of a `story_check` (`-q2.png`).

### S. Answer boxes as copy, the answer-box validator rules & no English before a mini-passage's check
- **Answer boxes are copy.** Every feedback, hint, reveal and footnote box renders through `CopyText` / `GlossaryText`. The generic "Yes, that's the right answer." / "Not quite…" headlines, "One more try…", and each component's own fallback are copy lines (`root_found`, `root_missed`, `joins_yes`, `joins_no`, `dot_reveal`, `meaning_drift`, `cousin_root`, `impostor_*` in `PROMPT_TEMPLATES`), so their Arabic is a token: the Root Spotter result names `{root:id}` (a root popover; lessons pass `rootId`), the meaning-drift line `{wordref:id}`.
- **`{definiteref:id}`** (new token): a word's `الـ` form (`definiteForm`, the same text as `{definite:id}`), rendered as that word's popover. It counts as a popover for the spoiler rule.
- **Validator rules** (`src/data/copyLint.ts`; `docs/LESSON_QA_RUBRIC.md` §5):
  - `bareArabicWordErrors`: a vetted word typed outside a token, anywhere. In a line shown after Check (`onCorrect`, `hint`, `wrongHint`, `reveal`), also a plain `{word:id}` / `{definite:id}`. Letter-shape demos and pre-check prompts are exempt.
  - `vagueCopyErrors` also fails an orphaned "Built. It…" and "at the end" on its own (`at the end of …` passes).
  - `uiColorNarrationErrors`: "stand out as gold", "as / in gold", "as / in green" in a line shown after Check.
  - `parentheticalGlossErrors` now also runs on compiled feedback lines (the vetted templates' pre-check prompts stay exempt).
- **Copy fixes:** the post-check lines of L1-1, L1-2, L1-3, L2-3, L2-4 and L2-P that named a word with a plain token now use `{wordref:id}` / `{definiteref:id}` (same Arabic, now a popover). This includes the L2-P Beat 5 second answer (`{definiteref:nazir}`). The English is unchanged.
- **Mini-passages (`L1-P`, `L2-P`):** Beat 1 says what is coming: read a short scene one sentence at a time (tapping words to hear them), answer a couple of quick questions, then read the full passage with the English and the root and pattern highlights unlocked. No sentence beat before the comprehension check shows English: `sentence_read` and `read_check` sentences have no Show English toggle (`SentencePlate` never shows English), and the `sentence_read` prompt reads "…then continue when you've got the gist." Both lessons end the read on `story_read` with `fullPassage` and `highlight`. The vetted sentences, their English and every clip are unchanged; no audio was generated.

### T. Mini-passages as a progressive story with the Root lens (`L1-P`, `L2-P`)
- **The 6-beat capstone.** A chapter's mini-passage reads its owner-vetted story (`LessonNode.story`, unchanged) as one unfolding scene:
  1. **Framing** (`preview` with `rootIds`): the chapter's roots in neutral ink, each a root popover, nothing from the story. The line says what to expect in two short sentences: the scene one line at a time with the optional Root lens, then two quick checks and the English for the whole scene.
  2. **Sentence 1 + a light story check** (`sentence_read` with `check`).
  3. **The scene unfolds** (`sentence_read`, no check): earlier lines dimmed above, no question, so the story breathes.
  4. **The last sentence + a light story check** (`sentence_read` with `check`): how the scene resolves.
  5. **The victory read** (`story_read` with `fullPassage` and `rootLens`): every sentence as one passage with roomy spacing, "Hear the whole story" (every sentence in reading order), the Root lens and Show / Hide English (both off at first). No question.
  6. **Chapter complete** (`family_compare` with `stack`): the chapter's root families as one single-column root-to-family stack (like the L2-3 / L2-4 wrap-ups), with any everyday words (`extras`) under it. The “● Root ● Pattern” key sits once at the top of the stack (since QA-66; it was under the first two-color row), only when some word draws both colors, and each root plate opens the same root popover as the framing card's roots (`RootRef` with `heading`: a dotted line under the whole letter row, never a text underline through the descenders).
  A story longer than three sentences gets one Beat-3 reading beat per middle sentence (`L1-P`: four sentences, so two). `L1-P` keeps its four teaching beats (the i-pair card, the فِي pick, the person pattern on both roots, the sight word هٰذَا) before Beat 1: the story needs them, and no other lesson teaches the i-pair or هٰذَا. Its old ear-check payoff is gone (the words stay in the daily review). `L1-P` is 11 steps, `L2-P` 6; neither grades a story step.
- **`sentence_read` → `story_sentence`** (compiled, ungraded, `StoryBeat` in `ReadAlong.tsx`): the prompt (`note`), the sentences already read dimmed above the active one in natural RTL flow (plain text, not tappable), the active sentence (every word tap-to-hear, a proclitic وَ joined to the next word, "Hear the sentence" with `Space`, word 0 first and shown rightmost), the Root lens pill, and the optional light check. Sentences wrap like running Arabic text: a row starts on the right, continuation rows are right-aligned, a one-row sentence is centered, and a glue word never ends a row on its own (`chunkLineGroups`: فِي stays with المَعْلَم, هٰذَا with البَاب), in the active sentence and the dimmed context alike. The word playing is outlined on its tile, its Arabic in neutral ink, never green. It never shows English or an English toggle. Its concepts are every word of the active sentence and the context above it. `story_check` (§12R) is removed: checks now sit under their own sentence.
- **Light story checks** (`StoryCheckSpec`: `prompt`, `choices` with the first one right, `hint`, `onCorrect`): a plain-English question about what just happened; no choice is the sentence's own English translation and no line before Check opens a word popover. The wrong-answer hint gives one clue: it starts "Turn on the Root lens and tap…" and names where to look (the word after فَتَحَ, the first two words), never the root letters, the word's meaning or the answer, so the learner infers it in the lens. The right-answer line is natural English with every Arabic word a popover written exactly as the sentence writes it: `{definiteref:id}` for an `الـ` form (الكَاتِب, المَعْلَم) and `{waref:id}` for a joined وَ word (وَالكَاتِب, `joinedWaForm`), never a bare stem or a lone `{wa}`. It states what the sentence does ("this sentence starts with فَتَحَ"), not a general word-order rule. The validator lints a beat's check as an answer box (§12S).
- **The Root lens** (`RootLensToggle`, `useRootLens`): a pill labeled "Root lens" with an Off / On chip (`aria-pressed`, stable accessible name), off at first on every story screen. Off: neutral-ink Arabic, no colors, no key. On: root letters gold and pattern letters green across every visible sentence (context included; `الـ`, glue words and a joined وَ stay plain), the “● Root ● Pattern” key only where the visible text draws both colors (`showsRootAndPattern`), and the nudge plate. Tapping a word still plays it; under the lens it also shows that word's root letters and core idea (`ROOTS[id].core`, e.g. `ن · ظ · ر` · Core idea: watch), or "You learned this as a whole word." for بَاب or a glue word (the lesson data gives them no root here; it never claims they have none). The nudge never shows a word's own English. Turning the lens off clears it. `phraseTokenWord()` (`patterns.ts`) resolves a sentence token to its vetted word (bare, or behind `الـ`).
- **Labels** (`LESSON_UI`): "Hear the sentence" (a beat), "Hear the whole story" (the victory read), "Root lens" / "Off" / "On", "Quick story check", "Core idea", "Sight word". "Highlight roots & patterns", "Hide highlights" and "Next question" are gone.
- **Copy.** The framing, Beat 3 and Beat 5 lines are the owner's, with "Root lens" in sentence case (the validator's rule), "four-sentence" for `L1-P`, and "…once the scene is complete" for "…at the end" (a vague-filler phrase, §12S). `L1-P` keeps its teaching copy, its sentence-1 why-line and its sentence-4 question, choices and why-line verbatim. Its sentence-1 question changed because the old right answer was the sentence's own English. Its stack rows and subtitles are new routine copy, like the `L2-P` story checks.
- **Owner review fixes (S9-40).** The owner's review replaced these lines; the new wording is locked by `test-sprint2-lessons.ts`:
  - `L1-P` step 1 (i-pair) is one short line ending "Tap each speaker to hear the difference." (only the speakers play). On a phone the three vowel-pair cards stack as full-width rows (`VowelPairCard`, every pair), three columns from `sm` up.
  - Step 2 asks "Listen and choose the word you hear." and no longer points at the one choice with ي before the learner listens.
  - Step 3's pair tiles have no English aria-label: each is named by its own Arabic. Its hint and why name the whole person pattern both words share (an alif after the first root letter and a kasra under the second), not one alif, which كِتَاب has too.
  - Step 4 teaches هٰذَا first (its intro and tap-to-hear card under a "Sight word" eyebrow, then Continue) and only then shows the check with the card gone: a listening pick that `introduces` a sight word always runs in these two phases (`StepWithIntro`). Its hint drops the raw `('in')` gloss.
  - Both framing lines are two short sentences (see Beat 1). The story checks' hints and why-lines follow the one-clue and sentence-true rules above.
- **Crawl:** `npm run crawl` turns the Root lens on in each step that has one (`-root-lens.png`: it fails if the key is missing, or if the key or the nudge shows before the lens is on), then taps words in reading order until one shows its root (`-root-nudge.png`). The tapped clips are not reported as auto-play.

### U. Chapter 3: `د س ة ج خ`, four new roots, the quiet `ة` ending and `L3-P` (2026-12-13)
- **Content.** Six nodes (`L3-1`–`L3-5`, `L3-P`, §7D), 16 words (§7B), 4 roots (`drs`, `jls`, `dkhl`, `khrj`, §7A), 5 letters (`dal`, `sin`, `ta_marbuta`, `jim`, `kha`, each with a glossary term: `{dal}`, `{sin}`, `{tamarbuta}`, `{jim}`, `{kha}`) and the glue word `مَعَ` (`{maa}`). `مِنْ` (`{min}`) is taught in `L3-5`, where `{glue:min:1}` shows its vetted variant `مِنَ` (before `الـ`), with its own clip `glue_mina`. The `ة` ending is a plain letter entity: `getWordClusterRoles` colors it, like the `مَـ` of the place words, as a pattern letter, and `wordTransliteration` drops it after a fatha (`madrasa`, never `madrasaa`).
- **Zero untaught glyphs.** Every Arabic letter in a Chapter 3 lesson (exercises, distractors, hints, feedback, phrases, the story) belongs to the letters taught up to that lesson: `هٰذَا` (whose `ه` / `ذ` were never taught) is not used, `خ` first appears in `L3-4` (its teach card teaches the `ح`-family dot rule before the Dot-Placer), and `دَرَسَ` / `دَرْس` (the same letters without harakat) are offered together only in `L3-1` Beat 9's fully voweled ear check (`vowel_contrast` with `sameLetters`, the one validator opt-in for options that share their bare letters).
- **`خ` follows the hard-letter standard.** Its card anchors it to `ح` with a physical cue (a raspy “kh” made right where you say “k”, with a tiny gap at the back of the tongue), and `L3-4` Beat 2 carries the full-width "Hear the difference" strip `حَال` *ḥāl* (condition, `contrast_hal`) vs. `خَال` *khāl* (uncle, `contrast_khal`) (`EAR_CONTRASTS.kha`, owner-supplied 2026-12-13, voiced `حَالْ.` / `خَالْ.`, generated without `--force`). Its glossary example is `خَال`, never `دَخَلَ` (spelled by ear in Beat 5). `letter_kha` keeps its voiced `خَ` take: cutting it from an onset carrier would re-voice an existing clip, so that waits for the owner's ear check (QA-57).
- **The person pattern for a state (one State arc: `L3-3` seated → `L3-4` inside → `L3-5` outside).** `جَالِس` and `دَاخِل` read "Seated" and "Inside" (and, since the `L3-5` audit, `خَارِج` reads "Outside"). `L3-3` Beat 5 still asks for `جَالِس`'s meaning ("Seated", against "A lounge" and "He sat") and its right-answer line names the state: "جَالِس means seated. The same pattern that names a person (writer, learner) also describes the state they're in." The `L3-3` / `L3-4` / `L3-P` wrap-up rows read State · "Seated" and State · "Inside", and the word popovers replace `Pattern: Person` with a pattern note ("Uses the same pattern as كَاتِب to describe a state: seated."). `L3-4` Beat 6 teaches `دَاخِل` directly as a pattern note (`pattern_intro` with `compare`): `جَالِس` and `دَاخِل` side by side, tap to hear, root letters gold and the pattern ا green, "The same pattern that makes جَالِس also describes where someone is. From د-خ-ل, that gives دَاخِل: inside."; Beats 7 and 10 check it. Its wrap-up rows (`L3-4`, `L3-P`) read State · "Inside", and its word popover replaces `Pattern: Person` with "Uses the same pattern as جَالِس to describe where someone is: inside." (`WORD_PATTERN_NOTES`).
- **Joined `وَ`.** `جَلَسَ`'s phrase and `L3-P` sentence 3 show `وَ دَرَسَ` as one tile, `وَدَرَسَ`, with its own clip `wa_darasa`.
- **`L3-5` audit (2026-12-16).** `خَارِج` reads "Outside" everywhere (lexicon, decode answer, payoff reveal, root popover, Root Codex) and closes the State arc: its word popover says "Uses the same pattern as جَالِس (seated) and دَاخِل (inside) to describe a state: outside.", and the `L3-5` / `L3-P` rows read Action · He left, State · Outside, Place · An exit (`L3-P`'s other place rows read "Place" too, like `L3-4`). `مِنَ` has its own glossary card (`{mina}`: `مِنَ · mina`, clip `glue_mina`, example `مِنَ المَكْتَبَة`), opened from its phrase tile and from copy; `مِنْ` and `مِنَ` share one definition ("مِنْ means from. Before الـ, you say مِنَ instead."). Steps 9–10 are compact two-level phrase cards whose "Hear phrase" plays the connected recording (`wholeClip`). Shared renderers: decode-with-compare steps tighten on a phone so the question and answers clear the header and the feedback sheet; the feedback scroll is absolute (a second pass never stacks); a popover near the dock flips above it; Analogy Mirror gaps are numbered 1–3 right to left (aria-label and keys), at least 44px wide, and a wrong pick shows no letter after Check; a payoff run keeps Check off until the round's word has played once.
- **`L3-P`** is the §12T capstone with four `sentence_read` beats, each with a light story check (the brief asks for one per sentence), then the victory read and the four-family stack (13 rows).
- **Older families grow without spoilers.** `rootHomeWords(rootId)` is a root's family from the chapter where it first grows. Outside a lesson, a root popover lists only that family; the Root Codex lists a later chapter's word (`maktaba`, `katiba` on `ktb`, `alima_f` on `alm`, under "Also in this family") only once it is unlocked (or in Dev Mode); the four family slots always hold the home family; and `completedRootFamilyCount` counts home families, so `L3-2` never un-completes `ktb`.
- **Codex and Journey.** The Codex index groups roots by `CODEX_CHAPTERS` (Chapter 3 included). A family with no Result word shows that slot as a well reading "Unlocks in a later lesson". `wordSlotLabel` names `unit` words Person and `ward` words Result. The Journey is generic over chapters; its layout is §12V (the chapter clusters, the "Still being written" teaser and the scrolling Root mastery list it replaced are gone).
- **Audio.** 46 new clips (5 letters, the glue word `مَعَ` and the `مِنَ` variant, 16 words with their 16 phrases, 6 `al_*` forms, `wa_darasa`), generated without `--force`; no existing clip changed and `AUDIO_VERSION` stays `10`. `الكِتَاب` and `الكَاتِب` reuse `passage_L1-P_s2_w0` and `passage_L1-P_s1_w0`.
- **Dev QA.** The drawer's "Jump along the path" offers "Jump to Chapter 3 (L3-3)" and "Jump to L3-P Capstone" (`buildLessonFixture`: the M4 fixture, then every earlier lesson finished through `completeLesson`).
- **Owner review.** The 2★ partials and context phrases (QA-54) and an ear check of every new clip, the two `خ` ear-pair clips included (QA-57), await the owner; the Person glosses (QA-55), the `خ` ear pair (QA-56) and the `L3-1` review (QA-60, QA-61) are done.
- **`L3-1` after the owner's review.** Beat 7 names both changes (the `ا`'s long ā and the kasra under `ر`); Beat 8 spells `دَرْس` by ear from its voweled clusters, so its sukun is part of the answer; Beat 9 is a blind ear check, `دَرْس` against `دَرَسَ`, both fully voweled; definite lookups (`{definiteref:id}`, a phrase card's `الدَّارِس` / `الكِتَاب`) keep their `الـ` sound, transliteration and meaning.
- **Chapter 3 copy sweep (QA-64).** `L3-1` Beat 10 is a no-test beat that meets `الدَّارِس` (the silent `ل` and the shadda, `{vowel:shadda}`) before Beat 11's Root Spotter; Beat 8's sukun callout is one sentence under a one-line task. Across Chapter 3, prompts lead with the action, Root Spotter hints give one clue and never the root letters, every analogy names each change it makes, and feedback is calm and concrete (`docs/LESSON_QA_RUBRIC.md`: No mark ambushes, Task-first scannability, Human voice filter).
- **`L3-2` after the owner's review (QA-65).** Beat 2 teaches ة with its joined end shape and what it does (the -a ending; some words for places and for women); deductions ask the question and let the comparison cards carry it; hints give one clue; `katiba` / `alima_f` read "Female writer" / "Female scholar".
- **Live picks in the word (QA-71, 2026-12-15).** Shared renderers, every lesson: a Root Spotter pick turns its letter gold inside the connected word above the moment its tile is tapped (tapping again returns it to ink), while the tile keeps its gold chrome; after Check every letter takes its role color (root gold, pattern green), so a wrong pick drops back. A `letter_spot` pick mirrors live too: gold only when every target is a root letter and there is no shape spotlight; any other hunt (ة in `L3-2` Beat 4, the shape spotlights) keeps the picked letter ink and quiets the rest of the word to `--mut`. Both recolor whole clusters through `ArabicSegments` (color only), so joins such as مَدْ and سَة hold. This replaces the QA-66 rule below that the picked letter stays ink until Check.
- **`L3-1` / `L3-2` polish (QA-66).** Shared renderer, every lesson: a selected Root Spotter tile wears gold chrome (border, soft tint, ring, slight lift; the letter stays ink until Check, so the gold marks the selection, not an answer); a teach card's Start / Middle / End forms sit centered at the foot of that letter's own card, and an end-only letter (`finalOnly`, ة) is captioned "At the end of a word"; vowel callouts are compact, muted secondary cards under the task. New step features: `preview` with `allNew` (every tile "New word"); `teach_sun_letter` with `fromBare` (the bare word → its `الـ` form on top), its own `eyebrow` / `title` and labeled `points` (they replace the template body); the glossary term `{shadda}`. `L3-1` Beat 10 is "Sound & mark note" / "How الـ sounds before د" (دَارِس → الدَّارِس, then Silent ل and Shadda); `L3-2`'s ة card reads `tāʼ marbūṭa · "-a" ending` with a tap-to-hear مَكْتَبَة, "soft a" is now the "-a" ending, and Beat 8 is one action line. From Chapter 3 on, glossary terms are never re-explained inline ("{kasra}, a short i").

### V. The Journey: chapter switcher, open sky, lesson dock and Focus roots (2026-12-14)

> Supersedes the Journey half of §12U's "Codex and Journey" (finished chapters as gold clusters with "View X lessons" drawers, root chips on the sky, a Root mastery list that scrolled). Built to stay calm at 15+ chapters.

- **Header and chapter switcher** (`ChapterSwitcher`, `JourneyTimeline.tsx`). "Your journey" and one tabular readout ("11 of 15 lessons finished"), then one row of 999px pills, a `tablist` (arrow keys, Home / End): a finished chapter reads `✓ Ch 1` (gold check), the active one `● Ch 3 · 2 of 6`, a locked one carries a lock, and the next chapter is a quiet, non-interactive `Ch 4 · Soon`. The selected pill wears the raised indicator (a framer `layoutId`). The row scrolls sideways, with an edge fade only while it overflows. Picking a chapter crossfades the stage (~220ms, `AnimatePresence`) to that chapter's whole constellation, so any past lesson can be opened again. The stage opens on the active chapter, or on the chapter of the lesson just finished, so its ignition plays in view. A subtitle sits above the arc: "Chapter 3 · Movement & Places · 2 of 6 finished" / "Chapter 2 · Complete · 5 of 5".
- **Names** (`src/data/journeyLabels.ts`): `CHAPTER_TITLES` (one per chapter) and `NODE_LABELS` (one short star label per lesson: `3-1 · Study`, `3-P · Morning at the Library`). They are UI names, plain English with no Arabic; lesson titles stay in `mvpCurriculum.ts`. `npm run validate` checks that every chapter and lesson has one, that none has Arabic, quotes or stray spaces, and that no two stars in a chapter share a label.
- **Open sky** (`ChapterSky`, `skyLayout()` in `constellationLayout.ts`, pure). One centered sweeping arc per chapter: stars at equal arc length, a short dotted tail past the capstone. No boxes and no root pills: each star has two floating lines, the code plus its label, then the new letters (Arabic, muted), "Story", "Up next" or a status. Labels are measured, then placed by a small search over twelve spots around each star (below, above, offset, beside) so no label covers another label, a star or the path, and none leaves the sky. The breathing reticle, gold cores and legs, dim locked stars and the Eclipse Armillary on capstones are unchanged, and so is the post-lesson ignition. Tapping a star only selects it (a selection ring) and fills the dock; nothing navigates from the sky. Phone: the same chapter as a portrait bow (`ChapterArc`), each row a 56px tap target.
- **Lesson dock** (`LessonDock.tsx`): one wide glass panel (18px radius) under the sky, 134px tall on a desktop so picking a star never moves the stars (a minimum: it grows rather than cut anything). Left: eyebrow ("Lesson 3-3 · about 4 to 6 minutes"), title, the whole summary on its own row under the title and the letters zone (it wraps, never cut with an ellipsis; two lines at most at 1280px, QA-70). Middle: new letters as tap-to-hear chips (nothing plays on its own) and the root (`ج · ل · س`, gold); a capstone shows "Capstone story · 4 lines" and the roots it reviews (three, then "+N more"). Right: one pill button ("Continue Lesson 3-3", "Start Lesson …", "Review Lesson 1-2", "Read again", "Preview Lesson …" in Dev Mode), or "Unlocks after Lesson 3-4" for a locked star. A finished chapter with nothing picked shows "Chapter 2 · Complete", the roots it grew and a button on to the lesson up next. The first-word dock keeps the 60-second placement link. Phone: the same three parts stacked under the bow.
- **Focus roots** (`FocusRootsCard.tsx`, `focusRoots()` in `src/engine/focusRoots.ts`, pure). The deck holds the Daily Warm-Up card, then at most four roots: words due for review first (most due first), then roots fading below their peak, then the roots of the chapter on stage, then the most recently practiced. Each row: the gold star ring, the root and its core meaning, and one status ("2 words to review" or "1 of 3 stars", plus the muscle-memory pill while it applies); a row opens the root in `/roots`. Footer: "All 6 roots in Root Codex". Rows share the card's height, so the deck ends level with the stage and never scrolls; before the first root the card is one line.
- **Fit.** On a desktop the Journey is exactly one screen tall (`100dvh` minus the header band, and minus the strip while Dev Mode is on): no page scroll at 1280x800 or 1440x900. Phone (390x844): compact header and scrolling switcher, a compact warm-up card, the bow, the dock, then Focus roots; no sideways overflow.
- **Verification.** `test-sprint2-lessons.ts` lays out every chapter at every stage of progress from 600 to 1100px wide with zero `layoutProblems` and pins the removed widgets; `test-mastery-warmup.ts` checks the Focus roots order and cap.

## 13. Daily Warm-Up, Root Mastery tiers & the 60-minute 2× Boost

> Supersedes §5 *Quick Review Sprint* (6–8 cards, charms first, +30 Ink and a 12-hour Idle Ink boost) for the learner flow. `completeQuickReview` and the Idle Ink boost stay for the parked Vault game.

### A. Root Mastery (`src/engine/rootMastery.ts`, pure)
- **Earned tiers per root.** Each root keeps `masteryPoints` (0–450), `currentTier` / `peakTier` (`0★`–`3★`), `peakPoints` and `lastPracticedAt` (UTC ISO), saved in `GameState.mastery` (local first; Supabase sync is still a deferred backlog item). Tiers start at 100 / 250 / 450 points.
- **Gains.** A lesson's first completion: 60 per root it practices, plus 20 per new word of that root. A mini-passage's first completion: 40 per root in its story. A warm-up card answered right on the first try: 15 (8 on its retry win). Replays and Dev Mode previews save nothing. Chapter 1 alone carries `ك-ت-ب` to 2★; the last star comes from warm-ups over several days.
- **Clean run.** No hints shown (no miss, no hint tap) and no Root lens: +20% on the session's base gain. Using help never subtracts and never shows a scolding line.
- **Gentle decay, computed, never stored.** `effectiveRoot()` derives today's points from `lastPracticedAt`: no decay for 7 full days, then 4 points a day. A root that reached 1★ never falls below 1★, and a 3★ root never below 2★. No background job.
- **Muscle Memory.** While a root sits below its peak, the part of a gain that wins back lost points counts 1.5×, up to the peak. Clean run × 2× Boost × Muscle Memory multiply, capped at 3× in total.
- **The breakdown.** `summarizeSession()` returns a `SessionMasterySummary` (`kind`, per root `pointsBefore` / `pointsAfter` / `pointsGained`, `previousTier` / `newTier`, `tieredUp`, `muscleMemoryApplied`; `boostApplied`, `cleanRunNoHints`, `rootLensCount`). Old saves are seeded from their completed lessons (`seedMasteryFromLessons`).

### B. The 60-minute 2× Root Mastery Boost
- `mastery.boostExpiresAt` (UTC ISO) and `mastery.lastBoostEarnedDate` (local `YYYY-MM-DD`, from the device's timezone offset). The first finished Daily Warm-Up of a local day sets `now + 60 min`. Later batches that day still review cards and grow roots, but never restart or extend the boost.
- A lesson snapshots `boostActiveAtStart`: if the hour runs out mid-lesson, that lesson still counts double.
- `BoostPill` shows `2× Mastery · 54m left` (seconds under a minute) in the mobile top bar, the desktop rail and the Home card, and renders nothing once the hour is over.

### C. Daily Warm-Up (`src/engine/warmUp.ts`, `DailyWarmUpModal`)
- **Entry states** (`resolveWarmUpEntry`, Home hero and a compact card on `/learn`): *locked* (no cards yet, hidden: the first-word hero keeps a new learner on `L1-1`); *ready* ("Daily Warm-Up · N cards (~1 min)", "Complete to activate 1 hour of 2× Root Mastery.", "Start Warm-Up"); *boost active* (the live pill, "Continue Lesson …", a quiet "Practice K extra cards"); *all caught up* ("All caught up for today—your roots are locked in.", when the next cards are due, "Continue Lesson …"; with cards left after today's boost, "Today's warm-up is done" and the extra-cards link).
- **The batch.** At most 8 due cards, most overdue first, then lowest stability. Formats rotate Ear Check (tap to play, three Arabic tiles), Meaning Recall (`meaning_recall`: the word in neutral ink, tap to hear, three English meanings, an optional Root lens that starts off and shows the key only while on and both colors show) and Quick Root Spot (the shadda-safe `RootSpotter`); a word with no root skips the Root Spot. Only unlocked words appear, and nothing plays on its own.
- **Invisible grading.** First try right → Good; right after the Root lens or a hint → Hard; missed → Again, with a one-line popover hint and one retry at the end of the batch. Each card saves its FSRS update and root gain the moment it is answered; only a finished batch earns the boost.
- **Handoff.** "Daily Warm-Up complete", the live `2× Root Mastery active · 59:58` clock, the Root Mastery panel, "Jump into Lesson …", "Back to Home", and "Review K more cards" while cards are still due.

### D. Quiet in flow, rewarding at the wrap-up
- Nothing about points shows during steps. Root lens taps and story-check misses are tallied quietly (`SessionSignals`) for the wrap-up only.
- Every lesson, mini-passage and warm-up wrap-up shows `RootMasteryPanel`: each root as a root popover, an animated bar in the root's gold, `1★ → 2★` with a "New tier" badge, and only the cues that apply: "2× Mastery Boost applied", "Muscle memory rebound · faster climb back to 2★", "Clean run · no hints used".
- `/roots`: each grown root tile shows its tier today, and a root below its peak says "Ready to sharpen · muscle memory active".
- Copy lives in `MASTERY_UI` (`promptTemplates.ts`) and is validated like every UI line. "Daily Warm-Up" and "Boost" are product names in the sentence-case list.

### E. Dev QA (`?dev=1` drawer)
"Seed 12 overdue" (completes lessons until 12 words exist, then makes 12 cards a day apart overdue), "Reset today" (clears today's warm-up / boost lock), "Boost 60m" / "Boost 15s", and "Simulate 14 days away" (a root lifted above 2★ and last practiced 14 days ago). With Dev Mode (Unlock All) on, a warm-up runs as a preview and saves nothing.

### F. Verification
`npx tsx scripts/test-mastery-warmup.ts` (cap and order, invisible grading and the single retry, per-card saves, the once-a-day boost and anti-farming, graceful expiry, grace / decay / floor, Muscle Memory and the 3× cap, clean-run bonus and no penalty, entry states, persistence, dev hooks, copy). `npx tsx scripts/crawl-mastery.ts` walks the four Home states, a full warm-up to the boost handoff, an extra batch, a lesson's mastery panel and the `/roots` cue at 1440x900 and 390x844 (fails on a console error, hydration warning, overflow or auto-play; screenshots in `tmp/qa/mastery/`).
