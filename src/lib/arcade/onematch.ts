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
 * Revision 2. A tap on a fixed bomb traces the first hits. Tap it again to light it. The same log also carries the
 * optional tap to go straight to the next board, once the first choice is irrevocable.
 *
 * Revision 1 scoring (the arcade standard, `docs/arcade-standard/onematch.md`): Blown 120 on a straight line over every bomb of the five
 * boards; Clean sweeps 40, 8 a board with nothing left; Match left 40, up to 8 a clean board, full with half the match left.
 */
import { inputRange, type ArcadeGame, type ArcadeInputEvent, type InputRange } from "./engine";
import { stdFinal, stdLine, stdPart, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve } from "./scoreBands";

export const ONE_MATCH_REV_FIRST = 1;
export const ONE_MATCH_REV = 2;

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
/** Rev 2. The match does not burn during these beats. Leave a little longer for a missed connection. */
export const OM_QUICK_BEAT = 11;
export const OM_CLEAR_REST = 28;
export const OM_REVIEW_REST = 76;
/** An explicit tap outside the tray. Ordinary taps and old logs do not advance a chain. */
export const OM_NEXT = -4 * OM_UNIT;
export const omAdvanceTap = () => ({ k: OM_INPUT, a: OM_NEXT, b: OM_NEXT, c: 2, d: 0 });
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
/** Full-credit decision times. More to trace, more time to trace it. The match itself always lasts 17 s. */
export const OM_FULL_SECONDS = { easy: 4, normal: 5, hard: 6, expert: 7 } as const;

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

export const omBurnTicks = (level: OneMatchLevel): number => ONE_MATCH_LEVEL_SPECS[level].burn * 60;
/** The longest a run can last. */
export const omRunTicks = (level: OneMatchLevel): number => OM_BOARDS * (omBurnTicks(level) + OM_MAX_BEATS * OM_BEAT + OM_REST);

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
  /** Absent on the original stamp. */
  rev?: number;
  focus?: number;
  miss?: { a: number; b: number; tick: number } | null;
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
}

export function oneMatchInit(level: OneMatchLevel, boards: readonly OneMatchBoard[], rev = ONE_MATCH_REV_FIRST): OneMatchState {
  return { ...(rev >= 2 ? { rev, focus: -1, miss: null } : {}), tick: 0, level, boards, i: 0, left: omBurnTicks(level), turns: 0, match: null, burn: null, out: 0, age: 0, done: [], acted: 0 };
}

export const omBeatTicks = (s: OneMatchState) => (s.rev ?? 1) >= 2 ? OM_QUICK_BEAT : OM_BEAT;
export const omFullLeft = (s: OneMatchState) => (s.rev ?? 1) >= 2
  ? omBurnTicks(s.level) - 60 * OM_FULL_SECONDS[s.level]
  : Math.trunc((omBurnTicks(s.level) * OM_LEFT_FULL) / 100);

export const oneMatchIsOver = (s: OneMatchState): boolean => s.i >= s.boards.length || s.tick >= omRunTicks(s.level);

/** The bomb standing on a place on the board, or -1. */
export function omBombAt(board: OneMatchBoard, a: number, b: number): number {
  const x = Math.floor(a / OM_UNIT);
  const y = Math.floor(b / OM_UNIT);
  if (x < 0 || y < 0 || x >= board.w || y >= board.h) return -1;
  const i = y * board.w + x;
  return board.cells[i] ? i : -1;
}

function nextBoard(s: OneMatchState, done: OneMatchDone): OneMatchState {
  return { ...s, ...(s.rev ? { focus: -1, miss: null } : {}), i: s.i + 1, left: omBurnTicks(s.level), turns: 0, match: null, burn: null, out: 0, age: 0, done: [...s.done, done] };
}

