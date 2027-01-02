/**
 * One Match (Logic, real time, Dec 2026; `oneMatchRev` 1 and 2): the deterministic sim.
 *
 * Five boards of bombs and one match for each. A bomb blasts along each of its arms to the first bomb still standing in
 * that direction, which goes one beat later (a slow fuse: three beats later). A bomb that has gone leaves a gap, so a later
 * blast flies on through it. The match burns down while the player thinks; one bomb gets lit, and the chain runs by itself.
 *
 * Integers only, 60 ticks a second, no clock, no Math.random. The boards are dealt once on the server from the room seed
 * (`onematchDeal.ts`) and stored on the round; the sim only reads them, so the phone and the server replay burn the same boards.
 *
 * Input (k = 7): `a`, `b` a place on the board in 1/32 of a square from its top left corner, `c` what the thumb did there:
 * 1 the lit match held over it, 0 the match let go (it lights the bomb standing on that square; anywhere else nothing
 * happens), 2 a tap (it turns the loose bomb a quarter turn clockwise; on any other square nothing happens).
 *
 * Rev 2 (30 Dec 2026) changes only the hand and the wait, never the boards or the score: the flame has to rest on a bomb for
 * OM_CATCH ticks before letting go lights it (a brush across the board burns no match); a thumb that slips off as it lifts still
 * lights the bomb it had caught; a place just beside a bomb counts as on it; and a board left standing stays up a little longer.
 *
 * Scoring (the arcade standard, `docs/arcade-standard/onematch.md`): Blown 120 on a straight line over every bomb of the five
 * boards; Clean sweeps 40, 8 a board with nothing left; Match left 40, up to 8 a clean board, full with half the match left.
 */
import { inputRange, type ArcadeGame, type ArcadeInputEvent, type InputRange } from "./engine";
import { stdFinal, stdLine, stdPart, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve } from "./scoreBands";

/** The first rounds (27 Dec 2026): what every function here means when it is told no rev. */
export const ONE_MATCH_REV_FIRST = 1;
/** The rounds dealt since 30 Dec 2026: the flame catches, slips are forgiven. */
export const ONE_MATCH_REV_CATCH = 2;
/** The level pace (2 Jan 2027): each level's match burns for its own time (ONE_MATCH_PACE_BURN). Boards and scoring are as they were. */
export const ONE_MATCH_REV_PACE = 3;
/** The one dealt today. */
export const ONE_MATCH_REV = ONE_MATCH_REV_PACE;
export type OneMatchRev = typeof ONE_MATCH_REV_FIRST | typeof ONE_MATCH_REV_CATCH | typeof ONE_MATCH_REV_PACE;
/** A stored round's rev. One nobody dealt is refused, never played as another. */
export function oneMatchRevOf(puzzle: { oneMatchRev?: number }): OneMatchRev {
  const rev = puzzle.oneMatchRev ?? ONE_MATCH_REV_FIRST;
  if (rev !== ONE_MATCH_REV_FIRST && rev !== ONE_MATCH_REV_CATCH && rev !== ONE_MATCH_REV_PACE) throw new Error(`One Match: no oneMatchRev ${rev}`);
  return rev;
}

export type OneMatchLevel = "easy" | "normal" | "hard" | "expert";
export const ONE_MATCH_LEVELS: readonly OneMatchLevel[] = ["easy", "normal", "hard", "expert"];

export const OM_BOARDS = 5;
/** Board units a square. */
export const OM_UNIT = 32;
/** The drag event's kind (the arcade engine's drag). */
export const OM_INPUT = 7;
/** One beat of a chain (ticks). */
export const OM_BEAT = 15;
/** How long a board stays up once its chain has stopped (ticks). */
export const OM_REST = 45;
/** Rev 2: the same once a chain has left bombs standing, so there is time to see where it stopped. */
export const OM_REST_SHORT = 70;
/** Rev 2: the flame rests on a bomb this long before letting go lights it (ticks). */
export const OM_CATCH = 6;
/** Rev 2: a bomb the flame had caught is still the one lit this soon after the thumb slid off it (ticks), this near its middle. */
export const OM_SLIP = 6;
export const OM_SLIP_REACH = 40;
/** Rev 2: a place this near a bomb's middle is on that bomb (board units; its own square reaches 16). */
export const OM_NEAR_REACH = 24;
/** A slow fuse goes this many beats later than a plain one. */
export const OM_SLOW_BEATS = 2;
/** The longest chain a dealt board may make (beats): what bounds the run. */
export const OM_MAX_BEATS = 20;

