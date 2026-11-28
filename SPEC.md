# BADRA — MVP Technical & Product Specification (`v0.1` Clean-Room Build)

## 1. Product Vision & Core Principle
**Badra** (stylized from Arabic **بَذْرَة**, *seed*) teaches High-Frequency Everyday Modern Standard Arabic (MSA) morphology—specifically how 3-letter roots (**الجذر**) combine with word patterns (**الأوزان**)—through **Intrinsic Gamification**:
- **Zero cognitive interference:** Active Arabic reading, cursive morphing, and listening happen in calm, untimed ceramic stages. Auto-battles and background Ink generation run automatically.
- **Intrinsic integration:** Each of the 14 **derived pattern words** (roles `unit`, `tool`, `place`, `ward`) physically becomes a playable ceramic tile (**Unit**, **Tool**, **Place**, or **Ward**) on the Battle Bench of a deterministic 3×2 auto-battler. The 7 **Foundational Words** (roles `verb`, `noun`: `bab`, `kataba`, `kitab`, `fataha`, `alima`, `hafiza`, `nazara`) stay **off** the Battle Bench; they live in the Root Garden, unlock their Root Family, count toward `totalWordStars` (`+3 Ink/hr` per star), and count toward completed Root Family mastery (`+5%` Idle Ink) — see §6. Reading harder Arabic (partial vowels at 2★, unvoweled phrases at 3★) is literally the strongest combat power multiplier.
- **Zero energy/paywall gates:** Every node on the main **Learn** path is 100% free at all times and unlocks sequentially (`L1-1` → `L2-P`). Idle Ink purchases **early Root Garden crafts** (unlocking derived branches ahead of the main path) and ceramic stat levels.

### Anti-Regression Context (Explicitly Do NOT Build)
- **NO real-time falling-words or hotkey combat:** Previous playtesting proved twitch/hotkey translation causes severe cognitive overload. All active Arabic reading is untimed; combat is an auto-battler.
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
| `--play` / `--play-lip` | `#C85A38` / `#943F25` | Baked Terracotta (Battle, Bosses, Combat CTAs) |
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
3. **Icons:** Minimal custom single-color `1.75px` stroke SVGs in `CustomGlyph.tsx` (`home`, `learn`, `roots`, `battle`, `ink`, `seed`, `speaker`, `lock`, `star`, `check`, `bolt`, `arrowRight`, `settings`).

---

## 3. Responsive Layout Architecture (Mobile + PC)

### Navigation Shell (`src/components/nav/NavShell.tsx`)
- **Mobile (`< 1024px`):** Minimal read-only top bar (`BADRA` + `Words · Ink`) and pinned **4-tab labeled bottom bar** (`Home`, `Learn`, `Roots`, `Battle`) with `48px+` touch targets. Automatically hides during full-screen Lessons and active Battle playback.
- **PC (`>= 1024px`):** Fixed `220px` left sidebar (`BADRA`, 4 labeled nav tabs, Words/Ink summary, Settings button). Main content centers inside `max-w-5xl mx-auto px-8 py-8`.

### Section Layouts
1. **Home (`/` — Smart Launchpad):**
   - *Mobile:* Vertical stack: (1) Compact Active Squad Strip (read-only stage + active word chips), (2) Full-width **Smart Hero Card** (single primary CTA adapting automatically: `Start First Word` → `Quick Review (2× Boost)` → `Boss Ready` → `Next Lesson`), (3) Two compact thumb-zone tiles (`Idle Reward: +Ink [Claim]` | `Next Boss [Battle]`).
   - *PC:* `65% / 35%` asymmetric grid. Left column: Active Squad Strip + dominant Smart Hero Card. Right rail: Idle Reward card, Next Boss card, and 3 Recent Roots tiles.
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
     - Shelf items have no Upgrade, Craft, or Battle actions.
4. **Battle (`/battle` — 3×2 Auto-Battler):**
   - *Mobile:* Vertical stack: Boss + Semantic Hint strip → compact 3×2 Player Grid (Front/Back rows) → swipeable tabbed Word Bench (`Units` / `Tools` / `Places` / `Wards`) + pinned Terracotta `Battle` CTA (bench collapses during playback).
   - *PC:* Horizontal arena: Top bar (Stage selector, Boss Semantic Hint, Active Family Bonuses) → Left-vs-Right stage (Player 3×2 Grid left vs. Enemy/Boss right) → Bottom wide tabbed Word Bench + `Battle` CTA.

