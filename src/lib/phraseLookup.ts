/**
 * What each tile of a phrase card opens, and which tiles of an active phrase check are peek tiles. Pure: vetted
 * data only, no React, so the card, its peek line and the tests all count the same tiles.
 */
import { definiteAudioKey } from "@/data/audioManifest";
import { isGlossaryId } from "@/data/entities/glossary";
import { definiteForm, joinedWaForm } from "@/data/entities/lexicon";
import { GLUE_IDS, GLUE_WORDS, WORDS, WORD_IDS } from "@/data/mvpLexicon";
import type { WordId } from "@/data/types";
import { splitDefiniteArticle, stripPunctuation } from "@/engine/arabicUtils";
import { phraseChunks, phraseWords, type PhraseChunk } from "./phrasePlayback";

/**
 * What a phrase tile can open: a glue word with a glossary entry (هٰذَا; a vetted variant with its own entry, مِنَ /
 * `mina`, opens that entry), or a vetted word's lookup (bare, with الـ, or joined to its وَ). A sun letter's added
 * shadda (الدَّارِس) is not part of the word, and a definite token's lookup keeps its الـ: its own clip,
 * transliteration and meaning (the learner, the book). `playable`: the clips the tile plays.
 */
export function chunkLookup(chunk: PhraseChunk) {
  const playable = chunk.key ? [{ key: chunk.key }] : chunk.words.filter((w) => w.key);
  const glue = GLUE_IDS.find((g) => GLUE_WORDS[g].text === chunk.text || GLUE_WORDS[g].variants?.includes(chunk.text));
  const variantClip = glue ? GLUE_WORDS[glue].variantClips?.[GLUE_WORDS[glue].variants?.indexOf(chunk.text) ?? -1] : undefined;
  const term = variantClip && isGlossaryId(variantClip) ? variantClip : glue && isGlossaryId(glue) ? glue : null;
  const { article, stem } = splitDefiniteArticle(stripPunctuation(chunk.text));
  const bareStem = stem.replace(/\u0651/gu, "");
  const single = !term && chunk.words.length === 1 ? WORD_IDS.find((id) => WORDS[id].voweled.replace(/\u0651/gu, "") === bareStem) : undefined;
  // A word joined to its وَ (وَدَرَسَ) gets the joined form's lookup: its own clip, wa-darasa, "and he studied".
  const joinedText = stripPunctuation(chunk.text);
  const waLookup = !term && !single && chunk.words.length === 2 && chunk.words[0].token === GLUE_WORDS.wa.text ? WORD_IDS.find((id) => joinedWaForm(id) === joinedText) : undefined;
  const lookup = single ?? waLookup;
  const form: "bare" | "definite" | "wa" = waLookup ? "wa" : lookup && article && definiteForm(lookup) === stripPunctuation(chunk.text) && definiteAudioKey(lookup) ? "definite" : "bare";
  return { playable, glue, term, lookup, form };
}

/** A phrase check's tile before Check: a peek tile (plays + popover) unless it holds a locked word or opens nothing. */
export function isPeekTile(chunk: PhraseChunk, lockedWords: readonly number[] | undefined): boolean {
  if (lockedWords === undefined) return false;
  const { playable, lookup, term } = chunkLookup(chunk);
  return playable.length > 0 && Boolean(lookup || term) && !chunk.words.some((w) => lockedWords.includes(w.index));
}

/** How many tiles of a phrase check's card are peek tiles (the peek line says "the underlined word" for one). */
export function peekableTiles(wordId: WordId, lockedWords: readonly number[]): number {
  return phraseChunks(phraseWords(WORDS[wordId].phraseVoweled)).filter((c) => isPeekTile(c, lockedWords)).length;
}

