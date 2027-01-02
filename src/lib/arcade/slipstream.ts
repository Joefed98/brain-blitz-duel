/**
 * Slipstream (Sports, Dec 2026; docs/arcade-standard/slipstream.md): short-track cycling on the arcade engine, born
 * on the arcade scoring standard (`slipstreamRev` 1). The first half: written and proved, unregistered.
 *
 * Three laps of a 250 m track, two lanes wide, against five rivals. Riding in a rival's wheel (close behind in the same
 * lane) saves energy: cruising there recovers it and sprinting there costs a third as much. Sprinting in the open burns
 * it fast. You start at the back of the line; the skill is choosing when to jump: swing out into the outside lane
 * (a slightly longer way round) and sprint past, ideally straight out of a rival's slipstream (a slingshot), with
 * enough left to hold them off at the line.
 *
 * The rivals are scripted riders: their whole race (every speed change, attack, lane move and their final kick) is
 * worked out at init from the seed and the level alone (`slipstreamRivals`), riding round each other but never seeing
 * the player. Every player in a room meets the same five rivals doing exactly the same things. You can't ride through
 * a rival in your lane: you sit on their wheel at their speed until you swing out. Live racing (other players' bikes)
 * comes later: it would be drawn from their stored runs, display only.
 *
 * Input (one event a tick, the phone's log): kind 10 (ARCADE_INPUT_BUTTON), `a` = sprint (1 held, 0 not), `b` = the lane
 * wanted (0 inside, 1 outside), sent only on ticks where either changes (the sim holds it in between); and kind 11, a
 * swipe, `a` = 1 left, 2 right, 3 up, 4 down (the second half, from Joe's signed gallery, #725 round 3):
 *  - **Cover the attack:** a sideways swipe moves you to that lane; inside the level's window after a rival attacks
 *    or kicks (`attacks`, scripted from the seed), a swipe to his side with him close ahead puts you ON HIS WHEEL: you
 *    hold his speed in his slipstream (at the slipstream's energy cost) until his attack is over. Otherwise it is only
 *    a lane change.
 *  - **Swoop off the banking:** in a bend a swipe UP climbs the banking (you ride high, above the lanes, a little
 *    slower); a swipe DOWN dives, and its burst comes from how close you are to the bend's exit: PERFECT SWOOP within
 *    the level's perfect reach, a smaller one within its good reach, none outside. A rival passed within 2 s of a
 *    burst is a slingshot, as one passed straight out of their slipstream.
 *  - **Sprint:** press and hold anywhere in the lower half (the phone writes it into kind 10's `a`), as before.
 *
 * Scoring (slipstreamRev 1, the arcade standard; 200 in all): Rivals beaten 100 (20 for each of the 5 you finish
 * ahead of); Slipstream 40 (a straight line of the seconds spent in a rival's slipstream, full at 20 s); Slingshots 30
 * (6 for each rival passed within 2 s of riding in their slipstream, once a rival); Speed 30 (a finished race: full at
 * the fastest rival's time, none 8 s after it). Any run that played scores at
 * least 1; no input scores 0.
 *
 * slipstreamRev 2 (22 Dec 2026, the agreed gameplay decisions; docs/gameplay/games/slipstream.md): the same race and the
 * same scripted rivals, ranked by finish time alone. The race is 150 (up to 149 by distance until the line) and the finish
 * time 50 (all of it for crossing before the fastest rival); beating rivals, drafting and slingshots score nothing. Hard
 * and Expert start with Normal's energy (SLIPSTREAM_V2_TRIAL).
 *
 * slipstreamRev 4 (2 Jan 2027, the difficulty pass): five laps on a 90 s clock, against rivals spread from slow to fast who
 * quicken every lap; the dive on a bend's exit is worth far more and gives energy back. SLIPSTREAM_LEVELS_V4 has the numbers.
 *
 * Integer maths only: distances in 1/256 m, speeds in 1/256 m a tick, no floats, no wall clock, the engine's PRNG for
 * the deal. `step` is pure; the rivals' race is a cached pure function of (seed, level).
 */
