/**
 * Roofbound, the lava sprint (flipRev 19, 1 Jan 2027; docs/arcade-standard/flip.md "flipRev 19"). The same name as the caves of flipRev 2
 * to 18 and a different game: a sprint through a lava cave against a 90 second clock, seen straight down a six-sided tunnel.
 *
 * Touch a surface and the Captain leaps to it; hold the one he is on and he slides. Every clean second lifts the speed the ground will
 * carry, and a hit takes it all away. Three things are worth learning:
 *  - the late leap: leave in the last stride before a danger and he is kicked on, the later the harder;
 *  - the charge: running on crystal fills it. Full, it is kept until he leaps at cracked rock, and then the leap is a dash and the rock
 *    breaks: a great kick of speed, which holds;
 *  - the slide: under a low bar the crystal runs on, and everyone else has to leave it.
 *
 * Integers only (CLAUDE.md rule 1). A place is in 1/65536 m, a speed in 1/2^24 m a tick, time in ticks.
 */
import type { ArcadeGame, ArcadeInputEvent, InputRange } from "./engine";
import { stdPart, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve, type BandParts } from "./scoreBands";
import {
  FR_BAR,
  FR_CRACKED,
  FR_CRYSTAL,
  FR_M,
  FR_ROUGH,
  frAhead,
  frCourse,
  frDanger,
  frGround,
  frMod,
  frRing,
  type FrLevel,
  type FrSpan,
} from "./flipRaceCourse";
import { FR_LEVELS } from "./flipRaceLevels";

export const FLIP_REV_RACE = 19;
export const FR_RUN_TICKS = 5400;
export const FR_CHECKPOINT_INTERVAL = 60;
/** The one input: a finger goes down on a surface (a = 0 to 5, b = 1) or comes up (b = 0). */
export const FR_INPUT_KIND = 1;
export const FR_INPUT_RANGES: readonly InputRange[] = [{ k: FR_INPUT_KIND, a: [0, 5], b: [0, 1], c: [0, 0], d: [0, 0] }];

/** A tenth of a metre a second, as the sim holds speed. */
const TENTH = 27962;
/** A metre a second, for anyone who reads the sim. */
export const FR_MS = TENTH * 10;

/** How he runs: the same at every level. Speeds are m/s × 10, times ticks, and a pull is how hard the ground brings him to its speed (per second, thousandths). */
export const FR_RUN = {
  most: 420,
  pull: { rock: 240, rough: 500, dull: 200, bright: 440, air: 300, slide: 300 },
  /** In the air he falls back towards this; a slide builds nothing. */
  air: 80,
  slide: 130,
  /** Every clean second lifts what the ground carries by this much (m/s × 1000), to at most that (m/s × 10). */
  climb: 300,
  climbMost: 60,
  /** A vein of crystal is dull where it begins and at its brightest this many metres on. */
  grow: 60,
  /** Ticks in the air: next door, two round, right across; and the same on a dash. */
  leap: [0, 14, 20, 27],
  dash: [0, 9, 12, 17],
  /** The late leap: no more than this many ticks to the danger, the most from that few; what the earliest and the latest are worth. */
  late: 18,
  lateBest: 7,
  lateKick: [6, 16],
  /** Run into a danger and leave within this many ticks, and it was a very late leap. */
  grace: 5,
  /** The shortest slide, and how long after a landing a finger still down begins one. */
  duck: 18,
  settle: 7,
  /** Ticks on dull crystal to fill the charge (in thousandths a tick: 700 dull, 1300 bright). */
  charge: 150000,
  /** How long after landing a dash still breaks rock (ticks); what breaking it pays; how long that speed then holds. Run into on foot it pays less and holds nothing. */
  armed: 54,
  smash: 100,
  burn: 240,
  shoulder: 0,
  /** A stumble (ticks): the first, how much longer each next one is, the longest; the speed he goes at; then nothing touches him for a while. */
  hold: 30,
  holdMore: 9,
  holdMost: 90,
  stumble: 32,
  safe: 66,
  /** A finger put down this late in a stumble is kept until he is up. */
  early: 20,
} as const;
const R = FR_RUN;

