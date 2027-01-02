/**
 * Ricochet, the ninja wall-climb (`ricoRev 2`, 1 Nov 2026; docs/arcade-standard/ricochet.md). Unstamped Ricochet
 * puzzles keep the old ball-and-spikes shaft (ricochet.ts), which replays and scores exactly as before.
 *
 * A ninja clings to one of two temple walls and slides slowly down; a tap leaps across the gap to the other wall on
 * an arc, and a second tap in the air is the one double jump of that leap (new upward speed and a short hang, the
 * sideways travel paused for NINJA_HANG ticks). Moss patches make the ninja slide fast; ice patches give no grip at
 * all (leap at once). Katanas stuck in the walls and shurikens crossing the gap on seeded paths knock the ninja down
 * NINJA_KNOCK px with a 1 s stun (no game over). Coins sit along good arcs, gold lanterns on the walls (some sliding
 * slowly up and down), scrolls (rare) at the top of double-jump lines. 60 s, the old Ricochet's round length.
 *
 * The whole tower is dealt in the sim from the seed (ninjaDeal) and is its own proof: the deal plans a route (the
 * witness: which landings wait, which leaps double jump), lays every coin, lantern and scroll on that route and
 * every hazard clear of it, then plays the witness through the real step and keeps the deal only if it collects
 * every item, takes no hit and climbs at least NINJA_CORE_FULL_M metres (else the next attempt's seed). So a perfect
 * run reaches 200 on every dealt tower. Nothing random is drawn during play.
 *
 * Coordinates: x in whole px (world 390 wide), heights in 1/256 px above the floor (y up). Integer maths only.
 *
 * Scoring (the arcade standard, 200 in all): height climbed 130 on a straight line, full at NINJA_CORE_FULL_M metres
 * (the near-flawless skill-band median); coins 30 split across NINJA_COINS; lanterns 20 across NINJA_LANTERNS;
 * scrolls 20 across NINJA_SCROLLS. A hit costs only the height and time it takes. Any input scores at least 1.
 */
import { clampInt, inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdLine, stdPart, stdScore, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, type BandParts } from "./scoreBands";
import { ocExtraOf, withOvercharge, type OcFields } from "./overcharge";

/* ============================== Constants ============================== */

export const NINJA_REV = 2;
export const NINJA_WORLD_W = 390;
export const NINJA_WORLD_H = 730;
export const NINJA_RUN_SECONDS = 60;
export const NINJA_RUN_TICKS = NINJA_RUN_SECONDS * 60;
export const NINJA_INPUT_TAP = 1;

/**
 * The walls' inner faces (px), the ninja's body (a box NINJA_HW × NINJA_HH either side of its centre: the Joulz hero in
 * ninja gear is drawn inside it, so what you see is what is hit) and the cling x on each wall.
 */
export const NINJA_WALL_L = 70;
export const NINJA_WALL_R = 320;
export const NINJA_HW = 13;
export const NINJA_HH = 26;
export const NINJA_CLING_X = [NINJA_WALL_L + NINJA_HW, NINJA_WALL_R - NINJA_HW] as const;

/**
 * The ninja's body box and what follows from it: the half sizes, the cling x on each wall, the height it stands at on
 * the floor (its centre, feet on the floor) and the wall-to-wall gap a leap crosses. ricoRev 2 and 3 use NINJA_BODY
 * (13 × 26 either side); Moon Climb's ricoRev 4 (the bigger ninja, 15 Nov 2026) uses MOON_BIG_BODY. Pure data.
 */
export interface NinjaBody {
  hw: number;
  hh: number;
  clingX: readonly [number, number];
  /** The centre's height standing on the floor, 1/256 px. */
  start: number;
  /** clingX[1] − clingX[0]. */
  gap: number;
}
function makeBody(hw: number, hh: number): NinjaBody {
  const clingX = [NINJA_WALL_L + hw, NINJA_WALL_R - hw] as const;
  return { hw, hh, clingX, start: (hh + 4) * 256, gap: clingX[1] - clingX[0] };
}
export const NINJA_BODY: NinjaBody = makeBody(NINJA_HW, NINJA_HH);

/** A leap: NINJA_LEAP_TICKS of sideways travel; upward speed and gravity in 1/256 px a tick (about +108 px a leap). */
export const NINJA_LEAP_TICKS = 26;
export const NINJA_VY0 = 2304;
export const NINJA_G = 92;
/** The double jump: this upward speed, and the sideways travel paused this many ticks (the hang). */
export const NINJA_DJ_VY = 1792;
export const NINJA_HANG = 10;

/** Cling slides, 1/256 px a tick: stone, moss, ice. */
export const NINJA_SLIDE = [96, 640, 1408] as const;
export const SURF_STONE = 0;
export const SURF_MOSS = 1;
export const SURF_ICE = 2;

/** The ninja stands on the floor here (its centre's height, feet on the floor); height climbed is measured from it. */
export const NINJA_START = (NINJA_HH + 4) * 256;
/** A hit: knocked down this far (px) over the first NINJA_FALL_TICKS of a NINJA_STUN-tick stun; then a grace. */
export const NINJA_KNOCK = 120;
export const NINJA_STUN = 60;
export const NINJA_FALL_TICKS = 20;
export const NINJA_GRACE = 45;
export const NINJA_PX_PER_M = 40;

/** Katanas: the blade runs this far from the wall face, this thick (px); the guard sits at the wall. */
export const KATANA_LEN = 48;
export const KATANA_HALF = 4;
/** Shurikens: radius (px, the drawn star's points); they cross between these x (px). A hit is the body box within 1 px of a point. */
export const SHURIKEN_R = 11;
export const SHURIKEN_X0 = NINJA_WALL_L + 12;
export const SHURIKEN_X1 = NINJA_WALL_R - 12;

export const COIN_R = 8;
export const LANTERN_R = 11;
export const SCROLL_R = 10;

/** Fixed item counts on every tower (the arcade rule: every run deals the same count of scoring items). */
export const NINJA_COINS = 60;
export const NINJA_LANTERNS = 10;
export const NINJA_SCROLLS = 4;

export const NINJA_CORE_MAX = 130;
export const NINJA_COINS_MAX = 30;
export const NINJA_LANTERNS_MAX = 20;
export const NINJA_SCROLLS_MAX = 20;
/**
 * The core is full at this many metres climbed: the near-flawless skill-band median (`bun scripts/ninja-bands.ts`,
 * docs/arcade-standard/ricochet.md). Every dealt tower's witness reaches it (ninjaDeal).
 */
export const NINJA_CORE_FULL_M = 241;
/** The core's straight line (LIVE_BANDS and arcade-help-bands-check read it). */
export const NINJA_V2_BAND_CURVE = bandCurve([0, NINJA_CORE_FULL_M], [0, NINJA_CORE_MAX]);

export const NINJA_STD_SPEC: StdSpec = {
  field: "ricoRev",
  rev: NINJA_REV,
  parts: [
    { key: "core", label: "Height", max: NINJA_CORE_MAX, of: NINJA_CORE_FULL_M, item: "metre", how: `a straight line, full at ${NINJA_CORE_FULL_M} metres climbed` },
    { key: "coins", label: "Coins", max: NINJA_COINS_MAX, of: NINJA_COINS, item: "coin", how: `shared across ${NINJA_COINS} coins` },
    { key: "lanterns", label: "Lanterns", max: NINJA_LANTERNS_MAX, of: NINJA_LANTERNS, item: "lantern", how: `2 for each of ${NINJA_LANTERNS} gold lanterns` },
    { key: "scrolls", label: "Scrolls", max: NINJA_SCROLLS_MAX, of: NINJA_SCROLLS, item: "scroll", how: `5 for each of ${NINJA_SCROLLS} scrolls` },
  ],
};

/* ================================ Tower ================================ */

export interface NinjaKatana {
  wall: number;
  /** The blade's centre line, px above the floor. */
  y: number;
}
export interface NinjaShuriken {
  /** Height at the left end and the rise to the right end (px); one crossing takes `period` ticks; `phase` offsets it. */
  y0: number;
  dy: number;
  period: number;
  phase: number;
}
export interface NinjaPatch {
  wall: number;
  kind: number;
  /** px above the floor. */
  lo: number;
  hi: number;
}
export interface NinjaPoint {
  x: number;
  y: number;
}
export interface NinjaLantern {
  wall: number;
  /** px; the lantern's centre is base + amp × tri(tick + phase, period) (amp 0: fixed). */
  base: number;
  amp: number;
  period: number;
  phase: number;
}

export interface NinjaTower {
  katanas: NinjaKatana[];
  shurikens: NinjaShuriken[];
  patches: NinjaPatch[];
  coins: NinjaPoint[];
  lanterns: NinjaLantern[];
  scrolls: NinjaPoint[];
}

/** A triangle wave in 1/1024 from -1024 to 1024 over `period` ticks (integer). */
export function ninjaTri(t: number, period: number): number {
  const p = ((t % period) + period) % period;
  const half = Math.max(1, period >> 1);
  return p < half ? -1024 + Math.trunc((2048 * p) / half) : 1024 - Math.trunc((2048 * (p - half)) / Math.max(1, period - half));
}

/** Where a shuriken is on a tick (px). */
export function shurikenAt(s: NinjaShuriken, tick: number): NinjaPoint {
  const cycle = 2 * s.period;
  const p = (((tick + s.phase) % cycle) + cycle) % cycle;
  const u = p < s.period ? p : cycle - p;
  return {
    x: SHURIKEN_X0 + Math.trunc(((SHURIKEN_X1 - SHURIKEN_X0) * u) / s.period),
    y: s.y0 + Math.trunc((s.dy * u) / s.period),
  };
}

/** Where a lantern is on a tick (px). */
export function lanternAt(l: NinjaLantern, tick: number): NinjaPoint {
  const y = l.amp === 0 ? l.base : l.base + Math.trunc((l.amp * ninjaTri(tick + l.phase, l.period)) / 1024);
  return { x: l.wall === 0 ? NINJA_WALL_L + LANTERN_R + 3 : NINJA_WALL_R - LANTERN_R - 3, y };
}

/** The wall surface at a height (px). */
export function ninjaSurface(patches: readonly NinjaPatch[], wall: number, ypx: number): number {
  for (const p of patches) {
    if (p.lo > ypx) break;
    if (p.wall === wall && ypx <= p.hi) return p.kind;
  }
  return SURF_STONE;
}

/* ================================ State ================================ */

export const MODE_CLING = 0;
export const MODE_FLIGHT = 1;
export const MODE_STUN = 2;

export interface NinjaState {
  tick: number;
  rev: number;
  std: number;
  tower: NinjaTower;
  /** The wall clung to, or (in flight) the wall the leap is heading for. */
  wall: number;
  mode: number;
  /** px. */
  x: number;
  /** 1/256 px above the floor; vy the same per tick (+ up). */
  y: number;
  vy: number;
  /** Flight: sideways ticks done, the x the leap started at, hang ticks left, the double jump used (0/1). */
  prog: number;
  fromX: number;
  hang: number;
  dj: number;
  /** Stun ticks left, the height the knock ends at, grace ticks left (no hit while > 0). */
  stun: number;
  knockTo: number;
  safe: number;
  best: number;
  /** Collected flags (0/1), one per item, in the tower's order. */
  gotCoins: number[];
  gotLanterns: number[];
  gotScrolls: number[];
  coins: number;
  lanterns: number;
  scrolls: number;
  hits: number;
  leaps: number;
  djs: number;
  acted: number;
  ended: number;
  /** Display only: the tick of the last hit, item taken and landing. */
  hitTick: number;
  pickTick: number;
  landTick: number;
}

/** Height climbed (px) from the floor's standing height of the state's own body (rev 4's bigger ninja stands higher). */
export function ninjaClimbedPx(state: Pick<NinjaState, "best"> & { rev?: number }): number {
  return Math.max(0, Math.trunc((state.best - ninjaBodyFor(state.rev).start) / 256));
}

export function ninjaMetres(state: Pick<NinjaState, "best"> & { rev?: number }): number {
  return Math.trunc(ninjaClimbedPx(state) / NINJA_PX_PER_M);
}

function freshState(tower: NinjaTower): NinjaState {
  return {
    tick: 0, rev: NINJA_REV, std: 1, tower,
    wall: 0, mode: MODE_CLING, x: NINJA_CLING_X[0], y: NINJA_START, vy: 0,
    prog: 0, fromX: NINJA_CLING_X[0], hang: 0, dj: 0,
    stun: 0, knockTo: NINJA_START, safe: 0, best: NINJA_START,
    gotCoins: tower.coins.map(() => 0), gotLanterns: tower.lanterns.map(() => 0), gotScrolls: tower.scrolls.map(() => 0),
    coins: 0, lanterns: 0, scrolls: 0, hits: 0, leaps: 0, djs: 0, acted: 0, ended: 0,
    hitTick: -999, pickTick: -999, landTick: -999,
  };
}

/** Movement only (no hazards or items): the input, then one tick of motion. Shared by the run and the deal's planner. */
function move(s: NinjaState, tapped: boolean): void {
  if (s.mode === MODE_STUN) {
    s.stun -= 1;
    if (s.y > s.knockTo) s.y = Math.max(s.knockTo, s.y - Math.trunc((NINJA_KNOCK * 256) / NINJA_FALL_TICKS));
    if (s.stun <= 0) {
      s.mode = MODE_CLING;
      s.vy = 0;
    }
    return;
  }
  if (tapped) {
    if (s.mode === MODE_CLING) {
      s.mode = MODE_FLIGHT;
      s.fromX = s.x;
      s.wall = 1 - s.wall;
      s.prog = 0;
      s.hang = 0;
      s.dj = 0;
      s.vy = NINJA_VY0;
      s.leaps += 1;
    } else if (s.mode === MODE_FLIGHT && s.dj === 0) {
      s.dj = 1;
      s.vy = NINJA_DJ_VY;
      s.hang = NINJA_HANG;
      s.djs += 1;
    }
  }
  if (s.mode === MODE_FLIGHT) {
    s.vy -= NINJA_G;
    s.y += s.vy;
    if (s.y < NINJA_START) s.y = NINJA_START;
    if (s.hang > 0) s.hang -= 1;
    else s.prog += 1;
    const toX = NINJA_CLING_X[s.wall]!;
    s.x = s.fromX + Math.trunc(((toX - s.fromX) * s.prog) / NINJA_LEAP_TICKS);
    if (s.prog >= NINJA_LEAP_TICKS) {
      s.x = toX;
      s.mode = MODE_CLING;
      s.vy = 0;
      s.landTick = s.tick;
    }
    return;
  }
  // Clinging: slide by the surface under the ninja.
  const kind = ninjaSurface(s.tower.patches, s.wall, s.y >> 8);
  s.y = Math.max(NINJA_START, s.y - NINJA_SLIDE[kind]!);
}

