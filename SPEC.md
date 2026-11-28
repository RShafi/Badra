# BADRA — MVP Technical & Product Specification (`v0.1` Clean-Room Build + `v0.1.5` Playtest Overhaul)

> **`v0.1.5` (§10) supersedes the `v0.1` 3×2 auto-battler** with Word-Forge Vaults, makes every lesson teach-first, and fixes final-`ب` audio. Sections 1–9 are updated to match; §10 holds the overhaul brief and the exact rules as built.

## 1. Product Vision & Core Principle
**Badra** (stylized from Arabic **بَذْرَة**, *seed*) teaches High-Frequency Everyday Modern Standard Arabic (MSA) morphology—specifically how 3-letter roots (**الجذر**) combine with word patterns (**الأوزان**)—through **Intrinsic Gamification**:
- **Zero cognitive interference:** Active Arabic reading, cursive morphing, and listening happen in calm, untimed ceramic stages. Vaults are untimed, turn-based reading puzzles; background Ink generation runs automatically.
- **Intrinsic integration:** Every unlocked word becomes a playable ceramic tile in the **Vault hand** (§10C): players crack Sealed Vaults by reading real Arabic tiles against a Lock (meaning, whisper, or root chain). The 9 derived `place` / `tool` / `ward` words can instead be slotted as **Workbench Charms**. All 21 words count toward `totalWordStars` (`+3 Ink/hr` per star) and completed Root Family mastery (`+5%` Idle Ink) — see §6. Reading harder Arabic (partial vowels at 2★, unvoweled phrases at 3★) is literally the strongest Vault Power multiplier.
- **Zero energy/paywall gates:** Every node on the main **Learn** path is 100% free at all times and unlocks sequentially (`L1-1` → `L2-P`). Idle Ink purchases **early Root Garden crafts** (unlocking derived branches ahead of the main path) and ceramic stat levels.

### Anti-Regression Context (Explicitly Do NOT Build)
- **NO real-time falling-words or hotkey combat:** Previous playtesting proved twitch/hotkey translation causes severe cognitive overload. All active Arabic reading is untimed; Vaults are turn-based (3 Forges, no clock).
- **NO auto-battler (removed in `v0.1.5`):** Replaced after playtesting by Word-Forge Vaults (§10C), where every point comes from reading a real word.
- **NO hand-authored per-word SVG Bézier paths:** Use authentic `Amiri` / `Noto Naskh Arabic` font glyphs with RTL clip-path sweeps, golden ligature bridge pulses, and delayed *nuqat* highlights.
- **NO throat/emphatic consonants in Lesson 1:** Lesson 1 uses 5 English-friendly letters (`ب ت ك م ا`) so beginners read 5 real words and trigger their first Root Reveal within 10 minutes.
- **NO generic dark-mode AI SaaS UI:** Zero dark slate canvases, glassmorphism, blurred glow orbs, or button emojis.

### Tech Stack (Fresh Repository)
- **Framework:** Next.js (App Router), React, TypeScript (strict), Tailwind CSS v4 (`@theme inline` in `globals.css`), Framer Motion, Zustand, `ts-fsrs`.
- **Persistence:** Local-first `localStorage` (`badra-storage`, `schemaVersion: 1`) behind an async-ready adapter (`src/store/storage.ts`) for clean `v0.2` Supabase sync.
- **Audio:** Pre-generated static MP3s in `/public/audio/{key}.mp3` (via `scripts/generate-audio.ts`, run with `npx tsx`, importing `mvpLexicon.ts` / `mvpCurriculum.ts` directly and calling ElevenLabs with strict phonetic pause overrides), falling back to `/api/tts` and `window.speechSynthesis` (`ar-SA`) behind a global `AbortController` audio mutex.
- **QA:** Local Playwright MCP crawling `http://localhost:3000?dev=1` across `390x844` (Mobile) and `1440x900` (PC).

---

## 2. Visual System: "Tactile Ceramic" (Anti-AI-Slop Spec)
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
- **Hero Calligraphy & Word Tiles:** `Amiri` (weights 400, 700) → `--font-calligraphy`
- **Phrases & Arabic Options:** `Noto Naskh Arabic` (weights 400, 600, 700) → `--font-arabic-body`
- **`ArabicText` primitive (`src/components/ceramic/ArabicText.tsx`):** Every Arabic string renders through `ArabicText`, which enforces `dir="rtl"`, `[unicode-bidi:isolate]`, `leading-[1.9]`, and the correct font (`variant="calligraphy"` → Amiri; `variant="body"` → Noto Naskh Arabic). Feature code never hand-styles Arabic spans.

### Surface & Interaction Rules
1. **The One Tactile Rule:** Passive containers and info panels are completely flat (`background: var(--surface)` or `var(--surface-elevated)`, `1px solid var(--divider)`, **zero shadow**). **Only clickable buttons (`CeramicButton`) and interactive Arabic Word Tiles (`WordTile`)** have ceramic press-depth:
   - Rest: `border-[1.5px] border-[var(--ink)] shadow-[0_3px_0_var(--ink)]`
   - Active/Press: `translate-y-[2px] shadow-[0_1px_0_var(--ink)]` (`transition: 120ms ease-out`, zero rubbery spring bounce)
2. **Hard Ban List:** Zero `slate-*`, `gray-*`, `zinc-*`, `indigo-*`, `purple-*`, `violet-*`, `cyan-*`, `backdrop-blur`, `blur-3xl`, neon glows, dark-mode glassmorphism, decorative fake architectural clip-art SVGs, or emojis inside UI buttons/labels.
3. **Icons:** Minimal custom single-color `1.75px` stroke SVGs in `CustomGlyph.tsx` (`home`, `learn`, `roots`, `vault`, `ink`, `seed`, `speaker`, `lock`, `star`, `check`, `bolt`, `arrowRight`, `settings`).

---

## 3. Responsive Layout Architecture (Mobile + PC)