import type { Level } from "@/lib/levels/levels";
import { ARCADE_INPUT_BUTTON, clampInt, inputRange, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdEach, stdLine, stdPart, stdScore, stdSpeedInt, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";

/** slipstreamRev 1: the stamp every round dealt before 22 Dec 2026 carries. */
export const SLIPSTREAM_REV = 1;
/** slipstreamRev 2 (22 Dec 2026, the agreed gameplay decisions): ranked by finish time; Normal's energy on Hard and Expert. */
export const SLIPSTREAM_REV_2 = 2;
export const SLIPSTREAM_REV_3 = 3;
/** slipstreamRev 4 (2 Jan 2027, the difficulty pass): the race rule. A longer race on a 90 s clock that quickens lap by lap. */
export const SLIPSTREAM_REV_4 = 4;
export const SLIPSTREAM_REV_DEALT = SLIPSTREAM_REV_4;

/* ================================ Race ================================ */

/** 1 m in sim units. */
export const SS_M = 256;
export const SS_LAP_M = 250;
export const SS_LAPS = 3;
/** The race: 750 m. */
export const SS_DIST = SS_LAP_M * SS_LAPS * SS_M;
/** 75 s. */
export const SS_RUN_TICKS = 75 * 60;
export const SS_RIVALS = 5;
/** The start: the rivals in a line ahead of you, 2 m apart, all in the inside lane. */
export const SS_START_GAP = 2 * SS_M;
/** The rolling start's speed. */
export const SS_START_V = 40;
/** The closest you can sit behind a rider in your lane (a wheel's gap): 0.4 m. */
export const SS_WHEEL = 100;
/** A lane change moves this far across (0 inside … 256 outside) a tick. */
export const SS_LAT_STEP = 16;
/** A slingshot: a pass made within this many ticks of riding in that rival's slipstream. */
export const SS_SLING_TICKS = 120;
/** Energy: 0 … 1000. */
export const SS_E_MAX = 1000;

export const SS_INPUT_RIDE = ARCADE_INPUT_BUTTON;
/** Kind 11: a swipe, `a` one of the four below. */
export const SS_INPUT_SWIPE = 11;
export const SS_SWIPE_LEFT = 1;
export const SS_SWIPE_RIGHT = 2;
export const SS_SWIPE_UP = 3;
export const SS_SWIPE_DOWN = 4;

/** The lap (1/256 m) and its pieces on the inside lane's line: a straight, a bend, a straight, a bend (slipstreamView.ts). */
export const SS_LAP = SS_LAP_M * SS_M;
export const SS_STRAIGHT = 12698;
export const SS_BEND = 19302;
/** The first bend's exit (the second's is the start line, 0). */
export const SS_EXIT_1 = SS_STRAIGHT + SS_BEND;
/** Climbing or diving moves you this far up or down the banking (0 … 256) a tick. */
export const SS_HEIGHT_STEP = 8;

/** Where `pos` is round the lap (1/256 m from the start line). */
export function slipstreamLapPos(pos: number): number {
  return ((pos % SS_LAP) + SS_LAP) % SS_LAP;
}

/** Whether `pos` is in a bend (where a climb is allowed). */
export function slipstreamInBend(pos: number): boolean {
  const m = slipstreamLapPos(pos);
  return (m >= SS_STRAIGHT && m < SS_EXIT_1) || m >= SS_EXIT_1 + SS_STRAIGHT;
}

/** How far `pos` is from the nearest bend exit (1/256 m, either side): the dive's timing. */
export function slipstreamExitGap(pos: number): number {
  const m = slipstreamLapPos(pos);
  return Math.min(Math.abs(m - SS_EXIT_1), m, SS_LAP - m);
}

/* ================================ Levels ================================ */

/** A level's riders, as plain data (Joe tunes these himself). Speeds in 1/256 m a tick (60 = 14 m/s). */
export interface SlipstreamLevel {
  /** Your speeds: cruising and sprinting, and how much faster you can follow a wheel in its slipstream. */
  cruise: number;
  sprint: number;
  draftBonus: number;
  /** The slipstream reaches this far behind a rider (1/256 m). */
  draftGap: number;
  /** The outside lane's share of your speed along the track, of 256 (it's a longer way round). */
  outer: number;
  /** Energy at the start; spent a tick sprinting in the open and in a slipstream; recovered a tick cruising in one. */
  eStart: number;
  sprintCost: number;
  draftCost: number;
  regen: number;
  /** The rivals: their cruising speeds [least, most] and each rival's strength offset [least, most]. */
  rCruise: readonly [number, number];
  rStrength: readonly [number, number];
  /** A cruising stretch's length in ticks [least, most], and the chance (of 16) it is an attack in the outside lane. */
  rSeg: readonly [number, number];
  rAttack16: number;
  rAttackV: number;
  /** The final kick: its speed [least, most] and how far out it starts, m [least, most]. */
  rKick: readonly [number, number];
  rKickM: readonly [number, number];
  /** The swoop: the speed lost a tick riding high; a dive this close to a bend's exit (1/256 m) is perfect, this close
   * good; a perfect burst adds `swoopV` to your speed for `swoopTicks` (a good one for half as long). */
  highCost: number;
  swoopPerfect: number;
  swoopGood: number;
  swoopTicks: number;
  swoopV: number;
  /** The cover: the window after a rival's attack or kick (ticks) and how close ahead he must be (1/256 m). */
  coverTicks: number;
  coverReach: number;
  /** slipstreamRev 4: laps to ride, the clock (ticks) and what each lap adds to the rivals' cruising and attacking speeds.
   * Absent: three laps, 75 s and nothing. */
  laps?: number;
  run?: number;
  lapUp?: readonly number[];
  /** slipstreamRev 4: when the fastest rival may cross the line (ticks, [earliest, latest]); only such races are dealt. */
  winAt?: readonly [number, number];
  /** slipstreamRev 4: five strengths, slowest first, dealt one to each rival on top of `rStrength` (absent: none). */
  rLadder?: readonly number[];
  /** slipstreamRev 4: what a dive from full height adds to `swoopV` (a perfect exit, a good one, anywhere else), and the
   * energy a perfect one gives back. Absent: SS_TOP (slipstreamRev 3's) and none. */
  top?: readonly [number, number, number];
  diveE?: number;
}

const SS_TOP = [12, 8, 4] as const;

/** A level's race: its laps, its length (1/256 m) and its clock (ticks). */
export const slipstreamLaps = (lv: Pick<SlipstreamLevel, "laps">): number => lv.laps ?? SS_LAPS;
export const slipstreamDist = (lv: Pick<SlipstreamLevel, "laps">): number => slipstreamLaps(lv) * SS_LAP;
export const slipstreamRunTicks = (lv: Pick<SlipstreamLevel, "run">): number => lv.run ?? SS_RUN_TICKS;

// 13 Dec 2026 (Joe: winning outright hard but reachable): Normal's final kicks eased from
// rKick [70, 76] / rKickM [150, 250] to [69, 75] / [110, 200] (a little slower and later), measured once
// against the elite bot under the human limits; Easy, Hard and Expert unchanged.
// 18 Dec 2026 (the second half): the swoop's and the cover's numbers added, each level a step tighter.
export const SLIPSTREAM_LEVELS: Readonly<Record<Level, SlipstreamLevel>> = {
  easy: { cruise: 58, sprint: 86, draftBonus: 10, draftGap: 4 * SS_M, outer: 247, eStart: 700, sprintCost: 3, draftCost: 1, regen: 3, rCruise: [54, 59], rStrength: [-3, 1], rSeg: [150, 300], rAttack16: 2, rAttackV: 68, rKick: [66, 72], rKickM: [120, 200], highCost: 2, swoopPerfect: 768, swoopGood: 2048, swoopTicks: 120, swoopV: 12, coverTicks: 75, coverReach: 14 * SS_M },
  normal: { cruise: 58, sprint: 84, draftBonus: 8, draftGap: 4 * SS_M, outer: 247, eStart: 600, sprintCost: 3, draftCost: 1, regen: 2, rCruise: [56, 61], rStrength: [-2, 2], rSeg: [150, 300], rAttack16: 3, rAttackV: 72, rKick: [69, 75], rKickM: [110, 200], highCost: 2, swoopPerfect: 640, swoopGood: 1792, swoopTicks: 105, swoopV: 11, coverTicks: 66, coverReach: 12 * SS_M },
  hard: { cruise: 58, sprint: 84, draftBonus: 7, draftGap: 3 * SS_M + 128, outer: 247, eStart: 500, sprintCost: 3, draftCost: 1, regen: 2, rCruise: [56, 62], rStrength: [-1, 2], rSeg: [130, 260], rAttack16: 4, rAttackV: 73, rKick: [70, 76], rKickM: [160, 260], highCost: 2, swoopPerfect: 512, swoopGood: 1536, swoopTicks: 90, swoopV: 10, coverTicks: 58, coverReach: 10 * SS_M },
  expert: { cruise: 58, sprint: 84, draftBonus: 6, draftGap: 3 * SS_M, outer: 247, eStart: 400, sprintCost: 3, draftCost: 1, regen: 2, rCruise: [57, 62], rStrength: [0, 2], rSeg: [120, 240], rAttack16: 5, rAttackV: 74, rKick: [71, 76], rKickM: [170, 270], highCost: 2, swoopPerfect: 448, swoopGood: 1280, swoopTicks: 80, swoopV: 9, coverTicks: 50, coverReach: 9 * SS_M },
};

/**
 * slipstreamRev 2's Trial values, all in one place for Joe's tuning: each level's energy at the start (slipstreamRev 1's
 * were 700 / 600 / 500 / 400) and how long after the fastest rival the finish time's points last (ticks).
 */
export const SLIPSTREAM_V2_TRIAL = {
  eStart: { easy: 700, normal: 600, hard: 600, expert: 600 } as Readonly<Record<Level, number>>,
  timeZeroAfter: 8 * 60,
} as const;

const SLIPSTREAM_LEVELS_V2: Readonly<Record<Level, SlipstreamLevel>> = {
  easy: { ...SLIPSTREAM_LEVELS.easy, eStart: SLIPSTREAM_V2_TRIAL.eStart.easy },
  normal: { ...SLIPSTREAM_LEVELS.normal, eStart: SLIPSTREAM_V2_TRIAL.eStart.normal },
  hard: { ...SLIPSTREAM_LEVELS.hard, eStart: SLIPSTREAM_V2_TRIAL.eStart.hard },
  expert: { ...SLIPSTREAM_LEVELS.expert, eStart: SLIPSTREAM_V2_TRIAL.eStart.expert },
};

/**
 * slipstreamRev 4's levels (2 Jan 2027, the difficulty pass): five laps on a 90 s clock. The five rivals are spread from a slow
 * wheel to a fast one (`rLadder`), so sitting in the first one you find is not enough to get home; they ride each lap a
 * little faster than the last. A dive from the top of the banking on a bend's exit gives the big burst and energy back; one
 * outside the window gives next to nothing. Harder levels: a smaller window, less to gain from a wheel, less energy won back.
 */
const V4 = { laps: 5, run: 90 * 60, draftGap: 4 * SS_M, outer: 247, sprintCost: 3, draftCost: 1, rStrength: [0, 0], lapUp: [0, 1, 2, 3, 4], swoopGood: 1536, swoopV: 11, winAt: [4200, 4560] } as const;
export const SLIPSTREAM_LEVELS_V4: Readonly<Record<Level, SlipstreamLevel>> = {
  easy: { ...SLIPSTREAM_LEVELS_V2.easy, ...V4, cruise: 50, draftBonus: 17, regen: 4, sprint: 90, swoopPerfect: 420, swoopTicks: 140, top: [40, -6, -9], diveE: 280, rCruise: [57, 61], rLadder: [-5, -1, 2, 6, 11], rAttackV: 68, rKick: [68, 72] },
  normal: { ...SLIPSTREAM_LEVELS_V2.normal, ...V4, cruise: 48, draftBonus: 14, regen: 5, sprint: 92, swoopPerfect: 330, swoopTicks: 130, top: [48, -4, -7], diveE: 400, rCruise: [55, 59], rLadder: [-6, -2, 2, 7, 12], rAttackV: 70, rKick: [70, 74] },
  hard: { ...SLIPSTREAM_LEVELS_V2.hard, ...V4, cruise: 46, draftBonus: 14, regen: 5, sprint: 94, swoopPerfect: 300, swoopTicks: 140, top: [48, -5, -7], diveE: 420, rCruise: [55, 59], rLadder: [-7, -3, 2, 7, 12], rAttackV: 69, rKick: [69, 73] },
  expert: { ...SLIPSTREAM_LEVELS_V2.expert, ...V4, cruise: 45, draftBonus: 12, regen: 4, sprint: 94, swoopPerfect: 280, swoopTicks: 150, top: [56, -5, -7], diveE: 420, rCruise: [54, 58], rLadder: [-9, -4, 2, 8, 13], rAttackV: 68, rKick: [68, 72] },
};

/** A level's numbers on a revision. */
export function slipstreamLevelRules(level: Level, rev: number): SlipstreamLevel {
  if (rev >= SLIPSTREAM_REV_4) return SLIPSTREAM_LEVELS_V4[level];
  return (rev >= SLIPSTREAM_REV_2 ? SLIPSTREAM_LEVELS_V2 : SLIPSTREAM_LEVELS)[level];
}

/** The level a run was dealt at (absent on a deal = Normal). */
export function slipstreamLevelOf(level?: Level | null): Level {
  return level && level !== "normal" && level in SLIPSTREAM_LEVELS ? level : "normal";
}

/* ================================ The rivals ================================ */

/**
 * The rivals' whole race, tick by tick from 0 to the buzzer: `pos[i * (T + 1) + t]` (1/256 m along the race), `lat`
 * across (0 inside … 256 outside) and `v` their speed; `finish[i]` the tick each crossed the line (0 = never).
 */
export interface SlipstreamRivals {
  pos: Int32Array;
  lat: Int16Array;
  v: Int16Array;
  finish: readonly number[];
  /** The tick the first rival finished, and the speed part's par (the same tick: beat the fastest rival's time). */
  first: number;
  par: number;
  /** Each rival's strength offset (display: the riders' numbers). */
  strength: readonly number[];
  /** Every attack and final kick, in tick order: the rival, the tick it began and the lane it went for (0/1). */
  attacks: readonly SlipstreamAttack[];
  /** The engine PRNG's state after the deal. */
  rng: number;
  /** The race they ride: its length (1/256 m) and its clock (ticks). */
  dist: number;
  run: number;
}

export interface SlipstreamAttack {
  r: number;
  t: number;
  lane: number;
}

function draw(rng: number, lo: number, hi: number): { rng: number; v: number } {
  const r = rngBelow(rng, hi - lo + 1);
  return { rng: r.state, v: lo + r.value };
}

/** Along-track progress of a speed in a lane position. */
export function slipstreamProgress(v: number, lat: number, outer: number): number {
  return lat >= 128 ? (v * outer) >> 8 : v;
}

const rivalCache = new Map<string, SlipstreamRivals>();

/** The five rivals' race from the seed and the level alone (cached; never depends on the player). */
export function slipstreamRivals(seed: number, levelName: Level = "normal", rev: number = SLIPSTREAM_REV): SlipstreamRivals {
  const level = slipstreamLevelOf(levelName);
  const key = `${seed}|${level}|${rev >= SLIPSTREAM_REV_4 ? rev : 0}`;
  const hit = rivalCache.get(key);
  if (hit) return hit;
  const lv = rev >= SLIPSTREAM_REV_4 ? slipstreamLevelRules(level, rev) : SLIPSTREAM_LEVELS[level];
  const dist = slipstreamDist(lv);
  const run = slipstreamRunTicks(lv);
  const T1 = run + 1;
  let rng = (seed ^ 0x51195) | 0;
  const n = SS_RIVALS;
  const strength: number[] = [];
  const kickAt: number[] = [];
  const kickV: number[] = [];
  for (let i = 0; i < n; i++) {
    let d = draw(rng, lv.rStrength[0], lv.rStrength[1]);
    rng = d.rng;
    strength.push(d.v);
    d = draw(rng, lv.rKickM[0], lv.rKickM[1]);
    rng = d.rng;
    kickAt.push(dist - d.v * SS_M);
    d = draw(rng, lv.rKick[0], lv.rKick[1]);
    rng = d.rng;
    kickV.push(d.v);
  }
  if (lv.rLadder) {
    const left = lv.rLadder.slice();
    for (let i = 0; i < n; i++) {
      const d = draw(rng, 0, left.length - 1);
      rng = d.rng;
      strength[i] = strength[i]! + left.splice(d.v, 1)[0]!;
    }
  }
  // Each rival's stretches: until when, the speed and the lane.
  const segs: { until: number; v: number; lane: number }[][] = [];
  for (let i = 0; i < n; i++) {
    const list: { until: number; v: number; lane: number }[] = [];
    let t = 0;
    while (t < run) {
      let d = draw(rng, lv.rSeg[0], lv.rSeg[1]);
      rng = d.rng;
      const len = d.v;
      const a = rngBelow(rng, 16);
      rng = a.state;
      // No attack in the first 4 s: the line settles first.
      const attack = t >= 240 && a.value < lv.rAttack16;
      d = draw(rng, lv.rCruise[0], lv.rCruise[1]);
      rng = d.rng;
      if (attack) {
        const al = Math.min(len, 150);
        list.push({ until: t + al, v: lv.rAttackV + strength[i]!, lane: 1 });
        t += al;
      } else {
        list.push({ until: t + len, v: d.v + strength[i]!, lane: 0 });
        t += len;
      }
    }
    segs.push(list);
  }

  const pos = new Int32Array(n * T1);
  const lat = new Int16Array(n * T1);
  const v = new Int16Array(n * T1);
  const finish = new Array<number>(n).fill(0);
  const attacks: SlipstreamAttack[] = [];
  const cur = { p: [] as number[], l: [] as number[], v: [] as number[], seg: [] as number[], kick: [] as number[], held: [] as number[], over: [] as number[] };
  for (let i = 0; i < n; i++) {
    cur.p.push((i + 1) * SS_START_GAP);
    cur.l.push(0);
    cur.v.push(SS_START_V);
    cur.seg.push(0);
    cur.kick.push(0);
    cur.held.push(0);
    cur.over.push(-1);
    pos[i * T1] = cur.p[i]!;
    v[i * T1] = SS_START_V;
  }
  for (let t = 1; t <= run; t++) {
    // Leaders first, so a follower is held behind where its leader is now.
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => cur.p[b]! - cur.p[a]! || a - b);
    const before = cur.p.slice();
    for (const i of order) {
      const segWas = cur.seg[i]!;
      while (cur.seg[i]! < segs[i]!.length - 1 && t > segs[i]![cur.seg[i]!]!.until) cur.seg[i] = cur.seg[i]! + 1;
      const s = segs[i]![cur.seg[i]!]!;
      // An attack begins (a new stretch in the outside lane, not kicking, still racing).
      if (cur.seg[i] !== segWas && s.lane === 1 && !finish[i] && !cur.kick[i] && cur.p[i]! < kickAt[i]!) attacks.push({ r: i, t, lane: 1 });
      let want = s.v;
      let laneWant = s.lane;
      if (finish[i]) {
        // Over the line: a cool-down roll on the inside.
        want = 40;
        laneWant = 0;
      } else if (cur.kick[i] || cur.p[i]! >= kickAt[i]!) {
        if (!cur.kick[i]) {
          // The kick: out to the outside lane if someone is close ahead on the inside.
          cur.kick[i] = 1 + (order.some((j) => j !== i && cur.l[j]! < 128 && cur.p[j]! > cur.p[i]! && cur.p[j]! - cur.p[i]! < 4 * SS_M) ? 1 : 0);
          attacks.push({ r: i, t, lane: cur.kick[i] === 2 || cur.l[i]! >= 128 ? 1 : 0 });
        }
        want = kickV[i]! + strength[i]!;
        laneWant = cur.kick[i] === 2 ? 1 : cur.l[i]! >= 128 ? 1 : 0;
      } else if (lv.lapUp) want += lv.lapUp[Math.min(lv.lapUp.length - 1, Math.trunc(cur.p[i]! / SS_LAP))]!;
      // Stuck on a slower rider's wheel for 0.75 s: swing out and go round them, back in 2 m clear.
      if (cur.over[i]! >= 0) {
        const o = cur.over[i]!;
        if (finish[o] || cur.p[i]! > cur.p[o]! + 2 * SS_M) cur.over[i] = -1;
        else laneWant = cur.l[o]! >= 128 ? 0 : 1;
      }
      let sp = cur.v[i]!;
      if (sp < want) sp += 1;
      else if (sp > want) sp -= 1;
      let la = cur.l[i]!;
      const lt = laneWant * 256;
      if (la < lt) la = Math.min(lt, la + SS_LAT_STEP);
      else if (la > lt) la = Math.max(lt, la - SS_LAT_STEP);
      let np = cur.p[i]! + slipstreamProgress(sp, la, lv.outer);
      // Held behind a rider ahead in the same lane.
      let heldBy = -1;
      for (const j of order) {
        if (j === i || finish[j] || (cur.l[j]! >= 128) !== (la >= 128)) continue;
        if (before[j]! < before[i]!) continue;
        if (np > cur.p[j]! - SS_WHEEL) {
          np = Math.max(cur.p[i]!, cur.p[j]! - SS_WHEEL);
          sp = Math.min(sp, cur.v[j]!);
          heldBy = j;
        }
      }
      if (heldBy >= 0 && want > cur.v[heldBy]! + 1) cur.held[i] = cur.held[i]! + 1;
      else cur.held[i] = 0;
      if (cur.held[i]! > 45 && cur.over[i]! < 0 && !finish[i]) {
        cur.over[i] = heldBy;
        cur.held[i] = 0;
      }
      cur.p[i] = np;
      cur.l[i] = la;
      cur.v[i] = sp;
      if (!finish[i] && np >= dist) finish[i] = t;
    }
    for (let i = 0; i < n; i++) {
      pos[i * T1 + t] = cur.p[i]!;
      lat[i * T1 + t] = cur.l[i]!;
      v[i * T1 + t] = cur.v[i]!;
    }
  }
  const done = finish.filter((f) => f > 0);
  const first = done.length ? Math.min(...done) : run;
  const out: SlipstreamRivals = { pos, lat, v, finish, first, par: first, strength, attacks, rng, dist, run };
  if (rivalCache.size > 64) rivalCache.delete(rivalCache.keys().next().value!);
  rivalCache.set(key, out);
  return out;
}

