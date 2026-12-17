/**
 * Word-group player kits for the puzzle fairness audit (scripts/puzzle-fairness/kit.ts):
 * Nucleus, Forage, Interlock, Slider, Lookout, Roundabout, Strikeout, Cryptogrid, Swapword.
 * Each kit builds the answer string the phone's Stage would hold; gradeAnswer does all scoring.
 */
import { puzzleScoreRevOf } from "../../src/lib/duel/puzzleScoreRev";
import { answerWords, commonWords, isWord, wordsFrom } from "../../src/lib/duel/dictionary.server";
import { lwEncodeLog, lwUsesJar, lwUsesLog } from "../../src/lib/duel/letterWheel";
import { checkWordsmithWord, gradeWordsmith } from "../../src/lib/duel/wordsmith.server";
import { nucleusSpend, nucleusStart, WORDSMITH_REV_CHARGE } from "../../src/lib/duel/wordRedesign";
import { checkWordHuntPath, gradeWordHunt, isWordHuntMiss } from "../../src/lib/duel/wordHunt.server";
import { WORDHUNT_MAX_MISSES, WORDHUNT_MISS_MARK, WORDHUNT_REV_MISSES } from "../../src/lib/duel/scoring";
import { WORDSMITH_REV_DEPTH } from "../../src/lib/duel/scoring";
import { judgeTileGrid } from "../../src/lib/duel/tileGrid.server";
import { decodeTileGrid } from "../../src/lib/duel/tileGrid";
import { encodeTileGrid, TG_CELLS, TG_SIZE, tileGridSize, tileGridSizeOfCells } from "../../src/lib/duel/tileGrid";
import { applyShift, markedRowWord, shiftToken, slideGridSide, wordSlideSize, WS_SIZE as SL_SIZE, type SlideShift } from "../../src/lib/duel/wordSlide";
import { wsEncode, wsLine, wsMatch, wsRowsOf } from "../../src/lib/duel/wordSearch";
import { puzzleLevel } from "../../src/lib/levels/levels";
import { WORDSEARCH_LEVEL_SETTINGS } from "../../src/lib/levels/word/wordsearch";
import { encodeStrikeout, replayStrikeout, soRowSolved, SO_LEN, type SoAction, type SoState, so2RulesFor } from "../../src/lib/duel/strikeout";
import {
  encodeStrikeout2,
  replayStrikeout2,
  so2GivenLetters,
  strikeoutRevOf,
  so2Rules,
  SO2_VOWELS,
  type So2Action,
  type So2State,
} from "../../src/lib/duel/strikeout";
import { strikeoutAnswerWords } from "../../src/lib/duel/strikeout.server";
import { encodeCodeword, replayCodeword, type CwAction } from "../../src/lib/duel/codeword";
import { encodeSwapword, replaySwapword, swapwordMarks, swGeometry, swLatticeOf, SW_NORMAL_LATTICE, SW_TILES as SW_TILES_NORMAL, type SwSwap } from "../../src/lib/duel/swapword";
import { witnessSwaps } from "../../src/lib/duel/swapword.server";
import { WORDHUNT_COLS, WORDSMITH_CENTRE_INDEX, WORDSMITH_SIZES, wordHuntCols } from "../../src/lib/duel/types";
import type {
  CodewordPuzzleData,
  LetterWheelPuzzleData,
  PuzzleData,
  StrikeoutPuzzleData,
  SwapwordPuzzleData,
  TileGridPuzzleData,
  WordHuntPuzzleData,
  WordSearchPuzzleData,
  WordSlidePuzzleData,
  WordsmithPuzzleData,
} from "../../src/lib/duel/types";
import { thinkMs, type Play, type PuzzleKit, type Rng, type Skill, type SpamPlay, type Step } from "./kit";

const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const FREQ = "ETAOINSHRDLCUMWFGYPBVKJXQZ";

let commonSet: Set<string> | null = null;
const isCommon = (w: string) => (commonSet ??= new Set(commonWords())).has(w.toLowerCase());

/**
 * Nucleus and Forage always run the full clock (the phone locks the found words in at the buzzer),
 * but gradeAnswer reports isCorrect once points reach par and the runner would submit there. So
 * steps are kept until par is reached, then collapse to one step: everything found by the buzzer.
 */
function fullClock(steps: Step[], reachesPar: (answer: string) => boolean, limitMs: number): Step[] {
  const firstPar = steps.findIndex((s) => reachesPar(s.answer));
  if (firstPar < 0) return steps;
  const inTime = steps.filter((s) => s.atMs <= limitMs);
  const last = inTime[inTime.length - 1] ?? steps[firstPar]!;
  return [...steps.slice(0, firstPar), { answer: last.answer, atMs: Math.max(last.atMs, steps[firstPar]!.atMs) }];
}

// ───────────────────────── Nucleus (wordsmith) ─────────────────────────

