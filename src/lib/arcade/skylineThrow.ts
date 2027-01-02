/**
 * High Rise on skylineRev 16, the thrown floor (1 Jan 2027, Joe's agreed design: docs/build-dec-2026/races-final-dec31.md;
 * docs/arcade-standard/skyline.md "skylineRev 16"). Older stamps never reach this file.
 *
 *  - The crane swings a floor over the tower; a tap lets go and the floor KEEPS the swing: it falls, lands, slides and
 *    stops where the friction of its weight says.
 *  - What stops past the edge of the roof is an **overhang**: it stays, and the tower tips towards it. Overhang the other
 *    side with the next floor and the pair settles level: both are kept, steel closes the open side, and the roof is wider
 *    than it was. Leave it too long and the overhang snaps off every floor it was carrying.
 *  - Higher up the tower sways further and quicker, the crane speeds up, gusts carry a floor in the air, an overhang holds
 *    for less time, and the building steps in (a setback). A floor that misses costs a lamp and the time it takes the crane
 *    to fetch another.
 *  - 60 seconds. The tower never falls: the run ends at the buzzer or on the third miss. A floor let go before the buzzer
 *    still comes down, and counts.
 *
 * Whole numbers only: positions are 1/256 px, speeds 1/256 px a tick, angles src/lib/arcade/trig.ts's 65536 a turn. The
 * floors, weights, gusts and setbacks are all drawn once from the seed. A floor's place is kept in the TOWER's frame
 * (upright); the sway moves the whole roof, and a floor in the air or on the hook is in the world's.
 */
import { rngBelow, TICKS_PER_SECOND } from "./engine";
import { isin, TRIG_ONE } from "./trig";

export const SKYLINE_REV_THROW = 16;
export const THROW_RUN_TICKS = 60 * TICKS_PER_SECOND;
const PX = 256;
const WORLD = 390 * PX;
const MID = WORLD / 2;
/** The crane's swing angle is kept in 1/16ths of an angle unit: half a turn is one pass from side to side. */
const PASS = 32_768 * 16;
/** Sway amplitude is kept in 1/64ths of a position unit, so it eases smoothly. */
const SWAY = 64;

/** What a floor is made of. */
export const THROW_LIGHT = 0;
export const THROW_STANDARD = 1;
export const THROW_HEAVY = 2;

/** Display only: ticks before a gust that the sock turns to it. */
export const THROW_WARN = 18;
/** skylineRev 16's numbers that hold at every level. */
export const THR = {
  lamps: 3,
  /** Ticks a new floor takes to come down from the jib before it can go; a tap up to `early` ticks sooner is kept for it. */
  lower: 10,
  early: 9,
  /** Ticks in the air. */
  fall: 17,
  /** By weight: how hard the roof stops it (1/256 px a tick, each tick), its tip a px of overhang (tenths), the wind it takes (of 256). */
  stop: [44, 64, 107],
  tip: [10, 16, 24],
  wind: [256, 176, 96],
  /** The swing: how far either side of the middle, each pass's share of the last speed and reach (of 256), and the slowest speed's share of the first. */
  reach: 140 * PX,
  tire: 200,
  shrink: 230,
  slowest: 135,
  /** Edges this close line up by themselves. */
  line: 4 * PX,
  /** The narrowest roof a snap can leave. */
  least: 40 * PX,
  /** The plot: no roof goes past these. */
  plot: [14 * PX, WORLD - 14 * PX],
  /** The crane's trolley follows the roof this far. */
  trolley: [150 * PX, 240 * PX],
  /** And this fast. */
  follow: 384,
  widths: [125 * PX, 150 * PX, 150 * PX, 175 * PX],
  /** Everything that gets harder starts from here. */
  warm: 10,
  floors: 128,
} as const;

export type ThrowLevel = "easy" | "normal" | "hard" | "expert";
export const THROW_LEVELS: readonly ThrowLevel[] = ["normal", "easy", "hard", "expert"];