/** Squared distance (px) from a point to the ninja's body box centred at (x, ypx); 0 inside it. */
export function ninjaBoxD2(x: number, ypx: number, px: number, py: number, b: NinjaBody = NINJA_BODY): number {
  const dx = Math.max(0, Math.abs(px - x) - b.hw);
  const dy = Math.max(0, Math.abs(py - ypx) - b.hh);
  return dx * dx + dy * dy;
}

/** True when the ninja's body box at (x, ypx), grown by `slack`, overlaps this katana's blade. */
export function katanaTouches(k: NinjaKatana, x: number, ypx: number, slack = 0, b: NinjaBody = NINJA_BODY, len = KATANA_LEN, half = KATANA_HALF): boolean {
  const x0 = k.wall === 0 ? NINJA_WALL_L : NINJA_WALL_R - len;
  const x1 = k.wall === 0 ? NINJA_WALL_L + len : NINJA_WALL_R;
  return x + b.hw + slack > x0 && x - b.hw - slack < x1 && ypx + b.hh + slack > k.y - half && ypx - b.hh - slack < k.y + half;
}

export function shurikenTouches(sh: NinjaShuriken, tick: number, x: number, ypx: number, slack = 0, b: NinjaBody = NINJA_BODY, star = SHURIKEN_R): boolean {
  if (Math.abs(ypx - sh.y0 - (sh.dy >> 1)) > Math.abs(sh.dy) + 80) return false;
  const p = shurikenAt(sh, tick);
  const r = star - 1 + slack;
  return ninjaBoxD2(x, ypx, p.x, p.y, b) < r * r;
}

/** The first hazard hit at this tick, or false. Katanas and shurikens are listed by height; only the near ones are tested. */
function hazardHit(s: NinjaState, b: NinjaBody = NINJA_BODY): boolean {
  const ypx = s.y >> 8;
  for (const k of s.tower.katanas) {
    if (k.y < ypx - 70) continue;
    if (k.y > ypx + 70) break;
    if (katanaTouches(k, s.x, ypx, 0, b)) return true;
  }
  for (const sh of s.tower.shurikens) {
    if (Math.min(sh.y0, sh.y0 + sh.dy) > ypx + 70) break;
    if (shurikenTouches(sh, s.tick, s.x, ypx, 0, b)) return true;
  }
  return false;
}

function collect(s: NinjaState, b: NinjaBody = NINJA_BODY): void {
  const ypx = s.y >> 8;
  const t = s.tower;
  for (let i = 0; i < t.coins.length; i++) {
    const c = t.coins[i]!;
    if (c.y > ypx + 70) break;
    if (s.gotCoins[i] || c.y < ypx - 70) continue;
    if (ninjaBoxD2(s.x, ypx, c.x, c.y, b) < COIN_R ** 2) {
      s.gotCoins = s.gotCoins.slice();
      s.gotCoins[i] = 1;
      s.coins += 1;
      s.pickTick = s.tick;
    }
  }
  for (let i = 0; i < t.lanterns.length; i++) {
    if (s.gotLanterns[i]) continue;
    const p = lanternAt(t.lanterns[i]!, s.tick);
    if (Math.abs(p.y - ypx) > 70) continue;
    if (ninjaBoxD2(s.x, ypx, p.x, p.y, b) < LANTERN_R ** 2) {
      s.gotLanterns = s.gotLanterns.slice();
      s.gotLanterns[i] = 1;
      s.lanterns += 1;
      s.pickTick = s.tick;
    }
  }
  for (let i = 0; i < t.scrolls.length; i++) {
    if (s.gotScrolls[i]) continue;
    const c = t.scrolls[i]!;
    if (Math.abs(c.y - ypx) > 70) continue;
    if (ninjaBoxD2(s.x, ypx, c.x, c.y, b) < SCROLL_R ** 2) {
      s.gotScrolls = s.gotScrolls.slice();
      s.gotScrolls[i] = 1;
      s.scrolls += 1;
      s.pickTick = s.tick;
    }
  }
}

function step(state: NinjaState, input: ArcadeInputEvent | null): NinjaState {
  if (state.ended) return state;
  const s: NinjaState = { ...state, tick: state.tick + 1 };
  const tapped = input !== null && input.k === NINJA_INPUT_TAP;
  if (tapped) s.acted = 1;
  move(s, tapped);
  if (s.safe > 0) s.safe -= 1;
  else if (s.mode !== MODE_STUN && hazardHit(s)) {
    // Knocked down onto the wall nearer the hit, stunned for a second.
    if (s.mode === MODE_FLIGHT && s.prog * 2 < NINJA_LEAP_TICKS) s.wall = 1 - s.wall;
    s.mode = MODE_STUN;
    s.x = NINJA_CLING_X[s.wall]!;
    s.vy = 0;
    s.hang = 0;
    s.stun = NINJA_STUN;
    s.safe = NINJA_STUN + NINJA_GRACE;
    s.knockTo = Math.max(NINJA_START, s.y - NINJA_KNOCK * 256);
    s.hits += 1;
    s.hitTick = s.tick;
  }
  collect(s);
  if (s.y > s.best) s.best = s.y;
  if (s.tick >= NINJA_RUN_TICKS) s.ended = 1;
  return s;
}

/* ================================ The deal ================================ */

export interface NinjaDeal {
  tower: NinjaTower;
  /** The witness's tap ticks (what perfect play taps) and its height climbed (metres). */
  witnessTaps: number[];
  witnessMetres: number;
}

/** The highest any run can climb (px above the start), with margin: every leap at once. */
const TOWER_TOP = Math.trunc((NINJA_RUN_TICKS / NINJA_LEAP_TICKS) * 110) + 800;

interface Rng {
  s: number;
}
function below(r: Rng, n: number): number {
  const b = rngBelow(r.s, n);
  r.s = b.state;
  return b.value;
}

function buildPatches(r: Rng, lv: MoonLevelCfg | null = null): NinjaPatch[] {
  const out: NinjaPatch[] = [];
  for (let wall = 0; wall < 2; wall++) {
    let y = 520 + below(r, 300);
    while (y < TOWER_TOP + 400) {
      const len = 70 + below(r, 90);
      // (A level other than Normal: its own share of ice, ricoRev 4 levels.)
      const kind = lv ? (below(r, 1000) < lv.ice ? SURF_ICE : SURF_MOSS) : below(r, 10) < 6 ? SURF_MOSS : SURF_ICE;
      out.push({ wall, kind, lo: y, hi: y + len });
      // Patches come closer together higher up.
      const gap = Math.max(260, 760 - Math.trunc(y / 40)) + below(r, 320);
      y += len + (lv ? Math.trunc((gap * lv.patchGap) / 1000) : gap);
    }
  }
  return out.sort((a, b) => a.lo - b.lo || a.wall - b.wall);
}

interface Plan {
  taps: number[];
  /** Per tick 0…RUN: x, y (px) and mode, and the double-jump leaps' (tick, x, y) apexes. */
  xs: Int16Array;
  ys: Int32Array;
  modes: Uint8Array;
  landings: { tick: number; wall: number; y: number; surf: number; waited: number }[];
  djApex: { tick: number }[];
  leapsFrom: { tick: number; dj: boolean; djAt: number }[];
}

/** Plans the witness's route on this tower's surfaces: at each landing a wait (0 on ice), on some leaps a double jump. */
function planRoute(r: Rng, tower: NinjaTower): Plan {
  const s = freshState(tower);
  const taps: number[] = [];
  const xs = new Int16Array(NINJA_RUN_TICKS + 1);
  const ys = new Int32Array(NINJA_RUN_TICKS + 1);
  const modes = new Uint8Array(NINJA_RUN_TICKS + 1);
  const landings: Plan["landings"] = [];
  const djApex: Plan["djApex"] = [];
  const leapsFrom: Plan["leapsFrom"] = [];
  xs[0] = s.x;
  ys[0] = s.y >> 8;
  let tapAt = 1 + below(r, 20);
  let djAt = -1;
  let djApexTick = -1;
  for (let t = 1; t <= NINJA_RUN_TICKS; t++) {
    s.tick = t;
    const wasFlight = s.mode === MODE_FLIGHT;
    let tap = false;
    if (s.mode === MODE_CLING && t === tapAt) {
      tap = true;
      // This leap: a double jump on about one in three, somewhere in its first two thirds.
      if (below(r, 100) < 34) {
        djAt = t + 7 + below(r, 10);
        djApexTick = djAt + 8;
      } else djAt = -1;
      leapsFrom.push({ tick: t, dj: djAt > 0, djAt });
    } else if (s.mode === MODE_FLIGHT && t === djAt) tap = true;
    if (tap) taps.push(t);
    move(s, tap);
    if (t === djApexTick) djApex.push({ tick: t });
    if (wasFlight && s.mode === MODE_CLING) {
      const surf = ninjaSurface(tower.patches, s.wall, s.y >> 8);
      let wait = 0;
      if (surf === SURF_ICE) wait = 0;
      else if (surf === SURF_MOSS) wait = below(r, 3);
      else {
        const roll = below(r, 100);
        wait = roll < 58 ? 0 : roll < 82 ? 3 + below(r, 10) : 14 + below(r, 18);
      }
      landings.push({ tick: t, wall: s.wall, y: s.y >> 8, surf, waited: wait });
      tapAt = t + 1 + wait;
    }
    xs[t] = s.x;
    ys[t] = s.y >> 8;
    modes[t] = s.mode;
  }
  return { taps, xs, ys, modes, landings, djApex, leapsFrom };
}

/** True when a katana is clear of the witness at every tick, with margin. */
function katanaClear(k: NinjaKatana, plan: Plan, b: NinjaBody = NINJA_BODY, from = 0, to = NINJA_RUN_TICKS): boolean {
  for (let t = from; t <= to; t++) {
    const y = plan.ys[t]!;
    if (Math.abs(y - k.y) > 70) continue;
    if (katanaTouches(k, plan.xs[t]!, y, 6, b)) return false;
  }
  return true;
}

function shurikenClear(sh: NinjaShuriken, plan: Plan, b: NinjaBody = NINJA_BODY, from = 0, to = NINJA_RUN_TICKS): boolean {
  for (let t = from; t <= to; t++) {
    if (shurikenTouches(sh, t, plan.xs[t]!, plan.ys[t]!, 8, b)) return false;
  }
  return true;
}

/** Where a plain leap from this take-off tick would be after `m` sideways ticks (px), on the witness's take-off. */
function plainLeapPoint(plan: Plan, tick: number, m: number, b: NinjaBody = NINJA_BODY): NinjaPoint {
  const x0 = plan.xs[tick - 1]!;
  const y0 = plan.ys[tick - 1]! * 256;
  const toX = x0 < NINJA_WORLD_W / 2 ? b.clingX[1] : b.clingX[0];
  let vy = NINJA_VY0;
  let y = y0;
  for (let i = 0; i < m; i++) {
    vy -= NINJA_G;
    y += vy;
  }
  return { x: x0 + Math.trunc(((toX - x0) * m) / NINJA_LEAP_TICKS), y: y >> 8 };
}

function buildTower(r: Rng, patches: NinjaPatch[]): { tower: NinjaTower; plan: Plan } {
  const tower: NinjaTower = { katanas: [], shurikens: [], patches, coins: [], lanterns: [], scrolls: [] };
  const plan = planRoute(r, tower);
  const topPx = plan.ys[NINJA_RUN_TICKS]!;
  const lastUseful = NINJA_RUN_TICKS - 180;

  // Coins: three along the arc of 20 leaps spread through the route.
  const leaps = plan.leapsFrom.filter((l) => l.tick < lastUseful - 40 && l.tick > 30);
  const coinLeaps = NINJA_COINS / 3;
  for (let k = 0; k < coinLeaps; k++) {
    const leap = leaps[Math.min(leaps.length - 1, Math.trunc(((k + 0.5) * leaps.length) / coinLeaps) + below(r, 2))]!;
    for (const m of [7, 13, 19]) {
      const t = leap.tick + m;
      tower.coins.push({ x: plan.xs[t]!, y: plan.ys[t]! });
    }
  }
  // Lanterns: on ten stone landings, about half sliding slowly, placed where the witness hangs on that wall.
  const stoneLandings = plan.landings.filter((l) => l.tick > 60 && l.tick < lastUseful && l.surf === SURF_STONE);
  for (let k = 0; k < NINJA_LANTERNS; k++) {
    const land = stoneLandings[Math.min(stoneLandings.length - 1, Math.trunc(((k + 0.5) * stoneLandings.length) / NINJA_LANTERNS))]!;
    const at = land.tick + 1;
    const wy = plan.ys[at]!;
    if (below(r, 2) === 0) tower.lanterns.push({ wall: land.wall, base: wy, amp: 0, period: 1, phase: 0 });
    else {
      const amp = 22 + below(r, 26);
      const period = 160 + below(r, 120);
      const phase = below(r, period);
      tower.lanterns.push({ wall: land.wall, base: wy - Math.trunc((amp * ninjaTri(at + phase, period)) / 1024), amp, period, phase });
    }
  }
  // Scrolls: at the top of four double-jump lines, spread through the route.
  const apexes = plan.djApex.filter((a) => a.tick > 120 && a.tick < lastUseful);
  for (let k = 0; k < NINJA_SCROLLS; k++) {
    const a = apexes[Math.min(apexes.length - 1, Math.trunc(((k + 0.5) * apexes.length) / NINJA_SCROLLS))]!;
    tower.scrolls.push({ x: plan.xs[a.tick]!, y: plan.ys[a.tick]! });
  }

  // Katanas where a plain leap would land on a double-jump leap's wall (so the double jump is the way past).
  for (const leap of plan.leapsFrom) {
    if (!leap.dj || leap.tick < 90) continue;
    const p = plainLeapPoint(plan, leap.tick, NINJA_LEAP_TICKS);
    const k: NinjaKatana = { wall: p.x < NINJA_WORLD_W / 2 ? 0 : 1, y: p.y };
    if (katanaClear(k, plan)) tower.katanas.push(k);
  }
  // Katanas up each wall, closer together higher up, each clear of the route.
  for (let wall = 0; wall < 2; wall++) {
    let y = 300 + below(r, 160);
    while (y < TOWER_TOP) {
      for (let tries = 0; tries < 8; tries++) {
        const k = { wall, y: y + tries * 14 };
        if (y > topPx + 200 || katanaClear(k, plan)) {
          tower.katanas.push(k);
          break;
        }
      }
      y += Math.max(110, 300 - Math.trunc(y / 60)) + below(r, 140);
    }
  }
  // Shurikens that cross where a leap-at-once would be on the witness's waited landings (so waiting is the way past).
  for (const land of plan.landings) {
    if (land.waited < 6 || land.tick < 120 || land.tick > lastUseful) continue;
    const leapTick = land.tick + 1;
    const m = 8 + below(r, 10);
    const p = plainLeapPoint(plan, leapTick, m);
    const period = 80 + below(r, 60);
    const dy = below(r, 81) - 40;
    const u = clampInt(Math.trunc(((p.x - SHURIKEN_X0) * period) / (SHURIKEN_X1 - SHURIKEN_X0)), 0, period);
    const y0 = p.y - Math.trunc((dy * u) / period);
    // Moving right (u rising) or left at the plain leap's tick.
    const at = leapTick - 1 + m;
    const goingRight = below(r, 2) === 0;
    const cyc = 2 * period;
    const pos = goingRight ? u : cyc - u;
    const phase = (((pos - at) % cyc) + cyc) % cyc;
    const sh = { y0, dy, period, phase };
    if (shurikenClear(sh, plan)) tower.shurikens.push(sh);
  }
  // Shurikens through the tower, closer together higher up, each clear of the route.
  let y = 700 + below(r, 200);
  while (y < TOWER_TOP) {
    for (let tries = 0; tries < 6; tries++) {
      const period = 70 + below(r, 70);
      const sh = { y0: y + tries * 18, dy: below(r, 121) - 60, period, phase: below(r, 2 * period) };
      if (y > topPx + 200 || shurikenClear(sh, plan)) {
        tower.shurikens.push(sh);
        break;
      }
    }
    y += Math.max(170, 420 - Math.trunc(y / 50)) + below(r, 160);
  }
  tower.katanas.sort((a, b) => a.y - b.y || a.wall - b.wall);
  tower.shurikens.sort((a, b) => Math.min(a.y0, a.y0 + a.dy) - Math.min(b.y0, b.y0 + b.dy));
  tower.coins.sort((a, b) => a.y - b.y || a.x - b.x);
  return { tower, plan };
}