### Navigation Shell (`src/components/nav/NavShell.tsx`)
- **Mobile (`< 1024px`):** Minimal read-only top bar (`BADRA` + `Words · Ink`) and pinned **4-tab labeled bottom bar** (`Home`, `Learn`, `Roots`, `Vaults`) with `48px+` touch targets. Automatically hides during full-screen Lessons and an open Vault.
- **PC (`>= 1024px`):** Fixed `220px` left sidebar (`BADRA`, 4 labeled nav tabs, Words/Ink summary, Settings button). Main content centers inside `max-w-5xl mx-auto px-8 py-8`.

### Section Layouts
1. **Home (`/` — Smart Launchpad):**
   - *Mobile:* Vertical stack: (1) Compact Workbench Strip (read-only next Vault + slotted charm chips), (2) Full-width **Smart Hero Card** (single primary CTA adapting automatically: `Start First Word` → `Quick Review (2× Boost)` → `Boss Vault Ready` → `Next Lesson`), (3) Two compact thumb-zone tiles (`Idle Reward: +Ink [Claim]` | `Next Boss Vault [Open Vault]`).
   - *PC:* `65% / 35%` asymmetric grid. Left column: Workbench Strip + dominant Smart Hero Card. Right rail: Idle Reward card, Next Boss Vault card, and 3 Recent Roots tiles.
2. **Learn (`/learn` — Path & Full-Screen Lesson):**
   - *Mobile:* Vertical stepping-stone Chapter Path. Tapping an unlocked node navigates to `/learn/[lessonId]` (e.g. `/learn/L1-1`), a distraction-free full-screen Lesson Stage (NavShell hides on this route). Locked nodes cannot be deep-linked; the route redirects to `/learn`.
   - *PC:* `60% / 40%` Master-Detail split (scrollable path left, sticky Lesson Preview + `Start Lesson` CTA right). `Start Lesson` navigates to `/learn/[lessonId]`. Active Lessons center in a calm `max-w-2xl` stage with keyboard shortcuts (`Space` = audio, `1-4` = pick tile, `Enter` = confirm/continue, `Esc` = exit confirm).
3. **Roots (`/roots` — Living Root Garden / Split Codex):**
   - *Mobile:* 2-column grid of Ceramic Root Tiles (`ك-ت-ب · Write · 3/5`). Tapping opens a detail sheet showing derived words, 1★/2★/3★ inspector, phrase audio, `Upgrade Level`, and `Craft` buttons for locked branches.
   - *PC:* `40% / 60%` Split Codex (filterable Root grid left, live Family Tree & Word Inspector right).
   - **Root grid scope:** The grid shows **only** the 5 three-letter Roots (`ktb`, `fth`, `alm`, `hfz`, `nzr`).
   - **Everyday Words shelf (both layouts):** A quiet flat shelf directly below the Root grid:
     - Unlocked non-root words (`bab`, `rootId: null`), each with the full `1★/2★/3★` inspector + audio.
     - Compact read-only reference chips for unlocked Glue Words (`فِي`, `مِنْ`, `عَلَى`, `هٰذَا`, `وَ`), with tap-to-hear audio. A Glue Word unlocks when the lesson that introduces it is completed (§7D: `L1-2` → `فِي`, `عَلَى`, `هٰذَا`; `L2-1` → `وَ`; `L2-4` → `مِنْ`).
     - Shelf items have no Upgrade or Craft actions.
4. **Vaults (`/vaults` — Word-Forge Vaults, §10C; `/battle` redirects here):**
   - *Mobile:* Vertical stack: Vault picker chips → Vault card (Lock kind, target, Forges / Redraw, Boss Lock word) → Workbench (3 charm slots + charm rack by kind) → pinned Terracotta `Open Vault` CTA. An open Vault runs full-screen: status (score / target, Forge n of 3, Redraw, Glaze, Boss Lock) → Lock panel → 5-tile Hand → structural preview → `Forge` / `Redraw`.
   - *PC:* Vault card + Workbench side by side; the open Vault centers in a calm `max-w-2xl` stage with keys `1`–`5` pick tiles, `Enter` forge / next, `Space` hear the whisper, `Esc` leave (free).

---

## 4. Progressive Disclosure & Adaptive Terminology

### Plain-English UX Rule
Never invent confusing fantasy jargon (*Scriptorium*, *Pattern Prism*, *Attunement*, *Unwritten Guardian*). Use direct language scaling automatically via `uiTier` (with manual override in Settings & `?dev=1`):

| Concept | Tier 1: Beginner (0–10 words) | Tier 2: Growing (11–18 words) | Tier 3: Fluent (19+ words) |
| :--- | :--- | :--- | :--- |
| Root | `Root` | `Root (الجذر)` | `الجذر` *(hover: Root)* |
| Pattern | `Word Shape` | `Pattern (الوزن)` | `الوزن` *(hover: Pattern)* |
| `فَاعِل` | `Doer` | `فَاعِل · Doer` | `فَاعِل` |
| `مِفْعَال` | `Tool (Charm)` | `مِفْعَال · Tool` | `مِفْعَال` |
| `مَفْعَل` | `Place (Charm)` | `مَفْعَل · Place` | `مَفْعَل` |
| `مَفْعُول` | `State (Ward Charm)` | `مَفْعُول · State` | `مَفْعُول` |
| Review | `Quick Review (2× Boost)` | `Quick Review (2× Boost)` | `مُرَاجَعَة (2× Boost)` |

