/**
 * Roots — the single source of truth for the 3-letter roots, wrapping the vetted SPEC §7A table in
 * `mvpLexicon.ts` (which `test-sprint1-engines.ts` re-checks against SPEC). Adds the plain-English
 * spelling (`K-T-B`, built from the letters' own `latin` labels) and an emblem glyph.
 */
import type { GlyphName } from "@/components/ceramic/CustomGlyph";
import { ROOT_IDS as VETTED_ROOT_IDS, ROOTS as VETTED_ROOTS } from "../mvpLexicon";
import type { RootId } from "../types";
import { letterByGlyph } from "./letters";

export interface RootInfo {
  id: RootId;
  /** The three root letters, right to left (vetted). */
  letters: readonly [string, string, string];
  coreMeaning: string;
  /** A `CustomGlyph` drawn next to the root in reveals and the Root Garden. */
  emblemId: GlyphName;
  /** Plain-English spelling for prompts: `K-T-B`. */
  latin: string;
}

const EMBLEMS: Readonly<Record<RootId, GlyphName>> = {
  ktb: "ink",
  fth: "lock",
  alm: "star",
  hfz: "vault",
  nzr: "seed",
  drs: "learn",
  jls: "home",
  dkhl: "lock",
  khrj: "arrowRight",
};

function latinOf(letters: readonly string[]): string {
  return letters.map((l) => (letterByGlyph(l)?.latin ?? l).toUpperCase()).join("-");
}

export const ROOT_ENTITY_IDS: readonly RootId[] = VETTED_ROOT_IDS;

export const ROOT_ENTITIES: Readonly<Record<RootId, RootInfo>> = Object.fromEntries(
  VETTED_ROOT_IDS.map((id) => {
    const r = VETTED_ROOTS[id];
    return [id, { id, letters: r.letters, coreMeaning: r.core, emblemId: EMBLEMS[id], latin: latinOf(r.letters) }];
  }),
) as Record<RootId, RootInfo>;
