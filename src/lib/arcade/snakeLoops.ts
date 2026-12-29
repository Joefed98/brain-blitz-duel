/**
 * Meteor, snakeRev 18: the bright tail and its loops (agreed 22 Dec 2026; docs/gameplay/games/snake.md,
 * docs/arcade-standard/snake.md "snakeRev 18"). Its own sim on snakeRev 9's 19 × 34 board, with every number that may
 * still be tuned in snakeLoopsTuning.ts. The state is a SnakeState (same body, turns, rocks, wormholes and recoveries, so
 * the round's plumbing and art read it) with the loop rules' own facts under `lp`.
 *
 * One move, in this order:
 *  1. The next square: one ahead, round any edge to the far side, or out of a wormhole's other mouth. Going round an
 *     edge or through a wormhole is a jump.
 *  2. A rock there: a crash.
 *  3. The tail there, looked at before the tail moves up. A square is eligible when it is in the bright section: at most
 *     LOOP_BRIGHT behind the head and no older than the last reset. After a jump nothing is eligible. Any older piece of
 *     tail on the square is a crash, unless the comet is still protected or that piece is the very end of the tail,
 *     which moves off as the head arrives. Where a bright and an older piece share a square, the older one counts.
 *  4. An eligible square closes a loop: the tail from that square to the head. What it encloses is flood-filled from
 *     beyond the board with the loop's own squares as the only walls. Stars inside: all collected, one extra point each,
 *     the loop's squares leave the tail and the older tail joins on behind the head. No stars: nothing is won or removed.
 *  5. The tail's end moves up unless the comet is growing. Growth is owed square by square, one a move.
 *  6. A star on the square is collected, and a jump or a closed loop starts a new bright section from this square.
 * Rocks then land (only the head can be hit). A move made on the round's last tick counts.
 *
 * Integers only, nothing random after init: the stars, groups, rocks, shower and wormholes are drawn from the seed.
 */