---

## 4. Progressive Disclosure & Adaptive Terminology

### Plain-English UX Rule
Never invent confusing fantasy jargon (*Scriptorium*, *Pattern Prism*, *Attunement*, *Unwritten Guardian*). Use direct language scaling automatically via `uiTier` (with manual override in Settings & `?dev=1`):

| Concept | Tier 1: Beginner (0–10 words) | Tier 2: Growing (11–18 words) | Tier 3: Fluent (19+ words) |
| :--- | :--- | :--- | :--- |
| Root | `Root` | `Root (الجذر)` | `الجذر` *(hover: Root)* |
| Pattern | `Word Shape` | `Pattern (الوزن)` | `الوزن` *(hover: Pattern)* |
| `فَاعِل` | `Doer (Unit)` | `فَاعِل · Doer` | `فَاعِل` |
| `مِفْعَال` | `Tool (Gear)` | `مِفْعَال · Tool` | `مِفْعَال` |
| `مَفْعَل` | `Place (Row Buff)` | `مَفْعَل · Place` | `مَفْعَل` |
| `مَفْعُول` | `State (Ward)` | `مَفْعُول · State` | `مَفْعُول` |
| Review | `Quick Review (2× Boost)` | `Quick Review (2× Boost)` | `مُرَاجَعَة (2× Boost)` |

### Behavior-Gated Milestones (Zero Day-1 Overwhelm)
- **Milestone 0 (0 Words):** Only Home's Smart Hero (`Start Your First Word` + `Already read Arabic? 60s Skip`) and the `Learn` tab are visible. Squad Strip, Idle Ink, Battle, and Roots tabs are hidden.
- **Milestones are cumulative:** Reaching a milestone directly (e.g. M2 via Placement) also grants every earlier milestone's unlocks.
- **Milestone 1 (Lesson `L1-1` Complete — 5 Words, `ك-ت-ب` Root Revealed):** Unlocks `Battle` tab, **Unit slots (`0..5`, max 4 active Units)**, and **Place (Row) slots** (`frontTerrain`, `backTerrain`), supporting the guided Stage `1-1` victory using `كَاتِب` + `مَكْتَب`.
- **Milestone 2 (Stage `1-1` Won OR Placement Gate Passed):** Passing the Placement Gate sets Milestone 2 directly, intentionally skipping M1's guided Stage `1-1` tutorial (Stage `1-1` stays playable on `/battle`). Unlocks the **Ward slot** (supports `maktub` via Placement, Early Craft, or `L1-2`), Active Squad Strip, `Idle Reward` (`Claim Ink`), `Roots` tab, and `Family Bonus (2/2)`.
- **Milestone 3 (Lesson `L1-4` Complete / First Tool `مِفْتَاح` OR First FSRS Review Due):** Unlocks **Tool (Gear) slots on Units** (supports `miftah`) and the `Quick Review (2× Boost)` Hero state, and auto-shifts to Tier 2 labels at 11 words.
- **Milestone 4 (Stage `1-5` Boss Defeated OR First `2★` Promotion):** Unlocks Chapter 2 Battle stages, `2★` Partial-Vowel & `3★` Unvoweled Phrase Mastery challenges, and Tier 3 auto-unlock at 19 words.

---

## 5. Arabic Pedagogy, Lesson Engine & FSRS-6

### Sequential Learn Path
Main Learn path nodes are 100% free and unlock strictly in order: `L1-1` → `L1-2` → `L1-3` → `L1-4` → `L1-P` → `L2-1` → `L2-2` → `L2-3` → `L2-4` → `L2-P`. Completed nodes can be replayed at any time.

### Placement Gate (60s Optional Skip at Milestone 0)
5 audio-to-word taps (`بَاب`, `كِتَاب`, `مَكْتَب`, `مِفْتَاح`, `عَالِم`). Scoring `>= 4/5`:
- Marks `L1-1` and `L1-2` complete, unlocking `bab`, `kataba`, `kitab`, `katib`, `maktab`, `maktub` at `1★` (initializing their FSRS cards) and the `ktb` Root.
- Opens `L1-3` as the next Learn node.
- Auto-deploys `katib` + `maktab` + `maktub` to the Battle board.
- Awards `+60 Ink` (no separate lesson-completion Ink for the two skipped nodes).
- Sets Milestone 2 directly, intentionally skipping M1's guided tutorial while leaving Stage `1-1` playable on `/battle`.