export function rivalAt(r: SlipstreamRivals, i: number, t: number): { pos: number; lat: number; v: number } {
  const k = i * (r.run + 1) + clampInt(t, 0, r.run);
  return { pos: r.pos[k]!, lat: r.lat[k]!, v: r.v[k]! };
}

/* ================================ State ================================ */

/**
 * A moment the renderer shows: 1 pass, 2 slingshot, 3 into a slipstream, 4 passed by a rival, 5 finish, 6 out of
 * energy, 7 perfect swoop, 8 swoop, 9 on his wheel (a cover), 10 a dive off the exit's timing (no burst), 11 a climb.
 */
export interface SlipstreamPop {
  t: number;
  k: number;
  /** The rival it concerns (−1 none). */
  r: number;
}

export interface SlipstreamState {
  rev: number;
  level?: Level;
  lv: SlipstreamLevel;
  seed: number;
  rivals: SlipstreamRivals;
  tick: number;
  rng: number;
  /** You: distance, speed, across (0 inside … 256 outside), energy. */
  pos: number;
  v: number;
  lat: number;
  energy: number;
  /** What you're asking for: sprint (0/1) and the lane (0/1). */
  sprint: number;
  lane: number;
  /** The rival whose slipstream you are in (−1 none), the ticks spent in one, and the last tick in each rival's. */
  draft: number;
  draftTicks: number;
  lastDraft: readonly number[];
  /** Rivals passed at least once (bitmask), slingshot rivals (bitmask) and their count, passes in all. */
  passed: number;
  sling: number;
  slings: number;
  passes: number;
  /** The swoop: up wanted (1 after a climb, 0 after a dive), your height on the banking (0 … 256), the burst's ticks
   * left and its speed, the bursts made and the tick of the last one. */
  up: number;
  height: number;
  boost: number;
  boostV: number;
  swoops: number;
  lastSwoop: number;
  /** The rival whose attack you covered and are on the wheel of (−1 none), the covers made and the last covered
   * attack (its index in the rivals' `attacks`, −1 none: each attack is covered once). */
  cover: number;
  covers: number;
  coverK: number;
  /** 0 racing, 1 finished, 2 the clock ran out. */
  ended: number;
  endTick: number;
  /** Rivals beaten (bitmask), set at the end. */
  beaten: number;
  acted: number;
  pops: readonly SlipstreamPop[];
}

