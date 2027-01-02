/**
 * Ringer's comeback (alleyRollRev 3, 18 Dec 2026; Joe's signed gallery, docs/mockups/retired-return-dec-2026/alleyroll/
 * on draft PR 754; docs/arcade-standard/alleyroll.md "alleyRollRev 3"). 3D funfair skee-ball on the same lane, ramp and
 * flight physics as rev 2, with:
 *
 *  - **Spin**: the input's `d` is a lateral acceleration (1/256 px a tick², held to ±AR3_SPIN_MAX) applied every tick the
 *    ball rolls, so a curved swipe hooks late in the roll as a bowling hook; a straight swipe (d 0) rolls straight.
 *  - **Speed lanes**: two chevron strips on the lane (AR3_LANES). The first lit strip a ball's centre enters gives it a
 *    fixed boost up the lane (AR3_BOOST), once a ball. Easy and Normal keep both lit; Hard and Expert pulse them on and
 *    off on a seeded beat (the two lanes alternate).
 *  - **The ring of cups**: six cups on a turning ring above the tower (AR3_RING_CX/CY, AR3_RING_R), rim AR3_RING_H high,
 *    at a seeded speed and phase (the round tick sets its angle: the same for every player in a room). A ball that comes
 *    down through a cup's rim with its centre within the level's catch radius scores AR3_CUP_POINTS.
 *  - **The called cup**: each ball, one cup (seeded by the ball's number) is lit gold and pays double (AR3_CALLED_POINTS).
 *  - **Banks**: the back cushion returns a ball (at half speed, as before). A scoring ball that touched it is a bank.
 *  - Levels (the deal stamps `level`; AR3_LEVELS): Easy turns the ring slowly with wide cups and an aim guide (display);
 *    Normal one called cup, a steady seeded pace; Hard reverses the ring at seeded moments (shown 1 s ahead), pulses the
 *    lanes, narrows the cups; Expert adds a second ring turning against the first (the called cup on either), a brass
 *    pin in the lane and one dead backboard panel (a ball that hits it scores 0).
 *
 * **alleyRollRev 4** (22 Dec 2026, docs/gameplay/games/alleyroll.md) plays on the same lane, ramp, flight and swipe, with
 * the values on the board a fifth of rev 3's (outer ring 2, tower 4/6/8/10, cup 12, pocket 20, gold cup 24), summed and
 * held to 200, and nothing added on top (no streak, bank or called part). No dead cushion panel at any level, so every
 * part of the back cushion returns the ball alike. Normal brings in every mechanic (signalled reversals, pulsing lanes,
 * the second ring, turning with the first); Hard and Expert narrow the cups and turn the rings against each other. The
 * run stops at 200, at the ninth ball or at the clock; a ball already rolled when the clock runs out still lands. Its
 * tuning values are all in AR4_LEVELS and the AR4_ constants under it.
 *
 * Integer only (CLAUDE.md rule 1): angles in 65536ths of a turn on trig.ts's table, positions in 1/256 px.
 *
 * Scoring (the arcade standard, 200 in all): Ring points 120 on a straight line (every ball's points, full at
 * AR3_CORE_FULL), Called cups 40 (8 each, up to 5), Bank shots 20 (5 a scoring bank, up to 4), Hot streak 20 (4 for each
 * ball scoring 30 or more straight after another that did, up to 5). A called cup or a bank also counts in the core.
 * No input scores 0.
 */
import { clampInt, inputRange, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdEach, stdLine, stdPart, stdScore, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, type BandParts } from "./scoreBands";
import { hashInts } from "./cards/cards";
import { icos, isin } from "./trig";
import {
  AR2_CUPS, AR2_POCKETS, AR2_POCKET_R, AR2_VMAX, AR2_VMIN, AR_BALLS, AR_BALL_R, AR_BOARD_D, AR_BOARD_HALF, AR_FLY, AR_GRAVITY,
  AR_INPUT_ROLL, AR_LANE_HALF, AR_LIFT_DIV, AR_MAX_ANGLE_DEN, AR_MAX_ANGLE_NUM, AR_POCKET_POINTS, AR_RAMP_Y, AR_RELEASE_MAX,
  AR_ROLL, AR_RUN_TICKS, AR_SHOW, AR_SHOW_TICKS, AR_SLOPE, AR_WAIT, arInit, type ArBall, type ArState,
} from "./alleyroll";