const nucleus: PuzzleKit = {
  type: "wordsmith",
  nothing: () => "",
  spam(p, rng, limitMs) {
    const d = p as WordsmithPuzzleData;
    const letters = d.letters;
    const centreAt = WORDSMITH_SIZES.some((s) => s === letters.length) ? WORDSMITH_CENTRE_INDEX : -1;
    // The phone keeps only words the live check accepts, newest first.
    const run = (label: string, perTryMs: number, len: () => number, useCentre: boolean): SpamPlay => {
      const found: string[] = [];
      for (let t = 0, at = 0; at + perTryMs <= limitMs; t++, at += perTryMs) {
        const n = Math.min(letters.length, len());
        let idx = rng.shuffle(letters.map((_, i) => i)).slice(0, n);
        if (useCentre && centreAt >= 0 && !idx.includes(centreAt)) idx[rng.below(n)] = centreAt;
        idx = [...new Set(idx)];
        const word = idx.map((i) => letters[i]).join("");
        if (checkWordsmithWord(letters, word, found).valid) found.unshift(word.toUpperCase());
      }
      return { label, answer: found.join(",") };
    };
    return [
      run("random-4", 1100, () => 4, false),
      run("random-4-centre", 1100, () => 4, true),
      run("random-4to6-centre", 1400, () => rng.int(4, 6), true),
    ];
  },
  play(p, rng, skill, limitMs) {
    const d = p as WordsmithPuzzleData;
    // BASE 5 s per everyday word found (tap 4–6 letters + Enter, ~10–12 words/min for a good player);
    // dictionary-only words take 2.5× as long and late finds slow down as the easy words run out.
    const BASE = 5;
    const pool: { word: string; key: number }[] = (d.words ?? []).map((w) => ({ word: w.word, key: (isCommon(w.word) ? 0 : 6) + w.word.length * 0.6 + rng.next() * 3 }));
    // Word depth (wordsmithRev 3): the every-tile word is worth a bonus, so better players hunt for it and spot
    // it more often (average 5 %, good 15 %, great 35 %, near-perfect 60 %, elite 80 %), somewhere in the run's
    // first half; otherwise it stays where its length and rarity put it (late, if ever). Older stamps unchanged.
    if ((d.wordsmithRev ?? 0) >= WORDSMITH_REV_DEPTH) {
      const spot = skill.err >= 0.2 ? 0.05 : skill.err >= 0.1 ? 0.15 : skill.err >= 0.05 ? 0.35 : skill.err > 0 ? 0.6 : 0.8;
      for (const entry of pool) if (entry.word.length >= d.letters.length && rng.chance(spot)) entry.key = rng.next() * 7;
    }
    pool.sort((a, b) => a.key - b.key);
    const steps: Step[] = [];
    const found: string[] = [];
    let at = 0;
    // The Word redesign's Charge (wordsmithRev 7): the player sees the dark discs, so a word the charges can't pay
    // for is passed over; the phone sends the words in the order played (newest last).
    const charge = (d.wordsmithRev ?? 0) >= WORDSMITH_REV_CHARGE;
    let charges = nucleusStart(d.letters);
    const send = () => (charge ? [...found].reverse() : found).join(",");
    for (const [i, { word }] of pool.entries()) {
      if (charge) {
        const next = nucleusSpend(d.letters, charges, word);
        if (!next) continue;
        charges = next;
      }
      const slow = (isCommon(word) ? 1 : 2.5) * (1 + i / Math.max(1, pool.length));
      while (rng.chance(skill.err)) {
        // A rejected try (a plural, a non-word, a word without the centre): time only.
        at += thinkMs(rng, BASE * 0.7, skill);
        steps.push({ answer: send(), atMs: at });
      }
      at += thinkMs(rng, BASE * slow, skill);
      found.unshift(word);
      steps.push({ answer: send(), atMs: at });
    }
    return { steps: fullClock(steps, (a) => gradeWordsmith(d, a, 0).isCorrect, limitMs) };
  },
};

// ───────────────────────── Forage (wordhunt) ─────────────────────────

function huntNeighbours(cell: number, N: number = WORDHUNT_COLS): number[] {
  const r = Math.floor(cell / N), c = cell % N;
  const out: number[] = [];
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < N && nc >= 0 && nc < N) out.push(nr * N + nc);
    }
  return out;
}

/** wordHuntRev 3: a path for `word` on the board that avoids the golden tile (null when every path needs it). */
function huntPathAvoiding(d: WordHuntPuzzleData, word: string, avoid: number): number[] | null {
  const cols = wordHuntCols(d.grid);
  const tiles = d.grid.map((t) => t.toUpperCase());
  const walk = (cell: number, at: number, path: number[]): number[] | null => {
    const tile = tiles[cell]!;
    if (cell === avoid || path.includes(cell) || !word.startsWith(tile, at)) return null;
    const next = [...path, cell];
    if (at + tile.length === word.length) return next;
    for (const n of huntNeighbours(cell, cols)) {
      const found = walk(n, at + tile.length, next);
      if (found) return found;
    }
    return null;
  };
  for (let cell = 0; cell < tiles.length; cell++) {
    const found = walk(cell, 0, []);
    if (found) return found;
  }
  return null;
}

const huntSendsMisses = (d: WordHuntPuzzleData) => (d.wordHuntRev ?? 0) >= WORDHUNT_REV_MISSES;
const huntAnswer = (found: { word: string; path: number[] }[], misses: number[][]) =>
  [...found.map((f) => `${f.word}:${f.path.join("-")}`), ...misses.map((m) => `${WORDHUNT_MISS_MARK}${m.join("-")}`)].join(",");

/** A 4–5 letter path on the grid that spells no word (a player's rejected try). */
function huntNonWordPath(d: WordHuntPuzzleData, rng: Rng): number[] {
  for (let tries = 0; tries < 200; tries++) {
    const n = rng.int(4, 5);
    const path = [rng.below(d.grid.length)];
    while (path.length < n) {
      const next = huntNeighbours(path[path.length - 1]!, wordHuntCols(d.grid)).filter((x) => !path.includes(x));
      if (!next.length) break;
      path.push(rng.pick(next));
    }
    if (path.length >= 4 && isWordHuntMiss(d.grid, path)) return path;
  }
  return [0, 1, 2, 3];
}

const forage: PuzzleKit = {
  type: "wordhunt",
  nothing: () => "",
  spam(p, rng, limitMs) {
    const d = p as WordHuntPuzzleData;
    const cells = d.grid.length;
    const run = (label: string, perTryMs: number, len: () => number): SpamPlay => {
      const found: { word: string; path: number[] }[] = [];
      const misses: number[][] = [];
      for (let at = perTryMs; at <= limitMs; at += perTryMs) {
        const n = len();
        const path = [rng.below(cells)];
        while (path.length < n) {
          const next = huntNeighbours(path[path.length - 1]!, wordHuntCols(d.grid)).filter((x) => !path.includes(x));
          if (!next.length) break;
          path.push(rng.pick(next));
        }
        const v = checkWordHuntPath(d.grid, path, found.map((f) => f.word));
        if (v.valid) found.unshift({ word: v.word, path });
        // wordHuntRev 2: the phone also sends every rejected trace of 4+ letters.
        else if (huntSendsMisses(d) && path.length >= 4 && misses.length < WORDHUNT_MAX_MISSES) misses.push(path);
      }
      return { label, answer: huntAnswer(found, misses) };
    };
    return [run("random-paths-4", 900, () => 4), run("random-paths-4to6", 1100, () => rng.int(4, 6))];
  },
  play(p, rng, skill, limitMs) {
    const d = p as WordHuntPuzzleData;
    // BASE 5 s per word traced (spot + swipe), slowing as the obvious words run out; longer words take longer to spot.
    const BASE = 5;
    // wordHuntRev 3: careful players look round the golden tile first (its words come up sooner; none on older boards).
    const goldFirst = typeof d.golden === "number" ? 2.5 * Math.max(0, 1 - 2.5 * skill.err) : 0;
    const pool = (d.words ?? []).map((w) => ({ ...w, key: w.word.length * 0.8 + rng.next() * 3 - (goldFirst && w.path.includes(d.golden!) ? goldFirst : 0) }));
    pool.sort((a, b) => a.key - b.key);
    const steps: Step[] = [];
    const found: string[] = [];
    const misses: number[][] = [];
    const answer = () => [...found, ...misses.map((m) => `${WORDHUNT_MISS_MARK}${m.join("-")}`)].join(",");
    let at = 0;
    for (const [i, w] of pool.entries()) {
      while (rng.chance(skill.err)) {
        // A rejected trace (a non-word): time, and on wordHuntRev 2 a miss the phone sends.
        at += thinkMs(rng, BASE * 0.6, skill);
        if (huntSendsMisses(d)) misses.push(huntNonWordPath(d, rng));
        steps.push({ answer: answer(), atMs: at });
      }
      at += thinkMs(rng, BASE * (0.6 + w.word.length * 0.12) * (1 + i / Math.max(1, pool.length)), skill);
      // wordHuntRev 3: the board's word paths run through the golden tile where they can; a player routes through it
      // more often the more careful they are (an average player half the time, an error-free one always).
      let path = w.path;
      if (typeof d.golden === "number" && path.includes(d.golden) && !rng.chance(1 - 2.5 * skill.err)) path = huntPathAvoiding(d, w.word, d.golden) ?? path;
      found.unshift(`${w.word}:${path.join("-")}`);
      steps.push({ answer: answer(), atMs: at });
    }
    return { steps: fullClock(steps, (a) => gradeWordHunt(d, a, 0).isCorrect, limitMs) };
  },
};