export const OM_BLOWN_MAX = 120;
export const OM_CLEAN_EACH = 8;
export const OM_CLEAN_MAX = OM_CLEAN_EACH * OM_BOARDS;
export const OM_LEFT_EACH = 8;
export const OM_LEFT_MAX = OM_LEFT_EACH * OM_BOARDS;
/** Match left is full with this share of the match left (per cent). */
export const OM_LEFT_FULL = 50;

/** A square: 0 empty, else the arms (1 up, 2 right, 4 down, 8 left) plus these. */
export const OM_LOOSE = 16;
export const OM_SLOW = 32;
export const OM_DX = [0, 1, 0, -1] as const;
export const OM_DY = [-1, 0, 1, 0] as const;

export interface OneMatchBoard {
  w: number;
  h: number;
  /** w × h squares, row by row. */
  cells: number[];
}

export interface OneMatchLevelSpec {
  w: number;
  h: number;
  /** Bombs on each of the five boards. */
  bombs: readonly number[];
  /** One, two and three armed bombs, in a hundred. */
  arms: readonly [number, number, number];
  /** The winning chain must fly over at least this many gaps. */
  gaps: number;
  /** One bomb is loose, and starts turned the wrong way. */
  loose: boolean;
  /** Slow fuses; the winning chain only works because of them. */
  slow: number;
  /** A match on a bomb picked blind blows at most this much of the board on average (per cent; a plain line of six is 58). */
  blind: number;
  /** How long the match burns (seconds). */
  burn: number;
}

/** Each level adds a new thing to reckon with (gaps, then the loose bomb, then the slow fuses) on a bigger board; the match never burns faster. */
export const ONE_MATCH_LEVEL_SPECS: Readonly<Record<OneMatchLevel, OneMatchLevelSpec>> = {
  easy: { w: 4, h: 4, bombs: [6, 7, 8, 9, 10], arms: [60, 35, 5], gaps: 0, loose: false, slow: 0, blind: 60, burn: 17 },
  normal: { w: 5, h: 5, bombs: [9, 10, 11, 12, 13], arms: [55, 38, 7], gaps: 1, loose: false, slow: 0, blind: 48, burn: 17 },
  hard: { w: 5, h: 6, bombs: [11, 12, 13, 14, 15], arms: [55, 38, 7], gaps: 2, loose: true, slow: 0, blind: 42, burn: 17 },
  expert: { w: 5, h: 7, bombs: [13, 14, 15, 16, 18], arms: [55, 38, 7], gaps: 3, loose: true, slow: 2, blind: 40, burn: 17 },
};

/** Rev 3: how long a match burns, in seconds (17 on every level before it). */
export const ONE_MATCH_PACE_BURN: Readonly<Record<OneMatchLevel, number>> = { easy: 17, normal: 14, hard: 15, expert: 14 };
/** How long a match burns on a level (ticks). */
export const omBurnTicks = (level: OneMatchLevel, rev: OneMatchRev = ONE_MATCH_REV_FIRST): number => (rev >= ONE_MATCH_REV_PACE ? ONE_MATCH_PACE_BURN[level] : ONE_MATCH_LEVEL_SPECS[level].burn) * 60;
/** The longest a run can last. */
export const omRunTicks = (level: OneMatchLevel, rev: OneMatchRev = ONE_MATCH_REV_FIRST): number => OM_BOARDS * (omBurnTicks(level, rev) + OM_MAX_BEATS * OM_BEAT + (rev >= ONE_MATCH_REV_CATCH ? OM_REST_SHORT : OM_REST));