export function slipstreamInit(seed: number, levelName?: Level | null, rev: number = SLIPSTREAM_REV): SlipstreamState {
  const level = slipstreamLevelOf(levelName);
  const lv = slipstreamLevelRules(level, rev);
  const rivals = slipstreamRivals(seed, level, rev);
  return {
    rev,
    ...(level === "normal" ? {} : { level }),
    lv,
    seed,
    rivals,
    tick: 0,
    rng: rivals.rng,
    pos: 0,
    v: SS_START_V,
    lat: 0,
    energy: lv.eStart,
    sprint: 0,
    lane: 0,
    draft: -1,
    draftTicks: 0,
    lastDraft: new Array<number>(SS_RIVALS).fill(-1000),
    passed: 0,
    sling: 0,
    slings: 0,
    passes: 0,
    up: 0,
    height: 0,
    boost: 0,
    boostV: 0,
    swoops: 0,
    lastSwoop: -1000,
    cover: -1,
    covers: 0,
    coverK: -1,
    ended: 0,
    endTick: 0,
    beaten: 0,
    acted: 0,
    pops: [],
  };
}

function pushPop(pops: readonly SlipstreamPop[], pop: SlipstreamPop): SlipstreamPop[] {
  const out = pops.length >= 8 ? pops.slice(pops.length - 7) : pops.slice();
  out.push(pop);
  return out;
}

