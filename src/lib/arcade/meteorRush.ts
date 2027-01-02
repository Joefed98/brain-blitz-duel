/**
 * Meteor, snakeRev 19: the rush (agreed 31 Dec 2026; docs/build-dec-2026/races-final-dec31.md,
 * docs/arcade-standard/snake.md "snakeRev 19"). The original game of snakeRev 9 to 17 made sharper, in a sim of its own;
 * every number is in meteorRushTuning.ts. The state is a SnakeState (same body, rocks, wormholes, gold star and recoveries,
 * so the round's plumbing and art read it) with this game's own facts under `ru`.
 *
 *  - One star at a time. It is worth most the moment it appears and falls every tick to a floor. Taking it brings the next.
 *  - Gold stars come and go on the room's clock: worth two fresh stars as they appear, fading to nearly nothing. They add no tail.
 *  - Speed lanes: travelling along one, a square takes RUSH_FAST_PCT of its time. Wormholes: in at one mouth, out of the
 *    other, still heading the same way, after a short beat inside.
 *  - The skim: coming to a square right beside a rock, or beside the comet's own tail RUSH_SKIM_OLD squares old or more,
 *    starts a burst: the next RUSH_SKIM_SQUARES squares are as quick as a lane.
 *  - The tail grows with every star, and its own tail or a rock crashes the comet. The four edges join.
 *
 * One move, in this order: the queued turn; the square ahead, round an edge or out of a wormhole; a rock there, a crash; the
 * tail there, a crash (its very end moves off as the head arrives, unless the comet is growing); the star or gold star there
 * is taken; the skim is judged on the square just reached. Rocks then land: only the head can be hit.
 *
 * Integers only, nothing random after init. The start, the lanes, wormholes, rocks, stars and gold stars are all drawn
 * from the seed, and nothing is placed by how a run is going.
 */