export interface ThrowRules {
  /** The first roof. */
  roof: number;
  /** The first pass's speed (1/16 angle units a tick), and what each floor above six adds (of 1000), up to `fastest`. */
  swing: number;
  faster: number;
  fastest: number;
  /** An overhang holds `hold` ticks less 1 a `holdTip` tenths of pull, within [holdLeast, holdMost]; each floor above ten cuts it `cut` of 1000, up to `cutMost`. */
  hold: number;
  holdTip: number;
  holdLeast: number;
  holdMost: number;
  cut: number;
  cutMost: number;
  /** A pair settles when what is left of the pull is under this share of it (of 1000): at ten floors, and at forty. */
  level: readonly [number, number];
  /** A floor over both edges sits by itself when its sides are this nearly even (of 1000). */
  both: readonly [number, number];
  /** Sway: from this floor, this far a floor (1/256 px), at most; a settled pair holds the tower to `brace` of 256 for `braceFor` ticks. */
  swayFrom: number;
  swayEach: number;
  swayMost: number;
  brace: number;
  braceFor: number;
  /** Gusts: from this floor; their push on a light floor in the air (1/256 px a tick, each tick) there and thirty floors on. */
  gustFrom: number;
  gust: readonly [number, number];
  /** Calm between gusts, ticks, and how many more at most; how long they blow. */
  calm: readonly [number, number];
  blow: readonly [number, number];
  /** Setbacks: the first floor, how many more at most, then the same between them; the roofs they leave; how far they shift (px, and more at most). */
  setFirst: readonly [number, number];
  setGap: readonly [number, number];
  setW: readonly number[];
  setShift: readonly [number, number];
  /** Ticks the crane takes to fetch a floor after a miss. */
  miss: number;
  /** Shares of light and standard floors, of 100; the rest are heavy. */
  light: number;
  standard: number;
  /**
   * Full lines: floors for the height's 160 (Joe, 2 Jan 2027: it had stood at the proved computer run's 56 on Normal, which no
   * person matches), and flush or balanced floors for the other 40, where the proved run still stands.
   */
  fullFloors: number;
  fullLevel: number;
}

const NORMAL: ThrowRules = {
  roof: 200 * PX,
  swing: 5_284, faster: 20, fastest: 800,
  hold: 264, holdTip: 10, holdLeast: 108, holdMost: 234, cut: 17, cutMost: 550,
  level: [600, 400], both: [450, 120],
  swayFrom: 10, swayEach: 294, swayMost: 40 * PX, brace: 90, braceFor: 420,
  gustFrom: 11, gust: [40, 80], calm: [50, 60], blow: [130, 90],
  setFirst: [12, 3], setGap: [10, 4], setW: [150 * PX, 150 * PX, 175 * PX], setShift: [18, 26],
  miss: 180, light: 28, standard: 34,
  fullFloors: 33, fullLevel: 50,
};
/** skylineRev 16's levels, frozen with the sim once dealt. */
export const THROW_RULES: Readonly<Record<ThrowLevel, Readonly<ThrowRules>>> = {
  easy: { ...NORMAL, roof: 220 * PX, swing: 5_150, faster: 15, hold: 300, holdLeast: 126, holdMost: 270, cut: 13, level: [650, 450], swayEach: 200, swayMost: 28 * PX, gustFrom: 14, gust: [30, 64], fullFloors: 39, fullLevel: 58, setFirst: [13, 3], setGap: [11, 4], setW: [150 * PX, 175 * PX, 175 * PX], miss: 120 },
  normal: NORMAL,
  hard: { ...NORMAL, faster: 22, hold: 250, holdLeast: 100, holdMost: 220, cut: 19, level: [590, 390], swayFrom: 8, swayEach: 360, gustFrom: 7, gust: [52, 92], fullFloors: 32, fullLevel: 46, setFirst: [11, 3], setGap: [9, 4] },
  expert: { ...NORMAL, faster: 24, fastest: 900, hold: 240, holdLeast: 94, holdMost: 210, cut: 21, level: [580, 380], swayFrom: 5, swayEach: 440, swayMost: 44 * PX, gustFrom: 4, gust: [66, 104], fullFloors: 32, fullLevel: 42, setFirst: [11, 3], setGap: [9, 3] },
};

/** What a level's picture and words show of its rules (src/lib/levels/gameLevels.ts mirrors it; skyline-throw-check). */
export function throwLevelShown(level: ThrowLevel) {
  const r = THROW_RULES[level];
  return { roof: r.roof / PX, swing: r.swing, faster: r.faster, holdMost: r.holdMost, swayFrom: r.swayFrom, swayMost: r.swayMost / PX, gustFrom: r.gustFrom, gust: r.gust[0], gustHigh: r.gust[1], miss: r.miss, fullFloors: r.fullFloors, fullLevel: r.fullLevel };
}