// ───────────────────────── Interlock (tilegrid) ─────────────────────────

/** The solution's words as cell lists: the across word first, then each down word's new cells. */
function tileGridWords(solution: string[], TG_SIZE: number = tileGridSizeOfCells(solution)): number[][] {
  const runs: number[][] = [];
  for (const horizontal of [true, false])
    for (let a = 0; a < TG_SIZE; a++) {
      let cur: number[] = [];
      for (let b = 0; b <= TG_SIZE; b++) {
        const i = horizontal ? a * TG_SIZE + b : b * TG_SIZE + a;
        if (b < TG_SIZE && solution[i]) { cur.push(i); continue; }
        if (cur.length >= 2) runs.push(cur);
        cur = [];
      }
    }
  return runs.sort((x, y) => y.length - x.length);
}

const interlock: PuzzleKit = {
  type: "tilegrid",
  nothing: (p) => encodeTileGrid([], tileGridSize(p as TileGridPuzzleData)),
  spam(p, rng) {
    const d = p as TileGridPuzzleData;
    // Levels (D1, 21 Nov 2026): a level board's stored side (tileGridRev 5); Normal's 7, exactly as before.
    const TG_SIZE = tileGridSize(d);
    const TG_CELLS = TG_SIZE * TG_SIZE;
    const enc = (cells: string[]) => encodeTileGrid(cells, TG_SIZE);
    const tray = d.tray;
    const rows = Array.from({ length: TG_CELLS }, () => "");
    tray.forEach((l, i) => (rows[i] = l));
    const random = Array.from({ length: TG_CELLS }, () => "");
    rng.shuffle(Array.from({ length: TG_CELLS }, (_, i) => i)).slice(0, tray.length).forEach((cell, i) => (random[cell] = tray[i]!));
    // Every tile in a plus/cross shape: one row of 7 and a column of 8 through it (a lazy "use them all").
    const shuffled = rng.shuffle(tray);
    const cross = Array.from({ length: TG_CELLS }, () => "");
    let k = 0;
    for (let c = 0; c < TG_SIZE; c++) cross[3 * TG_SIZE + c] = shuffled[k++]!;
    for (let r = 0; r < TG_SIZE && k < shuffled.length; r++) if (r !== 3) cross[r * TG_SIZE + 3] = shuffled[k++]!;
    for (let r = 0; r < TG_SIZE && k < shuffled.length; r++) if (r !== 3) cross[r * TG_SIZE + 1] = shuffled[k++]!;
    return [
      { label: "tray-in-rows", answer: enc(rows) },
      { label: "random-cells", answer: enc(random) },
      { label: "random-cross", answer: enc(cross) },
    ];
  },
  play(p, rng, skill) {
    const d = p as TileGridPuzzleData;
    const sol = d.solution ?? [];
    // Levels (D1, 21 Nov 2026): a level board's stored side (tileGridRev 5); Normal's 7, exactly as before.
    const TG_SIZE = tileGridSize(d);
    const TG_CELLS = TG_SIZE * TG_SIZE;
    const enc = (cells: string[]) => encodeTileGrid(cells, TG_SIZE);
    // BASE: 14 s to work out each word from the tray (anagramming), then 1.2 s per tile dragged into place.
    const THINK = 14, TILE = 1.2;
    // Natural order: word by word, longest first; a think pause before each word's first new tile.
    const natural: { cell: number; think: boolean }[] = [];
    const seen = new Set<number>();
    for (const word of tileGridWords(sol, TG_SIZE)) {
      const fresh = word.filter((c) => !seen.has(c));
      fresh.forEach((c, i) => { seen.add(c); natural.push({ cell: c, think: i === 0 }); });
    }
    // gradeAnswer calls any all-real-words grid "correct" (one finished word is enough) and the runner
    // would submit there, though the phone submits only on Done or at the buzzer. So the tile order
    // bends where needed (a tile of the next word goes down before the current word's last tile) to keep
    // the grid invalid until the fifteenth tile; the timing still follows the natural word-by-word order.
    // (A level board: its own tile count.)
    const cells = Array.from({ length: TG_CELLS }, () => "");
    const validWith = (cell: number) => {
      const t = [...cells];
      t[cell] = sol[cell]!;
      return judgeTileGrid(decodeTileGrid(enc(t), TG_SIZE), d.tray).valid;
    };
    const steps: Step[] = [];
    let at = 0;
    const push = () => steps.push({ answer: enc(cells), atMs: at });
    const left = natural.map((n) => n.cell);
    const bendFree = puzzleScoreRevOf(d) >= 3;
    for (let k = 0; k < natural.length; k++) {
      if (natural[k]!.think) at += thinkMs(rng, THINK, skill);
      at += thinkMs(rng, TILE, skill);
      let pick = 0;
      // puzzleScoreRev 3: Done needs all fifteen tiles, so a valid short grid is no finish; the natural order stands.
      if (!bendFree && left.length > 1 && validWith(left[0]!)) pick = Math.max(0, left.findIndex((c) => !validWith(c)));
      const cell = left.splice(pick, 1)[0]!;
      if (rng.chance(skill.err)) {
        // A mis-drop: the tile lands on a wrong empty cell next to the grid, is noticed and dragged across.
        const empties = Array.from({ length: TG_CELLS }, (_, i) => i).filter((i) => !cells[i] && !sol[i]);
        const wrong = empties.length ? rng.pick(empties) : -1;
        if (wrong >= 0) {
          cells[wrong] = sol[cell]!;
          push();
          at += thinkMs(rng, 4, skill);
          cells[wrong] = "";
        }
      }
      cells[cell] = sol[cell]!;
      push();
    }
    return { steps };
  },
};

