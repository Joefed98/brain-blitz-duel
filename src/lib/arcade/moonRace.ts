/**
 * Moon Climb's race to the summit (ricoRev 9, 22 Dec 2026; docs/gameplay/games/ricochet.md, docs/arcade-standard/ricochet.md
 * "ricoRev 9"). Pure sim, no drawing: ricochetNinja.renderer.ts paints it with the older stamps' pieces.
 *
 * Everyone climbs the same seeded tower to a fixed summit inside 60 seconds. A tap the moment the Captain lands is a quick,
 * shallow leap. Waiting slides him down and crouches him, and the crouch is the power of the next leap: at most a full
 * crouch, after which waiting only loses height. One more tap in the air is the double jump. The wall decides how that
 * goes: stone; ice (a fast slide, a shallow crouch); moss (a strong grip, a quicker crouch); vines (hold to climb); a
 * resting ledge (no slide at all). A sky lantern carries him up in safety, or a tap on its left or right side kicks away
 * towards that wall with a full crouch's power. Blades and shurikens knock him down and stun him briefly, then he is safe
 * for a moment; nobody is ever out.
 *
 * The score: up to 149 for the highest point reached, or 150 at the summit and up to 50 more for the time.
 *
 * One tick, in order: the input, the move (a lantern or ledge met on the way), the summit, then the hazards. So reaching
 * the summit and a blade on the same tick is the summit, and the summit on the last tick is a finish.
 */
import { inputRange, rngBelow, rngStep, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdLine, stdPart, stdScore, stdSpeedInt, type StdPart, type StdSpec } from "./arcadeStandard";
import { bandCurve } from "./scoreBands";
import {
  katanaTouches, moonLedgeX, moonSizesOf, moonSkyAt, MOON_REV_FLIP, MOON_REV_HERO, MOON_REV_RACE, MOON_REV_TALL, MOON_TALL_BODY, ninjaBodyFor, ninjaBoxD2, ninjaGameFor, ninjaSurface, shurikenTouches,
  MODE_CLING, MODE_FLIGHT, MODE_RIDE, MODE_STUN, MOON_HERO_BODY, NINJA_BODY, NINJA_FALL_TICKS, NINJA_INPUT_TAP, NINJA_PX_PER_M, NINJA_RUN_TICKS,
  NINJA_WORLD_W, SURF_ICE, SURF_MOSS, SURF_STONE,
  type MoonLedge, type MoonLevel, type MoonRaceFields, type MoonSky, type MoonState, type NinjaBody, type NinjaKatana, type NinjaPatch, type NinjaShuriken,
} from "./ricochetNinja";

export { MOON_REV_FLIP, MOON_REV_HERO, MOON_REV_RACE, MOON_REV_TALL };
export type MoonRaceLevel = "easy" | "normal" | "hard" | "expert";
export const MOON_RACE_LEVELS_LIST = ["easy", "normal", "hard", "expert"] as const;
export const isMoonRace = (rev: number | null | undefined): boolean => (rev ?? 0) >= MOON_REV_RACE;
/** A vine to climb (rev 9's own surface; on rev 7 and 8 the moss is the vine). */
export const SURF_VINE = 3;

/** Trial numbers that hold at every level (docs/gameplay/games/ricochet.md): speeds are px ×256 a tick. */
export const MR = {
  /** A full crouch. */
  full: 240,
  /** Upward speed, and the ticks of a wall-to-wall leap, with no crouch and with a full one. */
  quickVy: 2100,
  fullVy: 3132,
  quickTicks: 20,
  fullTicks: 26,
  gravity: 92,
  /** The double jump: its upward speed, and the ticks the sideways travel pauses. */
  doubleVy: 1500,
  doubleHang: 10,
  /** By surface (stone, moss, ice, vine): the slide, the crouch gained a tick and the most crouch it allows. */
  slide: [160, 48, 900, 0],
  crouch: [10, 16, 10, 0],
  most: [240, 240, 96, 0],
  /** On a resting ledge the crouch grows at this rate, with no slide. */
  ledgeCrouch: 10,
  /** Holding on a vine. A press this short (ticks) is a leap, not a climb. */
  climb: 1088,
  tapTicks: 8,
  /** A sky lantern: ticks of the ride, its speed, how far it bobs (px) and how often, and how long it is away after. */
  ride: 105,
  rideVy: 768,
  bob: 10,
  bobPeriod: 240,
  lanternAway: 180,
  /** A hit: ticks stunned, then ticks safe. */
  stun: 60,
  safe: 45,
  /** px the crouched body is shorter by at a full crouch (even). */
  duck: 12,
  finish: 150,
  speed: 50,
} as const;
export type MoonRules = { readonly [K in keyof typeof MR]: (typeof MR)[K] extends readonly number[] ? readonly [number, number, number, number] : number };
/**
 * ricoRev 12 (2 Jan 2027): the same moves for the Captain at his signed size. Everything that goes up or down goes a fifth
 * further, as he is two fifths taller; a quarter of his crouch is lost in the time it used to take to lose a sixth. A leap with no
 * crouch leaves only a seventh faster and one from a full crouch a third, so waiting for the crouch is what climbs.
 */