/** The rival whose slipstream a rider at `pos` / `lat` is in at tick `t` (the nearest ahead in the lane), or −1. */
export function slipstreamDraftOf(r: SlipstreamRivals, lv: SlipstreamLevel, pos: number, lat: number, t: number): number {
  let best = -1;
  let bestGap = lv.draftGap + 1;
  for (let i = 0; i < SS_RIVALS; i++) {
    const o = rivalAt(r, i, t);
    if (o.lat >= 128 !== lat >= 128 || o.pos >= r.dist) continue;
    const gap = o.pos - pos;
    if (gap >= 0 && gap <= lv.draftGap && gap < bestGap) {
      best = i;
      bestGap = gap;
    }
  }
  return best;
}

/**
 * The open cover window a swipe to `lane` at `tick` would take: the attack (its index in `attacks`) whose rival is close
 * ahead going for that lane, begun after `after` (the last covered attack's index; each attack is covered once), or −1.
 */
export function slipstreamCoverOf(r: SlipstreamRivals, lv: SlipstreamLevel, pos: number, lane: number, tick: number, after = -1): number {
  let best = -1;
  let bestGap = lv.coverReach + 1;
  const list = r.attacks ?? [];
  for (let k = after + 1; k < list.length; k++) {
    const a = list[k]!;
    if (a.t > tick) break;
    if (tick >= a.t + lv.coverTicks || a.lane !== lane) continue;
    const o = rivalAt(r, a.r, tick);
    const gap = o.pos - pos;
    if (o.pos >= r.dist || gap <= 0 || gap > lv.coverReach || gap >= bestGap) continue;
    best = k;
    bestGap = gap;
  }
  return best;
}

