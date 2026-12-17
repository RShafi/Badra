# Badra

Badra is an interactive web application for learning Arabic through its three-letter root-and-pattern system. Instead of relying on rote memorization, learners deduce new words from shared roots—connecting actions, states, people, and places across guided exercises and short reading capstones.

## Core Features

* **Root-and-Pattern Curriculum (3 Chapters, 15 Lessons):** Progresses from foundational letters and roots (`L1-1` through `L3-5`) into three multi-sentence reading capstones (`L1-P`, `L2-P`, `L3-P`).
* **Active Phrase Comprehension:** Phrase reading steps hide English glosses before submission, allow selective tap-to-peek on previously learned words, lock the current lesson's target words, and test comprehension with fill-in-the-blank translations.
* **Capstone Reading & Root Lens:** Chapter capstones combine learned roots into short stories with an optional **Root Lens** toggle, word-by-word lookup popovers, and a full-story victory read.
* **Tap-to-Play Audio:** Individual word clips and connected phrase recordings managed through a global audio mutex—no auto-play.
* **Words Learned & Codex:** Cumulative end-of-lesson recaps grouped by root family, alongside a Root Codex and review schedule for tracking mastery.
* **BiDi-Safe & Responsive UI:** Built for both Dark and Light themes across desktop (`1440px`) and mobile (`390px`), with `<bdi>` isolation for inline Arabic tokens and neutral styling for definite prefixes (`الـ`).

## Tech Stack

* **Framework:** Next.js (App Router), React, TypeScript
* **Testing & QA:** Playwright (visual, layout, and interaction verification across Dark/Light themes and mobile/desktop viewports), `tsx` unit test suites, and custom curriculum validators
* **Linting & Typechecking:** ESLint, TypeScript (`tsc --noEmit`)

## Project Structure

```text
├── public/
│   └── audio/                 # Vetted word and connected phrase MP3 assets
├── scripts/
│   ├── validate*.ts           # Curriculum, copy, and asset integrity validators
│   ├── test-sprint1-engines.ts
│   ├── test-sprint2-lessons.ts
│   ├── test-mastery-warmup.ts
│   └── test-vault-engine.ts
├── src/
│   ├── components/
│   │   ├── lesson/            # LessonRunner, GuidedSteps, ReadAlong, LessonFooter
│   │   ├── mastery/           # FamilyRecap and completion views
│   │   ├── roots/             # Root Codex views and data resolvers
│   │   └── ui/                # Shared UI, GlossaryTerm, CopyScope
│   ├── data/
│   │   ├── entities/          # Glossary and word reference definitions
│   │   ├── lessons/           # 15 lesson manifests (L1-1.ts – L3-P.ts)
│   │   ├── mvpLexicon.ts      # Vetted Arabic lexicon and phrase entries
│   │   └── uiCopy.ts          # Centralized UI micro-copy
│   └── engine/                # Lesson compilation, grading, and progression logic
└── docs/
    └── LESSON_QA_RUBRIC.md    # Pedagogical and UI quality standards
```

## Getting Started

### Prerequisites

* Node.js (LTS recommended)
* npm

### Installation & Local Development

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```

Open `http://localhost:3000` in your browser to view the app.

## Verification & Quality Assurance

Badra uses automated curriculum validation, engine unit tests, and Playwright crawls to verify all 15 lessons before merging changes.

```bash
# Curriculum, copy, and asset validation
npm run validate

# Engine and lesson unit tests
npx tsx scripts/test-sprint1-engines.ts
npx tsx scripts/test-sprint2-lessons.ts
npx tsx scripts/test-mastery-warmup.ts
npx tsx scripts/test-vault-engine.ts

# Typechecking, linting, and production build
npx tsc --noEmit
npx eslint .
npm run build

# End-to-end lesson crawl, one lesson per run (repeat for each of the 15 lesson IDs)
npm run crawl -- L1-1
```

## Engineering Conventions

* **Centralized Micro-Copy:** All interactive UI labels live in `src/data/uiCopy.ts` rather than inline JSX.
* **Vetted Linguistic Data:** Arabic forms, harakat, roots, and transliterations are maintained strictly in lesson manifests and `mvpLexicon.ts`, referenced in copy via structured tokens (`{wordref}`, `{definiteref}`, `{waref}`, `{root}`).
* **Multi-Viewport QA:** UI changes are verified in both Dark and Light modes at `390×844` and `1440×900` to prevent sticky-footer overlap, popover clipping, and diacritic truncation.
