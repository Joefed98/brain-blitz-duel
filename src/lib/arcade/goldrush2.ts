/**
 * Gold Rush, goldrushRev 2 (the 22 Dec 2026 gameplay record, docs/gameplay/games/goldrush.md; rules and tables in
 * docs/arcade-standard/goldrush.md "goldrushRev 2"): one cave under a surface depot. Dig down through soil, leave
 * permanent (faster) tunnels, pick up gems worth more the deeper they lie, and drive back to the depot, which banks the
 * load and repairs the vehicle on arrival. 90 seconds; only banked value scores. goldrushRev 1 (goldrush.ts) is a
 * separate sim, untouched: stored rounds replay on it.
 *
 * goldrushRev 3 (23 Dec 2026, the deep dig; "goldrushRev 3" there) is this sim on its own numbers (GOLDRUSH3_RULES): a cave
 * 60 to 100 rows deep, about half the finds, worth 2, 6, 15 and 30 and kept apart, and four layers of ground, each slower
 * to dig than the one above. The state's own `rev` picks the rules, so a stored goldrushRev 2 round plays as it was dealt.
 *
 * goldrushRev 4 (2 Jan 2027, the signed size and the difficulty pass; "goldrushRev 4" there) is the deep dig with the digger
 * and the finds at the signed picture's size, and what touches grown with them (GR4_BODY, GR4_FIND_HALF): the digger is two and a
 * half cells long, its drill always out ahead and pulled in against rock, and whatever find it touches comes aboard.
 *
 * The cave is a grid of whole cells. Row 0 is the open surface with the depot. A move into soil digs it, a move along a
 * tunnel is quicker. Rock can only be blasted, bedrock never. Anything loose (a rock, a gem, a supply crate) with
 * nothing under it shakes, then falls a cell at a time: a falling rock destroys the vehicle, a falling gem or crate is
 * collected on contact, keeps its value, stacks and can end up under rocks. The vehicle holds up a rock resting on it.
 *
 * TNT goes down at the vehicle's own tile on a fuse; the blast is a square round it, sets off every charge in it, clears
 * soil and rock, and leaves bedrock, gems and crates. One blast damages the vehicle (a quarter slower until the depot
 * repairs it), a second destroys it. Destruction, or holding emergency recovery, loses the load (never the bank) and
 * puts the vehicle back at the depot after a delay, with no TNT given back.
 *
 * The order of a tick, the same on the phone and the server: the input, emergency recovery, the respawn, the vehicle's
 * move and pickups, fuses and blasts (all charges a blast reaches go off together), falling objects from the bottom row
 * up, the depot, the clock.
 *
 * Input (kind 10, ARCADE_INPUT_BUTTON, `a`): 1 up, 2 right, 3 down, 4 left (press), 0 release, 5 TNT, 6 emergency
 * recovery pressed, 7 emergency recovery let go. One event a tick.
 *
 * Scoring (200 in all): banked value, a point a point. The run ends at 200 banked or at the buzzer; the load still
 * aboard then is lost. Integer maths only; `step` is pure.
 */
