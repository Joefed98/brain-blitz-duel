/**
 * Flail, thrown (Retro, `flailRev` 3, 1 Jan 2027; docs/arcade-standard/flail.md "flailRev 3"): one rule, thumb down the ball
 * is yours, thumb up it is away. Hold and circle to swing it, let go to throw it, touch to call it home through everything in
 * its path, and fly bare until it is back. The ball's speed is the throw's power: at full speed it goes through armour, a lazy
 * one stops in the first ships. From the prototype Joe played and passed (docs/prototypes/flail-dec31/).
 *
 * Six waves of ships in formations (lines, rings and clusters) come on slowly; one good throw and its way home cuts a
 * formation through. On the chain the ball loses nearly all its speed on each ship, so circling alone is slow and cuts
 * nothing. Older rounds keep their own rules and file (flail.ts).
 *
 * Deterministic like every arcade sim: fixed 60-tick steps, whole-number positions and speeds (1/256 px), a seeded plan and no
 * wall clock. The phone records the thumb (whole px, and down or up) on the tick it was applied and the server replays that log.
 */
import { ARCADE_INPUT_DRAG, inputRange, isqrt, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdEach, stdLine, stdPart, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";
import { FLAIL_BALL_R, FLAIL_BOUNDS, FLAIL_H, FLAIL_R, FLAIL_RUN_TICKS, FLAIL_SHIP_HURT_R, FLAIL_SHIP_MAX, FLAIL_W, FLAIL_WAVES, flailClampTarget, flailLevelOf, HURT_BOSS, HURT_CHARGER, HURT_MINE, HURT_TOUCH, type FlailEnemy, type FlailKind } from "./flail";
import type { Level } from "@/lib/levels/levels";

export const FLAIL_REV_THROW = 3;
const FP = 256;
const DRONE: FlailKind = 1;
const ARMOUR: FlailKind = 2;
const CHARGER: FlailKind = 3;
const MINE: FlailKind = 4;
const BOSS: FlailKind = 5;

/* ================================ Whole-number trig ================================ */

/** A quarter turn of sines, 16384 = 1. A whole turn is 65536. */
const QUARTER = [0, 402, 804, 1205, 1606, 2006, 2404, 2801, 3196, 3590, 3981, 4370, 4756, 5139, 5520, 5897, 6270, 6639, 7005, 7366, 7723, 8076, 8423, 8765, 9102, 9434, 9760, 10080, 10394, 10702, 11003, 11297, 11585, 11866, 12140, 12406, 12665, 12916, 13160, 13395, 13623, 13842, 14053, 14256, 14449, 14635, 14811, 14978, 15137, 15286, 15426, 15557, 15679, 15791, 15893, 15986, 16069, 16143, 16207, 16261, 16305, 16340, 16364, 16379, 16384] as const;
const TURN = 65536;
export function flailSin(angle: number): number {
  const a = ((angle % TURN) + TURN) % TURN;
  const q = a >> 14;
  const r = q & 1 ? 16384 - (a & 16383) : a & 16383;
  const i = r >> 8;
  const at = QUARTER[i]!;
  const v = i >= 64 ? at : at + (((QUARTER[i + 1]! - at) * (r & 255)) >> 8);
  return q & 2 ? -v : v;
}
export const flailCos = (angle: number): number => flailSin(angle + 16384);

const div = (a: number, b: number): number => Math.trunc(a / b);
const len = (x: number, y: number): number => isqrt(x * x + y * y);
const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
const turnX = (x: number, y: number, a: number): number => div(x * flailCos(a) - y * flailSin(a), 16384);
const turnY = (x: number, y: number, a: number): number => div(x * flailSin(a) + y * flailCos(a), 16384);

/* ================================ Tuning ================================ */

export const FLAIL_THROW_START = { x: 195, y: 520 } as const;
/** The chain's length (px). */
export const FLAIL_THROW_CHAIN = 96;
const CHAIN = FLAIL_THROW_CHAIN * FP;
/** The fastest the ball goes on its chain (17 px a tick). */
export const FLAIL_THROW_BALL_MAX = 4352;
/** Slower than this (4.5 px a tick) a lifted thumb does not throw: the ball hangs, so the thumb can go down somewhere else. */
export const FLAIL_THROW_MIN = 1152;
/** On its chain the ball needs 9 px a tick to break a ship. */
export const FLAIL_CHAIN_KILL = 2304;
/** What is left of the ball's speed (of 256) after it breaks a ship, armour or the boss's shell on its chain. */
const CHAIN_KEEP = { ship: 38, armour: 20, boss: 90 } as const;
/** A throw leaves at 6/5 of the swing and slows by this much a tick, so twice the speed goes four times as far. */
const SLOWS = 71;
/** What a throw that is not at full speed loses on each ship, and the speed it drops dead at. */
const DRAIN = 1280;
const DEAD = 1024;
/** The ball rests out there under this speed. */
const REST = 38;
/** How much of the ship's turning winds the ball up (of 256). */
const WIND = 87;
/** Ticks the picture holds on a hit: a ship, armour, the boss, and on losing a shield. The wave's clock stops with it. */
export const FLAIL_HOLD = { ship: 2, armour: 5, boss: 6, hurt: 5 } as const;
/** Ticks of safety after a shield. */
export const FLAIL_THROW_INV = 100;
/** A mine's blast, and how near it must be to cost a shield (px). */
export const FLAIL_THROW_BLAST = 92;
export const FLAIL_THROW_BLAST_SHIP = 62;
/** A formation flies in over this many ticks, and cannot hurt for the first of them. */
const COMES = 62;
const HARMLESS = 45;
/** A charger's clock (ticks): it turns to you, locks, dashes, brakes. */
export const FLAIL_THROW_CHARGE = { aim: 45, lock: 82, go: 90, brake: 125, cycle: 170 } as const;
const DASH = 1946;

export interface FlailThrowLevel {
  /** How fast a formation comes on (1/256 px a tick) and the ticks before it starts to hurry. */
  creep: number;
  hold: number;
  /** The ball speed of a full-speed throw (1/256 px a tick). */
  full: number;
  /** How far a throw may turn to find the best cut (65536 a whole turn). */
  help: number;
  /** How fast the formations turn. */
  turn: number;
  shields: number;
  bossHp: number;
  /** Ships more (or fewer) in every formation. */
  more: number;
  mines: 0 | 1;
  chargers: 0 | 1;
  /** How far the pars stretch (of 100). */
  par: number;
  /** Armoured ships in each wave. */
  armour: readonly number[];
}
export const FLAIL_THROW_LEVELS: Readonly<Record<Level, FlailThrowLevel>> = {
  easy: { creep: 41, hold: 720, full: 3072, help: 2503, turn: 0, shields: 5, bossHp: 2, more: -1, par: 90, mines: 0, chargers: 0, armour: [0, 0, 0, 1, 1, 0] },
  normal: { creep: 61, hold: 600, full: 3328, help: 1669, turn: 21, shields: 4, bossHp: 4, more: 0, par: 98, mines: 0, chargers: 0, armour: [0, 0, 1, 1, 2, 0] },
  hard: { creep: 84, hold: 520, full: 3584, help: 1043, turn: 52, shields: 4, bossHp: 5, more: 1, par: 100, mines: 1, chargers: 0, armour: [0, 1, 1, 2, 2, 1] },
  expert: { creep: 97, hold: 450, full: 3840, help: 626, turn: 83, shields: 4, bossHp: 6, more: 1, par: 112, mines: 1, chargers: 1, armour: [0, 1, 2, 2, 2, 2] },
};

/* ================================ The deal ================================ */

export const FORM_LINE = 1;
export const FORM_RING = 2;
export const FORM_CLUSTER = 3;
export const FORM_BOSS = 4;
export type FlailFormKind = 1 | 2 | 3 | 4;

/** One ship's place in its formation (1/256 px from the middle, before the formation is turned). */
export interface FlailSpot {
  kind: FlailKind;
  x: number;
  y: number;
}
export interface FlailFormation {
  kind: FlailFormKind;
  /** Where it comes to (1/256 px), how it lies (65536 a turn), which way it turns, and the wave tick it comes on. */
  cx: number;
  cy: number;
  angle: number;
  spin: number;
  at: number;
  spots: readonly FlailSpot[];
}
export interface FlailLoner {
  x: number;
  y: number;
  at: number;
}
export interface FlailThrowWave {
  forms: readonly FlailFormation[];
  loners: readonly FlailLoner[];
}
export interface FlailThrowPlan {
  level: Level;
  waves: readonly FlailThrowWave[];
  /** Ships to wreck (mines are not counted). */
  total: number;
}

const HONEYCOMB: readonly (readonly [number, number])[] = (() => {
  const cells: [number, number][] = [];
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) cells.push([(2 * a + b) * 19 * FP, b * 33 * FP]);
  return cells.sort((p, q) => p[0] * p[0] + p[1] * p[1] - (q[0] * q[0] + q[1] * q[1]) || p[0] - q[0] || p[1] - q[1]);
})();
/** The places of a line, a ring or a cluster of `n`. */
function shape(kind: FlailFormKind, n: number): [number, number][] {
  if (kind === FORM_LINE) return Array.from({ length: n }, (_, i) => [div((2 * i - (n - 1)) * 39 * FP, 2), 0]);
  if (kind === FORM_RING) {
    const r = n * 1998;
    return Array.from({ length: n }, (_, i) => [turnX(r, 0, div(i * TURN, n)), turnY(r, 0, div(i * TURN, n))]);
  }
  return HONEYCOMB.slice(0, n).map(([x, y]) => [x, y]);
}