/** Plays a tap list through the real run (the deal's proof and the oracle's). */
export function ninjaPlayTaps(seed: number, taps: readonly number[]): NinjaState {
  let s = ninjaInit(seed);
  const set = new Set(taps);
  while (!s.ended) s = step(s, set.has(s.tick + 1) ? { t: s.tick + 1, k: NINJA_INPUT_TAP, a: 0, b: 0, c: 0, d: 0 } : null);
  return s;
}

export function ninjaBuildDeal(seed: number): NinjaDeal {
  for (let attempt = 0; ; attempt++) {
    const r: Rng = { s: (seed ^ Math.imul(attempt + 1, 0x9e3779b1)) | 0 };
    const patches = buildPatches(r);
    const { tower, plan } = buildTower(r, patches);
    // The proof: the witness through the real step collects everything, takes no hit and climbs far enough.
    let s = freshState(tower);
    const set = new Set(plan.taps);
    while (!s.ended) s = step(s, set.has(s.tick + 1) ? { t: s.tick + 1, k: NINJA_INPUT_TAP, a: 0, b: 0, c: 0, d: 0 } : null);
    const ok = s.hits === 0 && s.coins === NINJA_COINS && s.lanterns === NINJA_LANTERNS && s.scrolls === NINJA_SCROLLS && ninjaMetres(s) >= NINJA_CORE_FULL_M
      && tower.coins.length === NINJA_COINS && tower.lanterns.length === NINJA_LANTERNS && tower.scrolls.length === NINJA_SCROLLS;
    if (ok || attempt >= 40) return { tower, witnessTaps: plan.taps, witnessMetres: ninjaMetres(s) };
  }
}

const DEAL_CACHE = new Map<number, NinjaDeal>();
export function ninjaDeal(seed: number): NinjaDeal {
  let d = DEAL_CACHE.get(seed);
  if (!d) {
    d = ninjaBuildDeal(seed);
    if (DEAL_CACHE.size >= 8) DEAL_CACHE.delete(DEAL_CACHE.keys().next().value!);
    DEAL_CACHE.set(seed, d);
  }
  return d;
}

export function ninjaInit(seed: number): NinjaState {
  return freshState(ninjaDeal(seed | 0).tower);
}

/* ================================ Scoring ================================ */

export function ninjaStdParts(state: NinjaState): StdPart[] | null {
  if (!state || state.rev !== NINJA_REV || !state.std) return null;
  const m = ninjaMetres(state);
  return [
    stdPart(NINJA_STD_SPEC, "core", stdLine(NINJA_CORE_MAX, m, NINJA_CORE_FULL_M), `${m} m`),
    stdPart(NINJA_STD_SPEC, "coins", stdLine(NINJA_COINS_MAX, state.coins, NINJA_COINS), `${state.coins} / ${NINJA_COINS}`),
    stdPart(NINJA_STD_SPEC, "lanterns", stdLine(NINJA_LANTERNS_MAX, state.lanterns, NINJA_LANTERNS), `${state.lanterns} / ${NINJA_LANTERNS}`),
    stdPart(NINJA_STD_SPEC, "scrolls", stdLine(NINJA_SCROLLS_MAX, state.scrolls, NINJA_SCROLLS), `${state.scrolls} / ${NINJA_SCROLLS}`),
  ];
}

export function ninjaScore(state: NinjaState): number {
  return stdScore(ninjaStdParts(state) ?? [], Boolean(state.acted));
}

export function ninjaBandParts(state: NinjaState): BandParts {
  const parts = ninjaStdParts(state) ?? [];
  const core = parts[0]?.points ?? 0;
  const m = ninjaMetres(state);
  return { units: m, points: core, bonus: stdSum(parts) - core, penalty: 0, finished: state.ended === 1, text: `${m} m climbed` };
}

/* ============================== Checkpoints ============================== */

export const NINJA_CHECKPOINT_INTERVAL = 300;
export const NINJA_CHECKPOINT_KEYS = ["tick", "mode", "wall", "x", "y", "best", "hits", "coins", "lanterns", "scrolls", "checksum"] as const;
export interface NinjaCheckpoint {
  tick: number;
  mode: number;
  wall: number;
  x: number;
  y: number;
  best: number;
  hits: number;
  coins: number;
  lanterns: number;
  scrolls: number;
  checksum: number;
}

export function ninjaCheckpoint(s: NinjaState): NinjaCheckpoint {
  const snap = {
    tick: s.tick, mode: s.mode, wall: s.wall, x: s.x, y: s.y, best: s.best,
    hits: s.hits, coins: s.coins, lanterns: s.lanterns, scrolls: s.scrolls,
  };
  let checksum = 0x811c9dc5;
  for (const v of [...Object.values(snap), s.vy, s.prog, s.hang, s.dj, s.stun, s.safe, s.leaps]) {
    checksum ^= v | 0;
    checksum = Math.imul(checksum, 0x01000193) >>> 0;
  }
  return { ...snap, checksum };
}

export const ninjaGame: ArcadeGame<NinjaState, ArcadeInputEvent | null> = {
  key: "ricochet",
  runTicks: NINJA_RUN_TICKS,
  init: ninjaInit,
  step,
  isOver: (s) => s.ended !== 0,
  score: ninjaScore,
  draw: () => {},
  inputRanges: [inputRange(NINJA_INPUT_TAP)],
};

/* ======================= ricoRev 3: Moon Climb (3 Nov 2026) ======================= */
/*
 * Moon Climb (docs/arcade-standard/ricochet.md "ricoRev 3"): the ninja wall-climb with no coins and no gold lanterns.
 * Everything rev 2 does above stays exactly as it was (its own step, deal and scoring); rev 3 has its own step
 * (stepMoon), deal (moonBuildDeal) and parts, and its states carry `rev: 3`.
 *
 * New on rev 3:
 * - Sky lanterns (MOON_SKY a tower): paper lanterns that float slowly up the middle of the shaft for a while
 *   (seeded: where, when, from what height). Touching one in a leap grabs it: the ninja rides it up for MOON_RIDE
 *   ticks (1.75 s, MOON_RIDE_VY a tick), then lets go towards the wall it was heading for; a tap leaps off at once,
 *   towards the left wall (a −1), the right wall (a 1) or the wall it was heading for (a 0). One ride a lantern.
 * - Mid-ledges: short hanging wall pieces in the middle of the shaft, MOON_LEDGE_HW × 2 px wide. A leap that meets
 *   one clings to its near side; a tap from there leaps back to the wall it came from (a shorter, quicker hop: the
 *   sideways travel takes ticks in proportion to the distance). Clinging on a ledge slides as stone and holds at its
 *   lower end.
 * - Flow: a landing (on a wall or a ledge, or a lantern grabbed) after a clean leap adds one to the streak; a hit, or a
 *   take-off after sliding MOON_FLOW_SLIDE px or more since the landing, sets it to 0. Every MOON_FLOW_STEP in a row
 *   (Flow ×7, ×14, …) pays MOON_FLOW_EACH points, up to MOON_FLOW_MAX.
 * - Scrolls: MOON_SCROLLS (3) at the top of double-jump lines on the route, never off it.
 *
 * The deal plans a route (the witness) that rides every sky lantern, hops on the ledges, takes every scroll and never
 * breaks its flow, lays the hazards clear of it and plays it through the real step; it keeps the tower only if the
 * witness takes every scroll and lantern ride, earns the whole flow part, takes no hit and climbs at least
 * MOON_CORE_FULL_M. So a perfect run reaches 200 on every dealt tower.
 *
 * Scoring (the arcade standard, 200 in all): height 125 on a straight line, full at MOON_CORE_FULL_M; flow 30
 * (3 for every Flow ×7); lantern rides 30 (5 a ride, 6 lanterns); scrolls 15 (5 each). Any input scores at least 1.
 */

export const MOON_REV = 3;
export const MODE_RIDE = 3;
/** A mid-ledge's half width (18 px wide) and its least height. */
export const MOON_LEDGE_HW = 9;
/** Sky lanterns: the touch radius round the lantern's centre, the free float (1/256 px a tick), how long one floats. */
export const MOON_SKY_R = 14;
export const MOON_SKY_VY = 192;
export const MOON_SKY_LIFE = 900;
/** A ride: this many ticks, rising this fast (1/256 px a tick). */
export const MOON_RIDE = 105;
export const MOON_RIDE_VY = 768;
/** The ninja hangs this far (px) below a ridden lantern's centre. */
export const MOON_RIDE_HANG = MOON_SKY_R + NINJA_HH - 4;
/** Flow: a take-off after sliding this far (1/256 px) since the landing breaks the streak. */
export const MOON_FLOW_SLIDE = 16 * 256;
export const MOON_FLOW_STEP = 7;

export const MOON_SKY = 6;
export const MOON_SCROLLS = 3;
export const MOON_CORE_MAX = 125;
export const MOON_FLOW_EACH = 3;
export const MOON_FLOW_MAX = 30;
export const MOON_RIDE_EACH = 5;
export const MOON_RIDES_MAX = MOON_RIDE_EACH * MOON_SKY;
export const MOON_SCROLL_EACH = 5;
export const MOON_SCROLLS_MAX = MOON_SCROLL_EACH * MOON_SCROLLS;
/** The core is full at this many metres: between the great and near-perfect skill-band medians, fitted to the targets (`bun scripts/ninja-bands.ts --rev=3`). */
export const MOON_CORE_FULL_M = 245;
export const MOON_V3_BAND_CURVE = bandCurve([0, MOON_CORE_FULL_M], [0, MOON_CORE_MAX]);

export const MOON_STD_SPEC: StdSpec = {
  field: "ricoRev",
  rev: MOON_REV,
  parts: [
    { key: "core", label: "Height", max: MOON_CORE_MAX, of: MOON_CORE_FULL_M, item: "metre", how: `every metre climbed counts the same, all of it at ${MOON_CORE_FULL_M} m` },
    { key: "flow", label: "Flow", max: MOON_FLOW_MAX, of: MOON_FLOW_MAX / MOON_FLOW_EACH, item: "flow", how: `${MOON_FLOW_EACH} for every ${MOON_FLOW_STEP} clean leaps in a row` },
    { key: "rides", label: "Lantern rides", max: MOON_RIDES_MAX, of: MOON_SKY, item: "ride", how: `${MOON_RIDE_EACH} for each of the ${MOON_SKY} sky lanterns you ride` },
    { key: "scrolls", label: "Scrolls", max: MOON_SCROLLS_MAX, of: MOON_SCROLLS, item: "scroll", how: `${MOON_SCROLL_EACH} for each of the ${MOON_SCROLLS} scrolls` },
  ],
};

/*
 * ricoRev 4 (the bigger ninja, 15 Nov 2026; Joe, the Action overhaul's stage 2; docs/arcade-standard/ricochet.md
 * "ricoRev 4"): rev 3's game with the ninja's body box MOON_BIG_HW × MOON_BIG_HH either side of its centre (was 13 × 26),
 * so the figure is drawn larger and still hit by exactly what is drawn. Everything that reads the body follows it: the
 * cling x on each wall, the floor's standing height (height climbed is measured from it, so metres mean the same), a
 * leap's sideways ticks (a wall-to-wall leap still NINJA_LEAP_TICKS), the faces of the mid-ledges, the hazard, scroll
 * and lantern touches, and the deal, which plans, places and proves every tower with the bigger body (the witness
 * through the real rev-4 step takes every part in full, so a perfect run is 200 on every tower). The parts and their
 * 200 are rev 3's exactly. Rev 3 states keep NINJA_BODY and play, deal and score as before.
 */
export const MOON_BIG_REV = 4;
export const MOON_BIG_HW = 17;
export const MOON_BIG_HH = 34;
export const MOON_BIG_BODY: NinjaBody = makeBody(MOON_BIG_HW, MOON_BIG_HH);
/** The parts on ricoRev 4: rev 3's, under the new stamp. */
export const MOON_BIG_STD_SPEC: StdSpec = { ...MOON_STD_SPEC, rev: MOON_BIG_REV };
export const MOON_V4_BAND_CURVE = MOON_V3_BAND_CURVE;

/*
 * ricoRev 5 (the 30 × 60 ninja, D5, 22 Nov 2026; Joe's approval of 20 Nov 2026, the polish plan's row C3.5;
 * docs/arcade-standard/ricochet.md "ricoRev 5"): ricoRev 4's game (its levels' table, its parts and their 200 exactly)
 * with the ninja's body box MOON_MID_HW × MOON_MID_HH either side of its centre, between rev 3's 26 × 52 and rev 4's
 * 34 × 68 (the old box × 15 / 13), so the figure is drawn smaller than rev 4's and still hit by exactly what is drawn.
 * Everything that reads the body follows it (NinjaBody), and the deal plans, places and proves every tower with this
 * body at every level, from the same attempt stream as rev 3 and 4 (each tower its own; a perfect run is 200 on every
 * tower). Rev 4 states keep MOON_BIG_BODY and play, deal and score as before at every level; rev 3 keeps NINJA_BODY.
 */