export const ALLEYROLL_REV_COMEBACK = 3;
/** Every board value a fifth, the one 200-point sum, no dead panels (22 Dec 2026). */
export const ALLEYROLL_REV_SUM = 4;
/**
 * The throw you can judge (30 Dec 2026, docs/arcade-standard/alleyroll.md "alleyRollRev 5"): the same lane, board, values and
 * levels as rev 4, with a longer hold on the catch (AR5_SHOW_TICKS: the camera stays, then comes back before the next ball is
 * live) and a swipe made while it comes back kept for the moment the ball is ready (`next`), not thrown away.
 */
export const ALLEYROLL_REV_FEEL = 5;

export type Ar3Level = "easy" | "normal" | "hard" | "expert";
export const AR3_LEVEL_INDEX: Readonly<Record<Ar3Level, number>> = { easy: 0, normal: 1, hard: 2, expert: 3 };
export const AR3_LEVEL_NAMES: readonly Ar3Level[] = ["easy", "normal", "hard", "expert"];

export interface Ar3LevelSettings {
  /** The ring's speed range, 65536ths of a turn a tick (seeded within it). */
  speed: readonly [number, number];
  /** A cup takes a ball whose centre comes down within this many px of the cup's (the rim is drawn at this + the ball's 9). */
  catchR: number;
  /** Speed lanes pulse on and off (Hard, Expert); else always lit. */
  pulse: boolean;
  /** The ring reverses at seeded moments (Hard, Expert). */
  reverse: boolean;
  /** Two rings turning against each other (Expert). */
  rings: 1 | 2;
  /** A brass pin in the lane (Expert). */
  pin: boolean;
  /** One dead backboard panel (Expert). */
  dead: boolean;
  /** Easy's aim guide (display only). */
  guide: boolean;
}

export const AR3_LEVELS: Readonly<Record<Ar3Level, Ar3LevelSettings>> = {
  easy: { speed: [90, 120], catchR: 9, pulse: false, reverse: false, rings: 1, pin: false, dead: false, guide: true },
  normal: { speed: [130, 170], catchR: 8, pulse: false, reverse: false, rings: 1, pin: false, dead: false, guide: false },
  hard: { speed: [150, 190], catchR: 7, pulse: true, reverse: true, rings: 1, pin: false, dead: false, guide: false },
  expert: { speed: [150, 190], catchR: 7, pulse: true, reverse: true, rings: 2, pin: true, dead: true, guide: false },
};

/* ===================== alleyRollRev 4: every Trial value ===================== */
/** Whether Expert keeps its brass pin (open on the decisions page; kept until Joe decides). */
export const AR4_EXPERT_PIN = true;
export const AR4_LEVELS: Readonly<Record<Ar3Level, Ar3LevelSettings & { /** The rings turn against each other. */ oppose: boolean }>> = {
  easy: { speed: [90, 120], catchR: 9, pulse: false, reverse: false, rings: 1, pin: false, dead: false, guide: true, oppose: false },
  normal: { speed: [130, 170], catchR: 8, pulse: true, reverse: true, rings: 2, pin: false, dead: false, guide: false, oppose: false },
  hard: { speed: [150, 190], catchR: 7, pulse: true, reverse: true, rings: 2, pin: false, dead: false, guide: false, oppose: true },
  expert: { speed: [170, 210], catchR: 6, pulse: true, reverse: true, rings: 2, pin: AR4_EXPERT_PIN, dead: false, guide: false, oppose: true },
};
/** The run's points are the balls' values summed, held to this; reaching it ends the run. */
export const AR4_FULL = 200;
/** Rev 4's values are rev 3's divided by this: 10 → 2, 20–50 → 4–10, cup 60 → 12, pocket 100 → 20, gold cup 120 → 24. */
export const AR4_DIV = 5;

/** What a board value of rev 3's (10–120) pays on a stamp. */
export const arBoardPoints = (rev: number, points: number): number => (rev >= ALLEYROLL_REV_SUM ? points / AR4_DIV : points);

/** A level's settings on a stamp. */
export const arLevelSettings = (rev: number, level: Ar3Level): Ar3LevelSettings => (rev >= ALLEYROLL_REV_SUM ? AR4_LEVELS : AR3_LEVELS)[level];