import type { Level } from "@/lib/levels/levels";
import { stdLine, stdPart, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, bandInit } from "./scoreBands";
import { clampInt, rngBelow, TICKS_PER_SECOND, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import {
  SNAKE_INPUT_RANGES,
  SNAKE_INPUT_TURN,
  SNAKE_RUN_TICKS,
  SNAKE_V9_COLS,
  SNAKE_V9_ROWS,
  snakeGame,
  snakeReversal,
  snakeWarpExit,
  type SnakeRockSlot,
  type SnakeState,
} from "./snake";
import {
  LOOP_BRIGHT,
  LOOP_EMPTY_SAFE_STEPS,
  LOOP_ENCLOSE_POINTS,
  LOOP_GOLDS_FULL,
  LOOP_GOLD_POINTS,
  LOOP_GROUP_MAX,
  LOOP_GROUP_MIN,
  LOOP_GROWTH,
  LOOP_HOLD_TICKS,
  LOOP_NORMAL_WARPS,
  LOOP_RECOVERY_KEEP_PCT,
  LOOP_RECOVERY_MIN,
  LOOP_RECOVERY_SAFE_STEPS,
  LOOP_SHOWER_FROM,
  LOOP_SHOWER_TO,
  LOOP_SINGLES,
  LOOP_STARS_FULL,
  LOOP_STARS_PER_FASTER,
  LOOP_STAR_POINTS,
  LOOP_START_LEN,
  LOOP_TURN_BUFFER,
  SNAKE_LOOP_LEVELS,
  type SnakeLoopLv,
} from "./snakeLoopsTuning";

export const SNAKE_REV_LOOPS = 18;

const COLS = 19;
const ROWS = 34;
const CELLS = COLS * ROWS;
/** The comet's first square and its column (it starts heading up). */
const START_ROW = 17;
const START_COL = 9;
/** Groups drawn at init (more than a run can clear) and single stars drawn. */
const GROUPS_DRAWN = 32;
const SINGLES_DRAWN = 240;
/** Squares kept clear of rocks straight out of every wormhole mouth, each way. */
const WARP_CLEAR = 3;
/** Squares kept clear of rocks ahead of the comet at the start. */
const START_CLEAR = 8;

/** Up, right, down, left. */
export const LOOP_DX = [0, 1, 0, -1] as const;
export const LOOP_DY = [-1, 0, 1, 0] as const;

export interface SnakeLoopGroup {
  gold: number;
  stars: number[];
}

/** The last thing a loop, an edge, a wormhole or a crash did, for the art and the sound. */
export interface SnakeLoopMark {
  kind: "capture" | "empty" | "wrap" | "warp" | "crash";
  tick: number;
  /** The loop's squares (capture and empty), or the squares left and reached (wrap and warp). */
  cells: number[];
  /** Standard and gold stars a capture took, where they were, and the points its extras paid. */
  stars: number[];
  golds: number[];
  extra: number;
}

export interface SnakeLoopState {
  level: Level;
  /** Squares of tail laid since the last reset: with LOOP_BRIGHT and the tail's length it sets the bright section. */
  trail: number;
  /** Moves still protected from the tail. */
  safe: number;
  /** Squares of growth still owed. */
  grow: number;
  /** Turns chosen for the squares ahead. */
  turns: number[];
  /** Single stars on the board. */
  singles: number[];
  /** The group's standard stars still there, and its gold star (or -1). */
  group: number[];
  gold: number;
  /** The seeded groups not yet dealt, in order. */
  groups: SnakeLoopGroup[];
  /** Stars enclosed by loops, loops that took any, empty crossings, edges gone round. */
  enclosed: number;
  captures: number;
  empties: number;
  wraps: number;
  /** 1 once all 200 points are in: the run ends. */
  done: number;
  mark: SnakeLoopMark | null;
  /** The bright section's length (LOOP_BRIGHT; the tuning script measures others). */
  bright: number;
}

export type SnakeLoopsState = SnakeState & { lp: SnakeLoopState };

export function isSnakeLoops(state: SnakeState): state is SnakeLoopsState {
  return state.lp !== undefined;
}

export function snakeLoopLv(state: { lp: SnakeLoopState }): SnakeLoopLv {
  return SNAKE_LOOP_LEVELS[state.lp.level];
}

/** How many squares behind the head are bright (may be crossed) as the board stands. */
export function snakeLoopBright(state: SnakeLoopsState): number {
  return Math.max(0, Math.min(state.lp.bright, state.lp.trail, state.body.length - 1));
}

/** Ticks a square takes now. */
export function snakeLoopStepTicks(state: { eaten: number; lp: SnakeLoopState }): number {
  const lv = snakeLoopLv(state);
  return Math.max(lv.stepMin, lv.stepStart - Math.trunc(state.eaten / LOOP_STARS_PER_FASTER));
}

/** Rock squares whose shadow shows now, with the tick each lands. */
export function snakeLoopFalling(state: SnakeLoopsState): SnakeRockSlot[] {
  const warn = snakeLoopLv(state).warn;
  const slots = state.rockSlots ?? [];
  const out: SnakeRockSlot[] = [];
  for (let i = state.rockSlot ?? 0; i < slots.length && slots[i]!.tick - warn <= state.tick; i++) out.push(slots[i]!);
  return out;
}

/** The square one ahead going `dir`, and whether reaching it is a jump (1 round an edge, 2 a wormhole). */
export function snakeLoopAhead(state: SnakeLoopsState, dir: number, from: number = state.body[0]!): { cell: number; jump: 0 | 1 | 2 } {
  const row = Math.trunc(from / COLS) + LOOP_DY[dir]!;
  const col = (from % COLS) + LOOP_DX[dir]!;
  const wrapped = row < 0 || row >= ROWS || col < 0 || col >= COLS;
  const cell = ((row + ROWS) % ROWS) * COLS + ((col + COLS) % COLS);
  const out = snakeWarpExit(state.warps ?? [], cell);
  return { cell: out, jump: out !== cell ? 2 : wrapped ? 1 : 0 };
}

/**
 * The squares a loop encloses: every square that is not the loop's own and cannot be reached from beyond the board by
 * steps up, down, left and right, with only the loop's squares as walls. Returns 1 for each enclosed square.
 */
export function snakeLoopInside(loop: readonly number[], cols: number = COLS, rows: number = ROWS): Uint8Array {
  // The board with a one-square margin all round: the margin is "beyond the board".
  const w = cols + 2;
  const h = rows + 2;
  const seen = new Uint8Array(w * h);
  for (const cell of loop) seen[(Math.trunc(cell / cols) + 1) * w + (cell % cols) + 1] = 2;
  const stack = [0];
  seen[0] = 1;
  while (stack.length > 0) {
    const at = stack.pop()!;
    const x = at % w;
    const y = (at - x) / w;
    if (x > 0 && !seen[at - 1]) { seen[at - 1] = 1; stack.push(at - 1); }
    if (x < w - 1 && !seen[at + 1]) { seen[at + 1] = 1; stack.push(at + 1); }
    if (y > 0 && !seen[at - w]) { seen[at - w] = 1; stack.push(at - w); }
    if (y < h - 1 && !seen[at + w]) { seen[at + w] = 1; stack.push(at + w); }
  }
  const inside = new Uint8Array(cols * rows);
  for (let cell = 0; cell < inside.length; cell++) if (!seen[(Math.trunc(cell / cols) + 1) * w + (cell % cols) + 1]) inside[cell] = 1;
  return inside;
}

/* ================================ The deal ============================== */

const near = (a: number, b: number, by: number) =>
  Math.abs(Math.trunc(a / COLS) - Math.trunc(b / COLS)) <= by && Math.abs((a % COLS) - (b % COLS)) <= by;

function initLoops(seed: number, level: Level, bright: number): SnakeLoopsState {
  const lv = SNAKE_LOOP_LEVELS[level];
  let rng = seed | 0;
  const draw = (bound: number) => {
    const d = rngBelow(rng, bound);
    rng = d.state;
    return d.value;
  };
  const shuffled = (list: readonly number[]) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = draw(i + 1);
      [out[i], out[j]] = [out[j]!, out[i]!];
    }
    return out;
  };

  const body = Array.from({ length: LOOP_START_LEN }, (_, i) => (START_ROW + i) * COLS + START_COL);

  // Eight places for a group, two across and four down, each nudged by the seed; column 9 between them is always free.
  const sites: number[] = [];
  for (let band = 0; band < 4; band++) {
    for (let side = 0; side < 2; side++) sites.push((3 + 8 * band + draw(4)) * COLS + (side ? 12 : 3) + draw(4));
  }
  // The groups in order: the eight places shuffled, over and over, never the same place twice running.
  const order: number[] = [];
  while (order.length < GROUPS_DRAWN) {
    const next = shuffled(sites);
    if (next[0] === order[order.length - 1]) next.push(next.shift()!);
    order.push(...next);
  }
  const groups = order.slice(0, GROUPS_DRAWN).map((gold): SnakeLoopGroup => {
    const count = LOOP_GROUP_MIN + draw(LOOP_GROUP_MAX - LOOP_GROUP_MIN + 1);
    const round = [-COLS - 1, -COLS, -COLS + 1, -1, 1, COLS - 1, COLS, COLS + 1].map((d) => gold + d);
    return { gold, stars: shuffled(round).slice(0, count).sort((a, b) => a - b) };
  });

  // Wormholes: none on Easy, Normal's one pair always in the same place, seeded pairs on Hard and Expert.
  const warps: number[] = [];
  if (level === "normal") for (const [row, col] of LOOP_NORMAL_WARPS) warps.push(row * COLS + col);
  else {
    for (let mouth = 0; mouth < 2 * lv.warps; mouth++) {
      // A pair's first mouth is in the top half and its second in the bottom half, all well apart where there is room.
      const from = mouth % 2 ? 19 : 2;
      for (let apart = 4; apart >= 1; apart--) {
        const open: number[] = [];
        for (let row = from; row < from + 13; row++) for (let col = 2; col < COLS - 2; col++) {
          const cell = row * COLS + col;
          if (!sites.some((q) => near(q, cell, 2)) && !body.some((b) => near(b, cell, 2)) && !warps.some((m) => near(m, cell, apart))) open.push(cell);
        }
        if (open.length === 0) continue;
        warps.push(open[draw(open.length)]!);
        break;
      }
    }
  }

  // Rocks: single squares off the border, never touching each other, clear of the groups, the mouths and the way out.
  const clear = new Set<number>(body.flatMap((cell) => [cell - 1, cell, cell + 1]));
  for (let i = 0; i <= START_CLEAR; i++) clear.add((START_ROW - i) * COLS + START_COL);
  for (const mouth of warps) {
    for (let dir = 0; dir < 4; dir++) for (let n = 0; n <= WARP_CLEAR; n++) clear.add(mouth + n * (LOOP_DY[dir]! * COLS + LOOP_DX[dir]!));
  }
  const rockCells: number[] = [];
  const rock = (): number => {
    for (let attempt = 0; attempt < 400; attempt++) {
      const cell = (1 + draw(ROWS - 2)) * COLS + 1 + draw(COLS - 2);
      if (clear.has(cell) || sites.some((s) => near(s, cell, lv.access)) || rockCells.some((r) => near(r, cell, 1))) continue;
      rockCells.push(cell);
      return cell;
    }
    return -1;
  };
  const rocks: number[] = [];
  for (let i = 0; i < lv.rocksAtStart; i++) {
    const cell = rock();
    if (cell >= 0) rocks.push(cell);
  }
  const slots: SnakeRockSlot[] = [];
  for (let i = 0; lv.rocksAtStart + i < lv.rockMax; i++) {
    const tick = (lv.rockFrom + i * lv.rockEvery) * TICKS_PER_SECOND + draw(TICKS_PER_SECOND);
    if (tick >= SNAKE_RUN_TICKS) break;
    const cell = rock();
    if (cell >= 0) slots.push({ cell, tick });
  }
  if (lv.shower > 0) {
    const tick = LOOP_SHOWER_FROM * TICKS_PER_SECOND + draw((LOOP_SHOWER_TO - LOOP_SHOWER_FROM) * TICKS_PER_SECOND + 1);
    for (let i = 0; i < lv.shower; i++) {
      const cell = rock();
      if (cell >= 0) slots.push({ cell, tick });
    }
  }
  slots.sort((a, b) => a.tick - b.tick || a.cell - b.cell);

  // Single stars: off the border, never on a rock's square, a mouth or a group's nine squares.
  const taken = new Set([...rockCells, ...warps]);
  const queue: number[] = [];
  for (let attempt = 0; attempt < 4000 && queue.length < SINGLES_DRAWN; attempt++) {
    const cell = (1 + draw(ROWS - 2)) * COLS + 1 + draw(COLS - 2);
    if (taken.has(cell) || sites.some((s) => near(s, cell, 1))) continue;
    queue.push(cell);
  }

  const base: SnakeLoopsState = bandInit({
    cols: SNAKE_V9_COLS,
    rows: SNAKE_V9_ROWS,
    tick: 0,
    rng,
    body,
    dir: 0,
    nextDir: 0,
    eaten: 0,
    queue,
    cursor: 0,
    pellet: -1,
    sinceMove: 0,
    dead: false,
    endedTick: 0,
    wrap: 1,
    warps,
    warpsUsed: 0,
    lastWarp: -1,
    goldsEaten: 0,
    rocks,
    rockSlots: slots,
    rockSlot: 0,
    rockHit: 0,
    grace: lv.recoveries,
    graceUsed: 0,
    lp: {
      level,
      trail: LOOP_START_LEN - 1,
      safe: 0,
      grow: 0,
      turns: [],
      singles: [],
      group: [],
      gold: -1,
      groups,
      enclosed: 0,
      captures: 0,
      empties: 0,
      wraps: 0,
      done: 0,
      mark: null,
      bright,
    },
  });
  return replenish(base);
}