const plans = new Map<string, FlailThrowPlan>();

/** The round's six waves from its seed: which formations, where they come to and how they lie, and where the armour sits. */
export function flailThrowPlan(seed: number, levelName?: Level | null): FlailThrowPlan {
  const level = flailLevelOf(levelName);
  const key = `${level}/${seed}`;
  const known = plans.get(key);
  if (known) return known;
  const lv = FLAIL_THROW_LEVELS[level];
  let rng = (seed ^ 0x51f1a) | 0;
  const below = (n: number): number => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  };
  const bag = (): FlailFormKind[] => {
    const b: FlailFormKind[] = [FORM_LINE, FORM_RING, FORM_CLUSTER];
    for (let i = 2; i > 0; i--) {
      const j = below(i + 1);
      [b[i], b[j]] = [b[j]!, b[i]!];
    }
    return b;
  };
  const [p, q, r, u] = [bag(), bag(), bag(), bag()];
  // The first two waves show each shape; then they come in pairs and threes, and the boss has company.
  const mixes: FlailFormKind[][] = [[p[0]!], [p[1]!, p[2]!], [q[0]!, q[1]!], [q[2]!, r[0]!, r[1]!], [r[2]!, u[0]!, u[1]!], [FORM_BOSS, u[2]!]];
  let total = 0;
  const waves = mixes.map((mix, w): FlailThrowWave => {
    let left = lv.armour[w]!;
    const forms: FlailFormation[] = [];
    mix.forEach((kind, i) => {
      const n = (kind === FORM_LINE ? 6 : 7) + lv.more + (w > 3 && kind === FORM_LINE ? 1 : 0);
      const angle = below(TURN);
      const spin = (below(2) ? 1 : -1) * lv.turn;
      let cx = 0;
      let cy = 0;
      let spots: FlailSpot[];
      if (kind === FORM_BOSS) {
        cx = (130 + below(131)) * FP;
        cy = (210 + below(81)) * FP;
        spots = [{ kind: BOSS, x: 0, y: 0 }, ...Array.from({ length: n }, (_, j) => ({ kind: DRONE, x: turnX(92 * FP, 0, div(j * TURN, n)), y: turnY(92 * FP, 0, div(j * TURN, n)) }))];
      } else {
        spots = shape(kind, n).map(([x, y]) => ({ kind: DRONE, x, y }));
        // The clearest of ten places, so a wave's formations stand apart.
        let far = -1;
        for (let k = 0; k < 10; k++) {
          const x = (90 + below(FLAIL_W - 179)) * FP;
          const y = (140 + below(FLAIL_H - 259)) * FP;
          const d = forms.reduce((m, o) => Math.min(m, len(o.cx - x, o.cy - y)), 999 * FP);
          if (d > far) {
            far = d;
            cx = x;
            cy = y;
          }
        }
      }
      // Armour sits where it stops a lazy throw: the middle of a line, a ring or a cluster. A mine takes the middle it leaves.
      const middle = (what: FlailKind) => {
        if (kind === FORM_RING) spots.push({ kind: what, x: 0, y: 0 });
        else spots[kind === FORM_LINE ? spots.length >> 1 : kind === FORM_BOSS ? 1 : 0]!.kind = what;
      };
      if (left > 0) {
        left--;
        middle(ARMOUR);
      } else if (lv.mines && w >= 2 && (kind === FORM_RING || kind === FORM_CLUSTER)) middle(MINE);
      for (const s of spots) if (s.kind !== MINE) total++;
      forms.push({ kind, cx, cy, angle, spin, at: 1 + i * 55, spots });
    });
    const loners = lv.chargers && (w === 2 || w === 4) ? [{ x: (below(2) ? -20 : FLAIL_W + 20) * FP, y: (120 + below(481)) * FP, at: 90 }] : [];
    total += loners.length;
    return { forms, loners };
  });
  const plan: FlailThrowPlan = { level, waves, total };
  if (plans.size > 64) plans.clear();
  plans.set(key, plan);
  return plan;
}