/** What happened this tick, for the picture and the sound (bits). */
export const FR_LEAP = 1,
  FR_LAND = 2,
  FR_LATE = 4,
  FR_DASH = 8,
  FR_SMASH = 16,
  FR_SLIDE = 32,
  FR_UNDER = 64,
  FR_HIT = 128,
  FR_UP = 256,
  FR_FULL = 512,
  FR_HOME = 1024;

export interface FrState {
  /** Marks a sprint (the older caves carry their own marks). */
  fr: 19;
  level: FrLevel;
  seed: number;
  tick: number;
  /** The proved best run of this cave (ticks), dealt with it. */
  best: number;
  z: number;
  v: number;
  /** The surface he is on, or is leaving. */
  lane: number;
  /** In the air: the surface he is going to (-1 on the ground), from and until which tick, and whether it is a dash. */
  to: number;
  t0: number;
  t1: number;
  dash: number;
  /** The surface a finger is down on (-1 none), and one touched in the air or in a stumble, with its tick. */
  held: number;
  want: number;
  wantAt: number;
  /** Sliding until at least this tick (0: not sliding), and since when. */
  duck: number;
  duckAt: number;
  landAt: number;
  landZ: number;
  charge: number;
  /** Ticks left of: a dash still breaking rock, the speed of a broken rock holding, a stumble, nothing touching him. */
  armed: number;
  burn: number;
  hold: number;
  safe: number;
  /** How long the stumble in hand is in all, the danger it was (its kind), and the surface he was thrown from (-1: he kept his own). */
  holdLen: number;
  hitKind: number;
  thrown: number;
  /** The danger he has just run into (-1 none), when it counts, and whether he ran into it or landed in it. */
  doom: number;
  doomAt: number;
  doomRun: number;
  /** Clean ticks. */
  clean: number;
  /** Rocks broken, and the last bar slid under. */
  broken: number[];
  under: number;
  hits: number;
  leaps: number;
  lates: number;
  slides: number;
  dashes: number;
  smashes: number;
  /** Ticks on crystal, and the most speed there has been. */
  crystal: number;
  top: number;
  /** What the last late leap was worth, of 1000, and when. */
  kick: number;
  kickAt: number;
  smashAt: number;
  smashId: number;
  /** 1 once a finger has done anything: a run nobody ran scores nothing. */
  acted: number;
  /** The tick he came home (0 = not yet). */
  done: number;
  cue: number;
}
export const isFrState = (s: unknown): s is FrState => !!s && (s as FrState).fr === 19;

export function frInit(seed: number, level: FrLevel, best = FR_RUN_TICKS): FrState {
  const c = frCourse(seed, level);
  return {
    fr: 19,
    level,
    seed,
    tick: 0,
    best,
    z: 0,
    v: c.tune.start * TENTH,
    lane: c.lane,
    to: -1,
    t0: 0,
    t1: 0,
    dash: 0,
    held: -1,
    want: -1,
    wantAt: 0,
    duck: 0,
    duckAt: 0,
    landAt: -99,
    landZ: 0,
    charge: 0,
    armed: 0,
    burn: 0,
    hold: 0,
    safe: 0,
    holdLen: 0,
    hitKind: 0,
    thrown: -1,
    doom: -1,
    doomAt: 0,
    doomRun: 0,
    clean: 0,
    broken: [],
    under: -1,
    hits: 0,
    leaps: 0,
    lates: 0,
    slides: 0,
    dashes: 0,
    smashes: 0,
    crystal: 0,
    top: 0,
    kick: 0,
    kickAt: -999,
    smashAt: -999,
    smashId: -1,
    acted: 0,
    done: 0,
    cue: 0,
  };
}
export const frClone = (s: FrState): FrState => ({ ...s, broken: s.broken.slice() });