// ───────────────────────── Slider (wordslide) ─────────────────────────

const shiftsOfSize = (size: number): SlideShift[] =>
  (["r", "c"] as const).flatMap((axis) => Array.from({ length: size }, (_, index) => [1, -1].map((dir) => ({ axis, index, dir: dir as 1 | -1 }))).flat());
const ALL_SHIFTS: SlideShift[] = shiftsOfSize(SL_SIZE);
/** D1 (21 Nov 2026): the level grids' slides (4 × 4 to 7 × 7); Normal's ALL_SHIFTS at 5. */
const SHIFTS_OF_SIZE = new Map<number, SlideShift[]>([[SL_SIZE, ALL_SHIFTS]]);
const shiftsFor = (size: number) => SHIFTS_OF_SIZE.get(size) ?? (SHIFTS_OF_SIZE.set(size, shiftsOfSize(size)), SHIFTS_OF_SIZE.get(size)!);
const inverse = (s: SlideShift): SlideShift => ({ ...s, dir: (s.dir === 1 ? -1 : 1) as 1 | -1 });
const slideCache = new Map<string, SlideShift[]>();

/** Bidirectional BFS from the scramble to the stored word grid (scrambles are 5–8 shifts deep). */
export function solveSlide(start: string[], goal: string[]): SlideShift[] {
  const key = start.join("") + goal.join("");
  const hit = slideCache.get(key);
  if (hit) return hit;
  type Node = { parent: string | null; move: SlideShift | null };
  const fw = new Map<string, Node>([[start.join(""), { parent: null, move: null }]]);
  const bw = new Map<string, Node>([[goal.join(""), { parent: null, move: null }]]);
  let fFront = [start.join("")], bFront = [goal.join("")];
  const path = (meet: string): SlideShift[] => {
    const a: SlideShift[] = [];
    for (let k = meet; fw.get(k)!.parent !== null; k = fw.get(k)!.parent!) a.unshift(fw.get(k)!.move!);
    for (let k = meet; bw.get(k)!.parent !== null; k = bw.get(k)!.parent!) a.push(inverse(bw.get(k)!.move!));
    return a;
  };
  if (fw.has(goal.join(""))) return [];
  // D1: a level grid's own size (read from its tiles); Normal's 5 × 5 exactly as before.
  const size = slideGridSide(start);
  const shifts = shiftsFor(size);
  for (let depth = 0; depth < 12; depth++) {
    const forward = fFront.length <= bFront.length;
    const [mine, other, front] = forward ? [fw, bw, fFront] : [bw, fw, bFront];
    const next: string[] = [];
    for (const s of front) {
      const grid = [...s];
      for (const m of shifts) {
        const t = applyShift(grid, m, undefined, size).join("");
        if (mine.has(t)) continue;
        mine.set(t, { parent: s, move: m });
        if (other.has(t)) {
          const out = path(t);
          slideCache.set(key, out);
          return out;
        }
        next.push(t);
      }
    }
    if (forward) fFront = next;
    else bFront = next;
  }
  throw new Error("Slider: no solution found");
}

const slider: PuzzleKit = {
  type: "wordslide",
  nothing: () => "",
  spam(p, rng, limitMs) {
    const d = p as WordSlidePuzzleData;
    const size = wordSlideSize(d);
    const randomShifts = Array.from({ length: Math.min(500, Math.floor(limitMs / 500)) }, () => shiftToken(rng.pick(shiftsFor(size))));
    // Spin each row until the phone shows it green (a real word), lock it, move on; then mash columns.
    const tokens: string[] = [];
    let grid = [...d.grid];
    const locked = new Set<number>();
    let budget = Math.floor(limitMs / 450);
    for (let pass = 0; pass < 6 && budget > 0; pass++) {
      for (let r = 0; r < size && budget > 0; r++) {
        if (locked.has(r)) continue;
        for (let k = 0; k < size && budget > 0; k++) {
          if (isWord(markedRowWord(grid, r, size))) { tokens.push(`L${r}`); locked.add(r); break; }
          const s: SlideShift = { axis: "r", index: r, dir: 1 };
          grid = applyShift(grid, s, locked, size); tokens.push(shiftToken(s)); budget--;
        }
      }
      for (let k = 0; k < 3 && budget > 0; k++) {
        const s: SlideShift = { axis: "c", index: rng.below(size), dir: rng.chance(0.5) ? 1 : -1 };
        grid = applyShift(grid, s, locked, size); tokens.push(shiftToken(s)); budget--;
      }
    }
    return [
      { label: "random-shifts", answer: randomShifts.join(",") },
      { label: "spin-rows-lock-green", answer: tokens.join(",") },
    ];
  },
  play(p, rng, skill) {
    const d = p as WordSlidePuzzleData;
    // BASE 3 s per shift: read the five rows, decide which line to slide, swipe.
    const BASE = 3;
    const plan = solveSlide(d.grid, [...d.words.join("")]);
    const tokens: string[] = [];
    const steps: Step[] = [];
    let at = 0;
    for (const m of plan) {
      if (rng.chance(skill.err)) {
        // A wrong slide, noticed and undone (both count as moves).
        let w = rng.pick(shiftsFor(wordSlideSize(d)));
        if (w.axis === m.axis && w.index === m.index && w.dir === m.dir) w = inverse(w);
        at += thinkMs(rng, BASE, skill);
        tokens.push(shiftToken(w));
        steps.push({ answer: tokens.join(","), atMs: at });
        at += thinkMs(rng, BASE * 0.6, skill);
        tokens.push("U");
        steps.push({ answer: tokens.join(","), atMs: at });
      }
      at += thinkMs(rng, BASE, skill);
      tokens.push(shiftToken(m));
      steps.push({ answer: tokens.join(","), atMs: at });
    }
    return { steps };
  },
};