/** One tick. Pure: the state passed in is never changed. */
export function oneMatchStep(prev: OneMatchState, input: ArcadeInputEvent | null): OneMatchState {
  if (oneMatchIsOver(prev)) return prev;
  const board = prev.boards[prev.i]!;
  const s: OneMatchState = { ...prev, tick: prev.tick + 1, age: prev.age + 1 };
  if (input) s.acted = 1;
  const quick = (s.rev ?? 1) >= 2;
  const next = quick && input?.c === 2 && input.a === OM_NEXT && input.b === OM_NEXT;
  if (s.burn) {
    const t = s.burn.t + 1;
    s.burn = { ...s.burn, t };
    const rest = quick ? (s.burn.chain.count === omBombs(board) ? OM_CLEAR_REST : OM_REVIEW_REST) : OM_REST;
    if (!next && t < s.burn.chain.beats * omBeatTicks(s) + rest) return s;
    return nextBoard(s, { blown: s.burn.chain.count, of: omBombs(board), left: s.left, start: s.burn.start, turns: s.turns });
  }
  if (s.out > 0) {
    s.out--;
    if (!next && s.out > 0) return s;
    return nextBoard(s, { blown: 0, of: omBombs(board), left: 0, start: -1, turns: s.turns });
  }
  if (input && quick && !next) {
    const { a, b, c } = input;
    const at = omBombAt(board, a, b);
    s.miss = null;
    if (c === 1) {
      s.match = { a, b };
      s.focus = -1;
    } else {
      s.match = null;
      if (at < 0) {
        s.focus = -1;
        if (a >= 0 && b >= 0 && a < board.w * OM_UNIT && b < board.h * OM_UNIT) s.miss = { a, b, tick: s.tick };
      } else if (c === 2 && board.cells[at]! & OM_LOOSE) {
        s.turns = (s.turns + 1) & 3;
        s.focus = at;
      } else if (c === 2 && s.focus !== at) {
        s.focus = at;
      } else {
        s.focus = -1;
        s.burn = { t: 0, start: at, chain: omChain(board, at, s.turns) };
        return s;
      }
    }
  } else if (input && !quick) {
    if (input.c === 1) s.match = { a: input.a, b: input.b };
    else if (input.c === 2) {
      const at = omBombAt(board, input.a, input.b);
      if (at >= 0 && board.cells[at]! & OM_LOOSE) s.turns = (s.turns + 1) & 3;
    } else {
      s.match = null;
      const at = omBombAt(board, input.a, input.b);
      if (at >= 0) {
        s.burn = { t: 0, start: at, chain: omChain(board, at, s.turns) };
        return s;
      }
    }
  }
  s.left--;
  if (s.left <= 0) {
    s.left = 0;
    s.match = null;
    if (quick) s.focus = -1;
    s.out = OM_REST;
  }
  return s;
}

/* ---- Scoring ---- */

const PARTS = [
  { key: "core", label: "Blown", max: OM_BLOWN_MAX, how: "an equal share for every bomb you blow, over all five boards" },
  { key: "clean", label: "Clean sweeps", max: OM_CLEAN_MAX, how: "8 for each board with nothing left standing" },
  { key: "left", label: "Match left", max: OM_LEFT_MAX, how: "up to 8 per clear. Light before the mark for all 8. The mark is at 4 s on Easy, 5 on Normal, 6 on Hard and 7 on Expert" },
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
  let banked = 0;
  const full = omFullLeft(s);
  const count = (d: Pick<OneMatchDone, "blown" | "of" | "left">) => {
    blown += d.blown;
    if (d.blown < d.of) return;
    sweeps++;
    // Cap each clear separately so a hasty choice buys no time on a later board.
    // Round once over the five matches. Five small improvements can earn a point together.
    if ((s.rev ?? 1) >= 2) banked += Math.min(d.left, full);
    else left += stdLine(OM_LEFT_EACH, d.left * 100, omBurnTicks(s.level) * OM_LEFT_FULL);
  };
  for (const d of s.done) count(d);
  // The board that is burning counts as it goes, so the header climbs with the chain; its sweep once the last bomb goes.
  const b = s.burn;
  if (b && s.i < s.boards.length) {
    const beat = Math.trunc(b.t / omBeatTicks(s));
    count({ blown: b.chain.when.reduce((n, w) => n + (w >= 0 && w <= beat ? 1 : 0), 0), of: omBombs(s.boards[s.i]!), left: s.left });
  }
  if (banked) left = stdLine(OM_LEFT_EACH * sweeps, banked, full * sweeps);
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
  if (s.focus !== undefined) checksum = Math.imul(checksum ^ (s.focus + 1), 0x01000193) >>> 0;
  return { ...snap, checksum };
}

/** The game for a dealt round (draw is the renderer's; the sim and the server replay never draw). */
export function oneMatchGameFor(level: OneMatchLevel, boards: readonly OneMatchBoard[], rev = ONE_MATCH_REV_FIRST): ArcadeGame<OneMatchState, ArcadeInputEvent | null> {
  return {
    key: "onematch",
    runTicks: omRunTicks(level),
    init: () => oneMatchInit(level, boards, rev),
    step: oneMatchStep,
    isOver: oneMatchIsOver,
    score: oneMatchScore,
    draw: () => {},
    inputRanges: OM_INPUT_RANGES,
  };
}