export const MR_TALL: MoonRules = {
  ...MR,
  quickVy: 2400,
  fullVy: 4200,
  gravity: 110,
  doubleVy: 1800,
  slide: [192, 58, 1080, 0],
  climb: 1306,
  rideVy: 922,
  duck: 16,
};
export const moonRules = (rev: number | null | undefined): MoonRules => ((rev ?? 0) >= MOON_REV_TALL ? MR_TALL : MR);

/**
 * ricoRev 11 (30 Dec 2026), the second jump under a thumb. It always kicks him up (a quick double tap used to add nothing but
 * a pause: he was still rising faster than the jump it gave), and he turns over once. A tap that comes a little before he
 * lands, or before he has his breath back, leaps the moment he can.
 */
export const MR_FLIP = {
  /** The least upward speed it leaves him with, and what it adds when he is already rising. */
  vy: 1700,
  kick: 460,
  hang: 8,
  /** The turn, ticks at most (the rest of the leap when that is less). */
  turn: 22,
  /** An early tap is kept this many ticks; one this close to the wall is the next leap, never a wasted second jump. */
  early: 8,
  close: 4,
} as const;
/**
 * ricoRev 12's second jump, by the crouch the leap left from: a fifth stronger than ricoRev 11's after a full one, little more than a
 * pause after none. Since it always gave full lift, two hasty taps climbed nearly as well as one judged leap.
 */
export const MR_FLIP_TALL = { none: { vy: 1200, kick: 100 }, full: { vy: 2040, kick: 552 } } as const;
/** The least upward speed a second jump leaves him with now, and what it adds. */
function flipOf(s: { rev?: number; race: MoonRaceFields }): { vy: number; kick: number } {
  if ((s.rev ?? 0) < MOON_REV_TALL) return MR_FLIP;
  const { none, full } = MR_FLIP_TALL;
  const part = (lo: number, hi: number): number => lo + Math.trunc(((hi - lo) * Math.min(MR.full, s.race.from ?? 0)) / MR.full);
  return { vy: part(none.vy, full.vy), kick: part(none.kick, full.kick) };
}
const flips = (s: { rev?: number }): boolean => (s.rev ?? 0) >= MOON_REV_FLIP;

export interface MoonRaceCfg {
  /** The summit, px above the floor's standing height. */
  summit: number;
  /** All the speed points at this finish (ticks). */
  target: number;
  /** px between one blade and the next: the least, and a seeded extra. */
  blade: readonly [number, number];
  /** Shurikens a stretch (per mille chance of each of two), and one crossing's ticks. */
  shuriken: readonly [number, number];
  pace: number;
  /** Weights of the tower's stretches: open, ice, moss, vine, ledge, lantern. */
  mix: readonly [number, number, number, number, number, number];
  /** Lanterns in one lantern stretch. */
  chain: number;
  /** px a hit knocks down. */
  knock: number;
  salt: number;
  /** ricoRev 12: the clock (ticks; absent: 60 s), and `blade` and `shuriken` at the top of the tower, which fill in on the way up. */
  run?: number;
  bladeTop?: readonly [number, number];
  shurikenTop?: readonly [number, number];
  /** ricoRev 12: how long a hit stuns him (ticks; absent: MR.stun). */
  stun?: number;
}
/** Trial numbers by level. */
export const MOON_RACE_LEVELS: Readonly<Record<MoonRaceLevel, MoonRaceCfg>> = {
  easy: { summit: 6000, target: 1800, blade: [360, 160], shuriken: [150, 0], pace: 150, mix: [3, 1, 3, 2, 2, 1], chain: 1, knock: 120, salt: 0x51a9 },
  normal: { summit: 7600, target: 2040, blade: [230, 130], shuriken: [450, 150], pace: 120, mix: [2, 2, 2, 2, 1, 2], chain: 1, knock: 180, salt: 0x62b7 },
  hard: { summit: 8000, target: 2160, blade: [180, 100], shuriken: [700, 300], pace: 105, mix: [1, 4, 2, 2, 1, 2], chain: 2, knock: 220, salt: 0x73c5 },
  expert: { summit: 8400, target: 2280, blade: [150, 80], shuriken: [900, 500], pace: 90, mix: [1, 4, 2, 2, 1, 3], chain: 2, knock: 240, salt: 0x84d3 },
};
/** ricoRev 12's clock. */
export const MOON_TALL_TICKS = 90 * 60;
/** ricoRev 12's levels. */
export const MOON_TALL_LEVELS: Readonly<Record<MoonRaceLevel, MoonRaceCfg>> = {
  easy: { summit: 22000, target: 4400, blade: [600, 215], bladeTop: [445, 195], shuriken: [0, 0], shurikenTop: [150, 0], pace: 160, mix: [3, 1, 3, 2, 2, 1], chain: 1, knock: 200, salt: 0x1a51, run: MOON_TALL_TICKS },
  normal: { summit: 21000, target: 4400, blade: [560, 195], bladeTop: [405, 170], shuriken: [200, 0], shurikenTop: [600, 250], pace: 130, mix: [2, 2, 2, 2, 1, 2], chain: 1, knock: 280, salt: 0x2b62, run: MOON_TALL_TICKS },
  hard: { summit: 19600, target: 4400, blade: [420, 160], bladeTop: [260, 140], shuriken: [400, 0], shurikenTop: [850, 400], pace: 115, mix: [1, 4, 2, 2, 1, 2], chain: 1, knock: 280, salt: 0x3c73, run: MOON_TALL_TICKS },
  expert: { summit: 19200, target: 4400, blade: [320, 120], bladeTop: [200, 110], shuriken: [600, 200], shurikenTop: [950, 600], pace: 100, mix: [1, 4, 2, 2, 1, 3], chain: 2, knock: 320, salt: 0x4d84, run: MOON_TALL_TICKS },
};
export const moonRaceLevels = (rev: number | null | undefined): Readonly<Record<MoonRaceLevel, MoonRaceCfg>> => ((rev ?? 0) >= MOON_REV_TALL ? MOON_TALL_LEVELS : MOON_RACE_LEVELS);
/** The clock of a race on a stamp, in ticks. */
export const moonRaceTicks = (rev: number | null | undefined): number => ((rev ?? 0) >= MOON_REV_TALL ? MOON_TALL_TICKS : NINJA_RUN_TICKS);
export function moonRaceLevelOf(level: unknown): MoonRaceLevel {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}