### Behavior-Gated Milestones (Zero Day-1 Overwhelm)
- **Milestone 0 (0 Words):** Only Home's Smart Hero (`Start Your First Word` + `Already read Arabic? 60s Skip`) and the `Learn` tab are visible. Workbench Strip, Idle Ink, Vaults, and Roots tabs are hidden.
- **Milestones are cumulative:** Reaching a milestone directly (e.g. M2 via Placement) also grants every earlier milestone's unlocks.
- **Milestone 1 (Lesson `L1-1` Complete — 5 Words, `ك-ت-ب` Root Revealed):** Unlocks the `Vaults` tab and **Place charms**, supporting the guided Vault `1-1` crack (the `مَكْتَب` charm is auto-slotted; the hand is `بَاب`, `كَتَبَ`, `كِتَاب`, `كَاتِب`).
- **Milestone 2 (Vault `1-1` Cracked OR Placement Gate Passed):** Passing the Placement Gate sets Milestone 2 directly, intentionally skipping M1's guided Vault `1-1` tutorial (Vault `1-1` stays playable on `/vaults`). Unlocks **Ward charms** (supports `maktub` via Placement, Early Craft, or `L1-2`), the Workbench Strip, `Idle Reward` (`Claim Ink`), and the `Roots` tab.
- **Milestone 3 (Lesson `L1-4` Complete / First Tool `مِفْتَاح` OR First FSRS Review Due):** Unlocks **Tool charms** (supports `miftah`) and the `Quick Review (2× Boost)` Hero state, and auto-shifts to Tier 2 labels at 11 words.
- **Milestone 4 (Boss Vault `1-5` Cracked OR First `2★` Promotion):** Unlocks Chapter 2 Vaults, `2★` Partial-Vowel & `3★` Unvoweled Phrase Mastery challenges, and Tier 3 auto-unlock at 19 words.

---

## 5. Arabic Pedagogy, Lesson Engine & FSRS-6

### Sequential Learn Path
Main Learn path nodes are 100% free and unlock strictly in order: `L1-1` → `L1-2` → `L1-3` → `L1-4` → `L1-P` → `L2-1` → `L2-2` → `L2-3` → `L2-4` → `L2-P`. Completed nodes can be replayed at any time.

### Placement Gate (60s Optional Skip at Milestone 0)
5 audio-to-word taps (`بَاب`, `كِتَاب`, `مَكْتَب`, `مِفْتَاح`, `عَالِم`). Scoring `>= 4/5`:
- Marks `L1-1` and `L1-2` complete, unlocking `bab`, `kataba`, `kitab`, `katib`, `maktab`, `maktub` at `1★` (initializing their FSRS cards) and the `ktb` Root.
- Opens `L1-3` as the next Learn node.
- Auto-slots `maktab` + `maktub` as Workbench Charms.
- Awards `+60 Ink` (no separate lesson-completion Ink for the two skipped nodes).
- Sets Milestone 2 directly, intentionally skipping M1's guided tutorial while leaving Vault `1-1` playable on `/vaults`.

### Lesson Cadence
- **`L1-1` — Paced Onboarding Arc (~5–8 min, §10A):** teach `ب` + `ا` → build `بَاب`; teach `ك` + `ت` → build `كَتَبَ` → `كِتَاب` → `ك-ت-ب` Root Reveal → Forge `كَاتِب` & `مَكْتَب` → Phrase & Blind Audio. The new player cracks the first Vault (guided Vault `1-1`) within 10 minutes of starting.
- **Standard lessons (`L1-2`..`L2-4`, ~2.5–3.5 min):** Run the teach-first 5-beat loop below **once per lesson**, cycling Beats 1–2 swiftly across all target words before Beats 3–5.
- **Passages (`L1-P`, `L2-P`):** Mini-passage read + phrase taps (see §7D).