import type { Level } from "@/lib/levels/levels";
import { stdLine, stdPart, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, bandInit } from "./scoreBands";
import { clampInt, rngBelow, TICKS_PER_SECOND, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { SNAKE_INPUT_RANGES, SNAKE_INPUT_TURN, SNAKE_RUN_TICKS, SNAKE_V9_COLS, SNAKE_V9_ROWS, snakeGame, snakeReversal, snakeWarpExit, type SnakeRockSlot, type SnakeState } from "./snake";
import {
  METEOR_RUSH_LEVELS,
  RUSH_FAST_MIN,
  RUSH_FAST_PCT,
  RUSH_GOLD_EVERY,
  RUSH_GOLD_FIRST,
  RUSH_GOLD_JITTER,
  RUSH_GOLD_MAX,
  RUSH_GOLD_MIN,
  RUSH_GOLD_POINTS,
  RUSH_HOLD_TICKS,
  RUSH_KEEP_MIN,
  RUSH_KEEP_PCT,
  RUSH_LANES,
  RUSH_SAFE_STEPS,
  RUSH_SKIM_OLD,
  RUSH_SKIM_SQUARES,
  RUSH_START_LEN,
  RUSH_STAR_POINTS,
  RUSH_TURN_BUFFER,
  RUSH_WARP_TICKS,
  RUSH_WORTH_MAX,
  RUSH_WORTH_MIN,
  type MeteorRushLv,
} from "./meteorRushTuning";

export const SNAKE_REV_RUSH = 19;

const COLS = 19;
const ROWS = 34;
export const RUSH_CELLS = COLS * ROWS;
const STARS_DRAWN = 160;
/** The fewest squares between a star and the next, and the one after that (the short way round the joined edges). */
const STAR_APART = 9;
const STAR_APART_2 = 5;
/** Squares kept clear of rocks straight out of every mouth, each way, and ahead of the comet at the start. */
const WARP_CLEAR = 3;
const START_CLEAR = 8;

/** Up, right, down, left. */
export const RUSH_DX = [0, 1, 0, -1] as const;
export const RUSH_DY = [-1, 0, 1, 0] as const;

/** The last thing that happened, for the art and the sound. */
export interface MeteorRushMark {
  kind: "star" | "gold" | "warp" | "crash";
  tick: number;
  /** The square it happened on (a wormhole: the mouth gone in by, then the one come out of). */
  cell: number;
  to: number;
  /** The worth taken (a star or a gold star). */
  worth: number;
}

export interface MeteorRushState {
  level: Level;
  /** Lanes: whole rows and whole columns. */
  laneRows: number[];
  laneCols: number[];
  /** Turns chosen for the squares ahead. */
  turns: number[];
  /** Squares of growth still owed, and moves still protected from the tail after a forgiven crash. */
  grow: number;
  safe: number;
  /** Squares of a skim's burst still to come, the bursts won so far, and which side the last skim was on (1 left, 2 right). */
  burst: number;
  skims: number;
  side: number;
  /** The tick the last skim was judged on (-1 none yet). */
  skimAt: number;
  /** Ticks still to spend inside a wormhole. */
  inside: number;
  /** The tick the star on the board appeared, and the gold star. */
  starAt: number;
  goldFrom: number;
  /** Worth taken so far. */
  worth: number;
  goldWorth: number;
  /** 1 once all 200 points are in: the run ends. */
  done: number;
  mark: MeteorRushMark | null;
}

export type SnakeRushState = SnakeState & { ru: MeteorRushState };

export function isMeteorRush(state: SnakeState): state is SnakeRushState {
  return state.ru !== undefined;
}

export function meteorRushLv(state: { ru: MeteorRushState }): MeteorRushLv {
  return METEOR_RUSH_LEVELS[state.ru.level];
}

/** Ticks a square takes with no lane and no burst. */
export function meteorRushPace(state: { eaten: number; ru: MeteorRushState }): number {
  const lv = meteorRushLv(state);
  return Math.max(lv.stepMin, lv.stepStart - Math.trunc(state.eaten / lv.starsPerFaster));
}

/** Ticks a square takes along a lane or in a burst. */
export function meteorRushFast(pace: number): number {
  return Math.max(RUSH_FAST_MIN, Math.trunc((pace * RUSH_FAST_PCT + 50) / 100));
}

/** Whether a comet on `cell` heading `dir` travels along a lane. */
export function meteorRushOnLane(ru: Pick<MeteorRushState, "laneRows" | "laneCols">, cell: number, dir: number): boolean {
  return dir % 2 === 1 ? ru.laneRows.includes(Math.trunc(cell / COLS)) : ru.laneCols.includes(cell % COLS);
}

/** Ticks the next square takes, as the state stands (its queued turn counted). */
export function meteorRushStepTicks(state: SnakeRushState): number {
  const pace = meteorRushPace(state);
  const dir = state.ru.turns[0] ?? state.dir;
  const quick = state.ru.burst > 0 || meteorRushOnLane(state.ru, state.body[0]!, dir);
  return (quick ? meteorRushFast(pace) : pace) + state.ru.inside;
}

/** What a star that appeared on tick `from` is worth if taken on `tick`. */
export function meteorRushWorth(from: number, tick: number): number {
  return clampInt(RUSH_WORTH_MAX - (tick - from), RUSH_WORTH_MIN, RUSH_WORTH_MAX);
}

/** What a gold star that appeared on tick `from` and stays `life` ticks is worth if taken on `tick`. */
export function meteorRushGoldWorth(from: number, life: number, tick: number): number {
  return RUSH_GOLD_MIN + Math.trunc(((RUSH_GOLD_MAX - RUSH_GOLD_MIN) * clampInt(life - (tick - from), 0, life)) / life);
}

/** Rock squares whose shadow shows now, with the tick each lands. */
export function meteorRushFalling(state: SnakeRushState): SnakeRockSlot[] {
  const warn = meteorRushLv(state).warn;
  const slots = state.rockSlots ?? [];
  const out: SnakeRockSlot[] = [];
  for (let i = state.rockSlot ?? 0; i < slots.length && slots[i]!.tick - warn <= state.tick; i++) out.push(slots[i]!);
  return out;
}

/** The square one step from `from` going `dir`, round any edge; no wormhole. */
export function meteorRushBeside(from: number, dir: number): number {
  const row = (Math.trunc(from / COLS) + RUSH_DY[dir]! + ROWS) % ROWS;
  const col = ((from % COLS) + RUSH_DX[dir]! + COLS) % COLS;
  return row * COLS + col;
}

/** The square one ahead going `dir`, and how it is reached: 0 a plain step, 1 round an edge, 2 through a wormhole. */
export function meteorRushAhead(state: SnakeState, dir: number, from: number = state.body[0]!): { cell: number; mouth: number; jump: 0 | 1 | 2 } {
  const mouth = meteorRushBeside(from, dir);
  const cell = snakeWarpExit(state.warps ?? [], mouth);
  if (cell !== mouth) return { cell, mouth, jump: 2 };
  const far = Math.abs(Math.trunc(from / COLS) - Math.trunc(cell / COLS)) + Math.abs((from % COLS) - (cell % COLS)) > 1;
  return { cell, mouth, jump: far ? 1 : 0 };
}

/** Squares between two places by the short way round the joined edges. */
export function meteorRushFar(a: number, b: number): number {
  const r = Math.abs(Math.trunc(a / COLS) - Math.trunc(b / COLS));
  const c = Math.abs((a % COLS) - (b % COLS));
  return Math.min(r, ROWS - r) + Math.min(c, COLS - c);
}

/** Within `by` squares each way, round the joined edges. */
const near = (a: number, b: number, by: number) => {
  const r = Math.abs(Math.trunc(a / COLS) - Math.trunc(b / COLS));
  const c = Math.abs((a % COLS) - (b % COLS));
  return Math.min(r, ROWS - r) <= by && Math.min(c, COLS - c) <= by;
};

/* ================================ The deal ============================== */

/** Rock groups as [across, down] squares; the lengths draw evenly from this list. */
const GROUPS = [[1, 1], [1, 1], [2, 1], [1, 2], [2, 2], [3, 1], [1, 3], [4, 1], [1, 4]] as const;

function initRush(seed: number, level: Level): SnakeRushState {
  const lv = METEOR_RUSH_LEVELS[level];
  // A stream of its own: the same seed on an older stamp shares nothing with this board.
  let rng = (seed ^ 0x52555348) | 0;
  const draw = (bound: number) => {
    const d = rngBelow(rng, bound);
    rng = d.state;
    return d.value;
  };
  const anywhere = () => draw(RUSH_CELLS);

  // The start: a place in the middle of the board and any of the four ways.
  const dir = draw(4);
  const head = (12 + draw(10)) * COLS + 7 + draw(5);
  const body = [head];
  while (body.length < RUSH_START_LEN) body.push(meteorRushBeside(body[body.length - 1]!, (dir + 2) % 4));
  const ahead: number[] = [];
  for (let c = head, i = 0; i < START_CLEAR; i++) ahead.push((c = meteorRushBeside(c, dir)));

  // Lanes: three whole rows or columns, one or two of each, lanes the same way at least five apart.
  const across = 1 + draw(2);
  const line = (size: number, taken: number[]) => {
    for (;;) {
      const at = draw(size);
      if (taken.every((t) => Math.min(Math.abs(t - at), size - Math.abs(t - at)) >= 5)) return at;
    }
  };
  const laneRows: number[] = [];
  const laneCols: number[] = [];
  while (laneRows.length < across) laneRows.push(line(ROWS, laneRows));
  while (laneCols.length < RUSH_LANES - across) laneCols.push(line(COLS, laneCols));
  const onLane = (cell: number) => laneRows.includes(Math.trunc(cell / COLS)) || laneCols.includes(cell % COLS);

  // Wormholes: off the lanes and off the board's rim, a pair's two mouths well apart so a trip is worth taking.
  const warps: number[] = [];
  const mouthAt = (from: number) => {
    for (let attempt = 0; attempt < 600; attempt++) {
      const cell = (1 + draw(ROWS - 2)) * COLS + 1 + draw(COLS - 2);
      if (onLane(cell) || warps.some((m) => near(m, cell, 3)) || body.some((b) => near(b, cell, 2)) || ahead.includes(cell)) continue;
      if (from >= 0 && meteorRushFar(from, cell) < 14) continue;
      return cell;
    }
    return -1;
  };
  for (let pair = 0; pair < lv.warps; pair++) {
    const a = mouthAt(-1);
    if (a < 0) continue;
    warps.push(a);
    const b = mouthAt(a);
    if (b < 0) warps.pop();
    else warps.push(b);
  }

  // Rocks: groups of one to four squares, off the lanes, never touching another group (a gap of one square between two is
  // a gate, skimmed on both sides), clear of the mouths' ways out and of the start. So no square is ever a dead end.
  const clear = new Set<number>([...body.flatMap((c) => [c, meteorRushBeside(c, (dir + 1) % 4), meteorRushBeside(c, (dir + 3) % 4)]), ...ahead]);
  for (const mouth of warps) {
    clear.add(mouth);
    for (let d = 0; d < 4; d++) for (let c = mouth, n = 0; n < WARP_CLEAR; n++) clear.add((c = meteorRushBeside(c, d)));
  }
  const groups: number[][] = [];
  const taken: number[] = [];
  const group = (): number[] => {
    for (let attempt = 0; attempt < 400; attempt++) {
      const [w, h] = GROUPS[draw(GROUPS.length)]!;
      const row = 1 + draw(ROWS - 1 - h);
      const col = 1 + draw(COLS - 1 - w);
      const cells: number[] = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) cells.push((row + y) * COLS + col + x);
      if (cells.some((c) => clear.has(c) || onLane(c) || taken.some((t) => near(t, c, 1)))) continue;
      taken.push(...cells);
      groups.push(cells);
      return cells;
    }
    return [];
  };
  const rocks: number[] = [];
  for (let i = 0; i < lv.rocksAtStart; i++) rocks.push(...group());
  const rockSlots: SnakeRockSlot[] = [];
  for (let i = 0; lv.rocksAtStart + i < lv.rockMax; i++) {
    const tick = (lv.rockFrom + i * lv.rockEvery) * TICKS_PER_SECOND + draw(TICKS_PER_SECOND);
    if (tick >= SNAKE_RUN_TICKS - TICKS_PER_SECOND) break;
    for (const cell of group()) rockSlots.push({ cell, tick });
  }

  // Stars: never on a rock's square or a mouth, each well away from the one before it and the one before that.
  const shut = new Set([...taken, ...warps]);
  const queue: number[] = [];
  for (let attempt = 0; attempt < 6000 && queue.length < STARS_DRAWN; attempt++) {
    const cell = anywhere();
    const last = queue[queue.length - 1] ?? head;
    const before = queue[queue.length - 2];
    if (shut.has(cell) || meteorRushFar(cell, last) < STAR_APART || (before !== undefined && meteorRushFar(cell, before) < STAR_APART_2)) continue;
    queue.push(cell);
  }

  // Gold stars: on the room's clock, each somewhere else than the last.
  const golds: SnakeRockSlot[] = [];
  for (let at = RUSH_GOLD_FIRST; at + RUSH_GOLD_JITTER + lv.goldLife < SNAKE_RUN_TICKS; at += RUSH_GOLD_EVERY) {
    const tick = at - RUSH_GOLD_JITTER + draw(2 * RUSH_GOLD_JITTER + 1);
    for (let attempt = 0; attempt < 600; attempt++) {
      const cell = anywhere();
      if (shut.has(cell) || (golds.length > 0 && meteorRushFar(cell, golds[golds.length - 1]!.cell) < STAR_APART)) continue;
      golds.push({ cell, tick });
      break;
    }
  }

  return bandInit({
    cols: SNAKE_V9_COLS,
    rows: SNAKE_V9_ROWS,
    tick: 0,
    rng,
    body,
    dir,
    nextDir: dir,
    eaten: 0,
    queue,
    cursor: 0,
    pellet: queue[0]!,
    sinceMove: 0,
    dead: false,
    endedTick: 0,
    wrap: 1,
    warps,
    warpsUsed: 0,
    lastWarp: -1,
    golds,
    goldAt: 0,
    gold: -1,
    goldEnd: 0,
    goldLife: lv.goldLife,
    goldsEaten: 0,
    rocks,
    rockSlots,
    rockSlot: 0,
    rockHit: 0,
    grace: lv.recoveries,
    graceUsed: 0,
    ru: {
      level,
      laneRows,
      laneCols,
      turns: [],
      grow: 0,
      safe: 0,
      burst: 0,
      skims: 0,
      side: 0,
      skimAt: -1,
      inside: 0,
      starAt: 0,
      goldFrom: 0,
      worth: 0,
      goldWorth: 0,
      done: 0,
      mark: null,
    },
  });
}

