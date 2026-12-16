/**
 * The Word redesign's deal (wordRedesign.ts), server only: each game's new stamp and what that stamp changes in the deal.
 * Runs as the last DEAL_LAYERS layer (generate.server.ts); with the era pinned (`preWordRedesign`) or on any other stamp,
 * the puzzle passes through untouched.
 */
import { FORAGE_VERDICT_FULL_SCORE, forageWordValue, nucleusIsEveryTile, nucleusSpend, nucleusStart, nucleusTilesFor, redesignStamp, withFirstLetter, type NucleusCharge } from "./wordRedesign";
import {
  WORDHUNT_ROWS_TALL,
  WORDHUNT_TIME_MS,
  wordHuntMinLength,
  wordsmithMinLength,
  wordsmithPointsAt,
  type PuzzleData,
  type StrikeoutPuzzleData,
  type WordHuntPuzzleData,
  type WordsmithPuzzleData,
} from "./types";
import { forageCover, generateWordHuntDepth, generateWordHuntDepthBand } from "./wordHunt.server";
import { forageAtMinLength } from "./levels/wordhunt.server";
import { limitEntryMs } from "./levels/humanLimits";
import { WORDHUNT_LEVELS, type WordHuntLevelSettings } from "@/lib/levels/word/wordhunt";
import { WORDSEARCH_LEVEL_SETTINGS } from "@/lib/levels/word/wordsearch";
import type { WordSearchPuzzleData } from "./types";
import { lookoutBonusChoices, writeLookoutLine } from "./lookoutLine.server";
import { wordSearchEntry } from "./wordSearch.server";
import { WORD_SEARCH_BANK } from "./wordSearchBank.server";
import { WORD_SEARCH_LEVEL_BANK } from "./wordSearchLevelBank.server";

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

/* ------------------------------------------------------------------------------------------ Forage (rev 6) */

/** Boards drawn at most for one that can be lit and holds its 200 at the human limits, before the deal gives up. */
export const FORAGE_LIT_TRIES = 400;

/** A level deal's settings, told by its shortest word (Easy 3, Hard 5, Expert 7; wordhunt.ts); null at Normal. */
function levelSettings(puzzle: WordHuntPuzzleData): WordHuntLevelSettings | null {
  if (puzzle.minLength === undefined) return null;
  const min = wordHuntMinLength(puzzle);
  const level = (["easy", "hard", "expert"] as const).find((l) => WORDHUNT_LEVELS?.levels[l]?.settings.minLength === min);
  return level ? WORDHUNT_LEVELS!.levels[level]!.settings : null;
}

/**
 * wordHuntRev 6's witness: a person at the human limits (0.25 s a word, 0.15 s a traced letter) traces the cover first
 * (lighting the board), then the rest best value a second first, inside the clock. Null when the cover itself doesn't fit.
 */
export function forageLitWitness(puzzle: WordHuntPuzzleData): { value: number; ms: number } | null {
  const min = wordHuntMinLength(puzzle);
  const cover = forageCover(puzzle.grid, min);
  if (!cover) return null;
  const limit = puzzle.timeLimitMs ?? WORDHUNT_TIME_MS;
  let at = 0;
  let value = 0;
  const used = new Set<string>();
  for (const entry of cover) {
    at += limitEntryMs(entry.path.length);
    value += forageWordValue(puzzle.grid, entry.path, puzzle.golden).value;
    used.add(entry.word);
  }
  if (at > limit) return null;
  const rest = (puzzle.words ?? [])
    .filter((w) => !used.has(w.word.toUpperCase()) && w.word.length >= min)
    .map((w) => ({ ms: limitEntryMs(w.path.length), v: forageWordValue(puzzle.grid, w.path, puzzle.golden).value }))
    .sort((a, b) => b.v / b.ms - a.v / a.ms);
  for (const w of rest) {
    if (at + w.ms > limit) continue;
    at += w.ms;
    value += w.v;
  }
  return { value, ms: at };
}

/** Rev 5's base points line on Normal (wordHunt.ts WORDHUNT_V5_BASE_CURVE's top), carried over to letter values. */
const FORAGE_V5_BASE_FULL_AT = 44;

/**
 * wordHuntRev 6's points line: today's (rev 5's base line, or the level's own `baseFullAt`) turned into letter values by
 * this board's own ratio (all its listed words' values over their word points), so the step a player needs is today's.
 */
export function forageValueFullAt(puzzle: WordHuntPuzzleData): number {
  const words = puzzle.words ?? [];
  const base = words.reduce((sum, w) => sum + w.points, 0);
  const value = words.reduce((sum, w) => sum + forageWordValue(puzzle.grid, w.path, puzzle.golden).value, 0);
  const ratio = base > 0 ? value / base : 1;
  return Math.max(20, Math.round((puzzle.baseFullAt ?? FORAGE_V5_BASE_FULL_AT) * ratio));
}

/**
 * Forage rev 6: a board that can be lit (proved by forageCover) whose witness reaches 200 inside the clock, drawn again
 * until one does (Hard and Expert on the 6×7 board, their level's band scaled to its 42 tiles), and its points line.
 */