/** One storey of the tower, in the tower's frame. */
export interface ThrowFloor {
  /** The floor itself: left edge, width, weight, and its number in the deal (0 the ground floor; −1 a setback's new base). */
  x: number;
  w: number;
  k: number;
  i: number;
  /** The storey with its steel: what the next floor can land on. */
  l: number;
  r: number;
  /** The tick it settled, and how far the floor was cut by a snap from its left (for the picture). */
  born: number;
  cut: number;
  /** −1 / +1: a snap tore this side. */
  torn: number;
}

export interface ThrowLean {
  /** −1 left, +1 right, and its pull (1/256 px × tenths ÷ 256: px-tenths), always with the side's sign. */
  side: number;
  pull: number;
  from: number;
  hold: number;
  /** The first storey it carries, the roof it started over and how far past it the furthest floor hangs. */
  at: number;
  l: number;
  r: number;
  over: number;
}

/** What is dealt from the seed: never changes in a run. */
export interface ThrowPlan {
  /** Width and weight of each floor, flat. */
  floors: readonly number[];
  /** [start tick, end tick, strength of 256 with the direction's sign], flat. */
  gusts: readonly number[];
  /** [floors up, width, shift], flat. */
  sets: readonly number[];
}

/** What just happened, for the picture, sound and touch only (the tick of each; 0 none yet). Not in the checksum. */
export interface ThrowMarks {
  drop: number;
  dropX: number;
  dropV: number;
  dropK: number;
  land: number;
  landX: number;
  landW: number;
  landV: number;
  landK: number;
  settle: number;
  flush: number;
  both: number;
  lean: number;
  part: number;
  level: number;
  levelSide: number;
  levelPull: number;
  levelAt: number;
  snap: number;
  snapSide: number;
  snapAt: number;
  /** The pieces a snap cut off: [storey, left edge, width, weight, floor number], flat. */
  cut: readonly number[];
  set: number;
  lost: number;
  lostX: number;
  lostW: number;
  lostK: number;
  lostV: number;
  lostI: number;
  lostSlid: number;
  /** 1: the floor in the air at the buzzer came down on the tower after it. */
  late: number;
}