/* ================================ One tick ============================== */

export function meteorRushOver(state: SnakeState): boolean {
  return state.dead || state.tick >= SNAKE_RUN_TICKS || Boolean(state.ru?.done);
}

/** The turns kept after choosing `wanted`: never a reversal; with the buffer full the last one is changed. */
export function meteorRushTurns(dir: number, turns: readonly number[], wanted: number): number[] {
  const last = turns[turns.length - 1] ?? dir;
  if (wanted === last) return [...turns];
  if (turns.length > 0 && (snakeReversal(last, wanted) || turns.length >= RUSH_TURN_BUFFER)) {
    const before = turns[turns.length - 2] ?? dir;
    if (snakeReversal(before, wanted)) return [...turns];
    return wanted === before ? turns.slice(0, -1) : [...turns.slice(0, -1), wanted];
  }
  return snakeReversal(last, wanted) ? [...turns] : [...turns, wanted];
}

function stepRush(s: SnakeState, input: ArcadeInputEvent | null): SnakeState {
  if (!isMeteorRush(s) || meteorRushOver(s)) return s;
  const tick = s.tick + 1;
  let state: SnakeRushState = { ...s, tick, acted: s.acted || input ? 1 : 0 };
  if (input && input.k === SNAKE_INPUT_TURN) {
    const turns = meteorRushTurns(s.dir, s.ru.turns, clampInt(input.a, 0, 3));
    state = { ...state, nextDir: turns[0] ?? s.dir, ru: { ...s.ru, turns } };
  }
  const held = s.stunTo !== undefined && s.tick < s.stunTo;
  if (held) state = { ...state, sinceMove: 0 };
  else {
    const sinceMove = s.sinceMove + 1;
    state = sinceMove < meteorRushStepTicks(state) ? { ...state, sinceMove } : move({ ...state, sinceMove: 0 });
  }
  if (!state.dead) state = golden(land(state, held));
  if (state.dead || state.ru.done || tick >= SNAKE_RUN_TICKS) return { ...state, endedTick: tick };
  return state;
}

