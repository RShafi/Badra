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
import { L3_1 } from "./L3-1";
import { L3_2 } from "./L3-2";
import { L3_3 } from "./L3-3";
import { L3_4 } from "./L3-4";
import { L3_5 } from "./L3-5";
import { L3_P } from "./L3-P";
import type { LessonManifest } from "./types";

export type { CompareWith, EarContrastLabels, FamilyExtras, FamilyStack, LessonManifest, LetterFormId, LexRef, SoundPoint, StepSpec, StepSpecKind, StepText, StoryCheckSpec, VowelCalloutSpec } from "./types";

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
  "L3-1": L3_1,
  "L3-2": L3_2,
  "L3-3": L3_3,
  "L3-4": L3_4,
  "L3-5": L3_5,
  "L3-P": L3_P,
};