export const MOON_MID_REV = 5;
export const MOON_MID_HW = 15;
export const MOON_MID_HH = 30;
export const MOON_MID_BODY: NinjaBody = makeBody(MOON_MID_HW, MOON_MID_HH);
/*
 * ricoRev 5's scoring lines, levels and human-limited witness (D5, 23 Nov 2026; Joe's decisions of 23 Nov 2026, the
 * Normal scoring refit and the ladder; docs/arcade-standard/ricochet.md "ricoRev 5: lines, limits and levels"), folded
 * into the same unshipped stamp:
 *  - every part keeps its maximum (height 125, flow 30, lantern rides 30, scrolls 15; Expert's height 135 and rides 20
 *    with its four lanterns) and is paid on a straight line (stdLine) from 0 to its own full line: Normal's
 *    MOON_MID_LINES (about what the realistic elite, the skill-band elite held to the human limits, takes on three runs
 *    in four), each level's its own (MOON_MID_LEVELS, the ladder);
 *  - Hard's knock-down 3.5 m (rev 4: 3 m); the levels' towers are otherwise built with rev 4's settings;
 *  - the deal's witness is held to the human limits (0.25 s to react, 0.15 s to move): every input at least
 *    MOON_HUMAN_MOVE_TICKS after the one before, every leap off a landing at least MOON_HUMAN_LAND_TICKS after it (the
 *    landing is seen coming: a 0.25 s reaction anticipated by 12 ticks, as the skill-band bot plays under the limits),
 *    and everything near its path in view at least MOON_HUMAN_REACT_TICKS before the input that commits to it
 *    (moonWitnessHuman); a tower is kept only when that witness takes every part in full with no hit through the real
 *    step, so a 200 there is a person's at every level.
 * ricoRev 4 and 3 keep MOON_LEVELS, MOON_STD_SPEC's lines and their frame-exact witnesses, and deal, play and score
 * exactly as before.
 */
/** A Moon Climb stamp's part lines: each part's maximum and the count it is full at (ricoRev 5 and later). */
export interface MoonLines {
  /** Height: the maximum and the metres it is full at. */
  coreMax: number;
  fullM: number;
  /** Flow: the maximum and the Flow steps (each MOON_FLOW_STEP clean leaps in a row) it is full at. */
  flowMax: number;
  flowFull: number;
  /** Lantern rides: the maximum and the rides it is full at. */
  ridesMax: number;
  ridesFull: number;
  /** Scrolls: the maximum and the scrolls it is full at. */
  scrollsMax: number;
  scrollsFull: number;
}
/** ricoRev 5's Normal lines (Joe, 23 Nov 2026: height about 220 m, flow about 40 %, lantern rides about 3 of 6, scrolls about 2 of 3). */
export const MOON_MID_LINES: Readonly<MoonLines> = { coreMax: 125, fullM: 220, flowMax: 30, flowFull: 4, ridesMax: 30, ridesFull: 3, scrollsMax: 15, scrollsFull: 2 };
/** The human limits the ricoRev 5 witness keeps (HUMAN_LIMITS in sim ticks: 0.15 s to move, 0.25 s to react). */
export const MOON_HUMAN_MOVE_TICKS = 9;
export const MOON_HUMAN_REACT_TICKS = 15;
/** A leap off a landing no sooner than this after it (a 0.25 s reaction to a landing seen coming, anticipated by 12 ticks). */
export const MOON_HUMAN_LAND_TICKS = 3;
/** The camera (the renderer's ninjaCamera, mirrored for the witness's view test): px of world shown above and below the ninja's height, and the lowest camera height. */
export const MOON_VIEW_ABOVE = Math.round(NINJA_WORLD_H * 0.62);
export const MOON_VIEW_BELOW = NINJA_WORLD_H - MOON_VIEW_ABOVE;
export const MOON_VIEW_CAM_MIN = NINJA_WORLD_H - 24 - MOON_VIEW_ABOVE;
/** An object within this many px of the ninja's body on an input's stretch is one that input reacts to (it must be in view MOON_HUMAN_REACT_TICKS before). */
export const MOON_HUMAN_NEAR = 48;
/**
 * The parts' spec for a stamp's lines (ricoRev 5 and later). `of` keeps the standard's meaning, the item count where
 * the items are counted (the tower's sky lanterns, its three scrolls), else the line itself (metres, Flow steps), as
 * skylineRev 12 keeps its own; the line a part is full at is in its `how` (the help) and in MoonLines.
 */
function moonLinesSpec(rev: number, L: Readonly<MoonLines>, sky = MOON_SKY): StdSpec {
  return {
    field: "ricoRev",
    rev,
    parts: [
      { key: "core", label: "Height", max: L.coreMax, of: L.fullM, item: "metre", how: `every metre climbed counts the same, all of it at ${L.fullM} m` },
      { key: "flow", label: "Flow", max: L.flowMax, of: L.flowFull, item: "flow", how: `every ${MOON_FLOW_STEP} clean leaps in a row count the same, all of it at ${L.flowFull * MOON_FLOW_STEP} clean leaps` },
      { key: "rides", label: "Lantern rides", max: L.ridesMax, of: sky, item: "ride", how: `every sky lantern you ride counts the same, all of it at ${L.ridesFull} ride${L.ridesFull === 1 ? "" : "s"}` },
      { key: "scrolls", label: "Scrolls", max: L.scrollsMax, of: MOON_SCROLLS, item: "scroll", how: `every scroll counts the same, all of it at ${L.scrollsFull} scroll${L.scrollsFull === 1 ? "" : "s"}` },
    ],
  };
}
/** The parts on ricoRev 5 at Normal: rev 4's maxima on MOON_MID_LINES. */
export const MOON_MID_STD_SPEC: StdSpec = moonLinesSpec(MOON_MID_REV, MOON_MID_LINES);
/** ricoRev 5's height line at Normal (a straight line, full at MOON_MID_LINES.fullM). */
export const MOON_V5_BAND_CURVE = bandCurve([0, MOON_MID_LINES.fullM], [0, MOON_MID_LINES.coreMax]);

export const MOON_GESTURE_REV = 8;
/** 22 Dec 2026: the race to the summit (its own sim, moonRace.ts, on this file's state, boxes and hazards). */
export const MOON_REV_RACE = 9;
/**
 * ricoRev 10 (the bigger Captain, 24 Dec 2026; docs/arcade-standard/ricochet.md "ricoRev 10"): the race with a body box
 * 44 × 52 (ricoRev 9: 26 × 52), so he braces on the wall as signed and is drawn over a third bigger. He is no taller, so
 * every blade, ledge and leap passes him exactly as before; the shurikens, which cross from the side, stand further
 * apart by as much as he is wider (moonRace.ts). Nothing else changed.
 */
export const MOON_REV_HERO = 10;
/** ricoRev 11 (30 Dec 2026): a second jump that kicks and flips, and a tap a moment early that still leaps (moonRace.ts). */
export const MOON_REV_FLIP = 11;
/**
 * ricoRev 12 (2 Jan 2027; docs/arcade-standard/ricochet.md "ricoRev 12"): the Captain, the blades, the throwing stars, the sky
 * lantern and the hanging ledge at their signed sizes, in a 90 second race up a taller tower that gets busier on the way.
 */
export const MOON_REV_TALL = 12;
export const MOON_HERO_HW = 22;
export const MOON_HERO_HH = NINJA_HH;
export const MOON_HERO_BODY: NinjaBody = makeBody(MOON_HERO_HW, MOON_HERO_HH);
/** ricoRev 12's box, 70 x 72: the signed Captain braced on the wall, 82 px tall and 80 px out from it at 390 px wide. */
export const MOON_TALL_BODY: NinjaBody = makeBody(35, 36);
/** What else stands in the shaft, px: a blade's reach and half thickness, a star's radius, a sky lantern's, a ledge's half width. */
export interface MoonSizes {
  blade: number;
  bladeHalf: number;
  star: number;
  sky: number;
  ledge: number;
}
const MOON_SIZES: MoonSizes = { blade: KATANA_LEN, bladeHalf: KATANA_HALF, star: SHURIKEN_R, sky: 14, ledge: 9 };
const MOON_TALL_SIZES: MoonSizes = { blade: 61, bladeHalf: 5, star: 15, sky: 25, ledge: 17 };
export const moonSizesOf = (rev: number | null | undefined): MoonSizes => ((rev ?? 0) >= MOON_REV_TALL ? MOON_TALL_SIZES : MOON_SIZES);
export function moonHasVines(rev: number | null | undefined): rev is 7 | 8 {
  return rev === 7 || rev === MOON_GESTURE_REV;
}

/** Both vine stamps use the original 26 × 52 body. */
export function ninjaBodyFor(rev: number | null | undefined): NinjaBody {
  const r = rev ?? 0;
  if (r >= MOON_REV_TALL) return MOON_TALL_BODY;
  if (r >= MOON_REV_HERO) return MOON_HERO_BODY;
  return moonHasVines(r) || r === MOON_REV_RACE ? NINJA_BODY : r >= MOON_MID_REV ? MOON_MID_BODY : r >= MOON_BIG_REV ? MOON_BIG_BODY : NINJA_BODY;
}
/** The Moon Climb stamp a revision's towers and states are built on: 5 from ricoRev 5, 4 on ricoRev 4, else 3. */
export function moonRevOf(rev: number | null | undefined): number {
  const r = rev ?? 0;
  return moonHasVines(r) ? r : r >= MOON_MID_REV ? MOON_MID_REV : r >= MOON_BIG_REV ? MOON_BIG_REV : MOON_REV;
}
/** A Moon Climb stamp's parts at Normal: ricoRev 5's, 4's or 3's (each rev 3's parts under its own stamp). */
function moonBaseSpec(rev: number | null | undefined): StdSpec {
  const r = moonRevOf(rev);
  return r === MOON_MID_REV ? MOON_MID_STD_SPEC : r === MOON_BIG_REV ? MOON_BIG_STD_SPEC : MOON_STD_SPEC;
}
/*
 * Levels (ricoRev 4, the Action overhaul's difficulty levels, 15 Nov 2026; docs/arcade-standard/ricochet.md "Levels";
 * Joe: "Easy about half the blades, less moss and ice, 6 slower lanterns, 2 m knock-down, full at 200 m; Normal today;
 * Hard about 1.3× blades, more ice, 3 m, 245 m; Expert 1.6× with faster shurikens, mostly ice, 4 faster lanterns, 4 m,
 * 260 m"). The deal stamps the puzzle's `level` (generate.server.ts); the sim reads it from the state's `lvl` (set only
 * at a level other than Normal, so a Normal state is exactly today's). Each level's tower is built from the seed with
 * its own settings below and proved as Normal's is: the witness through the real step of that level takes every part
 * in full with no hit and reaches the level's full height, so 200 is reachable on every tower at every level. Hit
 * scoring is Normal's (a hit costs the knock-down and the stun; no points). A change to a value here needs a new stamp.
 */
export type MoonLevel = "easy" | "hard" | "expert";
export interface MoonLevelCfg {
  /** Hazard density, per mille of Normal's (katanas and shurikens). */
  blades: number;
  /** Shuriken crossing time, per mille of Normal's (below 1000: faster). */
  pace: number;
  /** The gap between moss and ice patches, per mille of Normal's (above 1000: fewer patches). */
  patchGap: number;
  /** Per mille of patches that are ice (Normal 400; the rest moss). */
  ice: number;
  /** Sky lanterns a tower carries, and their float speed (1/256 px a tick; Normal MOON_SKY_VY). */
  sky: number;
  skyVy: number;
  /** The knock-down a hit costs (px; Normal NINJA_KNOCK, 3 m). */
  knock: number;
  /** The height part: its maximum and the metres it is full at; the lantern rides' points each. */
  coreMax: number;
  fullM: number;
  rideEach: number;
  /** Salt on the deal's attempt stream (each level's towers its own). */
  salt: number;
}
export const MOON_LEVELS: Readonly<Record<MoonLevel, MoonLevelCfg>> = {
  easy: { blades: 500, pace: 1000, patchGap: 1800, ice: 300, sky: 6, skyVy: 144, knock: 80, coreMax: 125, fullM: 200, rideEach: 5, salt: 0x1e7a51 },
  hard: { blades: 1300, pace: 1000, patchGap: 1000, ice: 650, sky: 6, skyVy: MOON_SKY_VY, knock: 120, coreMax: 125, fullM: 245, rideEach: 5, salt: 0x2b8d63 },
  expert: { blades: 1600, pace: 750, patchGap: 800, ice: 880, sky: 4, skyVy: 256, knock: 160, coreMax: 135, fullM: 260, rideEach: 5, salt: 0x3c9e75 },
};
/** ricoRev 5's levels (D5, 23 Nov 2026): rev 4's towers (the same build settings and salts) with Hard's knock-down 3.5 m, and each level's own part lines (the ladder). */
export interface MoonMidLevelCfg extends MoonLevelCfg {
  lines: Readonly<MoonLines>;
}
export const MOON_MID_LEVELS: Readonly<Record<MoonLevel, Readonly<MoonMidLevelCfg>>> = {
  easy: { ...MOON_LEVELS.easy, coreMax: 125, fullM: 220, lines: { coreMax: 125, fullM: 220, flowMax: 30, flowFull: 4, ridesMax: 30, ridesFull: 3, scrollsMax: 15, scrollsFull: 2 } },
  hard: { ...MOON_LEVELS.hard, knock: 140, coreMax: 125, fullM: 190, lines: { coreMax: 125, fullM: 190, flowMax: 30, flowFull: 3, ridesMax: 30, ridesFull: 2, scrollsMax: 15, scrollsFull: 2 } },
  expert: { ...MOON_LEVELS.expert, coreMax: 135, fullM: 160, lines: { coreMax: 135, fullM: 160, flowMax: 30, flowFull: 2, ridesMax: 20, ridesFull: 1, scrollsMax: 15, scrollsFull: 2 } },
};
/** The level table a stamp's towers and states read: MOON_MID_LEVELS from ricoRev 5, MOON_LEVELS on ricoRev 4. */
export function moonLevelTable(rev: number | null | undefined): Readonly<Record<MoonLevel, Readonly<MoonLevelCfg>>> {
  return (rev ?? 0) >= MOON_MID_REV ? MOON_MID_LEVELS : MOON_LEVELS;
}
/** The level a stored level names on a stamp that has levels (ricoRev 4 and 5, each its own table), else null (Normal). */
export function moonLevelOf(rev: number | null | undefined, level: unknown): MoonLevel | null {
  if ((rev ?? 0) < MOON_BIG_REV) return null;
  return level === "easy" || level === "hard" || level === "expert" ? level : null;
}
/** A state's level settings, from its stamp's table (null: Normal). */
export function moonLevelCfg(s: { lvl?: MoonLevel | null; rev?: number }): MoonLevelCfg | null {
  return s.lvl ? moonLevelTable(s.rev)[s.lvl] : null;
}
/** A stamp's part lines at a level (ricoRev 5 and later; null before, whose parts are MOON_STD_SPEC's and MOON_LEVELS'). */
export function moonLinesFor(rev: number | null | undefined, level: MoonLevel | null | undefined): Readonly<MoonLines> | null {
  if ((rev ?? 0) < MOON_MID_REV) return null;
  return level ? MOON_MID_LEVELS[level].lines : MOON_MID_LINES;
}
/** A state's full height (metres), sky lanterns, knock-down (px) and height part's maximum. */
export function moonFullM(s: { lvl?: MoonLevel | null; rev?: number; race?: MoonRaceFields }): number {
  // (The race: its summit.)
  if (s.race) return Math.trunc((s.race.top - ninjaBodyFor(s.rev).start) / 256 / NINJA_PX_PER_M);
  return moonLinesFor(s.rev, s.lvl)?.fullM ?? moonLevelCfg(s)?.fullM ?? MOON_CORE_FULL_M;
}
export function moonSkyCount(s: { lvl?: MoonLevel | null; rev?: number }): number {
  return moonLevelCfg(s)?.sky ?? MOON_SKY;
}
export function moonKnockPx(s: { lvl?: MoonLevel | null; rev?: number }): number {
  return moonLevelCfg(s)?.knock ?? NINJA_KNOCK;
}
/** The parts at a level (rev 4 and 5): that stamp's Normal spec, or the level's maxima and full height (rev 5: its lines). */
export function moonStdSpecFor(rev: number | null | undefined, level: MoonLevel | null): StdSpec {
  const lines = moonLinesFor(rev, level);
  if (lines) return level ? moonLinesSpec(moonRevOf(rev), lines, MOON_MID_LEVELS[level].sky) : MOON_MID_STD_SPEC;
  const base = moonBaseSpec(rev);
  if (!level || (rev ?? 0) < MOON_BIG_REV) return base;
  const c = MOON_LEVELS[level];
  return {
    ...base,
    parts: [
      { key: "core", label: "Height", max: c.coreMax, of: c.fullM, item: "metre", how: `every metre climbed counts the same, all of it at ${c.fullM} m` },
      base.parts[1]!,
      { key: "rides", label: "Lantern rides", max: c.rideEach * c.sky, of: c.sky, item: "ride", how: `${c.rideEach} for each of the ${c.sky} sky lanterns you ride` },
      base.parts[3]!,
    ],
  };
}
/** How far (px) below a ridden lantern's centre the ninja hangs on this stamp (display; MOON_RIDE_HANG on rev 3). */
export function moonRideHang(rev: number | null | undefined): number {
  return moonSizesOf(rev).sky + ninjaBodyFor(rev).hh - 4;
}

