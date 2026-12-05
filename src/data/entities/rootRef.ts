/**
 * Root popover data (`{root:id}` in a copy line): the root's letters, its plain core meaning and its
 * words, all read from the vetted root and lexicon tables. Pure functions, no React.
 */
import { WORD_IDS, WORDS } from "../mvpLexicon";
import type { RootId, WordId } from "../types";
import { ROOT_ENTITIES } from "./roots";

export interface RootRefInfo {
  rootId: RootId;
  /** The root letters joined with “-” (vetted), e.g. ك-ت-ب. */
  letters: string;
  /** Plain-English spelling: `K-T-B`. */
  latin: string;
  /** The core meaning as it reads after a colon: `Writing` → `writing`. */
  coreMeaning: string;
  /** The root's words, in lexicon order, filtered to what the learner has been taught. */
  wordIds: WordId[];
}

/**
 * Everything a root popover shows. `known` limits the word row to words already taught (omit it outside
 * a lesson to list every word of the root); `hidden` drops words the current drill asks for.
 */
export function rootRefInfo(rootId: RootId, scope: { known?: ReadonlySet<WordId>; hidden?: ReadonlySet<WordId> } = {}): RootRefInfo {
  const root = ROOT_ENTITIES[rootId];
  const wordIds = WORD_IDS.filter((id) => WORDS[id].rootId === rootId && (!scope.known || scope.known.has(id)) && !scope.hidden?.has(id));
  return { rootId, letters: root.letters.join("-"), latin: root.latin, coreMeaning: root.coreMeaning.toLowerCase(), wordIds };
}