/* ---- The chain ---- */

export const omArms = (cell: number): number => cell & 15;
/** Arms after `q` quarter turns clockwise. */
export function omTurned(arms: number, q: number): number {
  let a = arms;
  for (let i = 0; i < (q & 3); i++) a = ((a << 1) & 15) | (a >> 3);
  return a;
}
export const omBombs = (board: OneMatchBoard): number => board.cells.reduce((n, c) => n + (c ? 1 : 0), 0);
/** The square of the loose bomb, or -1. */
export const omLoose = (board: OneMatchBoard): number => board.cells.findIndex((c) => (c & OM_LOOSE) !== 0);

export interface OneMatchShot {
  from: number;
  /** 0 up, 1 right, 2 down, 3 left. */
  dir: number;
  /** The bomb it reached, or -1 off the board. */
  to: number;
}
export interface OneMatchChain {
  /** The beat each square's bomb went on, or -1. */
  when: number[];
  /** The beats from the first bomb to the last. */
  beats: number;
  count: number;
  /** Blasts that lit a bomb across at least one gap. */
  gaps: number;
  shots: OneMatchShot[];
}

/** Lights `start` with the loose bomb `turns` quarter turns round: the whole chain, worked out at once. */
export function omChain(board: OneMatchBoard, start: number, turns = 0): OneMatchChain {
  const { w, h, cells } = board;
  const n = w * h;
  const gone = new Array<boolean>(n).fill(false);
  const lit = new Array<number>(n).fill(-1);
  const when = new Array<number>(n).fill(-1);
  const shots: OneMatchShot[] = [];
  let count = 0;
  let gaps = 0;
  let beats = 0;
  if (cells[start]) lit[start] = 0;
  for (let t = 0; ; t++) {
    const now: number[] = [];
    let later = false;
    for (let i = 0; i < n; i++) {
      if (gone[i] || lit[i]! < 0) continue;
      if (lit[i] === t) now.push(i);
      else later = true;
    }
    if (!now.length) {
      if (!later) break;
      continue;
    }
    for (const i of now) {
      gone[i] = true;
      when[i] = t;
    }
    count += now.length;
    beats = t;
    for (const i of now) {
      const cell = cells[i]!;
      const arms = cell & OM_LOOSE ? omTurned(omArms(cell), turns) : omArms(cell);
      for (let k = 0; k < 4; k++) {
        if (!(arms & (1 << k))) continue;
        let x = (i % w) + OM_DX[k]!;
        let y = Math.trunc(i / w) + OM_DY[k]!;
        let over = false;
        let to = -1;
        while (x >= 0 && y >= 0 && x < w && y < h) {
          const j = y * w + x;
          if (cells[j]) {
            if (!gone[j]) {
              to = j;
              break;
            }
            if (when[j]! < t) over = true;
          }
          x += OM_DX[k]!;
          y += OM_DY[k]!;
        }
        if (to >= 0) {
          const at = t + 1 + (cells[to]! & OM_SLOW ? OM_SLOW_BEATS : 0);
          if (lit[to]! < 0 || lit[to]! > at) lit[to] = at;
          if (over) gaps++;
        }
        shots.push({ from: i, dir: k, to });
      }
    }
  }
  return { when, beats, count, gaps, shots };
}

/* ---- The run ---- */

export interface OneMatchDone {
  /** Bombs blown, of how many. */
  blown: number;
  of: number;
  /** Ticks of match left when it was lit (0: it burned out). */
  left: number;
  /** The bomb lit, or -1. */
  start: number;
  /** The loose bomb's quarter turns when it was lit. */
  turns: number;
}