export function slipstreamStep(state: SlipstreamState, input: ArcadeInputEvent | null): SlipstreamState {
  if (state.ended) return state;
  const tick = state.tick + 1;
  const lv = state.lv;
  const R = state.rivals;
  const dist = R.dist;
  let sprint = state.sprint;
  let lane = state.lane;
  let acted = state.acted;
  let up = state.up;
  let boost = state.boost;
  let boostV = state.boostV;
  let swoops = state.swoops;
  let lastSwoop = state.lastSwoop;
  let cover = state.cover;
  let covers = state.covers;
  let coverK = state.coverK;
  let pops: readonly SlipstreamPop[] = state.pops;
  let side = false;
  let dived = 0;
  if (input && input.k === SS_INPUT_RIDE) {
    sprint = input.a ? 1 : 0;
    lane = input.b ? 1 : 0;
    acted = 1;
  } else if (input && input.k === SS_INPUT_SWIPE) {
    acted = 1;
    if (input.a === SS_SWIPE_LEFT || input.a === SS_SWIPE_RIGHT) {
      lane = input.a === SS_SWIPE_RIGHT ? 1 : 0;
      side = true;
    } else if (input.a === SS_SWIPE_UP) {
      // A climb: only in a bend, from the lanes.
      if (up === 0 && state.height === 0 && slipstreamInBend(state.pos)) {
        up = 1;
        pops = pushPop(pops, { t: tick, k: 11, r: -1 });
      }
    } else if (input.a === SS_SWIPE_DOWN && up === 1) {
      // A dive: the burst comes from how close to the bend's exit it is.
      up = 0;
      const gap = slipstreamExitGap(state.pos);
      // At full height the descent always carries speed. Timing the exit
      // extends the burst, and the perfect line earns the strongest kick.
      const summit = state.rev >= SLIPSTREAM_REV_3 && state.height === 256;
      if (summit || gap <= lv.swoopGood) {
        const perfect = gap <= lv.swoopPerfect;
        boost = perfect ? lv.swoopTicks : lv.swoopTicks >> 1;
        boostV = lv.swoopV;
        if (summit) {
          boostV += (lv.top ?? SS_TOP)[perfect ? 0 : gap <= lv.swoopGood ? 1 : 2];
          if (gap > lv.swoopGood) boost = 32;
        }
        swoops += 1;
        if (perfect && summit) dived = lv.diveE ?? 0;
        lastSwoop = tick;
        pops = pushPop(pops, { t: tick, k: perfect ? 7 : 8, r: -1 });
      } else pops = pushPop(pops, { t: tick, k: 10, r: -1 });
    }
  }
  // A swipe to a side (or a lane change): onto an attacker's wheel inside his window, else only a lane change.
  if (side || lane !== state.lane) {
    const k = slipstreamCoverOf(R, lv, state.pos, lane, tick, coverK);
    if (k >= 0) {
      coverK = k;
      cover = R.attacks[k]!.r;
      covers += 1;
      pops = pushPop(pops, { t: tick, k: 9, r: cover });
    } else if (lane !== state.lane) cover = -1;
  }
  let energy = Math.min(SS_E_MAX, state.energy + dived);
  // The cover holds while he is still attacking (faster than your cruise), close, in your lane and you have energy.
  let on: { pos: number; lat: number; v: number } | null = null;
  if (cover >= 0) {
    const o = rivalAt(R, cover, tick - 1);
    if (o.pos >= dist || o.v <= lv.cruise || o.lat >= 128 !== (lane === 1) || o.pos - state.pos > 3 * lv.draftGap || energy === 0) cover = -1;
    else on = o;
  }
  const inDraft = state.draft >= 0;
  const sprinting = sprint === 1 && energy > 0;
  let want = (sprinting ? lv.sprint : lv.cruise) + (inDraft ? lv.draftBonus : 0);
  if (state.height > 0) want -= lv.highCost;
  if (boost > 0) {
    want += boostV;
    boost -= 1;
  }
  // On his wheel: close the gap into his slipstream, then sit in it at his speed.
  if (on) {
    const gap = on.pos - state.pos;
    want = Math.max(want, on.v + (gap > lv.draftGap ? lv.draftBonus : gap > lv.draftGap >> 1 ? 1 : 0));
  }
  let v = state.v;
  if (v < want) v += 1;
  else if (v > want) v -= sprinting || on ? 1 : 2;
  if (sprinting || on) {
    energy = Math.max(0, energy - (inDraft || on ? lv.draftCost : lv.sprintCost));
    if (energy === 0) pops = pushPop(pops, { t: tick, k: 6, r: -1 });
  } else if (inDraft) energy = Math.min(SS_E_MAX, energy + lv.regen);

  let lat = state.lat;
  const lt = lane * 256;
  if (lat < lt) lat = Math.min(lt, lat + SS_LAT_STEP);
  else if (lat > lt) lat = Math.max(lt, lat - SS_LAT_STEP);
  let height = state.height;
  const ht = up * 256;
  if (height < ht) height = Math.min(ht, height + SS_HEIGHT_STEP);
  else if (height > ht) height = Math.max(ht, height - SS_HEIGHT_STEP);
  // High on the banking you ride above the lanes: the longer way round, never held and in no slipstream.
  const high = height >= 128;

  const old = state.pos;
  let pos = old + (height > 0 ? (v * lv.outer) >> 8 : slipstreamProgress(v, lat, lv.outer));
  // Held on the wheel of a rival ahead in your lane.
  for (let i = 0; i < SS_RIVALS && !high; i++) {
    const was = rivalAt(R, i, tick - 1);
    const o = rivalAt(R, i, tick);
    if (o.lat >= 128 !== lat >= 128 || was.pos < old || was.pos >= dist) continue;
    if (pos > o.pos - SS_WHEEL) {
      pos = Math.max(old, o.pos - SS_WHEEL);
      v = Math.min(v, o.v);
    }
  }

  const draft = high ? -1 : slipstreamDraftOf(R, lv, pos, lat, tick);
  const lastDraft = state.lastDraft.slice();
  let draftTicks = state.draftTicks;
  if (draft >= 0) {
    draftTicks += 1;
    lastDraft[draft] = tick;
    if (state.draft !== draft) pops = pushPop(pops, { t: tick, k: 3, r: draft });
  }

  // Passes (and being passed).
  let passed = state.passed;
  let sling = state.sling;
  let slings = state.slings;
  let passes = state.passes;
  for (let i = 0; i < SS_RIVALS; i++) {
    const was = rivalAt(R, i, tick - 1).pos;
    const now = rivalAt(R, i, tick).pos;
    if (old <= was && pos > now) {
      passes += 1;
      passed |= 1 << i;
      // A slingshot: past them within 2 s of riding in their slipstream or of a swoop's burst (once a rival).
      if ((tick - state.lastDraft[i]! <= SS_SLING_TICKS || tick - lastSwoop <= SS_SLING_TICKS) && !(sling & (1 << i))) {
        sling |= 1 << i;
        slings += 1;
        pops = pushPop(pops, { t: tick, k: 2, r: i });
      } else pops = pushPop(pops, { t: tick, k: 1, r: i });
    } else if (old > was && pos <= now && now < dist) {
      pops = pushPop(pops, { t: tick, k: 4, r: i });
    }
  }

  let ended = 0;
  let endTick = 0;
  let beaten = 0;
  if (pos >= dist) {
    ended = 1;
    endTick = tick;
    for (let i = 0; i < SS_RIVALS; i++) if (R.finish[i] === 0 || R.finish[i]! > tick) beaten |= 1 << i;
    pops = pushPop(pops, { t: tick, k: 5, r: -1 });
  } else if (tick >= R.run) {
    ended = 2;
    endTick = tick;
    for (let i = 0; i < SS_RIVALS; i++) if (R.finish[i] === 0 && rivalAt(R, i, tick).pos < pos) beaten |= 1 << i;
  }
  return { ...state, tick, sprint, lane, pos, v, lat, energy, draft, draftTicks, lastDraft, passed, sling, slings, passes, up, height, boost, boostV, swoops, lastSwoop, cover, covers, coverK, ended, endTick, beaten, acted, pops };
}