/* The ring of cups (board px). */
export const AR3_RING_CX = 0;
export const AR3_RING_CY = 254;
/** The inner ring's radius, and Expert's outer ring. */
export const AR3_RING_R = 36;
export const AR3_RING2_R = 58;
export const AR3_RING_CUPS = 6;
/** The ring's rim height above the board (above the tower's 50 at 9). */
export const AR3_RING_H = 12;
export const AR3_CUP_POINTS = 60;
export const AR3_CALLED_POINTS = 120;
/** Hard's reversal: the ring turns one way for a seeded 150–240 ticks, then back; shown this many ticks ahead. */
export const AR3_REVERSE_MIN = 150;
export const AR3_REVERSE_MAX = 240;
export const AR3_REVERSE_WARN = 60;

/* Speed lanes (lane units: across, and up the lane from the release line). */
export const AR3_LANES: readonly { x0: number; x1: number }[] = [
  { x0: -66, x1: -34 },
  { x0: 34, x1: 66 },
];
export const AR3_LANE_Y0 = 200;
export const AR3_LANE_Y1 = 470;
export const AR3_BOOST = 320;
/** Hard's pulse: a seeded period of 80–140 ticks, each lane lit for half of it (the two alternate). */
export const AR3_PULSE_MIN = 80;
export const AR3_PULSE_MAX = 140;

/* Spin: a lateral acceleration a tick while rolling (1/256 px a tick²). */
export const AR3_SPIN_MAX = 6;

/* Expert's pin (lane units) and dead panel (the back cushion in three panels: left, centre, right). */
export const AR3_PIN_Y = 380;
export const AR3_PIN_R = 5;
export const AR3_PIN_X_MAX = 24;
export const AR3_PANEL_EDGE = 43;

/* Ball flags (ArBall `f`). */
export const AR3_F_BOOST = 1;
export const AR3_F_BANK = 2;
export const AR3_F_PIN = 4;
export const AR3_F_DEAD = 8;
export const AR3_F_CALLED = 16;

/* Scoring. */
export const AR3_CORE_MAX = 120;
export const AR3_CORE_FULL = 600;
export const AR3_CALLED_MAX = 40;
export const AR3_CALLED_EACH = 8;
export const AR3_BANK_MAX = 20;
export const AR3_BANK_EACH = 5;
export const AR3_STREAK_MAX = 20;
export const AR3_STREAK_EACH = 4;
export const AR3_STREAK_AT = 30;

export const AR3_BAND_CURVE = bandCurve([0, AR3_CORE_FULL], [0, AR3_CORE_MAX]);

export const AR3_STD_SPEC: StdSpec = {
  field: "alleyRollRev",
  rev: ALLEYROLL_REV_COMEBACK,
  parts: [
    { key: "core", label: "Ring points", max: AR3_CORE_MAX, of: AR3_CORE_FULL, item: "ring point", how: `add up every ball's points, all of it at ${AR3_CORE_FULL}` },
    { key: "called", label: "Called cups", max: AR3_CALLED_MAX, of: 5, item: "called cup", how: "8 for each called cup you land in" },
    { key: "banks", label: "Bank shots", max: AR3_BANK_MAX, of: 4, item: "bank", how: "5 for each scoring ball off the back cushion" },
    { key: "streak", label: "Hot streak", max: AR3_STREAK_MAX, of: 5, item: "ball", how: "4 for each ball scoring 30 or more straight after another that did" },
  ],
};

export const AR4_BAND_CURVE = bandCurve([0, AR4_FULL], [0, AR4_FULL]);

/** alleyRollRev 4: one part, the balls' own values. */
export const AR4_STD_SPEC: StdSpec = {
  field: "alleyRollRev",
  rev: ALLEYROLL_REV_SUM,
  parts: [{ key: "core", label: "Ring points", max: AR4_FULL, of: AR4_FULL, item: "ring point", how: "what every ball lands in, added up" }],
};