export interface OneMatchState {
  tick: number;
  level: OneMatchLevel;
  boards: readonly OneMatchBoard[];
  /** The board being played (OM_BOARDS once the run is over). */
  i: number;
  /** Ticks of match left. */
  left: number;
  /** The loose bomb's quarter turns (0 to 3). */
  turns: number;
  /** The match in the thumb, in board units; null at rest. */
  match: { a: number; b: number } | null;
  /** The chain running, or null while the match burns. */
  burn: { t: number; start: number; chain: OneMatchChain } | null;
  /** Counts down after a match burned out unused, before the next board. */
  out: number;
  /** The ticks since this board was laid out. */
  age: number;
  done: readonly OneMatchDone[];
  acted: 0 | 1;
  rev: OneMatchRev;
  /** Rev 2: the bomb under the flame (-1: none) and the ticks it has been there. */
  on: number;
  held: number;
  /** Rev 2: the last bomb that had caught before the flame left it, and when it left. */
  slip: { at: number; tick: number } | null;
  /** Rev 2: the tick a bomb was let go of before it had caught (display only), or -1. */
  brushed: number;
}

export function oneMatchInit(level: OneMatchLevel, boards: readonly OneMatchBoard[], rev: OneMatchRev = ONE_MATCH_REV_FIRST): OneMatchState {
  return { tick: 0, level, boards, i: 0, left: omBurnTicks(level, rev), turns: 0, match: null, burn: null, out: 0, age: 0, done: [], acted: 0, rev, on: -1, held: 0, slip: null, brushed: -1 };
}

export const oneMatchIsOver = (s: OneMatchState): boolean => s.i >= s.boards.length || s.tick >= omRunTicks(s.level, s.rev);

/** The bomb standing on a place on the board, or -1. */
export function omBombAt(board: OneMatchBoard, a: number, b: number): number {
  const x = Math.floor(a / OM_UNIT);
  const y = Math.floor(b / OM_UNIT);
  if (x < 0 || y < 0 || x >= board.w || y >= board.h) return -1;
  const i = y * board.w + x;
  return board.cells[i] ? i : -1;
}

/** How far a place is from the middle of a square, squared. */
const offBomb = (board: OneMatchBoard, i: number, a: number, b: number): number => {
  const x = a - ((i % board.w) * OM_UNIT + OM_UNIT / 2);
  const y = b - (Math.trunc(i / board.w) * OM_UNIT + OM_UNIT / 2);
  return x * x + y * y;
};
/** The bomb a place on the board means: the one standing there and, from rev 2, else the nearest one just beside it. */
export function omAim(board: OneMatchBoard, a: number, b: number, rev: OneMatchRev = ONE_MATCH_REV_FIRST): number {
  const under = omBombAt(board, a, b);
  if (under >= 0 || rev < ONE_MATCH_REV_CATCH) return under;
  let best = -1;
  let near = OM_NEAR_REACH * OM_NEAR_REACH + 1;
  board.cells.forEach((cell, i) => {
    if (!cell) return;
    const d = offBomb(board, i, a, b);
    if (d < near) (near = d), (best = i);
  });
  return best;
}
/** The bomb letting go at a place lights, or -1. */
function letGo(s: OneMatchState, board: OneMatchBoard, a: number, b: number): number {
  const at = omAim(board, a, b, s.rev);
  if (s.rev < ONE_MATCH_REV_CATCH) return at;
  if (at >= 0 && at === s.on && s.held >= OM_CATCH) return at;
  // The thumb rolled as it lifted: the bomb it had caught a moment ago, if it is still beside it.
  const had = s.held >= OM_CATCH ? s.on : s.slip && s.tick - s.slip.tick <= OM_SLIP ? s.slip.at : -1;
  return had >= 0 && offBomb(board, had, a, b) <= OM_SLIP_REACH * OM_SLIP_REACH ? had : -1;
}
/** Rev 2: how long the flame has rested on the bomb under it, counted once a tick. */
function rest(s: OneMatchState, board: OneMatchBoard): void {
  const at = s.match ? omAim(board, s.match.a, s.match.b, s.rev) : -1;
  if (at === s.on) {
    if (at >= 0) s.held++;
    return;
  }
  if (s.on >= 0 && s.held >= OM_CATCH) s.slip = { at: s.on, tick: s.tick };
  s.on = at;
  s.held = at >= 0 ? 1 : 0;
}
/** How long a board stays up once its chain has stopped. */
export const omRest = (s: Pick<OneMatchState, "rev" | "burn">, board: OneMatchBoard): number => (s.rev >= ONE_MATCH_REV_CATCH && s.burn && s.burn.chain.count < omBombs(board) ? OM_REST_SHORT : OM_REST);