import type { Level } from "@/lib/levels/levels";
import { ARCADE_INPUT_BUTTON, inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { STD_MAX, stdLine, stdPart, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";

export const GOLDRUSH_REV_DEPOT = 2;
export const GOLDRUSH_REV_DEEP = 3;
export const GOLDRUSH_REV_SIZE = 4;
export type GoldrushDepotRev = typeof GOLDRUSH_REV_DEPOT | typeof GOLDRUSH_REV_DEEP | typeof GOLDRUSH_REV_SIZE;
/** The stamp rooms deal. */
export const GOLDRUSH_REV_DEALT = GOLDRUSH_REV_SIZE;

/* ================================ Trial values (Joe tunes these) ================================ */

export const GR2_RUN_TICKS = 90 * 60;
/** Ticks a tile takes: digging soil (or into a gem or crate), driving a tunnel. */
export const GR2_DIG_TICKS = 12;
export const GR2_WALK_TICKS = 6;
/** A direction held this long repeats; let go sooner, a tap moves one tile. */
export const GR2_REPEAT_TICKS = 10;
/** A damaged vehicle's ticks a tile: × 4 ÷ 3 (25 % slower). */
export const GR2_DAMAGE_NUM = 4;
export const GR2_DAMAGE_DEN = 3;
export const GR2_FUSE_TICKS = 3 * 60;
/** The blast reaches this many tiles each way (1: the 3 × 3 round the charge). */
export const GR2_BLAST_RADIUS = 1;
export const GR2_WOBBLE_TICKS = 33;
export const GR2_FALL_TICKS = 6;
export const GR2_RECOVER_TICKS = 2 * 60;
export const GR2_RESPAWN_TICKS = 3 * 60;
/** The four gems' values, shallowest first. */
export const GR2_GEM_VALUES: readonly number[] = [1, 3, 5, 10];
/** Gems in a vault, each of the top value. */
export const GR2_VAULT_GEMS = 2;

export interface Goldrush2Level {
  rows: number;
  /** Loose gems of each value (GR2_GEM_VALUES); the vaults' come on top. */
  gems: readonly [number, number, number, number];
  /** Rocks scattered in the soil, and rocks resting on a gem (they drop when it is taken). */
  rocks: number;
  hung: number;
  /** Tunnels already open from the surface. */
  routes: number;
  /** Pockets of top gems walled in rock (one blast opens one), and of them how many are double walled (two blasts). */
  vaults: number;
  thick: number;
  /** TNT at the start; supply crates and the TNT in each. */
  tnt: number;
  crates: number;
  crateTnt: number;
}

export const GOLDRUSH2_LEVELS: Readonly<Record<Level, Goldrush2Level>> = {
  easy: { rows: 28, gems: [14, 18, 16, 14], rocks: 10, hung: 0, routes: 5, vaults: 1, thick: 0, tnt: 5, crates: 3, crateTnt: 2 },
  normal: { rows: 30, gems: [12, 16, 16, 10], rocks: 22, hung: 8, routes: 3, vaults: 3, thick: 0, tnt: 3, crates: 3, crateTnt: 1 },
  hard: { rows: 32, gems: [10, 14, 14, 6], rocks: 32, hung: 12, routes: 2, vaults: 5, thick: 2, tnt: 3, crates: 3, crateTnt: 1 },
  expert: { rows: 34, gems: [10, 14, 14, 6], rocks: 42, hung: 16, routes: 1, vaults: 6, thick: 3, tnt: 2, crates: 3, crateTnt: 1 },
};

/** What a revision changes: everything else above is shared. */
export interface Goldrush2Rules {
  levels: Readonly<Record<Level, Goldrush2Level>>;
  /** The four gems' values, shallowest first. */
  gemValues: readonly number[];
  /** Ticks a tile takes to dig in each layer of ground, shallowest first. */
  digTicks: readonly [number, number, number, number];
  /** How far (in tiles, across plus down) a loose gem lies from every other of the cave's, by layer; 0: anywhere. */
  gemSpace: readonly [number, number, number, number];
  /** Vaults start this far down, and the open routes end between these two depths (per cent of the rows). */
  vaultFrom: number;
  routeTo: readonly [number, number] | null;
}

const GOLDRUSH2_RULES: Goldrush2Rules = {
  levels: GOLDRUSH2_LEVELS,
  gemValues: GR2_GEM_VALUES,
  digTicks: [GR2_DIG_TICKS, GR2_DIG_TICKS, GR2_DIG_TICKS, GR2_DIG_TICKS],
  gemSpace: [0, 0, 0, 0],
  vaultFrom: 50,
  routeTo: null,
};

/* ---- goldrushRev 3, the deep dig (23 Dec 2026): Joe tunes these on his phone play. ----
 * The value in the top half of a cave is the first two gem counts times their values: 7 × 2 + 7 × 6 = 56. */
export const GOLDRUSH3_LEVELS: Readonly<Record<Level, Goldrush2Level>> = {
  easy: { rows: 60, gems: [7, 7, 6, 4], rocks: 16, hung: 0, routes: 3, vaults: 1, thick: 0, tnt: 5, crates: 3, crateTnt: 2 },
  normal: { rows: 80, gems: [7, 7, 6, 4], rocks: 36, hung: 5, routes: 2, vaults: 2, thick: 0, tnt: 3, crates: 3, crateTnt: 1 },
  hard: { rows: 90, gems: [7, 7, 6, 3], rocks: 54, hung: 7, routes: 1, vaults: 3, thick: 1, tnt: 3, crates: 3, crateTnt: 1 },
  expert: { rows: 100, gems: [7, 7, 6, 3], rocks: 72, hung: 9, routes: 1, vaults: 3, thick: 1, tnt: 2, crates: 3, crateTnt: 1 },
};
export const GOLDRUSH3_RULES: Goldrush2Rules = {
  levels: GOLDRUSH3_LEVELS,
  gemValues: [2, 6, 15, 30],
  digTicks: [12, 18, 28, 40],
  gemSpace: [5, 6, 8, 8],
  vaultFrom: 55,
  routeTo: [15, 35],
};

/* ---- goldrushRev 4, the signed size and the difficulty pass (2 Jan 2027). ----
 * goldrushRev 3's caves with the value spread by level: an easy cave is rich near the top, a hard one keeps its gold deep. */
export const GOLDRUSH4_LEVELS: Readonly<Record<Level, Goldrush2Level>> = {
  easy: { ...GOLDRUSH3_LEVELS.easy, gems: [12, 8, 5, 4] },
  normal: { ...GOLDRUSH3_LEVELS.normal, gems: [9, 8, 5, 4] },
  hard: { ...GOLDRUSH3_LEVELS.hard, gems: [7, 6, 5, 5] },
  expert: { ...GOLDRUSH3_LEVELS.expert, gems: [4, 5, 6, 6] },
};
export const GOLDRUSH4_RULES: Goldrush2Rules = { ...GOLDRUSH3_RULES, levels: GOLDRUSH4_LEVELS, gemValues: [5, 10, 15, 25] };

/** A revision's rules (goldrushRev 2's for anything but 3 and 4). */
export function goldrush2RulesFor(rev?: number): Goldrush2Rules {
  return rev === GOLDRUSH_REV_SIZE ? GOLDRUSH4_RULES : rev === GOLDRUSH_REV_DEEP ? GOLDRUSH3_RULES : GOLDRUSH2_RULES;
}
/** The deep dig's stamps: 60 to 100 rows, four layers of ground, the signed look. */
export function goldrushIsDeep(rev?: number): boolean {
  return rev === GOLDRUSH_REV_DEEP || rev === GOLDRUSH_REV_SIZE;
}

/** The first row of layer `b` (0 … 3; 4 gives the row past the last) in a cave of `rows` rows. */
export function goldrush2LayerTop(b: number, rows: number): number {
  return 2 + Math.floor(((rows - 4) * b) / 4);
}
/** The layer of ground a row is in: the gems of value b lie in layer b. */
export function goldrush2LayerOf(row: number, rows: number): number {
  for (let b = 3; b > 0; b--) if (row >= goldrush2LayerTop(b, rows)) return b;
  return 0;
}

/* ================================ World ================================ */

export const GR2_COLS = 13;
export const GR2_DEPOT = 6;

export const GR2_EMPTY = 0;
export const GR2_SOIL = 1;
export const GR2_ROCK = 2;
export const GR2_BED = 3;
/** The gems: GR2_GEM + 0 … 3, by value. */
export const GR2_GEM = 4;
export const GR2_CRATE = 8;

export const GR2_INPUT = ARCADE_INPUT_BUTTON;
export const GR2_RELEASE = 0;
export const GR2_UP = 1;
export const GR2_RIGHT = 2;
export const GR2_DOWN = 3;
export const GR2_LEFT = 4;
export const GR2_TNT = 5;
export const GR2_RECOVER = 6;
export const GR2_RECOVER_OFF = 7;
const DX = [0, 0, 1, 0, -1];
const DY = [0, -1, 0, 1, 0];

export function goldrush2LevelOf(level?: Level | null): Level {
  return level && level in GOLDRUSH2_LEVELS ? level : "normal";
}
export function gr2IsGem(cell: number): boolean {
  return cell >= GR2_GEM && cell < GR2_GEM + 4;
}
export function gr2GemValue(cell: number, rev?: number): number {
  return goldrush2RulesFor(rev).gemValues[cell - GR2_GEM] ?? 0;
}
function loose(cell: number): boolean {
  return cell === GR2_ROCK || cell >= GR2_GEM;
}

/* ================================ The deal ================================ */

/** The seed's cave at a level: nothing in it aims at the player, and nothing in it is loose at the start. */
export function goldrush2Cave(seed: number, levelName: Level, rev: GoldrushDepotRev = GOLDRUSH_REV_DEPOT): number[] {
  const rules = goldrush2RulesFor(rev);
  const lv = rules.levels[levelName];
  const W = GR2_COLS;
  const H = lv.rows;
  let rng = (seed ^ 0x601d2) | 0;
  const below = (n: number): number => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  };
  const at = (x: number, y: number) => y * W + x;
  const grid: number[] = new Array(W * H).fill(GR2_SOIL);
  for (let x = 0; x < W; x++) {
    grid[at(x, 0)] = GR2_EMPTY;
    grid[at(x, H - 1)] = GR2_BED;
  }

  // Vaults, in the bottom half (from rules.vaultFrom down): a pocket of top gems inside rock. A double-walled one has bedrock over and under it, so
  // only its ends can be blasted, a wall at a time.
  const taken = new Set<number>();
  const top = Math.floor((H * rules.vaultFrom) / 100);
  for (let v = 0, tries = 0; v < lv.vaults && tries < 400; tries++) {
    const thick = v < lv.thick;
    const wall = thick ? 2 : 1;
    const w = GR2_VAULT_GEMS + wall * 2;
    const x0 = 1 + below(W - w - 1);
    const y0 = top + below(H - 4 - top);
    let clear = true;
    for (let y = y0 - 1; y <= y0 + 3 && clear; y++) for (let x = x0 - 1; x <= x0 + w; x++) if (x >= 0 && x < W && taken.has(at(x, y))) clear = false;
    if (!clear) continue;
    for (let y = y0 - 1; y <= y0 + 3; y++) for (let x = x0 - 1; x <= x0 + w; x++) if (x >= 0 && x < W && y < H - 1) taken.add(at(x, y));
    for (let y = y0; y < y0 + 3; y++) for (let x = x0; x < x0 + w; x++) grid[at(x, y)] = thick && y !== y0 + 1 ? GR2_BED : GR2_ROCK;
    for (let k = 0; k < GR2_VAULT_GEMS; k++) grid[at(x0 + wall + k, y0 + 1)] = GR2_GEM + 3;
    v += 1;
  }

  // Open routes from the surface: the first under the depot, each winding down to between a third and two thirds (or
  // rules.routeTo), clear
  // of the vaults (whose rocks would come loose over one).
  const open = (c: number): boolean => !taken.has(c) && (grid[c] === GR2_SOIL || grid[c] === GR2_EMPTY);
  for (let r = 0; r < lv.routes; r++) {
    let x = r === 0 ? GR2_DEPOT : below(W);
    const least = rules.routeTo ? Math.floor((H * rules.routeTo[0]) / 100) : Math.floor(H / 3);
    const end = least + below(rules.routeTo ? Math.floor((H * (rules.routeTo[1] - rules.routeTo[0])) / 100) : Math.floor(H / 3));
    let y = 0;
    while (y < end) {
      for (let k = 2 + below(3); k > 0 && y < end && open(at(x, y + 1)); k--) {
        y += 1;
        grid[at(x, y)] = GR2_EMPTY;
      }
      const dir = below(2) ? 1 : -1;
      for (let k = 1 + below(3); k > 0; k--) {
        const nx = x + dir;
        if (nx < 0 || nx >= W || !open(at(nx, y))) break;
        x = nx;
        grid[at(x, y)] = GR2_EMPTY;
      }
      // Boxed in by a vault: the route stops here.
      if (!open(at(x, y + 1))) break;
    }
  }

  /** One of the cells from row y0 up to (not into) y1 that passes, each as likely; -1 when none does. */
  const pick = (y0: number, y1: number, fits: (c: number) => boolean): number => {
    const list: number[] = [];
    for (let c = at(0, y0); c < at(0, y1); c++) if (fits(c)) list.push(c);
    return list.length ? list[below(list.length)]! : -1;
  };
  /** Soil on something solid: an object put here rests. */
  const rests = (c: number): boolean => grid[c] === GR2_SOIL && !taken.has(c) && grid[c + W] !== GR2_EMPTY;
  /** Four bands of depth, a value each. */
  const bandTop = (b: number): number => goldrush2LayerTop(b, H);
  const gems: number[] = [];
  for (let b = 0; b < 4; b++) {
    for (let n = 0; n < lv.gems[b]!; n++) {
      // Kept apart: as far from every gem placed as the layer asks, a tile less at a time where there is no room.
      const clear = (q: number, d: number): boolean => gems.every((g) => Math.abs((g % W) - (q % W)) + Math.abs(Math.floor(g / W) - Math.floor(q / W)) >= d);
      let c = -1;
      for (let d = rules.gemSpace[b]!; c < 0 && d >= 2; d--) c = pick(bandTop(b), bandTop(b + 1), (q) => rests(q) && clear(q, d));
      if (!rules.gemSpace[b]) c = pick(bandTop(b), bandTop(b + 1), rests);
      if (c < 0) break;
      grid[c] = GR2_GEM + b;
      gems.push(c);
    }
  }
  for (let n = 0; n < lv.crates; n++) {
    const c = pick(bandTop(1), bandTop(3), rests);
    if (c < 0) break;
    grid[c] = GR2_CRATE;
  }
  // Unstable gems: a rock sits on each.
  for (let n = 0; n < lv.hung; n++) {
    const c = pick(3, H - 2, (q) => rests(q) && gems.includes(q + W));
    if (c < 0) break;
    grid[c] = GR2_ROCK;
  }
  for (let n = 0; n < lv.rocks; n++) {
    const c = pick(3, H - 3, (q) => rests(q) && q % W !== GR2_DEPOT);
    if (c < 0) break;
    grid[c] = GR2_ROCK;
  }
  return grid;
}

/** All the value a cave holds. */
export function goldrush2CaveValue(grid: readonly number[], rev?: number): number {
  let v = 0;
  for (const c of grid) v += gr2IsGem(c) ? gr2GemValue(c, rev) : 0;
  return v;
}

/* ================================ State ================================ */

/** Something loose on the move: its cell, 1 shaking / 2 falling, ticks to its next change. */
export interface Goldrush2Loose {
  c: number;
  st: number;
  t: number;
}
export interface Goldrush2Charge {
  c: number;
  t: number;
}
/** A display event (never read back by the sim). */
export interface Goldrush2Pop {
  t: number;
  /** 1 gem, 2 dig, 3 landed, 5 blast, 6 damaged, 7 destroyed, 8 banked, 9 done, 11 shaking, 12 crate, 13 TNT placed, 14 repaired, 15 recovered. */
  k: number;
  c: number;
  n: number;
}

export interface Goldrush2State {
  rev: number;
  /** Marks this sim's states (goldrushRev 1's have none). */
  gr2: 1;
  tick: number;
  level: Level;
  rows: number;
  grid: number[];
  loose: Goldrush2Loose[];
  charges: Goldrush2Charge[];
  /** The grid or the vehicle's place changed: look again for what has nothing under it. */
  dirty: number;
  at: number;
  from: number;
  busy: number;
  moveTicks: number;
  face: number;
  want: number;
  wantAt: number;
  queued: number;
  /** 2 sound, 1 damaged. */
  hull: number;
  /** The tick the vehicle is back at the depot (0: it is in play). */
  out: number;
  /** The tick emergency recovery was pressed (0: not held). */
  recover: number;
  tnt: number;
  /** Aboard: gems and their value; banked: value and trips. */
  carried: number;
  load: number;
  banked: number;
  trips: number;
  gems: number;
  crates: number;
  blasts: number;
  /** Charges set off by another's blast. */
  chained: number;
  damages: number;
  lost: number;
  lostValue: number;
  recoveries: number;
  deepest: number;
  /** 0 playing, 1 at 200, 2 the buzzer. */
  ended: number;
  endTick: number;
  acted: number;
  pops: Goldrush2Pop[];
  /** goldrushRev 4: where a find has come to rest after a fall (it leaves no earth behind when it is picked up). */
  fell?: number[];
}

/* ================================ goldrushRev 4: size ================================ */

/** Lengths here are 22nds of a cell, the drawing's own dots (one is just under 2 px on a phone 390 px wide). */
export const GR4_CELL = 22;
/** The digger round the middle of its cell, across the screen and up or down: its back, the front of its collar, the drill's tip. */
export const GR4_ACROSS = { back: 12, front: 21, tip: 43 } as const;
export const GR4_UPRIGHT = { back: 12, front: 16, tip: 39 } as const;
/** Half the body's width, and half the drill's at its root (it narrows to a point). */
export const GR4_HALF = 13;
/** Half the width and half the height of what it digs: the four gems, least value first, then the crate. */
export const GR4_FIND_HALF: readonly (readonly [number, number])[] = [[13, 11], [14, 14], [16, 13], [19, 16], [16, 16]];
/** Edges may cross by this much before a rock or a blast counts as touching. */
const GR4_GRAZE = 2;

/** Nothing gets through: rock, bedrock, and the sides and floor of the mine. The sky over the depot is open. */
function gr4Shut(s: Goldrush2State, x: number, y: number): boolean {
  if (x < 0 || x >= GR2_COLS || y >= s.rows) return true;
  if (y < 0) return false;
  const cell = s.grid[y * GR2_COLS + x]!;
  return cell === GR2_ROCK || cell === GR2_BED;
}
/** Where the digger is (its middle, in 22nds of a cell) and how far it reaches along its heading. Read by the picture too. */
export interface Gr4Body {
  x: number;
  y: number;
  dx: number;
  dy: number;
  /** Behind its middle; the collar's front and the drill's tip ahead of it. */
  back: number;
  front: number;
  tip: number;
}
export function gr4Body(s: Goldrush2State): Gr4Body {
  const dx = DX[s.face]!;
  const dy = DY[s.face]!;
  const ax = s.at % GR2_COLS;
  const ay = Math.floor(s.at / GR2_COLS);
  const left = s.busy > s.tick && s.moveTicks > 0 ? Math.floor((GR4_CELL * (s.busy - s.tick)) / s.moveTicks) : 0;
  const fx = (s.from % GR2_COLS) - ax;
  const fy = Math.floor(s.from / GR2_COLS) - ay;
  // Against rock the drill slides back into its collar, and the body gives way until the collar stands at the face.
  const wall = left + (gr4Shut(s, ax + dx, ay + dy) ? 11 : gr4Shut(s, ax + dx * 2, ay + dy * 2) ? 33 : 99);
  const size = dy ? GR4_UPRIGHT : GR4_ACROSS;
  const shift = Math.max(0, size.front - wall);
  return {
    x: ax * GR4_CELL + 11 + fx * left, y: ay * GR4_CELL + 11 + fy * left, dx, dy,
    back: size.back + shift, front: size.front - shift, tip: Math.min(size.tip, wall),
  };
}
/** Whether a box (its middle and its halves) and the digger cross by more than `graze`. */
export function gr4Touches(b: Gr4Body, x: number, y: number, hx: number, hy: number, graze: number): boolean {
  const u = (x - b.x) * b.dx + (y - b.y) * b.dy;
  const v = Math.abs(b.dy ? x - b.x : y - b.y);
  const hu = b.dy ? hy : hx;
  const hv = b.dy ? hx : hy;
  if (Math.min(u + hu, b.front) - Math.max(u - hu, -b.back) > graze && GR4_HALF + hv - v > graze) return true;
  // The drill: as wide as the body at its root, a point at its tip.
  const from = Math.max(u - hu, b.front);
  if (Math.min(u + hu, b.tip) - from <= graze) return false;
  return 1 + Math.floor((12 * (b.tip - from)) / GR4_CELL) + hv - v > graze;
}
const cellBox = (b: Gr4Body, c: number, half: number, graze: number): boolean =>
  gr4Touches(b, (c % GR2_COLS) * GR4_CELL + 11, Math.floor(c / GR2_COLS) * GR4_CELL + 11, half, half, graze);

/** goldrushRev 4: every find the digger touches comes aboard. One in the ground leaves earth behind it, so nothing over it is loosened. */
function touch(s: Goldrush2State): void {
  const b = gr4Body(s);
  const ax = s.at % GR2_COLS;
  const ay = Math.floor(s.at / GR2_COLS);
  for (let y = Math.max(0, ay - 3); y <= Math.min(s.rows - 1, ay + 3); y++) {
    for (let x = Math.max(0, ax - 3); x <= Math.min(GR2_COLS - 1, ax + 3); x++) {
      const c = y * GR2_COLS + x;
      const cell = s.grid[c]!;
      if (cell < GR2_GEM) continue;
      const [hx, hy] = GR4_FIND_HALF[cell - GR2_GEM]!;
      if (!gr4Touches(b, x * GR4_CELL + 11, y * GR4_CELL + 11, hx, hy, 1)) continue;
      const free = s.loose.some((l) => l.c === c) || Boolean(s.fell?.includes(c));
      s.grid = s.grid.slice();
      s.grid[c] = free ? GR2_EMPTY : GR2_SOIL;
      if (free) {
        s.loose = s.loose.filter((l) => l.c !== c);
        if (s.fell) s.fell = s.fell.filter((q) => q !== c);
        s.dirty = 1;
      }
      collect(s, cell, c);
    }
  }
}

export function goldrush2Init(seed: number, levelName?: Level | null, rev: GoldrushDepotRev = GOLDRUSH_REV_DEPOT): Goldrush2State {
  const level = goldrush2LevelOf(levelName);
  const lv = goldrush2RulesFor(rev).levels[level];
  return {
    rev, gr2: 1, tick: 0, level, rows: lv.rows, grid: goldrush2Cave(seed, level, rev), loose: [], charges: [], dirty: 1,
    at: GR2_DEPOT, from: GR2_DEPOT, busy: 0, moveTicks: 0, face: GR2_RIGHT, want: 0, wantAt: 0, queued: 0,
    hull: 2, out: 0, recover: 0, tnt: lv.tnt, carried: 0, load: 0, banked: 0, trips: 0, gems: 0, crates: 0, blasts: 0, chained: 0,
    damages: 0, lost: 0, lostValue: 0, recoveries: 0, deepest: 0, ended: 0, endTick: 0, acted: 0, pops: [],
    ...(rev === GOLDRUSH_REV_SIZE ? { face: GR2_DOWN, fell: [] } : {}),
  };
}

export function isGoldrush2(state: unknown): state is Goldrush2State {
  return Boolean(state) && (state as { gr2?: number }).gr2 === 1;
}

/* ================================ Rules ================================ */

function pop(s: Goldrush2State, k: number, c: number, n = 0): void {
  s.pops = [...(s.pops.length >= 14 ? s.pops.slice(s.pops.length - 13) : s.pops), { t: s.tick, k, c, n }];
}

/** Whatever is in the cell goes aboard (a gem or a crate). */
function collect(s: Goldrush2State, cell: number, c: number): void {
  if (gr2IsGem(cell)) {
    const value = gr2GemValue(cell, s.rev);
    s.carried += 1;
    s.gems += 1;
    s.load += value;
    pop(s, 1, c, value);
  } else if (cell === GR2_CRATE) {
    const more = goldrush2RulesFor(s.rev).levels[s.level].crateTnt;
    s.crates += 1;
    s.tnt += more;
    pop(s, 12, c, more);
  }
}

/** The load is gone and the vehicle is on its way back to the depot. */
function toDepot(s: Goldrush2State): void {
  s.lostValue += s.load;
  s.carried = 0;
  s.load = 0;
  s.out = s.tick + GR2_RESPAWN_TICKS;
  s.recover = 0;
  s.queued = 0;
  s.dirty = 1;
}

function destroy(s: Goldrush2State): void {
  pop(s, 7, s.at, s.load);
  s.lost += 1;
  toDepot(s);
}

function vehicleTicks(s: Goldrush2State, ticks: number): number {
  return s.hull < 2 ? Math.floor((ticks * GR2_DAMAGE_NUM) / GR2_DAMAGE_DEN) : ticks;
}

function move(s: Goldrush2State): void {
  const dir = s.queued || (s.want && s.tick - s.wantAt >= GR2_REPEAT_TICKS ? s.want : 0);
  if (!dir) return;
  s.queued = 0;
  const W = GR2_COLS;
  const nx = (s.at % W) + DX[dir]!;
  const ny = Math.floor(s.at / W) + DY[dir]!;
  if (dir === GR2_LEFT || dir === GR2_RIGHT || s.rev === GOLDRUSH_REV_SIZE) s.face = dir;
  if (nx < 0 || nx >= W || ny < 0 || ny >= s.rows) return;
  const target = ny * W + nx;
  const cell = s.grid[target]!;
  if (cell === GR2_ROCK || cell === GR2_BED) return;
  const ticks = vehicleTicks(s, cell === GR2_EMPTY ? GR2_WALK_TICKS : goldrush2RulesFor(s.rev).digTicks[goldrush2LayerOf(ny, s.rows)]!);
  if (cell !== GR2_EMPTY) {
    s.grid = s.grid.slice();
    s.grid[target] = GR2_EMPTY;
    if (cell === GR2_SOIL) pop(s, 2, target);
    else {
      s.loose = s.loose.filter((l) => l.c !== target);
      collect(s, cell, target);
    }
  }
  s.from = s.at;
  s.at = target;
  s.busy = s.tick + ticks;
  s.moveTicks = ticks;
  s.dirty = 1;
  s.deepest = Math.max(s.deepest, ny);
}

const inBlast = (a: number, b: number): boolean =>
  Math.abs((a % GR2_COLS) - (b % GR2_COLS)) <= GR2_BLAST_RADIUS && Math.abs(Math.floor(a / GR2_COLS) - Math.floor(b / GR2_COLS)) <= GR2_BLAST_RADIUS;

/** Fuses burn; a blast sets off every charge in reach on the same tick, then the vehicle takes the blasts it is in. */
function fuses(s: Goldrush2State): void {
  if (!s.charges.length) return;
  const charges = s.charges.map((c) => ({ c: c.c, t: c.t - 1 }));
  const going = charges.filter((c) => c.t <= 0);
  if (!going.length) {
    s.charges = charges;
    return;
  }
  const lit = going.length;
  for (let i = 0; i < going.length; i++) for (const c of charges) if (!going.includes(c) && inBlast(going[i]!.c, c.c)) going.push(c);
  s.charges = charges.filter((c) => !going.includes(c));
  s.chained += going.length - lit;
  s.blasts += going.length;
  s.grid = s.grid.slice();
  s.dirty = 1;
  let hits = 0;
  const body = s.rev === GOLDRUSH_REV_SIZE ? gr4Body(s) : null;
  for (const b of going) {
    pop(s, 5, b.c, going.length);
    if (!s.out && (body ? cellBox(body, b.c, GR4_CELL * GR2_BLAST_RADIUS + 11, GR4_GRAZE) : inBlast(b.c, s.at))) hits += 1;
    const bx = b.c % GR2_COLS;
    const by = Math.floor(b.c / GR2_COLS);
    for (let y = Math.max(0, by - GR2_BLAST_RADIUS); y <= Math.min(s.rows - 1, by + GR2_BLAST_RADIUS); y++) {
      for (let x = Math.max(0, bx - GR2_BLAST_RADIUS); x <= Math.min(GR2_COLS - 1, bx + GR2_BLAST_RADIUS); x++) {
        const c = y * GR2_COLS + x;
        if (s.grid[c] === GR2_SOIL || s.grid[c] === GR2_ROCK) s.grid[c] = GR2_EMPTY;
      }
    }
  }
  s.loose = s.loose.filter((l) => s.grid[l.c] !== GR2_EMPTY);
  if (!hits) return;
  s.damages += hits;
  s.hull -= hits;
  if (s.hull <= 0) destroy(s);
  else pop(s, 6, s.at);
}

/** Loose things: what has nothing under it shakes, then falls. The bottom row first. */
function falls(s: Goldrush2State): void {
  const W = GR2_COLS;
  const here = s.out ? -1 : s.at;
  /** A cell is held up by anything solid under it; the vehicle holds up a rock that is not already falling. */
  const held = (c: number, falling: boolean): boolean => {
    const b = c + W;
    if (b >= s.grid.length || s.grid[b] !== GR2_EMPTY) return true;
    return b === here && !falling && s.grid[c] === GR2_ROCK;
  };
  if (s.dirty) {
    s.dirty = 0;
    let added = false;
    const known = new Set(s.loose.map((l) => l.c));
    const next = s.loose.slice();
    for (let c = W; c < s.grid.length - W; c++) {
      if (!loose(s.grid[c]!) || known.has(c) || held(c, false)) continue;
      next.push({ c, st: 1, t: GR2_WOBBLE_TICKS });
      pop(s, 11, c);
      added = true;
    }
    if (added) s.loose = next.sort((a, b) => b.c - a.c);
  }
  if (!s.loose.length) return;
  const out: Goldrush2Loose[] = [];
  const body = s.rev === GOLDRUSH_REV_SIZE && !s.out ? gr4Body(s) : null;
  let copied = false;
  for (const l of s.loose) {
    let { c, st, t } = l;
    if (st === 1) {
      if (held(c, false)) continue;
      t -= 1;
      if (t > 0) {
        out.push({ c, st, t });
        continue;
      }
      st = 2;
      t = GR2_FALL_TICKS;
      out.push({ c, st, t });
      continue;
    }
    t -= 1;
    if (t > 0) {
      out.push({ c, st, t });
      continue;
    }
    if (held(c, true)) {
      pop(s, 3, c);
      continue;
    }
    const kind = s.grid[c]!;
    if (!copied) {
      s.grid = s.grid.slice();
      copied = true;
    }
    s.grid[c] = GR2_EMPTY;
    s.dirty = 1;
    const b = c + W;
    if (b === here && !s.out) {
      if (kind !== GR2_ROCK) {
        collect(s, kind, b);
        continue;
      }
      s.grid[b] = kind;
      destroy(s);
    } else {
      s.grid[b] = kind;
      if (body && !s.out && kind === GR2_ROCK && cellBox(body, b, 11, GR4_GRAZE)) destroy(s);
      if (s.fell) s.fell = [...s.fell.filter((q) => q !== c && q !== b), ...(kind === GR2_ROCK ? [] : [b])];
    }
    c = b;
    if (b + W >= s.grid.length || (s.grid[b + W] !== GR2_EMPTY)) pop(s, 3, b);
    else out.push({ c, st: 2, t: GR2_FALL_TICKS });
  }
  s.loose = out.sort((a, b) => b.c - a.c);
}

/** The depot banks what is aboard and repairs the vehicle. */
function depot(s: Goldrush2State): void {
  if (s.out || s.at !== GR2_DEPOT) return;
  if (s.hull < 2) {
    s.hull = 2;
    pop(s, 14, s.at);
  }
  if (!s.carried) return;
  s.banked += s.load;
  s.trips += 1;
  pop(s, 8, s.at, s.load);
  s.carried = 0;
  s.load = 0;
}

export function goldrush2Step(prev: Goldrush2State, input: ArcadeInputEvent | null): Goldrush2State {
  if (prev.ended) return prev;
  const s: Goldrush2State = { ...prev, tick: prev.tick + 1 };
  if (input && input.k === GR2_INPUT) {
    const a = input.a;
    s.acted = 1;
    if (a >= GR2_UP && a <= GR2_LEFT) {
      s.want = a;
      s.wantAt = s.tick;
      if (!s.out) s.queued = a;
    } else if (a === GR2_RELEASE) {
      s.want = 0;
    } else if (a === GR2_TNT) {
      if (!s.out && s.tnt > 0 && !s.charges.some((c) => c.c === s.at)) {
        s.tnt -= 1;
        s.charges = [...s.charges, { c: s.at, t: GR2_FUSE_TICKS }];
        pop(s, 13, s.at);
      }
    } else if (a === GR2_RECOVER) {
      if (!s.out && !s.recover) s.recover = s.tick;
    } else if (a === GR2_RECOVER_OFF) {
      s.recover = 0;
    }
  }
  if (s.recover && !s.out && s.tick - s.recover >= GR2_RECOVER_TICKS) {
    pop(s, 15, s.at, s.load);
    s.recoveries += 1;
    toDepot(s);
  }
  if (s.out && s.tick >= s.out) {
    s.out = 0;
    s.at = GR2_DEPOT;
    s.from = GR2_DEPOT;
    s.busy = s.tick;
    s.hull = 2;
    s.dirty = 1;
    if (s.rev === GOLDRUSH_REV_SIZE) s.face = GR2_DOWN;
  }
  if (!s.out && s.busy <= s.tick) move(s);
  if (!s.out && s.rev === GOLDRUSH_REV_SIZE) touch(s);
  fuses(s);
  if (s.loose.length || s.dirty) falls(s);
  const buzzer = s.tick >= GR2_RUN_TICKS;
  // The depot takes the load as the vehicle arrives; a move onto it already made at the buzzer still counts.
  if (s.busy <= s.tick || buzzer) depot(s);
  if (s.banked >= STD_MAX || buzzer) {
    s.ended = s.banked >= STD_MAX ? 1 : 2;
    s.endTick = s.tick;
    pop(s, 9, s.at);
  }
  return s;
}

/* ================================ Scoring ================================ */

export const GOLDRUSH2_STD_SPEC: StdSpec = {
  field: "goldrushRev",
  rev: GOLDRUSH_REV_DEPOT,
  parts: [
    { key: "core", label: "Banked", max: STD_MAX, of: STD_MAX, item: "point of value", items: "points of value", how: "a point for every point of gem value you bring back to the depot (gems are worth 1, 3, 5 or 10, more the deeper they lie)" },
  ],
};

/** goldrushRev 3's: the same one part, on the deep dig's gem values. */
export const GOLDRUSH3_STD_SPEC: StdSpec = {
  ...GOLDRUSH2_STD_SPEC,
  rev: GOLDRUSH_REV_DEEP,
  parts: [{ ...GOLDRUSH2_STD_SPEC.parts[0]!, how: "a point for every point of gem value you bring back to the depot (gems are worth 2, 6, 15 or 30, more the deeper they lie)" }],
};

/** goldrushRev 4's: the same one part, on its own gem values. */
export const GOLDRUSH4_STD_SPEC: StdSpec = {
  ...GOLDRUSH2_STD_SPEC,
  rev: GOLDRUSH_REV_SIZE,
  parts: [{ ...GOLDRUSH2_STD_SPEC.parts[0]!, how: "a point for every point of gem value you bring back to the depot (gems are worth 5, 10, 15 or 25, more the deeper they lie)" }],
};
/** The spec a revision scores on. */
export const goldrush2SpecOf = (rev?: number): StdSpec => (rev === GOLDRUSH_REV_SIZE ? GOLDRUSH4_STD_SPEC : rev === GOLDRUSH_REV_DEEP ? GOLDRUSH3_STD_SPEC : GOLDRUSH2_STD_SPEC);

export function goldrush2StdParts(state: Goldrush2State): StdPart[] | null {
  if (!isGoldrush2(state)) return null;
  return [stdPart(goldrush2SpecOf(state.rev), "core", stdLine(STD_MAX, state.banked, STD_MAX), `${state.banked} banked in ${state.trips} ${state.trips === 1 ? "trip" : "trips"}`)];
}

export function goldrush2Score(state: Goldrush2State): number {
  return stdScore(goldrush2StdParts(state) ?? [], Boolean(state.acted));
}

/* ============================== Checkpoints ============================== */

export const GR2_CHECKPOINT_INTERVAL = 300;
export const GR2_CHECKPOINT_KEYS = ["tick", "banked", "load", "checksum"] as const;
export interface Goldrush2Checkpoint {
  tick: number;
  banked: number;
  load: number;
  checksum: number;
}

export function goldrush2Checksum(s: Goldrush2State): number {
  const moving: number[] = [];
  for (const l of s.loose) moving.push(l.c, l.st, l.t);
  const charges: number[] = [];
  for (const c of s.charges) charges.push(c.c, c.t);
  return hashInts([
    ...(s.rev === GOLDRUSH_REV_SIZE ? [s.face, hashInts(s.fell ?? [])] : []),
    s.tick, s.at, s.from, s.busy, s.want, s.wantAt, s.queued, s.hull, s.out, s.recover, s.tnt, s.carried, s.load, s.banked, s.trips,
    s.crates, s.blasts, s.chained, s.lost, s.recoveries, s.ended, s.acted, hashInts(s.grid), hashInts(moving), hashInts(charges),
  ]);
}

export function goldrush2Checkpoint(s: Goldrush2State): Goldrush2Checkpoint {
  return { tick: s.tick, banked: s.banked, load: s.load, checksum: goldrush2Checksum(s) };
}

/* ================================ Game ================================ */

export const GR2_INPUT_RANGES = [inputRange(GR2_INPUT, [GR2_RELEASE, GR2_RECOVER_OFF])] as const;

const games = new Map<string, ArcadeGame<Goldrush2State, ArcadeInputEvent | null>>();

/** Gold Rush goldrushRev 2 (or 3 or 4, when asked) at a level (Normal when absent). */
export function goldrush2GameFor(levelName?: Level | null, rev: GoldrushDepotRev = GOLDRUSH_REV_DEPOT): ArcadeGame<Goldrush2State, ArcadeInputEvent | null> {
  const level = goldrush2LevelOf(levelName);
  const key = `${rev}/${level}`;
  let g = games.get(key);
  if (!g) {
    g = {
      key: "goldrush",
      runTicks: GR2_RUN_TICKS,
      init: (seed: number) => goldrush2Init(seed, level, rev),
      step: goldrush2Step,
      isOver: (state) => state.ended !== 0,
      score: goldrush2Score,
      draw: () => {},
      inputRanges: GR2_INPUT_RANGES,
    };
    games.set(key, g);
  }
  return g;
}