/** Tops the board up: single stars to LOOP_SINGLES, and the next group once the last one is all gone. */
function replenish(state: SnakeLoopsState): SnakeLoopsState {
  const lp = state.lp;
  const wantGroup = lp.gold < 0 && lp.group.length === 0 && lp.groups.length > 0;
  if (lp.singles.length >= LOOP_SINGLES && !wantGroup) return state;
  const onTail = new Set(state.body);
  let { group, gold, groups } = lp;
  if (wantGroup) {
    // The first of the groups to come whose nine squares are clear of the tail; none clear: wait a move.
    const at = groups.findIndex((g) => !onTailNear(state.body, g.gold));
    if (at >= 0) {
      const next = groups[at]!;
      group = next.stars;
      gold = next.gold;
      groups = groups.filter((_, i) => i !== at);
    }
  }
  const singles = [...lp.singles];
  let cursor = state.cursor;
  for (let guard = 0; singles.length < LOOP_SINGLES && guard < state.queue.length; guard++) {
    const cell = state.queue[cursor % state.queue.length]!;
    cursor += 1;
    if (!onTail.has(cell) && !singles.includes(cell)) singles.push(cell);
  }
  return { ...state, cursor, pellet: singles[0] ?? -1, lp: { ...lp, singles, group, gold, groups } };
}