/* ------------------------------------------------------------------ tower */

interface Rng {
  s: number;
}
const below = (r: Rng, n: number): number => {
  const b = rngBelow(r.s, n);
  r.s = b.state;
  return b.value;
};
/** px a leap wall to wall climbs from a crouch of `c` (no double jump); the same for either body. */
export function moonRaceRise(c: number, rev: number = MOON_REV_RACE): number {
  const M = moonRules(rev);
  const { vy, ticks } = launchOf(c, NINJA_BODY.gap, NINJA_BODY, M);
  return (ticks * vy - (M.gravity * ticks * (ticks + 1)) / 2) >> 8;
}

/** The tower: its stretches in seeded order from the floor to the summit, then the blades and shurikens between. */
export function moonRaceTower(seed: number, level: MoonRaceLevel, rev: number = MOON_REV_RACE): MoonState["tower"] {
  if (rev >= MOON_REV_TALL) return moonTallTower(seed, level);
  const cfg = MOON_RACE_LEVELS[level];
  const body = ninjaBodyFor(rev);
  const START = body.start >> 8;
  const r: Rng = { s: rngStep((seed ^ cfg.salt) >>> 0) };
  const patches: NinjaPatch[] = [];
  const ledges: MoonLedge[] = [];
  const sky: MoonSky[] = [];
  const top = START + cfg.summit;
  const weights = cfg.mix.reduce((a, b) => a + b, 0);
  let y = START + 330 + below(r, 80);
  let last = -1;
  while (y < top - 620) {
    let pick = below(r, weights);
    let kind = 0;
    while (pick >= cfg.mix[kind]!) pick -= cfg.mix[kind++]!;
    // Never the same twice running, so every surface is met early.
    if (kind === last) kind = (kind + 1) % cfg.mix.length;
    last = kind;
    const wall = below(r, 2);
    if (kind === 1 || kind === 2) {
      // Ice or moss on one wall, and as often on the other a little higher.
      const surf = kind === 1 ? SURF_ICE : SURF_MOSS;
      const len = 130 + below(r, 120);
      patches.push({ wall, kind: surf, lo: y, hi: y + len });
      const at = y + 60 + below(r, 100);
      const other = 120 + below(r, 120);
      if (below(r, 1000) < (level === "easy" ? 300 : 650)) patches.push({ wall: 1 - wall, kind: level === "expert" && below(r, 2) === 0 ? SURF_ICE + SURF_MOSS - surf : surf, lo: at, hi: at + other });
      y = Math.max(y + len, at + other) + 80 + below(r, 90);
    } else if (kind === 3) {
      const len = 190 + below(r, 130);
      patches.push({ wall, kind: SURF_VINE, lo: y, hi: y + len });
      y += len + 90 + below(r, 90);
    } else if (kind === 4) {
      ledges.push({ x: NINJA_WORLD_W / 2, lo: y + 60, hi: y + 60 + 84 });
      y += 260 + below(r, 80);
    } else if (kind === 5) {
      let at = y + 90;
      for (let i = 0; i < cfg.chain; i++) {
        sky.push({ x: NINJA_WORLD_W / 2 - 30 + below(r, 61), y0: at, t0: 0, bob: MR.bob, period: MR.bobPeriod, phase: below(r, MR.bobPeriod) });
        at += 330 + below(r, 90);
      }
      y = at + 60;
    } else y += 240 + below(r, 160);
  }
  patches.sort((a, b) => a.lo - b.lo || a.wall - b.wall);
  const vine = (wall: number, at: number) => patches.some((p) => p.kind === SURF_VINE && p.wall === wall && at > p.lo - 60 && at < p.hi + 70);
  // Past Easy, the first blade stands where a quick leap off the floor would land, so the very first tap is a choice.
  const katanas: NinjaKatana[] = [];
  let wall = 1;
  let at = START + moonRaceRise(0) + below(r, 12) + (level === "easy" ? 260 : 0);
  while (at < top - 240) {
    if (vine(wall, at)) wall = 1 - wall;
    if (!vine(wall, at) && !ledges.some((l) => at > l.lo - 50 && at < l.hi + 50)) katanas.push({ wall, y: at });
    at += cfg.blade[0] + below(r, cfg.blade[1]);
    if (below(r, 1000) < 620) wall = 1 - wall;
  }
  const shurikens: NinjaShuriken[] = [];
  // A wider body fills more of a shuriken's way across: they stand as much further apart, so as many are in his way on a climb.
  const stretch = 420 + 18 * (body.hw - NINJA_BODY.hw);
  for (let lane = START + 620; lane < top - 300; lane += stretch)
    for (const chance of cfg.shuriken) {
      if (below(r, 1000) >= chance) continue;
      const y0 = lane + below(r, 300);
      const dy = below(r, 121) - 60;
      const lo = Math.min(y0, y0 + dy) - 60;
      const hi = Math.max(y0, y0 + dy) + 60;
      const period = cfg.pace + below(r, 30);
      const phase = below(r, 2 * period);
      if (ledges.some((l) => hi > l.lo - 30 && lo < l.hi + 30) || sky.some((l) => hi > l.y0 - 60 && lo < l.y0 + 60)) continue;
      if (shurikens.some((q) => Math.abs(q.y0 - y0) < 110)) continue;
      shurikens.push({ y0, dy, period, phase });
    }
  shurikens.sort((a, b) => Math.min(a.y0, a.y0 + a.dy) - Math.min(b.y0, b.y0 + b.dy));
  return { katanas, shurikens, patches, coins: [], lanterns: [], scrolls: [], ledges, sky };
}

