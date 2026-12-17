/**
 * Lookout's bonus line (the Word redesign, `wordSearchRev 7`; Joe's Word gallery, 14 Dec 2026), server only. The deal
 * keeps a board's listed words where they are and rewrites every other square so that, read in reading order, the
 * letters no listed word uses spell a short line with the bonus word in it, written across in one row ("WELL DONE THE
 * BONUS WORD IS HUTCH"). Once every listed word is found the phone lights those letters and shows the line; the bonus
 * still scores only when it is traced, as before.
 *
 * The line is built from FIXED phrases (nothing typed by a player, nothing random but the choice among them), to the
 * exact count of free squares, from the deal's seeded Math.random, and the board is kept only when the rules of every
 * Lookout board still hold: each listed word and the bonus appear exactly once in all eight directions, no other word of
 * the theme and no blocked word anywhere. A board that can't be written is skipped for the next one.
 */
import { PROFANITY_WORDS } from "./profanity.server";
import { WORD_SEARCH_CATEGORIES } from "./wordSearchWords";
import { wsThemeClash } from "./wordSearch";
import type { WordSearchPlacement } from "./types";

/** Openers (any order, each once), then a lead-in, the bonus, then sign-offs (each once). Capitals and spaces only. */
const OPENERS = [
  "WELL DONE", "NICE WORK", "SHARP EYES", "KEEP LOOKING", "GOOD HUNTING", "YOU FOUND THEM ALL", "EVERY WORD FOUND",
  "WHAT A SEARCH", "WELL SPOTTED", "TOP MARKS", "SPOT ON", "BRAVO", "SUPERB", "HOORAY", "ALMOST THERE", "LOOK AGAIN",
  "NOW", "YES", "WOW", "SO", "GREAT", "SUPER", "LOVELY", "NEARLY THERE", "THE GRID IS CLEAR", "HERE WE GO",
  "NOTHING MISSED", "EAGLE EYES", "FINE WORK", "GOOD GOING",
] as const;
const LEAD_INS = ["THE BONUS WORD IS", "AND THE LAST ONE IS", "THE HIDDEN WORD IS", "AND FINALLY", "LAST OF ALL", "BONUS"] as const;
const SIGN_OFFS = [
  "WELL DONE", "THE END", "BRAVO", "HOORAY", "YES", "WOW", "TA DA", "NICE", "SUPERB", "TOP MARKS", "GOOD GAME", "GO",
  "THANK YOU", "SEE YOU SOON", "PLAY AGAIN SOON", "WHAT A FIND", "GREAT", "LOVELY", "FINE WORK", "ENJOY", "CHEERS",
] as const;

const letters = (phrase: string) => phrase.replace(/ /g, "");
const BLOCKED = PROFANITY_WORDS.map((w) => w.toUpperCase()).filter((w) => /^[A-Z]{3,}$/.test(w));
const DIRS: readonly (readonly [number, number])[] = [[0, 1], [1, 0], [1, 1], [1, -1], [0, -1], [-1, 0], [-1, -1], [-1, 1]];

/** Times `word` appears in a cols × rows grid, all eight directions. */
export function countInGrid(grid: readonly string[], word: string, cols: number, rows: number): number {
  let n = 0;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      for (const [dr, dc] of DIRS) {
        let ok = true;
        for (let i = 0; i < word.length && ok; i++) {
          const rr = r + dr * i;
          const cc = c + dc * i;
          ok = rr >= 0 && rr < rows && cc >= 0 && cc < cols && grid[rr * cols + cc] === word[i];
        }
        if (ok) n++;
      }
  return n;
}

const shuffledCopy = <T,>(items: readonly T[]): T[] => {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
};