### Lesson Cadence
- **`L1-1` — Guided Onboarding Arc (~5–8 min):** `bab` + letters → `kataba` / `kitab` → `ك-ت-ب` Root Reveal → Forge `katib` / `maktab` → Phrase & Blind Audio. The new player reaches the first battle win (guided Stage `1-1`) within 10 minutes of starting.
- **Standard lessons (`L1-2`..`L2-4`, ~2.5–3.5 min):** Run the 5-beat loop below **once per lesson**, cycling Beats 1–2 swiftly across all target words before Beats 3–5.
- **Passages (`L1-P`, `L2-P`):** Mini-passage read + phrase taps (see §7D).

### The 5-Beat "Forge & Deploy" Lesson (Standard Lessons, 2.5–3.5 Minutes)
1. **Imprint (15s):** Audio plays; `CursiveMorphStage` executes RTL baseline sweep → golden ligature bridge → delayed *nuqat* highlight. Zero quiz pressure.
2. **Forge (30s):** Snap ceramic Root + Word Shape tiles (or Letter + Vowel tiles in `L1-1`). Non-connectors (`ا د ذ ر ز و`) render a crisp flat ceramic stopper edge on the left; connectors render an open golden notch.
3. **Deduce or Duel (25s):** Plain-English root + shape clues above 3 meaning choices (explicitly flagging mild semantic drift like `مَكْتَب` = desk/office), OR an **Acoustic Duel**, OR a **True Cousin vs. Impostor** root check.
4. **Phrase & Echo (35s):** Drop the new ceramic tile into a natural 2–4 word MSA phrase with prosodic audio + lightweight `"Say it aloud once"` echo cue.
5. **Deploy & Bloom (30s):** Blind audio-first check (no English). Passing glazes each new word to `1★`, adds it to the Root Garden (and, for derived pattern words only, the Battle Bench), and initializes its FSRS card. Lesson-completion Ink is awarded once per completed lesson node (see §6 *Lesson Ink*).
   - **Mastery Check:** If a target word was already unlocked via Early Craft, the lesson runs normally but skips the duplicate unlock and instead logs a clean FSRS review for that word (counting toward 2★).

### The 6 Exercise Types
1. `sound_dot_match` — Audio → pick matching dotted tile from the same base-shape family (`ب ت ث`).
2. `join_or_break` — Predict if two letters link with a golden bridge or break cleanly (`ا د ذ ر ز و`).
3. `morph_craft` — Slot 3-letter Root tile into Word Shape mold → triggers `CursiveMorphStage`.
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
- **Quick Review Sprint:** Always capped at **6–8 due cards** (prioritizing deployed Battle squad tiles first, then lowest retrievability). Completion awards `+30 Ink` and activates **2× Idle Ink Boost for 12 hours** (zero punishing decay).
- **3-Star Ceramic Ascension:**
  - `1★` (Raw Clay): Full *harakat* + color-coded root + English gloss (`1.0×` Battle stats).
  - `2★` (Glazed): Auto-promotes at `FSRS stability >= 5 days` & `>= 2 clean reviews` (clean = zero hints, at most 1 replay) (or passing a 2★ Challenge). Uses **Partial Vowelization** (zero English) + Tile Assembly / Root Spotter (`1.45×` Battle stats).
  - `3★` (Master Ceramic): Auto-promotes at `FSRS stability >= 14 days` & `>= 2 clean 2★ Phrase Fills`. Uses **Unvoweled MSA strictly inside a contextual phrase** (`2.0×` Battle stats).

---

## 6. Economy & Deterministic 3×2 Auto-Battler Math

### Idle Ink (`src/engine/idleEconomy.ts`)
- Pure timestamp-delta math (zero `setInterval` persistence):
  - `completedRootsBonus = 1 + (0.05 * completedRootFamilyCount)`
  - `baseRatePerHour = (12 + 4 * highestStageCleared + 3 * totalWordStars) * completedRootsBonus`
  - `offlineCapHours = 12`
  - `effectiveMultiplier = now < boostExpiresAt ? 2 : 1`
  - `claimableInk = Math.floor(Math.min(elapsedHours, 12) * baseRatePerHour * effectiveMultiplier)`
