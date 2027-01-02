/**
 * All-Rounder (rounderRev 1, Sports, 2 Jan 2027; docs/arcade-standard/allrounder.md): an athletics meeting of five events in
 * one round, 40 points each. Joe's picks from the December drawings (draft PR 988): the meeting, and the hammer.
 *
 * One thumb, and one verb an event, each unlike the other four:
 *  - Sprint, TAP: a tap as each boot lands on its light. The beat opens up, settles, and kicks somewhere down the track.
 *    Two taps to a stride trip him, so tapping fast is the slowest way to run.
 *  - Long jump, HOLD: hold while he runs on the gold, let go off it; then one hold that ends on the red line. How long it was
 *    held is how high he goes, and the wind says how high is best.
 *  - High jump, SLIDE: keep the thumb with the light round the bend, up at the plant and over the bar. The bar goes
 *    just under where he got to, so each jump has to match the one before.
 *  - Hammer, CIRCLE: lead the ball round, a third of a turn ahead and no more, and let go as it crosses the gold. Another turn
 *    is more speed and a shorter gold.
 *  - Pole vault, PULL: slide up to raise the bar as far as he dares, pull down to plant, let go as the pole springs straight.
 *
 * The vault is always last; the other four come in a dealt order. Nothing here waits on the clock: every meeting, played as
 * slowly as it can be, ends inside AR_RUN_TICKS (allrounder-check).
 *
 * Integer only (CLAUDE.md rule 1). Lengths on the ground are in 1/100 mm for the sprint and whole cm elsewhere, the thumb and
 * the light in 1/16 px, angles in 65536ths of a turn, shares in thousandths.
 */
