/**
 * The Word redesign's deal (wordRedesign.ts), server only: each game's new stamp and what that stamp changes in the deal.
 * Runs as the last DEAL_LAYERS layer (generate.server.ts); with the era pinned (`preWordRedesign`) or on any other stamp,
 * the puzzle passes through untouched.
 */
import { nucleusIsEveryTile, nucleusSpend, nucleusStart, nucleusTilesFor, redesignStamp, withFirstLetter, type NucleusCharge } from "./wordRedesign";
import { wordsmithMinLength, wordsmithPointsAt, type PuzzleData, type StrikeoutPuzzleData, type WordsmithPuzzleData } from "./types";

/** Nucleus rev 7: rev 6's points line (full at 45) unless the level set its own. */
const NUCLEUS_V6_FULL_AT = 45;
/** The line sits at this share of the proved haul, so a strong player reaches the top without the perfect order. */
export const NUCLEUS_FULL_SHARE = 0.8;
/** The level curve's lowest top (scoring.ts wordsmithLevelCurve). */
const NUCLEUS_MIN_FULL_AT = 19;

/** Strikeout rev 8: every word's first letter given (every copy), on top of its level's starting letters. */
export function firstLetterStrikeout(puzzle: StrikeoutPuzzleData): StrikeoutPuzzleData {
  const words = puzzle.words ?? [];
  const givens = (puzzle.givens ?? []).map((pattern, i) => withFirstLetter((words[i] ?? "").toUpperCase(), pattern));
  return { ...puzzle, givens };
}

/**
 * Nucleus rev 7's witness: a haul the charges allow, picked greedily by points per outer letter spent (longer first on
 * a tie), then the every-tile word (which recharges), then greedily again. Every word is replayed through nucleusSpend,
 * the server's own rule, so the haul is one a player could really play. Returns the words in order and their points.
 */
export function nucleusWitness(puzzle: WordsmithPuzzleData): { words: string[]; points: number } {
  const letters = puzzle.letters;
  const min = wordsmithMinLength(puzzle);
  const pool = (puzzle.words ?? []).map((w) => w.word.toUpperCase()).filter((w) => w.length >= min);
  const used = new Set<string>();
  const words: string[] = [];
  let state: NucleusCharge = nucleusStart(letters);
  const greedy = () => {
    for (;;) {
      let best: { word: string; rate: number } | null = null;
      for (const word of pool) {
        if (used.has(word) || nucleusIsEveryTile(letters, word)) continue;
        const tiles = nucleusTilesFor(letters, state, word);
        if (!tiles) continue;
        const rate = wordsmithPointsAt(word, min) / Math.max(1, tiles.length);
        if (!best || rate > best.rate || (rate === best.rate && word.length > best.word.length) || (rate === best.rate && word.length === best.word.length && word < best.word)) best = { word, rate };
      }
      if (!best) return;
      state = nucleusSpend(letters, state, best.word) ?? state;
      used.add(best.word);
      words.push(best.word);
    }
  };
  greedy();
  const every = pool.find((w) => nucleusIsEveryTile(letters, w));
  if (every) {
    state = nucleusSpend(letters, state, every) ?? state;
    used.add(every);
    words.push(every);
    greedy();
  }
  return { words, points: words.reduce((sum, w) => sum + wordsmithPointsAt(w, min), 0) };
}

/** Nucleus rev 7: the points line from the witness (never above the level's or rev 6's, never under the curve's floor). */
export function chargeNucleus(puzzle: WordsmithPuzzleData): WordsmithPuzzleData {
  const base = puzzle.wordsFullAt ?? NUCLEUS_V6_FULL_AT;
  const { points } = nucleusWitness(puzzle);
  const wordsFullAt = Math.max(NUCLEUS_MIN_FULL_AT, Math.min(base, Math.round(points * NUCLEUS_FULL_SHARE)));
  return { ...puzzle, wordsFullAt };
}

/** The layer: the stamp, then the content its rules change. */
export function dealWordRedesign<T extends PuzzleData>(puzzle: T): T {
  const stamped = redesignStamp(puzzle);
  if (stamped === puzzle) return puzzle;
  switch (stamped.type) {
    case "strikeout":
      return firstLetterStrikeout(stamped) as T;
    case "wordsmith":
      return chargeNucleus(stamped) as T;
    default:
      return stamped;
  }
}