const onTailNear = (body: readonly number[], gold: number) => body.some((cell) => near(cell, gold, 1));

/* ================================ One tick ============================== */

export function snakeLoopsOver(state: SnakeState): boolean {
  return state.dead || state.tick >= SNAKE_RUN_TICKS || Boolean(state.lp?.done);
}

/** The turns kept after choosing `wanted`: never a reversal; the opposite of the last chosen turn replaces it. */
export function snakeLoopTurns(dir: number, turns: readonly number[], wanted: number): number[] {
  const last = turns[turns.length - 1] ?? dir;
  if (wanted === last) return [...turns];
  if (turns.length > 0 && (snakeReversal(last, wanted) || turns.length >= LOOP_TURN_BUFFER)) {
    const before = turns[turns.length - 2] ?? dir;
    if (snakeReversal(before, wanted)) return [...turns];
    return wanted === before ? turns.slice(0, -1) : [...turns.slice(0, -1), wanted];
  }
  return snakeReversal(last, wanted) ? [...turns] : [...turns, wanted];
}

function stepLoops(s: SnakeState, input: ArcadeInputEvent | null): SnakeState {
  if (!isSnakeLoops(s) || snakeLoopsOver(s)) return s;
  const tick = s.tick + 1;
  let state: SnakeLoopsState = { ...s, tick, acted: s.acted || input ? 1 : 0 };
  if (input && input.k === SNAKE_INPUT_TURN) {
    const turns = snakeLoopTurns(s.dir, s.lp.turns, clampInt(input.a, 0, 3));
    state = { ...state, nextDir: turns[0] ?? s.dir, lp: { ...s.lp, turns } };
  }
  const held = s.stunTo !== undefined && s.tick < s.stunTo;
  if (held) state = { ...state, sinceMove: 0 };
  else {
    const sinceMove = s.sinceMove + 1;
    state = sinceMove < snakeLoopStepTicks(s) ? { ...state, sinceMove } : move({ ...state, sinceMove: 0 });
  }
  if (!state.dead) state = land(state, held);
  if (state.dead || state.lp.done || tick >= SNAKE_RUN_TICKS) return { ...state, endedTick: tick };
  return state;
}