export interface MoonLedge {
  /** The ledge's centre x and its lower and upper ends (px above the floor). */
  x: number;
  lo: number;
  hi: number;
}
export interface MoonSky {
  /** Centre x (px); its height y0 (px) at tick t0; it floats from t0 for MOON_SKY_LIFE ticks. */
  x: number;
  y0: number;
  t0: number;
  /** A level's float speed (1/256 px a tick; ricoRev 4 Easy and Expert); absent: MOON_SKY_VY. */
  vy?: number;
  /** The race's lanterns stay in the sky and bob this many px up and down, once a period from a seeded phase. */
  bob?: number;
  period?: number;
  phase?: number;
}

/** Where a sky lantern is on a tick (px), or null while it is not in the sky. */
export function moonSkyAt(l: MoonSky, tick: number): NinjaPoint | null {
  if (l.period) {
    const p = (tick + (l.phase ?? 0)) % l.period;
    const u = Math.min(p, l.period - p);
    return { x: l.x, y: l.y0 - l.bob! + Math.trunc((4 * l.bob! * u) / l.period) };
  }
  const dt = tick - l.t0;
  if (dt < 0 || dt >= MOON_SKY_LIFE) return null;
  return { x: l.x, y: l.y0 + ((dt * (l.vy ?? MOON_SKY_VY)) >> 8) };
}

/** The x the ninja clings at on a ledge's side: side 0 its left face (heading right), 1 its right face. */
export function moonLedgeX(l: MoonLedge, side: number, b: NinjaBody = NINJA_BODY, hw = MOON_LEDGE_HW): number {
  return side === 0 ? l.x - hw - b.hw : l.x + hw + b.hw;
}

/** The sideways ticks a leap of this many px takes (a wall-to-wall leap NINJA_LEAP_TICKS, for this body's gap). */
export function moonLeapTicks(dist: number, b: NinjaBody = NINJA_BODY): number {
  const full = b.gap;
  return Math.max(8, Math.trunc((NINJA_LEAP_TICKS * Math.abs(dist) + (full >> 1)) / full));
}

/** Rev 3's extra state (absent on rev 2 states). */
export interface MoonFields {
  /** The ledge clung to (-1: a wall), the flight's target x and sideways ticks. */
  ledge: number;
  toX: number;
  ft: number;
  /** Slide since the landing (1/256 px), the streak, Flow steps reached, the best streak. */
  slid: number;
  /** Rev 7. Positive while held, negative if the press began away from a vine. */
  pressTick?: number;
  /** Rev 11: the tick of a tap waiting for the landing (0: none); display only, the second jump's tick and how long its flip lasts. */
  early?: number;
  flipTick?: number;
  flipLen?: number;
  streak: number;
  flow: number;
  bestStreak: number;
  /** Ride ticks left and the lantern ridden. */
  ride: number;
  rideIdx: number;
  rides: number;
  gotSky: number[];
  /** Display only: the tick of the last Flow step and of the last grab. */
  flowTick: number;
  grabTick: number;
  /** ricoRev 4 and 5's level (absent: Normal, so every Normal state is exactly today's). */
  lvl?: MoonLevel;
  /** ricoRev 9 only (moonRace.ts). */
  race?: MoonRaceFields;
}
/** What the race adds to a state. */
export interface MoonRaceFields {
  /** The crouch: 0 to a full one (MR.full). */
  crouch: number;
  /** The tick each lantern is back at its place (0: it is there). */
  back: number[];
  /** The summit (1/256 px, the climber's centre). */
  top: number;
  /** ricoRev 12: the crouch the leap in the air left from, which his second jump has too. */
  from?: number;
}
export type MoonState = NinjaState & MoonFields & OcFields & { tower: NinjaTower & { ledges: MoonLedge[]; sky: MoonSky[] } };

function freshMoon(tower: MoonState["tower"], rev = MOON_REV, level: MoonLevel | null = null): MoonState {
  const b = ninjaBodyFor(rev);
  const base = freshState(tower);
  return {
    ...(level ? { lvl: level } : {}),
    ...base,
    tower,
    rev,
    x: b.clingX[0], y: b.start, fromX: b.clingX[0], knockTo: b.start, best: b.start,
    ledge: -1, toX: b.clingX[0], ft: NINJA_LEAP_TICKS,
    slid: 0, streak: 0, flow: 0, bestStreak: 0,
    ride: 0, rideIdx: -1, rides: 0, gotSky: tower.sky.map(() => 0),
    flowTick: -999, grabTick: -999,
  };
}

/** A landing (wall, ledge or lantern): the streak goes on. */
function moonLanded(s: MoonState): void {
  s.streak += 1;
  if (s.streak > s.bestStreak) s.bestStreak = s.streak;
  if (s.streak % MOON_FLOW_STEP === 0) {
    s.flow += 1;
    s.flowTick = s.tick;
  }
  s.slid = 0;
}

function moonTakeOff(s: MoonState, fromX: number, toWall: number, vy: number, b: NinjaBody): void {
  s.mode = MODE_FLIGHT;
  s.fromX = fromX;
  s.wall = toWall;
  s.toX = b.clingX[toWall]!;
  s.ft = moonLeapTicks(s.toX - fromX, b);
  s.prog = 0;
  s.hang = 0;
  s.dj = 0;
  s.vy = vy;
  s.ledge = -1;
}

/** Rev 3 movement (no hazards or scrolls): the input, then one tick of motion. Shared by the run and the deal's planner. */
function moveMoon(s: MoonState, tapped: boolean, dir: number): void {
  const b = ninjaBodyFor(s.rev);
  if (s.mode === MODE_STUN) {
    s.stun -= 1;
    if (s.y > s.knockTo) s.y = Math.max(s.knockTo, s.y - Math.trunc((moonKnockPx(s) * 256) / NINJA_FALL_TICKS));
    if (s.stun <= 0) {
      s.mode = MODE_CLING;
      s.vy = 0;
      s.slid = 0;
    }
    return;
  }
  if (s.mode === MODE_RIDE) {
    if (tapped) {
      // Leap off: towards the wall asked for, or the one it was heading for.
      s.leaps += 1;
      moonTakeOff(s, s.x, dir < 0 ? 0 : dir > 0 ? 1 : s.wall, NINJA_VY0, b);
      s.ride = 0;
    } else {
      s.y += MOON_RIDE_VY;
      s.ride -= 1;
      if (s.ride <= 0) {
        // The lantern lets go: a drop towards the wall it was heading for (not a leap: the streak is unchanged).
        moonTakeOff(s, s.x, s.wall, 0, b);
        return;
      }
      return;
    }
  } else if (tapped) {
    if (s.mode === MODE_CLING) {
      if (s.slid >= MOON_FLOW_SLIDE) s.streak = 0;
      const from = s.x;
      s.leaps += 1;
      moonTakeOff(s, from, 1 - s.wall, NINJA_VY0, b);
    } else if (s.mode === MODE_FLIGHT && s.dj === 0) {
      s.dj = 1;
      s.vy = NINJA_DJ_VY;
      s.hang = NINJA_HANG;
      s.djs += 1;
    }
  }
  const tower = s.tower;
  if (s.mode === MODE_FLIGHT) {
    s.vy -= NINJA_G;
    s.y += s.vy;
    if (s.y < b.start) s.y = b.start;
    if (s.hang > 0) s.hang -= 1;
    else s.prog += 1;
    const prevX = s.x;
    s.x = s.fromX + Math.trunc(((s.toX - s.fromX) * s.prog) / s.ft);
    const ypx = s.y >> 8;
    // A sky lantern touched: grab it and ride.
    for (let i = 0; i < tower.sky.length; i++) {
      if (s.gotSky[i]) continue;
      const p = moonSkyAt(tower.sky[i]!, s.tick);
      if (!p || Math.abs(p.y - ypx) > 60) continue;
      if (ninjaBoxD2(s.x, ypx, p.x, p.y, b) < MOON_SKY_R * MOON_SKY_R) {
        s.gotSky = s.gotSky.slice();
        s.gotSky[i] = 1;
        s.rides += 1;
        s.mode = MODE_RIDE;
        s.ride = MOON_RIDE;
        s.rideIdx = i;
        s.vy = 0;
        s.hang = 0;
        s.grabTick = s.tick;
        moonLanded(s);
        return;
      }
    }
    // A ledge met on the way: cling to its near side.
    if (s.x !== prevX) {
      const right = s.toX > s.fromX;
      for (let i = 0; i < tower.ledges.length; i++) {
        const l = tower.ledges[i]!;
        if (l.lo > ypx + b.hh) break;
        if (!(ypx + b.hh > l.lo + 2 && ypx - b.hh < l.hi - 2)) continue;
        const face = moonLedgeX(l, right ? 0 : 1, b);
        if (right ? prevX < face && s.x >= face : prevX > face && s.x <= face) {
          s.x = face;
          s.mode = MODE_CLING;
          s.ledge = i;
          s.vy = 0;
          s.landTick = s.tick;
          moonLanded(s);
          return;
        }
      }
    }
    if (s.prog >= s.ft) {
      s.x = s.toX;
      s.mode = MODE_CLING;
      s.vy = 0;
      s.landTick = s.tick;
      moonLanded(s);
    }
    return;
  }
  // Clinging: slide by the surface under the ninja (a ledge is stone and holds at its lower end).
  const before = s.y;
  if (s.ledge >= 0) {
    const l = tower.ledges[s.ledge]!;
    s.y = Math.max((l.lo - b.hh + 3) * 256, s.y - NINJA_SLIDE[SURF_STONE]);
  } else {
    const kind = ninjaSurface(tower.patches, s.wall, s.y >> 8);
    // A vine catches the Captain at its foot and supports a held climb.
    if (moonHasVines(s.rev) && kind === SURF_MOSS) {
      const vine = tower.patches.find(p => p.wall === s.wall && p.lo <= (s.y >> 8) && p.hi >= (s.y >> 8))!;
      s.y = s.pressTick ? Math.min(vine.hi * 256, s.y + 512) : Math.max(vine.lo * 256, s.y - 256);
      s.slid += Math.max(0, before - s.y);
      return;
    }
    s.y = Math.max(b.start, s.y - NINJA_SLIDE[kind]!);
  }
  s.slid += before - s.y;
}

function moonTap(s: MoonState, input: ArcadeInputEvent | null): boolean {
  let tapped = input !== null && input.k === NINJA_INPUT_TAP;
  // A press away from a vine leaps immediately. Holding through a catch
  // climbs automatically. On a vine, distinguish a tap from a sustained
  // climb on release. A zero edge is the historical atomic tap.
  if (moonHasVines(s.rev) && input && tapped) {
    if (s.rev === MOON_GESTURE_REV && input.b !== 1 && input.b !== -1) return false;
    const onVine = s.mode === MODE_CLING && s.ledge < 0 &&
      ninjaSurface(s.tower.patches, s.wall, s.y >> 8) === SURF_MOSS;
    if (input.b === 1) {
      s.pressTick = onVine ? s.tick : -s.tick;
      tapped = !onVine;
    } else {
      if (input.b === -1) tapped = onVine && (s.pressTick ?? 0) > 0 && s.tick - s.pressTick! <= 8;
      s.pressTick = 0;
    }
  }
  return tapped;
}

