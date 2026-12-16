/**
 * Plain-English progressive labels (SPEC §4). Tier 1 = plain English, Tier 2 = bilingual,
 * Tier 3 = authentic Arabic. Arabic terms come from mvpLexicon.ts — never typed here.
 * Labels are returned as parts so the UI can render Arabic parts through ArabicText.
 */
import { PATTERNS, PATTERN_FOR_ROLE, TERMS } from "@/data/mvpLexicon";
import type { PatternId, PatternRole } from "@/data/types";
import type { UiTier } from "@/engine/gameTypes";
import { VAULTS_PARKED } from "./featureFlags";

export type { UiTier } from "@/engine/gameTypes";

export type LabelPart = { text: string; lang: "en" | "ar" };
export type UiLabel = { parts: LabelPart[]; /** Tooltip (Tier 3 English gloss). */ hover?: string };

export type LabelConcept = "root" | "pattern" | PatternId | "review";

const en = (text: string): LabelPart => ({ text, lang: "en" });
const ar = (text: string): LabelPart => ({ text, lang: "ar" });

const PATTERN_ENGLISH: Readonly<Record<PatternId, { tier1: string; short: string }>> = {
  faail: { tier1: "Doer", short: "Doer" },
  mifaal: { tier1: "Tool (Charm)", short: "Tool" },
  mafal: { tier1: "Place (Charm)", short: "Place" },
  mafool: { tier1: "State (Ward Charm)", short: "State" },
};

/** The 2× boost doubles Idle Ink, so it is only mentioned while the Vault game is live. */
const REVIEW_BOOST = VAULTS_PARKED ? "" : " (2× boost)";
const REVIEW_ENGLISH = `Quick Review${REVIEW_BOOST}`;

/** Resolves a concept label for the active UI tier (SPEC §4 terminology table). */
export function getLabel(concept: LabelConcept, tier: UiTier): UiLabel {
  switch (concept) {
    case "root":
      if (tier === 1) return { parts: [en("Root")] };
      if (tier === 2) return { parts: [en("Root ("), ar(TERMS.root), en(")")] };
      return { parts: [ar(TERMS.root)], hover: "Root" };
    case "pattern":
      if (tier === 1) return { parts: [en("Word pattern")] };
      if (tier === 2) return { parts: [en("Pattern ("), ar(TERMS.pattern), en(")")] };
      return { parts: [ar(TERMS.pattern)], hover: "Pattern" };
    case "review":
      if (tier === 3) return { parts: REVIEW_BOOST ? [ar(TERMS.review), en(REVIEW_BOOST)] : [ar(TERMS.review)], hover: "Quick Review" };
      return { parts: [en(REVIEW_ENGLISH)] };
    default: {
      const english = PATTERN_ENGLISH[concept];
      if (tier === 1) return { parts: [en(english.tier1)] };
      if (tier === 2) return { parts: [ar(PATTERNS[concept]), en(` · ${english.short}`)] };
      return { parts: [ar(PATTERNS[concept])] };
    }
  }
}

/** Label for a pattern word's role badge. */
export function roleLabel(role: PatternRole, tier: UiTier): UiLabel {
  return getLabel(PATTERN_FOR_ROLE[role], tier);
}

/** Flattens a label to plain text (aria-labels, titles). */
export function labelText(label: UiLabel): string {
  return label.parts.map((p) => p.text).join("");
}

/** Fixed plain-English UI copy (never fantasy jargon). */
export const UI_TEXT = {
  tabs: { home: "Home", learn: "Learn", roots: "Roots", vaults: "Vaults" },
  words: "Words",
  ink: "Ink",
  idleReward: "Idle reward",
  claim: "Claim",
  nextBoss: "Next Boss Vault",
  openVault: "Open Vault",
  startFirstWord: "Start your first word",
  placementSkip: "Already read Arabic? Take the 60-second skip",
  nextLesson: "Next lesson",
  bossReady: "Boss Vault ready",
  workbench: "Workbench",
  recentRoots: "Recent roots",
} as const;