/** Rocks whose tick has come. Only the head can be hit, and not while a forgiven crash holds it still. */
function land(state: SnakeRushState, held: boolean): SnakeRushState {
  const slots = state.rockSlots ?? [];
  let at = state.rockSlot ?? 0;
  if (at >= slots.length || slots[at]!.tick > state.tick) return state;
  const rocks = [...(state.rocks ?? [])];
  let hit = false;
  for (; at < slots.length && slots[at]!.tick <= state.tick; at++) {
    rocks.push(slots[at]!.cell);
    if (slots[at]!.cell === state.body[0]) hit = true;
  }
  const next = { ...state, rocks, rockSlot: at };
  const stillHeld = held || (state.stunTo !== undefined && state.tick < state.stunTo);
  return hit && !stillHeld ? crash(next, 2) : next;
}

/** The gold star on the room's clock: it goes at its end, and the next comes at its tick. */
function golden(state: SnakeRushState): SnakeRushState {
  if (state.dead) return state;
  let out = state;
  if ((out.gold ?? -1) >= 0 && out.tick >= (out.goldEnd ?? 0)) out = { ...out, gold: -1 };
  const golds = out.golds ?? [];
  const at = out.goldAt ?? 0;
  if (at < golds.length && out.tick >= golds[at]!.tick) {
    out = { ...out, gold: golds[at]!.cell, goldEnd: golds[at]!.tick + meteorRushLv(out).goldLife, goldAt: at + 1, ru: { ...out.ru, goldFrom: golds[at]!.tick } };
  }
  return out;
}