/** ricoRev 12's tower: the same stretches with room for the signed sizes, and blades and stars that fill in on the way up. */
function moonTallTower(seed: number, level: MoonRaceLevel): MoonState["tower"] {
  const cfg = MOON_TALL_LEVELS[level];
  const START = MOON_TALL_BODY.start >> 8;
  const r: Rng = { s: rngStep((seed ^ cfg.salt) >>> 0) };
  const patches: NinjaPatch[] = [];
  const ledges: MoonLedge[] = [];
  const sky: MoonSky[] = [];
  const top = START + cfg.summit;
  /** A figure between its value at the floor and at the summit. */
  const up = (at: number, lo: number, hi: number): number => lo + Math.trunc(((hi - lo) * Math.max(0, Math.min(cfg.summit, at - START))) / cfg.summit);
  const weights = cfg.mix.reduce((a, b) => a + b, 0);
  let y = START + 420 + below(r, 100);
  let last = -1;
  while (y < top - 760) {
    let pick = below(r, weights);
    let kind = 0;
    while (pick >= cfg.mix[kind]!) pick -= cfg.mix[kind++]!;
    if (kind === last) kind = (kind + 1) % cfg.mix.length;
    last = kind;
    const wall = below(r, 2);
    if (kind === 1 || kind === 2) {
      const surf = kind === 1 ? SURF_ICE : SURF_MOSS;
      const len = 160 + below(r, 140);
      patches.push({ wall, kind: surf, lo: y, hi: y + len });
      const at = y + 70 + below(r, 120);
      const other = 150 + below(r, 140);
      if (below(r, 1000) < (level === "easy" ? 300 : 650)) patches.push({ wall: 1 - wall, kind: level === "expert" && below(r, 2) === 0 ? SURF_ICE + SURF_MOSS - surf : surf, lo: at, hi: at + other });
      y = Math.max(y + len, at + other) + 100 + below(r, 110);
    } else if (kind === 3) {
      const len = 230 + below(r, 150);
      patches.push({ wall, kind: SURF_VINE, lo: y, hi: y + len });
      y += len + 110 + below(r, 110);
    } else if (kind === 4) {
      ledges.push({ x: NINJA_WORLD_W / 2, lo: y + 70, hi: y + 70 + 94 });
      y += 320 + below(r, 100);
    } else if (kind === 5) {
      let at = y + 110;
      for (let i = 0; i < cfg.chain; i++) {
        sky.push({ x: NINJA_WORLD_W / 2 - 30 + below(r, 61), y0: at, t0: 0, bob: MR.bob, period: MR.bobPeriod, phase: below(r, MR.bobPeriod) });
        at += 400 + below(r, 110);
      }
      y = at + 70;
    } else y += 300 + below(r, 200);
  }
  patches.sort((a, b) => a.lo - b.lo || a.wall - b.wall);
  const vine = (wall: number, at: number) => patches.some((p) => p.kind === SURF_VINE && p.wall === wall && at > p.lo - 70 && at < p.hi + 90);
  const katanas: NinjaKatana[] = [];
  let wall = 1;
  // Past Easy, the first blade stands where a quick leap off the floor would land, so the very first tap is a choice.
  let at = START + moonRaceRise(0, MOON_REV_TALL) + below(r, 12) + (level === "easy" ? 320 : 0);
  const [blade, bladeTop] = [cfg.blade, cfg.bladeTop ?? cfg.blade];
  while (at < top - 300) {
    if (vine(wall, at)) wall = 1 - wall;
    if (!vine(wall, at) && !ledges.some((l) => at > l.lo - 70 && at < l.hi + 70)) katanas.push({ wall, y: at });
    at += up(at, blade[0], bladeTop[0]) + below(r, up(at, blade[1], bladeTop[1]));
    if (below(r, 1000) < 620) wall = 1 - wall;
  }
  const shurikens: NinjaShuriken[] = [];
  const starTop = cfg.shurikenTop ?? cfg.shuriken;
  for (let lane = START + 900; lane < top - 400; lane += 700)
    for (let k = 0; k < 2; k++) {
      if (below(r, 1000) >= up(lane, cfg.shuriken[k]!, starTop[k]!)) continue;
      const y0 = lane + below(r, 360);
      const dy = below(r, 121) - 60;
      const lo = Math.min(y0, y0 + dy) - 80;
      const hi = Math.max(y0, y0 + dy) + 80;
      const period = cfg.pace + below(r, 30);
      const phase = below(r, 2 * period);
      if (ledges.some((l) => hi > l.lo - 30 && lo < l.hi + 30) || sky.some((l) => hi > l.y0 - 80 && lo < l.y0 + 80)) continue;
      if (shurikens.some((q) => Math.abs(q.y0 - y0) < 160)) continue;
      shurikens.push({ y0, dy, period, phase });
    }
  shurikens.sort((a, b) => Math.min(a.y0, a.y0 + a.dy) - Math.min(b.y0, b.y0 + b.dy));
  return { katanas, shurikens, patches, coins: [], lanterns: [], scrolls: [], ledges, sky };
}

