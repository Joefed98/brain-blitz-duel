/**
 * Downhill (Sports, Dec 2026; docs/arcade-standard/downhill.md): a slalom down a seeded course on the arcade engine,
 * born on the arcade scoring standard (`downhillRev` 1). The first half: written and proved, unregistered.
 *
 * You are a skier. The course is a long run of 24 gates (two poles each) down a hill between two snow fences, and ten
 * gold flags placed off the straight line between gates. You lean left or right; the skier carves sideways at a speed
 * set by the lean and runs downhill under gravity, held back by drag and by carving (the harder you carve, the more
 * speed you lose). Pass between a gate's poles to take it; a pole you clip slows you and bounces you off; a fence
 * stops your sideways run and costs speed. Reach the finish line, or the clock stops you at 60 s.
 *
 * Rooms are identical for every player: the whole course (every gate's place, every gold flag's place, the finish and
 * the par time) is dealt at init from the seed (`downhillPlan`); nothing in the run depends on the player but the
 * player's own skier.
 *
 * Input (one event a tick, the phone's log): kind 7 (ARCADE_INPUT_DRAG), `a` = the lean, −64 (hard left) … 64 (hard
 * right), 0 straight. The phone turns a drag (the finger's sideways offset from where it went down), the arrow keys
 * or, behind one permission tap, the phone's tilt into a lean and sends it only on ticks where it changes; the sim
 * holds it in between. Every control writes the same lean, so a replay never knows which one made it.
 *
 * The pole push and the tuck (Joe's gallery, #724, signed off 14 Dec 2026): kind 10 (ARCADE_INPUT_BUTTON), `a` = 1 a
 * pole push (the phone's quick swipe down, or ↑ / Space), 2 tuck (a finger held down and still, or ↓ held), 3 stand
 * up (the finger lifted, or ↓ released).
 *  - The push: while the skis run flat (|sideways| ≤ DH_FLAT_VX) a ring closes round the boots on the skier's beat:
 *    it first meets DH_BEAT_FIRST ticks after the skis went flat, then every DH_BEAT ticks. A push within
 *    DH_PUSH_FULL ticks of a meeting adds the level's `push` to the speed down the hill, within DH_PUSH_HALF ticks
 *    half of it, further off nothing; one push a beat. Mid-carve (the skis not flat) a push does nothing.
 *  - The tuck: tucked, the drag is set from the level's `tuckTop` (more speed) and the sideways speed follows the lean
 *    at `tuckTurn` (wider turns). Any change of lean ends it (sliding the finger leans and stands him up), and so does
 *    a push.
 *
 * Ghosts (later, not this half): other players' runs would be drawn from their stored logs replayed on this same
 * seed, display only, never touching this sim (see the note in src/puzzles/downhill.tsx).
 *
 * Scoring (downhillRev 1, the arcade standard; 200 in all): Gates 130 on a straight line of the 24 gates passed; Gold
 * flags 30 (3 for each of the 10); Speed 40, only on a finished run: full at the course's par time or better, 0 three
 * seconds after par (DH_SPEED_GAP; Joe, 13 Dec 2026: as Slipstream's, not at the buzzer), a straight line between. Any
 * run that played scores at least 1; no input scores 0.
 *
 * Integer maths only: positions and speeds in 1/256 px, distances through the engine's isqrt, no floats, no wall
 * clock, the engine's PRNG for the deal. `step` is pure.
 */