// ───────────────────────── Lookout (wordsearch) ─────────────────────────

const DIRS = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]] as const;

function randomLine(rng: Rng, size: number, len: number, rows: number = size): number[] | null {
  const start = rng.below(size * rows);
  const [dr, dc] = rng.pick(DIRS);
  const r = Math.floor(start / size) + dr * (len - 1), c = (start % size) + dc * (len - 1);
  if (r < 0 || r >= rows || c < 0 || c >= size) return null;
  return wsLine(start, r * size + c, size, rows);
}

/**
 * The Word overhaul's levels (15 Nov 2026): a level board's scan time a word, against Normal's 10 × 10 board of six
 * words in any direction (1): by the grid's area, 0.8 where every word reads across or down (Easy), 1.15 with false
 * starts (Expert). Normal's boards (no level) keep 1, so the kit plays them exactly as before.
 */
function lookoutScanFactor(d: WordSearchPuzzleData): number {
  const level = puzzleLevel(d);
  if (level === "normal") return 1;
  const s = WORDSEARCH_LEVEL_SETTINGS[level];
  return ((s.cols * s.rows) / 100) * (s.dirs.length <= 2 ? 0.8 : 1) * (s.decoys > 0 ? 1.15 : 1);
}

const lookout: PuzzleKit = {
  type: "wordsearch",
  nothing: () => "",
  spam(p, rng, limitMs) {
    const d = p as WordSearchPuzzleData;
    const cap = Math.min(300, Math.floor(limitMs / 900));
    const randomDrags: number[][] = [];
    while (randomDrags.length < cap) {
      const line = randomLine(rng, d.size, rng.int(4, 8), wsRowsOf(d));
      if (line) randomDrags.push(line);
    }
    // Drags starting on letters the hidden words don't start with are pointless; a masher drags from every cell.
    const sweep: number[][] = [];
    const rows = wsRowsOf(d);
    for (let cell = 0; cell < d.size * rows && sweep.length < cap; cell += 1) {
      const len = rng.int(4, 7);
      const [dr, dc] = rng.pick(DIRS);
      const r = Math.floor(cell / d.size) + dr * (len - 1), c = (cell % d.size) + dc * (len - 1);
      if (r < 0 || r >= rows || c < 0 || c >= d.size) continue;
      sweep.push(wsLine(cell, r * d.size + c, d.size, rows)!);
    }
    return [
      { label: "random-drags", answer: wsEncode(randomDrags) },
      { label: "sweep-every-cell", answer: wsEncode(sweep) },
    ];
  },
  play(p, rng, skill) {
    const d = p as WordSearchPuzzleData;
    // BASE 9 s per word: scan the grid for one of the category's words, then drag it.
    const BASE = 9 * lookoutScanFactor(d);
    const sels: number[][] = [];
    const steps: Step[] = [];
    let at = 0;
    // wordSearchRev 3: the unlisted bonus word. Spotting it while scanning is rare for most players and likely for
    // the quickest (0.85 at the elite's pace, about 0.47 near-perfect, 0.19 great, 0.06 good); it costs a little
    // extra scanning and is dragged before the last listed word (the six found end the round).
    const placements = rng.shuffle(d.placements ?? []);
    // Levels: a smaller board's bonus is easier to spot, a bigger one's harder (lookoutScanFactor; 1 on Normal).
    const bonusAt = d.bonus && rng.chance(Math.min(0.9, (0.85 * Math.exp(-4 * (skill.pace - 0.35))) / lookoutScanFactor(d))) ? rng.below(placements.length) : -1;
    for (const [n, pl] of placements.entries()) {
      if (n === bonusAt && d.bonus) {
        at += thinkMs(rng, BASE * 0.6, skill);
        sels.push(rng.chance(0.5) ? [...d.bonus.cells] : [...d.bonus.cells].reverse());
        steps.push({ answer: wsEncode(sels), atMs: at });
      }
      while (rng.chance(skill.err * 1.5)) {
        // A mis-drag: the right start but one cell short or long (counts as a wrong selection).
        at += thinkMs(rng, BASE * 0.5, skill);
        const a = pl.cells[0]!, b = pl.cells[pl.cells.length - 2]!;
        const line = wsLine(a, b, d.size, wsRowsOf(d));
        if (line && line.length >= 2 && wsMatch(d.placements ?? [], line) < 0) sels.push(line);
        steps.push({ answer: wsEncode(sels), atMs: at });
      }
      at += thinkMs(rng, BASE, skill);
      sels.push(rng.chance(0.5) ? [...pl.cells] : [...pl.cells].reverse());
      steps.push({ answer: wsEncode(sels), atMs: at });
    }
    return { steps };
  },
};

// ───────────────────────── Roundabout (letterwheel) ─────────────────────────

/** wheelRev 1: real words on this wheel that are not in the crossword (neutral traces). */
function wheelOtherWords(d: LetterWheelPuzzleData): string[] {
  const words = new Set(d.words ?? []);
  return wordsFrom(d.letters, 3, true).map((w) => w.toUpperCase()).filter((w) => !words.has(w));
}