/** Rocks whose tick has come. Only the head can be hit, and not while a recovery holds it still. */
function land(state: SnakeLoopsState, held: boolean): SnakeLoopsState {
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

/** A crash: 0 the tail, 1 a rock ahead, 2 a rock on the head. A recovery keeps the score and shortens the tail. */
function crash(state: SnakeLoopsState, rockHit: 0 | 1 | 2, facing: number = state.dir): SnakeLoopsState {
  const mark: SnakeLoopMark = { kind: "crash", tick: state.tick, cells: [state.body[0]!], stars: [], golds: [], extra: 0 };
  if ((state.grace ?? 0) <= 0) return { ...state, dead: true, rockHit, lp: { ...state.lp, mark } };
  const keep = Math.min(state.body.length, Math.max(LOOP_RECOVERY_MIN, Math.ceil((state.body.length * LOOP_RECOVERY_KEEP_PCT) / 100)));
  // The square ahead was never entered: the comet faces the way it was going, and the turn that hit is dropped.
  return {
    ...state,
    dir: facing,
    nextDir: facing,
    body: state.body.slice(0, keep),
    grace: (state.grace ?? 0) - 1,
    graceUsed: (state.graceUsed ?? 0) + 1,
    stunTo: state.tick + LOOP_HOLD_TICKS,
    sinceMove: 0,
    lp: { ...state.lp, turns: [], safe: LOOP_RECOVERY_SAFE_STEPS, grow: 0, trail: Math.min(state.lp.trail, keep - 1), mark },
  };
}

/** One move, in the order the file's header gives. */
function move(s: SnakeLoopsState): SnakeLoopsState {
  const dir = s.lp.turns[0] ?? s.dir;
  const turns = s.lp.turns.slice(1);
  const old = s.body;
  const { cell: target, jump } = snakeLoopAhead(s, dir);
  const turned: SnakeLoopsState = { ...s, dir, nextDir: turns[0] ?? dir, lp: { ...s.lp, turns } };
  if ((s.rocks ?? []).includes(target)) return crash(turned, 1, s.dir);

  const single = s.lp.singles.includes(target);
  const grouped = s.lp.group.includes(target);
  const gold = s.lp.gold === target;
  const owed = s.lp.grow + (single || grouped || gold ? LOOP_GROWTH : 0);

  // What is on the square before the tail moves up.
  const bright = jump ? 0 : snakeLoopBright(s);
  let closes = -1;
  let older = false;
  for (let i = 1; i < old.length; i++) {
    if (old[i] !== target) continue;
    if (i <= bright) { if (closes < 0) closes = i; }
    else if (i < old.length - 1 || owed > 0) older = true;
  }
  if (older && s.lp.safe <= 0) return crash(turned, 0, s.dir);

  let body = [target, ...old];
  let grow = owed;
  let eaten = s.eaten + (single || grouped ? 1 : 0);
  let goldsEaten = (s.goldsEaten ?? 0) + (gold ? 1 : 0);
  const lp: SnakeLoopState = {
    ...turned.lp,
    trail: s.lp.trail + 1,
    safe: Math.max(0, s.lp.safe - 1),
    ...(single ? { singles: s.lp.singles.filter((c) => c !== target) } : {}),
    ...(grouped ? { group: s.lp.group.filter((c) => c !== target) } : {}),
    ...(gold ? { gold: -1 } : {}),
  };

  let captured = false;
  // An older piece on the same square (crossed under protection) never closes a loop.
  if (closes > 0 && !older) {
    const loop = old.slice(0, closes + 1);
    const inside = snakeLoopInside(loop);
    const stars = [...lp.singles, ...lp.group].filter((c) => inside[c]);
    const golds = lp.gold >= 0 && inside[lp.gold] ? [lp.gold] : [];
    const n = stars.length + golds.length;
    if (n > 0) {
      captured = true;
      eaten += stars.length;
      goldsEaten += golds.length;
      grow += n * LOOP_GROWTH;
      const extra = Math.min(LOOP_ENCLOSE_POINTS, lp.enclosed + n) - Math.min(LOOP_ENCLOSE_POINTS, lp.enclosed);
      lp.singles = lp.singles.filter((c) => !inside[c]);
      lp.group = lp.group.filter((c) => !inside[c]);
      if (golds.length > 0) lp.gold = -1;
      lp.enclosed += n;
      lp.captures += 1;
      lp.mark = { kind: "capture", tick: s.tick, cells: loop, stars, golds, extra };
      // The head stands on the crossing square; the loop is gone and the older tail follows on from it.
      body = [target, ...old.slice(closes + 1)];
    } else {
      lp.empties += 1;
      lp.safe = Math.max(lp.safe, LOOP_EMPTY_SAFE_STEPS);
      lp.mark = { kind: "empty", tick: s.tick, cells: loop, stars: [], golds: [], extra: 0 };
    }
    lp.trail = 0;
  }
  if (!captured) {
    if (grow > 0) grow -= 1;
    else body.pop();
  }
  if (jump) {
    lp.trail = 0;
    lp.mark = { kind: jump === 2 ? "warp" : "wrap", tick: s.tick, cells: [old[0]!, target], stars: [], golds: [], extra: 0 };
    if (jump === 1) lp.wraps += 1;
  }
  lp.grow = grow;
  lp.done = eaten >= LOOP_STARS_FULL && goldsEaten >= LOOP_GOLDS_FULL && lp.enclosed >= LOOP_ENCLOSE_POINTS ? 1 : 0;
  return replenish({
    ...turned,
    body,
    eaten,
    goldsEaten,
    ...(jump === 2 ? { warpsUsed: (s.warpsUsed ?? 0) + 1, lastWarp: s.tick } : {}),
    lp,
  });
}

/* ================================ Scoring =============================== */

export const SNAKE_LOOPS_STD_SPEC: StdSpec = {
  field: "snakeRev",
  rev: SNAKE_REV_LOOPS,
  parts: [
    { key: "core", label: "Stars", max: LOOP_STAR_POINTS, of: LOOP_STARS_FULL, item: "star" },
    { key: "gold", label: "Gold stars", max: LOOP_GOLD_POINTS, of: LOOP_GOLDS_FULL, item: "gold star" },
    { key: "enclose", label: "Enclosed stars", max: LOOP_ENCLOSE_POINTS, of: LOOP_ENCLOSE_POINTS, item: "star inside a loop", items: "stars inside loops", how: "1 more point for each star you circle" },
  ],
};
export const SNAKE_V18_BAND_CURVE = bandCurve([0, LOOP_STARS_FULL], [0, LOOP_STAR_POINTS]);

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function snakeLoopsParts(state: SnakeState): StdPart[] | null {
  if (!isSnakeLoops(state)) return null;
  const spec = SNAKE_LOOPS_STD_SPEC;
  const golds = state.goldsEaten ?? 0;
  const { enclosed, captures } = state.lp;
  return [
    stdPart(spec, "core", stdLine(LOOP_STAR_POINTS, state.eaten, LOOP_STARS_FULL), count(state.eaten, "star", "stars")),
    stdPart(spec, "gold", stdLine(LOOP_GOLD_POINTS, golds, LOOP_GOLDS_FULL), count(golds, "gold star", "gold stars")),
    stdPart(spec, "enclose", Math.min(LOOP_ENCLOSE_POINTS, enclosed), `${enclosed} in ${count(captures, "loop", "loops")}`),
  ];
}

export function snakeLoopsScore(state: SnakeState): number {
  return stdScore(snakeLoopsParts(state) ?? [], Boolean(state.acted));
}

/** What the checkpoint checksum folds for this stamp (after everything the older stamps fold). */
export function snakeLoopsFold(state: SnakeLoopsState): number[] {
  const lp = state.lp;
  return [
    SNAKE_REV_LOOPS, lp.trail, lp.safe, lp.grow, lp.enclosed, lp.captures, lp.empties, lp.wraps, lp.done, lp.gold, lp.groups.length,
    state.goldsEaten ?? 0, state.warpsUsed ?? 0, state.rockSlot ?? 0, state.grace ?? 0, state.stunTo ?? 0,
    lp.turns.length, ...lp.turns, ...lp.singles, ...lp.group, ...state.body,
  ];
}

/* ================================= Games ================================ */

type SnakeArcadeGame = ArcadeGame<SnakeState, ArcadeInputEvent | null>;
const games = new Map<string, SnakeArcadeGame>();

/** snakeRev 18 at a level (Normal when none). `bright` is for the tuning script only: every dealt round uses LOOP_BRIGHT. */
export function snakeLoopsFor(level?: Level | null, bright: number = LOOP_BRIGHT): SnakeArcadeGame {
  const lv: Level = level ?? "normal";
  const key = `${lv}:${bright}`;
  let game = games.get(key);
  if (!game) {
    game = {
      key: "snake",
      runTicks: SNAKE_RUN_TICKS,
      init: (seed) => initLoops(seed, lv, bright),
      step: stepLoops,
      isOver: snakeLoopsOver,
      score: snakeLoopsScore,
      draw: (ctx, state, size) => snakeGame.draw(ctx, state, size),
      inputRanges: SNAKE_INPUT_RANGES,
    };
    games.set(key, game);
  }
  return game;
}

export const SNAKE_LOOP_CELLS = CELLS;