/* ================================ State ================================ */

export interface FlailThrowEnemy extends FlailEnemy {
  /** Its formation (0: alone) and its place in it. */
  form: number;
  ox: number;
  oy: number;
}
/** A formation in play. */
export interface FlailForm {
  id: number;
  kind: FlailFormKind;
  cx: number;
  cy: number;
  x: number;
  y: number;
  a: number;
  spin: number;
  /** Ticks since it came, ships left, ticks it is knocked back for, and ticks until it closes its ranks. */
  t: number;
  count: number;
  shy: number;
  gap: number;
}

export type FlailThrowEventKind = "kill" | "clang" | "hurt" | "wave" | "clear" | "blast" | "bossHit" | "throw" | "slow" | "call" | "catch" | "hang" | "cut" | "win" | "lost";
/** Something that happened, for the picture and the sound only (never read by the rules, not in the checksum). */
export interface FlailThrowEvent {
  t: number;
  k: FlailThrowEventKind;
  x: number;
  y: number;
  /** The enemy's kind, the wave, the hurt's cause, or a throw's power (1 lazy, 2 quick, 3 full). */
  n: number;
  vx: number;
  vy: number;
  /** Ships this throw has broken so far, out and home. */
  cut: number;
}
const EVENT_KEEP = 120;
const TRAIL_KEEP = 18;
const PATH_KEEP = 260;

/** The ball: on its chain, flying out (or resting out there), coming home. */
export const BALL_CHAIN = 0;
export const BALL_OUT = 1;
export const BALL_HOME = 2;

export interface FlailThrowState {
  rev: 3;
  plan: FlailThrowPlan;
  tick: number;
  acted: 0 | 1;
  /** The thumb: 1 down. */
  down: 0 | 1;
  /** The ship's target (whole px). */
  tx: number;
  ty: number;
  sx: number;
  sy: number;
  svx: number;
  svy: number;
  mode: 0 | 1 | 2;
  bx: number;
  by: number;
  bvx: number;
  bvy: number;
  speed: number;
  /** Which way it last went round the ship. */
  spin: 1 | -1;
  /** Ticks since it was thrown or called, whether the throw was at full speed, the speed it left the chain at, how much it slows a tick, 1 once it rests. */
  age: number;
  hot: 0 | 1;
  thrown: number;
  slows: number;
  landed: 0 | 1;
  /** The side of the ship it comes in on. */
  side: 1 | -1;
  /** Ticks everything still holds on a hit. */
  stop: number;
  /** Ships broken by this throw, out and home together, and on the way out alone. */
  cut: number;
  outCut: number;
  /** Big cuts, the best cut, throws, and ships broken on the chain. */
  cuts: number;
  best: number;
  throws: number;
  chained: number;
  /** The wave on now (0 to 5; -1 before the first), its clock, and how many of its formations and loners have come. */
  wave: number;
  waveTick: number;
  come: number;
  lone: number;
  forms: readonly FlailForm[];
  enemies: readonly FlailThrowEnemy[];
  nextId: number;
  /** Each wave's speed, out of its own full marks (0 to FLAIL_PAR_FULL). */
  pace: readonly number[];
  /** Throws in this wave so far (a ship broken on the chain counts as one), and each cleared wave's marks for few of them. */
  goes: number;
  neat: readonly number[];
  shields: number;
  inv: number;
  killed: number;
  /** 0 playing, 1 the last wave cleared, 2 out of shields, 3 out of time. */
  ended: 0 | 1 | 2 | 3;
  cause: number;
  events: readonly FlailThrowEvent[];
  /** The ball's last places [x, y, speed], oldest first, and the whole of this throw's path (the picture's only). */
  trail: readonly (readonly [number, number, number])[];
  path: readonly (readonly [number, number])[];
}

export function flailThrowInit(seed: number, level?: Level | null): FlailThrowState {
  const plan = flailThrowPlan(seed, level);
  const sx = FLAIL_THROW_START.x * FP;
  const sy = FLAIL_THROW_START.y * FP;
  return {
    rev: 3, plan, tick: 0, acted: 0, down: 0, tx: FLAIL_THROW_START.x, ty: FLAIL_THROW_START.y, sx, sy, svx: 0, svy: 0,
    mode: BALL_CHAIN, bx: sx, by: sy + 90 * FP, bvx: 0, bvy: 0, speed: 0, spin: 1, age: 0, hot: 0, thrown: 0, slows: SLOWS, landed: 0, side: 1, stop: 0,
    cut: 0, outCut: 0, cuts: 0, best: 0, throws: 0, chained: 0, wave: -1, waveTick: 0, come: 0, lone: 0, forms: [], enemies: [], nextId: 1, pace: [0, 0, 0, 0, 0, 0], goes: 0, neat: [0, 0, 0, 0, 0, 0],
    shields: FLAIL_THROW_LEVELS[plan.level].shields, inv: 0, killed: 0, ended: 0, cause: 0, events: [], trail: [], path: [],
  };
}

/* ================================ How the ball flies ================================ */

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
}
const LEFT = FLAIL_BALL_R * FP;
const RIGHT = (FLAIL_W - FLAIL_BALL_R) * FP;
const BOTTOM = (FLAIL_H - FLAIL_BALL_R) * FP;

/** One tick out. It digs in at the arena's edge and slides only a little. */
function flyOut(b: Ball, slows: number): void {
  const v = len(b.vx, b.vy);
  const left = v > slows ? v - slows : 0;
  b.vx = v ? div(b.vx * left, v) : 0;
  b.vy = v ? div(b.vy * left, v) : 0;
  b.x += b.vx;
  b.y += b.vy;
  if (b.x < LEFT || b.x > RIGHT) {
    b.x = clamp(b.x, LEFT, RIGHT);
    b.vx = 0;
    b.vy = div(b.vy * 218, 256);
  }
  if (b.y < LEFT || b.y > BOTTOM) {
    b.y = clamp(b.y, LEFT, BOTTOM);
    b.vy = 0;
    b.vx = div(b.vx * 218, 256);
  }
}
/**
 * One tick home to (sx, sy). It starts slowly and has weight: it is pulled round, never turned on the spot, so flying away
 * bends its way home. It comes in past the ship's side, and the chain takes it straight into the next swing. True when caught.
 */
