/**
 * Past Lives (27 Dec 2026; docs/arcade-standard/pastlives.md): a 75-second run on the arcade engine, born on the arcade
 * scoring standard (`pastRev` 1). `pastRev` 2 (30 Dec 2026) is the same game with a kinder hand: he rounds a wall's corner he only
 * clips, a feather-light brush with a ghost is a near miss, and nothing else moves. A round keeps the stamp it was dealt with.
 *
 * You drag the Captain round a deck seen from above (390 × 780 world px) and pick up every power cell of this life. The last
 * cell ends the life: the next life's cells light up, and every life you have lived starts again from its first step beside
 * you, run for run as you ran it. Touch one and it costs a shield and burns that ghost out for good; no shields left ends the
 * run. Pick up the last life's last cell and you have finished.
 *
 * You build your own trouble: a quick, tidy life leaves a short ghost, a life with doubling back leaves a long one, and where
 * a life ends is where the next one starts. The next life's cells are shown unlit, so the order you take this life's cells in
 * is a plan for two lives at once.
 *
 * The control: a relative drag. The input is the target in whole world px (kind 7); the Captain runs toward it at his capped
 * speed and slides along walls. Everything is whole numbers in 1/256 px; the plan (walls and every life's cells) comes from
 * the seed and the level alone, so a room's players have the same deck, and only their own runs differ.
 */