const roundabout: PuzzleKit = {
  type: "letterwheel",
  nothing: () => "",
  spam(p, rng, limitMs) {
    const d = p as LetterWheelPuzzleData;
    const words = d.words ?? [];
    const wheel = [...d.letters];
    // wheelRev 1: the phone logs every trace; older rounds kept only words that filled a slot.
    const log = lwUsesLog(d);
    const answerOf = (traces: string[]) => {
      if (log) return lwEncodeLog(traces);
      const filled: (string | undefined)[] = [];
      for (const w of traces) {
        const i = words.indexOf(w);
        if (i >= 0 && !filled.includes(w)) filled[i] = w;
      }
      return filled.filter(Boolean).join(",");
    };
    const run = (label: string, perTryMs: number, len: () => number): SpamPlay => {
      const traces: string[] = [];
      for (let at = perTryMs; at <= limitMs; at += perTryMs) traces.push(rng.shuffle(wheel).slice(0, Math.min(wheel.length, len())).join(""));
      return { label, answer: answerOf(traces) };
    };
    // Every 3-letter trace in turn (no repeats), one a second.
    const sweep: string[] = [];
    for (let a = 0; a < wheel.length; a++)
      for (let b = 0; b < wheel.length; b++)
        for (let c = 0; c < wheel.length; c++)
          if (a !== b && b !== c && a !== c) sweep.push(wheel[a]! + wheel[b]! + wheel[c]!);
    const sweepTraces = rng.shuffle([...new Set(sweep)]).slice(0, Math.floor(limitMs / 1000));
    return [run("random-3", 1000, () => 3), run("random-3to5", 1300, () => rng.int(3, 5)), { label: "sweep-3", answer: answerOf(sweepTraces) }];
  },
  play(p, rng, skill) {
    const d = p as LetterWheelPuzzleData;
    const words = d.words ?? [];
    const log = lwUsesLog(d);
    const others = log ? wheelOtherWords(d) : [];
    // BASE 7 s per crossword word: spot it in the wheel (helped by the crossing letters) and trace it.
    const BASE = 7;
    const order = words.map((w, i) => ({ i, key: w.length + rng.next() * 3 })).sort((a, b) => a.key - b.key);
    const filled: (string | undefined)[] = [];
    const traces: string[] = [];
    const answer = () => (log ? lwEncodeLog(traces) : filled.filter(Boolean).join(","));
    const steps: Step[] = [];
    let at = 0;
    // wheelRev 2 (word depth): the bonus jar. Stronger players spend a little time on bonus words before the
    // crossword's last word (which ends the round), and spot longer ones: none for an average or good player
    // (beyond real words traced by mistake), none for a great one, about 3 for a near-perfect one, 13 for the elite.
    const jarPlan = new Map<number, string[]>();
    if (lwUsesJar(d) && order.length > 1) {
      const strength = Math.max(0, (1.7 - skill.pace) / 1.35);
      const count = Math.round(13 * strength ** 12 + (rng.next() - 0.5));
      const noise = 1 + 5 * skill.pace;
      const picks = others
        .map((w) => ({ w, key: w.length + rng.next() * noise }))
        .sort((a, b) => b.key - a.key)
        .slice(0, Math.max(0, count))
        .map((e) => e.w);
      for (const w of picks) {
        const before = rng.below(order.length - 1);
        jarPlan.set(before, [...(jarPlan.get(before) ?? []), w]);
      }
    }
    for (const [k, { i }] of order.entries()) {
      for (const w of jarPlan.get(k) ?? []) {
        at += thinkMs(rng, 3.5 * (0.7 + w.length * 0.08), skill);
        traces.push(w);
        steps.push({ answer: answer(), atMs: at });
      }
      while (rng.chance(skill.err * 1.5)) {
        // A real word that is not in this crossword, or a mis-trace (two letters swapped or one dropped): time only,
        // but wheelRev 1 logs it (a mis-trace that is not a word is a miss).
        at += thinkMs(rng, BASE * 0.5, skill);
        if (log) {
          const w = words[i]!;
          if (others.length && rng.chance(0.5)) traces.push(rng.pick(others));
          else if (rng.chance(0.5) && w.length > 3) {
            const k = rng.below(w.length);
            traces.push(w.slice(0, k) + w.slice(k + 1));
          } else {
            const k = rng.below(w.length - 1);
            traces.push(w.slice(0, k) + w[k + 1] + w[k] + w.slice(k + 2));
          }
        }
        steps.push({ answer: answer(), atMs: at });
      }
      at += thinkMs(rng, BASE * (0.7 + words[i]!.length * 0.08), skill);
      filled[i] = words[i];
      traces.push(words[i]!);
      steps.push({ answer: answer(), atMs: at });
    }
    return { steps };
  },
};

// ───────────────────────── Strikeout ─────────────────────────

const soReplay = (p: StrikeoutPuzzleData, actions: SoAction[]) => replayStrikeout(p.words ?? [], actions, isWord);

/** Words still possible for one row given what the board shows. */
function soCandidates(p: StrikeoutPuzzleData, state: SoState, row: number): string[] {
  const target = (p.words ?? [])[row] ?? "";
  const shown = [...target].map((ch, i) => (state.revealed[row]![i] ? ch : ""));
  const guessed = new Set(state.guessed);
  const wrongSolves = new Set(state.effective.filter((a) => a.kind === "solve" && a.row === row).map((a) => (a as { word: string }).word));
  return answerWords(SO_LEN).filter((w) => {
    if (wrongSolves.has(w)) return false;
    for (let i = 0; i < SO_LEN; i++) {
      if (shown[i]) { if (w[i] !== shown[i]) return false; }
      else if (guessed.has(w[i]!)) return false;
    }
    return true;
  });
}

// Rev 2 / 3 (strikeoutRev 2, 3): one 7–8 letter word at a time, two / three vowel guesses per word, five / ten strikes shared.
const so2Replay = (p: StrikeoutPuzzleData, actions: So2Action[]) => replayStrikeout2(p.words ?? [], p.givens ?? [], actions, isWord, so2RulesFor(p));

/** Letters the phone lets the player press on the current word (not guessed, not showing, vowels while allowed). */
function so2Open(p: StrikeoutPuzzleData, state: So2State): string[] {
  const shown = so2GivenLetters(p.givens ?? [], state.word);
  return [...ALPHA].filter((l) => !state.guessed.includes(l) && !shown.has(l) && !(SO2_VOWELS.includes(l) && state.vowelsUsed >= so2RulesFor(p).maxVowels));
}

/** Words still possible for the current word given what it shows. */
function so2Candidates(p: StrikeoutPuzzleData, state: So2State): string[] {
  const w = state.word;
  const target = (p.words ?? [])[w] ?? "";
  const shown = [...target].map((ch, i) => (state.revealed[w]![i] ? ch : ""));
  const out = new Set([...state.guessed, ...shown.filter(Boolean)]);
  const wrong = new Set(state.effective.filter((a) => a.kind === "solve" && a.word === w).map((a) => (a as { guess: string }).guess));
  return strikeoutAnswerWords(target.length).filter((c) => {
    if (wrong.has(c)) return false;
    for (let i = 0; i < c.length; i++) {
      if (shown[i]) { if (c[i] !== shown[i]) return false; }
      else if (out.has(c[i]!)) return false;
    }
    return true;
  });
}

function so2Spam(p: StrikeoutPuzzleData, label: string, next: (open: string[]) => string, limitMs: number): SpamPlay {
  // About one key a second until the buzzer, always on the word the board shows.
  const actions: So2Action[] = [];
  for (let at = 0; at < limitMs; at += 1000) {
    const state = so2Replay(p, actions);
    if (state.done || state.over) break;
    const open = so2Open(p, state);
    if (!open.length) break;
    actions.push({ kind: "guess", word: state.word, letter: next(open) });
  }
  return { label, answer: encodeStrikeout2(actions) };
}