function flyHome(b: Ball, age: number, side: number, sx: number, sy: number): boolean {
  const dx = sx - b.x;
  const dy = sy - b.y;
  const d = Math.max(1, len(dx, dy));
  const off = div(72 * clamp(300 * FP - d, 0, 200 * FP), 200) * side;
  const ax = dx - div(dy * off, d);
  const ay = dy + div(dx * off, d);
  const ad = Math.max(1, len(ax, ay));
  const want = Math.min(4480, 768 + age * 108);
  const px = div(ax * want, ad) - b.vx;
  const py = div(ay * want, ad) - b.vy;
  const pd = len(px, py);
  const pull = 159 + ((age * 45) >> 3);
  b.vx += pd > pull ? div(px * pull, pd) : px;
  b.vy += pd > pull ? div(py * pull, pd) : py;
  b.x = clamp(b.x + b.vx, LEFT, RIGHT);
  b.y = clamp(b.y + b.vy, LEFT, BOTTOM);
  return len(sx - b.x, sy - b.y) <= CHAIN;
}
/** What a throw that is not at full speed has left after a ship: false when it drops there. */
function drain(b: Ball): boolean {
  const v = len(b.vx, b.vy);
  const left = v - DRAIN;
  if (left < DEAD) {
    b.vx = 0;
    b.vy = 0;
    return false;
  }
  b.vx = div(b.vx * left, v);
  b.vy = div(b.vy * left, v);
  return true;
}
/** What a full-speed throw keeps (of 256) after a ship: 252, armour 246, the boss all of it. */
const hotKeep = (kind: number): number => (kind === BOSS ? 256 : kind === ARMOUR ? 246 : 252);
const heavy = (kind: number): boolean => kind === ARMOUR || kind === BOSS;

/** The way a throw or a way home would go with everything standing still: the picture's line, and the aim's own help. */
export interface FlailLook {
  /** The ball's places (1/256 px) and the ids of what it breaks. */
  path: [number, number][];
  hits: number[];
  /** Ships it breaks, armour and the boss counting two. */
  worth: number;
  hot: boolean;
  /** True when something stops it. */
  stopped: boolean;
}
/** A throw leaving the ball's place with this swing speed (vx, vy). */
export function flailLookOut(s: FlailThrowState, vx: number, vy: number): FlailLook {
  const hot = len(vx, vy) >= FLAIL_THROW_LEVELS[s.plan.level].full;
  const b: Ball = { x: s.bx, y: s.by, vx: div(vx * 6, 5), vy: div(vy * 6, 5) };
  const path: [number, number][] = [[b.x, b.y]];
  const hits: number[] = [];
  const todo = s.enemies.slice();
  let worth = 0;
  let stopped = false;
  for (let i = 0; i < 90 && !stopped; i++) {
    flyOut(b, SLOWS);
    for (let k = 0; k < todo.length; k++) {
      const e = todo[k]!;
      const reach = (FLAIL_R[e.kind] + FLAIL_BALL_R) * FP;
      const cx = b.x - e.x;
      const cy = b.y - e.y;
      if (cx * cx + cy * cy >= reach * reach) continue;
      if (!hot && heavy(e.kind)) {
        stopped = true;
        break;
      }
      hits.push(e.id);
      if (e.kind !== MINE) worth += heavy(e.kind) ? 2 : 1;
      todo.splice(k--, 1);
      if (!hot && !drain(b)) {
        stopped = true;
        break;
      }
    }
    path.push([b.x, b.y]);
    if (len(b.vx, b.vy) < REST) break;
  }
  return { path, hits, worth, hot, stopped };
}
/** The way it would come home if it were called now and the ship stayed at (x, y). */
export function flailLookHome(s: FlailThrowState, x: number, y: number): FlailLook {
  const b: Ball = { x: s.bx, y: s.by, vx: s.bvx, vy: s.bvy };
  const side = s.mode === BALL_HOME ? s.side : sideFor(s, x, y);
  let age = s.mode === BALL_HOME ? s.age : 0;
  const path: [number, number][] = [[b.x, b.y]];
  const hits: number[] = [];
  const todo = s.enemies.filter((e) => s.hot || !heavy(e.kind));
  let worth = 0;
  for (let i = 0; i < 130; i++) {
    const got = flyHome(b, ++age, side, x, y);
    for (let k = 0; k < todo.length; k++) {
      const e = todo[k]!;
      const reach = (FLAIL_R[e.kind] + FLAIL_BALL_R) * FP;
      const cx = b.x - e.x;
      const cy = b.y - e.y;
      if (cx * cx + cy * cy >= reach * reach) continue;
      hits.push(e.id);
      if (e.kind !== MINE) worth += heavy(e.kind) ? 2 : 1;
      todo.splice(k--, 1);
    }
    path.push([b.x, b.y]);
    if (got) break;
  }
  return { path, hits, worth, hot: s.hot === 1, stopped: false };
}
/** Which side of the ship it comes in on: the way it is already leaning, or the way it was last swung. */
function sideFor(s: FlailThrowState, x: number, y: number): 1 | -1 {
  const lean = (x - s.bx) * s.bvy - (y - s.by) * s.bvx;
  return lean > 60 * FP * FP ? 1 : lean < -60 * FP * FP ? -1 : s.spin === 1 ? -1 : 1;
}
/** Where a throw let go now would really head: the ball's own way, turned a little when that cuts more. */
export function flailAim(s: FlailThrowState): FlailLook & { vx: number; vy: number } {
  const step = FLAIL_THROW_LEVELS[s.plan.level].help >> 2;
  let best: (FlailLook & { vx: number; vy: number }) | null = null;
  let most = -1;
  for (let i = 0; i <= 8; i++) {
    const k = (i + 1) >> 1;
    const o = (i & 1 ? 1 : -1) * k * step;
    const vx = turnX(s.bvx, s.bvy, o);
    const vy = turnY(s.bvx, s.bvy, o);
    const look = flailLookOut(s, vx, vy);
    // A turn of all the help costs six tenths of a ship.
    const score = look.worth * 20 - k * 3;
    if (score > most) {
      most = score;
      best = { ...look, vx, vy };
    }
  }
  return best!;
}

/* ================================ Step ================================ */