/** alleyRollRev 5: rev 4's one part and values. */
export const AR5_STD_SPEC: StdSpec = { ...AR4_STD_SPEC, rev: ALLEYROLL_REV_FEEL };
/** Rev 5: ticks a ball shows where it landed: the hold, then the way back to the lane. */
export const AR5_HOLD_TICKS = 34;
export const AR5_BACK_TICKS = 30;
export const AR5_SHOW_TICKS = AR5_HOLD_TICKS + AR5_BACK_TICKS;
/**
 * Rev 5's hardest roll: 14.25 px a tick (rev 4: 13.5, whose straight ball fell short of the wheel's far cups, so a gold cup up
 * there could only be met off a lit speed lane). It reaches the back cushion with no lane under it.
 */
export const AR5_VMAX = 3648;
export const arMaxSpeed = (rev: number): number => (rev >= ALLEYROLL_REV_FEEL ? AR5_VMAX : AR2_VMAX);
/** Ticks a landed ball shows before the next is live, on a stamp. */
export const arShowTicks = (rev: number): number => (rev >= ALLEYROLL_REV_FEEL ? AR5_SHOW_TICKS : AR_SHOW_TICKS);

export interface Ar3Ring {
  /** Radius (board px), angle at tick 0 and speed (65536ths of a turn a tick, signed). */
  r: number;
  a0: number;
  w: number;
}

/** Ringer rev 3's seeded layout, kept in the state (`r3`). */
export interface Ar3Layout {
  level: number;
  rings: Ar3Ring[];
  /** Reversal period in ticks (0: none). */
  rev: number;
  /** Lane pulse period and phase (0: always lit). */
  pulse: number;
  pulsePh: number;
  /** Expert: the pin's x (lane units; null: none) and the dead panel (0 left, 1 centre, 2 right; -1 none). */
  pinX: number | null;
  dead: number;
  catchR: number;
  seed: number;
}

export function ar3Layout(seed: number, level: Ar3Level, stamp: number = ALLEYROLL_REV_COMEBACK): Ar3Layout {
  const L = arLevelSettings(stamp, level);
  const oppose = stamp >= ALLEYROLL_REV_SUM ? AR4_LEVELS[level].oppose : true;
  const h = hashInts([seed >>> 0, 0x52696e33]);
  const speed = (salt: number) => L.speed[0] + (hashInts([h, salt]) % (L.speed[1] - L.speed[0] + 1));
  const dir = hashInts([h, 3]) % 2 ? 1 : -1;
  const rings: Ar3Ring[] = [{ r: AR3_RING_R, a0: hashInts([h, 5]) % 65536, w: dir * speed(7) }];
  if (L.rings === 2) rings.push({ r: AR3_RING2_R, a0: hashInts([h, 9]) % 65536, w: (oppose ? -dir : dir) * speed(11) });
  const rev = L.reverse ? AR3_REVERSE_MIN + (hashInts([h, 13]) % (AR3_REVERSE_MAX - AR3_REVERSE_MIN + 1)) : 0;
  const pulse = L.pulse ? AR3_PULSE_MIN + 2 * (hashInts([h, 17]) % ((AR3_PULSE_MAX - AR3_PULSE_MIN) / 2 + 1)) : 0;
  const pulsePh = pulse ? hashInts([h, 19]) % pulse : 0;
  const pinX = L.pin ? (hashInts([h, 23]) % (2 * AR3_PIN_X_MAX + 1)) - AR3_PIN_X_MAX : null;
  const dead = L.dead ? hashInts([h, 29]) % 3 : -1;
  return { level: AR3_LEVEL_INDEX[level], rings, rev, pulse, pulsePh, pinX, dead, catchR: L.catchR, seed: seed >>> 0 };
}

/** The ring's turn so far at a tick (65536ths of a turn), reversing on Hard and Expert. */
export function ar3RingTurn(l: Pick<Ar3Layout, "rev">, ring: Ar3Ring, tick: number): number {
  if (!l.rev) return ring.a0 + ring.w * tick;
  const k = Math.floor(tick / l.rev);
  const r = tick - k * l.rev;
  return ring.a0 + ring.w * (k % 2 === 0 ? r : l.rev - r);
}

/** Which way the ring turns at a tick (+1 / -1 times its own sign), and whether a reversal is due within the warning. */
export function ar3RingDir(l: Pick<Ar3Layout, "rev">, tick: number): { dir: 1 | -1; warn: boolean } {
  if (!l.rev) return { dir: 1, warn: false };
  const k = Math.floor(tick / l.rev);
  const r = tick - k * l.rev;
  return { dir: k % 2 === 0 ? 1 : -1, warn: l.rev - r <= AR3_REVERSE_WARN };
}