- **Input definitions:**
  - `highestStageCleared`: integer `0..10` — the highest `stageIndex` (§7E) cleared; `0` = none.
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
  - **Ceramic Level Upgrade (`Lv 1 → Lv 5`, `+8%` HP/ATK per level):** `40 * currentLevel Ink`.

### Deterministic Combat (`src/engine/battleSim.ts`)
- Pure TypeScript function: `simulateBattle(playerBoard, stageConfig, seed, sealBroken): BattleResult` (zero React imports, zero timers).
- **Board:** 6 slots (`front: [0,1,2]`, `back: [3,4,5]`), max 4 active Units, 1 Tool per Unit, 1 Place per Row (`frontTerrain`, `backTerrain`), 1 active Ward slot. Only derived pattern words (`unit`, `tool`, `place`, `ward`) can be deployed; Foundational Words never appear on the Bench.
- **Targeting (both sides):** Clear the Front Row (slots `0, 1, 2`) before the Back Row (slots `3, 4, 5`). Within the active row, target the lowest living slot index (`0 → 1 → 2`, then `3 → 4 → 5`).
- **Tick Rate:** `250ms` per tick, max `80` ticks (`20s`). Outputs `BattleEvent[]` (`spawn`, `ward_trigger`, `attack`, `resonance`, `heal`, `unit_ko`, `victory`, `defeat`) for Framer Motion playback (`1×` / `2×` toggle).
- **Multipliers:**
  - Star Literacy: `1★ = 1.0`, `2★ = 1.45`, `3★ = 2.0`. Level: `1 + 0.08 * (level - 1)`.
  - Root Family Bonus: **All** unique deployed tiles (Units, Tools, Places, Ward) count toward the threshold. `2` unique tiles from the same root = `+20% HP & ATK`; `3+` = `+40% HP & ATK` + **Root Resonance** strike (`+50% ATK`) every 3rd attack. The HP/ATK bonus and Resonance apply to every deployed Unit of that Root **plus** any host Unit equipping a Tool of that Root.
    - **No stacking on a host:** a Unit whose own root and whose Tool's root both qualify gets the **better** of the two bonuses (never the sum). Resonance applies if either of those families has `3+` tiles.
  - **What Star × Level scale:** Unit HP, ATK and heal, and the Ward shield amount (`22 × Star × Level`). Tool (`+25% ATK`, `+35%` vs Boss, `+25%` crit), Place (`+20%`) and `Exposed` (`+15%`) percentages stay flat.
  - Tool (`مِفْعَال`): `+25% ATK` to host unit + perk:
    - `مِفْتَاح` (`miftah`): the standard `+25% ATK` (always active, not additional) + auto-shatters `fth` Boss Seals + `+35%` bonus damage against Boss enemies (whether sealed or unsealed).
    - `مِنْظَار` (`minzar`): `+25%` crit chance for `1.75×` dmg (rolled via the seeded RNG).
  - Place (`مَفْعَل`): Front Row (`+20% Max HP`) or Back Row (`+20% ATK`).
  - Ward (`مَفْعُول`): Triggers at tick `0` and tick `24`:
    - `maktub` / `mahfuz`: Grants team-wide `+22` Shield.
    - `maftuh` / `malum`: Applies **`Exposed`** to all living enemies for `16` ticks (`4.0s`): `+15%` incoming damage multiplier, non-stacking (re-application refreshes duration).
