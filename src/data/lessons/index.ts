/** Every lesson's manifest, by lesson ID (the Learn path order lives in `mvpCurriculum.ts` LESSONS). */
import type { LessonId } from "../types";
import { L1_1 } from "./L1-1";
import { L1_2 } from "./L1-2";
import { L1_3 } from "./L1-3";
import { L1_P } from "./L1-P";
import { L2_1 } from "./L2-1";
import { L2_2 } from "./L2-2";
import { L2_3 } from "./L2-3";
import { L2_4 } from "./L2-4";
import { L2_P } from "./L2-P";
import type { LessonManifest } from "./types";

export type { CompareWith, EarContrastLabels, FamilyExtras, FamilyStack, LessonManifest, LetterFormId, LexRef, StepSpec, StepSpecKind, StepText, StoryQuestionSpec, VowelCalloutSpec } from "./types";

export const LESSON_MANIFESTS: Readonly<Record<LessonId, LessonManifest>> = {
  "L1-1": L1_1,
  "L1-2": L1_2,
  "L1-3": L1_3,
  "L1-P": L1_P,
  "L2-1": L2_1,
  "L2-2": L2_2,
  "L2-3": L2_3,
  "L2-4": L2_4,
  "L2-P": L2_P,
};