function nextBoard(s: OneMatchState, done: OneMatchDone): OneMatchState {
  return { ...s, i: s.i + 1, left: omBurnTicks(s.level, s.rev), turns: 0, match: null, burn: null, out: 0, age: 0, done: [...s.done, done], on: -1, held: 0, slip: null, brushed: -1 };
}

/** One tick. Pure: the state passed in is never changed. */
export function oneMatchStep(prev: OneMatchState, input: ArcadeInputEvent | null): OneMatchState {
  if (oneMatchIsOver(prev)) return prev;
  const board = prev.boards[prev.i]!;
  const s: OneMatchState = { ...prev, tick: prev.tick + 1, age: prev.age + 1 };
  if (input) s.acted = 1;
  if (s.burn) {
    const t = s.burn.t + 1;
    s.burn = { ...s.burn, t };
    if (t < s.burn.chain.beats * OM_BEAT + omRest(s, board)) return s;
    return nextBoard(s, { blown: s.burn.chain.count, of: omBombs(board), left: s.left, start: s.burn.start, turns: s.turns });
  }
  if (s.out > 0) {
    s.out--;
    if (s.out > 0) return s;
    return nextBoard(s, { blown: 0, of: omBombs(board), left: 0, start: -1, turns: s.turns });
  }
  if (input) {
    if (input.c === 1) s.match = { a: input.a, b: input.b };
    else if (input.c === 2) {
      const at = omAim(board, input.a, input.b, s.rev);
      if (at >= 0 && board.cells[at]! & OM_LOOSE) s.turns = (s.turns + 1) & 3;
    } else {
      s.match = null;
      const at = letGo(s, board, input.a, input.b);
      if (at < 0 && s.rev >= ONE_MATCH_REV_CATCH && omAim(board, input.a, input.b, s.rev) >= 0) s.brushed = s.tick;
      if (at >= 0) {
        s.burn = { t: 0, start: at, chain: omChain(board, at, s.turns) };
        return s;
      }
    }
  }
  if (s.rev >= ONE_MATCH_REV_CATCH) rest(s, board);
  s.left--;
  if (s.left <= 0) {
    s.left = 0;
    s.match = null;
    s.out = OM_REST;
  }
  return s;
}

/* ---- Scoring ---- */

const PARTS = [
  { key: "core", label: "Blown", max: OM_BLOWN_MAX, how: "an equal share for every bomb you blow, over all five boards" },
  { key: "clean", label: "Clean sweeps", max: OM_CLEAN_MAX, how: "8 for each board with nothing left standing" },
  { key: "left", label: "Match left", max: OM_LEFT_MAX, how: "up to 8 on each clean board, full if you light it with half the match left" },
] as const;
export const OM_STD_SPEC: StdSpec = { field: "oneMatchRev", rev: ONE_MATCH_REV, parts: PARTS.map((p) => ({ ...p })) };
/** The core's straight line, in bombs of a hundred (LIVE_BANDS' curve for a game on the standard). */
export const OM_BAND_CURVE = bandCurve([0, 100], [0, OM_BLOWN_MAX]);

export interface OneMatchScore {
  core: number;
  clean: number;
  left: number;
  score: number;
  blown: number;
  of: number;
  sweeps: number;
}