### The 5-Beat "Forge & Deploy" Lesson (Standard Lessons, 2.5–3.5 Minutes)
0. **Teach (Micro-Teach Beats, §10A):** Before anything is asked, each new letter, vowel mark, dot rule, joining rule, root and Word Shape gets a concise card (isolated shape / rule + audio + plain English). Then **Touch** (Dot-Placer, Letter Hinge) before **Build**.
1. **Imprint (15s):** Building a word ends in its Cursive Morph: `CursiveMorphStage` executes RTL baseline sweep → golden ligature bridge → delayed *nuqat* highlight, with audio. Zero quiz pressure.
2. **Forge (30s):** Foundational words: tap Letter + Vowel tiles in RTL order (**RTL Word Builder**). Derived words: tap the 3 root letters into the glowing slots of the Word Shape mold (the shape's own letters bounce). Non-connectors (`ا د ذ ر ز و`) render a crisp flat ceramic stopper edge on the left; connectors render an open golden notch.
3. **Deduce or Duel (25s):** Plain-English root + shape clues above 3 meaning choices (explicitly flagging mild semantic drift like `مَكْتَب` = desk/office), OR an **Acoustic Duel**, OR a **True Cousin vs. Impostor** root check.
4. **Phrase & Echo (35s):** Drop the new ceramic tile into a natural 2–4 word MSA phrase with prosodic audio + lightweight `"Say it aloud once"` echo cue.
5. **Deploy & Bloom (30s):** Blind audio-first check (no English). Passing glazes each new word to `1★`, adds it to the Root Garden and the Vault hand, and initializes its FSRS card. Lesson-completion Ink is awarded once per completed lesson node (see §6 *Lesson Ink*).
   - **Mastery Check:** If a target word was already unlocked via Early Craft, the lesson runs normally but skips the duplicate unlock and instead logs a clean FSRS review for that word (counting toward 2★).

### The 6 Exercise Types
1. `sound_dot_match` — **Dot-Placer** (§10A): hear the word, then place the dots (above / below, 1–3, or none) on the bare base shape (`ٮ` for `ب ت ث`; `ح` for `ح ج خ`; `ع` for `ع غ`). Check reveals the real letter.
2. `join_or_break` — **Live Letter Hinge** (§10A): toggle the seam between two tiles (Golden Bridge vs. Stopper Wall) to test whether the first letter joins forward (`ا د ذ ر ز و` never do).
3. `morph_craft` — **Root-slot Forge** (§10A): tap the 3 root letters into the Word Shape mold's slots, right to left → triggers `CursiveMorphStage`. Foundational words use the **RTL Word Builder** instead.
4. `root_spotter` — Tap the 3 root letters inside a joined word (reused in Boss Lock-Break).
5. `phrase_fill` — Hear 2–4 word MSA phrase → tap missing tile (`1★` voweled, `2★` partial, `3★` unvoweled).
6. `acoustic_or_cousin` — Minimal-pair listening duel (`ح/ه`, `ع/ا`, short/long vowel) OR pick the true root cousin over 2 look-alike impostors.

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
  - `totalWordStars`: sum of current stars (`1–3`) across **all 21** unlocked words, Foundational Words included (`+3 Ink/hr` per star).
  - `completedRootFamilyCount`: number of Roots whose every word (Foundational + derived) is unlocked; each adds `+5%` via `completedRootsBonus`. `bab` (root `null`) counts toward `totalWordStars` only.
- **Lesson Ink (per completed lesson node, not per word):**
  - `+25 Ink` on first completion of `L1-1`..`L2-4`
  - `+40 Ink` on first completion of `L1-P`
  - `+60 Ink` on first completion of `L2-P`
  - `+10 Ink` for replaying an already-completed lesson
- **Ink Sinks:**
  - **Early Root Garden Craft:**
    - A Root unlocks in `/roots` as soon as any 1 word of that Root is unlocked.
    - Once a Root is unlocked, any still-locked word in that family with a non-`null` `craftInkCost` (§7B) can be crafted early for its listed cost (still runs a brisk Forge + Phrase micro-flow so learning is never skipped).
    - Early Craft applies **only** to the 5 genuinely off-path words: `maktub` (`45`), `miftah` (`55`), `maftuh` (`55`), `malam` (`60`), `malum` (`60`). Every other word has `craftInkCost: null` and shows no Craft button.
    - Every Early Craft button shows a quiet sub-label naming the free Learn node that unlocks the same word (e.g., `or unlock free in Lesson 1-2`). All words remain 100% free via the main Learn path.
    - Reaching or replaying a Learn lesson whose word was already crafted runs normally as a **Mastery Check** (skips the duplicate unlock, logs a clean FSRS review toward 2★, grants lesson Ink, and advances the path).
  - **Ceramic Level Upgrade (derived pattern words, `Lv 1 → Lv 5`, `+8%` Vault Power per level):** `40 * currentLevel Ink`.

### Word-Forge Vaults (`src/engine/vaultEngine.ts`)
- Pure, deterministic functions (zero React imports, zero timers; every shuffle and Lock pick comes from the run's string seed): `startVault(setup)`, `previewForge`, `commitForge`, `redraw`, `bestPlay`.
- The full rules and numbers are in §10D. In short: 3 Forges + 1 Redraw per Vault; each Forge commits 1–3 real word tiles from a 5-tile Hand against the Vault's Lock; a hit scores `round(power × lockMultiplier × glaze × sealFactor)`; a miss burns the Forge and resets the Glaze Streak.
- **Boss Lock-Break:** Boss Vaults (`1-5`, `2-5`) open an untimed `BossLockModal` before the first Forge. Spotting the seal word's 3 root letters (`RootSpotter`) breaks the Boss Lock; so does a slotted `مِفْتَاح` for the `fth` lock, or a Forge that hits the Lock with a counter-root tile. While it holds, every Forge scores `×0.4`.
- **First crack only** pays the Vault's Ink reward and raises `highestVaultCleared`. Failing is free: replay instantly, no stamina.

---

## 7. Vetted MVP Content Pack (Zero Hallucinated Arabic)
Cursor & Claude Code MUST import 100% of Arabic strings exclusively from the vetted data below.

### A. 5 Regular Roots (`src/data/mvpLexicon.ts`)
1. `ktb` — `['ك','ت','ب']` — Core: `Write` — Archetype: `DPS`
2. `fth` — `['ف','ت','ح']` — Core: `Open` — Archetype: `Breaker`
3. `alm` — `['ع','ل','م']` — Core: `Know` — Archetype: `Support`
4. `hfz` — `['ح','ف','ظ']` — Core: `Guard` — Archetype: `Tank`
5. `nzr` — `['ن','ظ','ر']` — Core: `Watch` — Archetype: `Scout`

### B. 21 Vetted Core Words
**Foundational Words vs. Pattern Words (`v0.1.5`):**
- The **7 Foundational Words** (role `verb` / `noun`: `bab`, `kataba`, `kitab`, `fataha`, `alima`, `hafiza`, `nazara`) and the **14 derived pattern words** (role `unit` / `tool` / `place` / `ward`) are all playable Vault hand tiles (base Power `30` Foundational, `40` derived). All count toward `totalWordStars` (`+3 Ink/hr` per star) and completed Root Family mastery (`+5%` Idle Ink).
- The **9** `place` / `tool` / `ward` words can be slotted as **Workbench Charms** instead (§10C.5); a slotted charm leaves the hand. Only derived pattern words have ceramic levels.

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
  ttsOverride: string;        // vetted string sent to TTS (verbatim; never computed)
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
| `bab` | `null` | `noun` | `بَاب` | `باب` | `باب` | Door | `هٰذَا بَاب المَكْتَب` | This is the office door | Hand tile (30) | `null` | `بَاب.` | `هذا باب المكتب` | `1` |
| `kataba` | `ktb` | `verb` | `كَتَبَ` | `كَتَب` | `كتب` | He wrote | `كَتَبَ الكَاتِب الكِتَاب` | The writer wrote the book | Hand tile (30) | `null` | `كَتَبَ` | `كَتَب الكاتب الكتاب` | `0` |
| `kitab` | `ktb` | `noun` | `كِتَاب` | `كِتاب` | `كتاب` | Book | `الكِتَاب عَلَى المَكْتَب` | The book is on the desk | Hand tile (30) | `null` | `كِتَاب.` | `الكِتاب على المكتب` | `0` |
| `katib` | `ktb` | `unit` (`فَاعِل`) | `كَاتِب` | `كاتِب` | `كاتب` | Writer | `الكَاتِب فِي المَكْتَب` | The writer is in the office | Hand tile (40) | `null` | `كَاتِب.` | `الكاتِب في المكتب` | `0` |
| `maktab` | `ktb` | `place` (`مَفْعَل`) | `مَكْتَب` | `مَكتَب` | `مكتب` | Desk / Office | `هٰذَا مَكْتَب الكَاتِب` | This is the writer's desk | Hand tile (40) · Place charm: `+25` per `ktb` tile | `null` | `مَكْتَب.` | `هذا مَكتَب الكاتب` | `1` |
| `maktub` | `ktb` | `ward` (`مَفْعُول`) | `مَكْتُوب` | `مَكتُوب` | `مكتوب` | Written / Letter | `هٰذَا كِتَاب مَكْتُوب` | This is a written book | Hand tile (40) · Ward charm: guards the Glaze Streak once | `45` | `مَكْتُوب.` | `هذا كتاب مَكتُوب` | `2` |
| `fataha` | `fth` | `verb` | `فَتَحَ` | `فَتَح` | `فتح` | He opened | `فَتَحَ الكَاتِب البَاب` | The writer opened the door | Hand tile (30) | `null` | `فَتَحَ` | `فَتَح الكاتب الباب` | `0` |
| `fatih` | `fth` | `unit` (`فَاعِل`) | `فَاتِح` | `فاتِح` | `فاتح` | Opener | `هٰذَا فَاتِح البَاب` | This is the door opener | Hand tile (40) | `null` | `فَاتِحْ` | `هذا فاتِح الباب` | `1` |
| `miftah` | `fth` | `tool` (`مِفْعَال`) | `مِفْتَاح` | `مِفتاح` | `مفتاح` | Key | `هٰذَا مِفْتَاح البَاب` | This is the door key | Hand tile (40) · Tool charm: breaks the `fth` Boss Lock, `×1.5` on `fth` / `bab` tiles | `55` | `مِفْتَاحْ` | `هذا مِفتاح الباب` | `1` |
| `maftuh` | `fth` | `ward` (`مَفْعُول`) | `مَفْتُوح` | `مَفتُوح` | `مفتوح` | Open / Unlocked | `البَاب مَفْتُوح` | The door is open | Hand tile (40) · Ward charm: `+30` on a Boss Lock break | `55` | `مَفْتُوحْ` | `الباب مَفتُوح` | `1` |
| `alima` | `alm` | `verb` | `عَلِمَ` | `عَلِم` | `علم` | He knew | `عَلِمَ العَالِم وَ الكَاتِب` | The scholar and writer knew | Hand tile (30) | `null` | `عَلِمَ` | `عَلِم العالم و الكاتب` | `0` |
| `alim` | `alm` | `unit` (`فَاعِل`) | `عَالِم` | `عالِم` | `عالم` | Scholar | `العَالِم فِي المَكْتَب` | The scholar is in the office | Hand tile (40) | `null` | `عَالِمْ` | `العالِم في المكتب` | `0` |
| `malam` | `alm` | `place` (`مَفْعَل`) | `مَعْلَم` | `مَعلَم` | `معلم` | Landmark | `هٰذَا مَعْلَم مَعْلُوم` | This is a known landmark | Hand tile (40) · Place charm: `+25` per `alm` tile | `60` | `مَعْلَمْ` | `هذا مَعلَم معلوم` | `1` |
| `malum` | `alm` | `ward` (`مَفْعُول`) | `مَعْلُوم` | `مَعلُوم` | `معلوم` | Known | `هٰذَا الكِتَاب مَعْلُوم` | This book is known | Hand tile (40) · Ward charm: `+30` on a Boss Lock break | `60` | `مَعْلُومْ` | `هذا الكتاب مَعلُوم` | `2` |
| `hafiza` | `hfz` | `verb` | `حَفِظَ` | `حَفِظ` | `حفظ` | He guarded | `حَفِظَ الحَافِظ البَاب` | The guardian guarded the door | Hand tile (30) | `null` | `حَفِظَ` | `حَفِظ الحافظ الباب` | `0` |
| `hafiz` | `hfz` | `unit` (`فَاعِل`) | `حَافِظ` | `حافِظ` | `حافظ` | Guardian | `الحَافِظ فِي المَعْلَم` | The guardian is at the landmark | Hand tile (40) | `null` | `حَافِظْ` | `الحافِظ في المعلم` | `0` |
| `mahfuz` | `hfz` | `ward` (`مَفْعُول`) | `مَحْفُوظ` | `مَحفُوظ` | `محفوظ` | Protected | `الكِتَاب مَحْفُوظ فِي المَكْتَب` | The book is protected in the office | Hand tile (40) · Ward charm: guards the Glaze Streak once | `null` | `مَحْفُوظْ` | `الكتاب مَحفُوظ في المكتب` | `1` |
| `nazara` | `nzr` | `verb` | `نَظَرَ` | `نَظَر` | `نظر` | He looked | `نَظَرَ النَّاظِر مِنَ البَاب` | The watcher looked from the door | Hand tile (30) | `null` | `نَظَرَ` | `نَظَر الناظر من الباب` | `0` |
| `nazir` | `nzr` | `unit` (`فَاعِل`) | `نَاظِر` | `ناظِر` | `ناظر` | Watcher | `النَّاظِر فِي المَنْظَر` | The watcher is at the lookout | Hand tile (40) | `null` | `نَاظِرْ` | `الناظِر في المنظر` | `0` |
| `minzar` | `nzr` | `tool` (`مِفْعَال`) | `مِنْظَار` | `مِنظار` | `منظار` | Lens / Spyglass | `هٰذَا مِنْظَار النَّاظِر` | This is the watcher's spyglass | Hand tile (40) · Tool charm: `+35` on 2★ / 3★ tiles | `null` | `مِنْظَارْ` | `هذا مِنظار الناظر` | `1` |
| `manzar` | `nzr` | `place` (`مَفْعَل`) | `مَنْظَر` | `مَنظَر` | `منظر` | View / Lookout | `هٰذَا مَنْظَر مَعْلُوم` | This is a known view | Hand tile (40) · Place charm: `+25` per `nzr` tile | `null` | `مَنْظَرْ` | `هذا مَنظَر معلوم` | `1` |

### C. Glue Words, Acoustic Duels & Mini-Passages
- **5 Glue Words:** `فِي` (*in*), `مِنْ` (*from*), `عَلَى` (*on*), `هٰذَا` (*this*), `وَ` (*and*), plus prefix `الـ` (*the*).
  - **Note:** Glue word `مِنْ` appears as `مِنَ` before `الـ` (`نَظَرَ النَّاظِر مِنَ البَاب`). Phrase-token matching must accept this vetted form and must never rewrite it.
- **True Cousin vs. Impostor sets** (vetted IDs only; given the anchor, pick the word sharing its root):

  | Set | Lesson | Anchor | True Cousin | Impostors (why they look related) |
  | :--- | :--- | :--- | :--- | :--- |
  | `L1-2-ktb` | `L1-2` | `كَاتِب` (`ktb`) | `مَكْتُوب` (`ktb`) | `مَفْتُوح` (`fth`, shared middle `ت`) · `فَاتِح` (`fth`, shared `فَاعِل` shape) |
  | `L2-2-alm-1` | `L2-2` | `عَالِم` (`alm`) | `مَعْلَم` (`alm`) | `مَكْتَب` (`ktb`, shared `مَفْعَل` shape) · `مَحْفُوظ` (`hfz`) |
  | `L2-2-alm-2` | `L2-2` | `عَلِمَ` (`alm`) | `مَعْلُوم` (`alm`) | `عَلَى` (glue word sharing `ع-ل`, no root) · `نَظَرَ` (`nzr`) |
- **Acoustic Duel 1 (Ch 1):** `حَا` vs `هَا`, `حِي` vs `هِي`.
- **Acoustic Duel 2 (Ch 2):** `عَا` vs `آ`, `عِي` vs `إِي`.
- **Ch 1 Passage (`L1-P`):** `هٰذَا بَاب المَكْتَب. الكَاتِب فِي المَكْتَب. الكِتَاب عَلَى المَكْتَب.`
- **Ch 2 Passage (`L2-P`):** `هٰذَا مِفْتَاح البَاب. فَتَحَ الفَاتِح البَاب وَ الكِتَاب مَفْتُوح. العَالِم فِي المَعْلَم وَ الكِتَاب مَحْفُوظ.`

### D. Explicit Lesson-by-Lesson Map (`src/data/mvpCurriculum.ts`)
Every lesson is 100% free on the Learn path and nodes unlock sequentially in table order. `L1-1` is the ~5–8 min Guided Onboarding Arc. `L1-2`..`L2-4` are standard ~2.5–3.5 min lessons running the 5-beat loop once per lesson (§5 *Lesson Cadence*). Lesson Ink per node is defined in §6.
| Node ID | Chapter | Title | Letters / Focus | Words Unlocked | Featured Exercises |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `L1-1` | Ch 1 | First Words & First Root *(Paced Onboarding, ~5–8 min)* | `ب ت ك م ا` + Fatha/Kasra/Sukun (zero throat sounds); arc (§10A): teach `ب` + `ا` → build `بَاب`; teach `ك` + `ت` → build `كَتَبَ` → `كِتَاب` → Root Reveal `ك-ت-ب` → Forge `كَاتِب` & `مَكْتَب` → Phrase & Blind Audio | `bab`, `kataba`, `kitab`, `katib`, `maktab` | `sound_dot_match`, `join_or_break`, `morph_craft`, `phrase_fill` |
| `L1-2` | Ch 1 | Wards & Everyday Glue | Damma (`ُ`), long `و` (never joins forward), `مَفْعُول`, glue words `فِي / عَلَى / هٰذَا / الـ` | `maktub` | `join_or_break`, `morph_craft`, `acoustic_or_cousin` (impostor), `phrase_fill` |
| `L1-3` | Ch 1 | Opening Doors (`ف-ت-ح`) | `ف ح` (Dot-Placer: `ح` family) + **Acoustic Duel 1** (`ح` vs `ه`) | `fataha`, `fatih` | `sound_dot_match`, `acoustic_or_cousin` (duel), `morph_craft`, `phrase_fill` |
| `L1-4` | Ch 1 | Tools & Boss Locks | Pattern `مِفْعَال` (Tool) + `RootSpotter` prep for Boss Vault `1-5` | `miftah`, `maftuh` | `morph_craft`, `root_spotter`, `phrase_fill` |
| `L1-P` | Ch 1 | Courtyard Reading I | Mini-Passage 1 comprehension & audio echo | — *(Bonus +40 Ink)* | Passage read + 2 phrase taps |
| `L2-1` | Ch 2 | Sound of `ع` & Scholars (`ع-ل-م`) | `ع ل` (Dot-Placer: `ع` family) + **Acoustic Duel 2** (`ع` vs `ا`) + glue `وَ` | `alima`, `alim` | `sound_dot_match`, `acoustic_or_cousin` (duel), `morph_craft`, `phrase_fill` |
| `L2-2` | Ch 2 | Landmarks & Knowledge | `مَفْعَل` + `مَفْعُول` + True Cousin vs. Impostor | `malam`, `malum` | `morph_craft`, `acoustic_or_cousin` (impostor), `root_spotter` |
| `L2-3` | Ch 2 | Guardians (`ح-ف-ظ`) | `ظ` + a Ward that guards the Glaze Streak (Dot-Placer reviews the `ح` family) | `hafiza`, `hafiz`, `mahfuz` | `sound_dot_match`, `morph_craft`, `phrase_fill` |
| `L2-4` | Ch 2 | The Lookout (`ن-ظ-ر`) | `ن ر` (non-connector `ر`) + glue `مِنْ` + 2nd Tool charm | `nazara`, `nazir`, `minzar`, `manzar` | `join_or_break`, `morph_craft`, `root_spotter`, `phrase_fill` |
| `L2-P` | Ch 2 | Courtyard Reading II | Mini-Passage 2 comprehension & audio echo | — *(Bonus +60 Ink)* | Passage read + 3 phrase taps |

### E. Word-Forge Vaults (`src/data/mvpVaults.ts`, §10C)
Each Vault carries an explicit integer `vaultIndex` (`1..10`). `highestVaultCleared` (§6) stores the highest cracked `vaultIndex` (`0` = none). Every Vault has a hidden `×2` Lock multiplier. Targets were calibrated so a careful reader cracks each Vault (≥ 90%, the final boss ≥ 80%) at 1★ Lv 1 with suggested charms, while random clicking rarely does (≤ 25% in the two 4-tile tutorial Vaults, ≤ 5% after) — `scripts/test-vault-engine.ts` enforces both.

| `vaultIndex` | Vault | Name | Lock | Target | Forges / Redraw | Boss Lock (seal word · counter-root) | Reward |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `1` | `1-1` | First Step | Meaning | `300` | 3 / 1 | — | `+35 Ink` (Unlocks M2) |
| `2` | `1-2` | Courtyard Dust | Whisper | `380` | 3 / 1 | — | `+40 Ink` |
| `3` | `1-3` | Shadow Scribe | Root Chain | `400` | 3 / 1 | — | `+45 Ink` |
| `4` | `1-4` | Locked Hallway | Meaning | `450` | 3 / 1 | — | `+50 Ink` |
| `5` | `1-5` | **Boss: The Sealed Gate** | Whisper | `500` | 3 / 1 | `مَفْتُوح` · `fth` · `×0.4` while it holds | `+100 Ink` (Unlocks M4) |
| `6` | `2-1` | Outer Steps | Root Chain | `520` | 3 / 1 | — | `+60 Ink` |
| `7` | `2-2` | Whispering Arch | Whisper | `530` | 3 / 1 | — | `+65 Ink` |
| `8` | `2-3` | Stone Sentinel | Meaning | `550` | 3 / 1 | — | `+70 Ink` |
| `9` | `2-4` | Archive Guard | Root Chain | `580` | 3 / 1 | — | `+80 Ink` |
| `10` | `2-5` | **Boss: The Silent Archive** | Meaning | `600` | 3 / 1 | `مَعْلُوم` · `alm` · `×0.4` while it holds | `+150 Ink` |

---

## 8. Audio Pipeline & Cursive Morph Choreography

### Audio (`src/lib/audio.ts` + `scripts/generate-audio.ts`)
- `.env.local.example` defines `ELEVENLABS_API_KEY=` and `ELEVENLABS_VOICE_ID=`.
- `scripts/generate-audio.ts` runs via `npx tsx scripts/generate-audio.ts`. It imports `src/data/mvpLexicon.ts` and `src/data/mvpCurriculum.ts` directly and never keeps its own copy of any Arabic string.
- It sends each word's vetted `ttsOverride` from §7B **verbatim** to ElevenLabs (`eleven_multilingual_v2`, `stability: 0.70`, `similarity_boost: 0.75`, `style: 0.0`). Isolated nouns carry an explicit final sukun `ْ` (e.g. `مِفْتَاحْ`) to block `-u`/`-i` hallucinations — except the five words ending in `ب`, which end with a clean period instead (`بَاب.`, `كِتَاب.`, `كَاتِب.`, `مَكْتَب.`, `مَكْتُوب.`, §10B) so the voiced stop doesn't drag. The script never computes or appends harakat itself.
- It also sends each 1★ phrase, glue word, acoustic-duel syllable, and mini-passage, writing `/public/audio/{id}.mp3` and `/public/audio/{id}_phrase.mp3` (and keyed clips for the rest), skipping files that already exist. `--keys=a,b` limits a run to those clips and `--force` regenerates them (e.g. `--force --keys=bab,kitab,katib,maktab,maktub`); `--dry-run` lists without calling the API.
- Runtime fallback chain: `/audio/{key}.mp3` → `/api/tts` → `window.speechSynthesis` (`ar-SA`) behind a singleton `AbortController` mutex. In Vaults, audio plays only for Whisper Locks (player-triggered, plus once when a new Whisper Lock appears) and the Boss Lock-Break cue (max 1 cue per `2500ms`).

### Harakat Normalization (`src/engine/arabicUtils.ts`)
- `stripHarakat()` removes all Arabic tashkeel/harakat: `U+064B–U+065F` (tanwin, fatha, damma, kasra, shadda, sukun and extended marks), `U+0610–U+061A`, `U+06D6–U+06ED`, **and** the dagger alif `U+0670`, so `هٰذَا` normalizes cleanly to `هذا`.
- It is the only sanctioned way to derive unvoweled text (3★ phrases, answer matching). It never adds or reorders letters.

### Cursive Morph (`src/components/morph/CursiveMorphStage.tsx`)
1. Isolated ceramic letter tiles slide together (non-connectors `ا د ذ ر ز و` show a crisp flat left stopper edge; connectors show an open golden notch).
2. RTL baseline reveal of the authentic `Amiri` glyph synced with a golden ligature bridge pulse across joints.
3. Delayed *nuqat* accent pulse strictly after the baseline sweep finishes, synced to audio onset: the dotted letters in the joined word pulse gold, and the matching letter chips shown below the joined word light up gold so learners connect each *nuqat* to the finished word (same Amiri glyphs, zero hand-drawn paths).
4. All Arabic renders through `ArabicText` (`dir="rtl"`, `unicode-bidi: isolate`, `leading-[1.9]`).

---

## 9. Folder Structure & QA Harness (`?dev=1`)

```text
scripts/
├── generate-audio.ts           # ElevenLabs static MP3 generator (npx tsx; --keys / --force / --dry-run)
└── test-vault-engine.ts        # Deterministic Vault engine + anti-random calibration test
src/
├── app/
│   ├── globals.css             # Tailwind v4 @theme inline + Tactile Ceramic tokens
│   ├── layout.tsx              # Google Fonts + NavShell + DevQaDrawer
│   ├── page.tsx                # Home (Smart Launchpad)
│   ├── learn/
│   │   ├── page.tsx            # Chapter Path (+ PC Lesson Preview pane)
│   │   └── [lessonId]/page.tsx # Full-screen LessonRunner (deep-linkable, e.g. /learn/L1-1?dev=1)
│   ├── roots/page.tsx          # Root Garden (5 Roots) + Everyday Words shelf / PC Split Codex
│   ├── vaults/page.tsx         # Word-Forge Vaults (/battle redirects here)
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
│   ├── vaultEngine.ts
│   └── workbench.ts            # charm suggestions + v1 → v2 save migration
├── lib/
│   ├── audio.ts
│   └── uiLabels.ts
└── store/
    ├── storage.ts
    └── useBadraStore.ts
```

### QA Harness (`?dev=1`)
Hidden unless `?dev=1` is present in the URL: 1-click buttons to jump to Milestone `0 / 1 / 2 / 3 / 4`, add `+500 Ink`, fast-forward idle clock `+6h`, force `6 FSRS cards due`, switch `UI Tier 1 / 2 / 3`, and Reset State.

---

## 10. v0.1.5 Playtest Overhaul: Teach-First Lessons, Final-Ba Audio & Word-Forge Vaults

### A. Teach-First Interactive Lessons (No Cold Guessing)
- **Teach -> Touch -> Build Rule:** Never quiz a learner on an unintroduced letter, vowel, dot rule, joining rule, or root. Every new concept begins with a concise **Micro-Teach Beat** (showing the isolated shape/rule + audio + plain-English explanation) before asking the learner to act on it.
- **Hands-On Mechanics Replace Passive MCQs:**
  - **Dot-Placer (`SoundDotMatch` upgrade):** Render a bare ceramic letter base (`ٮ` or `ح`/`ع` family tile) and let the learner tap the dot zone (below, above, 1/2/3 dots) or hear the target sound rather than guessing arbitrary text options.
  - **Live Letter Hinge (`JoinOrBreak` upgrade):** Show two adjacent ceramic tiles with a toggleable seam (`Golden Bridge` vs. `Stopper Wall`) so learners physically test whether `ا د ذ ر ز و` connect forward or break.
  - **RTL Word Builder Tray (`MorphCraft` & `L1-1` upgrade):** Tap ceramic tiles in Right-to-Left order (`ب` -> `ا` -> `ب`) to snap them into live cursive script, or tap the 3 root letters into the glowing slots of a Word Shape mold.
  - **Paced `L1-1` Onboarding:** Teach `ب` + `ا` -> build `بَاب` first; then `ك` + `ت` -> build `كَتَبَ` -> `كِتَاب` -> reveal `ك-ت-ب` root -> forge `كَاتِب` & `مَكْتَب` -> phrase & blind audio check.

### B. Final-`ب` ElevenLabs Audio Fix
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
- Dot families: `ٮ` → `ب` (1 below), `ت` (2 above), `ث` (3 above); `ح` → `ح` (none), `ج` (1 below), `خ` (1 above); `ع` → `ع` (none), `غ` (1 above). Dot-Placers run in `L1-1` (`ب`, `ت`), `L1-3` (`ح`), `L2-1` (`ع`) and `L2-3` (`ح` review). The base glyphs and sibling letters come from these vetted families.
- RTL Word Builder: the tray holds the word's own letter + vowel clusters, scrambled (never pre-solved); taps that aren't the next letter bounce. Root-slot Forge: the tray holds the 3 root letters plus up to 2 of the word's own shape letters (or one letter from another vetted root). A build is graded correct only with zero bounces; a missed build re-queues once at the end, like every graded step. FSRS grades still come only from the Deploy & Bloom blind-audio check.
- Blind-audio and phrase foils prefer words the learner already knows.

**Vault math (`src/engine/vaultEngine.ts`):**
- **Hand:** 5 tiles drawn (seeded) from every unlocked word that isn't a slotted charm; played tiles go to a discard that reshuffles in when the draw pile runs out.
- **Lock per Forge** (always answerable from the current hand): Meaning (an English meaning of a hand tile), Whisper (a hand tile's audio), or Root Chain (a root with 2+ hand tiles; 1 if none has 2). A Lock rarely repeats a past target.
- **A Forge hits** when it contains the Lock's target and every other tile shares the target's root (Meaning / Whisper), or every tile is from the Lock's root and there are at least `minTiles` (Root Chain). Anything else is a miss.
- **Tile Power** = `round((base × star × level + flat charm power) × charm multiplier)`; base `30` Foundational / `40` derived; star `1.0 / 1.45 / 2.0`; level `1 + 0.08 × (level − 1)` (derived words only).
- **Score:** hit = `round(Σ tile power × lockMultiplier (×2, hidden) × glaze × sealFactor)`; miss = `0`. Glaze applies its value from before the Forge, then climbs one step on a hit, plus one more for a 2+ same-root chain (max `×2.5`). A miss resets it to `×1.0` unless a glaze-guard Ward absorbs it (once per Vault; two guards don't stack).
- **Redraw** (once): swap the selected tiles, or the whole hand if none are selected; a fresh Lock is always drawn so a redraw never hints at the old answer.
- **Boss Lock:** `sealFactor = 0.4` while it holds. It breaks before the first Forge if the seal word's root is spotted or a `مِفْتَاح` charm is slotted (`fth` only), or as a Forge lands that hits with a counter-root tile (that Forge scores in full). A lock-breaker Ward adds `+30` to the score when it breaks.
- **Cracked** as soon as the score reaches the target; **held** when the 3rd Forge misses it. Replay is free and instant.
- **Charm gating:** M1 Places, M2 Wards, M3 Tools; max 3. `L1-1` auto-slots `مَكْتَب`; Placement auto-slots `مَكْتَب` + `مَكْتُوب`. "Auto-Slot Best Charms" picks the Key for the `fth` boss, the Place matching your biggest root family, and one guard Ward.
- **Saves:** `schemaVersion: 2`. A v1 save keeps all learning progress; its board's Places / Ward / Tools become charms (respecting gating) and `highestStageCleared` becomes `highestVaultCleared`.