/** strikeoutRev 5: the most hidden tiles at which a player of this pace can still read the certain word. */
function so5SeesHidden(skill: Skill): number {
  if (skill.pace >= 1.7) return 4;
  if (skill.pace >= 1) return 5;
  if (skill.pace >= 0.72) return 5;
  if (skill.pace >= 0.5) return 6;
  return 99;
}

function so2Play(d: StrikeoutPuzzleData, rng: Rng, skill: Skill): Play {
  // BASE 4 s per letter guess (read the word, pick a letter); a solve takes 1.6× (type the missing letters).
  const BASE = 4;
  const actions: So2Action[] = [];
  const steps: Step[] = [];
  let at = 0;
  for (let guard = 0; guard < 150; guard++) {
    const state = so2Replay(d, actions);
    if (state.done || state.over) break;
    const c = so2Candidates(d, state);
    // strikeoutRev 5 (word depth, early-solve bonus): a player only sees the word once few enough tiles are left
    // hidden for their skill; the elite see it the moment it is certain. Older revs keep the kit as it was.
    const hidden = state.revealed[state.word]!.filter((on) => !on).length;
    const sees = strikeoutRevOf(d) < 5 || hidden <= so5SeesHidden(skill);
    // A person solves once the word is certain; a strong player will also gamble on two options with three or more strikes to spare.
    if (sees && (c.length === 1 || (c.length === 2 && so2RulesFor(d).maxStrikes - state.strikes >= 3 && rng.chance(0.3)))) {
      at += thinkMs(rng, BASE * 1.6, skill);
      actions.push({ kind: "solve", word: state.word, guess: rng.pick(c) });
      steps.push({ answer: encodeStrikeout2(actions), atMs: at });
      continue;
    }
    const open = so2Open(d, state);
    let letter: string;
    if (rng.chance(skill.err) || !c.length) {
      // A hunch letter: a common letter not yet tried, regardless of the candidates.
      letter = FREQ.split("").filter((l) => open.includes(l)).slice(0, 8)[rng.below(4)] ?? open[0]!;
    } else {
      // The letter appearing in most remaining candidates.
      let best = open[0]!, bestScore = -1;
      for (const l of open) {
        const sc = c.filter((w) => w.includes(l)).length;
        if (sc > bestScore) { bestScore = sc; best = l; }
      }
      letter = best;
    }
    at += thinkMs(rng, BASE, skill);
    actions.push({ kind: "guess", word: state.word, letter });
    steps.push({ answer: encodeStrikeout2(actions), atMs: at });
  }
  return { steps };
}

const strikeout: PuzzleKit = {
  type: "strikeout",
  nothing: () => "",
  spam(_p, rng, limitMs) {
    const p2 = _p as StrikeoutPuzzleData;
    if (strikeoutRevOf(p2) >= 2) {
      return [
        so2Spam(p2, "alphabet", (open) => open[0]!, limitMs),
        so2Spam(p2, "frequency-order", (open) => FREQ.split("").find((l) => open.includes(l)) ?? open[0]!, limitMs),
        so2Spam(p2, "random-letters", (open) => rng.pick(open), limitMs),
      ];
    }
    const g = (letters: string): string => encodeStrikeout([...letters].map((letter) => ({ kind: "guess", letter })));
    return [
      { label: "alphabet", answer: g(ALPHA) },
      { label: "frequency-order", answer: g(FREQ) },
      { label: "random-letters", answer: g(rng.shuffle([...ALPHA]).join("")) },
    ];
  },
  play(p, rng, skill) {
    const d = p as StrikeoutPuzzleData;
    if (strikeoutRevOf(d) >= 2) return so2Play(d, rng, skill);
    // BASE 4 s per letter guess (read five rows, pick a letter); a solve takes 1.6× (choose the row, type five letters).
    const BASE = 4;
    const actions: SoAction[] = [];
    const steps: Step[] = [];
    let at = 0;
    for (let guard = 0; guard < 60; guard++) {
      const state = soReplay(d, actions);
      if (state.done || state.over) break;
      const open = (d.words ?? []).map((_, r) => r).filter((r) => !soRowSolved(state, r));
      const cands = open.map((r) => ({ r, c: soCandidates(d, state, r) }));
      const sure = cands.filter((x) => x.c.length === 1);
      // A person solves once a row is certain; a strong player will also gamble on two options late on.
      const gamble = cands.find((x) => x.c.length === 2 && state.strikes <= 1 && rng.chance(0.3));
      if (sure.length || gamble) {
        const { r, c } = sure[0] ?? gamble!;
        at += thinkMs(rng, BASE * 1.6, skill);
        actions.push({ kind: "solve", row: r, word: rng.pick(c) });
        steps.push({ answer: encodeStrikeout(actions), atMs: at });
        continue;
      }
      const unguessed = [...ALPHA].filter((l) => !state.guessed.includes(l));
      let letter: string;
      if (rng.chance(skill.err)) {
        // A hunch letter: a common letter not yet tried, regardless of the candidates.
        letter = FREQ.split("").filter((l) => unguessed.includes(l)).slice(0, 8)[rng.below(4)] ?? unguessed[0]!;
      } else {
        // The letter appearing in most remaining candidates (summed over open rows, each row weighted equally).
        let best = unguessed[0]!, bestScore = -1;
        for (const l of unguessed) {
          let s = 0;
          for (const { c } of cands) if (c.length) s += c.filter((w) => w.includes(l)).length / c.length;
          if (s > bestScore) { bestScore = s; best = l; }
        }
        letter = best;
      }
      at += thinkMs(rng, BASE, skill);
      actions.push({ kind: "guess", letter });
      steps.push({ answer: encodeStrikeout(actions), atMs: at });
    }
    return { steps };
  },
};

// ───────────────────────── Cryptogrid (codeword) ─────────────────────────