/** A throw that breaks this many ships, out and home together, is a big cut. */
export const FLAIL_CUT = 5;
export const FLAIL_CUTS = 10;
/** The next wave comes after this many ticks, cleared or not. */
export const FLAIL_LATE = 750;
/**
 * Each wave's speed and its throws pay on a straight line: in full at the par, nothing at the late mark, and up to double under
 * the par, so a quick wave makes up for a slow one (a part never pays over its maximum). The marks stretch with the level's
 * `par`, as its waves are bigger. Ticks, and tenths of a throw; a ship broken on the chain counts as a throw.
 */
export const FLAIL_PAR: readonly number[] = [190, 314, 314, 408, 428, 399];
export const FLAIL_PAR_LATE: readonly number[] = [262, 432, 432, 563, 590, 550];
export const FLAIL_GOES: readonly number[] = [23, 40, 40, 51, 57, 48];
export const FLAIL_GOES_LATE: readonly number[] = [32, 55, 55, 70, 79, 67];
export const FLAIL_PAR_FULL = 600;
const marks = (got: number, full: number, none: number, par: number): number => div(FLAIL_PAR_FULL * clamp(none * par - got * 100, 0, 2 * (none - full) * par), (none - full) * par);

export function flailThrowStep(prev: FlailThrowState, input: ArcadeInputEvent | null): FlailThrowState {
  if (prev.ended) return prev;
  const s: FlailThrowState = { ...prev, tick: prev.tick + 1 };
  const lv = FLAIL_THROW_LEVELS[s.plan.level];
  const cutoff = s.tick - EVENT_KEEP;
  const events: FlailThrowEvent[] = prev.events.length && prev.events[0]!.t < cutoff ? prev.events.filter((e) => e.t >= cutoff) : prev.events.slice();
  s.events = events;
  const say = (k: FlailThrowEventKind, x: number, y: number, n = 0, vx = 0, vy = 0) => void events.push({ t: s.tick, k, x, y, n, vx, vy, cut: s.cut });
  let enemies: FlailThrowEnemy[] | null = null;

  /* ---- The thumb ---- */
  if (input && input.k === ARCADE_INPUT_DRAG) {
    s.acted = 1;
    const was = s.down;
    s.down = input.c ? 1 : 0;
    if (s.down) {
      const t = flailClampTarget(input.a, input.b);
      s.tx = t.x;
      s.ty = t.y;
    }
    if (was && !s.down && s.mode === BALL_CHAIN) {
      if (s.speed >= FLAIL_THROW_MIN) {
        // Let go: it flies the way it was travelling, and the ship stops where it is.
        const go = flailAim(s);
        s.mode = BALL_OUT;
        s.age = 0;
        s.hot = s.speed >= lv.full ? 1 : 0;
        s.thrown = s.speed;
        s.slows = SLOWS;
        s.landed = 0;
        s.throws++;
        s.goes++;
        s.cut = 0;
        s.outCut = 0;
        s.bvx = div(go.vx * 6, 5);
        s.bvy = div(go.vy * 6, 5);
        s.path = [[s.bx, s.by]];
        const at = flailClampTarget(div(s.sx, FP), div(s.sy, FP));
        s.tx = at.x;
        s.ty = at.y;
        say("throw", s.bx, s.by, s.hot ? 3 : s.thrown >= 2048 ? 2 : 1, s.bvx, s.bvy);
      } else if (s.speed > 384) say("slow", s.bx, s.by);
    } else if (!was && s.down && s.mode === BALL_OUT) {
      s.side = sideFor(s, s.sx, s.sy);
      s.mode = BALL_HOME;
      s.age = 0;
      s.outCut = s.cut;
      enemies = s.enemies.map((e) => ({ ...e, hit: 0 }));
      s.enemies = enemies;
      say("call", s.bx, s.by);
    }
  }

  // A hit holds everything for a beat; only the round's own clock runs on.
  if (s.stop > 0) {
    s.stop--;
    if (s.tick >= FLAIL_RUN_TICKS) {
      s.ended = 3;
      say("lost", s.sx, s.sy);
    }
    return s;
  }
  enemies ??= s.enemies.map((e) => ({ ...e }));
  const forms = s.forms.map((f) => ({ ...f }));

  /* ---- The ship flies straight at the thumb's target ---- */
  let dx = s.tx * FP - s.sx;
  let dy = s.ty * FP - s.sy;
  let d = len(dx, dy);
  if (d > FLAIL_SHIP_MAX) {
    dx = div(dx * FLAIL_SHIP_MAX, d);
    dy = div(dy * FLAIL_SHIP_MAX, d);
  }
  // How hard it turns, and which way: that is what winds the ball up.
  const bend = d > 128 ? div(s.svx * dy - s.svy * dx, Math.max(512, len(dx, dy))) : 0;
  s.svx = dx;
  s.svy = dy;
  s.sx += dx;
  s.sy += dy;
  if (s.inv > 0) s.inv--;

  /* ---- The ball ---- */
  const b: Ball = { x: s.bx, y: s.by, vx: s.bvx, vy: s.bvy };
  if (s.mode === BALL_CHAIN) {
    b.vx = div(b.vx * 65176, 65536);
    b.vy = div(b.vy * 65176, 65536);
    b.x += b.vx;
    b.y += b.vy;
    dx = b.x - s.sx;
    dy = b.y - s.sy;
    d = Math.max(1, len(dx, dy));
    if (d > CHAIN) {
      b.x = s.sx + div(dx * CHAIN, d);
      b.y = s.sy + div(dy * CHAIN, d);
      const out = div((b.vx - s.svx) * dx + (b.vy - s.svy) * dy, d);
      if (out > 0) {
        b.vx -= div(out * dx, d);
        b.vy -= div(out * dy, d);
      }
    }
    // Any steady turn winds it up in the turn's own direction.
    if (d * 10 > CHAIN * 6 && Math.abs(bend) >= 31) {
      const wind = div((bend > 0 ? 1 : -1) * Math.min(358, 192 + Math.abs(bend)) * WIND, 256);
      b.vx -= div(wind * dy, d);
      b.vy += div(wind * dx, d);
    }
    const v = len(b.vx, b.vy);
    if (v > FLAIL_THROW_BALL_MAX) {
      b.vx = div(b.vx * FLAIL_THROW_BALL_MAX, v);
      b.vy = div(b.vy * FLAIL_THROW_BALL_MAX, v);
    }
    const round = dx * (b.vy - s.svy) - dy * (b.vx - s.svx);
    if (Math.abs(round) > 150 * FP * FP) s.spin = round > 0 ? 1 : -1;
  } else {
    s.age++;
    if (s.mode === BALL_OUT) {
      flyOut(b, s.slows);
      if (!s.landed && len(b.vx, b.vy) < REST) {
        s.landed = 1;
        say("hang", b.x, b.y);
      }
    } else if (flyHome(b, s.age, s.side, s.sx, s.sy)) {
      s.mode = BALL_CHAIN;
      const v = len(b.vx, b.vy);
      if (v > 3584) {
        b.vx = div(b.vx * 3584, v);
        b.vy = div(b.vy * 3584, v);
      }
      if (s.cut > s.best) s.best = s.cut;
      say("catch", b.x, b.y, s.hot);
    }
    s.path = s.path.length >= PATH_KEEP ? [...s.path.slice(1), [b.x, b.y]] : [...s.path, [b.x, b.y]];
  }

  /* ---- The waves ---- */
  const waves = s.plan.waves;
  const now = s.wave >= 0 ? waves[s.wave]! : null;
  const left = !now || s.come < now.forms.length || s.lone < now.loners.length || enemies.some((e) => e.kind !== MINE);
  if (!now || !left || (s.waveTick > FLAIL_LATE && s.wave < FLAIL_WAVES - 1 && s.come === now.forms.length && s.lone === now.loners.length)) {
    if (now && !left) {
      const pace = s.pace.slice();
      pace[s.wave] = marks(s.waveTick, FLAIL_PAR[s.wave]!, FLAIL_PAR_LATE[s.wave]!, lv.par);
      s.pace = pace;
      const neat = s.neat.slice();
      neat[s.wave] = marks(s.goes * 10, FLAIL_GOES[s.wave]!, FLAIL_GOES_LATE[s.wave]!, lv.par);
      s.neat = neat;
      say("clear", s.sx, s.sy, s.wave + 1);
    }
    if (s.wave === FLAIL_WAVES - 1) {
      s.ended = 1;
      if (s.cut > s.best) s.best = s.cut;
      say("win", b.x, b.y);
    } else {
      s.wave++;
      s.waveTick = 0;
      s.goes = 0;
      s.come = 0;
      s.lone = 0;
      say("wave", 0, 0, s.wave + 1);
    }
  }
  if (!s.ended) {
    const wave = waves[s.wave]!;
    s.waveTick++;
    while (s.come < wave.forms.length && s.waveTick >= wave.forms[s.come]!.at) {
      const f = wave.forms[s.come++]!;
      // Its dealt place, moved off the ship if it would land on it, and in from the nearest side that is clear.
      const wide = (f.kind === FORM_BOSS ? 150 : 120) * FP;
      const need = wide + 65 * FP;
      let cy = f.cy;
      if (len(f.cx - s.sx, f.cy - s.sy) < need) cy = clamp(s.sy + (s.sy > (FLAIL_H * FP) >> 1 ? -need : need), 130 * FP, (FLAIL_H - 110) * FP);
      const ways = ([[0, -1, cy], [0, 1, FLAIL_H * FP - cy], [-1, 0, f.cx], [1, 0, FLAIL_W * FP - f.cx]] as const).map(([wx, wy, far]) => ({ wx, wy, far, d: far + (wx * (s.sx - f.cx) + wy * (s.sy - cy) > 60 * FP ? 500 * FP : 0) }));
      ways.sort((p, q) => p.d - q.d);
      const way = ways[0]!;
      const form: FlailForm = { id: s.nextId++, kind: f.kind, cx: f.cx, cy, x: f.cx + way.wx * (way.far + wide), y: cy + way.wy * (way.far + wide), a: f.angle, spin: f.spin, t: 0, count: 0, shy: 0, gap: 0 };
      forms.push(form);
      for (const p of f.spots) {
        if (p.kind !== MINE) form.count++;
        enemies.push({ id: s.nextId++, kind: p.kind, x: form.x + turnX(p.x, p.y, form.a), y: form.y + turnY(p.x, p.y, form.a), vx: 0, vy: 0, hp: p.kind === BOSS ? lv.bossHp : 1, hit: 0, clock: 0, fx: 0, fy: FP, down: 0, pair: 0, form: form.id, ox: p.x, oy: p.y });
      }
    }
    while (s.lone < wave.loners.length && s.waveTick >= wave.loners[s.lone]!.at) {
      const q = wave.loners[s.lone++]!;
      enemies.push({ id: s.nextId++, kind: CHARGER, x: q.x, y: q.y, vx: 0, vy: 0, hp: 1, hit: 0, clock: 0, fx: 0, fy: FP, down: 0, pair: 0, form: 0, ox: 0, oy: 0 });
    }
  }

  /* ---- The formations ---- */
  for (const f of forms) {
    f.t++;
    if (f.t < COMES) {
      f.x += div((f.cx - f.x) * 22, 256);
      f.y += div((f.cy - f.y) * 22, 256);
    } else if (f.count > 0) {
      // It comes on slowly: quicker the longer it is left, and when only two or three are left of it.
      const boss = f.kind === FORM_BOSS;
      const pace = Math.min(boss ? 179 : 486, lv.creep + (!boss && f.count <= 3 ? 128 + lv.creep : 0) + Math.max(0, f.t - lv.hold));
      dx = s.sx - f.x;
      dy = s.sy - f.y;
      d = Math.max(1, len(dx, dy));
      const go = f.shy > 0 ? -563 : pace;
      if (f.shy > 0) f.shy--;
      f.x = clamp(f.x + div(dx * go, d), 50 * FP, (FLAIL_W - 50) * FP);
      f.y = clamp(f.y + div(dy * go, d), 90 * FP, (FLAIL_H - 60) * FP);
    }
    f.a = (f.a + f.spin + TURN) % TURN;
    // The ranks close up over their losses, so what is left is always something to cut.
    if (f.gap > 0 && --f.gap === 0 && f.kind !== FORM_BOSS && f.count > 0) closeRanks(f, enemies);
  }

  /* ---- The ships ---- */
  const dead = new Set<number>();
  const formOf = (e: FlailThrowEnemy): FlailForm | undefined => (e.form ? forms.find((f) => f.id === e.form) : undefined);
  const hurt = (why: number) => {
    if (s.inv || s.ended) return;
    s.shields--;
    s.inv = FLAIL_THROW_INV;
    s.cause = why;
    s.stop = FLAIL_HOLD.hurt;
    say("hurt", s.sx, s.sy, why);
    if (s.shields <= 0) {
      s.ended = 2;
      say("lost", s.sx, s.sy, why);
    }
  };
  const field = enemies;
  const wreck = (e: FlailThrowEnemy) => {
    if (dead.has(e.id)) return;
    dead.add(e.id);
    const away = s.mode !== BALL_CHAIN;
    if (e.kind !== MINE) {
      s.killed++;
      const f = formOf(e);
      if (f) {
        // Broken on the chain, a ship knocks its formation back: room to wind up again.
        if (!away) f.shy = Math.max(f.shy, 20);
        f.count--;
        f.gap = 45;
      }
      if (away) {
        s.cut++;
        if (s.cut === FLAIL_CUT) s.cuts++;
      } else {
        s.chained++;
        s.goes++;
      }
    }
    say("kill", e.x, e.y, e.kind, b.vx, b.vy);
    if (away && e.kind !== MINE && s.cut === FLAIL_CUT) say("cut", e.x, e.y, s.cuts);
    if (away) s.stop = Math.max(s.stop, e.kind === DRONE || e.kind === CHARGER ? FLAIL_HOLD.ship : FLAIL_HOLD.armour);
    if (e.kind === MINE) {
      say("blast", e.x, e.y);
      for (const q of field) {
        if (dead.has(q.id) || len(q.x - e.x, q.y - e.y) >= FLAIL_THROW_BLAST * FP) continue;
        if (q.kind === BOSS) bossHit(q);
        else wreck(q);
      }
      if (len(s.sx - e.x, s.sy - e.y) < FLAIL_THROW_BLAST_SHIP * FP) hurt(HURT_MINE);
    }
  };
  const bossHit = (e: FlailThrowEnemy) => {
    e.hp--;
    e.hit = 24;
    s.stop = Math.max(s.stop, FLAIL_HOLD.boss);
    say("bossHit", e.x, e.y, e.hp, b.vx, b.vy);
    if (e.hp <= 0) wreck(e);
  };
  for (const e of enemies) {
    if (s.ended || dead.has(e.id)) continue;
    const r = FLAIL_R[e.kind];
    const f = formOf(e);
    if (e.hit > 0) e.hit--;
    if (e.kind === CHARGER) {
      const c = ++e.clock % FLAIL_THROW_CHARGE.cycle;
      if (c < FLAIL_THROW_CHARGE.go) {
        e.vx = div(clamp(e.x, 40 * FP, (FLAIL_W - 40) * FP) - e.x, 20);
        e.vy = div(clamp(e.y, 60 * FP, (FLAIL_H - 50) * FP) - e.y, 20);
        if (c > FLAIL_THROW_CHARGE.aim && c < FLAIL_THROW_CHARGE.lock) {
          const ad = Math.max(1, len(s.sx - e.x, s.sy - e.y));
          e.fx = div((s.sx - e.x) * FP, ad);
          e.fy = div((s.sy - e.y) * FP, ad);
        }
      } else {
        if (c === FLAIL_THROW_CHARGE.go) {
          e.vx = div(e.fx * DASH, FP);
          e.vy = div(e.fy * DASH, FP);
        }
        if (c > FLAIL_THROW_CHARGE.brake) {
          e.vx = div(e.vx * 230, 256);
          e.vy = div(e.vy * 230, 256);
        }
      }
    } else if (f) {
      const wx = f.x + turnX(e.ox, e.oy, f.a);
      const wy = f.y + turnY(e.ox, e.oy, f.a);
      // Near a side the formation folds against it, so nobody is ever out of reach.
      const coming = f.t < COMES;
      e.vx = (coming ? wx : clamp(wx, (r + 4) * FP, (FLAIL_W - r - 4) * FP)) - e.x;
      e.vy = (coming ? wy : clamp(wy, (r + 30) * FP, (FLAIL_H - r - 4) * FP)) - e.y;
      const v = len(e.vx, e.vy);
      const top = coming ? 15360 : 870;
      if (v > top) {
        e.vx = div(e.vx * top, v);
        e.vy = div(e.vy * top, v);
      }
    } else {
      e.vx = 0;
      e.vy = 0;
    }
    e.x += e.vx;
    e.y += e.vy;

    // The ball on it.
    const cx = b.x - e.x;
    const cy = b.y - e.y;
    const cd = Math.max(1, len(cx, cy));
    const reach = (r + FLAIL_BALL_R) * FP;
    if (cd < reach && !e.hit) {
      const hard = heavy(e.kind);
      const bounce = () => {
        const into = div(b.vx * cx + b.vy * cy, cd);
        if (into < 0) {
          b.vx -= div(div(into * 3, 2) * cx, cd);
          b.vy -= div(div(into * 3, 2) * cy, cd);
        }
        b.x = e.x + div(cx * (reach + 128), cd);
        b.y = e.y + div(cy * (reach + 128), cd);
        if (into < -512) say("clang", b.x - div(cx * LEFT, cd), b.y - div(cy * LEFT, cd), e.kind);
      };
      if (s.mode === BALL_CHAIN) {
        // On its chain every ship it breaks takes the speed out of it: circling is the slow way.
        const v = len(b.vx, b.vy);
        if (e.kind === MINE) {
          if (v > 384) wreck(e);
        } else if (v >= (hard ? lv.full : FLAIL_CHAIN_KILL)) {
          if (e.kind === BOSS) {
            bossHit(e);
            bounce();
          } else wreck(e);
          const keep = e.kind === BOSS ? CHAIN_KEEP.boss : hard ? CHAIN_KEEP.armour : CHAIN_KEEP.ship;
          b.vx = div(b.vx * keep, 256);
          b.vy = div(b.vy * keep, 256);
        } else bounce();
      } else if (s.mode === BALL_OUT) {
        if (s.landed) {
          if (!hard) wreck(e);
        } else if (hard && !s.hot) {
          bounce();
          b.vx = div(b.vx, 4);
          b.vy = div(b.vy, 4);
          s.slows = 77;
          e.hit = 20;
        } else if (e.kind === BOSS) bossHit(e);
        else {
          if (s.hot) {
            b.vx = div(b.vx * hotKeep(e.kind), 256);
            b.vy = div(b.vy * hotKeep(e.kind), 256);
          } else drain(b);
          wreck(e);
        }
      } else if (hard && !s.hot) {
        // A lazy ball glances off armour on its way home and keeps coming.
        e.hit = 30;
        say("clang", b.x, b.y, e.kind);
        b.vx = div(b.vx * 141, 256);
        b.vy = div(b.vy * 141, 256);
      } else if (e.kind === BOSS) bossHit(e);
      else {
        b.vx = div(b.vx * 246, 256);
        b.vy = div(b.vy * 246, 256);
        wreck(e);
      }
    }
    // It on the ship.
    if (!dead.has(e.id) && !(f && f.t < HARMLESS) && len(s.sx - e.x, s.sy - e.y) < (r + FLAIL_SHIP_HURT_R) * FP) {
      if (e.kind === MINE) wreck(e);
      else {
        hurt(e.kind === BOSS ? HURT_BOSS : e.kind === CHARGER ? HURT_CHARGER : HURT_TOUCH);
        if (f) f.shy = 34;
      }
    }
  }

  s.enemies = dead.size ? enemies.filter((e) => !dead.has(e.id)) : enemies;
  s.forms = forms.filter((f) => f.count > 0 || s.enemies.some((e) => e.form === f.id));
  s.bx = b.x;
  s.by = b.y;
  s.bvx = b.vx;
  s.bvy = b.vy;
  s.speed = len(b.vx, b.vy);
  s.trail = s.trail.length >= TRAIL_KEEP ? [...s.trail.slice(1), [s.bx, s.by, s.speed]] : [...s.trail, [s.bx, s.by, s.speed]];
  if (s.cut > s.best) s.best = s.cut;
  if (!s.ended && s.tick >= FLAIL_RUN_TICKS) {
    s.ended = 3;
    say("lost", s.sx, s.sy);
  }
  return s;
}