/** A crash: 0 the tail, 1 a rock ahead, 2 a rock on the head. A forgiven one keeps the score and shortens the tail. */
function crash(state: SnakeRushState, rockHit: 0 | 1 | 2, facing: number = state.dir): SnakeRushState {
  const head = state.body[0]!;
  const mark: MeteorRushMark = { kind: "crash", tick: state.tick, cell: head, to: head, worth: 0 };
  if ((state.grace ?? 0) <= 0) return { ...state, dead: true, rockHit, ru: { ...state.ru, burst: 0, inside: 0, mark } };
  const keep = Math.min(state.body.length, Math.max(RUSH_KEEP_MIN, Math.trunc((state.body.length * RUSH_KEEP_PCT + 99) / 100)));
  // The square ahead was never entered: the comet faces the way it was going, and the turn that hit is dropped.
  return {
    ...state,
    dir: facing,
    nextDir: facing,
    body: state.body.slice(0, keep),
    grace: (state.grace ?? 0) - 1,
    graceUsed: (state.graceUsed ?? 0) + 1,
    stunTo: state.tick + RUSH_HOLD_TICKS,
    sinceMove: 0,
    ru: { ...state.ru, turns: [], safe: RUSH_SAFE_STEPS, grow: 0, burst: 0, inside: 0, side: 0, mark },
  };
}