/** How far he goes in so many ticks at the speed he has (1/65536 m). */
export const frReach = (v: number, ticks: number): number => Math.floor((v * ticks) / 256);
/** Ticks to a place ahead at the speed he has. */
export const frTicksTo = (s: Pick<FrState, "z" | "v">, z: number): number => Math.max(0, Math.floor(((z - s.z) * 256) / Math.max(1, s.v)));
/** What leaving this many ticks before a danger is worth, of 1000 (0: not late). */
export const frLateOf = (left: number): number => (left > R.late ? 0 : Math.floor((1000 * (R.lateKick[0] + Math.floor(((R.lateKick[1] - R.lateKick[0]) * Math.min(R.late - R.lateBest, R.late - left)) / (R.late - R.lateBest)))) / R.lateKick[1]));
/** How bright a vein is at a place, of 1000. */
export const frGlow = (g: FrSpan, z: number): number => Math.min(1000, g.hot + Math.floor((Math.max(0, z - g.z0) * 1000) / (R.grow * FR_M)));
/** Whether a leap to this surface from here would be a dash: the charge is full, and cracked rock is the first thing he would come to. */
export function frDashTo(s: FrState, lane: number): FrSpan | null {
  if (s.charge < R.charge || s.hold > 0) return null;
  const from = s.z + frReach(s.v, R.dash[frRing(s.lane, lane)]!),
    next = frAhead(s.seed, s.level, lane, from, frReach(s.v, R.armed - 6), s.broken);
  return next && next.kind === FR_CRACKED ? next : null;
}

const pull = (s: FrState, to: number, hard: number): void => {
  const eq = to * TENTH;
  if (s.burn > 0 && eq <= s.v) return;
  s.v += Math.floor(((eq - s.v) * hard) / 60000);
};
const faster = (s: FrState, tenths: number): void => {
  s.v = Math.min(R.most * TENTH, s.v + tenths * TENTH);
};

function leap(s: FrState, lane: number): void {
  const d = frRing(s.lane, lane);
  let left = -1;
  if (s.doom >= 0) left = s.doomRun ? 0 : -1;
  else {
    const next = frAhead(s.seed, s.level, s.lane, s.z, frReach(s.v, R.late), s.broken);
    if (next && next.z0 > s.z) left = frTicksTo(s, next.z0);
  }
  const worth = left < 0 ? 0 : frLateOf(left);
  if (worth > 0) {
    faster(s, Math.floor((R.lateKick[1] * worth) / 1000));
    s.lates++;
    s.kick = worth;
    s.kickAt = s.tick;
    s.cue |= FR_LATE;
  }
  const dash = frDashTo(s, lane) !== null;
  if (dash) {
    s.dashes++;
    s.cue |= FR_DASH;
  }
  s.dash = dash ? 1 : 0;
  s.duck = 0;
  s.doom = -1;
  s.to = lane;
  s.t0 = s.tick;
  s.t1 = s.tick + (dash ? R.dash : R.leap)[d]!;
  s.leaps++;
  s.cue |= FR_LEAP;
}
function duck(s: FrState): void {
  if (!s.duck) {
    s.duck = s.tick + R.duck;
    s.duckAt = s.tick;
    s.slides++;
    s.cue |= FR_SLIDE;
  }
  if (s.doom >= 0 && frCourse(s.seed, s.level).spans[s.doom]!.kind === FR_BAR) s.doom = -1;
}
function press(s: FrState, lane: number): void {
  s.acted = 1;
  s.held = lane;
  if (s.hold > 0 || s.to >= 0) {
    // In the air the last surface touched is kept for the landing; in a stumble it is kept if he is nearly up.
    s.want = s.to >= 0 && lane === s.to ? -1 : lane;
    s.wantAt = s.tick;
  } else if (lane === s.lane) duck(s);
  else leap(s, lane);
}
/** A long danger throws him to the nearest surface that is clear for a while; off a short one he keeps his own. */
function thrownTo(s: FrState, at: FrSpan): number {
  if (at.z1 - s.z < 10 * FR_M) return s.lane;
  for (const by of [1, -1, 2, -2, 3]) {
    const lane = frMod(s.lane + by);
    if (!frAhead(s.seed, s.level, lane, s.z, 16 * FR_M, s.broken)) return lane;
  }
  return s.lane;
}
function hit(s: FrState, at: FrSpan): void {
  const lane = thrownTo(s, at);
  s.hold = s.holdLen = Math.min(R.holdMost, R.hold + R.holdMore * s.hits);
  s.hits++;
  s.hitKind = at.kind;
  s.thrown = lane === s.lane ? -1 : s.lane;
  s.lane = lane;
  s.safe = s.hold + R.safe;
  s.clean = 0;
  if (s.charge < R.charge) s.charge = 0;
  s.armed = 0;
  s.burn = 0;
  s.duck = 0;
  s.want = -1;
  s.doom = -1;
  s.v = R.stumble * TENTH;
  s.cue |= FR_HIT;
}