import { hashInts } from "./cards/cards";
import { stdFinal, stdLine, stdPart, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { ROUNDER_LEVELS, type RounderLevel } from "./allrounderLevels";
import { clampInt, inputRange, rngStep, rngValue, TICKS_PER_SECOND, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import type { BandParts } from "./scoreBands";
import { iatan2, icos, isin, isqrt } from "./trig";
import type { Level } from "@/lib/levels/levels";

export { ROUNDER_LEVELS, type RounderLevel };

export const ROUNDER_REV = 1;

/** The world the thumb is read in, px. Anchored to the foot of the screen: a taller phone shows more sky above it. */
export const AR_W = 390;
export const AR_H = 640;
export const AR_RUN_TICKS = 90 * TICKS_PER_SECOND;

/** The five events, by id (never their place in the meeting: `order` is that). */
export const AR_SPRINT = 0;
export const AR_LONG = 1;
export const AR_HIGH = 2;
export const AR_HAMMER = 3;
export const AR_VAULT = 4;
export const AR_EVENTS = 5;
export const AR_EVENT_MAX = 40;

/** What the thumb did: down, moved, up. a and b: where, world px. */
export const AR_DOWN = 1;
export const AR_MOVE = 2;
export const AR_UP = 3;
export const AR_RANGES = [inputRange(AR_DOWN, [0, AR_W], [0, AR_H]), inputRange(AR_MOVE, [0, AR_W], [0, AR_H]), inputRange(AR_UP, [0, AR_W], [0, AR_H])] as const;

/** Ticks between what the eye sees and what the glass reports: every moment is judged against the picture, not the wire. */
export const AR_LAG = 2;
/** The first event's card, the run from one event to the next, and a try's result. */
export const AR_OPEN = 74;
export const AR_HAND = 112;
export const AR_SHOW = 54;
export const AR_LAST = 80;

/* ============================== The sprint ============================== */
/** 100 m in 1/100 mm; the last light is the line, and no beat falls after this. */
export const AR_TRACK = 10_000_000;
export const AR_LAST_BEAT = 9_420_000;
/** From here a tap is the lean for the line. */
export const AR_LEAN_FROM = 9_600_000;
export const AR_FALSE = 24;
const AR_SLEEP = 60;
/** The first boot lands this long after he leaves the blocks. */
export const AR_FIRST_STEP = 26;
/** What his speed is worked out from when he is out of step, and the jog he never drops below, in thousandths of his top speed. */
const AR_STUMBLE = 480;
const AR_JOG = 640;
/** The most a runner who always taps early (or late) is allowed for, ticks x 256: he falls into the player's own beat. */
const AR_SETTLE = 3 * 256;
/** Marks: full at 10.00 s, nothing at 14.00 s. */
export const AR_SPRINT_FULL = 1000;
export const AR_SPRINT_ZERO = 1400;

/* ============================= The long jump ============================= */
/** cm a tick down the runway, and the ticks of it that belong to the take-off. */
export const AR_LJ_V = 12;
export const AR_LJ_ZONE = 64;
/** Centidegrees: the flattest take-off, what each held tick adds, the highest. */
export const AR_LJ_FLAT = 400;
export const AR_LJ_RISE = 82;
export const AR_LJ_HIGH = 4600;
/** How far past the line he can go before he has simply run through, cm. */
export const AR_LJ_PAST = 100;
/** A hold shorter than this, or one still down from the run-up, is no take-off until the line is this close, ticks. */
const AR_LJ_TAP = 6;
const AR_LJ_NEAR = 26;
export const AR_LJ_TRIES = 2;
export const AR_LONG_FULL = 840;
export const AR_LONG_ZERO = 440;

/* ============================= The high jump ============================= */
export const AR_HJ_RUN = 150;
export const AR_HJ_FLY = 66;
export const AR_HJ_WAIT = 80;
export const AR_HJ_TRIES = 3;
/** The path's corners: this many steps to the plant, this many over the bar. */
export const AR_HJ_RUN_PTS = 60;
export const AR_HJ_FLY_PTS = 40;
/** How far under his last jump the bar goes, cm: the same jump again clears it. */
export const AR_HJ_UNDER = 6;
export const AR_HIGH_FULL = 240;
export const AR_HIGH_ZERO = 160;

/* =============================== The hammer =============================== */
/** The middle of the thumb's circle, world px. */
export const AR_HM_X = 195;
export const AR_HM_Y = 503;
/** Any nearer the middle and a thumb points nowhere, px. */
const AR_HM_DEAD = 14;
/** The ball's speed, 65536ths of a turn a tick x 256: where it starts, where the distance starts and where it is all there. */
export const AR_HM_START = 452 * 256;
export const AR_HM_TOP = 1880 * 256;
/** Dizzy after this many ticks; no throw before this much of a turn. */
export const AR_HM_DIZZY = 378;
const AR_HM_LEAST = 78_000;
export const AR_HM_FLIGHT = 84;
export const AR_HM_TRIES = 2;
export const AR_HAMMER_FULL = 8400;
export const AR_HAMMER_ZERO = 4400;

/* ============================= The pole vault ============================= */
/** The bar is fixed this long before the box; px of thumb for each 5 cm of bar. */
export const AR_PV_LOCK = 42;
export const AR_PV_STEP = 7;
/** px the thumb comes down to plant, and then to bend the pole right over. */
export const AR_PV_PLANT = 22;
export const AR_PV_BEND = 84;
/** Too early or too late to find the box; held on past the spring. */
export const AR_PV_EARLY = 24;
export const AR_PV_LATE = 14;
export const AR_PV_OVER = 24;
export const AR_PV_FLIGHT = 52;
export const AR_PV_TRIES = 3;
export const AR_PV_LOW = 400;
export const AR_PV_HIGH = 620;
export const AR_VAULT_FULL = 600;
export const AR_VAULT_ZERO = 400;

/** What just happened, for the art and the sound (never read by the rules). `n` is how well, in thousandths, unless said. */
export const AR_EV = {
  gun: 1, falseStart: 2, step: 3, trip: 4, missed: 5, line: 6, leap: 7, land: 8, foul: 9, through: 10, plant: 11, clear: 12, down: 13, away: 14, net: 15, dizzy: 16,
  turn: 17, peg: 18, spring: 19, flung: 20, points: 21, next: 22, end: 23, push: 24,
} as const;
export interface ArEvent {
  t: number;
  k: number;
  n: number;
}

/** What the room seed decides: the same meeting for everyone. */
export interface ArDeal {
  order: readonly number[];
  /** Sprint: the gun's wait, and the ticks before each beat. */
  gun: number;
  gaps: readonly number[];
  /** Ticks (after the gun, a perfect start) of each beat and where a perfect runner is then. */
  nomAt: readonly number[];
  /** Long jump: the wind in tenths of a metre a second (behind him is more than 0), the best angle, and each run-up's gold, [from, to) ticks. */
  wind: number;
  best: number;
  golds: readonly (readonly (readonly [number, number])[])[];
  /** Ticks of each run-up before the take-off. */
  runs: readonly number[];
  /** High jump: the side he comes from, how tight the bend is (per cent), the first bar. */
  side: number;
  tight: number;
  bar0: number;
  /** Hammer: the way round, the middle of the gold, where the ball is heavy. */
  dir: number;
  gold: number;
  heavy: number;
  /** Vault: each run-up, the pole's spring, the first bar and what a clear adds to it. */
  vRuns: readonly number[];
  stiff: number;
  vBar0: number;
  vUp: number;
}

export const AR_PH = { open: 0, play: 1, show: 2, hand: 3, over: 4 } as const;
/** Inside an event: what he is doing. */
export const AR_DO = { set: 0, run: 1, hold: 2, fly: 3, spin: 4, bend: 5 } as const;

export interface ArState {
  tick: number;
  seed: number;
  rev: number;
  level: Level;
  lv: RounderLevel;
  deal: ArDeal;
  /** AR_PH, its own clock, and the event's place in the meeting. */
  ph: number;
  k: number;
  at: number;
  /** AR_DO, its clock, and the try (from 0). */
  act: number;
  ak: number;
  no: number;
  /** The thumb: down, where, where it first touched in this try, ticks held. */
  d: number;
  x: number;
  y: number;
  held: number;
  /** Each event's best mark (cs, cm) and points, by event id; -1 not yet played. */
  best: number[];
  pts: number[];
  /** Each try's mark in this event; -1 no mark. */
  marks: number[];

  /** Sprint. */
  start: number;
  false_: number;
  dist: number;
  v: number;
  beat: number;
  beatT: number;
  /** The quality of the last beats (thousandths), newest last; the taps on this beat; his own lean to early or late x 256. */
  q: number[];
  taps: number;
  bias: number;
  run: number;
  steps: number;
  lean: number;
  cross: number;

  /** Long jump. */
  good: number;
  drive: number;
  ang: number;
  fresh: number;
  gap: number;
  mark: number;
  flight: number;

  /** High jump. */
  bar: number;
  path: readonly number[];
  reach: readonly number[];
  ox: number;
  oy: number;
  on: number;
  err: number;
  qRun: number;
  qPlant: number;
  qFly: number;
  height: number;

  /** Hammer. */
  th: number;
  w: number;
  turned: number;
  lead: number;
  off: number;
  ballTh: number;

  /** Vault. */
  box: number;
  bar0: number;
  yRef: number;
  plantE: number;
  yPlant: number;
  depth: number;
  springE: number;
  energy: number;

  ok: number;
  ended: number;
  endTick: number;
  acted: number;
  hash: number;
  ev: ArEvent[];
}

export function rounderLevelOf(level?: unknown): Level {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}

const share = (v: number, of: number, max: number) => Math.trunc((max * clampInt(v, 0, of)) / of);

/* ================================= The deal ================================= */

/** A perfect runner's place (1/100 mm) tick by tick from leaving the blocks: what the lights are laid out by. */
export function arTop(beat: number): number {
  // 1/100 mm a tick: 6.3 m/s out of the blocks, 11.75 m/s from the eleventh stride.
  return 10_500 + Math.trunc(((19_580 - 10_500) * Math.min(11, beat)) / 11);
}

function dealOf(seed: number, level: Level): ArDeal {
  const lv = ROUNDER_LEVELS[level];
  let rng = hashInts([seed >>> 0, 0xa110, 1]) | 0;
  const draw = (lo: number, hi: number) => {
    rng = rngStep(rng);
    return lo + (rngValue(rng) % (hi - lo + 1));
  };
  // The vault closes every meeting; the other four come in any order.
  const first = [AR_SPRINT, AR_LONG, AR_HIGH, AR_HAMMER];
  for (let i = 3; i > 0; i--) {
    const j = draw(0, i);
    [first[i], first[j]] = [first[j]!, first[i]!];
  }
  const gun = draw(52, 118);
  const settle = draw(8, 11);
  const pace = lv.pace + draw(0, 2) - 1;
  const kick = draw(14, 20);
  const kickFor = draw(5, 8);
  const breath = draw(0, 1) ? draw(24, 27) : 99;
  const gaps: number[] = [];
  for (let i = 0; i < 64; i++) {
    const base = i < settle ? 29 - Math.trunc(((29 - pace) * i) / settle) : pace;
    gaps.push(i >= kick && i < kick + kickFor ? base - lv.kick : i >= breath && i < breath + 3 ? base + 2 : base);
  }
  // Where a runner who never misses is at each beat.
  const nomAt: number[] = [0];
  {
    let dist = 0;
    let v = 0;
    let beat = 0;
    let next = AR_FIRST_STEP;
    for (let t = 1; t < 900 && beat < 60; t++) {
      v += Math.trunc((arTop(beat) - v) / 10);
      dist += v;
      if (t >= next) {
        nomAt.push(dist);
        next += gaps[beat]!;
        beat++;
      }
    }
  }
  const wind = draw(0, 2 * lv.wind) - lv.wind;
  const golds: (readonly [number, number])[][] = [];
  const runs: number[] = [];
  for (let n = 0; n < AR_LJ_TRIES; n++) {
    const list: [number, number][] = [];
    let t = draw(14, 22);
    for (let i = 0; i < lv.pushes; i++) {
      const on = draw(lv.push[0], lv.push[1]);
      list.push([t, t + on]);
      t += on + draw(lv.rest[0], lv.rest[1]);
    }
    golds.push(list);
    runs.push(t);
  }
  const side = draw(0, 1) ? 1 : -1;
  const tight = draw(0, 100);
  const bar0 = 162 + 2 * draw(0, 4);
  const dir = draw(0, 1) ? 1 : -1;
  const gold = ((dir > 0 ? 32768 : 0) + draw(0, 6000) - 3000) & 65535;
  const heavy = draw(0, 65535);
  const vRuns = [draw(132, 160), draw(132, 160), draw(132, 160)];
  const stiff = draw(46, 62);
  const vBar0 = 430 + 5 * draw(0, 8);
  const vUp = 5 * draw(4, 8);
  return { order: [...first, AR_VAULT], gun, gaps, nomAt, wind, best: 2300 + wind * 40, golds, runs, side, tight, bar0, dir, gold, heavy, vRuns, stiff, vBar0, vUp };
}

const dealsKept = new Map<string, ArDeal>();
/** The meeting a seed deals at a level (kept, so a replay and its picture share one). */
export function rounderDeal(seed: number, level: Level): ArDeal {
  const key = `${level}:${seed >>> 0}`;
  let d = dealsKept.get(key);
  if (!d) {
    if (dealsKept.size > 64) dealsKept.clear();
    d = dealOf(seed, level);
    dealsKept.set(key, d);
  }
  return d;
}

/* ================================== The run ================================== */

export function rounderInit(seed: number, level?: Level | null): ArState {
  const at = rounderLevelOf(level);
  return {
    tick: 0, seed, rev: ROUNDER_REV, level: at, lv: ROUNDER_LEVELS[at], deal: rounderDeal(seed, at), ph: AR_PH.open, k: 0, at: 0, act: AR_DO.set, ak: 0, no: 0,
    d: 0, x: 195, y: 520, held: 0, best: [-1, -1, -1, -1, -1], pts: [-1, -1, -1, -1, -1], marks: [],
    start: -1, false_: 0, dist: 0, v: 0, beat: 0, beatT: 0, q: [], taps: 0, bias: 0, run: 0, steps: 0, lean: -1, cross: 0,
    good: 0, drive: 0, ang: 0, fresh: 0, gap: 0, mark: 0, flight: 0,
    bar: 0, path: [], reach: [], ox: 0, oy: 0, on: 0, err: 0, qRun: 0, qPlant: 0, qFly: 0, height: 0,
    th: 0, w: 0, turned: 0, lead: 0, off: 0, ballTh: 0,
    box: 0, bar0: 0, yRef: 0, plantE: 0, yPlant: 0, depth: 0, springE: 0, energy: 0,
    ok: 0, ended: 0, endTick: 0, acted: 0, hash: 7, ev: [],
  };
}

/** The event being played (or, in a hand-over, about to be). */
export const arEvent = (s: Pick<ArState, "deal" | "at">): number => s.deal.order[Math.min(s.at, AR_EVENTS - 1)]!;
export const arTries = (ev: number): number => [1, AR_LJ_TRIES, AR_HJ_TRIES, AR_HM_TRIES, AR_PV_TRIES][ev]!;

function say(s: ArState, k: number, n = 0): void {
  s.ev = s.ev.length > 15 ? [...s.ev.slice(1), { t: s.tick, k, n }] : [...s.ev, { t: s.tick, k, n }];
}

/** An event's points for its best mark, a straight line. */
export function arPoints(ev: number, mark: number): number {
  if (mark < 0) return 0;
  if (ev === AR_SPRINT) return stdLine(AR_EVENT_MAX, AR_SPRINT_ZERO - mark, AR_SPRINT_ZERO - AR_SPRINT_FULL);
  const [zero, full] = ev === AR_LONG ? [AR_LONG_ZERO, AR_LONG_FULL] : ev === AR_HIGH ? [AR_HIGH_ZERO, AR_HIGH_FULL] : ev === AR_HAMMER ? [AR_HAMMER_ZERO, AR_HAMMER_FULL] : [AR_VAULT_ZERO, AR_VAULT_FULL];
  return stdLine(AR_EVENT_MAX, mark - zero, full - zero);
}

/** A try is over: its mark (-1 none) goes up, and the best stands. */
function finishTry(s: ArState, mark: number): void {
  const ev = arEvent(s);
  s.marks = [...s.marks, mark];
  s.ok = mark >= 0 ? 1 : 0;
  s.mark = mark;
  if (mark >= 0 && (s.best[ev]! < 0 || (ev === AR_SPRINT ? mark < s.best[ev]! : mark > s.best[ev]!))) s.best = s.best.map((b, i) => (i === ev ? mark : b));
  s.ph = AR_PH.show;
  s.k = 0;
}

function startEvent(s: ArState): void {
  s.ph = AR_PH.play;
  s.k = 0;
  s.no = 0;
  s.marks = [];
  const ev = arEvent(s);
  if (ev === AR_HIGH) s.bar = s.deal.bar0;
  if (ev === AR_VAULT) s.bar = s.deal.vBar0;
  startTry(s);
}

function startTry(s: ArState): void {
  s.ph = AR_PH.play;
  s.k = 0;
  s.ak = 0;
  s.ok = 0;
  s.act = AR_DO.set;
  s.held = 0;
  const ev = arEvent(s);
  if (ev === AR_LONG) {
    s.act = AR_DO.run;
    s.good = 0;
    s.drive = 0;
    s.ang = 0;
    s.fresh = 0;
    s.gap = 0;
    s.mark = 0;
  } else if (ev === AR_HIGH) {
    const p = arHighPath(s.deal, s.bar);
    s.path = p.pts;
    s.reach = p.len;
    s.on = 0;
    s.err = 0;
    s.qRun = s.qPlant = s.qFly = 0;
    s.height = 0;
  } else if (ev === AR_HAMMER) {
    s.act = AR_DO.spin;
    s.th = 16384;
    s.w = AR_HM_START;
    s.turned = 0;
    s.lead = 0;
    s.off = 0;
  } else if (ev === AR_VAULT) {
    s.act = AR_DO.run;
    s.box = s.deal.vRuns[s.no]!;
    s.bar0 = s.bar;
    s.yRef = -1;
    s.plantE = 0;
    s.depth = 0;
    s.springE = 0;
    s.energy = 0;
  }
}

/* --------------------------------- Sprint --------------------------------- */

/** How good a tap `e` ticks off its light is, thousandths. */
export function arStep(e: number, lv: RounderLevel): number {
  const a = Math.abs(e) - lv.clean;
  return a <= 0 ? 1000 : ([880, 710, 540, 410, 300, 200, 100] as const)[a - 1] ?? 0;
}

function sprint(s: ArState, p: boolean): void {
  const { deal, lv } = s;
  if (s.act === AR_DO.set) {
    // Tap on the gun. Too soon and he is held in the blocks; asleep, and he goes by himself.
    if (s.k === deal.gun) say(s, AR_EV.gun);
    if (p && s.k < deal.gun) {
      if (!s.false_) say(s, AR_EV.falseStart);
      s.false_ = 1;
    }
    const from = deal.gun + (s.false_ ? AR_FALSE : 0);
    if (s.k >= from && ((p && !s.false_) || (s.false_ && s.k === from) || s.k >= deal.gun + AR_SLEEP)) {
      s.act = AR_DO.run;
      s.start = s.k;
      s.beat = 0;
      s.beatT = s.k + AR_FIRST_STEP;
      s.dist = 0;
      s.v = 0;
      s.q = [];
      s.taps = 0;
      s.bias = 0;
      s.run = 0;
      s.steps = 0;
      s.lean = -1;
      s.cross = 0;
    }
    return;
  }
  const gap = deal.gaps[s.beat]!;
  const raw = s.k - AR_LAG - s.beatT;
  const judge = (q: number) => {
    s.q = [...s.q.slice(-3), q];
  };
  if (s.dist < AR_LEAN_FROM) {
    if (p) {
      s.taps++;
      if (s.taps > 1) {
        // Two taps to a stride: he trips, and the stride is lost.
        if (s.taps === 2) s.q = [...s.q.slice(0, -1), 0];
        s.run = 0;
        say(s, AR_EV.trip);
      } else {
        const near = Math.abs(raw) <= 9;
        const q = arStep(raw - Math.round(s.bias / 256), lv);
        if (near) s.bias = clampInt(s.bias + Math.trunc((raw * 256 - s.bias) / 6), -AR_SETTLE, AR_SETTLE);
        judge(q);
        s.run = q >= 700 ? s.run + 1 : 0;
        s.steps += q >= 700 ? 1 : 0;
        say(s, AR_EV.step, q * 2 + (raw > 0 ? 1 : 0));
      }
    }
    if (raw >= gap >> 1) {
      if (!s.taps) {
        judge(0);
        s.run = 0;
        say(s, AR_EV.missed);
      }
      s.taps = 0;
      s.beat++;
      s.beatT += gap;
    }
  } else if (p && s.lean < 0) s.lean = s.dist - AR_LAG * s.v;
  const n = s.q.length;
  const q4 = n ? Math.trunc(s.q.reduce((a, b) => a + b, 0) / n) : 1000;
  const top = Math.trunc((arTop(s.beat) * Math.max(AR_JOG, AR_STUMBLE + Math.trunc(((1000 - AR_STUMBLE) * q4) / 1000))) / 1000);
  const was = s.dist;
  s.v += Math.trunc((top - s.v) / 10);
  s.dist += s.v;
  if (was < AR_TRACK && s.dist >= AR_TRACK) {
    // To the hundredth: the share of this tick he had run when he reached the line.
    s.cross = Math.trunc((((s.k - 1 - deal.gun) * s.v + (AR_TRACK - was)) * 100) / (TICKS_PER_SECOND * s.v));
    say(s, AR_EV.line);
  }
  if (s.dist >= AR_TRACK + 60_000) {
    // The lean: up to 12 hundredths for a tap as he meets the line.
    const gain = s.lean < 0 ? 0 : 12 - share(Math.max(0, Math.abs(s.lean - AR_TRACK) - 30_000), 220_000, 12);
    finishTry(s, Math.max(900, s.cross - gain));
  }
}

/* -------------------------------- Long jump -------------------------------- */

/** Is he running on gold at this tick of the run-up (widened by `by` ticks at each end)? */
export const arOnGold = (gold: readonly (readonly [number, number])[], t: number, by = 0): boolean => gold.some(([a, b]) => t >= a - by && t < b + by);
/** cm still to the red line, `k` ticks into the run. */
export const arToLine = (s: Pick<ArState, "deal" | "no">, k: number): number => (s.deal.runs[s.no]! + AR_LJ_ZONE - k) * AR_LJ_V;
/** Thousandths of the jump left at an angle (centidegrees). */
export const arAngleShare = (ang: number, best: number): number => Math.max(300, 1000 - Math.trunc(((ang - best) * (ang - best)) / 3800));
/** How far he would land from where he left the ground, cm. */
export const arLongReach = (drive: number, ang: number, best: number): number => Math.trunc(((380 + Math.trunc((466 * drive) / 1000)) * arAngleShare(ang, best)) / 1000);

function longJump(s: ArState, p: boolean, r: boolean): void {
  const { deal, lv } = s;
  const gold = deal.golds[s.no]!;
  const run = deal.runs[s.no]!;
  if (s.act === AR_DO.run) {
    if (s.k <= run) {
      const t = s.k - AR_LAG;
      // Right when the thumb agrees with the gold under him, a few ticks early or late forgiven.
      const on = arOnGold(gold, t);
      const edge = arOnGold(gold, t, lv.edge) && !(arOnGold(gold, t - lv.edge) && arOnGold(gold, t + lv.edge) && on);
      if (edge || (s.d === 1) === on) s.good++;
      if (s.d && on) s.v = Math.min(1000, s.v + 26);
      else s.v = Math.max(0, s.v - 12);
      if (p && on) say(s, AR_EV.push);
      s.drive = clampInt(Math.trunc(((Math.trunc((s.good * 1000) / s.k) - 600) * 1000) / 396), 0, 1000);
      if (s.k === run) s.fresh = 0;
      return;
    }
    // The take-off: one hold, ending on the line.
    if (p) {
      s.fresh = 1;
      s.ang = AR_LJ_FLAT;
    }
    const gap = arToLine(s, s.k - AR_LAG);
    const near = gap <= AR_LJ_NEAR * AR_LJ_V;
    if (s.d) s.ang = s.ang ? Math.min(AR_LJ_HIGH, s.ang + AR_LJ_RISE) : AR_LJ_FLAT;
    if (r && (near || (s.fresh && s.held >= AR_LJ_TAP))) {
      s.gap = gap;
      if (gap < 0) {
        say(s, AR_EV.foul, -gap);
        finishTry(s, -1);
        return;
      }
      s.act = AR_DO.fly;
      s.ak = 0;
      const far = arLongReach(s.drive, s.ang, deal.best);
      s.mark = Math.max(0, far - gap);
      s.flight = 40 + Math.trunc((s.ang * 16) / AR_LJ_HIGH);
      say(s, AR_EV.leap, clampInt(1000 - gap * 8, 0, 1000));
      return;
    }
    if (r) s.ang = 0;
    if (gap < -AR_LJ_PAST) {
      s.gap = gap;
      say(s, AR_EV.through);
      finishTry(s, -1);
    }
    return;
  }
  s.ak++;
  if (s.ak >= s.flight) {
    say(s, AR_EV.land, clampInt(Math.trunc(((s.mark - AR_LONG_ZERO) * 1000) / (AR_LONG_FULL - AR_LONG_ZERO)), 0, 1000));
    finishTry(s, s.mark);
  }
}

/* -------------------------------- High jump -------------------------------- */

/** Where the bar stands on the thumb's screen, world px, for a height in cm. */
export const arBarY = (bar: number): number => 204 - Math.trunc(((bar - 160) * 7) / 16);
/** The middle of the bar, world px: left of the middle when he comes from the right, and the other way about. */
export const arBarX = (side: number): number => 195 - side * 59;

/** The line the light takes, 1/16 px (x then y), and how far along each corner is: the bend, the plant, over the bar. */
export function arHighPath(deal: Pick<ArDeal, "side" | "tight">, bar: number): { pts: number[]; len: number[] } {
  const s = deal.side;
  const by = arBarY(bar) * 16;
  const t = deal.tight;
  const px = (195 - s * 14) * 16;
  const py = 292 * 16;
  const A = [
    [(195 + s * 144) * 16, 628 * 16],
    [(195 + s * (177 - Math.trunc(t / 8))) * 16, (444 - Math.trunc(t / 2)) * 16],
    [(195 + s * (148 - Math.trunc((t * 3) / 5))) * 16, (326 - Math.trunc(t / 8)) * 16],
    [px, py],
  ] as const;
  const pts: number[] = [];
  const n = AR_HJ_RUN_PTS;
  for (let k = 0; k <= n; k++) {
    const m = n - k;
    for (let c = 0; c < 2; c++) pts.push(Math.trunc((m * m * m * A[0][c]! + 3 * m * m * k * A[1][c]! + 3 * m * k * k * A[2][c]! + k * k * k * A[3][c]!) / (n * n * n)));
  }
  const top = by - 22 * 16;
  for (let k = 1; k <= AR_HJ_FLY_PTS; k++) {
    const a = Math.trunc((32768 * k) / AR_HJ_FLY_PTS);
    const x = px - Math.trunc((s * 45 * 16 * (16384 - icos(a))) / 16384);
    const up = isin(a);
    const y = 2 * k <= AR_HJ_FLY_PTS ? py - Math.trunc(((py - top) * up) / 16384) : top + Math.trunc(((by + 30 * 16 - top) * (16384 - up)) / 16384);
    pts.push(x, y);
  }
  const len = [0];
  for (let i = 1; i < pts.length / 2; i++) {
    const dx = pts[2 * i]! - pts[2 * i - 2]!;
    const dy = pts[2 * i + 1]! - pts[2 * i - 1]!;
    len.push(len[i - 1]! + isqrt(dx * dx + dy * dy));
  }
  return { pts, len };
}

/** The light's place `k` ticks into the jump, 1/16 px: gathering pace round the bend, then up with the jump itself. */
export function arLight(s: Pick<ArState, "path" | "reach">, k: number): { x: number; y: number } {
  const { path, reach } = s;
  if (!path.length) return { x: 0, y: 0 };
  const at = Math.max(0, k);
  if (at <= AR_HJ_RUN) {
    const all = reach[AR_HJ_RUN_PTS]!;
    const d = Math.trunc((all * (42 * at * AR_HJ_RUN + 58 * at * at)) / (100 * AR_HJ_RUN * AR_HJ_RUN));
    let i = 1;
    while (i < AR_HJ_RUN_PTS && reach[i]! < d) i++;
    const a = reach[i - 1]!;
    const b = Math.max(a + 1, reach[i]!);
    const f = clampInt(d - a, 0, b - a);
    const mix = (c: number) => path[2 * i - 2 + c]! + Math.trunc(((path[2 * i + c]! - path[2 * i - 2 + c]!) * f) / (b - a));
    return { x: mix(0), y: mix(1) };
  }
  const u = Math.min(AR_HJ_FLY, at - AR_HJ_RUN) * AR_HJ_FLY_PTS;
  const i = Math.min(AR_HJ_FLY_PTS - 1, Math.trunc(u / AR_HJ_FLY));
  const f = u - i * AR_HJ_FLY;
  const from = 2 * (AR_HJ_RUN_PTS + i);
  const mix = (c: number) => path[from + c]! + Math.trunc(((path[from + 2 + c]! - path[from + c]!) * f) / AR_HJ_FLY);
  return { x: mix(0), y: mix(1) };
}

function highJump(s: ArState, p: boolean): void {
  const { lv } = s;
  if (s.act === AR_DO.set) {
    // The light waits for a thumb, not for ever. Wherever the thumb lands, it is on the light.
    if (!s.d && s.ak < AR_HJ_WAIT) {
      s.ak++;
      return;
    }
    s.act = AR_DO.run;
    s.ak = 0;
    if (s.d) {
      s.on = 1;
      s.ox = s.path[0]! - s.x * 16;
      s.oy = s.path[1]! - s.y * 16;
    }
    return;
  }
  s.ak++;
  const want = arLight(s, s.ak - AR_LAG);
  if (p && !s.on) {
    // The first touch of the jump sets the thumb on the light; lifting and touching again never does.
    s.on = 1;
    s.ox = want.x - s.x * 16;
    s.oy = want.y - s.y * 16;
  }
  let q = 0;
  if (s.on && s.d) {
    const dx = s.x * 16 + s.ox - want.x;
    const dy = s.y * 16 + s.oy - want.y;
    s.err = isqrt(dx * dx + dy * dy);
    q = 1000 - share(s.err - lv.near * 16, lv.far * 16, 1000);
  } else s.err = 16 * 200;
  if (s.ak <= AR_HJ_RUN) s.qRun += q;
  else s.qFly += q;
  if (Math.abs(s.ak - AR_HJ_RUN - 5) <= 8) s.qPlant += q;
  if (s.ak === AR_HJ_RUN) say(s, AR_EV.plant);
  if (s.ak >= AR_HJ_RUN + AR_HJ_FLY) {
    const Q = Math.min(1000, Math.trunc((500 * Math.trunc(s.qRun / AR_HJ_RUN) + 200 * Math.trunc(s.qPlant / 17) + 300 * Math.trunc(s.qFly / AR_HJ_FLY)) / 985));
    s.height = 150 + Math.trunc((99 * Q) / 1000);
    if (s.height >= s.bar) {
      say(s, AR_EV.clear, s.height - s.bar);
      finishTry(s, s.bar);
    } else {
      say(s, AR_EV.down, s.bar - s.height);
      finishTry(s, -1);
    }
  }
}

/* ---------------------------------- Hammer ---------------------------------- */

/** Half the gold's width (65536ths of a turn): the faster the ball, the less of it. */
export function arGoldHalf(s: Pick<ArState, "w" | "lv">): number {
  const fast = share(s.w - AR_HM_START, AR_HM_TOP - AR_HM_START, 3700);
  return Math.trunc(((9300 - fast) * s.lv.gold) / 100);
}
const turnOf = (a: number): number => ((a + 32768) & 65535) - 32768;

/** How far a release goes, cm: `off` from the middle of the gold, 65536ths (null: into the cage). */
export function arThrow(w: number, off: number, half: number): number | null {
  const rel = Math.trunc((Math.abs(off) * 1000) / half);
  if (rel > 1000) return null;
  const pow = share(w - AR_HM_START, AR_HM_TOP - AR_HM_START, 1000);
  return 4300 + Math.trunc((Math.trunc((4270 * pow) / 1000) * (1000 - Math.trunc((850 * rel * rel) / 1_000_000))) / 1000);
}

function hammer(s: ArState, r: boolean): void {
  const { deal } = s;
  s.ballTh = s.th;
  if (s.act === AR_DO.fly) {
    s.ak++;
    if (s.ak >= AR_HM_FLIGHT) finishTry(s, s.mark);
    return;
  }
  const dx = s.x - AR_HM_X;
  const dy = s.y - AR_HM_Y;
  let pull = 0;
  s.lead = 0;
  if (s.d && dx * dx + dy * dy >= AR_HM_DEAD * AR_HM_DEAD) {
    // How far round ahead of the ball the thumb is, whole degrees.
    const lead = Math.trunc((turnOf(iatan2(dy, dx) - s.th) * deal.dir * 360) / 65536);
    s.lead = lead;
    // Behind it drags; 55 to 95 degrees ahead pulls hardest; further and the wire goes slack.
    pull = lead < 0 ? -Math.trunc((600 * Math.min(40, -lead)) / 40) : lead < 55 ? Math.trunc((1000 * lead) / 55) : lead <= 95 ? 1000 : lead < 135 ? Math.trunc((1000 * (135 - lead)) / 40) : -400;
  }
  const heavy = Math.trunc((640 * isin(s.th - deal.heavy)) / 16384) * deal.dir;
  s.w = Math.max(200 * 256, s.w + Math.trunc((pull * 4500) / 1000) - Math.trunc(s.w / 112) + heavy);
  const step = s.w >> 8;
  const was = Math.trunc(s.turned / 65536);
  s.th = (s.th + deal.dir * step) & 65535;
  s.turned += step;
  if (Math.trunc(s.turned / 65536) > was) say(s, AR_EV.turn, was + 1);
  if (r && s.turned > AR_HM_LEAST) {
    const off = turnOf(s.th - deal.dir * step * AR_LAG - deal.gold) * deal.dir;
    const half = arGoldHalf(s);
    const far = arThrow(s.w, off, half);
    s.off = off;
    if (far === null) {
      say(s, AR_EV.net, off < 0 ? 0 : 1);
      finishTry(s, -1);
      return;
    }
    s.mark = far;
    s.act = AR_DO.fly;
    s.ak = 0;
    say(s, AR_EV.away, clampInt(Math.trunc(((far - AR_HAMMER_ZERO) * 1000) / (AR_HAMMER_FULL - AR_HAMMER_ZERO)), 0, 1000));
    return;
  }
  if (s.k >= AR_HM_DIZZY) {
    say(s, AR_EV.dizzy);
    finishTry(s, -1);
  }
}

/* -------------------------------- Pole vault -------------------------------- */

/** What the vault is worth, cm: the plant and the spring each a few ticks off, the pole bent `depth` of the way. */
export function arVaultHeight(plantE: number, depth: number, springE: number, lv: RounderLevel): number {
  const late = (e: number) => {
    const t = Math.max(0, Math.abs(e) - lv.free);
    return [0, 25, 42, 53, 60, 66, 71][t] ?? 71 + 4 * (t - 6);
  };
  return 622 - Math.trunc((lv.cost * (late(plantE) + late(springE))) / 100) - Math.trunc((70 * (1000 - depth)) / 1000);
}

function vaultMiss(s: ArState, k: number, n = 0): void {
  s.energy = 0;
  say(s, k, n);
  finishTry(s, -1);
}

function vault(s: ArState, p: boolean, r: boolean): void {
  const { deal, lv } = s;
  if (s.act === AR_DO.run) {
    const lock = s.box - AR_PV_LOCK;
    if (s.k < lock) {
      // The thumb holds the bar: up raises it, down lowers it.
      if (p || (s.d && s.yRef < 0)) {
        s.yRef = s.y;
        s.bar0 = s.bar;
      }
      if (s.d && s.yRef >= 0) {
        const bar = clampInt(s.bar0 + 5 * Math.trunc((s.yRef - s.y) / AR_PV_STEP), AR_PV_LOW, AR_PV_HIGH);
        if (bar !== s.bar) say(s, AR_EV.peg, bar);
        s.bar = bar;
      }
      return;
    }
    if (s.k === lock || p) s.yRef = s.d ? s.y : -1;
    if (s.d) {
      // A thumb still on its way up carries the start of its pull with it.
      if (s.yRef < 0 || s.y < s.yRef) s.yRef = s.y;
      if (s.y - s.yRef >= AR_PV_PLANT) {
        s.plantE = s.k - AR_LAG - s.box;
        if (s.plantE < -AR_PV_EARLY) {
          // Well before the box: the tip only scrapes the runway, and there is still time to pull again.
          s.yRef = s.y;
          return;
        }
        s.act = AR_DO.bend;
        s.ak = 0;
        s.yPlant = s.y;
        s.depth = 0;
        say(s, AR_EV.plant, clampInt(1000 - 90 * Math.max(0, Math.abs(s.plantE) - lv.free), 0, 1000));
        return;
      }
    }
    if (s.k - AR_LAG > s.box + AR_PV_LATE) vaultMiss(s, AR_EV.through);
    return;
  }
  s.ak++;
  if (s.act === AR_DO.bend) {
    const room = clampInt(AR_H - 10 - s.yPlant, 30, AR_PV_BEND);
    s.depth = Math.max(s.depth, share(s.y - s.yPlant, room, 1000));
    s.springE = s.ak - AR_LAG - deal.stiff;
    if (r || !s.d) {
      s.energy = arVaultHeight(s.plantE, s.depth, s.springE, lv);
      s.act = AR_DO.fly;
      s.ak = 0;
      say(s, AR_EV.spring, clampInt(1000 - 90 * Math.max(0, Math.abs(s.springE) - lv.free), 0, 1000));
    } else if (s.springE > AR_PV_OVER) vaultMiss(s, AR_EV.flung);
    return;
  }
  if (s.ak >= AR_PV_FLIGHT) {
    if (s.energy >= s.bar) {
      say(s, AR_EV.clear, s.energy - s.bar);
      finishTry(s, s.bar);
    } else {
      say(s, AR_EV.down, s.bar - s.energy);
      finishTry(s, -1);
    }
  }
}

/* ---------------------------------- A tick ---------------------------------- */

/** The bar for the next try of a jump, from how this one went. */
function nextBar(s: ArState): void {
  const ev = arEvent(s);
  // High jump: the bar goes just under where he got to, over it or not, and never below one already cleared.
  if (ev === AR_HIGH) s.bar = Math.max(s.best[ev]!, s.deal.bar0, s.height - AR_HJ_UNDER);
  else if (ev === AR_VAULT && s.ok) s.bar = Math.min(Math.max(s.bar, AR_VAULT_FULL), s.bar + s.deal.vUp);
}

/** One tick, on `s` itself (the computer players roll this forward by the thousand; the game steps through `rounderStep`). */
export function rounderAdvance(s: ArState, input: ArcadeInputEvent | null): void {
  if (s.ended) return;
  s.tick++;
  s.k++;
  let p = false;
  let r = false;
  if (input) {
    s.x = input.a;
    s.y = input.b;
    if (input.k === AR_UP) {
      r = s.d === 1;
      s.d = 0;
    } else if (input.k === AR_DOWN || !s.d) {
      // A move with no touch before it (its touch was lost to a full tick) counts as one.
      p = true;
      s.d = 1;
      s.held = 0;
      s.acted = 1;
    }
  }
  if (s.d) s.held++;
  if (s.ph === AR_PH.open) {
    if (s.k >= AR_OPEN) startEvent(s);
  } else if (s.ph === AR_PH.play) {
    const ev = arEvent(s);
    if (ev === AR_SPRINT) sprint(s, p);
    else if (ev === AR_LONG) longJump(s, p, r);
    else if (ev === AR_HIGH) highJump(s, p);
    else if (ev === AR_HAMMER) hammer(s, r);
    else vault(s, p, r);
  } else if (s.ph === AR_PH.show) {
    const ev = arEvent(s);
    const more = s.no + 1 < arTries(ev);
    if (s.k >= AR_SHOW && more) {
      nextBar(s);
      s.no++;
      startTry(s);
    } else if (!more && s.k >= (ev === AR_VAULT ? AR_LAST : 8)) {
      const pts = arPoints(ev, s.best[ev]!);
      s.pts = s.pts.map((v, i) => (i === ev ? pts : v));
      say(s, AR_EV.points, pts);
      if (s.at + 1 >= AR_EVENTS) {
        s.ph = AR_PH.over;
        s.ended = 1;
        s.endTick = s.tick;
        say(s, AR_EV.end);
      } else {
        s.ph = AR_PH.hand;
        s.k = 0;
      }
    }
  } else if (s.ph === AR_PH.hand) {
    if (s.k === AR_HAND - 66) {
      s.at++;
      s.no = 0;
      const ev = arEvent(s);
      if (ev === AR_HIGH) s.bar = s.deal.bar0;
      if (ev === AR_VAULT) s.bar = s.deal.vBar0;
      say(s, AR_EV.next, ev);
    }
    if (s.k >= AR_HAND) startEvent(s);
  }
  if (!s.ended && s.tick >= AR_RUN_TICKS) {
    s.ended = 2;
    s.endTick = s.tick;
  }
  s.hash = (Math.imul(s.hash ^ (s.ph * 7 + s.act * 31 + s.at * 101 + s.no * 211), 16777619) + s.dist + s.good * 3 + s.qRun + s.qFly + s.th + s.w + s.bar + s.depth + s.ang + s.d * 5) | 0;
}

export function rounderStep(s: ArState, input: ArcadeInputEvent | null): ArState {
  if (s.ended) return s;
  const n = { ...s };
  rounderAdvance(n, input);
  return n;
}

/* ================================ The score ================================ */

export const ROUNDER_STD_SPEC: StdSpec = {
  field: "rounderRev",
  rev: ROUNDER_REV,
  parts: [
    { key: "core", label: "Sprint", max: 40, how: "100 m: 40 for 10.00 s, a point less for each tenth over it" },
    { key: "long", label: "Long jump", max: 40, how: "the better of two: 40 for 8.40 m, a point less for each 10 cm under it" },
    { key: "high", label: "High jump", max: 40, how: "the best bar of three jumps: 40 for 2.40 m, a point less for each 2 cm under it" },
    { key: "hammer", label: "Hammer", max: 40, how: "the better of two: 40 for 84 m, a point less for each metre under it" },
    { key: "vault", label: "Pole vault", max: 40, how: "the best bar of three vaults: 40 for 6.00 m, a point less for each 5 cm under it" },
  ],
};

/** A mark as the stadium shows it. */
export function arMark(ev: number, mark: number): string {
  if (mark < 0) return ev === AR_HIGH || ev === AR_VAULT ? "No height" : "No mark";
  const whole = Math.trunc(mark / 100);
  return `${whole}.${String(mark % 100).padStart(2, "0")} ${ev === AR_SPRINT ? "s" : "m"}`;
}

/** An event's points as they stand: its best mark so far, whether or not the event is over. */
export const arEventPoints = (s: Pick<ArState, "best" | "pts">, ev: number): number => (s.pts[ev]! >= 0 ? s.pts[ev]! : arPoints(ev, s.best[ev]!));

export function rounderStdParts(s: ArState): StdPart[] | null {
  if (s.rev !== ROUNDER_REV) return null;
  return ROUNDER_STD_SPEC.parts.map((part, ev) => stdPart(ROUNDER_STD_SPEC, part.key, arEventPoints(s, ev), s.best[ev]! >= 0 ? arMark(ev, s.best[ev]!) : s.pts[ev]! >= 0 ? arMark(ev, -1) : "Not reached"));
}

export function rounderScore(s: ArState): number {
  return stdFinal(stdSum(rounderStdParts(s) ?? []), s.acted === 1);
}

export function rounderBandParts(s: ArState): BandParts {
  const parts = rounderStdParts(s) ?? [];
  const core = parts[0]?.points ?? 0;
  const done = s.pts.filter((v) => v >= 0).length;
  return { units: stdSum(parts), points: core, bonus: stdSum(parts) - core, penalty: 0, finished: s.ended === 1, text: `${done} of ${AR_EVENTS} events` };
}

/* ================================ The game ================================ */

export interface ArCheckpoint {
  tick: number;
  at: number;
  score: number;
  checksum: number;
}
export const AR_CHECKPOINT_KEYS = ["tick", "at", "score", "checksum"] as const;
export const AR_CHECKPOINT_INTERVAL = 240;
export const rounderCheckpoint = (s: ArState): ArCheckpoint => ({ tick: s.tick, at: s.at, score: rounderScore(s), checksum: hashInts([s.hash, s.tick, s.at, ...s.pts, ...s.best]) >>> 0 });

const games = new Map<Level, ArcadeGame<ArState, ArcadeInputEvent | null>>();
export function rounderGameFor(level?: unknown): ArcadeGame<ArState, ArcadeInputEvent | null> {
  const lv = rounderLevelOf(level);
  let g = games.get(lv);
  if (!g) {
    g = { key: "allrounder", runTicks: AR_RUN_TICKS, init: (seed) => rounderInit(seed, lv), step: rounderStep, isOver: (s) => s.ended !== 0, score: rounderScore, draw: () => undefined, inputRanges: AR_RANGES };
    games.set(lv, g);
  }
  return g;
}