/* ------------------------------------------------------------------ state */

export type MoonRaceState = MoonState & { race: MoonRaceFields };

const TOWERS = new Map<string, MoonState["tower"]>();
export function moonRaceInit(seed: number, level: MoonRaceLevel, rev: number = MOON_REV_RACE): MoonRaceState {
  const key = `${seed}:${level}:${rev}`;
  let tower = TOWERS.get(key);
  if (!tower) {
    tower = moonRaceTower(seed, level, rev);
    if (TOWERS.size > 8) TOWERS.clear();
    TOWERS.set(key, tower);
  }
  const b = ninjaBodyFor(rev);
  return {
    tick: 0, rev, std: 1, tower, wall: 0, mode: MODE_CLING, x: b.clingX[0], y: b.start, vy: 0,
    prog: 0, fromX: b.clingX[0], hang: 0, dj: 0, stun: 0, knockTo: b.start, safe: 0, best: b.start,
    gotCoins: [], gotLanterns: [], gotScrolls: [], coins: 0, lanterns: 0, scrolls: 0, hits: 0, leaps: 0, djs: 0, acted: 0, ended: 0,
    hitTick: -999, pickTick: -999, landTick: -999,
    ledge: -1, toX: b.clingX[0], ft: moonRules(rev).quickTicks, slid: 0, streak: 0, flow: 0, bestStreak: 0,
    ride: 0, rideIdx: -1, rides: 0, gotSky: tower.sky.map(() => 0), flowTick: -999, grabTick: -999,
    ...(level === "normal" ? {} : { lvl: level as MoonLevel }),
    race: { crouch: 0, back: tower.sky.map(() => 0), top: b.start + moonRaceLevels(rev)[level].summit * 256 },
  };
}

export const moonRaceCfg = (s: Pick<MoonState, "lvl"> & { rev?: number }): MoonRaceCfg => moonRaceLevels(s.rev)[s.lvl ?? "normal"];

/** Ticks a hit stuns him. */
export const moonRaceStun = (s: Pick<MoonState, "lvl"> & { rev?: number }): number => moonRaceCfg(s).stun ?? MR.stun;

/** A leap's upward speed and sideways ticks from a crouch over `dist` px. */
function launchOf(crouch: number, dist: number, b: NinjaBody, MR: MoonRules): { vy: number; ticks: number } {
  const full = MR.quickTicks + Math.trunc(((MR.fullTicks - MR.quickTicks) * crouch) / MR.full);
  return { vy: MR.quickVy + Math.trunc(((MR.fullVy - MR.quickVy) * crouch) / MR.full), ticks: Math.max(8, Math.trunc((full * Math.abs(dist) + (b.gap >> 1)) / b.gap)) };
}

/** The body by crouch: the head comes down by up to MR.duck px, the feet stay (the box's centre is `lower` px down). */
const crouched = (b: NinjaBody, duck: number = MR.duck): readonly { body: NinjaBody; lower: number }[] => Array.from({ length: duck / 2 + 1 }, (_, i) => ({ body: { ...b, hh: b.hh - i }, lower: i }));
const RACE_BODIES = crouched(NINJA_BODY), HERO_BODIES = crouched(MOON_HERO_BODY), TALL_BODIES = crouched(MOON_TALL_BODY, MR_TALL.duck);
export function moonRaceBody(s: Pick<MoonState, "mode"> & { rev?: number; race?: MoonRaceFields }): { body: NinjaBody; lower: number } {
  const BODIES = (s.rev ?? 0) >= MOON_REV_TALL ? TALL_BODIES : (s.rev ?? 0) >= MOON_REV_HERO ? HERO_BODIES : RACE_BODIES;
  return BODIES[s.mode === MODE_CLING && s.race ? Math.trunc((s.race.crouch * (BODIES.length - 1)) / MR.full) : 0]!;
}