- **Healer (`alim`):** On each action tick (every `5` ticks), deals `14` base ATK to its target enemy **and** heals the living ally with the lowest current HP% (tie-break: lowest slot index `0..5`) for `16` base HP. Both values are scaled by Star, Level, and Family multipliers; healing is capped at `maxHp`.
- **Boss Lock-Break:** Boss stages (`1-5`, `2-5`) open an untimed `BossSealModal` before tick `0`. Cracking the Seal word's 3 root letters (`RootSpotter`) **OR** fielding at least 1 tile from the Boss's counter-root shatters the Boss's **60% Damage Reduction Seal** to `0%`.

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
**Foundational Words vs. Battle Tiles:**
- The **7 Foundational Words** (role `verb` / `noun`: `bab`, `kataba`, `kitab`, `fataha`, `alima`, `hafiza`, `nazara`) never appear on the Battle Bench. They live in the Root Garden, unlock their Root Family, count toward `totalWordStars` (`+3 Ink/hr` per star), and count toward completed Root Family mastery (`+5%` Idle Ink).
- The **14 derived pattern words** (role `unit` / `tool` / `place` / `ward`) become playable ceramic tiles on the Battle Bench.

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
  baseStats?: BattleStats;    // the 14 Battle Tiles only (unit / tool / place / ward); omitted on Foundational words
  craftInkCost: number | null; // null = not early-craftable (only maktub, miftah, maftuh, malam, malum are non-null)
  lessonId: LessonId;         // free Learn node that unlocks this word
}
```

**Phrase rules:**
- The 3★ phrase is always `stripHarakat(phraseVoweled)` (§8). It is never hand-authored.
- `phraseTargetIndex` is the 0-based whitespace-token index of the target word. It is identical across `phraseVoweled`, `phrasePartial`, and `phraseUnvoweled`, and is what `phrase_fill` blanks out.
- The target token at `phraseTargetIndex` may carry the `الـ` prefix (e.g. `الكِتاب`).

| ID | Root | Role (`Pattern`) | 1★ Voweled | 2★ Partial | 3★ Unvoweled | English | Context Phrase (1★) | Phrase English | Stats (HP/ATK/Ticks) | `craftInkCost` | `ttsOverride` | `phrasePartial` (2★) | `phraseTargetIndex` |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `bab` | `null` | `noun` | `بَاب` | `باب` | `باب` | Door | `هٰذَا بَاب المَكْتَب` | This is the office door | — | `null` | `بَابْ` | `هذا باب المكتب` | `1` |
| `kataba` | `ktb` | `verb` | `كَتَبَ` | `كَتَب` | `كتب` | He wrote | `كَتَبَ الكَاتِب الكِتَاب` | The writer wrote the book | — | `null` | `كَتَبَ` | `كَتَب الكاتب الكتاب` | `0` |
| `kitab` | `ktb` | `noun` | `كِتَاب` | `كِتاب` | `كتاب` | Book | `الكِتَاب عَلَى المَكْتَب` | The book is on the desk | — | `null` | `كِتَابْ` | `الكِتاب على المكتب` | `0` |
| `katib` | `ktb` | `unit` (`فَاعِل`) | `كَاتِب` | `كاتِب` | `كاتب` | Writer | `الكَاتِب فِي المَكْتَب` | The writer is in the office | `110 / 22 / 5` (DPS) | `null` | `كَاتِبْ` | `الكاتِب في المكتب` | `0` |
| `maktab` | `ktb` | `place` (`مَفْعَل`) | `مَكْتَب` | `مَكتَب` | `مكتب` | Desk / Office | `هٰذَا مَكْتَب الكَاتِب` | This is the writer's desk | Row Buff | `null` | `مَكْتَبْ` | `هذا مَكتَب الكاتب` | `1` |
| `maktub` | `ktb` | `ward` (`مَفْعُول`) | `مَكْتُوب` | `مَكتُوب` | `مكتوب` | Written / Letter | `هٰذَا كِتَاب مَكْتُوب` | This is a written book | Team Shield | `45` | `مَكْتُوبْ` | `هذا كتاب مَكتُوب` | `2` |
| `fataha` | `fth` | `verb` | `فَتَحَ` | `فَتَح` | `فتح` | He opened | `فَتَحَ الكَاتِب البَاب` | The writer opened the door | — | `null` | `فَتَحَ` | `فَتَح الكاتب الباب` | `0` |
| `fatih` | `fth` | `unit` (`فَاعِل`) | `فَاتِح` | `فاتِح` | `فاتح` | Opener | `هٰذَا فَاتِح البَاب` | This is the door opener | `115 / 20 / 5` (Breaker) | `null` | `فَاتِحْ` | `هذا فاتِح الباب` | `1` |
| `miftah` | `fth` | `tool` (`مِفْعَال`) | `مِفْتَاح` | `مِفتاح` | `مفتاح` | Key | `هٰذَا مِفْتَاح البَاب` | This is the door key | `+25% ATK, fth Seal shatter, +35% vs Boss` | `55` | `مِفْتَاحْ` | `هذا مِفتاح الباب` | `1` |
| `maftuh` | `fth` | `ward` (`مَفْعُول`) | `مَفْتُوح` | `مَفتُوح` | `مفتوح` | Open / Unlocked | `البَاب مَفْتُوح` | The door is open | Exposed (`+15%` dmg taken) | `55` | `مَفْتُوحْ` | `الباب مَفتُوح` | `1` |
| `alima` | `alm` | `verb` | `عَلِمَ` | `عَلِم` | `علم` | He knew | `عَلِمَ العَالِم وَ الكَاتِب` | The scholar and writer knew | — | `null` | `عَلِمَ` | `عَلِم العالم و الكاتب` | `0` |
| `alim` | `alm` | `unit` (`فَاعِل`) | `عَالِم` | `عالِم` | `عالم` | Scholar | `العَالِم فِي المَكْتَب` | The scholar is in the office | `105 / 14 / 5` (Heals 16, lowest HP%) | `null` | `عَالِمْ` | `العالِم في المكتب` | `0` |
| `malam` | `alm` | `place` (`مَفْعَل`) | `مَعْلَم` | `مَعلَم` | `معلم` | Landmark | `هٰذَا مَعْلَم مَعْلُوم` | This is a known landmark | Row Buff | `60` | `مَعْلَمْ` | `هذا مَعلَم معلوم` | `1` |
| `malum` | `alm` | `ward` (`مَفْعُول`) | `مَعْلُوم` | `مَعلُوم` | `معلوم` | Known | `هٰذَا الكِتَاب مَعْلُوم` | This book is known | Exposed (`+15%` dmg taken) | `60` | `مَعْلُومْ` | `هذا الكتاب مَعلُوم` | `2` |
| `hafiza` | `hfz` | `verb` | `حَفِظَ` | `حَفِظ` | `حفظ` | He guarded | `حَفِظَ الحَافِظ البَاب` | The guardian guarded the door | — | `null` | `حَفِظَ` | `حَفِظ الحافظ الباب` | `0` |
| `hafiz` | `hfz` | `unit` (`فَاعِل`) | `حَافِظ` | `حافِظ` | `حافظ` | Guardian | `الحَافِظ فِي المَعْلَم` | The guardian is at the landmark | `165 / 15 / 6` (Tank) | `null` | `حَافِظْ` | `الحافِظ في المعلم` | `0` |
| `mahfuz` | `hfz` | `ward` (`مَفْعُول`) | `مَحْفُوظ` | `مَحفُوظ` | `محفوظ` | Protected | `الكِتَاب مَحْفُوظ فِي المَكْتَب` | The book is protected in the office | Team Shield | `null` | `مَحْفُوظْ` | `الكتاب مَحفُوظ في المكتب` | `1` |
| `nazara` | `nzr` | `verb` | `نَظَرَ` | `نَظَر` | `نظر` | He looked | `نَظَرَ النَّاظِر مِنَ البَاب` | The watcher looked from the door | — | `null` | `نَظَرَ` | `نَظَر الناظر من الباب` | `0` |
| `nazir` | `nzr` | `unit` (`فَاعِل`) | `نَاظِر` | `ناظِر` | `ناظر` | Watcher | `النَّاظِر فِي المَنْظَر` | The watcher is at the lookout | `100 / 24 / 4` (Scout) | `null` | `نَاظِرْ` | `الناظِر في المنظر` | `0` |
| `minzar` | `nzr` | `tool` (`مِفْعَال`) | `مِنْظَار` | `مِنظار` | `منظار` | Lens / Spyglass | `هٰذَا مِنْظَار النَّاظِر` | This is the watcher's spyglass | `+25% ATK, +25% Crit` | `null` | `مِنْظَارْ` | `هذا مِنظار الناظر` | `1` |
| `manzar` | `nzr` | `place` (`مَفْعَل`) | `مَنْظَر` | `مَنظَر` | `منظر` | View / Lookout | `هٰذَا مَنْظَر مَعْلُوم` | This is a known view | Row Buff | `null` | `مَنْظَرْ` | `هذا مَنظَر معلوم` | `1` |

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
| `L1-1` | Ch 1 | First Words & First Root *(Guided Onboarding, ~5–8 min)* | `ب ت ك م ا` + Fatha/Kasra (zero throat sounds); arc: `bab` + letters → `kataba`/`kitab` → Root Reveal `ك-ت-ب` → Forge `katib`/`maktab` → Phrase & Blind Audio | `bab`, `kataba`, `kitab`, `katib`, `maktab` | `sound_dot_match`, `join_or_break`, `morph_craft`, `phrase_fill` |
| `L1-2` | Ch 1 | Wards & Everyday Glue | Damma (`ُ`), long `و`, `مَفْعُول`, glue words `فِي / عَلَى / هٰذَا / الـ` | `maktub` | `morph_craft`, `acoustic_or_cousin` (impostor), `phrase_fill` |
| `L1-3` | Ch 1 | Opening Doors (`ف-ت-ح`) | `ف ح` + **Acoustic Duel 1** (`ح` vs `ه`) | `fataha`, `fatih` | `acoustic_or_cousin` (duel), `morph_craft`, `phrase_fill` |
| `L1-4` | Ch 1 | Tools & Boss Seals | Pattern `مِفْعَال` (Tool) + `RootSpotter` prep for Stage `1-5` | `miftah`, `maftuh` | `morph_craft`, `root_spotter`, `phrase_fill` |
| `L1-P` | Ch 1 | Courtyard Reading I | Mini-Passage 1 comprehension & audio echo | — *(Bonus +40 Ink)* | Passage read + 2 phrase taps |
| `L2-1` | Ch 2 | Sound of `ع` & Scholars (`ع-ل-م`) | `ع ل` + **Acoustic Duel 2** (`ع` vs `ا`) + glue `وَ` | `alima`, `alim` | `acoustic_or_cousin` (duel), `morph_craft`, `phrase_fill` |
| `L2-2` | Ch 2 | Landmarks & Knowledge | `مَفْعَل` + `مَفْعُول` + True Cousin vs. Impostor | `malam`, `malum` | `morph_craft`, `acoustic_or_cousin` (impostor), `root_spotter` |
| `L2-3` | Ch 2 | Guardians (`ح-ف-ظ`) | `ظ` + Tank & Shield synergy | `hafiza`, `hafiz`, `mahfuz` | `sound_dot_match`, `morph_craft`, `phrase_fill` |
| `L2-4` | Ch 2 | The Lookout (`ن-ظ-ر`) | `ن ر` (non-connector `ر`) + glue `مِنْ` + 2nd Tool | `nazara`, `nazir`, `minzar`, `manzar` | `join_or_break`, `morph_craft`, `root_spotter`, `phrase_fill` |
| `L2-P` | Ch 2 | Courtyard Reading II | Mini-Passage 2 comprehension & audio echo | — *(Bonus +60 Ink)* | Passage read + 3 phrase taps |

### E. Exact PvE Stage Curves (`src/data/mvpStages.ts`)
Each stage carries an explicit integer `stageIndex` (`1..10`). `highestStageCleared` (§6) stores the highest cleared `stageIndex` (`0` = none).

| `stageIndex` | Stage | Name | Enemy Roster (Row: HP / ATK / Ticks) | Boss Seal / Counter | Reward |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `1` | `1-1` | First Step | Front: 1× Ink Wisp (`75 / 10 / 6`) | — | `+35 Ink` (Unlocks M2) |
| `2` | `1-2` | Courtyard Dust | Front: 2× Ink Wisp (`70 / 9 / 6`) | — | `+40 Ink` |
| `3` | `1-3` | Shadow Scribe | Front: `95 / 12 / 6`, Back: `75 / 14 / 5` | — | `+45 Ink` |
| `4` | `1-4` | Locked Hallway | Front: 2× `110 / 13 / 6`, Back: `85 / 15 / 5` | — | `+50 Ink` |
| `5` | `1-5` | **Boss: The Sealed Gate** | Front: **Sealed Gate** (`340 / 18 / 5`) | Seal: `مَفْتُوح` (`fth`) · `60%` DR if unbroken | `+100 Ink` (Unlocks M4) |
| `6` | `2-1` | Outer Steps | Front: 2× `135 / 15 / 6`, Back: `100 / 17 / 5` | — | `+60 Ink` |
| `7` | `2-2` | Whispering Arch | Front: `175 / 16 / 6`, Back: 2× `120 / 17 / 5` | — | `+65 Ink` |
| `8` | `2-3` | Stone Sentinel | Front: 2× `180 / 17 / 6`, Back: `150 / 19 / 5` | — | `+70 Ink` |
| `9` | `2-4` | Archive Guard | Front: 2× `205 / 18 / 6`, Back: 2× `135 / 19 / 5` | — | `+80 Ink` |
| `10` | `2-5` | **Boss: The Silent Archive** | Front: Sentinel (`160 / 14 / 6`) + **Silent Archive** (`680 / 24 / 5`) | Seal: `مَعْلُوم` (`alm`) · `60%` DR if unbroken | `+150 Ink` |

---

## 8. Audio Pipeline & Cursive Morph Choreography

### Audio (`src/lib/audio.ts` + `scripts/generate-audio.ts`)
- `.env.local.example` defines `ELEVENLABS_API_KEY=` and `ELEVENLABS_VOICE_ID=`.
- `scripts/generate-audio.ts` runs via `npx tsx scripts/generate-audio.ts`. It imports `src/data/mvpLexicon.ts` and `src/data/mvpCurriculum.ts` directly and never keeps its own copy of any Arabic string.
- It sends each word's vetted `ttsOverride` from §7B **verbatim** to ElevenLabs. Those values already carry an explicit final sukun `ْ` on isolated nouns, e.g. `كِتَابْ`, `مِفْتَاحْ`, to block `-u`/`-i` hallucinations. The script never computes or appends harakat itself.
- It also sends each 1★ phrase, glue word, acoustic-duel syllable, and mini-passage, writing `/public/audio/{id}.mp3` and `/public/audio/{id}_phrase.mp3` (and keyed clips for the rest), skipping files that already exist.
- Runtime fallback chain: `/audio/{key}.mp3` → `/api/tts` → `window.speechSynthesis` (`ar-SA`) behind a singleton `AbortController` mutex. Battle audio fires **only** on Boss Lock-Break and Root Resonance casts (max 1 clip per `2500ms`).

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
├── generate-audio.ts           # ElevenLabs static MP3 generator (npx tsx; imports mvpLexicon/mvpCurriculum)
└── test-battle-sim.ts          # Deterministic battle verification test
src/
├── app/
│   ├── globals.css             # Tailwind v4 @theme inline + Tactile Ceramic tokens
│   ├── layout.tsx              # Google Fonts + NavShell + DevQaDrawer
│   ├── page.tsx                # Home (Smart Launchpad)
│   ├── learn/
│   │   ├── page.tsx            # Chapter Path (+ PC Lesson Preview pane)
│   │   └── [lessonId]/page.tsx # Full-screen LessonRunner (deep-linkable, e.g. /learn/L1-1?dev=1)
│   ├── roots/page.tsx          # Root Garden (5 Roots) + Everyday Words shelf / PC Split Codex
│   ├── battle/page.tsx         # 3×2 Auto-Battler + BossSealModal
│   └── api/tts/route.ts        # ElevenLabs fallback route
├── components/
│   ├── ceramic/                # 6 locked primitives: SurfacePlate, CeramicButton, WordTile,
│   │                           #   CustomGlyph, ProgressBar, ArabicText
│   ├── nav/                    # NavShell + SettingsDrawer
│   ├── morph/                  # CursiveMorphStage
│   ├── lesson/                 # LessonRunner, PlacementGate, QuickReviewModal, 6 exercises
│   ├── roots/                  # RootDetailInspector, EarlyCraftModal, EverydayWordsShelf
│   ├── battle/                 # BattleArena, SquadGrid, WordBench (derived words only), BossSealModal
│   └── dev/                    # DevQaDrawer (?dev=1)
├── data/
│   ├── mvpLexicon.ts
│   ├── mvpCurriculum.ts
│   └── mvpStages.ts
├── engine/
│   ├── arabicUtils.ts
│   ├── battleSim.ts
│   ├── fsrsEngine.ts
│   └── idleEconomy.ts
├── lib/
│   ├── audio.ts
│   └── uiLabels.ts
└── store/
    ├── storage.ts
    └── useBadraStore.ts
```

### QA Harness (`?dev=1`)
Hidden unless `?dev=1` is present in the URL: 1-click buttons to jump to Milestone `0 / 1 / 2 / 3 / 4`, add `+500 Ink`, fast-forward idle clock `+6h`, force `6 FSRS cards due`, switch `UI Tier 1 / 2 / 3`, and Reset State.