/** Every cup's centre at a tick (1/256 board px), ring by ring, cup by cup (index = ring × 6 + cup). */
export function ar3Cups(l: Ar3Layout, tick: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (const ring of l.rings) {
    const base = ar3RingTurn(l, ring, tick);
    for (let i = 0; i < AR3_RING_CUPS; i++) {
      const a = (base + Math.trunc((i * 65536) / AR3_RING_CUPS)) & 65535;
      out.push({ x: AR3_RING_CX * 256 + Math.trunc((ring.r * 256 * icos(a)) / 16384), y: AR3_RING_CY * 256 + Math.trunc((ring.r * 256 * isin(a)) / 16384) });
    }
  }
  return out;
}

/** The called cup for ball `n` (0-based): one of the six (Expert: of the twelve), from the seed. */
export function ar3CalledCup(l: Pick<Ar3Layout, "seed" | "rings">, n: number): number {
  return hashInts([l.seed, n, 0x43616c6c]) % (AR3_RING_CUPS * l.rings.length);
}

/** Whether speed lane `i` is lit at a tick. */
export function ar3LaneLit(l: Pick<Ar3Layout, "pulse" | "pulsePh">, i: number, tick: number): boolean {
  if (!l.pulse) return true;
  const u = (tick + l.pulsePh + (i ? l.pulse / 2 : 0)) % l.pulse;
  return u < l.pulse / 2;
}

/** The back cushion's panel at board x (1/256 px): 0 left, 1 centre, 2 right. */
export function ar3PanelAt(x256: number): number {
  return x256 < -AR3_PANEL_EDGE * 256 ? 0 : x256 > AR3_PANEL_EDGE * 256 ? 2 : 1;
}

export type Ar3State = ArState & {
  r3: Ar3Layout;
  spin: number;
  bf: number;
  called: number;
  /** Rev 5: a swipe made while the camera comes back, rolled as the ball is ready. */
  next?: { a: number; b: number; c: number; d: number } | null;
};

export function arInitV3(seed: number, level: Ar3Level = "normal", stamp: number = ALLEYROLL_REV_COMEBACK): Ar3State {
  const r3 = ar3Layout(seed, level, stamp);
  return { ...arInit(seed), rev: stamp, r3, spin: 0, bf: 0, called: ar3CalledCup(r3, 0), ...(stamp >= ALLEYROLL_REV_FEEL ? { next: null } : {}) };
}

function inCircle(x: number, y: number, cx: number, cy: number, r: number): boolean {
  const dx = x - cx * 256;
  const dy = y - cy * 256;
  return dx * dx + dy * dy <= r * r * 65536;
}

function bounce(pos: number, vel: number, half: number): { pos: number; vel: number } {
  const lim = (half - AR_BALL_R) * 256;
  if (pos > lim) return { pos: 2 * lim - pos, vel: -Math.abs(Math.trunc((vel * 3) / 4)) };
  if (pos < -lim) return { pos: -2 * lim - pos, vel: Math.abs(Math.trunc((vel * 3) / 4)) };
  return { pos, vel };
}

/**
 * Where a ball coming down from z0 to z1 this tick passes through each rim, highest first (the ring, the tower), then
 * the floor (the pockets, the 10 ring, else the gutter). `cups` are the ring's cups this tick.
 */