function stepMoon(state: MoonState, input: ArcadeInputEvent | null): MoonState {
  if (state.ended) return state;
  const s: MoonState = { ...state, tick: state.tick + 1 };
  const tapped = moonTap(s, input);
  if (tapped) s.acted = 1;
  moveMoon(s, tapped, tapped ? input!.a : 0);
  const b = ninjaBodyFor(s.rev);
  if (s.safe > 0) s.safe -= 1;
  else if (s.mode !== MODE_STUN && hazardHit(s, b)) {
    // Knocked down onto the wall nearer the ninja, stunned for a second; the streak ends.
    s.wall = s.x * 2 < NINJA_WORLD_W ? 0 : 1;
    s.mode = MODE_STUN;
    s.x = b.clingX[s.wall]!;
    s.vy = 0;
    s.hang = 0;
    s.ride = 0;
    s.ledge = -1;
    s.stun = NINJA_STUN;
    s.safe = NINJA_STUN + NINJA_GRACE;
    s.knockTo = Math.max(b.start, s.y - moonKnockPx(s) * 256);
    s.hits += 1;
    s.hitTick = s.tick;
    s.streak = 0;
  }
  collect(s, b);
  if (s.y > s.best) s.best = s.y;
  if (s.tick >= NINJA_RUN_TICKS) s.ended = 1;
  return s;
}

/* ------------------------------- The deal ------------------------------- */

export const MOON_TAP_TICKS = 3;
export function moonInput(e: MoonEvent): ArcadeInputEvent {
  return { t: e.t, k: NINJA_INPUT_TAP, a: e.a, b: e.b ?? 0, c: 0, d: 0 };
}

export interface MoonEvent {
  /** Earlier witnesses are atomic. Revision 8 records both edges. */
  b?: 1 | -1;
  t: number;
  a: number;
}
export interface MoonDeal {
  fallback?: true;
  tower: MoonState["tower"];
  /** The route and its height in metres. From revision 8 each gesture has two edges. */
  witness: MoonEvent[];
  witnessMetres: number;
}

interface MoonPlan {
  events: MoonEvent[];
  xs: Int16Array;
  ys: Int32Array;
  landings: { tick: number; y: number; surf: number; waited: number; wall: boolean }[];
  djApex: { tick: number }[];
  leapsFrom: { tick: number; dj: boolean; wall: boolean }[];
}

function cloneMoon(s: MoonState): MoonState {
  return { ...s, gotSky: s.gotSky.slice() };
}

/** True when the route's body box (ticks from..to) never comes within `m` px of this rectangle. */
function routeClearOfRect(plan: { xs: Int16Array; ys: Int32Array }, to: number, x0: number, x1: number, y0: number, y1: number, m: number, b: NinjaBody): boolean {
  for (let t = 0; t < to; t++) {
    const x = plan.xs[t]!;
    const y = plan.ys[t]!;
    if (x + b.hw + m > x0 && x - b.hw - m < x1 && y + b.hh + m > y0 && y - b.hh - m < y1) return false;
  }
  return true;
}

/**
 * Plans the witness's route on this tower's surfaces, adding sky lanterns and ledges as it goes: at each landing a
 * wait that keeps the flow (none on ice, at most 2 ticks on moss, a short or longer wait on stone), on some leaps a
 * double jump; MOON_SKY leaps grab a lantern placed to meet them (and leap off after a seeded part of the ride, to a
 * seeded wall); several leaps meet a ledge placed in their way (and hop back).
 */
function planMoon(r: Rng, tower: MoonState["tower"], rev: number, level: MoonLevel | null = null): MoonPlan {
  const s = freshMoon(tower, rev, level);
  const lv = level ? moonLevelTable(rev)[level] : null;
  // ricoRev 5: the witness keeps the human limits (a double jump MOON_HUMAN_MOVE_TICKS or more into its leap, a leap off
  // a landing MOON_HUMAN_LAND_TICKS or more after it); rev 3 and 4 plan exactly as before.
  const human = rev >= MOON_MID_REV;
  let landT = -999;
  const skyCount = lv ? lv.sky : MOON_SKY;
  const events: MoonEvent[] = [];
  const xs = new Int16Array(NINJA_RUN_TICKS + 1);
  const ys = new Int32Array(NINJA_RUN_TICKS + 1);
  const landings: MoonPlan["landings"] = [];
  const djApex: MoonPlan["djApex"] = [];
  const leapsFrom: MoonPlan["leapsFrom"] = [];
  xs[0] = s.x;
  ys[0] = s.y >> 8;
  const skyAt: number[] = [];
  // (A level: its own count of lanterns, spread over the same stretch of the run as Normal's six.)
  for (let k = 0; k < skyCount; k++) skyAt.push(240 + k * (lv ? Math.trunc(3000 / lv.sky) : 500) + below(r, 140));
  const ledgeAt: number[] = [];
  for (let t = 120 + below(r, 200); t < NINJA_RUN_TICKS - 300; t += 330 + below(r, 220)) ledgeAt.push(t);
  let nextSky = 0;
  let nextLedge = 0;
  let tapAt = (human ? MOON_HUMAN_LAND_TICKS : 1) + below(r, 20);
  let djAt = -1;
  let djApexTick = -1;
  let offAt = -1;
  let offDir = 0;
  const gestures = rev === MOON_GESTURE_REV;
  if (gestures) tapAt = Math.max(tapAt, MOON_HUMAN_REACT_TICKS);
  let releaseAt = -1;
  let releaseDir = 0;
  for (let t = 1; t <= NINJA_RUN_TICKS; t++) {
    s.tick = t;
    const was = s.mode;
    let tap = false;
    let a = 0;
    // Never let a wait slide far enough to break the flow (a slide onto moss or ice ends the wait).
    if (s.mode === MODE_CLING && t < tapAt && s.slid >= MOON_FLOW_SLIDE - 3 * 256) tapAt = human ? Math.max(t, landT + MOON_HUMAN_LAND_TICKS) : t;
    // Plan against the actual climb during a vine tap. Place features on
    // launch, which occurs on release when the press started on a vine.
    const press = (s.mode === MODE_CLING && t === tapAt) ||
      (s.mode === MODE_FLIGHT && t === djAt) || (s.mode === MODE_RIDE && t === offAt);
    if (gestures) {
      const down = press && t + MOON_TAP_TICKS <= NINJA_RUN_TICKS;
      if (down) {
        releaseAt = t + MOON_TAP_TICKS;
        releaseDir = s.mode === MODE_RIDE ? offDir : 1;
      }
      if (down || t === releaseAt) {
        const edge: MoonEvent = { t, a: releaseDir, b: down ? 1 : -1 };
        events.push(edge);
        tap = moonTap(s, moonInput(edge));
        a = edge.a;
      }
    } else {
      tap = press;
      if (tap && s.mode === MODE_RIDE) a = offDir;
    }
    if (s.mode === MODE_CLING && tap) {
      djAt = -1;
      const onWall = s.ledge < 0;
      let feature = false;
      if (onWall && nextSky < skyCount && t >= skyAt[nextSky]!) feature = placeSky(r, s, t, xs, ys, tower, lv) && (nextSky++, true);
      if (!feature && onWall && nextLedge < ledgeAt.length && t >= ledgeAt[nextLedge]!) feature = placeLedge(r, s, t, xs, ys, tower) && (nextLedge++, true);
      // This leap: a double jump on about one in three, somewhere in its first two thirds.
      if (!feature && below(r, 100) < 34) {
        djAt = t + (human ? MOON_HUMAN_MOVE_TICKS : 7) + below(r, 10);
        djApexTick = djAt + 8;
      }
      leapsFrom.push({ tick: t, dj: djAt > 0, wall: onWall });
    }
    if (tap && !gestures) events.push({ t, a });
    moveMoon(s, tap, a);
    if (t === djApexTick) djApex.push({ tick: t });
    if (was !== MODE_RIDE && s.mode === MODE_RIDE) {
      offAt = t + 30 + below(r, 60);
      offDir = below(r, 2) === 0 ? -1 : 1;
    }
    if (was === MODE_FLIGHT && s.mode === MODE_CLING) {
      const onWall = s.ledge < 0;
      const surf = onWall ? ninjaSurface(tower.patches, s.wall, s.y >> 8) : SURF_STONE;
      let wait = 0;
      if (!onWall) wait = below(r, 4);
      else if (surf === SURF_ICE) wait = 0;
      else if (surf === SURF_MOSS) wait = below(r, 3);
      else {
        const roll = below(r, 100);
        wait = roll < 58 ? 0 : roll < 82 ? 3 + below(r, 10) : 14 + below(r, 18);
      }
      landings.push({ tick: t, y: s.y >> 8, surf, waited: wait, wall: onWall });
      tapAt = human ? t + Math.max(MOON_HUMAN_LAND_TICKS, 1 + wait) : t + 1 + wait;
      landT = t;
    }
    xs[t] = s.x;
    ys[t] = s.y >> 8;
  }
  return { events, xs, ys, landings, djApex, leapsFrom };
}

/** Places a sky lantern where this leap (taken at tick t) will be in mid-gap; false when it can't. */
function placeSky(r: Rng, s: MoonState, t: number, xs: Int16Array, ys: Int32Array, tower: MoonState["tower"], lv: MoonLevelCfg | null = null): boolean {
  const vy = lv ? lv.skyVy : MOON_SKY_VY;
  const m = 9 + below(r, 6);
  const lead = 120 + below(r, 180);
  const c = cloneMoon(s);
  c.tick = t;
  moveMoon(c, true, 0);
  for (let k = 1; k < m; k++) {
    c.tick = t + k;
    moveMoon(c, false, 0);
    if (c.mode !== MODE_FLIGHT) return false;
  }
  const b = ninjaBodyFor(s.rev);
  const lx = c.x;
  const ly = (c.y >> 8) + b.hh + MOON_SKY_R - 4;
  if (lx < 130 || lx > NINJA_WORLD_W - 130) return false;
  const sky: MoonSky = { x: lx, y0: ly - ((lead * vy) >> 8), t0: t + m - 1 - lead, ...(lv ? { vy } : {}) };
  if (sky.t0 < 1) return false;
  // The route so far never comes near it while it floats.
  for (let k = sky.t0; k < t; k++) {
    const p = moonSkyAt(sky, k)!;
    if (ninjaBoxD2(xs[k]!, ys[k]!, p.x, p.y, b) < (MOON_SKY_R + 10) ** 2) return false;
  }
  // Clear of the ledges (by 40 px over its whole float).
  for (const l of tower.ledges) {
    if (Math.abs(l.x - lx) < 60 && sky.y0 - 40 < l.hi && sky.y0 + ((MOON_SKY_LIFE * vy) >> 8) + 40 > l.lo) return false;
  }
  tower.sky.push(sky);
  s.gotSky = s.gotSky.concat(0);
  return true;
}

/** Places a ledge in this leap's way (taken at tick t from a wall); false when it can't. */
function placeLedge(r: Rng, s: MoonState, t: number, xs: Int16Array, ys: Int32Array, tower: MoonState["tower"]): boolean {
  const lx = (NINJA_WORLD_W >> 1) + below(r, 41) - 20;
  const right = s.wall === 0;
  const b = ninjaBodyFor(s.rev);
  const face = right ? lx - MOON_LEDGE_HW - b.hw : lx + MOON_LEDGE_HW + b.hw;
  const c = cloneMoon(s);
  c.tick = t;
  moveMoon(c, true, 0);
  let at = -1;
  for (let k = 1; k < NINJA_LEAP_TICKS + 2; k++) {
    if (c.mode !== MODE_FLIGHT) return false;
    if (right ? c.x >= face : c.x <= face) {
      at = c.y >> 8;
      break;
    }
    c.tick = t + k;
    moveMoon(c, false, 0);
  }
  if (at < 0) return false;
  const lo = at - 40 - below(r, 20);
  const hi = lo + 130 + below(r, 50);
  if (!routeClearOfRect({ xs, ys }, t, lx - MOON_LEDGE_HW, lx + MOON_LEDGE_HW, lo, hi, 4, b)) return false;
  const last = tower.ledges[tower.ledges.length - 1];
  if (last && lo < last.hi + 120) return false;
  for (const sk of tower.sky) {
    if (Math.abs(sk.x - lx) < 60 && sk.y0 - 40 < hi && sk.y0 + ((MOON_SKY_LIFE * (sk.vy ?? MOON_SKY_VY)) >> 8) + 40 > lo) return false;
  }
  tower.ledges.push({ x: lx, lo, hi });
  return true;
}

/** A shuriken's band clear of every ledge (they would pass through one). */
function shurikenClearOfLedges(sh: NinjaShuriken, ledges: readonly MoonLedge[]): boolean {
  const y0 = Math.min(sh.y0, sh.y0 + sh.dy) - SHURIKEN_R - 30;
  const y1 = Math.max(sh.y0, sh.y0 + sh.dy) + SHURIKEN_R + 30;
  return ledges.every((l) => l.hi < y0 || l.lo > y1);
}