/** One tick, in place. */
export function frStep(s: FrState, input: ArcadeInputEvent | null): void {
  if (s.done || s.tick >= FR_RUN_TICKS) return;
  const T = FR_LEVELS[s.level];
  s.tick++;
  s.cue = 0;
  if (input && input.k === FR_INPUT_KIND) {
    if (input.b) press(s, input.a);
    else s.held = -1;
  }
  s.clean++;
  if (s.safe > 0) s.safe--;
  if (s.armed > 0) s.armed--;
  if (s.burn > 0) s.burn--;
  const lift = Math.min(R.climbMost * 1000, Math.floor((s.clean * R.climb) / 6)); // m/s × 10 × 1000
  if (s.hold > 0) {
    s.hold--;
    s.v = R.stumble * TENTH;
    if (s.hold === 0) {
      s.v = T.jog * TENTH;
      s.landAt = s.tick;
      s.landZ = s.z;
      s.cue |= FR_UP;
      if (s.want >= 0) {
        const lane = s.want;
        s.want = -1;
        if (s.tick - s.wantAt <= R.early || s.held === lane) {
          if (lane === s.lane) duck(s);
          else leap(s, lane);
        }
      }
    }
  } else if (s.to >= 0) {
    pull(s, R.air, R.pull.air);
    if (s.tick >= s.t1) {
      s.lane = s.to;
      s.to = -1;
      s.landAt = s.tick;
      s.landZ = s.z;
      s.thrown = -1;
      if (s.dash) s.armed = R.armed;
      s.dash = 0;
      s.cue |= FR_LAND;
      const lane = s.want;
      s.want = -1;
      if (lane >= 0 && lane !== s.lane) leap(s, lane);
    }
  }
  if (s.to < 0 && s.hold === 0) {
    if (s.duck && s.held !== s.lane && s.tick >= s.duck) s.duck = 0;
    let at = frDanger(s.seed, s.level, s.lane, s.z);
    if (at && s.broken.includes(at.id)) at = null;
    // A finger still down after the landing begins a slide: at once in front of a bar, else when he has found his feet.
    if (!s.duck && s.held === s.lane && (s.tick - s.landAt >= R.settle || at?.kind === FR_BAR)) duck(s);
    if (at) {
      if (at.kind === FR_BAR && s.duck) {
        if (s.under !== at.id) {
          s.under = at.id;
          s.cue |= FR_UNDER;
        }
      } else if (at.kind === FR_CRACKED && (s.charge >= R.charge || s.armed > 0)) {
        s.broken.push(at.id);
        s.charge = 0;
        faster(s, s.armed > 0 ? R.smash : R.shoulder);
        if (s.armed > 0) s.burn = R.burn;
        s.armed = 0;
        s.smashes++;
        s.smashAt = s.tick;
        s.smashId = at.id;
        s.doom = -1;
        s.cue |= FR_SMASH;
      } else if (s.safe === 0 && s.doom < 0) {
        s.doom = at.id;
        s.doomAt = s.tick + R.grace;
        s.doomRun = s.landZ <= at.z0 ? 1 : 0;
      }
    }
    if (s.doom >= 0 && s.tick >= s.doomAt) hit(s, frCourse(s.seed, s.level).spans[s.doom]!);
    else {
      const g = frGround(s.seed, s.level, s.lane, s.z),
        crystal = g?.kind === FR_CRYSTAL;
      if (crystal) {
        const q = frGlow(g, s.z);
        s.crystal++;
        if (s.charge < R.charge) {
          s.charge = Math.min(R.charge, s.charge + 700 + Math.floor((600 * q) / 1000));
          if (s.charge >= R.charge) s.cue |= FR_FULL;
        }
        if (s.duck) pull(s, R.slide, R.pull.slide);
        else pull(s, Math.floor(lift / 2000) + T.dull + Math.floor(((T.bright - T.dull) * q) / 1000), R.pull.dull + Math.floor(((R.pull.bright - R.pull.dull) * q) / 1000));
      } else if (s.duck) pull(s, R.slide, R.pull.slide);
      else if (g?.kind === FR_ROUGH) pull(s, T.rough, R.pull.rough);
      else pull(s, T.rock + Math.floor(lift / 1000), R.pull.rock);
    }
  }
  s.z += Math.floor(s.v / 256);
  if (s.v > s.top) s.top = s.v;
  const len = T.length * FR_M;
  if (s.z >= len) {
    s.z = len;
    s.done = s.tick;
    s.cue |= FR_HOME;
  }
}