/** Your place now: 1 + the rivals ahead (a finished rival is ahead of an unfinished you). */
export function slipstreamPlace(state: SlipstreamState): number {
  if (state.ended) return 1 + SS_RIVALS - popcount(state.beaten);
  let ahead = 0;
  for (let i = 0; i < SS_RIVALS; i++) if (rivalAt(state.rivals, i, state.tick).pos > state.pos) ahead += 1;
  return 1 + ahead;
}

/** How close to the exit the marks go gold: the perfect window on slipstreamRev 4, where it is the dive that pays; the good one before. */
export const slipstreamDiveReach = (s: Pick<SlipstreamState, "rev" | "lv">): number => (s.rev >= SLIPSTREAM_REV_4 ? s.lv.swoopPerfect : s.lv.swoopGood);

/** The bell's three lamps: one for each lap ridden, on a longer race the last three. */
export function slipstreamLapsLit(state: Pick<SlipstreamState, "ended" | "lv" | "pos">): number {
  const laps = slipstreamLaps(state.lv);
  return state.ended === 1 ? SS_LAPS : clampInt(Math.trunc(state.pos / SS_LAP) - (laps - SS_LAPS), 0, SS_LAPS);
}

/** The energy a sprint held from here to the line would use, in the open (display only: the energy bar's mark). */
export function slipstreamSprintNeed(state: Pick<SlipstreamState, "pos" | "lv">): number {
  return Math.trunc((Math.max(0, slipstreamDist(state.lv) - state.pos) + state.lv.sprint - 1) / state.lv.sprint) * state.lv.sprintCost;
}

export function popcount(m: number): number {
  let c = 0;
  for (let x = m; x; x &= x - 1) c += 1;
  return c;
}

/* ================================ Scoring ================================ */

export const SS_CORE_MAX = 100;
export const SS_CORE_EACH = 20;
export const SS_DRAFT_MAX = 40;
/** The slipstream part is full at 20 s in one. */
export const SS_DRAFT_FULL = 20 * 60;
export const SS_SLING_MAX = 30;
export const SS_SLING_EACH = 6;
export const SS_SPEED_MAX = 30;
/** The speed part is none this many ticks after par (8 s). */
export const SS_SPEED_ZERO_AFTER = 8 * 60;

export const SLIPSTREAM_STD_SPEC: StdSpec = {
  field: "slipstreamRev",
  rev: SLIPSTREAM_REV,
  parts: [
    { key: "core", label: "Rivals beaten", max: SS_CORE_MAX, of: SS_RIVALS, item: "rival", how: `${SS_CORE_EACH} for each of the ${SS_RIVALS} rivals you finish ahead of` },
    { key: "draft", label: "Slipstream", max: SS_DRAFT_MAX, of: SS_DRAFT_FULL / 60, item: "second", how: "every second riding in a rival's slipstream counts the same, all 40 for 20 seconds" },
    { key: "sling", label: "Slingshots", max: SS_SLING_MAX, of: SS_RIVALS, item: "slingshot", how: `${SS_SLING_EACH} for each rival you pass straight out of their slipstream` },
    { key: "speed", label: "Speed", max: SS_SPEED_MAX, of: 1, item: "race", how: "a finished race: all of it at the fastest rival's time, none 8 seconds after it" },
  ],
};

/** slipstreamRev 2: the race 150, the finish time 50. */
export const SS_V2_RACE_MAX = 150;
export const SS_V2_TIME_MAX = 50;
export const SLIPSTREAM_V2_STD_SPEC: StdSpec = {
  field: "slipstreamRev",
  rev: SLIPSTREAM_REV_2,
  parts: [
    { key: "core", label: "Race", max: SS_V2_RACE_MAX, of: 1, item: "race", how: `all of it for finishing the three laps; short of the line, your share of the distance, up to ${SS_V2_RACE_MAX - 1}` },
    { key: "time", label: "Finish time", max: SS_V2_TIME_MAX, of: 1, item: "race", how: `on a finish: all of it for crossing before the fastest rival, less for every second after, none ${SLIPSTREAM_V2_TRIAL.timeZeroAfter / 60} seconds behind` },
  ],
};

/** slipstreamRev 4: what the whole distance pays; being over the line pays the other 40 of the race's 150. (120 and 30 until the no-skill change of 2 Jan 2027: coasting in the line with one late sprint scored 106 on Normal.) */
export const SS_V4_SHORT_MAX = 110;
export const SLIPSTREAM_V3_STD_SPEC: StdSpec = { ...SLIPSTREAM_V2_STD_SPEC, rev: SLIPSTREAM_REV_3 };
export const SLIPSTREAM_V4_STD_SPEC: StdSpec = {
  field: "slipstreamRev",
  rev: SLIPSTREAM_REV_4,
  parts: [
    { key: "core", label: "Race", max: SS_V4_SHORT_MAX, of: 5, item: "lap", how: "every metre of the five laps counts the same" },
    { key: "home", label: "Over the line", max: SS_V2_RACE_MAX - SS_V4_SHORT_MAX, of: 1, item: "race", how: "for finishing" },
    { key: "time", label: "Finish time", max: SS_V2_TIME_MAX, of: 1, item: "race", how: `on a finish: all of it for crossing before the fastest rival, falling evenly to none at ${V4.run / 60} s` },
  ],
};

/** The dealt spec of a revision (null for a stamp this build doesn't know). */
export function slipstreamStdSpecFor(rev: number): StdSpec | null {
  return rev === SLIPSTREAM_REV ? SLIPSTREAM_STD_SPEC : rev === SLIPSTREAM_REV_2 ? SLIPSTREAM_V2_STD_SPEC : rev === SLIPSTREAM_REV_3 ? SLIPSTREAM_V3_STD_SPEC : rev === SLIPSTREAM_REV_4 ? SLIPSTREAM_V4_STD_SPEC : null;
}