/** What is left of a formation takes the nearest places of a smaller one (two or three: a line). */
function closeRanks(f: FlailForm, enemies: readonly FlailThrowEnemy[]): void {
  const own = enemies.filter((e) => e.form === f.id && e.kind !== MINE);
  if (!own.length) return;
  const mx = div(own.reduce((t, e) => t + e.x, 0), own.length);
  const my = div(own.reduce((t, e) => t + e.y, 0), own.length);
  const back = TURN - f.a;
  f.x = mx;
  f.y = my;
  const free = shape(own.length <= 3 ? FORM_LINE : f.kind, own.length);
  for (const e of own) {
    const lx = turnX(e.x - mx, e.y - my, back);
    const ly = turnY(e.x - mx, e.y - my, back);
    let k = 0;
    free.forEach((p, i) => {
      if (len(p[0] - lx, p[1] - ly) < len(free[k]![0] - lx, free[k]![1] - ly)) k = i;
    });
    const [p] = free.splice(k, 1);
    e.ox = p![0];
    e.oy = p![1];
  }
  for (const e of enemies) {
    if (e.form !== f.id || e.kind !== MINE) continue;
    const [x, y] = [e.x - mx, e.y - my];
    e.ox = turnX(x, y, back);
    e.oy = turnY(x, y, back);
  }
}