import type { Level } from "@/lib/levels/levels";
import { ARCADE_INPUT_BUTTON, ARCADE_INPUT_DRAG, clampInt, inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdEach, stdLine, stdPart, stdScore, stdSpeedInt, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";

/** downhillRev 1 (Dec 2026): gates, gold flags and speed. Stored rounds replay on it. */
export const DOWNHILL_REV_V1 = 1;
/**
 * downhillRev 2 (22 Dec 2026, the agreed gameplay, docs/gameplay/games/downhill.md): a race against the clock. No gold
 * flags and no gate points: a missed gate adds time, a clipped one costs speed (as before). The course is 150 (up to
 * 149 by how far down for a run that never finishes) and the adjusted time 50.
 */
export const DOWNHILL_REV = 2;

/* ---- downhillRev 2's Trial values (Joe tunes these) ---- */
/** Each missed gate adds this to the time (ticks: 1 s). */
export const DH2_MISS_TICKS = 60;
/** Splits are taken as this many gates are behind. */
export const DH2_SPLITS = [8, 16] as const;
/** The course's share (a finish) and the most a run that never finishes can have of it. */
export const DH2_COURSE_MAX = 150;
export const DH2_UNFINISHED_MAX = 149;
/** The adjusted time's share: all of it at par or faster, none this many ticks after par (10 s, so 5 points a second). */
export const DH2_TIME_MAX = 50;
export const DH2_TIME_GAP = 600;
/** Gates in one linked run of turns (so three tight gaps). */
export const DH2_LINK_GATES = 4;

/* ================================ World ================================ */

/** The view (world px): the course scrolls up through it. */
export const DH_W = 390;
export const DH_H = 720;
/** The HUD band at the top of the view. */
export const DH_TOP = 60;
/** The skier is drawn this far below the HUD band (the camera looks downhill). */
export const DH_CAM = 170;
/** 60 s. */
export const DH_RUN_TICKS = 60 * 60;

export const DH_GATES = 24;
export const DH_GOLD = 10;
/** The skier's radius (drawn and collided alike). */
export const DH_SKIER_R = 8;
/** A pole's radius (0.05 m: the 3D view's pole is drawn this thick, so what is seen is what collides). */
export const DH_POLE_R = 1;
/**
 * A gate side's flag panel (the gallery's: the inner pole, a numbered cloth and an outer pole 0.78 m out): solid like a
 * pole, from the inner pole's centre this far out from the gate (whole px), so the drawn panel and outer pole collide.
 */
export const DH_PANEL_W = 16;
/** A gold flag's pickup radius (taken when the skier's centre comes within it + the skier's). */
export const DH_GOLD_R = 7;
/** The snow fences: the skier's centre stays between these (whole px). */
export const DH_FENCE_L = 26 + DH_SKIER_R;
export const DH_FENCE_R = DH_W - 26 - DH_SKIER_R;
export const DH_START_X = 195;
/** The first gate's distance down the hill (px) and the finish's distance past the last gate. */
export const DH_FIRST_GATE = 420;
export const DH_FINISH_AFTER = 320;
/** The push off the start: the skier's speed at tick 0 (1/256 px a tick). */
export const DH_START_VY = 256;
/** The slowest the skier ever goes (1/256 px a tick). */
export const DH_MIN_VY = 192;

export const DH_INPUT_LEAN = ARCADE_INPUT_DRAG;
export const DH_LEAN_MAX = 64;
/** Kind 10: `a` = DH_PUSH (a pole push), DH_TUCK (tuck), DH_STAND (stand up). */
export const DH_INPUT_ACT = ARCADE_INPUT_BUTTON;
export const DH_PUSH = 1;
export const DH_TUCK = 2;
export const DH_STAND = 3;
/** The skis run flat while the sideways speed is at most this (1/256 px a tick). */
export const DH_FLAT_VX = 96;
/** The push ring's first meeting, ticks after the skis went flat, then one every DH_BEAT ticks (0.4 s, 0.73 s). */
export const DH_BEAT_FIRST = 24;
export const DH_BEAT = 44;
/** A push this close (ticks) to a meeting is full; this close, half; further off, nothing. */
export const DH_PUSH_FULL = 4;
export const DH_PUSH_HALF = 10;

/* ================================ Levels ================================ */

/** A level's course and skis, as plain data (Joe tunes these himself). Speeds in 1/256 px a tick, places in px. */
export interface DownhillLevel {
  /** Between a gate's two pole centres, px. */
  gateW: number;
  /** Sideways from one gate's centre to the next, px [least, most]. */
  swing: readonly [number, number];
  /** Down the hill from one gate to the next, px [least, most]. */
  spacing: readonly [number, number];
  /** A gold flag's distance off the straight line between its two gates, px [least, most]. */
  goldOff: readonly [number, number];
  /** Gravity: speed gained a tick. */
  grav: number;
  /** Top speed running straight (the drag is set from it). */
  top: number;
  /** Sideways speed at full lean. */
  lat: number;
  /** How fast the sideways speed follows the lean, a tick. */
  turn: number;
  /** Speed lost to carving: |sideways| × carve ÷ 4096 a tick. */
  carve: number;
  /** The speed part's par: the course's length ÷ this speed, in ticks. */
  parSpeed: number;
  /** A full pole push's speed down the hill (a half push gives half). */
  push: number;
  /** Tucked: the top speed running straight, and the turn rate. */
  tuckTop: number;
  tuckTurn: number;
}

export const DOWNHILL_LEVELS: Readonly<Record<Level, DownhillLevel>> = {
  easy: { gateW: 124, swing: [40, 110], spacing: [300, 360], goldOff: [26, 44], grav: 7, top: 1152, lat: 832, turn: 89, carve: 20, parSpeed: 1045, push: 96, tuckTop: 1376, tuckTurn: 49 },
  normal: { gateW: 100, swing: [60, 140], spacing: [270, 330], goldOff: [30, 52], grav: 8, top: 1280, lat: 800, turn: 76, carve: 22, parSpeed: 1100, push: 104, tuckTop: 1536, tuckTurn: 42 },
  hard: { gateW: 86, swing: [76, 150], spacing: [250, 310], goldOff: [32, 56], grav: 9, top: 1408, lat: 896, turn: 83, carve: 24, parSpeed: 1100, push: 112, tuckTop: 1688, tuckTurn: 46 },
  expert: { gateW: 76, swing: [84, 156], spacing: [235, 295], goldOff: [30, 50], grav: 10, top: 1440, lat: 960, turn: 89, carve: 24, parSpeed: 1105, push: 112, tuckTop: 1728, tuckTurn: 49 },
};

/** A downhillRev 2 level: its runs of linked turns, tighter down the hill than the rest of the course. */
export interface DownhillLevelV2 extends DownhillLevel {
  /** How many linked runs the course has, one in each equal share of it. */
  links: number;
  /** Down the hill between linked gates, and their swing, px [least, most]. */
  linkSpacing: readonly [number, number];
  linkSwing: readonly [number, number];
}

/** downhillRev 2's levels (Trial): the same skis and gate widths, tighter spacing and more linked turns level by level. */
export const DOWNHILL_LEVELS_V2: Readonly<Record<Level, DownhillLevelV2>> = {
  easy: { ...DOWNHILL_LEVELS.easy, spacing: [310, 370], swing: [40, 105], links: 0, linkSpacing: [310, 370], linkSwing: [40, 105], parSpeed: 1130 },
  normal: { ...DOWNHILL_LEVELS.normal, links: 1, linkSpacing: [225, 250], linkSwing: [50, 80], parSpeed: 1200 },
  hard: { ...DOWNHILL_LEVELS.hard, links: 2, linkSpacing: [205, 230], linkSwing: [50, 80], parSpeed: 1240 },
  expert: { ...DOWNHILL_LEVELS.expert, links: 3, linkSpacing: [190, 215], linkSwing: [54, 84], parSpeed: 1260 },
};

/** The level a run was dealt at (absent on a deal = Normal). */
export function downhillLevelOf(level?: Level | null): Level {
  return level && level !== "normal" && level in DOWNHILL_LEVELS ? level : "normal";
}

/* ================================ The deal ================================ */

/** A gate: its centre (whole px across) and its line down the hill (whole px). */
export interface DownhillGate {
  x: number;
  y: number;
}
export interface DownhillGold {
  x: number;
  y: number;
}
export interface DownhillPlan {
  gates: readonly DownhillGate[];
  gold: readonly DownhillGold[];
  /** The finish line, px down the hill. */
  finish: number;
  /** The speed part's par, ticks. */
  par: number;
}

function draw(rng: number, lo: number, hi: number): { rng: number; v: number } {
  const r = rngBelow(rng, hi - lo + 1);
  return { rng: r.state, v: lo + r.value };
}

/** The whole course, from the seed and the level alone. */
export function downhillPlan(seed: number, levelName: Level = "normal"): DownhillPlan & { rng: number } {
  const lv = DOWNHILL_LEVELS[downhillLevelOf(levelName)];
  let rng = (seed ^ 0x5d1e) | 0;
  const half = lv.gateW >> 1;
  const lo = DH_FENCE_L + half + 12;
  const hi = DH_FENCE_R - half - 12;
  const gates: DownhillGate[] = [];
  let r = rngBelow(rng, 2);
  rng = r.state;
  let dir = r.value === 0 ? -1 : 1;
  let x = DH_START_X;
  let y = DH_FIRST_GATE;
  for (let i = 0; i < DH_GATES; i++) {
    if (i > 0) {
      const sp = draw(rng, lv.spacing[0], lv.spacing[1]);
      rng = sp.rng;
      y += sp.v;
    }
    const sw = draw(rng, lv.swing[0], lv.swing[1]);
    rng = sw.rng;
    // Slalom: the gates swing from side to side; one that would leave the hill swings back the other way.
    let nx = x + dir * (i === 0 ? sw.v >> 1 : sw.v);
    if (nx < lo || nx > hi) nx = x - dir * (i === 0 ? sw.v >> 1 : sw.v);
    nx = clampInt(nx, lo, hi);
    gates.push({ x: nx, y });
    x = nx;
    dir = -dir;
  }
  // Gold flags: ten of the gaps between gates (never the first), each beside the straight line between its gates.
  const gaps: number[] = [];
  for (let i = 2; i < DH_GATES; i++) gaps.push(i);
  for (let i = 0; i < DH_GOLD; i++) {
    r = rngBelow(rng, gaps.length - i);
    rng = r.state;
    const j = i + r.value;
    const t = gaps[i]!;
    gaps[i] = gaps[j]!;
    gaps[j] = t;
  }
  const chosen = gaps.slice(0, DH_GOLD).sort((a, b) => a - b);
  const gold: DownhillGold[] = [];
  for (const g of chosen) {
    const a = gates[g - 1]!;
    const b = gates[g]!;
    const off = draw(rng, lv.goldOff[0], lv.goldOff[1]);
    rng = off.rng;
    r = rngBelow(rng, 2);
    rng = r.state;
    const side = r.value === 0 ? -1 : 1;
    gold.push({ x: clampInt(((a.x + b.x) >> 1) + side * off.v, DH_FENCE_L + 12, DH_FENCE_R - 12), y: (a.y + b.y) >> 1 });
  }
  const finish = gates[DH_GATES - 1]!.y + DH_FINISH_AFTER;
  const par = Math.trunc((finish * 256 + lv.parSpeed - 1) / lv.parSpeed);
  return { gates, gold, finish, par, rng };
}

/** downhillRev 2's course: the slalom with its linked runs, no gold flags. From the seed and the level alone. */
export function downhillPlanV2(seed: number, levelName: Level = "normal"): DownhillPlan & { rng: number } {
  const lv = DOWNHILL_LEVELS_V2[downhillLevelOf(levelName)];
  let rng = (seed ^ 0x5d2e) | 0;
  const half = lv.gateW >> 1;
  const lo = DH_FENCE_L + half + 12;
  const hi = DH_FENCE_R - half - 12;
  // Where the linked runs start: one in each equal share of the course after its first two gates.
  let linked = 0;
  const share = lv.links ? Math.trunc((DH_GATES - 2) / lv.links) : 0;
  for (let k = 0; k < lv.links; k++) {
    const r = rngBelow(rng, share - DH2_LINK_GATES + 1);
    rng = r.state;
    const start = 2 + k * share + r.value;
    for (let j = 1; j < DH2_LINK_GATES; j++) linked |= 1 << (start + j);
  }
  const gates: DownhillGate[] = [];
  const side = rngBelow(rng, 2);
  rng = side.state;
  let dir = side.value === 0 ? -1 : 1;
  let x = DH_START_X;
  let y = DH_FIRST_GATE;
  for (let i = 0; i < DH_GATES; i++) {
    const tight = (linked & (1 << i)) !== 0;
    if (i > 0) {
      const sp = tight ? draw(rng, lv.linkSpacing[0], lv.linkSpacing[1]) : draw(rng, lv.spacing[0], lv.spacing[1]);
      rng = sp.rng;
      y += sp.v;
    }
    const sw = tight ? draw(rng, lv.linkSwing[0], lv.linkSwing[1]) : draw(rng, lv.swing[0], lv.swing[1]);
    rng = sw.rng;
    const by = i === 0 ? sw.v >> 1 : sw.v;
    let nx = x + dir * by;
    if (nx < lo || nx > hi) nx = x - dir * by;
    nx = clampInt(nx, lo, hi);
    gates.push({ x: nx, y });
    x = nx;
    dir = -dir;
  }
  const finish = gates[DH_GATES - 1]!.y + DH_FINISH_AFTER;
  return { gates, gold: [], finish, par: Math.trunc((finish * 256 + lv.parSpeed - 1) / lv.parSpeed), rng };
}

/* ================================ Motion ================================ */

/** The sideways speed a lean asks for. */
export function downhillLatTarget(lv: DownhillLevel, lean: number): number {
  return Math.trunc((clampInt(lean, -DH_LEAN_MAX, DH_LEAN_MAX) * lv.lat) / DH_LEAN_MAX);
}

/** One tick of the skis (no gates, fences or poles): the new sideways and downhill speeds (tucked: `tuck` 1). */
export function downhillSpeeds(lv: DownhillLevel, vx: number, vy: number, lean: number, tuck = 0): { vx: number; vy: number } {
  const want = downhillLatTarget(lv, lean);
  const turn = tuck ? lv.tuckTurn : lv.turn;
  const top = tuck ? lv.tuckTop : lv.top;
  let nvx = vx;
  if (nvx < want) nvx = Math.min(want, nvx + turn);
  else if (nvx > want) nvx = Math.max(want, nvx - turn);
  const drag = Math.trunc((vy * vy) / Math.trunc((top * top) / lv.grav));
  const carve = ((nvx < 0 ? -nvx : nvx) * lv.carve) >> 12;
  const nvy = Math.max(DH_MIN_VY, vy + lv.grav - drag - carve);
  return { vx: nvx, vy: nvy };
}

/** The skier's centre across the hill at the moment it crosses `lineY` (all 1/256 px), on the tick's straight move. */
export function downhillCrossX(x0: number, y0: number, x1: number, y1: number, lineY: number): number {
  if (y1 === y0) return x1;
  return x0 + Math.trunc(((x1 - x0) * (lineY - y0)) / (y1 - y0));
}

/** A gate's two pole centres across the hill, 1/256 px. */
export function downhillPoles(lv: DownhillLevel, g: DownhillGate): [number, number] {
  return [(g.x - (lv.gateW >> 1)) * 256, (g.x + (lv.gateW >> 1)) * 256];
}

/* ================================ State ================================ */

/**
 * A moment the renderer shows (display only, but deterministic): 1 gate, 2 missed gate, 3 pole, 4 gold, 5 fence,
 * 6 finish, 7 a full push, 8 a half push, 9 a push off the beat (nothing), 10 a push mid-carve (nothing), 11 tucked,
 * 12 a split (downhillRev 2).
 */
export interface DownhillPop {
  t: number;
  k: number;
  x: number;
  y: number;
}

export interface DownhillState {
  rev: number;
  /** The level's name (absent = Normal) and its data. */
  level?: Level;
  lv: DownhillLevel;
  plan: DownhillPlan;
  tick: number;
  /** The engine PRNG's state after the deal (nothing random happens after init). */
  rng: number;
  /** The skier: centre across and down the hill, and speeds (1/256 px, 1/256 px a tick). */
  px: number;
  py: number;
  vx: number;
  vy: number;
  /** The lean held (−64 … 64). */
  lean: number;
  /** 1 while tucked. */
  tuck: number;
  /** Ticks the skis have run flat (0 while carving): the push ring's clock. */
  flat: number;
  /** The beat (counted from the skis going flat, 1 = the first meeting) last pushed on, 0 none since they went flat. */
  beat: number;
  /** Pushes: full and half. */
  pushes: number;
  halfPushes: number;
  /** The next gate to cross. */
  next: number;
  /** Gates passed and missed, and the passed ones as a bitmask. */
  passed: number;
  missed: number;
  gmask: number;
  /** Gates whose poles were clipped (bitmask) and the pole hits in all. */
  pmask: number;
  poles: number;
  /** Gold flags taken (bitmask) and their count. */
  got: number;
  gold: number;
  /** Fence touches, and whether the skier is on a fence now (−1 left, 1 right, 0 not). */
  fences: number;
  onFence: number;
  /** 0 running, 1 finished, 2 the clock ran out. */
  ended: number;
  endTick: number;
  acted: number;
  /** downhillRev 2: the adjusted time (ticks) as each split's gate went by. */
  splits?: readonly number[];
  /** The last few moments, newest last (the renderer's pops). */
  pops: readonly DownhillPop[];
}

export function downhillInit(seed: number, levelName?: Level | null, rev: number = DOWNHILL_REV_V1): DownhillState {
  const level = downhillLevelOf(levelName);
  const race = rev >= DOWNHILL_REV;
  const lv = race ? DOWNHILL_LEVELS_V2[level] : DOWNHILL_LEVELS[level];
  const plan = race ? downhillPlanV2(seed, level) : downhillPlan(seed, level);
  return {
    rev: race ? DOWNHILL_REV : DOWNHILL_REV_V1,
    ...(race ? { splits: [] } : {}),
    ...(level === "normal" ? {} : { level }),
    lv,
    plan: { gates: plan.gates, gold: plan.gold, finish: plan.finish, par: plan.par },
    tick: 0,
    rng: plan.rng,
    px: DH_START_X * 256,
    py: 0,
    vx: 0,
    vy: DH_START_VY,
    lean: 0,
    tuck: 0,
    flat: 0,
    beat: 0,
    pushes: 0,
    halfPushes: 0,
    next: 0,
    passed: 0,
    missed: 0,
    gmask: 0,
    pmask: 0,
    poles: 0,
    got: 0,
    gold: 0,
    fences: 0,
    onFence: 0,
    ended: 0,
    endTick: 0,
    acted: 0,
    pops: [],
  };
}

function pushPop(pops: readonly DownhillPop[], pop: DownhillPop): DownhillPop[] {
  const out = pops.length >= 8 ? pops.slice(pops.length - 7) : pops.slice();
  out.push(pop);
  return out;
}

/**
 * The push ring at `flat` ticks of flat skis: the nearest meeting (1 = the first) and the ticks from it. The ring is
 * drawn closing on that meeting; a push is judged on it.
 */
export function downhillBeat(flat: number): { beat: number; off: number } {
  if (flat <= DH_BEAT_FIRST + (DH_BEAT >> 1)) return { beat: 1, off: flat - DH_BEAT_FIRST };
  const u = flat - DH_BEAT_FIRST;
  const n = Math.trunc((u + (DH_BEAT >> 1)) / DH_BEAT);
  return { beat: n + 1, off: u - n * DH_BEAT };
}

/** What a push at `flat` ticks of flat skis would do: 2 full, 1 half, 0 nothing (off the beat, or that beat used). */
export function downhillPushGrade(flat: number, usedBeat: number): number {
  if (flat <= 0) return 0;
  const { beat, off } = downhillBeat(flat);
  if (beat === usedBeat) return 0;
  const d = off < 0 ? -off : off;
  return d <= DH_PUSH_FULL ? 2 : d <= DH_PUSH_HALF ? 1 : 0;
}

const REACH_POLE = (DH_SKIER_R + DH_POLE_R) * 256;
const REACH_GOLD = (DH_SKIER_R + DH_GOLD_R) * 256;

export function downhillStep(state: DownhillState, input: ArcadeInputEvent | null): DownhillState {
  if (state.ended) return state;
  const tick = state.tick + 1;
  const lv = state.lv;
  const plan = state.plan;
  let lean = state.lean;
  let acted = state.acted;
  let tuck = state.tuck;
  let beat = state.beat;
  let pushes = state.pushes;
  let halfPushes = state.halfPushes;
  let pops: readonly DownhillPop[] = state.pops;
  let boost = 0;
  if (input && input.k === DH_INPUT_LEAN) {
    lean = clampInt(input.a, -DH_LEAN_MAX, DH_LEAN_MAX);
    acted = 1;
    // Sliding the finger leans and stands him up.
    if (lean !== state.lean) tuck = 0;
  } else if (input && input.k === DH_INPUT_ACT) {
    acted = 1;
    if (input.a === DH_TUCK) {
      if (!tuck) pops = pushPop(pops, { t: tick, k: 11, x: state.px >> 8, y: state.py >> 8 });
      tuck = 1;
    } else if (input.a === DH_STAND) tuck = 0;
    else if (input.a === DH_PUSH) {
      // A push stands him up; it counts only on flat skis, on a beat not yet pushed on.
      tuck = 0;
      const grade = state.flat > 0 ? downhillPushGrade(state.flat, state.beat) : 0;
      if (grade) {
        boost = grade === 2 ? lv.push : lv.push >> 1;
        beat = downhillBeat(state.flat).beat;
        if (grade === 2) pushes += 1;
        else halfPushes += 1;
      }
      pops = pushPop(pops, { t: tick, k: grade === 2 ? 7 : grade === 1 ? 8 : state.flat > 0 ? 9 : 10, x: state.px >> 8, y: state.py >> 8 });
    }
  }
  let { vx, vy } = downhillSpeeds(lv, state.vx, state.vy, lean, tuck);
  vy += boost;

  // Poles: the next gate's and the last one's (the skier can still clip a pole just past its line).
  let pmask = state.pmask;
  let poles = state.poles;
  for (const gi of [state.next - 1, state.next]) {
    if (gi < 0 || gi >= DH_GATES || pmask & (1 << gi)) continue;
    const g = plan.gates[gi]!;
    const [pl, pr] = downhillPoles(lv, g);
    for (const [pole, out] of [[pl, -1], [pr, 1]] as const) {
      // The side's solid span: the inner pole out along the panel to the outer pole.
      const lo = out < 0 ? pole - DH_PANEL_W * 256 : pole;
      const hi = out < 0 ? pole : pole + DH_PANEL_W * 256;
      const x = state.px + vx;
      const cx = x < lo ? lo : x > hi ? hi : x;
      const dx = x - cx;
      const dy = state.py + vy - g.y * 256;
      if (dx * dx + dy * dy < REACH_POLE * REACH_POLE) {
        pmask |= 1 << gi;
        poles += 1;
        // Bounced off: half the speed down the hill, sideways turned away from the pole (off the panel: outwards).
        vy = Math.max(DH_MIN_VY, vy >> 1);
        const away = dx < 0 ? -1 : dx > 0 ? 1 : out;
        vx = away * Math.max(128, (vx < 0 ? -vx : vx) >> 1);
        pops = pushPop(pops, { t: tick, k: 3, x: cx >> 8, y: g.y });
        break;
      }
    }
  }

  let nx = state.px + vx;
  const ny = state.py + vy;
  let fences = state.fences;
  let onFence = 0;
  if (nx <= DH_FENCE_L * 256 || nx >= DH_FENCE_R * 256) {
    onFence = nx <= DH_FENCE_L * 256 ? -1 : 1;
    nx = onFence < 0 ? DH_FENCE_L * 256 : DH_FENCE_R * 256;
    vx = 0;
    vy = Math.max(DH_MIN_VY, vy - (vy >> 3));
    if (state.onFence !== onFence) {
      fences += 1;
      pops = pushPop(pops, { t: tick, k: 5, x: nx >> 8, y: ny >> 8 });
    }
  }

  // Gates crossed this tick.
  let next = state.next;
  let passed = state.passed;
  let missed = state.missed;
  let gmask = state.gmask;
  let splits = state.splits;
  while (next < DH_GATES && ny >= plan.gates[next]!.y * 256) {
    const g = plan.gates[next]!;
    const xc = downhillCrossX(state.px, state.py, nx, ny, g.y * 256);
    const [l, r] = downhillPoles(lv, g);
    if (xc > l && xc < r) {
      passed += 1;
      gmask |= 1 << next;
      pops = pushPop(pops, { t: tick, k: 1, x: g.x, y: g.y });
    } else {
      missed += 1;
      pops = pushPop(pops, { t: tick, k: 2, x: g.x, y: g.y });
    }
    next += 1;
    // downhillRev 2: the split, on the adjusted time (this gate's miss in it).
    if (splits && splits.length < DH2_SPLITS.length && next === DH2_SPLITS[splits.length]) {
      splits = [...splits, tick + missed * DH2_MISS_TICKS];
      pops = pushPop(pops, { t: tick, k: 12, x: g.x, y: g.y });
    }
  }

  // Gold flags.
  let got = state.got;
  let gold = state.gold;
  for (let i = 0; i < plan.gold.length; i++) {
    if (got & (1 << i)) continue;
    const f = plan.gold[i]!;
    const dy = ny - f.y * 256;
    if (dy > REACH_GOLD || dy < -REACH_GOLD) continue;
    const dx = nx - f.x * 256;
    if (dx * dx + dy * dy < REACH_GOLD * REACH_GOLD) {
      got |= 1 << i;
      gold += 1;
      pops = pushPop(pops, { t: tick, k: 4, x: f.x, y: f.y });
    }
  }

  // The push ring's clock: it runs while the skis run flat, and starts again when they next go flat.
  const isFlat = (vx < 0 ? -vx : vx) <= DH_FLAT_VX;
  const flat = isFlat ? state.flat + 1 : 0;
  if (!isFlat) beat = 0;

  let ended = 0;
  let endTick = 0;
  if (ny >= plan.finish * 256) {
    ended = 1;
    endTick = tick;
    pops = pushPop(pops, { t: tick, k: 6, x: nx >> 8, y: plan.finish });
  } else if (tick >= DH_RUN_TICKS) {
    ended = 2;
    endTick = tick;
  }
  return { ...state, tick, lean, tuck, flat, beat, pushes, halfPushes, px: nx, py: ny, vx, vy, next, passed, missed, gmask, pmask, poles, got, gold, fences, onFence, ended, endTick, acted, ...(splits ? { splits } : {}), pops };
}

/** The top of the view down the hill (whole px): the skier sits DH_CAM below the HUD band. */
export function downhillCamY(state: Pick<DownhillState, "py">): number {
  return (state.py >> 8) - DH_CAM;
}

/* ================================ Scoring ================================ */

export const DH_CORE_MAX = 130;
export const DH_GOLD_MAX = 30;
export const DH_GOLD_EACH = 3;
export const DH_SPEED_MAX = 40;
/** Speed is 0 this many ticks after par (3 s; until 13 Dec 2026 it ran to the 60 s buzzer). */
export const DH_SPEED_GAP = 180;

/** The verified race time (ticks): the run's, with each missed gate's penalty. */
export function downhillTime(state: Pick<DownhillState, "tick" | "missed" | "rev">): number {
  return state.tick + (state.rev >= DOWNHILL_REV ? state.missed * DH2_MISS_TICKS : 0);
}

/** Par at a split, or at the finish: par shared out by the distance down the hill (display only). */
export function downhillParAt(plan: DownhillPlan, y: number): number {
  return Math.trunc((plan.par * y) / plan.finish);
}

export const DOWNHILL_STD_SPEC: StdSpec = {
  field: "downhillRev",
  rev: DOWNHILL_REV,
  parts: [
    { key: "core", label: "Course", max: DH2_COURSE_MAX, of: 1, item: "course", how: `all ${DH2_COURSE_MAX} for reaching the finish; short of it, up to ${DH2_UNFINISHED_MAX} by how far down the course you got` },
    { key: "time", label: "Time", max: DH2_TIME_MAX, of: 1, item: "run", how: `a finished run: all of it at the course's par time or faster, then ${(DH2_TIME_MAX * 60) / DH2_TIME_GAP} fewer for each second after it; each missed gate adds ${DH2_MISS_TICKS / 60} second to your time` },
  ],
};

export const DOWNHILL_STD_SPEC_V1: StdSpec = {
  field: "downhillRev",
  rev: DOWNHILL_REV_V1,
  parts: [
    { key: "core", label: "Gates", max: DH_CORE_MAX, of: DH_GATES, item: "gate", how: `every gate you pass counts the same, all ${DH_CORE_MAX} for all ${DH_GATES}` },
    { key: "gold", label: "Gold flags", max: DH_GOLD_MAX, of: DH_GOLD, item: "gold flag", how: `${DH_GOLD_EACH} for each of the ${DH_GOLD} flags` },
    { key: "speed", label: "Speed", max: DH_SPEED_MAX, of: 1, item: "run", how: "a finished run: all of it at the course's par time or faster, none 3 seconds after it" },
  ],
};

/** A run's time as the gallery's clock, "0:41.3" (integer maths; display only). */
export function downhillClock(ticks: number): string {
  const tenths = Math.floor(ticks / 6);
  const secs = Math.floor(tenths / 10);
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}.${tenths % 10}`;
}

/** Tenths of a second as "41.3 s" (integer maths). */
export function downhillSeconds(ticks: number): string {
  const tenths = Math.floor(ticks / 6);
  return `${Math.floor(tenths / 10)}.${tenths % 10} s`;
}

export function downhillStdParts(state: DownhillState): StdPart[] | null {
  if (!state || (state.rev !== DOWNHILL_REV && state.rev !== DOWNHILL_REV_V1)) return null;
  const finished = state.ended === 1;
  if (state.rev === DOWNHILL_REV) {
    const time = downhillTime(state);
    const down = clampInt(state.py >> 8, 0, state.plan.finish);
    const far = Math.floor((DH2_UNFINISHED_MAX * down) / state.plan.finish);
    return [
      stdPart(DOWNHILL_STD_SPEC, "core", finished ? DH2_COURSE_MAX : far, finished ? "finished" : `${Math.floor((100 * down) / state.plan.finish)}% of the course`),
      stdPart(DOWNHILL_STD_SPEC, "time", finished ? stdSpeedInt(DH2_TIME_MAX, time, state.plan.par, state.plan.par + DH2_TIME_GAP) : 0, finished ? `${downhillSeconds(time)}${state.missed ? ` with ${state.missed} missed` : ""} (par ${downhillSeconds(state.plan.par)})` : "not finished"),
    ];
  }
  const speed = finished ? stdSpeedInt(DH_SPEED_MAX, state.endTick, state.plan.par, state.plan.par + DH_SPEED_GAP) : 0;
  return [
    stdPart(DOWNHILL_STD_SPEC_V1, "core", stdLine(DH_CORE_MAX, state.passed, DH_GATES), `${state.passed} of ${DH_GATES}`),
    stdPart(DOWNHILL_STD_SPEC_V1, "gold", stdEach(state.gold, DH_GOLD_EACH, DH_GOLD_MAX), `${state.gold} of ${DH_GOLD}`),
    stdPart(DOWNHILL_STD_SPEC_V1, "speed", speed, finished ? `${downhillSeconds(state.endTick)} (par ${downhillSeconds(state.plan.par)})` : "not finished"),
  ];
}

export function downhillScore(state: DownhillState): number {
  return stdScore(downhillStdParts(state) ?? [], Boolean(state.acted));
}

/** The parts' sum before the at-least-1 rule (the live HUD). */
export function downhillPartsSum(state: DownhillState): number {
  return stdSum(downhillStdParts(state) ?? []);
}

/* ============================== Checkpoints ============================== */

export const DH_CHECKPOINT_INTERVAL = 300;
export const DH_CHECKPOINT_KEYS = ["tick", "passed", "ended", "checksum"] as const;
export interface DownhillCheckpoint {
  tick: number;
  passed: number;
  ended: number;
  checksum: number;
}

export function downhillChecksum(state: DownhillState): number {
  return hashInts([state.tick, state.px, state.py, state.vx, state.vy, state.lean, state.tuck, state.flat, state.beat, state.pushes, state.halfPushes, state.next, state.passed, state.missed, state.gmask, state.pmask, state.poles, state.got, state.gold, state.fences, state.onFence, state.ended, state.acted]);
}

export function downhillCheckpoint(state: DownhillState): DownhillCheckpoint {
  return { tick: state.tick, passed: state.passed, ended: state.ended, checksum: downhillChecksum(state) };
}

/* ================================ Game ================================ */

export const DH_INPUT_RANGES = [inputRange(DH_INPUT_LEAN, [-DH_LEAN_MAX, DH_LEAN_MAX]), inputRange(DH_INPUT_ACT, [DH_PUSH, DH_STAND])] as const;

const games = new Map<string, ArcadeGame<DownhillState, ArcadeInputEvent | null>>();

/** Downhill at a level (Normal when absent) and stamp (downhillRev 1 when absent): what the phone plays and the server replays. */
export function downhillGameFor(levelName?: Level | null, rev: number = DOWNHILL_REV_V1): ArcadeGame<DownhillState, ArcadeInputEvent | null> {
  const level = downhillLevelOf(levelName);
  const key = `${level}:${rev >= DOWNHILL_REV ? DOWNHILL_REV : DOWNHILL_REV_V1}`;
  let g = games.get(key);
  if (!g) {
    g = {
      key: "downhill",
      runTicks: DH_RUN_TICKS,
      init: (seed: number) => downhillInit(seed, level, rev),
      step: downhillStep,
      isOver: (state) => state.ended !== 0,
      score: downhillScore,
      draw: () => {},
      inputRanges: DH_INPUT_RANGES,
    };
    games.set(key, g);
  }
  return g;
}

export const downhillGame = downhillGameFor("normal");