/** The surface held: a wall's, or stone on a ledge. */
export function moonRaceSurface(s: Pick<MoonState, "ledge" | "tower" | "wall" | "y">): number {
  return s.ledge >= 0 ? SURF_STONE : ninjaSurface(s.tower.patches, s.wall, s.y >> 8);
}

function takeOff(s: MoonRaceState, toWall: number, crouch: number): void {
  const b = ninjaBodyFor(s.rev);
  const toX = b.clingX[toWall]!;
  const l = launchOf(crouch, toX - s.x, b, moonRules(s.rev));
  s.mode = MODE_FLIGHT;
  s.fromX = s.x;
  s.wall = toWall;
  s.toX = toX;
  s.ft = l.ticks;
  s.prog = 0;
  s.hang = 0;
  s.dj = 0;
  s.vy = l.vy;
  s.ledge = -1;
  s.ride = 0;
  s.leaps += 1;
  s.race = (s.rev ?? 0) >= MOON_REV_TALL ? { ...s.race, crouch: 0, from: crouch } : { ...s.race, crouch: 0 };
}
function landed(s: MoonRaceState): void {
  s.mode = MODE_CLING;
  s.vy = 0;
  s.landTick = s.tick;
  s.slid = 0;
  s.race = { ...s.race, crouch: 0 };
}

/** Does this input leap (or, in the air, double jump) now? A press leaps at once; on a vine a short press leaps as it is let go. */
function taps(s: MoonRaceState, input: ArcadeInputEvent | null): boolean {
  if (!input || input.k !== NINJA_INPUT_TAP || (input.b !== 1 && input.b !== -1)) return false;
  const onVine = s.mode === MODE_CLING && moonRaceSurface(s) === SURF_VINE;
  if (input.b === 1) {
    s.pressTick = onVine ? s.tick : -s.tick;
    return !onVine;
  }
  const leap = onVine && (s.pressTick ?? 0) > 0 && s.tick - s.pressTick! <= MR.tapTicks;
  s.pressTick = 0;
  return leap;
}

function fly(s: MoonRaceState): void {
  const b = ninjaBodyFor(s.rev);
  const M = moonRules(s.rev);
  const size = moonSizesOf(s.rev);
  s.vy -= M.gravity;
  s.y = Math.max(b.start, s.y + s.vy);
  if (s.hang > 0) s.hang -= 1;
  else s.prog += 1;
  const prevX = s.x;
  s.x = s.fromX + Math.trunc(((s.toX - s.fromX) * s.prog) / s.ft);
  const ypx = s.y >> 8;
  for (let i = 0; i < s.tower.sky.length; i++) {
    if (s.gotSky[i]) continue;
    const p = moonSkyAt(s.tower.sky[i]!, s.tick)!;
    if (Math.abs(p.y - ypx) > 64 || ninjaBoxD2(s.x, ypx, p.x, p.y, b) >= size.sky * size.sky) continue;
    s.gotSky = s.gotSky.map((g, j) => (j === i ? 1 : g));
    s.race = { ...s.race, back: s.race.back.map((t, j) => (j === i ? s.tick + MR.ride + MR.lanternAway : t)) };
    s.rides += 1;
    s.mode = MODE_RIDE;
    s.ride = MR.ride;
    s.rideIdx = i;
    s.vy = 0;
    s.hang = 0;
    s.dj = 0;
    s.grabTick = s.tick;
    return;
  }
  if (s.x !== prevX) {
    const right = s.toX > s.fromX;
    for (let i = 0; i < s.tower.ledges.length; i++) {
      const l = s.tower.ledges[i]!;
      if (l.lo > ypx + b.hh) break;
      if (ypx + b.hh <= l.lo + 2 || ypx - b.hh >= l.hi - 2) continue;
      const face = moonLedgeX(l, right ? 0 : 1, b, size.ledge);
      if (right ? prevX < face && s.x >= face : prevX > face && s.x <= face) {
        s.x = face;
        s.ledge = i;
        landed(s);
        return;
      }
    }
  }
  if (s.prog >= s.ft) {
    s.x = s.toX;
    landed(s);
  }
}

function cling(s: MoonRaceState): void {
  const surf = moonRaceSurface(s);
  const M = moonRules(s.rev);
  if (surf === SURF_VINE) {
    // A vine holds him where he is; holding climbs it.
    const vine = s.tower.patches.find((p) => p.wall === s.wall && p.lo <= s.y >> 8 && p.hi >= s.y >> 8)!;
    if (s.pressTick) s.y = Math.min(vine.hi * 256, s.y + M.climb);
    if (s.race.crouch) s.race = { ...s.race, crouch: 0 };
    return;
  }
  const rest = s.ledge >= 0;
  const before = s.y;
  if (!rest) s.y = Math.max(ninjaBodyFor(s.rev).start, s.y - M.slide[surf]!);
  s.slid += before - s.y;
  // (A crouch deeper than this surface allows, brought down from another, is kept.)
  const crouch = Math.max(s.race.crouch, Math.min(M.most[surf]!, s.race.crouch + (rest ? M.ledgeCrouch : M.crouch[surf]!)));
  if (crouch !== s.race.crouch) s.race = { ...s.race, crouch };
}