/* ================================ Score ================================ */

/** Wrecked 30 + Big cuts 40 + Few throws 50 + Speed 60 + Shields 20 = 200. */
export const FLAIL_THROW_SPEC: StdSpec = {
  field: "flailRev",
  rev: FLAIL_REV_THROW,
  parts: [
    { key: "core", label: "Wrecked", max: 30, item: "ship", how: "every ship you wreck counts the same" },
    { key: "cuts", label: "Big cuts", max: 40, item: "big cut", how: `${40 / FLAIL_CUTS} for every throw that wrecks ${FLAIL_CUT} or more, out and home` },
    { key: "throws", label: "Few throws", max: 50, how: "the fewer throws a wave takes the better, and a ship wrecked on the chain counts as a throw" },
    { key: "speed", label: "Speed", max: 60, how: "how soon you clear each wave" },
    { key: "shields", label: "Shields", max: 20, how: "what you have left when the last wave is cleared, all of it with one lost" },
  ],
};
const WHOLE = FLAIL_WAVES * FLAIL_PAR_FULL;
const sum = (v: readonly number[]): number => v.reduce((t, p) => t + p, 0);
export function flailThrowParts(s: FlailThrowState): StdPart[] {
  const won = s.ended === 1;
  const max = FLAIL_THROW_LEVELS[s.plan.level].shields;
  return [
    stdPart(FLAIL_THROW_SPEC, "core", stdLine(30, s.killed, s.plan.total), `${s.killed} of ${s.plan.total}`),
    stdPart(FLAIL_THROW_SPEC, "cuts", stdEach(s.cuts, 40 / FLAIL_CUTS, 40), `${Math.min(s.cuts, FLAIL_CUTS)} of ${FLAIL_CUTS}`),
    stdPart(FLAIL_THROW_SPEC, "throws", stdLine(50, sum(s.neat), WHOLE), `${s.throws} ${s.throws === 1 ? "throw" : "throws"}`),
    stdPart(FLAIL_THROW_SPEC, "speed", stdLine(60, sum(s.pace), WHOLE), won ? `${div(s.tick, 60)} s` : "not cleared"),
    stdPart(FLAIL_THROW_SPEC, "shields", won ? stdLine(20, s.shields, max - 1) : 0, won ? `${s.shields} of ${max} left` : "not cleared"),
  ];
}
export function flailThrowScore(s: FlailThrowState): number {
  return stdScore(flailThrowParts(s), s.acted === 1);
}