/** Which side of the head has something to skim (1 left, 2 right, 3 both): a rock, or its own tail old enough. */
export function meteorRushSkim(rocks: readonly number[], body: readonly number[], dir: number): number {
  let side = 0;
  for (const [turn, bit] of [[3, 1], [1, 2]] as const) {
    const cell = meteorRushBeside(body[0]!, (dir + turn) % 4);
    if (rocks.includes(cell) || body.indexOf(cell, RUSH_SKIM_OLD) >= 0) side |= bit;
  }
  return side;
}

/** One move, in the order the file's header gives. */
function move(s: SnakeRushState): SnakeRushState {
  const dir = s.ru.turns[0] ?? s.dir;
  const turns = s.ru.turns.slice(1);
  const lv = meteorRushLv(s);
  const { cell: target, mouth, jump } = meteorRushAhead(s, dir);
  const rocks = s.rocks ?? [];
  const turned: SnakeRushState = { ...s, dir, nextDir: turns[0] ?? dir, ru: { ...s.ru, turns } };
  if (rocks.includes(target)) return crash(turned, 1, s.dir);
  const star = target === s.pellet;
  const gold = (s.gold ?? -1) === target;
  let grow = s.ru.grow + (star ? lv.growth : 0);
  const at = s.body.indexOf(target);
  if (at > 0 && s.ru.safe <= 0 && (at < s.body.length - 1 || grow > 0)) return crash(turned, 0, s.dir);

  const body = [target, ...s.body];
  if (grow > 0) grow -= 1;
  else body.pop();
  const ru: MeteorRushState = { ...turned.ru, grow, safe: Math.max(0, s.ru.safe - 1), burst: Math.max(0, s.ru.burst - 1), inside: 0, side: 0 };
  // A wormhole's way out is no skim: the comet did not fly past anything to get there.
  const side = jump === 2 ? 0 : meteorRushSkim(rocks, body, dir);
  if (side) {
    if (ru.burst === 0) ru.skims += 1;
    ru.burst = RUSH_SKIM_SQUARES;
    ru.side = side;
    ru.skimAt = s.tick;
  }
  const next: SnakeRushState = { ...turned, body, ru };
  if (jump === 2) {
    ru.inside = RUSH_WARP_TICKS;
    ru.mark = { kind: "warp", tick: s.tick, cell: mouth, to: target, worth: 0 };
    next.warpsUsed = (s.warpsUsed ?? 0) + 1;
    next.lastWarp = s.tick;
  }
  if (gold) {
    const worth = meteorRushGoldWorth(s.ru.goldFrom, lv.goldLife, s.tick);
    ru.goldWorth += worth;
    ru.mark = { kind: "gold", tick: s.tick, cell: target, to: target, worth };
    next.gold = -1;
    next.goldsEaten = (s.goldsEaten ?? 0) + 1;
  }
  if (star) {
    const worth = meteorRushWorth(s.ru.starAt, s.tick);
    ru.worth += worth;
    ru.starAt = s.tick;
    ru.mark = { kind: "star", tick: s.tick, cell: target, to: target, worth };
    next.eaten = s.eaten + 1;
    let cursor = s.cursor + 1;
    for (let guard = 0; guard < s.queue.length && body.includes(s.queue[cursor % s.queue.length]!); guard++) cursor += 1;
    next.cursor = cursor;
    next.pellet = s.queue[cursor % s.queue.length]!;
  }
  ru.done = ru.worth >= lv.starsFull && ru.goldWorth >= lv.goldFull ? 1 : 0;
  return next;
}