/** Openers (each once) filling exactly `n` letters, chosen at random among the ways, or null. */
function fillWith(n: number, pool: readonly string[]): string[] | null {
  if (n === 0) return [];
  const order = shuffledCopy(pool);
  const memo = new Set<string>();
  const walk = (left: number, from: number, used: string[]): string[] | null => {
    if (left === 0) return used;
    if (left < 0) return null;
    const key = `${left}:${from}`;
    if (memo.has(key)) return null;
    for (let i = from; i < order.length; i++) {
      const got = walk(left - letters(order[i]!).length, i + 1, [...used, order[i]!]);
      if (got) return got;
    }
    memo.add(key);
    return null;
  };
  return walk(n, 0, []);
}

export interface LookoutLine {
  /** The line, word by word (the bonus word one of them). */
  words: string[];
  bonus: WordSearchPlacement;
  grid: string;
}

/**
 * The board rewritten for the bonus line: the listed words kept, the bonus word written across into a run of squares
 * no listed word uses, every other free square a letter of the line. Null when no line fits this board.
 */
export function writeLookoutLine(
  grid: string,
  cols: number,
  rows: number,
  category: string,
  placements: readonly WordSearchPlacement[],
  bonusWords: readonly string[],
): LookoutLine | null {
  const owned = new Set(placements.flatMap((p) => p.cells));
  const free = Array.from({ length: cols * rows }, (_, i) => i).filter((i) => !owned.has(i));
  const listed = placements.map((p) => p.word);
  const theme = WORD_SEARCH_CATEGORIES[category] ?? [];
  for (const bonusWord of bonusWords) {
    const k = bonusWord.length;
    // Every run of k free squares across one row, as a place for the bonus.
    const starts: number[] = [];
    for (let fi = 0; fi + k <= free.length; fi++) {
      const run = free.slice(fi, fi + k);
      const row = Math.floor(run[0]! / cols);
      if (run.every((cell, j) => cell === run[0]! + j && Math.floor(cell / cols) === row)) starts.push(fi);
    }
    for (const fi of shuffledCopy(starts).slice(0, 12)) {
      const before = fi;
      const after = free.length - fi - k;
      for (let t = 0; t < 6; t++) {
        const lead = shuffledCopy(LEAD_INS).find((l) => letters(l).length <= before);
        if (lead === undefined) break;
        const opening = fillWith(before - letters(lead).length, OPENERS);
        const closing = fillWith(after, SIGN_OFFS.filter((o) => !(opening ?? []).includes(o)));
        if (!opening || !closing) continue;
        const words = [...opening, lead, bonusWord, ...closing].flatMap((w) => w.split(" "));
        const text = words.join("");
        if (text.length !== free.length) continue;
        const g = grid.split("");
        free.forEach((cell, i) => (g[cell] = text[i]!));
        const bonus: WordSearchPlacement = { word: bonusWord, cells: free.slice(fi, fi + k) };
        // The rules every Lookout board keeps.
        if ([...listed, bonusWord].some((w) => countInGrid(g, w, cols, rows) !== 1)) continue;
        if (theme.some((w) => w !== bonusWord && !listed.includes(w) && countInGrid(g, w, cols, rows) > 0)) continue;
        if (BLOCKED.some((w) => countInGrid(g, w, cols, rows) > 0)) continue;
        return { words, bonus, grid: g.join("") };
      }
    }
  }
  return null;
}

/** The theme's words a board may use as its bonus: unlisted, no theme-name clash, none nesting a listed word. */
export function lookoutBonusChoices(category: string, listed: readonly string[], first: string | undefined, maxLen: number): string[] {
  const rev = (w: string) => [...w].reverse().join("");
  const nests = (a: string, b: string) => a !== b && (b.includes(a) || b.includes(rev(a)) || a.includes(b) || a.includes(rev(b)));
  const all = (WORD_SEARCH_CATEGORIES[category] ?? []).filter(
    (w) => !listed.includes(w) && !wsThemeClash(category, w) && w.length <= maxLen && !listed.some((l) => nests(l, w)),
  );
  return [...(first && all.includes(first) ? [first] : []), ...shuffledCopy(all.filter((w) => w !== first))];
}