const cryptogrid: PuzzleKit = {
  type: "codeword",
  nothing: () => "",
  spam(p, rng) {
    const d = p as CodewordPuzzleData;
    const given = new Set(d.givens.map((g) => g.n));
    const givenLetters = new Set(d.givens.map((g) => g.letter));
    const hidden = Array.from({ length: d.numbers }, (_, i) => i + 1).filter((n) => !given.has(n));
    const free = [...FREQ].filter((l) => !givenLetters.has(l));
    // Most frequent number on the grid gets E, then T, A, O… (a classic codebreaker's first guess).
    const count = new Map<number, number>();
    for (const n of d.cells) if (n > 0) count.set(n, (count.get(n) ?? 0) + 1);
    const byFreq = [...hidden].sort((a, b) => (count.get(b) ?? 0) - (count.get(a) ?? 0));
    const freqFill: CwAction[] = byFreq.map((n, i) => ({ n, letter: free[i] ?? null }));
    const rand = rng.shuffle(free);
    const randomFill: CwAction[] = hidden.map((n, i) => ({ n, letter: rand[i] ?? null }));
    // Keep re-rolling random letters onto random numbers at ~1.5 per second.
    const reroll: CwAction[] = Array.from({ length: 150 }, () => ({ n: rng.pick(hidden), letter: rng.pick(free) }));
    return [
      { label: "frequency-fill", answer: encodeCodeword(freqFill) },
      { label: "random-fill", answer: encodeCodeword(randomFill) },
      { label: "random-reassign", answer: encodeCodeword(reroll) },
    ];
  },
  play(p, rng, skill) {
    const d = p as CodewordPuzzleData;
    const sol = d.solution ?? "";
    const given = new Set(d.givens.map((g) => g.n));
    const givenLetters = new Set(d.givens.map((g) => g.letter));
    // BASE 6 s per number cracked (read a part-filled word, deduce one letter, tap number + letter).
    const BASE = 6;
    const count = new Map<number, number>();
    for (const n of d.cells) if (n > 0) count.set(n, (count.get(n) ?? 0) + 1);
    // Rough solving order: frequent numbers first, with noise.
    const rank = new Map(Array.from({ length: d.numbers }, (_, i) => [i + 1, -(count.get(i + 1) ?? 0) + rng.next() * 3]));
    const actions: CwAction[] = [];
    const steps: Step[] = [];
    let at = 0;
    for (let guard = 0; guard < 300; guard++) {
      const letters = replayCodeword(d.numbers, d.givens, actions);
      const todo = Array.from({ length: d.numbers }, (_, i) => i + 1)
        .filter((n) => !given.has(n) && letters[n - 1] !== sol[n - 1])
        .sort((a, b) => rank.get(a)! - rank.get(b)!);
      if (!todo.length) break;
      // Fix a wrong letter you can see first (a filled, wrong number), else crack the next number.
      const wrongShown = todo.filter((n) => letters[n - 1]);
      const n = wrongShown.length && rng.chance(0.5) ? wrongShown[0]! : todo[0]!;
      at += thinkMs(rng, BASE, skill);
      let letter = sol[n - 1]!;
      if (rng.chance(skill.err)) {
        const wrong = [...ALPHA].filter((l) => l !== letter && !givenLetters.has(l));
        letter = rng.pick(wrong);
      }
      actions.push({ n, letter });
      steps.push({ answer: encodeCodeword(actions), atMs: at });
    }
    return { steps };
  },
};

// ───────────────────────── Swapword ─────────────────────────

const swapword: PuzzleKit = {
  type: "swapword",
  nothing: () => "",
  spam(p, rng) {
    const d = p as SwapwordPuzzleData;
    const sol = d.solution ?? "";
    // swapwordRev 8 (D1): a lattice board's own tiles and words (today's figure eight when absent).
    const lattice = swLatticeOf(d);
    const tiles = swGeometry(lattice).tiles;
    const random: SwSwap[] = [];
    while (random.length < d.maxSwaps) {
      const a = rng.below(tiles), b = rng.below(tiles);
      if (a !== b) random.push([a, b]);
    }
    // Swap only tiles not yet green (the phone shows in-place marks after every swap).
    const notGreen: SwSwap[] = [];
    let board = d.start;
    while (notGreen.length < d.maxSwaps) {
      const marks = swapwordMarks(board, sol, lattice);
      const open = marks.map((m, t) => (m === 2 ? -1 : t)).filter((t) => t >= 0);
      if (open.length < 2) break;
      const [a, b] = rng.shuffle(open);
      notGreen.push([a!, b!]);
      board = replaySwapword(d.start, notGreen, d.maxSwaps).board;
    }
    // Same, but preferring tiles marked "needed elsewhere" (amber).
    const amber: SwSwap[] = [];
    board = d.start;
    while (amber.length < d.maxSwaps) {
      const marks = swapwordMarks(board, sol, lattice);
      const ambers = marks.map((m, t) => (m === 1 ? t : -1)).filter((t) => t >= 0);
      const open = marks.map((m, t) => (m === 2 ? -1 : t)).filter((t) => t >= 0);
      if (open.length < 2) break;
      const a = ambers.length ? rng.pick(ambers) : rng.pick(open);
      const b = rng.pick(open.filter((t) => t !== a));
      amber.push([a, b]);
      board = replaySwapword(d.start, amber, d.maxSwaps).board;
    }
    return [
      { label: "random-swaps", answer: encodeSwapword(random) },
      { label: "swap-non-green", answer: encodeSwapword(notGreen) },
      { label: "swap-amber", answer: encodeSwapword(amber) },
    ];
  },
  play(p, rng, skill) {
    const d = p as SwapwordPuzzleData;
    const sol = d.solution ?? "";
    // BASE 5 s per swap: read the crossing words and marks, work out which two tiles to trade, drag.
    // swapwordRev 8 (D1, 21 Nov 2026): on a lattice board each swap's thinking time grows with the tiles on the board
    // (30 or 33 against today's 21: more crossings to hold in mind; a modelling assumption stated for Joe); today's
    // figure eight (every earlier round) is timed exactly as before.
    const lattice = swLatticeOf(d);
    const BASE = lattice === SW_NORMAL_LATTICE ? 5 : (5 * swGeometry(lattice).tiles) / SW_TILES_NORMAL;
    const swaps: SwSwap[] = [];
    const steps: Step[] = [];
    let at = 0;
    for (let guard = 0; guard < 80; guard++) {
      const run = replaySwapword(d.start, swaps, d.maxSwaps, sol);
      if (run.solved || run.over) break;
      at += thinkMs(rng, BASE, skill);
      if (rng.chance(skill.err)) {
        const open = [...run.board].map((ch, t) => (ch === sol[t] ? -1 : t)).filter((t) => t >= 0);
        const [a, b] = rng.shuffle(open);
        if (a !== undefined && b !== undefined) swaps.push([a, b]);
      } else {
        swaps.push(witnessSwaps(run.board, sol)[0]!);
      }
      steps.push({ answer: encodeSwapword(swaps), atMs: at });
    }
    return { steps };
  },
};

export const KITS_WORD: PuzzleKit[] = [nucleus, forage, interlock, slider, lookout, roundabout, strikeout, cryptogrid, swapword];