function ar3Catch(s: Ar3State, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, cups: { x: number; y: number }[]): { points: number; x: number; y: number; called: boolean } | null {
  const at = (h: number) => {
    const hz = h * 256;
    if (!(z0 > hz && z1 <= hz)) return null;
    const num = z0 - hz;
    const den = z0 - z1;
    return { x: x0 + Math.trunc(((x1 - x0) * num) / den), y: y0 + Math.trunc(((y1 - y0) * num) / den) };
  };
  const ring = at(AR3_RING_H);
  if (ring) {
    const rr = s.r3.catchR * s.r3.catchR * 65536;
    for (let i = 0; i < cups.length; i++) {
      const dx = ring.x - cups[i]!.x;
      const dy = ring.y - cups[i]!.y;
      if (dx * dx + dy * dy <= rr) return { points: i === s.called ? AR3_CALLED_POINTS : AR3_CUP_POINTS, ...ring, called: i === s.called };
    }
  }
  for (const cup of AR2_CUPS) {
    if (cup.h <= 0) continue;
    const p = at(cup.h);
    if (p && inCircle(p.x, p.y, cup.cx, cup.cy, cup.r)) return { points: cup.points, ...p, called: false };
  }
  const floor = at(0);
  if (!floor) return null;
  for (const p of AR2_POCKETS) if (inCircle(floor.x, floor.y, p.x, p.y, AR2_POCKET_R)) return { points: AR_POCKET_POINTS, ...floor, called: false };
  const ten = AR2_CUPS[AR2_CUPS.length - 1]!;
  return { points: inCircle(floor.x, floor.y, ten.cx, ten.cy, ten.r) ? ten.points : 0, ...floor, called: false };
}

function settle(s: Ar3State, points: number, x: number, y: number, flags: number): Ar3State {
  const balls = s.balls.slice();
  balls[balls.length - 1] = { ...balls[balls.length - 1]!, points, x: Math.round(x / 256), y: Math.round(y / 256), f: flags };
  return { ...s, phase: AR_SHOW, x, vx: 0, y, vy: 0, z: 0, vz: 0, phaseTick: s.tick, balls, bf: flags };
}

/** One tick up the lane: spin, the rails, the speed lanes, Expert's pin, then off the lip as rev 2. */
function rollV3(s: Ar3State): Ar3State {
  let vx = s.vx + s.spin;
  let vy = Math.max(1, s.vy - AR_SLOPE);
  let bf = s.bf;
  const w = bounce(s.x + vx, vx, AR_LANE_HALF);
  let x = w.pos;
  vx = w.vel;
  const y = s.y + vy;
  const ly = y >> 8;
  if (!(bf & AR3_F_BOOST) && ly >= AR3_LANE_Y0 && ly <= AR3_LANE_Y1) {
    for (let i = 0; i < AR3_LANES.length; i++) {
      const lane = AR3_LANES[i]!;
      if (x >= lane.x0 * 256 && x <= lane.x1 * 256 && ar3LaneLit(s.r3, i, s.tick)) {
        vy += AR3_BOOST;
        bf |= AR3_F_BOOST;
        break;
      }
    }
  }
  if (s.r3.pinX !== null && !(bf & AR3_F_PIN)) {
    const dx = x - s.r3.pinX * 256;
    const dy = y - AR3_PIN_Y * 256;
    const reach = (AR3_PIN_R + AR_BALL_R) * 256;
    if (dx * dx + dy * dy <= reach * reach) {
      // The pin knocks the ball off its line: sideways away from the pin, a quarter of its pace lost.
      const side = dx >= 0 ? 1 : -1;
      vx = side * Math.max(Math.abs(vx), 384);
      vy = Math.max(1, Math.trunc((vy * 3) / 4));
      x = s.r3.pinX * 256 + side * reach;
      bf |= AR3_F_PIN;
    }
  }
  if (y >= AR_RAMP_Y * 256) {
    const past = y - AR_RAMP_Y * 256;
    const lift = Math.trunc(vy / AR_LIFT_DIV);
    const vz = lift - Math.trunc((AR_GRAVITY * past) / vy);
    return { ...s, phase: AR_FLY, x, vx, y: past, vy, z: Math.trunc(((lift + vz) * past) / (2 * vy)), vz, phaseTick: s.tick, bf };
  }
  return { ...s, x, vx, y, vy, bf };
}

function flyV3(s: Ar3State): Ar3State {
  const w = bounce(s.x + s.vx, s.vx, AR_BOARD_HALF);
  let y = s.y + s.vy;
  let vy = s.vy;
  let bf = s.bf;
  const back = (AR_BOARD_D - AR_BALL_R) * 256;
  if (y > back) {
    if (ar3PanelAt(w.pos) === s.r3.dead) return settle(s, 0, w.pos, back, bf | AR3_F_DEAD);
    y = 2 * back - y;
    vy = -Math.abs(Math.trunc(vy / 2));
    bf |= AR3_F_BANK;
  }
  const vz = s.vz - AR_GRAVITY;
  const z = s.z + vz;
  const hit = ar3Catch(s, s.x, s.y, s.z, w.pos, y, z, ar3Cups(s.r3, s.tick));
  if (hit) {
    const flags = (hit.points > 0 ? bf : bf & ~AR3_F_BANK) | (hit.called ? AR3_F_CALLED : 0);
    return settle({ ...s, bf }, arBoardPoints(s.rev, hit.points), hit.x, hit.y, flags);
  }
  return { ...s, x: w.pos, vx: w.vel, y, vy, z, vz, bf };
}