import type { Level } from "@/lib/levels/levels";
import { ARCADE_INPUT_DRAG, clampInt, inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdLine, stdPart, stdScore, stdSpeedInt, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";
import { isqrt } from "./trig";
import { PAST_LEVELS, PAST_LEVELS_V3, type PastLevel } from "./pastlivesLevels";

export { PAST_LEVELS, PAST_LEVELS_V3, type PastLevel } from "./pastlivesLevels";

/** The stamp dealt today, and the two before it: rounds dealt on them replay and score exactly as they did. */
export const PAST_REV = 3;
export const PAST_REV_CORNERS = 2;
export const PAST_REV_FIRST = 1;
export type PastRev = typeof PAST_REV | typeof PAST_REV_CORNERS | typeof PAST_REV_FIRST;
/** A stored stamp this app can play, or null. */
export const pastRevOf = (v: unknown): PastRev | null => (v === PAST_REV || v === PAST_REV_CORNERS || v === PAST_REV_FIRST ? v : null);

export const PAST_W = 390;
export const PAST_H = 780;
export const PAST_RUN_TICKS = 75 * 60;

/** Where the Captain's middle may stand, px. */
export const PAST_LEFT = 16;
export const PAST_RIGHT = PAST_W - 16;
export const PAST_TOP = 40;
export const PAST_BOTTOM = PAST_H - 16;
export const PAST_START_X = 195;
export const PAST_START_Y = 420;

/** Body radius, px: the Captain's and every ghost's. Two bodies touch at twice this. */
export const PAST_BODY = 15;
/** pastRev 2: how much of a body is hurt, px. Two bodies must overlap by 4 px before it is a touch; less is a near miss. */
export const PAST_HURT = 13;
/** pastRev 2: a ghost that comes this near (middle to middle, px) and passes without a touch is a near miss. */
export const PAST_NEAR_MISS = 40;
/** pastRev 2: held on a wall's face this near to its corner, px, he slips round it; and how far past the face the drag must reach. */
export const PAST_CORNER = 16;
export const PAST_CORNER_PULL = 12;
/** A cell's radius, px: it is picked up when the body touches it. */
export const PAST_CELL = 12;
/** Ticks of cover: as a life starts, and after a ghost's touch. */
export const PAST_COVER_LIFE = 24;
export const PAST_COVER_HIT = 50;

export const PAST_INPUT_TARGET = ARCADE_INPUT_DRAG;

const U = 256;
/** How near two middles are when they touch, px. */
export const pastTouch = (rev: PastRev): number => 2 * (rev === PAST_REV_FIRST ? PAST_BODY : PAST_HURT);
const TAKE2 = ((PAST_BODY + PAST_CELL) * U) ** 2;

export interface PastWall {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface PastPlan {
  walls: readonly PastWall[];
  /** Every life's cells, whole px. */
  lives: readonly (readonly { x: number; y: number }[])[];
  total: number;
}

/** A life already lived: its run as [x, y, x, y, …] in 1/256 px, one pair a tick. */
export interface PastGhost {
  path: readonly number[];
  /** The tick it was burnt out by a touch (0: still running). */
  burnt: number;
}

/** A moment the drawing and the sounds show; the sim never reads one back. */
export interface PastMoment {
  t: number;
  k: "cell" | "life" | "touch" | "near" | "win" | "out";
  x: number;
  y: number;
  /** A cell: how many of this life's are now taken. A life: the new life. A touch, a near miss (pastRev 2) or the end: which ghost. */
  n: number;
}

export interface PastState {
  rev: PastRev;
  level: Level;
  plan: PastPlan;
  tick: number;
  x: number;
  y: number;
  /** The target, whole px. */
  tx: number;
  ty: number;
  life: number;
  /** Ticks into this life. */
  lt: number;
  /** This life's cells taken, a bit each. */
  got: number;
  count: number;
  shields: number;
  cover: number;
  path: readonly number[];
  ghosts: readonly PastGhost[];
  /** 0 running, 1 every cell taken, 2 out of shields, 3 the clock. */
  ended: 0 | 1 | 2 | 3;
  endTick: number;
  /** The ghost that ended it (−1: none). */
  by: number;
  acted: 0 | 1;
  moments: readonly PastMoment[];
}

export function pastLevelOf(level?: Level | null): Level {
  return level && level in PAST_LEVELS ? level : "normal";
}
/** A level's settings on a stamp. */
export const pastLevelAt = (level: Level, rev: PastRev): PastLevel => (rev === PAST_REV ? PAST_LEVELS_V3 : PAST_LEVELS)[level];

/* ================================ The deal ================================ */

const inWall = (walls: readonly PastWall[], x: number, y: number, m: number) => walls.some((w) => x > w.x - m && x < w.x + w.w + m && y > w.y - m && y < w.y + w.h + m);

export function pastPlan(seed: number, level: Level, rev: PastRev = PAST_REV_FIRST): PastPlan {
  const o = pastLevelAt(level, rev);
  let s = seed | 0;
  const r = (n: number): number => {
    const d = rngBelow(s, n);
    s = d.state;
    return d.value;
  };
  const walls: PastWall[] = [];
  for (let g = 0; walls.length < o.walls && g < 400; g++) {
    const upright = r(2) === 0;
    const w = upright ? 22 : 90 + r(50);
    const h = upright ? 90 + r(60) : 22;
    const x = 50 + r(290 - w);
    const y = 130 + r(520 - h);
    // A Captain and a ghost fit side by side in every gap, and nobody starts in a wall.
    if (inWall([{ x, y, w, h }], PAST_START_X, PAST_START_Y, 34)) continue;
    if (walls.every((q) => x > q.x + q.w + 64 || q.x > x + w + 64 || y > q.y + q.h + 64 || q.y > y + h + 64)) walls.push({ x, y, w, h });
  }
  const lives = o.lives.map((count, life) => {
    const cells: { x: number; y: number }[] = [];
    for (let g = 0; cells.length < count && g < 4000; g++) {
      const x = 36 + r(PAST_W - 72 + 1);
      const y = 76 + r(PAST_H - 76 - 52 + 1);
      if (inWall(walls, x, y, 30)) continue;
      if (life === 0 && (x - PAST_START_X) ** 2 + (y - PAST_START_Y) ** 2 < 70 * 70) continue;
      const apart = Math.max(52, 124 - (g >> 4));
      if (cells.every((q) => (q.x - x) ** 2 + (q.y - y) ** 2 > apart * apart)) cells.push({ x, y });
    }
    return cells;
  });
  return { walls, lives, total: lives.reduce((n, l) => n + l.length, 0) };
}

export function pastInit(seed: number, level: Level = "normal", rev: PastRev = PAST_REV_FIRST): PastState {
  return {
    rev, level, plan: pastPlan(seed, level, rev), tick: 0, x: PAST_START_X * U, y: PAST_START_Y * U, tx: PAST_START_X, ty: PAST_START_Y, life: 0, lt: 0, got: 0, count: 0,
    shields: pastLevelAt(level, rev).shields, cover: PAST_COVER_LIFE, path: [], ghosts: [], ended: 0, endTick: 0, by: -1, acted: 0, moments: [],
  };
}

export function pastClampTarget(x: number, y: number): { x: number; y: number } {
  return { x: clampInt(x, PAST_LEFT, PAST_RIGHT), y: clampInt(y, PAST_TOP, PAST_BOTTOM) };
}

/* ================================ Running ================================ */

/**
 * pastRev 2: standing against a wall's face with the drag well past it, and a corner of the face close by: the side of the wall he
 * slips round to (its distance along the face, 1/256 px, signed), or 0. `along` is his place on the face from its low end,
 * `long` the face, `to` the drag's place on it and `pull` how far past the face the drag is. A drag off either end needs no help,
 * and one that wants to go further along the face than into it is only sliding.
 */
function cornerSlip(along: number, long: number, to: number, pull: number): number {
  if (to < 0 || to > long || pull < PAST_CORNER_PULL * U) return 0;
  const low = along <= PAST_CORNER * U && pull > to;
  const high = long - along <= PAST_CORNER * U && pull > long - to;
  if (low && (!high || along <= long - along)) return -along;
  return high ? long - along : 0;
}

/** One tick's run toward (tx, ty) px at `speed`, sliding along the walls; on pastRev 2 a corner he only clips is rounded. */
export function pastMove(walls: readonly PastWall[], x: number, y: number, tx: number, ty: number, speed: number, rev: PastRev = PAST_REV_FIRST): { x: number; y: number } {
  const dx = tx * U - x;
  const dy = ty * U - y;
  const d = isqrt(dx * dx + dy * dy);
  let nx = x;
  let ny = y;
  if (d > 0) {
    const m = d < speed ? d : speed;
    nx += Math.trunc((dx * m) / d);
    ny += Math.trunc((dy * m) / d);
  }
  for (const w of walls) {
    const l = (w.x - PAST_BODY) * U;
    const r = (w.x + w.w + PAST_BODY) * U;
    const t = (w.y - PAST_BODY) * U;
    const b = (w.y + w.h + PAST_BODY) * U;
    if (nx <= l || nx >= r || ny <= t || ny >= b) continue;
    const k = Math.min(nx - l, r - nx, ny - t, b - ny);
    if (k === nx - l) nx = l;
    else if (k === r - nx) nx = r;
    else if (k === ny - t) ny = t;
    else ny = b;
    if (rev === PAST_REV_FIRST) continue;
    if ((ny === t || ny === b) && y === ny) {
      const slip = cornerSlip(x - l, r - l, tx * U - l, ny === t ? ty * U - t : b - ty * U);
      if (slip) nx = x + clampInt(slip, -speed, speed);
    } else if ((nx === l || nx === r) && x === nx) {
      const slip = cornerSlip(y - t, b - t, ty * U - t, nx === l ? tx * U - l : r - tx * U);
      if (slip) ny = y + clampInt(slip, -speed, speed);
    }
  }
  return { x: clampInt(nx, PAST_LEFT * U, PAST_RIGHT * U), y: clampInt(ny, PAST_TOP * U, PAST_BOTTOM * U) };
}

/** Which step of its run a ghost is on `lt` ticks into the life, or −1 once it has left the deck. */
export function pastGhostStep(ghost: PastGhost, lt: number, back: boolean): number {
  const n = ghost.path.length >> 1;
  if (lt < 1 || n === 0) return -1;
  if (!back) return lt <= n ? lt - 1 : -1;
  const k = (lt - 1) % (2 * n);
  return k < n ? k : 2 * n - 1 - k;
}

/** Where a ghost is `lt` ticks into the life (1/256 px), or null when it is burnt out or gone. */
export function pastGhostAt(ghost: PastGhost, lt: number, back: boolean): { x: number; y: number } | null {
  if (ghost.burnt) return null;
  const i = pastGhostStep(ghost, lt, back);
  return i < 0 ? null : { x: ghost.path[2 * i]!, y: ghost.path[2 * i + 1]! };
}

/** How many of a life's cells are left when the next life's first cell is ringed. */
export const PAST_RING_AT = 2;
/**
 * Display only: which of the next life's cells wears the hollow ring, or −1. It is the one nearest the Captain at the moment
 * this life was down to its last two cells, read back from his own path, so it stays put while he chooses where to end.
 */
export function pastRingCell(s: PastState): number {
  const next = s.plan.lives[s.life + 1];
  if (!next || s.ended) return -1;
  const cells = s.plan.lives[s.life]!;
  let got = 0;
  let left = cells.length;
  for (let i = 0; i < s.path.length; i += 2) {
    const x = s.path[i]!;
    const y = s.path[i + 1]!;
    for (let k = 0; k < cells.length; k++) {
      if (got & (1 << k) || (cells[k]!.x * U - x) ** 2 + (cells[k]!.y * U - y) ** 2 > TAKE2) continue;
      got |= 1 << k;
      left--;
    }
    if (left > PAST_RING_AT) continue;
    let best = 0;
    const far = (k: number) => (next[k]!.x * U - x) ** 2 + (next[k]!.y * U - y) ** 2;
    for (let k = 1; k < next.length; k++) if (far(k) < far(best)) best = k;
    return best;
  }
  return -1;
}

/** How far ahead a crossing is called (every level), ticks, and how near counts, px. */
export const PAST_CROSS_AHEAD = 30;
export const PAST_CROSS_NEAR = 2 * PAST_BODY + 12;
/** Where and when a ghost and the Captain meet if he runs on as he is: `hit` when it would cost a shield, else it only passes close. */
export interface PastMeeting {
  /** Ticks from now. */
  in: number;
  /** Half way between them then, 1/256 px. */
  x: number;
  y: number;
  hit: boolean;
}
/** Display only: the meeting coming within PAST_CROSS_AHEAD, or null. A touch while he is still covered is not one. */
export function pastMeeting(s: PastState, g: PastGhost): PastMeeting | null {
  const o = pastLevelAt(s.level, s.rev);
  const touch2 = (pastTouch(s.rev) * U) ** 2;
  let { x, y } = s;
  let near: PastMeeting | null = null;
  for (let k = 1; k <= PAST_CROSS_AHEAD; k++) {
    ({ x, y } = pastMove(s.plan.walls, x, y, s.tx, s.ty, o.speed, s.rev));
    const p = pastGhostAt(g, s.lt + k, o.back);
    if (!p || k < s.cover) continue;
    const d2 = (p.x - x) ** 2 + (p.y - y) ** 2;
    const at = { in: k, x: (p.x + x) >> 1, y: (p.y + y) >> 1 };
    if (d2 < touch2) return { ...at, hit: true };
    if (!near && d2 < (PAST_CROSS_NEAR * U) ** 2) near = { ...at, hit: false };
  }
  return near;
}
/** Display only: ticks until ghost `g` and the Captain come close if he runs on as he is, or 0 when they don't within PAST_CROSS_AHEAD. */
export function pastCrossing(s: PastState, g: PastGhost): number {
  const o = pastLevelAt(s.level, s.rev);
  let { x, y } = s;
  for (let k = 1; k <= PAST_CROSS_AHEAD; k++) {
    ({ x, y } = pastMove(s.plan.walls, x, y, s.tx, s.ty, o.speed, s.rev));
    const p = pastGhostAt(g, s.lt + k, o.back);
    if (p && (p.x - x) ** 2 + (p.y - y) ** 2 < (PAST_CROSS_NEAR * U) ** 2) return k;
  }
  return 0;
}

/** Did this ghost come closest to him one tick ago, near enough to feel and without a touch? */
function nearMiss(s: PastState, g: PastGhost, back: boolean, touch2: number): boolean {
  if (s.lt < 3) return false;
  const far = (ago: number): number => {
    const p = pastGhostAt(g, s.lt - ago, back);
    const i = 2 * (s.lt - ago - 1);
    return p ? (p.x - s.path[i]!) ** 2 + (p.y - s.path[i + 1]!) ** 2 : Infinity;
  };
  const d = far(1);
  return d >= touch2 && d < (PAST_NEAR_MISS * U) ** 2 && far(0) > d && far(2) >= d && far(2) < Infinity;
}

/** The drawing's moments are kept this long. */
const MOMENT_TICKS = 120;

export function pastStep(state: PastState, input: ArcadeInputEvent | null): PastState {
  if (state.ended) return state;
  const o = pastLevelAt(state.level, state.rev);
  const s: PastState = { ...state, tick: state.tick + 1, lt: state.lt + 1 };
  const moments = state.moments.length && state.moments[0]!.t < s.tick - MOMENT_TICKS ? state.moments.slice(1) : state.moments;
  let added: PastMoment[] | null = null;
  const say = (k: PastMoment["k"], n: number, x = s.x, y = s.y) => (added ??= moments.slice()).push({ t: s.tick, k, x, y, n });
  if (input && input.k === PAST_INPUT_TARGET) {
    const t = pastClampTarget(input.a, input.b);
    s.tx = t.x;
    s.ty = t.y;
    s.acted = 1;
  }
  const at = pastMove(state.plan.walls, s.x, s.y, s.tx, s.ty, o.speed, s.rev);
  s.x = at.x;
  s.y = at.y;
  const path = state.path.slice();
  path.push(at.x, at.y);
  s.path = path;
  if (s.cover) s.cover--;

  const cells = state.plan.lives[s.life]!;
  for (let i = 0; i < cells.length; i++) {
    if (s.got & (1 << i)) continue;
    const c = cells[i]!;
    if ((c.x * U - s.x) ** 2 + (c.y * U - s.y) ** 2 > TAKE2) continue;
    s.got |= 1 << i;
    s.count++;
    let n = 0;
    for (let b = 0; b < cells.length; b++) if (s.got & (1 << b)) n++;
    say("cell", n, c.x * U, c.y * U);
  }

  if (!s.cover) {
    const touch2 = (pastTouch(s.rev) * U) ** 2;
    if (s.rev !== PAST_REV_FIRST)
      for (let i = 0; i < s.ghosts.length; i++) if (nearMiss(s, s.ghosts[i]!, o.back, touch2)) say("near", i);
    for (let i = 0; i < s.ghosts.length; i++) {
      const p = pastGhostAt(s.ghosts[i]!, s.lt, o.back);
      if (!p || (p.x - s.x) ** 2 + (p.y - s.y) ** 2 >= touch2) continue;
      s.ghosts = s.ghosts.map((g, j) => (j === i ? { ...g, burnt: s.tick } : g));
      s.shields--;
      s.cover = PAST_COVER_HIT;
      say("touch", i);
      if (s.shields <= 0) {
        s.ended = 2;
        s.endTick = s.tick;
        s.by = i;
        say("out", i);
      }
      break;
    }
  }

  if (!s.ended && s.got === (1 << cells.length) - 1) {
    if (s.life === state.plan.lives.length - 1) {
      s.ended = 1;
      s.endTick = s.tick;
      say("win", s.life);
    } else {
      s.ghosts = [...s.ghosts, { path: s.path, burnt: 0 }];
      s.path = [];
      s.life++;
      s.lt = 0;
      s.got = 0;
      s.cover = Math.max(s.cover, PAST_COVER_LIFE);
      say("life", s.life);
    }
  }
  if (!s.ended && s.tick >= PAST_RUN_TICKS) {
    s.ended = 3;
    s.endTick = s.tick;
  }
  s.moments = added ?? moments;
  return s;
}

/* ================================ Scoring ================================ */

export const PAST_CELLS_MAX = 150;
export const PAST_SHIELDS_MAX = 20;
export const PAST_SPEED_MAX = 30;

/** pastRev 1 and 2. */
export const PAST_STD_SPEC: StdSpec = {
  field: "pastRev",
  rev: PAST_REV_CORNERS,
  parts: [
    { key: "core", label: "Cells", max: PAST_CELLS_MAX, how: "an even share for every power cell of every life" },
    { key: "shields", label: "Shields", max: PAST_SHIELDS_MAX, how: "an even share for every shield you still have when you finish the last life" },
    { key: "speed", label: "Speed", max: PAST_SPEED_MAX, how: `finish the last life in ${PAST_LEVELS.normal.fullAt / 60} s for all of it, less the longer you take` },
  ],
};

/** pastRev 3: a life lived to the end is most of the score, and how well you lived it the rest. */
export const PAST3_CELLS_MAX = 110;
export const PAST3_SHIELDS_MAX = 50;
export const PAST3_SPEED_MAX = 40;
export const PAST_STD_SPEC_V3: StdSpec = {
  field: "pastRev",
  rev: PAST_REV,
  parts: [
    { key: "core", label: "Cells", max: PAST3_CELLS_MAX, how: "an even share for every power cell of every life" },
    { key: "shields", label: "Shields", max: PAST3_SHIELDS_MAX, how: `finish the last life with ${PAST_LEVELS_V3.normal.keep} shields left for all of it, an even share for each below that` },
    { key: "speed", label: "Speed", max: PAST3_SPEED_MAX, how: `finish the last life in ${PAST_LEVELS_V3.normal.fullAt / 60} s for all of it, less the longer you take` },
  ],
};

/** Tenths of a second as "41.3 s". */
export function pastSeconds(ticks: number): string {
  const tenths = Math.floor(ticks / 6);
  return `${Math.floor(tenths / 10)}.${tenths % 10} s`;
}

export function pastStdParts(state: PastState): StdPart[] | null {
  if (!state || !pastRevOf(state.rev)) return null;
  const o = pastLevelAt(state.level, state.rev);
  const done = state.ended === 1;
  if (state.rev === PAST_REV) {
    const spec = PAST_STD_SPEC_V3;
    return [
      stdPart(spec, "core", stdLine(PAST3_CELLS_MAX, state.count, state.plan.total), `${state.count} of ${state.plan.total}`),
      stdPart(spec, "shields", done ? stdLine(PAST3_SHIELDS_MAX, Math.min(state.shields, o.keep!), o.keep!) : 0, done ? `${state.shields} left` : "not finished"),
      stdPart(spec, "speed", done ? stdSpeedInt(PAST3_SPEED_MAX, state.endTick, o.fullAt, o.noneAt!) : 0, done ? pastSeconds(state.endTick) : "not finished"),
    ];
  }
  return [
    stdPart(PAST_STD_SPEC, "core", stdLine(PAST_CELLS_MAX, state.count, state.plan.total), `${state.count} of ${state.plan.total}`),
    stdPart(PAST_STD_SPEC, "shields", done ? stdLine(PAST_SHIELDS_MAX, state.shields, o.shields) : 0, done ? `${state.shields} of ${o.shields}` : "not finished"),
    stdPart(PAST_STD_SPEC, "speed", done ? stdSpeedInt(PAST_SPEED_MAX, state.endTick, o.fullAt, PAST_RUN_TICKS) : 0, done ? pastSeconds(state.endTick) : "not finished"),
  ];
}
export const pastScore = (state: PastState): number => stdScore(pastStdParts(state) ?? [], Boolean(state.acted));
/** The parts' sum before the at-least-1 rule (the live figure). */
export const pastPartsSum = (state: PastState): number => stdSum(pastStdParts(state) ?? []);

/* ============================== Checkpoints and game ============================== */

export const PAST_CHECKPOINT_INTERVAL = 300;
export const PAST_CHECKPOINT_KEYS = ["tick", "count", "ended", "checksum"] as const;
export interface PastCheckpoint {
  tick: number;
  count: number;
  ended: number;
  checksum: number;
}
export function pastChecksum(s: PastState): number {
  return hashInts([s.tick, s.x, s.y, s.tx, s.ty, s.life, s.lt, s.got, s.count, s.shields, s.cover, s.ended, s.acted, s.path.length, ...s.ghosts.flatMap((g) => [g.path.length, g.burnt])]);
}
export const pastCheckpoint = (s: PastState): PastCheckpoint => ({ tick: s.tick, count: s.count, ended: s.ended, checksum: pastChecksum(s) });

export const PAST_INPUT_RANGES = [inputRange(PAST_INPUT_TARGET, [0, PAST_W], [0, PAST_H])] as const;

const games = new Map<string, ArcadeGame<PastState, ArcadeInputEvent | null>>();
/** Past Lives at a level (Normal when absent) on a stamp (the first when absent): what the phone plays and the server replays. */
export function pastGameFor(levelName?: Level | null, rev: PastRev = PAST_REV_FIRST): ArcadeGame<PastState, ArcadeInputEvent | null> {
  const level = pastLevelOf(levelName);
  const key = `${level}:${rev}`;
  let g = games.get(key);
  if (!g) {
    g = { key: "pastlives", runTicks: PAST_RUN_TICKS, init: (seed) => pastInit(seed, level, rev), step: pastStep, isOver: (s) => s.ended !== 0, score: pastScore, draw: () => {}, inputRanges: PAST_INPUT_RANGES };
    games.set(key, g);
  }
  return g;
}
export const pastGame = pastGameFor("normal");