function hazard(s: MoonRaceState): boolean {
  const { body, lower } = moonRaceBody(s);
  const ypx = (s.y >> 8) - lower;
  const size = moonSizesOf(s.rev);
  for (const k of s.tower.katanas) {
    if (k.y < ypx - 70) continue;
    if (k.y > ypx + 70) break;
    if (katanaTouches(k, s.x, ypx, 0, body, size.blade, size.bladeHalf)) return true;
  }
  for (const sh of s.tower.shurikens) {
    if (Math.min(sh.y0, sh.y0 + sh.dy) > ypx + 70) break;
    if (shurikenTouches(sh, s.tick, s.x, ypx, 0, body, size.star)) return true;
  }
  return false;
}

export function moonRaceStep(state: MoonRaceState, input: ArcadeInputEvent | null): MoonRaceState {
  if (state.ended) return state;
  const s: MoonRaceState = { ...state, tick: state.tick + 1 };
  let tapped = taps(s, input);
  if (flips(s) && s.early) {
    // An early tap leaps as he lands (never off a vine, which a held press climbs).
    if (s.tick - s.early > MR_FLIP.early) s.early = 0;
    else if (s.mode === MODE_CLING) {
      if (moonRaceSurface(s) !== SURF_VINE) tapped = true;
      s.early = 0;
    }
  }
  if (input && input.k === NINJA_INPUT_TAP && input.b === 1) s.acted = 1;
  if (s.race.back.some((t, i) => t > 0 && t <= s.tick && s.gotSky[i])) {
    const back = s.race.back;
    s.gotSky = s.gotSky.map((g, i) => (g && back[i]! <= s.tick ? 0 : g));
    s.race = { ...s.race, back: back.map((t) => (t <= s.tick ? 0 : t)) };
  }
  if (s.mode === MODE_STUN) {
    if (tapped && flips(s)) s.early = s.tick;
    s.stun -= 1;
    if (s.y > s.knockTo) s.y = Math.max(s.knockTo, s.y - Math.trunc((moonRaceCfg(s).knock * 256) / NINJA_FALL_TICKS));
    if (s.stun <= 0) landed(s);
  } else {
    if (tapped) {
      if (s.mode === MODE_RIDE) takeOff(s, input!.a < 0 ? 0 : input!.a > 0 ? 1 : s.wall, MR.full);
      else if (s.mode === MODE_CLING) takeOff(s, 1 - s.wall, s.race.crouch);
      else if (flips(s) && (s.dj !== 0 || (s.hang === 0 && s.ft - s.prog <= MR_FLIP.close))) s.early = s.tick;
      else if (flips(s)) {
        s.dj = 1;
        const f = flipOf(s);
        s.vy = Math.max(f.vy, s.vy + f.kick);
        s.hang = MR_FLIP.hang;
        s.djs += 1;
        s.flipTick = s.tick;
        s.flipLen = Math.min(MR_FLIP.turn, MR_FLIP.hang + s.ft - s.prog);
      } else if (s.dj === 0) {
        s.dj = 1;
        s.vy = Math.max(s.vy, MR.doubleVy);
        s.hang = MR.doubleHang;
        s.djs += 1;
      }
    }
    if (s.mode === MODE_RIDE) {
      s.y += moonRules(s.rev).rideVy;
      s.ride -= 1;
      if (s.ride <= 0) {
        // The lantern lets go: a drop towards the wall he was heading for.
        const leaps = s.leaps;
        takeOff(s, s.wall, 0);
        s.leaps = leaps;
        s.vy = 0;
      }
    } else if (s.mode === MODE_FLIGHT) fly(s);
    else cling(s);
  }
  if (s.y > s.best) s.best = Math.min(s.y, s.race.top);
  if (s.mode !== MODE_STUN && s.y >= s.race.top) {
    s.ended = 2;
    return s;
  }
  if (s.safe > 0) s.safe -= 1;
  else if (s.mode !== MODE_STUN && s.mode !== MODE_RIDE && hazard(s)) {
    s.wall = s.x * 2 < NINJA_WORLD_W ? 0 : 1;
    s.mode = MODE_STUN;
    s.x = ninjaBodyFor(s.rev).clingX[s.wall]!;
    s.vy = 0;
    s.hang = 0;
    s.dj = 0;
    s.ledge = -1;
    s.stun = moonRaceStun(s);
    s.safe = s.stun + MR.safe;
    s.knockTo = Math.max(ninjaBodyFor(s.rev).start, s.y - moonRaceCfg(s).knock * 256);
    s.hits += 1;
    s.hitTick = s.tick;
    s.race = { ...s.race, crouch: 0 };
  }
  if (s.tick >= moonRaceTicks(s.rev)) s.ended = 1;
  return s;
}

/* ------------------------------------------------------------------ score */