/* ------------------------------------------------------------------ the score */
const lenOf = (s: FrState): number => FR_LEVELS[s.level].length * FR_M;
/** The way: 150 home, and short of it the share of the way run, 149 at most. */
export const frCoursePoints = (s: FrState): number => (s.done ? 150 : Math.min(149, Math.floor((149 * s.z) / lenOf(s))));
/** Time: 50 at the cave's proved best run or faster, none at the clock. */
export const frTimePoints = (s: FrState): number =>
  s.done ? Math.max(0, Math.min(50, Math.floor((50 * (FR_RUN_TICKS - s.done)) / Math.max(1, FR_RUN_TICKS - s.best)))) : 0;
const secs = (ticks: number): string => {
  const t = Math.floor(ticks / 6);
  return `${Math.floor(t / 10)}.${t % 10} s`;
};
export const frPercent = (s: FrState): number => (s.done ? 100 : Math.min(99, Math.floor((100 * s.z) / lenOf(s))));
/** flipRev 19 on the arcade scoring standard (arcadeStandard.ts): two parts, 200. */
export const FR_STD_SPEC: StdSpec = {
  field: "flipRev",
  rev: FLIP_REV_RACE,
  parts: [
    { key: "core", label: "Distance", max: 150, of: 1, item: "cave", how: "all 150 for running out of the cave; short of it, up to 149 by how far you got" },
    { key: "time", label: "Time", max: 50, of: 1, item: "run", how: "all 50 at this cave's best run or faster, down to none at 90 seconds" },
  ],
};
export function frStdParts(s: FrState): StdPart[] {
  return [
    stdPart(FR_STD_SPEC, "core", frCoursePoints(s), s.done ? "out of the cave" : `${frPercent(s)}% of the way`),
    stdPart(FR_STD_SPEC, "time", frTimePoints(s), s.done ? `${secs(s.done)} (best ${secs(s.best)})` : "not finished"),
  ];
}
export const frScore = (s: FrState): number => stdScore(frStdParts(s), s.acted === 1);
/** The band curve (liveBands.ts): the way run, in per cent, on a straight line to the finish. */
export const FLIP_V19_BAND_CURVE = bandCurve([0, 100], [0, 150]);
export function frBandParts(s: FrState): BandParts {
  const parts = frStdParts(s);
  return { units: frPercent(s), points: parts[0]!.points, bonus: parts[1]!.points, penalty: 0, finished: s.done > 0, text: `${frPercent(s)}% of the way` };
}

export interface FrCheckpoint {
  tick: number;
  checksum: number;
}
export function frCheckpoint(s: FrState): FrCheckpoint {
  let h = 0x811c9dc5;
  for (const v of [s.tick, s.z, s.v, s.lane, s.to, s.t1, s.held, s.want, s.duck, s.charge, s.burn, s.hold, s.safe, s.hits, s.lates, s.smashes, s.done]) h = Math.imul(h ^ (v | 0), 0x01000193) ^ (h >>> 13);
  return { tick: s.tick, checksum: h >>> 0 };
}

/** The sprint as an arcade game. `best` is the dealt cave's proved run (ticks). */
export function flipRaceGame(level: FrLevel, best: number, draw: ArcadeGame<FrState, ArcadeInputEvent | null>["draw"] = () => {}): ArcadeGame<FrState, ArcadeInputEvent | null> {
  return {
    key: `flip-race-${level}`,
    runTicks: FR_RUN_TICKS,
    init: (seed) => frInit(seed, level, best),
    step: (state, input) => {
      const next = frClone(state);
      frStep(next, input);
      return next;
    },
    isOver: (state) => state.done > 0 || state.tick >= FR_RUN_TICKS,
    score: frScore,
    draw,
    inputRanges: FR_INPUT_RANGES,
  };
}