/** The release point, across and up speeds and spin the sim keeps from an input. */
export function arLaunchV3(a: number, b: number, c: number, d: number, rev: number = ALLEYROLL_REV_SUM): { x: number; vx: number; vy: number; spin: number } {
  const vy = clampInt(c, AR2_VMIN, arMaxSpeed(rev));
  const most = Math.floor((vy * AR_MAX_ANGLE_NUM) / AR_MAX_ANGLE_DEN);
  return { x: clampInt(a, -AR_RELEASE_MAX, AR_RELEASE_MAX), vx: clampInt(b, -most, most), vy, spin: clampInt(d, -AR3_SPIN_MAX, AR3_SPIN_MAX) };
}

/** alleyRollRev 4, at the clock: a ball already rolled runs on to where it lands (the ring turning on), then the run ends. */
function landRolled(s: Ar3State): Ar3State {
  let x = s;
  while (x.phase === AR_ROLL || x.phase === AR_FLY) {
    x = { ...x, tick: x.tick + 1 };
    x = x.phase === AR_ROLL ? rollV3(x) : flyV3(x);
  }
  return { ...x, tick: s.tick };
}

/** The waiting ball sent up the lane on this tick. */
function launch(s: Ar3State, q: { a: number; b: number; c: number; d: number }): Ar3State {
  const l = arLaunchV3(q.a, q.b, q.c, q.d, s.rev);
  return { ...s, phase: AR_ROLL, x: l.x * 256, y: 0, vx: l.vx, vy: l.vy, z: 0, vz: 0, spin: l.spin, bf: 0, phaseTick: s.tick, balls: [...s.balls, { release: l.x, points: 0, x: 0, y: 0 }] };
}
/** Whether a run is done once its last ball has been shown. */
const allRolled = (s: Ar3State) => s.balls.length >= AR_BALLS || (s.rev >= ALLEYROLL_REV_SUM && ar3Totals(s).rings >= AR4_FULL);

export function stepV3(state: Ar3State, input: ArcadeInputEvent | null): Ar3State {
  if (state.ended) return state;
  let s: Ar3State = { ...state, tick: state.tick + 1 };
  if (input && input.k === AR_INPUT_ROLL) {
    s.acted = 1;
    if (s.phase === AR_WAIT && s.balls.length < AR_BALLS) s = launch(s, input);
    else if (s.rev >= ALLEYROLL_REV_FEEL && s.phase === AR_SHOW && s.tick - s.phaseTick >= AR5_HOLD_TICKS && !allRolled(s)) s.next = { a: input.a, b: input.b, c: input.c, d: input.d };
    else s.rejects++;
  }
  if (s.phase === AR_ROLL) s = rollV3(s);
  else if (s.phase === AR_FLY) s = flyV3(s);
  else if (s.phase === AR_SHOW && s.tick - s.phaseTick >= arShowTicks(s.rev)) {
    if (allRolled(s)) return { ...s, phase: AR_WAIT, ended: 1, endTick: s.tick };
    s = { ...s, phase: AR_WAIT, x: 0, y: 0, spin: 0, bf: 0, phaseTick: s.tick, called: ar3CalledCup(s.r3, s.balls.length) };
    if (s.next) s = rollV3({ ...launch(s, s.next), next: null });
  }
  if (!s.ended && s.tick >= AR_RUN_TICKS) s = { ...(s.rev >= ALLEYROLL_REV_SUM ? landRolled(s) : s), ended: 2, endTick: s.tick };
  return s;
}

/* ================================ Scoring ================================ */