function buildMoon(r: Rng, patches: NinjaPatch[], rev: number, level: MoonLevel | null = null): { tower: MoonState["tower"]; plan: MoonPlan } {
  const b = ninjaBodyFor(rev);
  const lv = level ? moonLevelTable(rev)[level] : null;
  /** A level's hazard spacing (Normal's ÷ its density) and shuriken period (× its pace); Normal's exactly at Normal. */
  const spaced = (gap: number) => (lv ? Math.trunc((gap * 1000) / lv.blades) : gap);
  const paced = (period: number) => (lv ? Math.max(30, Math.trunc((period * lv.pace) / 1000)) : period);
  /** A level with fewer blades than Normal leaves out a share of the placed-on-purpose ones (true: keep). */
  const keep = () => !lv || lv.blades >= 1000 || below(r, 1000) < lv.blades;
  const tower: MoonState["tower"] = { katanas: [], shurikens: [], patches, coins: [], lanterns: [], scrolls: [], ledges: [], sky: [] };
  const plan = planMoon(r, tower, rev, level);
  const topPx = plan.ys[NINJA_RUN_TICKS]!;
  const lastUseful = NINJA_RUN_TICKS - 180;
  const asPlan = plan as unknown as Plan;
  // Index every 256 px height band the route visits, including revisits after a slide.
  // Limit placement checks to ticks inside the original vertical rejection bounds.
  const spans = new Map<number, { first: number; last: number }>();
  if (rev === MOON_GESTURE_REV) {
    for (let t = 0; t <= NINJA_RUN_TICKS; t++) {
      const band = plan.ys[t]! >> 8;
      const span = spans.get(band);
      if (span) span.last = t;
      else spans.set(band, { first: t, last: t });
    }
  }
  function ticksNear(y: number, radius: number): [number, number] {
    if (rev !== MOON_GESTURE_REV) return [0, NINJA_RUN_TICKS];
    let from = NINJA_RUN_TICKS, to = -1;
    for (let band = (y - radius) >> 8; band <= (y + radius) >> 8; band++) {
      const span = spans.get(band);
      if (span) {
        from = Math.min(from, span.first);
        to = Math.max(to, span.last);
      }
    }
    return [from, to];
  }
  const clearKatana = (k: NinjaKatana) => katanaClear(k, asPlan, b, ...ticksNear(k.y, 70));
  const clearShuriken = (sh: NinjaShuriken) => shurikenClear(sh, asPlan, b, ...ticksNear(sh.y0 + (sh.dy >> 1), Math.abs(sh.dy) + 80));

  // Scrolls: at the top of three double-jump lines, spread through the route (rare, on harder lines).
  const apexes = plan.djApex.filter((a) => a.tick > 200 && a.tick < lastUseful);
  for (let k = 0; k < MOON_SCROLLS && apexes.length; k++) {
    const a = apexes[Math.min(apexes.length - 1, Math.trunc(((k + 0.5) * apexes.length) / MOON_SCROLLS))]!;
    tower.scrolls.push({ x: plan.xs[a.tick]!, y: plan.ys[a.tick]! });
  }
  // Katanas where a plain leap would land on a double-jump leap's wall (so the double jump is the way past).
  for (const leap of plan.leapsFrom) {
    if (!leap.dj || !leap.wall || leap.tick < 90) continue;
    const p = plainLeapPoint(asPlan, leap.tick, NINJA_LEAP_TICKS, b);
    const k: NinjaKatana = { wall: p.x < NINJA_WORLD_W / 2 ? 0 : 1, y: p.y };
    if (clearKatana(k) && keep()) tower.katanas.push(k);
  }
  // Katanas up each wall, closer together higher up, each clear of the route.
  for (let wall = 0; wall < 2; wall++) {
    let y = 300 + below(r, 160);
    while (y < TOWER_TOP) {
      for (let tries = 0; tries < 8; tries++) {
        const k = { wall, y: y + tries * 14 };
        if (y > topPx + 200 || clearKatana(k)) {
          tower.katanas.push(k);
          break;
        }
      }
      y += spaced(Math.max(110, 300 - Math.trunc(y / 60)) + below(r, 140));
    }
  }
  // Shurikens where a leap-at-once would be on the witness's waited wall landings (so waiting is the way past).
  for (const land of plan.landings) {
    if (!land.wall || land.waited < 6 || land.tick < 120 || land.tick > lastUseful) continue;
    const leapTick = land.tick + 1;
    const m = 8 + below(r, 10);
    const p = plainLeapPoint(asPlan, leapTick, m, b);
    const period = paced(80 + below(r, 60));
    const dy = below(r, 81) - 40;
    const u = clampInt(Math.trunc(((p.x - SHURIKEN_X0) * period) / (SHURIKEN_X1 - SHURIKEN_X0)), 0, period);
    const y0 = p.y - Math.trunc((dy * u) / period);
    const at = leapTick - 1 + m;
    const goingRight = below(r, 2) === 0;
    const cyc = 2 * period;
    const pos = goingRight ? u : cyc - u;
    const phase = (((pos - at) % cyc) + cyc) % cyc;
    const sh = { y0, dy, period, phase };
    if (clearShuriken(sh) && shurikenClearOfLedges(sh, tower.ledges) && keep()) tower.shurikens.push(sh);
  }
  // Shurikens through the tower, closer together higher up, each clear of the route and the ledges.
  let y = 700 + below(r, 200);
  while (y < TOWER_TOP) {
    for (let tries = 0; tries < 6; tries++) {
      const period = paced(70 + below(r, 70));
      const sh = { y0: y + tries * 18, dy: below(r, 121) - 60, period, phase: below(r, 2 * period) };
      if ((y > topPx + 200 || clearShuriken(sh)) && shurikenClearOfLedges(sh, tower.ledges)) {
        tower.shurikens.push(sh);
        break;
      }
    }
    y += spaced(Math.max(170, 420 - Math.trunc(y / 50)) + below(r, 160));
  }
  tower.katanas.sort((a, b) => a.y - b.y || a.wall - b.wall);
  tower.shurikens.sort((a, b) => Math.min(a.y0, a.y0 + a.dy) - Math.min(b.y0, b.y0 + b.dy));
  return { tower, plan };
}

/** Plays a tap list (tick and direction) through the real rev-3 (or rev-4 or rev-5) run (the deal's proof and the oracle's). */
export function moonPlayEvents(seed: number, events: readonly MoonEvent[], rev = MOON_REV, level: MoonLevel | null = null): MoonState {
  let s = moonInit(seed, rev, level);
  const at = new Map(events.map((e) => [e.t, moonInput(e)]));
  while (!s.ended) s = stepMoon(s, at.get(s.tick + 1) ?? null);
  return s;
}

/** True when a rev-3, rev-4 or rev-5 state earned every part in full (the deal's proof). */
function moonPerfect(s: MoonState): boolean {
  return s.hits === 0 && s.scrolls === MOON_SCROLLS && s.rides === moonSkyCount(s) && s.flow * MOON_FLOW_EACH >= MOON_FLOW_MAX && ninjaMetres(s) >= moonFullM(s);
}

/** Where the renderer's camera sits on a tick (ninjaCamera: the ninja's height, the floor never above the bottom), px. */
export function moonViewCam(ypx: number): number {
  return Math.max(ypx, MOON_VIEW_CAM_MIN);
}

/** Why a witness breaks the human limits (moonWitnessHuman), or "" when it keeps them. */
export let moonHumanFailure = "";

/**
 * ricoRev 5's human limits on a tap list (the deal's witness; scripts read it too): played through the real step,
 *  - every input comes at least MOON_HUMAN_MOVE_TICKS (0.15 s) after the one before;
 *  - every input while resting (on a wall, a ledge, a lantern, or the floor at the start) comes at least
 *    MOON_HUMAN_LAND_TICKS after that rest began (the landing seen coming: a 0.25 s reaction anticipated by 12 ticks);
 *  - every katana, shuriken, scroll, sky lantern and ledge that comes within MOON_HUMAN_NEAR px of the ninja's body
 *    between an input and the next (60 ticks for the last) was in the camera's view MOON_HUMAN_REACT_TICKS (0.25 s)
 *    before that input (a lantern also already in the sky), so the input can be a reaction to it.
 * Returns true when all three hold (moonHumanFailure says why not).
 */
export function moonWitnessHuman(tower: MoonState["tower"], events: readonly MoonEvent[], rev: number, level: MoonLevel | null = null): boolean {
  moonHumanFailure = "";
  if (rev === MOON_GESTURE_REV) return !!proveMoonGestures(tower, events, level);
  const sorted = [...events].sort((p, q) => p.t - q.t);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i]!.t - sorted[i - 1]!.t < MOON_HUMAN_MOVE_TICKS) {
      moonHumanFailure = `inputs at ${sorted[i - 1]!.t} and ${sorted[i]!.t}`;
      return false;
    }
  }
  // The run: each tick's place, and the tick each rest began.
  const xs = new Int16Array(NINJA_RUN_TICKS + 1);
  const ys = new Int32Array(NINJA_RUN_TICKS + 1);
  let s = freshMoon(tower, rev, level);
  xs[0] = s.x;
  ys[0] = s.y >> 8;
  const at = new Map(sorted.map((e) => [e.t, e.a]));
  let restFrom = 0;
  while (!s.ended) {
    const t = s.tick + 1;
    const a = at.get(t);
    if (a !== undefined && (s.mode === MODE_CLING || s.mode === MODE_RIDE) && t - restFrom < MOON_HUMAN_LAND_TICKS) {
      moonHumanFailure = `a leap at ${t}, ${t - restFrom} ticks after landing`;
      return false;
    }
    const was = s.mode;
    s = stepMoon(s, a === undefined ? null : { t, k: NINJA_INPUT_TAP, a, b: 0, c: 0, d: 0 });
    if (was !== s.mode && (s.mode === MODE_CLING || s.mode === MODE_RIDE)) restFrom = s.tick;
    xs[s.tick] = s.x;
    ys[s.tick] = s.y >> 8;
  }
  return moonRouteVisible(tower, sorted, rev, xs, ys, s.tick);
}

/** Same reaction test for the frozen generator trace and offline proofs with live controls.
 * Coordinates come from the respective replay, decisions are ordered gesture starts. */
export function moonRouteVisible(tower: MoonState["tower"], sorted: readonly MoonEvent[], rev: number, xs: Int16Array, ys: Int32Array, end: number): boolean {
  const b = ninjaBodyFor(rev);
  const N2 = MOON_HUMAN_NEAR * MOON_HUMAN_NEAR;
  const inView = (v: number, lo: number, hi: number) => {
    const cam = moonViewCam(ys[v]!);
    return hi >= cam - MOON_VIEW_BELOW && lo <= cam + MOON_VIEW_ABOVE;
  };
  const rectD2 = (x: number, y: number, x0: number, x1: number, y0: number, y1: number) => {
    const dx = Math.max(0, x0 - (x + b.hw), x - b.hw - x1);
    const dy = Math.max(0, y0 - (y + b.hh), y - b.hh - y1);
    return dx * dx + dy * dy;
  };
  for (let i = 0; i < sorted.length; i++) {
    const t0 = sorted[i]!.t;
    const t1 = Math.min(end, i + 1 < sorted.length ? sorted[i + 1]!.t : t0 + 60);
    const v = Math.max(0, t0 - MOON_HUMAN_REACT_TICKS);
    for (let t = t0; t <= t1; t++) {
      const x = xs[t]!;
      const y = ys[t]!;
      const lo = y - b.hh - MOON_HUMAN_NEAR - 40;
      const hi = y + b.hh + MOON_HUMAN_NEAR + 40;
      for (const k of tower.katanas) {
        if (k.y < lo || k.y > hi) continue;
        const x0 = k.wall === 0 ? NINJA_WALL_L : NINJA_WALL_R - KATANA_LEN;
        if (rectD2(x, y, x0, x0 + KATANA_LEN, k.y - KATANA_HALF, k.y + KATANA_HALF) <= N2 && !inView(v, k.y - KATANA_HALF, k.y + KATANA_HALF)) {
          moonHumanFailure = `a katana at ${k.y} px near the input at ${t0}, out of view at ${v}`;
          return false;
        }
      }
      for (const sh of tower.shurikens) {
        if (Math.max(sh.y0, sh.y0 + sh.dy) + SHURIKEN_R < lo || Math.min(sh.y0, sh.y0 + sh.dy) - SHURIKEN_R > hi) continue;
        const p = shurikenAt(sh, t);
        const r = MOON_HUMAN_NEAR + SHURIKEN_R;
        if (ninjaBoxD2(x, y, p.x, p.y, b) <= r * r) {
          const q = shurikenAt(sh, v);
          if (!inView(v, q.y - SHURIKEN_R, q.y + SHURIKEN_R)) {
            moonHumanFailure = `a shuriken near the input at ${t0}, out of view at ${v}`;
            return false;
          }
        }
      }
      for (const c of tower.scrolls) {
        const r = MOON_HUMAN_NEAR + SCROLL_R;
        if (ninjaBoxD2(x, y, c.x, c.y, b) <= r * r && !inView(v, c.y - SCROLL_R, c.y + SCROLL_R)) {
          moonHumanFailure = `a scroll near the input at ${t0}, out of view at ${v}`;
          return false;
        }
      }
      for (const l of tower.sky) {
        const p = moonSkyAt(l, t);
        const r = MOON_HUMAN_NEAR + MOON_SKY_R;
        if (!p || ninjaBoxD2(x, y, p.x, p.y, b) > r * r) continue;
        const q = moonSkyAt(l, v);
        if (!q || !inView(v, q.y - MOON_SKY_R, q.y + MOON_SKY_R)) {
          moonHumanFailure = `a sky lantern near the input at ${t0}, not in view at ${v}`;
          return false;
        }
      }
      for (const l of tower.ledges) {
        if (rectD2(x, y, l.x - MOON_LEDGE_HW, l.x + MOON_LEDGE_HW, l.lo, l.hi) <= N2 && !inView(v, l.lo, l.hi)) {
          moonHumanFailure = `a ledge near the input at ${t0}, out of view at ${v}`;
          return false;
        }
      }
    }
  }
  return true;
}

/** A complete, paired pointer route through the finished hazards and pickups.
 * Run the actual scorer without an Overcharge window.
 * Only presses are decisions. The release of each short tap is predetermined. */
function proveMoonGestures(tower: MoonState["tower"], events: readonly MoonEvent[], level: MoonLevel | null): MoonState | null {
  const rev = MOON_GESTURE_REV;
  const xs = new Int16Array(NINJA_RUN_TICKS + 1);
  const ys = new Int32Array(NINJA_RUN_TICKS + 1);
  let s = freshMoon(tower, rev, level);
  xs[0] = s.x;
  ys[0] = s.y >> 8;
  let i = 0, rest = 0, next = MOON_HUMAN_REACT_TICKS;
  const decisions: MoonEvent[] = [];
  while (!s.ended) {
    const e = events[i]?.t === s.tick + 1 ? events[i++] : null;
    if (e) {
      if (i % 2) {
        if (e.b !== 1 || Math.abs(e.a) !== 1 || e.t < next) return null;
        if (s.mode !== MODE_FLIGHT && e.t - rest < MOON_HUMAN_LAND_TICKS) return null;
        next = e.t + MOON_HUMAN_MOVE_TICKS;
        decisions.push(e);
      } else {
        const down = events[i - 2]!;
        if (e.b !== -1 || e.a !== down.a || e.t !== down.t + MOON_TAP_TICKS) return null;
      }
    }
    const was = s.mode;
    s = stepMoon(s, e ? moonInput(e) : null);
    if (s.hits) return null;
    if (s.mode !== was && s.mode !== MODE_FLIGHT) rest = s.tick;
    xs[s.tick] = s.x;
    ys[s.tick] = s.y >> 8;
  }
  if (i !== events.length || i % 2 || !moonPerfect(s) || moonScore(s) !== 200) return null;
  return moonRouteVisible(tower, decisions, rev, xs, ys, s.tick) ? s : null;
}

export const MOON_GESTURE_TRIES = 12;
export const MOON_FALLBACK_SEED = 12345;

/** Always run the identical proof for the backup, including under a cold cache. */
export function moonGestureFallback(level: MoonLevel | null): MoonDeal {
  const deal = moonBuildDeal(MOON_FALLBACK_SEED, MOON_GESTURE_REV, level);
  return { ...deal, fallback: true };
}

/**
 * Builds a tower for this stamp (rev 3, rev 4's bigger body or rev 5's 30 × 60 one) and proves it: the witness through
 * the real step of the same stamp. Rev 4 and 5 draw their attempts from the same seeded stream as rev 3, so their towers
 * are rev 3's plans re-made with their own body (the hazards and ledges then placed, and the whole proved, for that body).
 */