export function oneMatchScoreParts(s: OneMatchState): OneMatchScore {
  const of = s.boards.reduce((n, b) => n + omBombs(b), 0);
  let blown = 0;
  let sweeps = 0;
  let left = 0;
  const count = (d: Pick<OneMatchDone, "blown" | "of" | "left">) => {
    blown += d.blown;
    if (d.blown < d.of) return;
    sweeps++;
    left += stdLine(OM_LEFT_EACH, d.left * 100, omBurnTicks(s.level, s.rev) * OM_LEFT_FULL);
  };
  for (const d of s.done) count(d);
  // The board that is burning counts as it goes, so the header climbs with the chain; its sweep once the last bomb goes.
  const b = s.burn;
  if (b && s.i < s.boards.length) {
    const beat = Math.trunc(b.t / OM_BEAT);
    count({ blown: b.chain.when.reduce((n, w) => n + (w >= 0 && w <= beat ? 1 : 0), 0), of: omBombs(s.boards[s.i]!), left: s.left });
  }
  const core = stdLine(OM_BLOWN_MAX, blown, Math.max(1, of));
  const clean = sweeps * OM_CLEAN_EACH;
  // Lighting nothing earns nothing: a run that only lets its matches burn out scores 0.
  const score = blown === 0 ? 0 : stdFinal(core + clean + left, s.acted === 1);
  return { core, clean, left, score, blown, of, sweeps };
}
export const oneMatchScore = (s: OneMatchState): number => oneMatchScoreParts(s).score;

/** The run's parts for the reveal (arcadeStandard's list; they add up to the stored score). */
export function oneMatchStdParts(s: OneMatchState): StdPart[] {
  const p = oneMatchScoreParts(s);
  return [
    stdPart(OM_STD_SPEC, "core", p.core, `${p.blown} of ${p.of} bombs`),
    stdPart(OM_STD_SPEC, "clean", p.clean, `${p.sweeps} of ${s.boards.length} boards`),
    stdPart(OM_STD_SPEC, "left", p.left, "on clean boards"),
  ];
}

/* ---- The engine's side ---- */

/** A place on the biggest board, or up to four squares off it. */
export const OM_INPUT_RANGES: readonly InputRange[] = [inputRange(OM_INPUT, [-4 * OM_UNIT, 9 * OM_UNIT], [-4 * OM_UNIT, 12 * OM_UNIT], [0, 2])];

export const OM_CHECKPOINT_INTERVAL = 60;
export interface OneMatchCheckpoint {
  tick: number;
  board: number;
  left: number;
  turns: number;
  burn: number;
  blown: number;
  checksum: number;
}
export const OM_CHECKPOINT_KEYS = ["tick", "board", "left", "turns", "burn", "blown", "checksum"] as const;

export function oneMatchCheckpoint(s: OneMatchState): OneMatchCheckpoint {
  const snap = {
    tick: s.tick,
    board: s.i,
    left: s.left,
    turns: s.turns,
    burn: s.burn ? (s.burn.start + 1) * 10_000 + s.burn.t : -s.out,
    blown: s.done.reduce((n, d) => n + d.blown, 0),
  };
  let checksum = 0x811c9dc5;
  for (const value of [...Object.values(snap), s.match ? s.match.a * 1000 + s.match.b : -1]) {
    checksum ^= value | 0;
    checksum = Math.imul(checksum, 0x01000193) >>> 0;
  }
  return { ...snap, checksum };
}

/** The game for a dealt round (draw is the renderer's; the sim and the server replay never draw). */
export function oneMatchGameFor(level: OneMatchLevel, boards: readonly OneMatchBoard[], rev: OneMatchRev = ONE_MATCH_REV_FIRST): ArcadeGame<OneMatchState, ArcadeInputEvent | null> {
  return {
    key: "onematch",
    runTicks: omRunTicks(level, rev),
    init: () => oneMatchInit(level, boards, rev),
    step: oneMatchStep,
    isOver: oneMatchIsOver,
    score: oneMatchScore,
    draw: () => {},
    inputRanges: OM_INPUT_RANGES,
  };
}