export function ar3Totals(s: Pick<ArState, "balls" | "phase" | "rev">): { rings: number; called: number; banks: number; streak: number; balls: number; scoring: number } {
  const done = s.phase === AR_ROLL || s.phase === AR_FLY ? s.balls.slice(0, -1) : s.balls;
  const hot = arBoardPoints(s.rev, AR3_STREAK_AT);
  let rings = 0;
  let called = 0;
  let banks = 0;
  let streak = 0;
  let scoring = 0;
  done.forEach((b, i) => {
    const f = b.f ?? 0;
    rings += b.points;
    if (b.points > 0) scoring++;
    if (f & AR3_F_CALLED) called++;
    if (b.points > 0 && f & AR3_F_BANK) banks++;
    if (i > 0 && b.points >= hot && done[i - 1]!.points >= hot) streak++;
  });
  return { rings, called, banks, streak, balls: done.length, scoring };
}

export function ar3StdParts(state: ArState): StdPart[] {
  const t = ar3Totals(state);
  if (state.rev >= ALLEYROLL_REV_SUM) return [stdPart(AR4_STD_SPEC, "core", stdLine(AR4_FULL, t.rings, AR4_FULL), `${t.rings} ring points from ${t.balls} ball${t.balls === 1 ? "" : "s"}`)];
  return [
    stdPart(AR3_STD_SPEC, "core", stdLine(AR3_CORE_MAX, t.rings, AR3_CORE_FULL), `${t.rings} ring points`),
    stdPart(AR3_STD_SPEC, "called", stdEach(t.called, AR3_CALLED_EACH, AR3_CALLED_MAX), `${t.called} called cup${t.called === 1 ? "" : "s"}`),
    stdPart(AR3_STD_SPEC, "banks", stdEach(t.banks, AR3_BANK_EACH, AR3_BANK_MAX), `${t.banks} bank${t.banks === 1 ? "" : "s"}`),
    stdPart(AR3_STD_SPEC, "streak", stdEach(t.streak, AR3_STREAK_EACH, AR3_STREAK_MAX), `${t.streak} in a row`),
  ];
}

export function ar3Score(state: ArState): number {
  return stdScore(ar3StdParts(state), Boolean(state.acted));
}

export function ar3BandParts(state: ArState): BandParts {
  const parts = ar3StdParts(state);
  const core = parts[0]!.points;
  const t = ar3Totals(state);
  return { units: t.rings, points: core, bonus: stdSum(parts) - core, penalty: 0, finished: state.ended === 1, text: `${t.rings} ring points` };
}

/** The checkpoint's flat ints for a rev 3 state (alleyroll.ts's arCheckpoint adds them). */
export function ar3CheckpointInts(s: ArState): number[] {
  const t = s as Ar3State;
  const out = [t.spin ?? 0, t.bf ?? 0, t.called ?? 0];
  for (const b of s.balls) out.push(b.f ?? 0);
  if (s.rev >= ALLEYROLL_REV_FEEL) out.push(...(t.next ? [1, t.next.a, t.next.b, t.next.c, t.next.d] : [0]));
  return out;
}

const games = new Map<string, ArcadeGame<ArState, ArcadeInputEvent | null>>();

/** Ringer's game at a level (the level is the deal's; rounds without one are Normal), on rev 3, 4 or 5. */
export function ringer3Game(level: Ar3Level = "normal", stamp: number = ALLEYROLL_REV_COMEBACK): ArcadeGame<ArState, ArcadeInputEvent | null> {
  const key = `${stamp}:${level}`;
  let g = games.get(key);
  if (!g) {
    g = {
      key: "alleyroll",
      runTicks: AR_RUN_TICKS,
      init: (seed: number) => arInitV3(seed, level, stamp),
      step: (s, input) => stepV3(s as Ar3State, input),
      isOver: (s) => s.ended !== 0,
      score: ar3Score,
      draw: () => {},
      inputRanges: [inputRange(AR_INPUT_ROLL, [-AR_RELEASE_MAX, AR_RELEASE_MAX], [-arMaxSpeed(stamp), arMaxSpeed(stamp)], [AR2_VMIN, arMaxSpeed(stamp)], [-AR3_SPIN_MAX, AR3_SPIN_MAX])],
    };
    games.set(key, g);
  }
  return g;
}

export function ar3LevelOf(level: string | null | undefined): Ar3Level {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}