/** slipstreamRev 2's target: the last tick that beats the fastest rival over the line. */
export function slipstreamTargetTick(state: Pick<SlipstreamState, "rivals">): number {
  return state.rivals.first - 1;
}

/** Tenths of a second as "41.3 s" (integer maths). */
export function slipstreamSeconds(ticks: number): string {
  const tenths = Math.trunc(ticks / 6);
  return `${Math.trunc(tenths / 10)}.${tenths % 10} s`;
}

export function slipstreamStdParts(state: SlipstreamState): StdPart[] | null {
  if (!state) return null;
  if (state.rev >= SLIPSTREAM_REV_2 && state.rev <= SLIPSTREAM_REV_4) {
    const done = state.ended === 1;
    const target = slipstreamTargetTick(state);
    const dist = state.rivals.dist;
    const metres = Math.trunc(clampInt(state.pos, 0, dist) / SS_M);
    if (state.rev === SLIPSTREAM_REV_4)
      return [
        stdPart(SLIPSTREAM_V4_STD_SPEC, "core", stdLine(SS_V4_SHORT_MAX, clampInt(state.pos, 0, dist), dist), `${metres} of ${dist / SS_M} m`),
        stdPart(SLIPSTREAM_V4_STD_SPEC, "home", done ? SS_V2_RACE_MAX - SS_V4_SHORT_MAX : 0, done ? "finished" : "not finished"),
        stdPart(SLIPSTREAM_V4_STD_SPEC, "time", done ? stdSpeedInt(SS_V2_TIME_MAX, state.endTick, target, state.rivals.run) : 0, done ? `${slipstreamSeconds(state.endTick)} (fastest rival ${slipstreamSeconds(state.rivals.first)})` : "not finished"),
      ];
    return [
      stdPart(SLIPSTREAM_V2_STD_SPEC, "core", done ? SS_V2_RACE_MAX : Math.min(SS_V2_RACE_MAX - 1, Math.trunc((clampInt(state.pos, 0, dist) * (SS_V2_RACE_MAX - 1)) / dist)), done ? "finished" : `${metres} of ${dist / SS_M} m`),
      stdPart(SLIPSTREAM_V2_STD_SPEC, "time", done ? stdSpeedInt(SS_V2_TIME_MAX, state.endTick, target, target + SLIPSTREAM_V2_TRIAL.timeZeroAfter) : 0, done ? `${slipstreamSeconds(state.endTick)} (fastest rival ${slipstreamSeconds(state.rivals.first)})` : "not finished"),
    ];
  }
  if (state.rev !== SLIPSTREAM_REV) return null;
  const finished = state.ended === 1;
  const beaten = popcount(state.beaten);
  const speed = finished ? stdSpeedInt(SS_SPEED_MAX, state.endTick, state.rivals.par, state.rivals.par + SS_SPEED_ZERO_AFTER) : 0;
  return [
    stdPart(SLIPSTREAM_STD_SPEC, "core", stdEach(beaten, SS_CORE_EACH, SS_CORE_MAX), `${beaten} of ${SS_RIVALS}`),
    stdPart(SLIPSTREAM_STD_SPEC, "draft", stdLine(SS_DRAFT_MAX, Math.min(state.draftTicks, SS_DRAFT_FULL), SS_DRAFT_FULL), slipstreamSeconds(state.draftTicks)),
    stdPart(SLIPSTREAM_STD_SPEC, "sling", stdEach(state.slings, SS_SLING_EACH, SS_SLING_MAX), `${state.slings} of ${SS_RIVALS}`),
    stdPart(SLIPSTREAM_STD_SPEC, "speed", speed, finished ? `${slipstreamSeconds(state.endTick)} (par ${slipstreamSeconds(state.rivals.par)})` : "not finished"),
  ];
}

export function slipstreamScore(state: SlipstreamState): number {
  return stdScore(slipstreamStdParts(state) ?? [], Boolean(state.acted));
}

/** The parts' sum before the at-least-1 rule (the live HUD). */
export function slipstreamPartsSum(state: SlipstreamState): number {
  return stdSum(slipstreamStdParts(state) ?? []);
}

/* ============================== Checkpoints ============================== */

export const SS_CHECKPOINT_INTERVAL = 300;
export const SS_CHECKPOINT_KEYS = ["tick", "passed", "ended", "checksum"] as const;
export interface SlipstreamCheckpoint {
  tick: number;
  passed: number;
  ended: number;
  checksum: number;
}

export function slipstreamChecksum(state: SlipstreamState): number {
  return hashInts([state.tick, state.pos, state.pos >> 16, state.v, state.lat, state.energy, state.sprint, state.lane, state.draft, state.draftTicks, state.passed, state.sling, state.slings, state.passes, state.up, state.height, state.boost, state.boostV, state.swoops, state.lastSwoop, state.cover, state.covers, state.coverK, state.ended, state.beaten, state.acted]);
}

export function slipstreamCheckpoint(state: SlipstreamState): SlipstreamCheckpoint {
  return { tick: state.tick, passed: state.passed, ended: state.ended, checksum: slipstreamChecksum(state) };
}

/* ================================ Game ================================ */

export const SS_INPUT_RANGES = [inputRange(SS_INPUT_RIDE, [0, 1], [0, 1]), inputRange(SS_INPUT_SWIPE, [SS_SWIPE_LEFT, SS_SWIPE_DOWN])] as const;

const games = new Map<string, ArcadeGame<SlipstreamState, ArcadeInputEvent | null>>();

/** Slipstream at a level (Normal when absent) on a stored revision (1 when absent): what the phone plays and the server replays. */
export function slipstreamGameFor(levelName?: Level | null, rev: number = SLIPSTREAM_REV): ArcadeGame<SlipstreamState, ArcadeInputEvent | null> {
  const level = slipstreamLevelOf(levelName);
  const key = `${rev}|${level}`;
  let g = games.get(key);
  if (!g) {
    g = {
      key: "slipstream",
      runTicks: slipstreamRunTicks(slipstreamLevelRules(level, rev)),
      init: (seed: number) => slipstreamInit(seed, level, rev),
      step: slipstreamStep,
      isOver: (state) => state.ended !== 0,
      score: slipstreamScore,
      draw: () => {},
      inputRanges: SS_INPUT_RANGES,
    };
    games.set(key, g);
  }
  return g;
}

export const slipstreamGame = slipstreamGameFor("normal");