export const MOON_RACE_STD_SPEC: StdSpec = {
  field: "ricoRev",
  rev: MOON_REV_RACE,
  parts: [
    { key: "core", label: "Climb", max: MR.finish, how: "the share of the tower climbed at your highest point, all of it only at the summit" },
    { key: "pace", label: "Speed", max: MR.speed, how: "for a finish, more the sooner you reach the summit" },
  ],
};
/** ricoRev 10: the same parts under its own stamp. */
export const MOON_HERO_STD_SPEC: StdSpec = { ...MOON_RACE_STD_SPEC, rev: MOON_REV_HERO };
/** ricoRev 11: the same parts again. */
export const MOON_FLIP_STD_SPEC: StdSpec = { ...MOON_RACE_STD_SPEC, rev: MOON_REV_FLIP };
/** ricoRev 12: the same parts, on a 90 second clock. */
export const MOON_TALL_STD_SPEC: StdSpec = { ...MOON_RACE_STD_SPEC, rev: MOON_REV_TALL };
/** The race's core for the live bands: none of the tower to all of it. */
export const MOON_RACE_CURVE = bandCurve([0, 1], [0, MR.finish]);

type Climbed = Pick<MoonState, "best"> & { rev?: number };
export const moonRaceClimbedPx = (s: Climbed): number => Math.max(0, (s.best - ninjaBodyFor(s.rev ?? MOON_REV_RACE).start) >> 8);
export const moonRaceMetres = (s: Climbed): number => Math.trunc(moonRaceClimbedPx(s) / NINJA_PX_PER_M);
export const moonRaceSummitM = (s: Pick<MoonState, "lvl"> & { rev?: number }): number => Math.trunc(moonRaceCfg(s).summit / NINJA_PX_PER_M);
export const moonRaceWon = (s: Pick<MoonState, "ended">): boolean => s.ended === 2;
/** The share of the tower climbed, in `of` parts (the race strip's progress). */
export const moonRaceShare = (s: Climbed & Pick<MoonState, "lvl">, of: number): number => Math.trunc((of * moonRaceClimbedPx(s)) / moonRaceCfg(s).summit);

const secs = (t: number) => (Math.trunc((t * 10) / 60) / 10).toFixed(1);
export function moonRaceStdParts(s: MoonRaceState): StdPart[] {
  const cfg = moonRaceCfg(s);
  const won = moonRaceWon(s);
  return [
    stdPart(MOON_RACE_STD_SPEC, "core", stdLine(MR.finish, won ? cfg.summit : Math.min(moonRaceClimbedPx(s), cfg.summit - 1), cfg.summit), won ? "the summit" : `${moonRaceMetres(s)} of ${moonRaceSummitM(s)} m`),
    stdPart(MOON_RACE_STD_SPEC, "pace", won ? stdSpeedInt(MR.speed, s.tick, cfg.target, moonRaceTicks(s.rev)) : 0, won ? `${secs(s.tick)} s, target ${secs(cfg.target)} s` : "no finish"),
  ];
}
export const moonRaceScore = (s: MoonRaceState): number => stdScore(moonRaceStdParts(s), s.acted > 0);

/* ------------------------------------------------------------------- game */

function game(level: MoonRaceLevel, rev: number = MOON_REV_RACE): ArcadeGame<MoonRaceState, ArcadeInputEvent | null> {
  return {
    key: "ricochet",
    init: (seed) => moonRaceInit(seed, level, rev),
    step: moonRaceStep,
    isOver: (s) => s.ended > 0,
    score: moonRaceScore,
    draw: () => {},
    runTicks: moonRaceTicks(rev),
    inputRanges: [{ ...inputRange(NINJA_INPUT_TAP, [-1, 1], [-1, 1]), requireEdge: true }],
  };
}
export const moonRaceGames: Readonly<Record<MoonRaceLevel, ArcadeGame<MoonRaceState, ArcadeInputEvent | null>>> = { easy: game("easy"), normal: game("normal"), hard: game("hard"), expert: game("expert") };
/** Every ninja climb's game by stamp: the race, or the older stamps' (ninjaGameFor). */
export const moonAnyGameFor = (rev: number | null | undefined, level?: unknown) => (isMoonRace(rev) ? (moonRaceGameFor(level, rev) as unknown as ReturnType<typeof ninjaGameFor>) : ninjaGameFor(rev, level));
/** ricoRev 10's (the bigger Captain). */
export const moonHeroGames: typeof moonRaceGames = { easy: game("easy", MOON_REV_HERO), normal: game("normal", MOON_REV_HERO), hard: game("hard", MOON_REV_HERO), expert: game("expert", MOON_REV_HERO) };
/** ricoRev 11's (the second jump that flips). */
export const moonFlipGames: typeof moonRaceGames = { easy: game("easy", MOON_REV_FLIP), normal: game("normal", MOON_REV_FLIP), hard: game("hard", MOON_REV_FLIP), expert: game("expert", MOON_REV_FLIP) };
/** ricoRev 12's (the signed sizes and the 90 second climb). */
export const moonTallGames: typeof moonRaceGames = { easy: game("easy", MOON_REV_TALL), normal: game("normal", MOON_REV_TALL), hard: game("hard", MOON_REV_TALL), expert: game("expert", MOON_REV_TALL) };
export const moonRaceGameFor = (level: unknown, rev: number | null | undefined = MOON_REV_RACE): ArcadeGame<MoonRaceState, ArcadeInputEvent | null> => ((rev ?? 0) >= MOON_REV_TALL ? moonTallGames : (rev ?? 0) >= MOON_REV_FLIP ? moonFlipGames : (rev ?? 0) < MOON_REV_HERO ? moonRaceGames : moonHeroGames)[moonRaceLevelOf(level)];