/* ================================ Scoring =============================== */

export const METEOR_RUSH_STD_SPEC: StdSpec = {
  field: "snakeRev",
  rev: SNAKE_REV_RUSH,
  parts: [
    { key: "core", label: "Stars", max: RUSH_STAR_POINTS, how: "each star pays more the sooner you reach it" },
    { key: "gold", label: "Gold stars", max: RUSH_GOLD_POINTS, how: "worth two stars, but gone in seconds" },
  ],
};
/** The stars' straight line, for the "?" help (liveBands.ts): Normal's worth, in stars taken the moment they appear. */
export const SNAKE_V19_BAND_CURVE = bandCurve([0, Math.trunc(METEOR_RUSH_LEVELS.normal.starsFull / RUSH_WORTH_MAX)], [0, RUSH_STAR_POINTS]);

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function meteorRushParts(state: SnakeState): StdPart[] | null {
  if (!isMeteorRush(state)) return null;
  const spec = METEOR_RUSH_STD_SPEC;
  const lv = meteorRushLv(state);
  const golds = state.goldsEaten ?? 0;
  return [
    stdPart(spec, "core", stdLine(RUSH_STAR_POINTS, state.ru.worth, lv.starsFull), count(state.eaten, "star", "stars")),
    stdPart(spec, "gold", stdLine(RUSH_GOLD_POINTS, state.ru.goldWorth, lv.goldFull), count(golds, "gold star", "gold stars")),
  ];
}

export function meteorRushScore(state: SnakeState): number {
  return stdScore(meteorRushParts(state) ?? [], Boolean(state.acted));
}

/** What the checkpoint checksum folds for this stamp (after everything the older stamps fold). */
export function meteorRushFold(state: SnakeRushState): number[] {
  const ru = state.ru;
  return [
    SNAKE_REV_RUSH, ru.grow, ru.safe, ru.burst, ru.skims, ru.side, ru.skimAt, ru.inside, ru.starAt, ru.goldFrom, ru.worth, ru.goldWorth, ru.done,
    state.gold ?? -1, state.goldEnd ?? 0, state.goldAt ?? 0, state.goldsEaten ?? 0, state.warpsUsed ?? 0, state.rockSlot ?? 0, state.grace ?? 0, state.stunTo ?? 0,
    ru.turns.length, ...ru.turns, ...ru.laneRows, ...ru.laneCols, ...(state.warps ?? []), ...state.body,
  ];
}

/* ================================= Games ================================ */

type SnakeArcadeGame = ArcadeGame<SnakeState, ArcadeInputEvent | null>;
const games = new Map<Level, SnakeArcadeGame>();

/** snakeRev 19 at a level (Normal when none). */
export function meteorRushFor(level?: Level | null): SnakeArcadeGame {
  const lv: Level = level ?? "normal";
  let game = games.get(lv);
  if (!game) {
    game = {
      key: "snake",
      runTicks: SNAKE_RUN_TICKS,
      init: (seed) => initRush(seed, lv),
      step: stepRush,
      isOver: meteorRushOver,
      score: meteorRushScore,
      draw: (ctx, state, size) => snakeGame.draw(ctx, state, size),
      inputRanges: SNAKE_INPUT_RANGES,
    };
    games.set(lv, game);
  }
  return game;
}