/* ============================== Checkpoints ============================== */

export function flailThrowChecksum(s: FlailThrowState): number {
  const f = s.forms.flatMap((q) => [q.id, q.x, q.y, q.a, q.t, q.count, q.shy, q.gap]);
  const e = s.enemies.flatMap((q) => [q.id, q.x, q.y, q.vx, q.vy, q.hp, q.hit, q.clock, q.fx, q.fy, q.ox, q.oy]);
  return hashInts([s.tick, s.acted, s.down, s.tx, s.ty, s.sx, s.sy, s.svx, s.svy, s.mode, s.bx, s.by, s.bvx, s.bvy, s.spin, s.age, s.hot, s.slows, s.landed, s.side, s.stop, s.cut, s.cuts, s.throws, s.wave, s.waveTick, s.come, s.lone, s.shields, s.inv, s.killed, s.ended, s.goes, ...s.pace, ...s.neat, ...f, ...e]);
}

/* ================================ Game ================================ */

/** The thumb: where it wants the ship (whole px), and 1 down or 0 up. */
export const FLAIL_THROW_RANGES = [inputRange(ARCADE_INPUT_DRAG, [0, FLAIL_W], [0, FLAIL_H], [0, 1])] as const;
export type FlailThrowGame = ArcadeGame<FlailThrowState, ArcadeInputEvent | null>;

const games = new Map<Level, FlailThrowGame>();
export function flailThrowGameFor(levelName?: Level | null): FlailThrowGame {
  const level = flailLevelOf(levelName);
  let g = games.get(level);
  if (!g) {
    g = { key: "flail", runTicks: FLAIL_RUN_TICKS, init: (seed: number) => flailThrowInit(seed, level), step: flailThrowStep, isOver: (s) => s.ended !== 0, score: flailThrowScore, draw: () => {}, inputRanges: FLAIL_THROW_RANGES };
    games.set(level, g);
  }
  return g;
}