export interface SkylineThrow {
  lv: number;
  plan: ThrowPlan;
  /** The floor on the hook (its number), and the one in the air or sliding (−1 none). */
  i: number;
  fly: number;
  /** 0 nothing in flight, 1 falling, 2 sliding on the roof; ticks since it was let go; its middle and its speed. */
  mode: number;
  ft: number;
  fx: number;
  fv: number;
  /** The hook: ticks since the floor came in (below 0 the crane is away fetching it), which side it set off from, its angle, speed, reach and passes; the middle it swings about. */
  hang: number;
  side: number;
  ph: number;
  rate: number;
  reach: number;
  pass: number;
  mid: number;
  /** A tap just before the floor was ready, kept for it. */
  want: number;
  floors: readonly ThrowFloor[];
  lean: ThrowLean | null;
  /** The sway: how far (1/64 of a unit), where in its beat, and the tick a settled pair steadies it until. */
  amp: number;
  sph: number;
  brace: number;
  flush: number;
  both: number;
  pairs: number;
  snaps: number;
  marks: ThrowMarks;
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
/** a → b as the tower goes from ten floors to forty. */
const strict = (ups: number, [a, b]: readonly [number, number]) => a + Math.trunc(((b - a) * clamp(ups - THR.warm, 0, 30)) / 30);

export const throwRulesOf = (t: Pick<SkylineThrow, "lv">): Readonly<ThrowRules> => THROW_RULES[THROW_LEVELS[t.lv]!];
export const throwWidth = (p: ThrowPlan, i: number): number => p.floors[i * 2]!;
export const throwWeight = (p: ThrowPlan, i: number): number => p.floors[i * 2 + 1]!;

/** A run's floors, gusts and setbacks from its seed. */
export function throwPlan(seed: number, r: ThrowRules): ThrowPlan {
  let rng = (seed ^ 0x3c6e_f372) | 0;
  const draw = (bound: number) => {
    const d = rngBelow(rng, bound);
    rng = d.state;
    return d.value;
  };
  const floors: number[] = [r.roof, THROW_STANDARD];
  for (let i = 1; i < THR.floors; i++) {
    const w = THR.widths[draw(4)]!;
    const k = draw(100);
    floors.push(w, k < r.light ? THROW_LIGHT : k < r.light + r.standard ? THROW_STANDARD : THROW_HEAVY);
  }
  const gusts: number[] = [];
  let dir = draw(2) === 0 ? -1 : 1;
  for (let t = 60; t < THROW_RUN_TICKS; ) {
    const end = t + r.blow[0] + draw(r.blow[1] + 1);
    gusts.push(t, end, dir * (128 + draw(129)));
    dir = draw(3) === 0 ? dir : -dir;
    t = end + r.calm[0] + draw(r.calm[1] + 1);
  }
  const sets: number[] = [];
  for (let at = r.setFirst[0] + draw(r.setFirst[1] + 1); at < THR.floors; at += r.setGap[0] + draw(r.setGap[1] + 1))
    sets.push(at, r.setW[draw(r.setW.length)]!, (draw(2) === 0 ? -1 : 1) * (r.setShift[0] + draw(r.setShift[1] + 1)) * PX);
  return { floors, gusts, sets };
}

/** The wind's push on a light floor in the air at a tick (1/256 px a tick, each tick), with its direction's sign. */
export function throwGust(t: Pick<SkylineThrow, "lv" | "plan">, ups: number, tick: number): number {
  const r = throwRulesOf(t);
  if (ups < r.gustFrom) return 0;
  const g = t.plan.gusts;
  for (let i = 0; i < g.length; i += 3) {
    if (tick < g[i]!) return 0;
    if (tick >= g[i + 1]!) continue;
    const ease = Math.min(24, tick - g[i]!, g[i + 1]! - tick);
    const push = r.gust[0] * 30 + (r.gust[1] - r.gust[0]) * Math.min(30, ups - r.gustFrom);
    return Math.trunc((push * g[i + 2]! * ease) / (30 * 256 * 24));
  }
  return 0;
}

/** Where the roof is, from upright (1/256 px), `ahead` ticks from now if nothing changes. */
export function throwSway(t: Pick<SkylineThrow, "amp" | "sph">, ups: number, ahead = 0): number {
  return Math.trunc((Math.trunc(t.amp / SWAY) * isin((t.sph + ahead * swayBeat(ups)) & 65535)) / TRIG_ONE);
}
/** How far the sway's angle turns in a tick: there and back in three seconds at ten floors, two at fifty. */
const swayBeat = (ups: number) => Math.trunc(65_536 / (180 - Math.trunc((60 * clamp(ups - 10, 0, 40)) / 40)));

/** The floor on the hook: its middle. */
export function throwHookX(t: Pick<SkylineThrow, "side" | "ph" | "reach" | "pass" | "mid">): number {
  const far = Math.trunc((t.reach * THR.shrink) / 256);
  const s = t.pass % 2 === 0 ? -t.side : t.side;
  // (1 − cos) ÷ 2, of 32768: 0 at the near end, full at the far one.
  const p = TRIG_ONE - isin((Math.trunc(t.ph / 16) + 16_384) & 65535);
  return t.mid + s * (t.reach - Math.trunc(((t.reach + far) * p) / (TRIG_ONE * 2)));
}

function firstRate(r: ThrowRules, ups: number): number {
  return r.swing + Math.trunc((r.swing * Math.min(r.fastest, Math.max(0, ups - 6) * r.faster)) / 1000);
}

export type ThrowHook = Pick<SkylineThrow, "side" | "ph" | "rate" | "reach" | "pass" | "mid">;
/** The hook one tick on: the trolley runs to the middle of the roof, the floor swings beneath it. Changes `t`. */
export function throwSwing(t: ThrowHook, roof: { l: number; r: number }, r: ThrowRules, ups: number): void {
  const to = clamp((roof.l + roof.r) >> 1, THR.trolley[0], THR.trolley[1]);
  t.mid += clamp(to - t.mid, -THR.follow, THR.follow);
  t.ph += t.rate;
  if (t.ph < PASS) return;
  t.ph -= PASS;
  t.rate = Math.max(Math.trunc((firstRate(r, ups) * THR.slowest) / 256), Math.trunc((t.rate * THR.tire) / 256));
  t.reach = Math.trunc((t.reach * THR.shrink) / 256);
  t.pass += 1;
}

const NO_MARKS: ThrowMarks = {
  drop: 0, dropX: 0, dropV: 0, dropK: 0, land: 0, landX: 0, landW: 0, landV: 0, landK: 0, settle: 0, flush: 0, both: 0, lean: 0, part: 0, level: 0, levelSide: 0, levelPull: 0, levelAt: 0,
  snap: 0, snapSide: 0, snapAt: 0, cut: [], set: 0, lost: 0, lostX: 0, lostW: 0, lostK: 0, lostV: 0, lostI: 0, lostSlid: 0, late: 0,
};

/** The roof the next floor lands on, in the tower's frame. */
export const throwRoof = (t: Pick<SkylineThrow, "floors">): ThrowFloor => t.floors[t.floors.length - 1]!;

/** Display and sound only: the newest floor lies dead flush with an edge of the one under it. */
export function throwTrue(t: Pick<SkylineThrow, "floors">): boolean {
  const n = t.floors.length - (throwRoof(t).i < 0 ? 2 : 1);
  const [f, under] = [t.floors[n]!, t.floors[n - 1]];
  return under !== undefined && (f.x === under.l || f.x + f.w === under.r);
}

export function throwInit(seed: number, level: ThrowLevel): SkylineThrow {
  const r = THROW_RULES[level];
  const l = (WORLD - r.roof) >> 1;
  return {
    lv: THROW_LEVELS.indexOf(level),
    plan: throwPlan(seed, r),
    i: 1, fly: -1, mode: 0, ft: 0, fx: 0, fv: 0,
    hang: 0, side: rngBelow(seed | 0, 2).value === 0 ? 1 : -1, ph: 0, rate: r.swing, reach: THR.reach, pass: 0, mid: MID, want: 0,
    floors: [{ x: l, w: r.roof, k: THROW_STANDARD, i: 0, l, r: l + r.roof, born: 0, cut: 0, torn: 0 }],
    lean: null, amp: 0, sph: 0, brace: 0, flush: 0, both: 0, pairs: 0, snaps: 0,
    marks: NO_MARKS,
  };
}

/** The next floor comes onto the hook, from the other side, over the roof as it is now; `away` ticks late after a miss. */
function nextFloor(t: SkylineThrow, ups: number, away: number): void {
  const roof = throwRoof(t);
  t.i += 1;
  t.side = -t.side;
  t.hang = -away;
  t.ph = 0;
  t.pass = 0;
  t.reach = THR.reach;
  t.rate = firstRate(throwRulesOf(t), ups);
  t.mid = clamp((roof.l + roof.r) >> 1, THR.trolley[0], THR.trolley[1]);
  t.want = 0;
}

/** How long an overhang of this pull holds, with this many floors up. */
export function throwHold(r: ThrowRules, pull: number, ups: number): number {
  const base = clamp(r.hold - Math.trunc(Math.abs(pull) / r.holdTip), r.holdLeast, r.holdMost);
  return base - Math.trunc((base * Math.min(r.cutMost, Math.max(0, ups - THR.warm) * r.cut)) / 1000);
}

/** What a floor stopped at `x` (its left edge, tower's frame) would be on this roof. */
export function throwSits(t: SkylineThrow, i: number, x: number): { x: number; left: number; right: number; pull: number } {
  const roof = throwRoof(t);
  const w = throwWidth(t.plan, i);
  let at = clamp(x, THR.plot[0], THR.plot[1] - w);
  if (Math.abs(at - roof.l) <= THR.line) at = roof.l;
  else if (Math.abs(at + w - roof.r) <= THR.line) at = roof.r - w;
  const left = Math.max(0, roof.l - at);
  const right = Math.max(0, at + w - roof.r);
  return { x: at, left, right, pull: Math.trunc(((right - left) * THR.tip[throwWeight(t.plan, i)]!) / PX) };
}

function startLean(t: SkylineThrow, tick: number, ups: number, pull: number, over: number, l: number, r: number): void {
  t.lean = { side: pull > 0 ? 1 : -1, pull, from: tick, hold: throwHold(throwRulesOf(t), pull, ups), at: t.floors.length - 1, l, r, over };
  t.marks = { ...t.marks, lean: tick };
}

/** A floor has stopped: where it sits, what it tips, and whether the building steps in here. `ups` counts it. */
function settle(t: SkylineThrow, tick: number, ups: number): void {
  const r = throwRulesOf(t);
  const was = throwRoof(t);
  const i = t.fly;
  const w = throwWidth(t.plan, i);
  const at = throwSits(t, i, t.fx - (w >> 1));
  t.floors = [...t.floors, { x: at.x, w, k: throwWeight(t.plan, i), i, l: Math.min(was.l, at.x), r: Math.max(was.r, at.x + w), born: tick, cut: 0, torn: 0 }];
  t.fly = -1;
  t.mode = 0;
  t.marks = { ...t.marks, settle: tick };
  const over = Math.max(at.left, at.right);
  const lean = t.lean;
  if (over === 0) {
    t.flush += 1;
    t.marks.flush = tick;
  } else if (!lean) {
    if (Math.min(at.left, at.right) > 0 && Math.abs(at.right - at.left) * 1000 <= strict(ups, r.both) * over) {
      t.both += 1;
      t.marks.both = tick;
    } else startLean(t, tick, ups, at.pull === 0 ? 1 : at.pull, over, was.l, was.r);
  } else {
    const left = lean.pull + at.pull;
    if (at.pull !== 0 && at.pull > 0 !== lean.side > 0) {
      if (Math.abs(left) * 1000 <= strict(ups, r.level) * Math.abs(lean.pull)) {
        // The pair settles level: both are kept, and the tower stands steady a while.
        t.pairs += 1;
        t.brace = tick + r.braceFor;
        t.marks = { ...t.marks, level: tick, levelSide: lean.side, levelPull: lean.pull, levelAt: lean.at };
        t.lean = null;
      } else if (left > 0 === lean.side > 0) {
        t.lean = { ...lean, pull: left };
        t.marks.part = tick;
      } else startLean(t, tick, ups, left, over, was.l, was.r);
    } else t.lean = { ...lean, pull: left, over: lean.over + over, from: lean.from - (lean.hold >> 1) };
  }
  const s = t.plan.sets;
  for (let q = 0; q < s.length && s[q]! <= ups; q += 3) {
    if (s[q] !== ups) continue;
    const top = throwRoof(t);
    const width = s[q + 1]!;
    const mid = clamp(((top.l + top.r) >> 1) + s[q + 2]!, MID - 38 * PX, MID + 38 * PX);
    const a = Math.max(mid - (width >> 1), top.l);
    const b = Math.min(mid + (width >> 1), top.r);
    if (b - a < THR.least) continue;
    t.floors = [...t.floors, { x: a, w: b - a, k: THROW_STANDARD, i: -1, l: a, r: b, born: tick, cut: 0, torn: 0 }];
    t.marks.set = tick;
  }
}

/** The overhang gives way: every storey it carried is cut back to the line it hung past. */
function snap(t: SkylineThrow, tick: number): void {
  const L = t.lean!;
  const edge = L.side > 0 ? L.r : L.l;
  const cut: number[] = [];
  const floors = t.floors.map((f, n) => {
    if (n < L.at) return f;
    const l = L.side > 0 ? f.l : Math.max(f.l, edge);
    const r = L.side > 0 ? Math.min(f.r, edge) : f.r;
    if (l === f.l && r === f.r) return f;
    cut.push(n, L.side > 0 ? r : f.l, L.side > 0 ? f.r - r : l - f.l, f.k, f.i);
    const x = clamp(f.x, l, r);
    return { ...f, l, r, x, w: Math.max(0, clamp(f.x + f.w, l, r) - x), cut: f.cut + x - f.x, torn: L.side };
  });
  const top = floors[floors.length - 1]!;
  if (top.r - top.l < THR.least) {
    const m = (top.l + top.r) >> 1;
    floors[floors.length - 1] = { ...top, l: m - (THR.least >> 1), r: m + (THR.least >> 1) };
  }
  t.floors = floors;
  t.lean = null;
  t.snaps += 1;
  t.marks = { ...t.marks, snap: tick, snapSide: L.side, snapAt: L.at, cut };
}

export interface ThrowStep {
  t: SkylineThrow;
  /** A floor stopped on the tower; a floor was lost. */
  up: boolean;
  lost: boolean;
  acted: boolean;
}

/** One tick. `tick` is the one being played, `ups` the floors standing before it. */
export function throwStep(prev: SkylineThrow, tick: number, ups: number, tapped: boolean): ThrowStep {
  const t: SkylineThrow = { ...prev };
  const r = throwRulesOf(t);
  let up = false;
  let lost = false;
  let acted = false;

  // The tower: taller, narrower and more tipped, more sway; a settled pair steadies it, and a snap shakes it.
  const roof = throwRoof(t);
  const lean = t.lean ? Math.min(16 * PX, Math.trunc((Math.abs(t.lean.pull) * 3 * Math.min(ups, 40)) / 40)) : 0;
  let want = ups > r.swayFrom ? Math.min(r.swayMost, (ups - r.swayFrom) * r.swayEach + lean) : 0;
  want = Math.trunc((want * clamp(Math.trunc((195 * PX * 256) / (roof.r - roof.l)), 180, 435)) / 256);
  if (tick < t.brace) want = Math.trunc((want * r.brace) / 256);
  want *= SWAY;
  t.amp += want < t.amp ? Math.trunc((want - t.amp) / 90) : Math.trunc((want - t.amp) / 50);
  t.sph = (t.sph + swayBeat(ups)) & 65535;

  if (t.lean && tick - t.lean.from > t.lean.hold) {
    snap(t, tick);
    t.amp += Math.trunc((30 * PX * SWAY * clamp(ups - THR.warm, 0, 20)) / 20);
  }

  // The hook.
  const before = throwHookX(t);
  t.hang += 1;
  if (t.hang > 0) throwSwing(t, roof, r, ups);

  // The floor in flight.
  if (t.mode === 1) {
    t.ft += 1;
    t.fv += Math.trunc((throwGust(t, ups, tick) * THR.wind[throwWeight(t.plan, t.fly)]!) / 256);
    t.fx += t.fv;
    if (t.ft >= THR.fall) {
      // From here on it rides the roof: its place and its speed are measured on the tower.
      const at = throwSway(t, ups);
      t.fx -= at;
      t.fv -= at - throwSway(t, ups, -1);
      const top = throwRoof(t);
      if (t.fx <= top.l || t.fx >= top.r) lost = true;
      else {
        t.mode = 2;
        t.marks = { ...t.marks, land: tick, landX: t.fx, landW: throwWidth(t.plan, t.fly), landV: t.fv, landK: throwWeight(t.plan, t.fly) };
        nextFloor(t, ups + 1, 0);
      }
    }
  } else if (t.mode === 2) {
    const top = throwRoof(t);
    const stop = THR.stop[throwWeight(t.plan, t.fly)]!;
    t.fx += t.fv;
    t.fv = Math.abs(t.fv) <= stop ? 0 : t.fv - (t.fv > 0 ? stop : -stop);
    if (t.fx <= top.l - 2 * PX || t.fx >= top.r + 2 * PX) lost = true;
    else if (t.fv === 0) {
      settle(t, tick, ups + 1);
      up = true;
    }
  }
  if (lost) {
    const slid = t.mode === 2 ? 1 : 0;
    t.marks = { ...t.marks, lost: tick, lostX: t.fx, lostW: throwWidth(t.plan, t.fly), lostK: throwWeight(t.plan, t.fly), lostV: t.fv, lostI: t.fly, lostSlid: slid };
    t.fly = -1;
    t.mode = 0;
    if (slid) {
      // The next floor was already out: it goes back up, and comes again when the crane has caught its breath.
      t.i -= 1;
      t.side = -t.side;
    }
    nextFloor(t, ups, r.miss);
    // The tower waits with you: an overhang's time stands still while the crane is away.
    if (t.lean) t.lean = { ...t.lean, from: t.lean.from + r.miss };
  }

  // Letting go.
  if (tapped) {
    acted = true;
    t.want = tick;
  }
  if (t.want > 0 && t.mode === 0 && !lost) {
    if (t.hang >= THR.lower && tick - t.want <= THR.early) {
      const x = throwHookX(t);
      t.fly = t.i;
      t.mode = 1;
      t.ft = 0;
      t.fx = x;
      t.fv = x - before;
      t.want = 0;
      t.marks = { ...t.marks, drop: tick, dropX: x, dropV: t.fv, dropK: throwWeight(t.plan, t.fly) };
    } else if (tick - t.want > THR.early) t.want = 0;
  }
  return { t, up, lost, acted };
}