export function litForage(puzzle: WordHuntPuzzleData): WordHuntPuzzleData {
  const level = levelSettings(puzzle);
  // Hard and Expert (5+ and 7+ letter words) deal the taller 6×7 board.
  const tall = level !== null && level.minLength >= 5;
  // A redrawn board keeps everything the deal stamped (score revision, speedPar, the level's clock and misses) and
  // takes only the board: its letters, words, points, par and golden tile.
  const keep = (made: WordHuntPuzzleData): WordHuntPuzzleData => ({
    ...puzzle,
    grid: made.grid,
    ...(made.words !== undefined ? { words: made.words } : {}),
    ...(made.totalPoints !== undefined ? { totalPoints: made.totalPoints } : {}),
    ...(made.par !== undefined ? { par: made.par } : {}),
    ...(made.golden !== undefined ? { golden: made.golden } : {}),
  });
  const draw = (): WordHuntPuzzleData => {
    if (!level) return keep(generateWordHuntDepth());
    const rows = tall ? WORDHUNT_ROWS_TALL : 6;
    const scale = (n: number) => Math.round((n * rows) / 6);
    const made = generateWordHuntDepthBand(scale(level.words.min), scale(level.words.max), level.seeds, rows);
    return keep(forageAtMinLength(made, level.minLength));
  };
  let board: WordHuntPuzzleData = tall ? draw() : puzzle;
  for (let attempt = 0; ; attempt++) {
    const witness = forageLitWitness(board);
    const valueFullAt = forageValueFullAt(board);
    // The proof: the cover lights the board and the witness's haul reaches the line, both inside the clock.
    if (witness && witness.value >= valueFullAt) {
      // The base curves' fields don't score this stamp; they are dropped so the board says one thing.
      const { baseFullAt: _b, extraFullAt: _e, ...rest } = board;
      return { ...rest, valueFullAt, forageVerdictRev: FORAGE_VERDICT_FULL_SCORE };
    }
    if (attempt >= FORAGE_LIT_TRIES) throw new Error("Forage: no board that can be lit");
    board = draw();
  }
}

/* ------------------------------------------------------------------------------------------ Lookout (rev 7) */

/** Bank boards tried, from the one dealt onwards, for one the line can be written into. */
export const LOOKOUT_LINE_TRIES = 200;

/** A Lookout deal's level, told by its board's shape (wordsearch.ts); null at Normal. */
function lookoutLevelOf(puzzle: WordSearchPuzzleData): "easy" | "hard" | "expert" | null {
  const rows = puzzle.rows ?? puzzle.size;
  const found = (["easy", "hard", "expert"] as const).find((l) => {
    const s = WORDSEARCH_LEVEL_SETTINGS[l];
    return s.cols === puzzle.size && s.rows === rows && s.words === puzzle.wordCount && puzzle.timeLimitMs === s.timeLimitMs;
  });
  return found ?? null;
}

/**
 * Lookout rev 7: the board dealt (or, when no line fits it, the bank's next ones) with its unused squares rewritten as
 * the bonus line; the listed words stay where they were. Expert drops the letter-count chips.
 */
export function lineLookout(puzzle: WordSearchPuzzleData): WordSearchPuzzleData {
  const level = lookoutLevelOf(puzzle);
  const cols = puzzle.size;
  const rows = puzzle.rows ?? puzzle.size;
  const bank = level ? WORD_SEARCH_LEVEL_BANK[level] : WORD_SEARCH_BANK;
  const entryAt = (i: number) => (level ? WORD_SEARCH_LEVEL_BANK[level][i]! : wordSearchEntry(i));
  const dealt = bank.findIndex((_, i) => entryAt(i).grid === puzzle.grid || (puzzle.placements ?? []).every((p, j) => entryAt(i).placements[j]?.word === p.word && entryAt(i).category === puzzle.category));
  const start = dealt >= 0 ? dealt : Math.floor(Math.random() * bank.length);
  for (let t = 0; t < LOOKOUT_LINE_TRIES; t++) {
    const index = (start + t) % bank.length;
    const entry = entryAt(index);
    const placements = entry.placements.map((p) => ({ word: p.word, cells: [...p.cells] }));
    const firstBonus = t === 0 ? puzzle.bonus?.word : undefined;
    const choices = lookoutBonusChoices(entry.category, placements.map((p) => p.word), firstBonus, cols);
    const written = writeLookoutLine(entry.grid, cols, rows, entry.category, placements, choices.slice(0, 6));
    if (!written) continue;
    const { wordLengths: _w, ...rest } = puzzle;
    return {
      ...rest,
      grid: written.grid,
      category: entry.category,
      wordCount: placements.length,
      placements,
      bonus: written.bonus,
      ...(level === "expert" ? {} : { wordLengths: placements.map((p) => p.word.length) }),
      line: { lengths: written.words.map((w) => w.length), bonusAt: written.words.indexOf(written.bonus.word) },
    };
  }
  throw new Error("Lookout: no board the line can be written into");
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
    case "wordhunt":
      return litForage(stamped) as T;
    case "wordsearch":
      return lineLookout(stamped) as T;
    default:
      return stamped;
  }
}
