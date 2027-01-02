/**
 * Bring It Down (bringdownRev 1, Strategy, 27 Dec 2026; docs/arcade-standard/bringdown.md): a city at dusk seen from above.
 * Swipe a tower and it falls the way you swiped. Whatever it hits does not fall: it rocks, and you have a couple of seconds
 * to send it on in any direction before it settles. Its lean circles round as it rocks: swipe the way it is leaning and it
 * reaches further. Keep the chain alive and one charge takes the whole block; let it die and it costs another. Five blocks.
 *
 * The towers of a block stand in two groups too far apart for any plain fall: only one sent with its lean crosses, so a
 * block down on one charge has read the gap in its middle. What each level adds (never only speed): Easy meets the gap in
 * its last two blocks; Normal has it from the second block, with homes to miss; Hard, a fall that sets two towers rocking at
 * once, two branches to keep alive together, and a steel tower that goes only the way it leans; Expert, two steel towers, a
 * lean that has to be caught closer, and a home just beyond a near tower, where the long fall is the wrong one.
 *
 * Deterministic: 60 ticks a second, whole px places on the street plan, integer unit vectors (16384 to 1), the seeded PRNG
 * only when the city is laid out, no floats, no wall clock. The picture, sound and effects read this state and never write
 * to it.
 *
 * bringdownRev 2 (30 Dec 2026) changes only how a swipe is read, never the city, a tower's reach or a score: a swipe made
 * just before its tower is hit waits for the hit; one that would only just miss is turned a little onto the tower it was
 * meant for; one a moment off the lean still counts where only the long fall would do; and a ring that has just run out can
 * still be caught. A state without `rev` is revision 1 and steps exactly as it always did.
 */