/** The last moonBuildDeal's attempts (a statistic for the scripts): attempts built, whether it ended on a proved tower, and how many perfect witnesses broke the human limits. */
export const moonBuildStats = { attempts: 0, proved: false, limitFails: 0 };
export function moonBuildDeal(seed: number, rev = MOON_REV, level: MoonLevel | null = null): MoonDeal {
  // A level (ricoRev 4 and 5): its own settings and its own attempt stream; Normal exactly as before.
  const lvl = moonLevelOf(rev, level);
  const lv = lvl ? moonLevelTable(rev)[lvl] : null;
  // ricoRev 5: a tower is kept only when its witness also keeps the human limits (moonWitnessHuman).
  const human = rev >= MOON_MID_REV;
  let fallback: MoonDeal | null = null;
  moonBuildStats.limitFails = 0;
  moonBuildStats.proved = false;
  for (let attempt = 0; ; attempt++) {
    if (rev === MOON_GESTURE_REV && attempt === MOON_GESTURE_TRIES) {
      if (seed === MOON_FALLBACK_SEED) throw new Error("Moon Climb fallback lost its gesture proof");
      return moonGestureFallback(lvl);
    }
    // The first fallback candidate on rev 7 is itself proved with the
    // same movement, level and human limits (action-redesign-check).
    if (attempt > 60 && rev === 7) {
      if (seed === 12345) throw new Error("Moon Climb fallback lost its witness");
      return moonBuildDeal(12345, rev, lvl);
    }
    moonBuildStats.attempts = attempt + 1;
    const r: Rng = { s: (seed ^ Math.imul(attempt + 1, 0x7f4a7c15) ^ (lv ? lv.salt : 0)) | 0 };
    const patches = buildPatches(r, lv);
    const { tower, plan } = buildMoon(r, patches, rev, lvl);
    if (tower.sky.length !== (lv ? lv.sky : MOON_SKY) || tower.scrolls.length !== MOON_SCROLLS) {
      if (attempt >= 60 && rev !== 7) return fallback ?? { tower, witness: plan.events, witnessMetres: 0 };
      continue;
    }
    if (rev === MOON_GESTURE_REV) {
      const proof = proveMoonGestures(tower, plan.events, lvl);
      if (!proof) continue;
      moonBuildStats.proved = true;
      return { tower, witness: plan.events, witnessMetres: ninjaMetres(proof) };
    }
    let s = freshMoon(tower, rev, lvl);
    const at = new Map(plan.events.map((e) => [e.t, e.a]));
    while (!s.ended) {
      const a = at.get(s.tick + 1);
      s = stepMoon(s, a === undefined ? null : { t: s.tick + 1, k: NINJA_INPUT_TAP, a, b: 0, c: 0, d: 0 });
    }
    const deal = { tower, witness: plan.events, witnessMetres: ninjaMetres(s) };
    if (moonPerfect(s)) {
      if (!human || moonWitnessHuman(tower, plan.events, rev, lvl)) {
        moonBuildStats.proved = true;
        return deal;
      }
      moonBuildStats.limitFails += 1;
    }
    fallback ??= deal;
    if (attempt >= 60 && rev !== 7) return fallback;
  }
}

const MOON_CACHE = new Map<string, MoonDeal>();
export function moonDeal(seed: number, rev = MOON_REV, level: MoonLevel | null = null): MoonDeal {
  const lvl = moonLevelOf(rev, level);
  const r = moonRevOf(rev);
  const key = `${r}:${seed}${lvl ? `:${lvl}` : ""}`;
  let d = MOON_CACHE.get(key);
  if (!d) {
    d = moonBuildDeal(seed, r, lvl);
    if (MOON_CACHE.size >= 8) MOON_CACHE.delete(MOON_CACHE.keys().next().value!);
    MOON_CACHE.set(key, d);
  }
  return d;
}

export function moonInit(seed: number, rev = MOON_REV, level: MoonLevel | null = null): MoonState {
  const r = moonRevOf(rev);
  const lvl = moonLevelOf(r, level);
  return freshMoon(moonDeal(seed | 0, r, lvl).tower, r, lvl);
}

/* ------------------------------- Scoring ------------------------------- */

/** True for a Moon Climb state (ricoRev 3, 4 or 5). */
export function isMoonState(state: Pick<NinjaState, "rev"> | null | undefined): boolean {
  return !!state && (state.rev === MOON_REV || state.rev === MOON_BIG_REV || state.rev === MOON_MID_REV || (state.rev ?? 0) >= MOON_REV_RACE || moonHasVines(state.rev));
}

export function moonStdParts(state: MoonState): StdPart[] | null {
  if (!state || !isMoonState(state) || !state.std) return null;
  const spec = moonBaseSpec(state.rev);
  const m = ninjaMetres(state);
  // ricoRev 5: each part on a straight line to its own full line (Normal's MOON_MID_LINES, a level's its own).
  const L = moonLinesFor(state.rev, state.lvl);
  if (L) {
    const base5 = moonStdSpecFor(state.rev, state.lvl ?? null);
    // ricoRev 6 (Overcharge, stage 12 O3): the metres climbed in the window count once more (ocExtra), under the same full line.
    const lspec = state.oc ? { ...base5, rev: MOON_OC_REV } : base5;
    const oc = ocExtraOf(state);
    return [
      stdPart(lspec, "core", stdLine(L.coreMax, m + oc, L.fullM), `${m} m${state.oc ? ` (${oc} m more in Overcharge)` : ""}`),
      stdPart(lspec, "flow", stdLine(L.flowMax, state.flow, L.flowFull), `best Flow ×${state.bestStreak}`),
      stdPart(lspec, "rides", stdLine(L.ridesMax, state.rides, L.ridesFull), `${state.rides} / ${moonSkyCount(state)}`),
      stdPart(lspec, "scrolls", stdLine(L.scrollsMax, state.scrolls, L.scrollsFull), `${state.scrolls} / ${MOON_SCROLLS}`),
    ];
  }
  // A level (ricoRev 4): its own height maximum and full height, its own count of lanterns.
  const lv = moonLevelCfg(state);
  if (lv) {
    const lspec = moonStdSpecFor(state.rev, state.lvl!);
    return [
      stdPart(lspec, "core", stdLine(lv.coreMax, m, lv.fullM), `${m} m`),
      stdPart(lspec, "flow", Math.min(MOON_FLOW_MAX, state.flow * MOON_FLOW_EACH), `best Flow ×${state.bestStreak}`),
      stdPart(lspec, "rides", Math.min(lv.rideEach * lv.sky, state.rides * lv.rideEach), `${state.rides} / ${lv.sky}`),
      stdPart(lspec, "scrolls", Math.min(MOON_SCROLLS_MAX, state.scrolls * MOON_SCROLL_EACH), `${state.scrolls} / ${MOON_SCROLLS}`),
    ];
  }
  return [
    stdPart(spec, "core", stdLine(MOON_CORE_MAX, m, MOON_CORE_FULL_M), `${m} m`),
    stdPart(spec, "flow", Math.min(MOON_FLOW_MAX, state.flow * MOON_FLOW_EACH), `best Flow ×${state.bestStreak}`),
    stdPart(spec, "rides", Math.min(MOON_RIDES_MAX, state.rides * MOON_RIDE_EACH), `${state.rides} / ${MOON_SKY}`),
    stdPart(spec, "scrolls", Math.min(MOON_SCROLLS_MAX, state.scrolls * MOON_SCROLL_EACH), `${state.scrolls} / ${MOON_SCROLLS}`),
  ];
}

/** Any revision's parts (null for the original shaft). */
export function ricochetStdParts(state: NinjaState): StdPart[] | null {
  if (isMoonState(state)) return moonStdParts(state as MoonState);
  return ninjaStdParts(state);
}

export function moonScore(state: MoonState): number {
  return stdScore(moonStdParts(state) ?? [], Boolean(state.acted));
}

export function moonBandParts(state: MoonState): BandParts {
  const parts = moonStdParts(state) ?? [];
  const core = parts[0]?.points ?? 0;
  const m = ninjaMetres(state);
  return { units: m, points: core, bonus: stdSum(parts) - core, penalty: 0, finished: state.ended === 1, text: `${m} m climbed` };
}

/** Either revision's band parts. */
export function ricochetBandParts(state: NinjaState): BandParts {
  return isMoonState(state) ? moonBandParts(state as MoonState) : ninjaBandParts(state);
}

/* ------------------------------ Checkpoints ------------------------------ */

export const MOON_CHECKPOINT_KEYS = ["tick", "mode", "wall", "x", "y", "best", "hits", "rides", "flow", "scrolls", "checksum"] as const;
export interface MoonCheckpoint {
  tick: number;
  mode: number;
  wall: number;
  x: number;
  y: number;
  best: number;
  hits: number;
  rides: number;
  flow: number;
  scrolls: number;
  checksum: number;
}

export function moonCheckpoint(s: MoonState): MoonCheckpoint {
  const snap = { tick: s.tick, mode: s.mode, wall: s.wall, x: s.x, y: s.y, best: s.best, hits: s.hits, rides: s.rides, flow: s.flow, scrolls: s.scrolls };
  let checksum = 0x811c9dc5;
  // ricoRev 6 (Overcharge, stage 12 O3) folds its window and extra in last, so every earlier checksum is unchanged.
  for (const v of [...Object.values(snap), s.vy, s.prog, s.hang, s.dj, s.stun, s.safe, s.leaps, s.ledge, s.ride, s.streak, s.slid, s.toX, s.ft, ...(s.oc ? [s.oc.from, s.ocExtra ?? 0] : []), ...(moonHasVines(s.rev) ? [s.rev, s.pressTick ?? 0] : []), ...(s.race ? [s.rev, s.pressTick ?? 0, s.race.crouch, ...s.race.back] : [])]) {
    checksum ^= v | 0;
    checksum = Math.imul(checksum, 0x01000193) >>> 0;
  }
  return { ...snap, checksum };
}

export const moonGame: ArcadeGame<MoonState, ArcadeInputEvent | null> = {
  key: "ricochet",
  runTicks: NINJA_RUN_TICKS,
  init: moonInit,
  step: stepMoon,
  isOver: (s) => s.ended !== 0,
  score: moonScore,
  draw: () => {},
  inputRanges: [inputRange(NINJA_INPUT_TAP, [-1, 1])],
};

/** Moon Climb's bigger ninja (ricoRev 4): rev 3's game, its towers dealt and played with MOON_BIG_BODY. */
export const moonBigGame: ArcadeGame<MoonState, ArcadeInputEvent | null> = {
  ...moonGame,
  init: (seed: number) => moonInit(seed, MOON_BIG_REV),
};

/** Moon Climb's 30 × 60 ninja (ricoRev 5): rev 4's game, its towers dealt and played with MOON_MID_BODY. */
export const moonMidGame: ArcadeGame<MoonState, ArcadeInputEvent | null> = {
  ...moonGame,
  init: (seed: number) => moonInit(seed, MOON_MID_REV),
};

/** The level games, by stamp (4 or 5) and level. */
const MOON_LEVEL_GAMES = new Map<string, ArcadeGame<MoonState, ArcadeInputEvent | null>>();
/** Moon Climb's game for a stamp (rev 3, 4 or 5) and, on rev 4 and 5, a stored level (absent or Normal: that stamp's Normal game). */
export function moonGameFor(rev: number | null | undefined, level?: unknown): ArcadeGame<MoonState, ArcadeInputEvent | null> {
  if ((rev ?? 0) >= MOON_REV_RACE) throw new Error("the race's game is moonRaceGameFor (moonRace.ts)");
  if (moonHasVines(rev)) {
    const lvl = moonLevelOf(rev, level);
    const key = "vine:" + rev + ":" + lvl;
    let game = MOON_LEVEL_GAMES.get(key);
    if (!game) {
      const range = inputRange(NINJA_INPUT_TAP, [-1, 1], [-1, 1]);
      if (rev === MOON_GESTURE_REV) range.requireEdge = true;
      game = withOvercharge({ ...moonMidGame, inputRanges: [range], init: seed => moonInit(seed, rev, lvl) }, ninjaMetres);
      MOON_LEVEL_GAMES.set(key, game);
    }
    return game;
  }
  if (rev === MOON_OC_REV) return moonOverchargeFor(level);
  const r = moonRevOf(rev);
  const lvl = moonLevelOf(r, level);
  if (!lvl) return r === MOON_MID_REV ? moonMidGame : r === MOON_BIG_REV ? moonBigGame : moonGame;
  const key = `${r}:${lvl}`;
  let g = MOON_LEVEL_GAMES.get(key);
  if (!g) MOON_LEVEL_GAMES.set(key, (g = { ...(r === MOON_MID_REV ? moonMidGame : moonBigGame), init: (seed: number) => moonInit(seed, r, lvl) }));
  return g;
}

/** The ninja climb's game for a stamp (rev 2, 3, 4 or 5) and its stored level (rev 4 and 5). */
export function ninjaGameFor(rev: number | null | undefined, level?: unknown): ArcadeGame<NinjaState, ArcadeInputEvent | null> {
  return ((rev ?? 0) >= MOON_REV ? moonGameFor(rev, level) : ninjaGame) as ArcadeGame<NinjaState, ArcadeInputEvent | null>;
}

/* ================= Overcharge (ricoRev 6, stage 12 O3, 4 Dec 2026) ================= */

/**
 * ricoRev 6 (docs/arcade-standard/ricochet.md "ricoRev 6"): ricoRev 5's play exactly at every level, on the same towers,
 * with one seeded 8 s window (overcharge.ts) in which every metre climbed counts twice towards Height (its full line and
 * cap unchanged). States add `oc` and `ocExtra`, folded into the checkpoint checksum last; `rev` stays 5, as its play
 * (the 30 × 60 ninja, its towers and lines) reads it, so moonRevOf maps 6 to 5.
 */
export const MOON_OC_REV = 6;
export const MOON_OC_STD_SPEC: StdSpec = { ...MOON_MID_STD_SPEC, rev: MOON_OC_REV };

const moonOverchargeByLevel = new Map<string, ArcadeGame<MoonState, ArcadeInputEvent | null>>();
/** ricoRev 6 at a level (Normal when none): ricoRev 5's game there, with Overcharge. */
function moonOverchargeFor(level?: unknown): ArcadeGame<MoonState, ArcadeInputEvent | null> {
  const key = moonLevelOf(MOON_MID_REV, level) ?? "normal";
  let game = moonOverchargeByLevel.get(key);
  if (!game) {
    game = withOvercharge(moonGameFor(MOON_MID_REV, level), (s) => ninjaMetres(s));
    moonOverchargeByLevel.set(key, game);
  }
  return game;
}

export const MOON_VINE_STD_SPEC: StdSpec = { ...MOON_OC_STD_SPEC, rev: 7 };

export const MOON_GESTURE_STD_SPEC: StdSpec = { ...MOON_VINE_STD_SPEC, rev: MOON_GESTURE_REV };