import type { Level } from "@/lib/levels/levels";
import { LEVELS } from "@/lib/levels/levels";
import { stdLine, stdPart, stdScore, stdSpeedInt, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";
import { ARCADE_INPUT_DRAG, inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent, type InputRange } from "./engine";
import { ANG_FULL, ANG_QUARTER, iatan2, icos, isin, isqrt, TRIG_ONE } from "./trig";

export const BRINGDOWN_REV = 1;
/** The kinder swipe (30 Dec 2026): what is dealt now. */
export const BRINGDOWN_REV_TOUCH = 2;
export type BringdownRev = 1 | 2;
export function bringdownRevOf(rev: unknown): BringdownRev {
  return rev === BRINGDOWN_REV_TOUCH ? 2 : 1;
}

/* ================================ The city ================================ */

/** The street plan (px); the renderer paints the city on past it. */
export const BD_W = 390;
export const BD_H = 700;
/** The camera is this high over the middle of the plan (px): a roof is drawn out from the middle by CAM / (CAM − height). */
export const BD_CAM = 620;
export const BD_MID_X = 195;
export const BD_MID_Y = 350;
/** 75 s. */
export const BD_RUN_TICKS = 4500;
export const BD_BLOCKS = 5;
/** Half a tower's side; a falling tower meets what its own width and the other's touch, less 2 px. */
export const BD_HALF = 15;
const ACROSS = 2 * BD_HALF - 2;
const PAST = BD_HALF - 2;
/** A tower takes this long to come down. */
export const BD_FALL_TICKS = 40;
/** With its lean a tower reaches this much further (percent). */
export const BD_REACH_PCT = 128;
/** How near the finger must come down to a rocking tower, and to one still standing (px, foot to roof as drawn). */
export const BD_PICK_ROCK = 62;
export const BD_PICK_UP = 40;
/** A swipe is read once it is this long (px). */
export const BD_SWIPE_PX = 24;
/** The last tower of a block comes down by itself. */
export const BD_LAST_TICKS = 66;
/** Between blocks. */
export const BD_WAIT_TICKS = 58;
export const BD_HOME_H = 34;
const HOLD_TICKS = 26;
const REGRAB_TICKS = 8;
const KEEP_POPS = 90;

/* The kinder swipe (rev 2). */
/** A swipe on a tower about to be hit, or about to be free for a charge, waits this long for it (ticks). */
export const BD_KIND_EARLY = 12;
/** A ring that has run out can be caught for this much longer; and for this long by a finger that was already down on it (ticks). */
export const BD_KIND_LATE = 3;
export const BD_KIND_HELD = 12;
/** A swipe this near the lean's moment counts as with it, where only the long fall reaches a tower or the tower is steel (ticks). */
export const BD_KIND_LEAN = 3;
/** A finger resting on a tower is still for this long before its swipe is measured from where it rests (ticks); one on its way, however slowly, keeps the place it began. */
export const BD_KIND_REST = 5;
/** A fall that would meet nothing is turned up to this many degrees onto a tower. */
export const BD_KIND_TURN = 8;

/* ================================= Levels ================================= */

export interface BringdownLevel {
  /** Towers in each of the five blocks. */
  blocks: readonly [number, number, number, number, number];
  /** Ticks a tower rocks before it settles, and the ticks its lean takes to go round once. */
  rock: number;
  turn: number;
  /** The cosine (of 16384) a swipe must reach to count as with the lean. */
  lean: number;
  /** Homes, steel towers, the gap only a lean crosses (0 or 1) and the fork (0 or 1) in each block. */
  homes: readonly [number, number, number, number, number];
  steel: readonly [number, number, number, number, number];
  gaps: readonly [number, number, number, number, number];
  forks: readonly [number, number, number, number, number];
  /** 1: the block's first home stands just beyond a near tower. */
  trap: number;
  charges: number;
  /** Speed is full with every tower down inside this many ticks. */
  par: number;
}

export const BRINGDOWN_LEVELS: Readonly<Record<Level, BringdownLevel>> = {
  // cos 44° = 11786, 42° = 12176, 38° = 12911, 34° = 13583.
  easy: { blocks: [4, 5, 6, 7, 8], rock: 156, turn: 78, lean: 11786, homes: [0, 0, 0, 1, 1], steel: [0, 0, 0, 0, 0], gaps: [0, 0, 0, 1, 1], forks: [0, 0, 0, 0, 0], trap: 0, charges: 3, par: 42 * 60 },
  normal: { blocks: [6, 7, 9, 10, 11], rock: 122, turn: 70, lean: 12176, homes: [0, 1, 1, 1, 1], steel: [0, 0, 0, 0, 0], gaps: [0, 1, 1, 1, 1], forks: [0, 0, 0, 0, 0], trap: 0, charges: 2, par: 48 * 60 },
  hard: { blocks: [7, 9, 10, 12, 12], rock: 108, turn: 64, lean: 12911, homes: [0, 2, 2, 2, 2], steel: [0, 1, 1, 1, 1], gaps: [1, 1, 1, 1, 1], forks: [0, 1, 1, 1, 1], trap: 0, charges: 2, par: 50 * 60 },
  expert: { blocks: [8, 10, 11, 12, 13], rock: 96, turn: 58, lean: 13583, homes: [0, 2, 2, 2, 2], steel: [1, 1, 2, 2, 2], gaps: [1, 1, 1, 1, 1], forks: [0, 1, 1, 1, 1], trap: 1, charges: 2, par: 52 * 60 },
};

export function bringdownLevelOf(level?: Level | null): Level {
  return level && (LEVELS as readonly string[]).includes(level) ? level : "normal";
}

/* ================================ Geometry ================================ */

export interface BdSpot {
  x: number;
  y: number;
  h: number;
}
/** A direction as a whole-number unit vector (16384 to 1). */
export interface BdDir {
  x: number;
  y: number;
}
export interface BdTower extends BdSpot {
  steel: number;
}
export interface BdBlock {
  towers: readonly BdTower[];
  homes: readonly BdSpot[];
  /** The order the city was laid out in, a tower always after the one that rocks it (the checks' and the oracle's hint, never shown). */
  path: readonly number[];
  /** The gap: the tower whose long fall crosses it and the one it reaches; and which side each tower stands on. */
  gap: readonly [number, number] | null;
  side: readonly number[];
  /** The fork: the tower whose fall rocks two, and those two. */
  fork: readonly [number, number, number] | null;
}

export function bdDir(dx: number, dy: number): BdDir {
  const d = isqrt((dx * dx + dy * dy) * 65536);
  if (d <= 0) return { x: TRIG_ONE, y: 0 };
  return { x: Math.trunc((dx * TRIG_ONE * 256) / d), y: Math.trunc((dy * TRIG_ONE * 256) / d) };
}
export function bdReach(h: number): number {
  return Math.floor((h * BD_REACH_PCT) / 100);
}
/** Is `q` under a tower at `p` that falls `len` along `u`? */
export function bdHits(p: { x: number; y: number }, u: BdDir, len: number, q: { x: number; y: number }): boolean {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const along = dx * u.x + dy * u.y;
  const across = Math.abs(dy * u.x - dx * u.y);
  return along > 20 * TRIG_ONE && along < (len + PAST) * TRIG_ONE && across < ACROSS * TRIG_ONE;
}
function dist2(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
}

/** Where towers stand: their roofs stay on the screen. */
const X0 = 64;
const X1 = 326;
const Y0 = 122;
const Y1 = 590;
const NEAR = 58;
const NEAR_HOME = 56;
const GIVE_UP = 4000;

const cities = new Map<string, readonly BdBlock[]>();

/** Too far apart for a plain fall either way, whatever its direction. */
export function bdApart(a: BdSpot, b: BdSpot): boolean {
  return dist2(a, b) > (Math.max(a.h, b.h) + PAST) ** 2 + ACROSS * ACROSS;
}

interface Plan {
  /** The tower that rocks each one (-1 the first), and which of them stand across the gap. */
  parent: number[];
  cross: number;
  fork: number;
}

/** Which tower rocks which: a line, with the gap near its middle and, with a fork, a second branch before it or after it. */
function plan(n: number, gap: number, fork: number, draw: (n: number) => number): Plan {
  const cross = gap ? Math.max(2, (n >> 1) - 1 + draw(2 + (n & 1))) : n;
  const parent = Array.from({ length: n }, (_, k) => k - 1);
  if (!fork) return { parent, cross, fork: -1 };
  /* The fork's own group: [from, to). Its fall rocks f+1 and f+2; the short branch is the next towers after them. */
  const before = cross >= 5 && (n - cross < 5 || draw(2) === 0);
  const from = before ? 0 : cross;
  const to = before ? cross : n;
  const f = from + draw(Math.max(1, to - from - 4));
  parent[f + 2] = f;
  const spare = to - (f + 3);
  const short = Math.min(spare, 1 + draw(Math.max(1, spare - 1)));
  let end = f + 1;
  for (let q = 0; q < short; q++) {
    parent[f + 3 + q] = end;
    end = f + 3 + q;
  }
  for (let q = short, long = f + 2; q < spare; q++) {
    parent[f + 3 + q] = long;
    long = f + 3 + q;
  }
  // The gap is crossed from the long branch.
  if (before) parent[cross] = short < spare ? to - 1 : f + 2;
  return { parent, cross, fork: f };
}

/**
 * The five blocks of a seed at a level: towers each within reach of the one that rocks it, in two groups that only one long
 * fall joins, the homes clear of those falls.
 */
export function bringdownCity(seed: number, level: Level): readonly BdBlock[] {
  const key = `${level}/${seed}`;
  const kept = cities.get(key);
  if (kept) return kept;
  const lv = BRINGDOWN_LEVELS[level];
  let rng = seed | 0;
  const draw = (n: number) => {
    const d = rngBelow(rng, n);
    rng = d.state;
    return d.value;
  };
  const city = lv.blocks.map((n, bi): BdBlock => {
    for (let tries = 0; ; tries++) {
      // After many tries a block gives up its fork, then its gap, so a layout is always found (no dealt seed needs it).
      const P = plan(n, tries < GIVE_UP * 2 ? lv.gaps[bi]! : 0, tries < GIVE_UP ? lv.forks[bi]! : 0, draw);
      const { parent, cross } = P;
      const gap = cross < n;
      // The tower that crosses is the block's tallest.
      const top = gap ? 122 + draw(24) : 167;
      const tall = (k: number) => (gap && k === parent[cross]! ? top : k === P.fork ? Math.min(top, 124) + draw(Math.max(1, top - 123)) : 88 + draw(top - 88));
      const T: BdTower[] = [{ x: X0 + draw(X1 - X0 + 1), y: draw(2) ? Y1 - draw(70) : Y0 + draw(70), h: tall(0), steel: 0 }];
      /* How each tower that rocks another falls: [from, direction, reach]. */
      const falls: [number, BdDir, number][] = [];
      let stuck = false;
      for (let k = 1; k < n && !stuck; k++) {
        const from = parent[k]!;
        const p = T[from]!;
        const far = k === cross;
        const second = P.fork >= 0 && k === P.fork + 2;
        let put: BdTower | null = null;
        for (let q = 0; q < 70 && !put; q++) {
          const h = tall(k);
          let at: { x: number; y: number };
          let u: BdDir;
          if (second) {
            // In the way of the same fall as the tower before it.
            const first = T[k - 1]!;
            u = falls.at(-1)![1];
            const d = 62 + draw(Math.max(1, p.h + PAST - 66));
            const w = draw(41) - 20;
            at = { x: p.x + Math.trunc((d * u.x - w * u.y) / TRIG_ONE), y: p.y + Math.trunc((d * u.y + w * u.x) / TRIG_ONE) };
            if (dist2(first, at) < NEAR * NEAR || !bdHits(p, u, p.h - 4, at)) continue;
          } else {
            const a = draw(ANG_FULL);
            const near = Math.floor((p.h * 93) / 100);
            const d = far ? p.h + PAST + 3 + draw(Math.max(1, bdReach(p.h) - p.h - 8)) : 62 + draw(Math.max(1, near - 62));
            at = { x: p.x + Math.trunc((d * icos(a)) / TRIG_ONE), y: p.y + Math.trunc((d * isin(a)) / TRIG_ONE) };
            u = bdDir(at.x - p.x, at.y - p.y);
          }
          if (at.x < X0 || at.x > X1 || at.y < Y0 || at.y > Y1 || T.some((t) => dist2(t, at) < NEAR * NEAR)) continue;
          const spot = { ...at, h };
          if (gap && T.some((t, j) => j < cross !== k < cross && !bdApart(t, spot))) continue;
          const len = far ? bdReach(p.h) : p.h;
          if (T.some((t, j) => j !== from && j !== parent[from] && !(second && j === k - 1) && bdHits(p, u, len, t))) continue;
          put = { ...spot, steel: 0 };
          if (!second) falls.push([from, u, len]);
        }
        if (put) T.push(put);
        else stuck = true;
      }
      if (stuck) continue;
      // Steel stands inside the line, never where the charge goes.
      for (let q = 0; q < lv.steel[bi]!; q++) T[2 + draw(n - 3)]!.steel = 1;
      const homes: BdSpot[] = [];
      for (let q = 0; q < 260 && homes.length < lv.homes[bi]!; q++) {
        let at = { x: 50 + draw(290), y: 112 + draw(486), h: BD_HOME_H };
        let own = -1;
        if (lv.trap && !homes.length) {
          // Just beyond a near tower: the plain fall stops short of it and the long one does not.
          own = draw(falls.length);
          const [k, u, len] = falls[own]!;
          const p = T[k]!;
          if (len !== p.h || p.steel) continue;
          const d = p.h + PAST + 3 + draw(Math.max(1, bdReach(p.h) - p.h - 6));
          at = { x: p.x + Math.trunc((d * u.x) / TRIG_ONE), y: p.y + Math.trunc((d * u.y) / TRIG_ONE), h: BD_HOME_H };
          if (at.x < 46 || at.x > 344 || at.y < 108 || at.y > 602) continue;
        }
        if (T.some((t) => dist2(t, at) < NEAR_HOME * NEAR_HOME) || homes.some((t) => dist2(t, at) < 6400)) continue;
        if (falls.some(([k, u], j) => bdHits(T[k]!, u, j === own ? T[k]!.h : bdReach(T[k]!.h), at))) continue;
        homes.push(at);
      }
      if (homes.length < lv.homes[bi]! && tries < GIVE_UP * 3) continue;
      // The order the towers are stored in says nothing about the line.
      const order = T.map((_, k) => k);
      for (let k = n - 1; k > 0; k--) {
        const j = draw(k + 1);
        [order[k], order[j]] = [order[j]!, order[k]!];
      }
      const at = (k: number) => order.indexOf(k);
      return {
        towers: order.map((k) => T[k]!),
        homes,
        path: T.map((_, k) => at(k)),
        gap: gap ? [at(parent[cross]!), at(cross)] : null,
        side: order.map((k) => (k < cross ? 0 : 1)),
        fork: P.fork >= 0 ? [at(P.fork), at(P.fork + 1), at(P.fork + 2)] : null,
      };
    }
  });
  if (cities.size > 24) cities.clear();
  cities.set(key, city);
  return city;
}

/* ================================== State ================================= */

/** `st`: 0 standing, 1 rocking, 2 falling, 3 down. */
export const BD_UP = 0;
export const BD_ROCK = 1;
export const BD_FALL = 2;
export const BD_DOWN = 3;

export interface BdStanding {
  st: number;
  /** When this began (tick). */
  at: number;
  /** Rocking: the lean's angle as it began (65536 to a turn). */
  ra: number;
  /** Falling or down: which way, how far it reaches, and 1 when it went with its lean. */
  ux: number;
  uy: number;
  len: number;
  far: number;
  /** It rocked and settled at least once. */
  cracked: number;
}

export interface BdPop {
  k: number;
  t: number;
  x: number;
  y: number;
  z: number;
}
export const BD_POP = { charge: 1, topple: 2, far: 3, hit: 4, land: 5, settle: 6, home: 7, clang: 8, clear: 9, block: 10, no: 11, wait: 12 } as const;

export interface BringdownState {
  level: Level;
  tick: number;
  seed: number;
  /** The block on screen, and its towers and homes hit as they stand. */
  block: number;
  towers: readonly BdStanding[];
  homesHit: readonly number[];
  /** Contacts still to come from towers now falling: [tick, from, to (≥ 100 a home)]. */
  due: readonly (readonly [number, number, number])[];
  charges: number;
  used: number;
  /** Charges planted in the whole run. */
  spent: number;
  /** Blocks taken with one charge and with two. */
  ones: number;
  twos: number;
  down: number;
  homes: number;
  chain: number;
  best: number;
  /** Ticks until the next block (0 while one is played). */
  wait: number;
  /** The finger: 0 up, 1 down with a swipe still to read, 2 down with its swipe read; where that swipe began, and when. */
  grab: number;
  fx: number;
  fy: number;
  ft: number;
  hx: number;
  hy: number;
  acted: number;
  /** 0 playing, 1 every tower down, 2 the last block left standing, 3 the clock. */
  ended: number;
  endTick: number;
  pops: readonly BdPop[];
  /** 2 from bringdownRev 2, with the swipe that waits: its tower (-1 none), direction, ticks left, and 1 for a charge. Absent on revision 1. */
  rev?: 2;
  kind?: BdKind;
}
export interface BdKind {
  k: number;
  ux: number;
  uy: number;
  t: number;
  charge: number;
  /** Ticks the finger has been still (as far as BD_KIND_REST). */
  still: number;
}
const NO_SWIPE = { k: -1, ux: 0, uy: 0, t: 0, charge: 0 };
const noKind = (): BdKind => ({ ...NO_SWIPE, still: 0 });

export function bringdownBlock(s: Pick<BringdownState, "seed" | "level" | "block">): BdBlock {
  return bringdownCity(s.seed, s.level)[Math.min(s.block, BD_BLOCKS - 1)]!;
}
export function bringdownTotal(level: Level): number {
  return BRINGDOWN_LEVELS[level].blocks.reduce((a, b) => a + b, 0);
}
const fresh = (): BdStanding => ({ st: BD_UP, at: 0, ra: 0, ux: 0, uy: 0, len: 0, far: 0, cracked: 0 });

export function bringdownInit(seed: number, levelName?: Level | null, rev: BringdownRev = BRINGDOWN_REV): BringdownState {
  const level = bringdownLevelOf(levelName);
  const first = bringdownCity(seed, level)[0]!;
  return {
    level, tick: 0, seed, block: 0, towers: first.towers.map(fresh), homesHit: first.homes.map(() => 0), due: [], charges: BRINGDOWN_LEVELS[level].charges, used: 0, spent: 0, ones: 0, twos: 0,
    down: 0, homes: 0, chain: 0, best: 0, wait: 0, grab: 0, fx: 0, fy: 0, ft: 0, hx: 0, hy: 0, acted: 0, ended: 0, endTick: 0, pops: [],
    ...(rev === BRINGDOWN_REV_TOUCH ? { rev: 2 as const, kind: noKind() } : {}),
  };
}

/** A rocking tower's lean now (65536 to a turn): it goes round once every `turn` ticks, odd towers the other way. */
export function bringdownLean(level: Level, k: number, t: Pick<BdStanding, "ra" | "at">, tick: number): number {
  const round = Math.trunc(((tick - t.at) * ANG_FULL) / BRINGDOWN_LEVELS[level].turn);
  return (t.ra + (k % 2 ? round : -round)) & (ANG_FULL - 1);
}
/** Is a swipe along `u` with the lean? */
export function bringdownWith(level: Level, k: number, t: Pick<BdStanding, "ra" | "at">, tick: number, u: BdDir): boolean {
  const a = bringdownLean(level, k, t, tick);
  return icos(a) * u.x + isin(a) * u.y > BRINGDOWN_LEVELS[level].lean * TRIG_ONE;
}

const turned = (u: BdDir, a: number): BdDir => ({ x: Math.trunc((u.x * icos(a) - u.y * isin(a)) / TRIG_ONE), y: Math.trunc((u.y * icos(a) + u.x * isin(a)) / TRIG_ONE) });

/**
 * Rev 2: how a swipe along `u` from tower `k` is read. `far` as with the lean, now or (where the plain fall meets nothing
 * and the long one does, or the tower is steel) a moment either side of it; and a fall that would meet no tower still up is
 * turned the least it takes to meet one, never onto a home the swipe itself was clear of.
 */
export function bringdownRead(s: Pick<BringdownState, "seed" | "level" | "block" | "homesHit">, T: readonly BdStanding[], k: number, u: BdDir, tick: number, charge: boolean): { u: BdDir; far: boolean } {
  const B = bringdownBlock(s);
  const p = B.towers[k]!;
  const meets = (v: BdDir, len: number) => T.some((t, j) => j !== k && (t.st === BD_UP || t.st === BD_ROCK) && bdHits(p, v, len, B.towers[j]!));
  const homes = (v: BdDir, len: number) => B.homes.reduce((n, h, i) => n + (!s.homesHit[i] && bdHits(p, v, len, h) ? 1 : 0), 0);
  const aim = (len: number): BdDir | null => {
    if (meets(u, len)) return u;
    const clear = homes(u, len);
    for (let d = 1; d <= BD_KIND_TURN; d++)
      for (const side of [d, -d]) {
        const v = turned(u, (Math.trunc((side * ANG_FULL) / 360) + ANG_FULL) & (ANG_FULL - 1));
        if (meets(v, len) && homes(v, len) <= clear) return v;
      }
    return null;
  };
  let far = !charge && bringdownWith(s.level, k, T[k]!, tick, u);
  if (!far && !charge && (p.steel || (!aim(p.h) && aim(bdReach(p.h)))))
    for (let d = 1; d <= BD_KIND_LEAN && !far; d++) far = bringdownWith(s.level, k, T[k]!, tick - d, u) || bringdownWith(s.level, k, T[k]!, tick + d, u);
  return { u: aim(far ? bdReach(p.h) : p.h) ?? u, far };
}

/** How far a finger is from a tower as it is drawn, foot to roof (px). */
export function bringdownOff(t: BdSpot, x: number, y: number): number {
  const rise = BD_CAM - t.h;
  // The roof's place less the foot's, in 1/256 px.
  const ax = Math.trunc(((t.x - BD_MID_X) * t.h * 256) / rise);
  const ay = Math.trunc(((t.y - BD_MID_Y) * t.h * 256) / rise);
  const px = (x - t.x) * 256;
  const py = (y - t.y) * 256;
  const len = Math.max(1, ax * ax + ay * ay);
  const dot = Math.max(0, Math.min(len, px * ax + py * ay));
  const u = Math.trunc((dot * 1024) / len);
  const nx = px - Math.trunc((ax * u) / 1024);
  const ny = py - Math.trunc((ay * u) / 1024);
  return isqrt(nx * nx + ny * ny) >> 8;
}

/** The tick (after it lets go) a tower of reach `len` meets something `d` px off and `h` high as it comes down. */
export function bringdownContact(len: number, d: number, h: number): number {
  const angle = d * d + h * h < len * len ? iatan2(d, h) : iatan2(d, isqrt(Math.max(0, (len + PAST) * (len + PAST) - d * d)));
  // It has turned QUARTER × (t ÷ FALL)² after t ticks.
  for (let t = 1; t < BD_FALL_TICKS; t++) if (ANG_QUARTER * t * t >= angle * BD_FALL_TICKS * BD_FALL_TICKS) return t;
  return BD_FALL_TICKS;
}

/** Which way a block's last tower comes down by itself from a lean of `a`: that way, or the nearest one clear of every home. */
export function bringdownDrop(B: BdBlock, k: number, a: number): BdDir {
  const p = B.towers[k]!;
  let u = { x: icos(a), y: isin(a) };
  for (let q = 1; q < 32 && B.homes.some((h) => bdHits(p, u, p.h, h)); q++) {
    const b = (a + (q % 2 ? 1 : -1) * ((q + 1) >> 1) * 2048) & (ANG_FULL - 1);
    u = { x: icos(b), y: isin(b) };
  }
  return u;
}

/* ================================== Step ================================== */

export function bringdownStep(prev: BringdownState, input: ArcadeInputEvent | null): BringdownState {
  if (prev.ended) return prev;
  const lv = BRINGDOWN_LEVELS[prev.level];
  const tick = prev.tick + 1;
  const s: BringdownState = { ...prev, tick };
  const pops: BdPop[] = [];
  const pop = (k: number, x: number, y: number, z = 0) => pops.push({ k, t: tick, x, y, z });
  const city = bringdownBlock(prev);
  let T: BdStanding[] = prev.towers as BdStanding[];
  let copied = false;
  const own = () => {
    if (!copied) T = T.map((t) => ({ ...t }));
    copied = true;
    return T;
  };

  const drag = input && input.k === BD_INPUT ? input : null;
  if (drag) {
    s.hx = drag.a;
    s.hy = drag.b;
    if (!drag.c) s.grab = 0;
    else if (!s.grab) {
      s.acted = 1;
      s.grab = 1;
      s.fx = drag.a;
      s.fy = drag.b;
      s.ft = tick;
    }
  }

  const topple = (k: number, u: BdDir, far: boolean) => {
    const t = own()[k]!;
    const spot = city.towers[k]!;
    t.st = BD_FALL;
    t.at = tick;
    t.ux = u.x;
    t.uy = u.y;
    t.len = far ? bdReach(spot.h) : spot.h;
    t.far = far ? 1 : 0;
    s.chain++;
    s.best = Math.max(s.best, s.chain);
    s.down++;
    const due: [number, number, number][] = [];
    const meet = (q: BdSpot, id: number) => {
      if (id !== k && bdHits(spot, u, t.len, q)) due.push([tick + bringdownContact(t.len, isqrt(dist2(spot, q)), q.h), k, id]);
    };
    city.towers.forEach(meet);
    city.homes.forEach((q, i) => meet(q, 100 + i));
    if (due.length) s.due = [...s.due, ...due];
    pop(far ? BD_POP.far : BD_POP.topple, spot.x, spot.y, s.chain);
  };

  const kind = prev.kind ? { ...prev.kind } : null;
  if (kind) {
    s.kind = kind;
    // A px either way is a thumb at rest.
    kind.still = drag && Math.abs(drag.a - prev.hx) + Math.abs(drag.b - prev.hy) > 1 ? 0 : Math.min(BD_KIND_REST, kind.still + 1);
    if (kind.k >= 0 && --kind.t < 0) Object.assign(kind, NO_SWIPE);
  }
  /** Sends a rocking tower on; a steel one only rings unless it is swiped with its lean. */
  const sendOn = (k: number, v: BdDir) => {
    const spot = city.towers[k]!;
    const { u, far } = kind ? bringdownRead(s, T, k, v, tick, false) : { u: v, far: bringdownWith(s.level, k, T[k]!, tick, v) };
    if (spot.steel && !far) pop(BD_POP.clang, spot.x, spot.y);
    else topple(k, u, far);
  };
  const plant = (k: number, v: BdDir) => {
    const spot = city.towers[k]!;
    s.charges--;
    s.used++;
    s.spent++;
    s.chain = 0;
    pop(BD_POP.charge, spot.x, spot.y);
    topple(k, kind ? bringdownRead(s, T, k, v, tick, true).u : v, false);
  };

  if (s.wait) {
    s.wait--;
    if (s.wait === 0) {
      if (s.block + 1 >= BD_BLOCKS) {
        s.ended = s.down === bringdownTotal(s.level) ? 1 : 2;
      } else {
        s.block++;
        s.chain = 0;
        s.used = 0;
        s.charges = lv.charges;
        s.due = [];
        s.grab = 0;
        if (kind) Object.assign(kind, NO_SWIPE);
        const next = bringdownBlock(s);
        s.towers = next.towers.map(fresh);
        s.homesHit = next.homes.map(() => 0);
        pop(BD_POP.block, BD_MID_X, BD_MID_Y, s.block);
      }
    }
  } else {
    /* The swipe. */
    if (s.grab === 1) {
      const dx = s.hx - s.fx;
      const dy = s.hy - s.fy;
      if (dx * dx + dy * dy >= BD_SWIPE_PX * BD_SWIPE_PX) {
        const u = bdDir(dx, dy);
        const near = (st: number, reach: number) => {
          let best = -1;
          let bestD = reach;
          T.forEach((t, k) => {
            if (t.st !== st) return;
            const d = bringdownOff(city.towers[k]!, s.fx, s.fy);
            if (d < bestD) {
              bestD = d;
              best = k;
            }
          });
          return best;
        };
        const rocking = near(BD_ROCK, BD_PICK_ROCK);
        if (rocking >= 0) {
          sendOn(rocking, u);
          s.grab = 2;
        } else {
          const standing = near(BD_UP, BD_PICK_UP);
          const live = T.some((t) => t.st === BD_ROCK || t.st === BD_FALL);
          if (standing >= 0) {
            const spot = city.towers[standing]!;
            const soon = kind !== null && live && s.due.some((d) => d[2] === standing && d[0] <= tick + BD_KIND_EARLY);
            if (soon || (kind && live && s.charges > 0 && !s.due.length && !T.some((t) => t.st === BD_ROCK))) {
              // Rev 2: a moment early. It waits for the hit, or for the last tower to land.
              Object.assign(kind!, { k: standing, ux: u.x, uy: u.y, t: BD_KIND_EARLY, charge: soon ? 0 : 1 });
              pop(BD_POP.wait, spot.x, spot.y);
            } else if (live || s.charges <= 0) pop(BD_POP.no, spot.x, spot.y);
            else plant(standing, u);
            s.grab = 2;
          }
        }
        if (s.grab === 2) {
          s.fx = s.hx;
          s.fy = s.hy;
          s.ft = tick;
        }
      } else if (tick - s.ft > HOLD_TICKS && (!kind || kind.still >= BD_KIND_REST)) {
        // A finger resting on a tower, waiting for the lean: the swipe is measured from where it rests now.
        s.fx = (s.fx + s.hx) >> 1;
        s.fy = (s.fy + s.hy) >> 1;
      }
    } else if (s.grab === 2 && tick - s.ft > REGRAB_TICKS) {
      // Still down and moving on: one stroke can run from tower to tower.
      const dx = s.hx - s.fx;
      const dy = s.hy - s.fy;
      if (dx * dx + dy * dy > 400) {
        s.grab = 1;
        s.fx = s.hx;
        s.fy = s.hy;
        s.ft = tick;
      }
    }

    /* What the falling towers meet. */
    if (s.due.some((d) => d[0] <= tick)) {
      for (const [at, from, to] of s.due) {
        if (at > tick) continue;
        if (to >= 100) {
          const i = to - 100;
          if (s.homesHit[i]) continue;
          s.homesHit = s.homesHit.map((v, j) => (j === i ? 1 : v));
          s.homes++;
          pop(BD_POP.home, city.homes[i]!.x, city.homes[i]!.y);
          continue;
        }
        const t = T[to]!;
        if (t.st !== BD_UP && t.st !== BD_ROCK) continue;
        const o = own()[to]!;
        // A tower hit again as it rocks starts its time afresh from where it leans.
        o.ra = t.st === BD_ROCK ? bringdownLean(s.level, to, t, tick) : iatan2(T[from]!.uy, T[from]!.ux);
        o.st = BD_ROCK;
        o.at = tick;
        pop(BD_POP.hit, city.towers[to]!.x, city.towers[to]!.y, to);
      }
      s.due = s.due.filter((d) => d[0] > tick);
    }
    /* The swipe that came early goes the moment it can. */
    if (kind && kind.k >= 0) {
      const { k, charge } = kind;
      const u = { x: kind.ux, y: kind.uy };
      if (!charge && T[k]!.st === BD_ROCK) {
        Object.assign(kind, NO_SWIPE);
        sendOn(k, u);
      } else if (charge && T[k]!.st === BD_UP && s.charges > 0 && !T.some((t) => t.st === BD_ROCK || (t.st === BD_FALL && tick - t.at < BD_FALL_TICKS))) {
        Object.assign(kind, NO_SWIPE);
        plant(k, u);
      }
    }

    /* Rev 2: a ring that has just run out can still be caught, a little longer by a finger that is on it. */
    const spare = (k: number) => (!kind ? 0 : s.grab === 1 && bringdownOff(city.towers[k]!, s.fx, s.fy) < BD_PICK_ROCK ? BD_KIND_HELD : BD_KIND_LATE);
    /* Towers land, settle, and the last one goes by itself. */
    for (let k = 0; k < T.length; k++) {
      const t = T[k]!;
      if (t.st === BD_FALL && tick - t.at >= BD_FALL_TICKS) {
        const o = own()[k]!;
        o.st = BD_DOWN;
        o.at = tick;
        const p = city.towers[k]!;
        pop(BD_POP.land, p.x + Math.trunc((o.ux * o.len * 7) / (10 * TRIG_ONE)), p.y + Math.trunc((o.uy * o.len * 7) / (10 * TRIG_ONE)), k);
      } else if (t.st === BD_ROCK) {
        const last = T.every((e, j) => j === k || e.st === BD_DOWN);
        if (last && tick - t.at > BD_LAST_TICKS) {
          const a = bringdownLean(s.level, k, t, tick);
          topple(k, bringdownDrop(city, k, a), false);
        } else if (!last && tick - t.at > lv.rock + spare(k)) {
          const o = own()[k]!;
          o.st = BD_UP;
          o.at = tick;
          o.cracked = 1;
          pop(BD_POP.settle, city.towers[k]!.x, city.towers[k]!.y, k);
        }
      }
    }
    s.towers = T;
    const busy = T.some((t) => t.st === BD_ROCK || t.st === BD_FALL);
    if (!busy) {
      s.chain = 0;
      const clear = T.every((t) => t.st === BD_DOWN);
      if (clear || s.charges <= 0) {
        if (clear) {
          if (s.used === 1) s.ones++;
          else if (s.used === 2) s.twos++;
          pop(BD_POP.clear, BD_MID_X, BD_MID_Y, s.used);
        }
        s.wait = BD_WAIT_TICKS;
        s.grab = 0;
      }
    }
  }

  if (!s.ended && tick >= BD_RUN_TICKS) s.ended = 3;
  if (s.ended) s.endTick = tick;
  if (pops.length || (prev.pops.length && prev.pops[0]!.t < tick - KEEP_POPS)) s.pops = [...prev.pops.filter((p) => p.t >= tick - KEEP_POPS), ...pops];
  return s;
}

/* ================================= Scoring ================================ */

export const BD_TOWERS_MAX = 110;
export const BD_ONE_MAX = 50;
export const BD_ONE_EACH = 10;
export const BD_TWO_EACH = 3;
export const BD_HOMES_MAX = 20;
export const BD_HOME_COST = 5;
export const BD_SPEED_MAX = 20;

export const BRINGDOWN_STD_SPEC: StdSpec = {
  field: "bringdownRev",
  rev: BRINGDOWN_REV,
  parts: [
    { key: "core", label: "Towers", max: BD_TOWERS_MAX, of: BRINGDOWN_LEVELS.normal.blocks.reduce((a, b) => a + b, 0), item: "tower", how: "an equal share for each tower you bring down" },
    { key: "one", label: "One charge", max: BD_ONE_MAX, of: BD_BLOCKS, item: "block", how: `${BD_ONE_EACH} for each block one charge takes whole, ${BD_TWO_EACH} for one that takes two` },
    { key: "homes", label: "Homes safe", max: BD_HOMES_MAX, of: 4, item: "home", how: `with six in ten towers down, ${BD_HOMES_MAX} less ${BD_HOME_COST} for each home hit` },
    { key: "speed", label: "Speed", max: BD_SPEED_MAX, of: 1, item: "run", how: "with every tower down, the sooner the better" },
  ],
};

/** The same parts under revision 2's stamp. */
export const BRINGDOWN2_STD_SPEC: StdSpec = { ...BRINGDOWN_STD_SPEC, rev: BRINGDOWN_REV_TOUCH };

export function bringdownStdParts(s: BringdownState): StdPart[] {
  const n = bringdownTotal(s.level);
  const all = s.down === n && s.ended === 1;
  const homes = s.down * 10 > n * 6 ? Math.max(0, BD_HOMES_MAX - BD_HOME_COST * s.homes) : 0;
  return [
    stdPart(BRINGDOWN_STD_SPEC, "core", stdLine(BD_TOWERS_MAX, s.down, n), `${s.down} of ${n} towers`),
    stdPart(BRINGDOWN_STD_SPEC, "one", BD_ONE_EACH * s.ones + BD_TWO_EACH * s.twos, `${s.ones} of ${BD_BLOCKS} blocks`),
    stdPart(BRINGDOWN_STD_SPEC, "homes", homes, s.homes ? `${s.homes} hit` : "none hit"),
    stdPart(BRINGDOWN_STD_SPEC, "speed", all ? stdSpeedInt(BD_SPEED_MAX, s.endTick, BRINGDOWN_LEVELS[s.level].par, BD_RUN_TICKS) : 0, all ? `${Math.ceil(s.endTick / 60)} s` : "needs every tower"),
  ];
}

export function bringdownScore(s: BringdownState): number {
  return stdScore(bringdownStdParts(s), Boolean(s.acted));
}

/** Won: every tower of all five blocks is down. */
export function bringdownWon(s: Pick<BringdownState, "ended">): boolean {
  return s.ended === 1;
}

/* =============================== Checkpoints ============================== */

export const BD_CHECKPOINT_INTERVAL = 300;
export const BD_CHECKPOINT_KEYS = ["tick", "block", "down", "checksum"] as const;
export interface BringdownCheckpoint {
  tick: number;
  block: number;
  down: number;
  checksum: number;
}

export function bringdownChecksum(s: BringdownState): number {
  const l: number[] = [];
  for (const t of s.towers) l.push(t.st, t.at, t.ra, t.ux, t.uy, t.len, t.far, t.cracked);
  return hashInts([
    s.tick, s.block, s.charges, s.used, s.spent, s.ones, s.twos, s.down, s.homes, s.chain, s.best, s.wait, s.grab, s.fx, s.fy, s.ft, s.hx, s.hy, s.acted, s.ended,
    hashInts(l), hashInts([...s.homesHit]), hashInts(s.due.flat()),
    ...(s.kind ? [s.kind.k, s.kind.ux, s.kind.uy, s.kind.t, s.kind.charge, s.kind.still] : []),
  ]);
}

export function bringdownCheckpoint(s: BringdownState): BringdownCheckpoint {
  return { tick: s.tick, block: s.block, down: s.down, checksum: bringdownChecksum(s) };
}

/* ================================== Game ================================== */

/** The finger: a and b its place (px, a little past the plan's edges), c 1 while it is down. */
export const BD_INPUT = ARCADE_INPUT_DRAG;
export const BD_INPUT_RANGES: readonly InputRange[] = [inputRange(BD_INPUT, [-64, BD_W + 64], [-64, BD_H + 64], [0, 1])];

const games = new Map<string, ArcadeGame<BringdownState, ArcadeInputEvent | null>>();

/** Bring It Down at a level (Normal when absent) and a revision (1 when absent): what the phone plays and the server replays. */
export function bringdownGameFor(levelName?: Level | null, rev: BringdownRev = BRINGDOWN_REV): ArcadeGame<BringdownState, ArcadeInputEvent | null> {
  const level = bringdownLevelOf(levelName);
  const id = `${level}/${rev}`;
  let g = games.get(id);
  if (!g) {
    g = {
      key: "bringdown",
      runTicks: BD_RUN_TICKS,
      init: (seed) => bringdownInit(seed, level, rev),
      step: bringdownStep,
      isOver: (s) => s.ended !== 0,
      score: bringdownScore,
      draw: () => {},
      inputRanges: BD_INPUT_RANGES,
    };
    games.set(id, g);
  }
  return g;
}

export const bringdownGame = bringdownGameFor("normal");
