/**
 * The Storm (Joulz, Dec 2026; docs/arcade-standard/storm.md): a 90-second survival run on the arcade engine, born on
 * the arcade scoring standard (`stormRev` 1).
 *
 * You are a spark. You drag it round a portrait arena (390 × 780 world px, a 60 px HUD band at the top inside the
 * world) and the storm throws telegraphed threats at you. Most of them cover most of the arena, so you are always
 * moving and reading the storm (Joe, 13 Dec 2026: the hunted feel without aiming anything at you):
 *
 *  - lane patterns: the arena splits into six lanes (columns, or rows) and all but one or two light up, flicker and
 *    strike together; the safe lanes are marked; from a level's stage a pattern comes twice running with its safe
 *    lanes moved;
 *  - closing rings: a huge dashed circle and a gold pocket warn, then the ring closes in on the pocket and stops there
 *    (get inside the pocket, or outside the circle);
 *  - sweeps: a gap marker warns at an edge, then a wall crosses the whole arena (down, or across from either side)
 *    with one gap in it;
 *  - lightning columns: a gold strip flickers faster and faster, then the bolt strikes the whole strip for 16 ticks;
 *  - orange sparks: an arrow warns at the edge, then the spark crosses the arena in a straight line;
 *  - shock rings: a pulsing dot and the ring's reach (a faint circle) warn, then the ring expands out to that reach.
 *
 * At most one of the big threats (lanes, closing ring, sweep) is on at a time; while lanes or a closing ring are
 * telegraphed or striking, only orange sparks join them.
 *
 * The storm rises every 18 s (STORM 2, 3, 4, 5: denser, faster, shorter warnings, doubled bolts, more sparks, walls).
 * A hit costs one of your hits (three on Normal) and gives 1.3 s of cover; the last hit strikes you down and ends the
 * run early. Last the whole 90 s and you outlast it. Gold cells appear on a schedule: touch one to take it. A close
 * call is getting out of a threat's way at the last moment (round 2, Joe, 13 Dec 2026): while the threat is lethal it
 * misses you by less than the level's margin, and it would have hit the spot you stood on a quarter of a second
 * before (STORM_DODGE_TICKS). At most one a threat, judged only in its lethal frames; standing beside a threat that was
 * never going to hit you counts nothing, and its warning never counts.
 *
 * Rooms are identical for every player: the WHOLE storm (every threat's kind, tick, place, speed, gap and reach) and
 * every gold cell is dealt at init from the seed (`stormPlan`), and nothing is aimed at the player: the prototype's
 * sparks fired "at where you are" and its bolts and rings dropped near you; here sparks cross towards seeded points in
 * the busy middle, a share of the bolts walk a sweeping lane across the arena, and rings sit at seeded places. Every
 * threat's position is a pure function of the tick (stormThreatAt), so a still or a replay draws the same storm.
 *
 * Input (one event a tick, the phone's log): kind 7 (ARCADE_INPUT_DRAG), `a` = x and `b` = y, the spark's TARGET in
 * whole world px. The phone turns its relative drag (finger offset, so the thumb never covers the spark) into a target
 * and sends it only on ticks where it changes; the sim moves the spark toward it at a capped speed (the level's
 * `speed`, 13 px a tick), so a teleport is impossible and a replay is exact.
 *
 * Scoring (stormRev 1, the arcade standard; 200 in all): Survived 100 on a straight line of the ticks survived, full at
 * the whole 90 s; Gold cells 40 (2 for each of the 20 dealt); Close calls 40 (4 each, up to 10); Untouched 20 (outlast
 * the storm with no hit). Any run that played scores at least 1; no input scores 0.
 *
 * stormRev 2 (22 Dec 2026; docs/gameplay/games/storm.md): the same storm, deals, levels and hits, on a new score. Close
 * calls earn no points (they are still seen and heard, once a threat): Survived 140, Gold cells 40, Untouched 20. stormRev
 * 1 rounds keep their own parts. Places put survival first (src/lib/duel/roundRank.ts).
 *
 * stormRev 3 (26 Dec 2026): the 90 s are three storms of 30 s (STORM_THREE_TICKS), each led by its own family of threats in a
 * seeded order, each fiercer than the last (`stormPlan3`). Every storm has its own hits; the last one strikes you out of THAT
 * storm only: at 0:30 and 1:00, on the same tick in every player's round, whoever is out comes back at the start place and
 * everyone's hits are full again. Gold is a decision: of its 30 cells two a storm lie in the calm, the other eight lie in a
 * threat's own strike zone, appear with its warning and burn as it strikes them, and come in pairs, and in two places at once,
 * as the storm grows fierce. Survived 90, Gold cells 90 (3 each), Untouched 20. Places go by score, then the time survived.
 *
 * Integer maths only: positions in 1/256 px, distances through the engine's isqrt, no floats, no wall clock, the
 * engine's PRNG for the deal. `step` is pure.
 */
import type { Level } from "@/lib/levels/levels";
import { ARCADE_INPUT_DRAG, clampInt, fp, inputRange, isqrt, rngBelow, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdEach, stdLine, stdPart, stdScore, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";

/** stormRev 1: the first rules (18 Dec 2026); a caller that names no revision plays it. */
export const STORM_REV = 1;
/** stormRev 2 (22 Dec 2026): survival 140, gold 40, untouched 20; close calls are feedback only. */
export const STORM_REV_SURVIVAL = 2;
/** stormRev 3 (26 Dec 2026): three storms of 30 s, a shared return at each, gold in the strikes' way. What rooms deal. */
export const STORM_REV_THREE = 3;
/** stormRev 4 (2 Jan 2027): the same three storms on gentler settings (`STORM_THREE_V4`), and Untouched is paid by the hit. What rooms deal. */
export const STORM_REV_KINDER = 4;
export type StormRev = typeof STORM_REV | typeof STORM_REV_SURVIVAL | typeof STORM_REV_THREE | typeof STORM_REV_KINDER;
/** The stamps whose round is three storms. */
export const stormThree = (rev: number): boolean => rev >= STORM_REV_THREE;

/** A stored stamp as a revision the sim plays (anything unknown is stormRev 1's rules). */
export function stormRevOf(rev?: number | null): StormRev {
  return rev === STORM_REV_SURVIVAL || rev === STORM_REV_THREE || rev === STORM_REV_KINDER ? rev : STORM_REV;
}

/* ================================ World ================================ */

export const STORM_W = 390;
/** 390 × 780: the shape of a modern phone's play box (52 px header, 16 px foot), so the arena fills it. */
export const STORM_H = 780;
/** The HUD band at the top of the world; the arena is below it. */
export const STORM_TOP = 60;
/** 90 s. */
export const STORM_RUN_TICKS = 90 * 60;
/** The storm rises every 18 s (STORM 1…5). */
export const STORM_RISE_TICKS = 18 * 60;
export const STORM_STAGES = 5;

/** The spark's radius (drawn and collided alike). */
export const STORM_SPARK_R = 9;
/** The spark's centre stays this far inside the arena. */
export const STORM_EDGE = STORM_SPARK_R + 2;
export const STORM_START_X = 195;
export const STORM_START_Y = 540;

/** A bolt strikes for this many ticks after its warning. */
export const STORM_STRIKE_TICKS = 16;
/** An orange spark's radius. */
export const STORM_ORB_R = 8;
/** A shock ring's band thickness. */
export const STORM_RING_TH = 8;
/** A wall's thickness. */
export const STORM_WALL_TH = 10;
/** A wall starts just above the arena and runs off its foot. */
export const STORM_WALL_Y0 = STORM_TOP - 8;
export const STORM_WALL_Y1 = STORM_H + 12;
/** A gold cell's radius; it is taken when the spark's centre comes within its radius + the spark's. */
export const STORM_CELL_R = 10;
/** Cover after a hit: 1.3 s. */
export const STORM_COVER_TICKS = 78;
/** Gold cells dealt on every run (at every level). */
export const STORM_CELLS = 20;

export const STORM_INPUT_TARGET = ARCADE_INPUT_DRAG;
/** What a struck-down spark sends the room in place of its position (display only; src/lib/live/courseGhosts.ts). */
export const STORM_GHOST_OUT = -1_000_000;

/* ================================ Levels ================================ */

// The levels' plain data live in ./stormLevels (so the level selector and the levels registry never load the sim).
import { STORM_LEVELS, STORM_THREE, STORM_THREE_V4, type StormLevel, type StormThree } from "./stormLevels";
export { STORM_LEVELS, STORM_THREE, STORM_THREE_V4, type StormLevel, type StormThree };

/** How a level cuts its storm into three, on a stamp. */
export const stormThreeAt = (level: Level, rev: number): StormThree => (rev === STORM_REV_KINDER ? STORM_THREE_V4 : STORM_THREE)[level];

/** The level a run was dealt at (absent on a deal = Normal). */
export function stormLevelOf(level?: Level | null): Level {
  return level && level !== "normal" && level in STORM_LEVELS ? level : "normal";
}

/** The storm's stage at a tick: 1…5. */
export function stormStage(tick: number): number {
  return Math.min(STORM_STAGES, 1 + Math.floor(Math.max(0, tick) / STORM_RISE_TICKS));
}

/** Whole-number division rounded up (positive operands). */
function cdiv(a: number, b: number): number {
  return Math.trunc((a + b - 1) / b);
}

function lerpStage(pair: readonly [number, number], stage: number): number {
  const s = clampInt(stage, 1, STORM_STAGES) - 1;
  return pair[0] + Math.trunc(((pair[1] - pair[0]) * s) / (STORM_STAGES - 1));
}

/* ================================ The deal ================================ */

export const STORM_BOLT = 0;
export const STORM_ORB = 1;
export const STORM_RING = 2;
export const STORM_WALL = 3;
export const STORM_SWEEP = 4;
export const STORM_CLOSE = 5;
export const STORM_LANES = 6;
export type StormKind = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Six lanes a pattern: columns across the width, rows down the arena below the HUD band. */
export const STORM_LANE_COUNT = 6;
/** A pattern strikes for this many ticks. */
export const STORM_LANE_STRIKE = 20;
/** A closing ring holds at its pocket this many ticks before it fades. */
export const STORM_CLOSE_HOLD = 24;
/** A sideways sweep's bar runs from just off one side to just off the other (px). */
export const STORM_SWEEP_X0 = -8;
export const STORM_SWEEP_X1 = STORM_W + 8;

/** Lane `i`'s band (1/256 px) along its axis (columns: x; rows: y); the outer lanes run on past the arena. */
export function stormLaneBand(rows: boolean, i: number): [number, number] {
  const lo = rows ? STORM_TOP : 0;
  const len = (rows ? STORM_H : STORM_W) - lo;
  const a = i === 0 ? -100_000 * 256 : (lo * 256 + Math.trunc((len * 256 * i) / STORM_LANE_COUNT));
  const b = i === STORM_LANE_COUNT - 1 ? 100_000 * 256 : (lo * 256 + Math.trunc((len * 256 * (i + 1)) / STORM_LANE_COUNT));
  return [a, b];
}

/**
 * One threat as dealt. Every field is an integer; positions in 1/256 px. `t0` is when its warning shows, `go` when it
 * turns dangerous, `end` its last dangerous tick. Unused fields are 0.
 */
export interface StormThreat {
  k: StormKind;
  t0: number;
  go: number;
  end: number;
  /** Bolt: strip centre. Orb: start. Ring and closing ring: centre. Wall: gap centre (x) and start row (y). Sweep:
   * start column (x) and gap centre (y). Lanes: `x` 0 for columns, 1 for rows. */
  x: number;
  y: number;
  /** Bolt, wall and sweep: strip or gap width (px). Ring: reach; closing ring: start radius (1/256 px). Lanes: the lit
   * lanes as a bitmask. */
  w: number;
  /** Orb: velocity (1/256 px a tick). Sweep: speed in `vx` (signed). Closing ring: the pocket radius in `vx`
   * (1/256 px). Ring, closing ring and wall: speed in `vy`. */
  vx: number;
  vy: number;
}

export interface StormCell {
  t0: number;
  end: number;
  /** Centre, 1/256 px. */
  x: number;
  y: number;
}

export interface StormPlan {
  threats: readonly StormThreat[];
  cells: readonly StormCell[];
  /** The longest threat (end − t0), for the active window. */
  span: number;
}

const ARENA_X0 = STORM_EDGE;
const ARENA_X1 = STORM_W - STORM_EDGE;
const ARENA_Y0 = STORM_TOP + STORM_EDGE;
const ARENA_Y1 = STORM_H - STORM_EDGE;

/** A triangle wave 0…span…0 over `period` ticks (the sweeping bolt lane). */
function tri(t: number, period: number, span: number): number {
  const p = ((t % period) + period) % period;
  const half = period >> 1;
  return p < half ? Math.trunc((span * p) / half) : Math.trunc((span * (period - p)) / half);
}

/**
 * The whole run's storm and gold cells from the seed and the level: identical for every player, never reading the
 * player. Deterministic: the engine's PRNG only.
 */
export function stormPlan(seed: number, levelName: Level = "normal"): StormPlan & { rng: number } {
  const lv = STORM_LEVELS[stormLevelOf(levelName)];
  let rng = (seed ^ 0x51a7e5) | 0;
  const r = (n: number) => {
    const d = rngBelow(rng, n);
    rng = d.state;
    return d.value;
  };
  const threats: StormThreat[] = [];
  /** The big threats (lanes, closing ring, wall, sweep) one at a time; `quietEnd` keeps bolts and rings off lanes and
   * closing rings. */
  let bigEnd = 0;
  let quietEnd = 0;
  /** The last tick a bolt or shock ring is live: a lane pattern or closing ring starts after it. */
  let smallEnd = 0;
  let lastBoltX = -1000;
  let t = 84;
  const LAST = STORM_RUN_TICKS - 40;
  while (t < LAST) {
    const stage = stormStage(t);
    // The kinds open up as the storm rises (weights).
    const quiet = t < quietEnd;
    const big = t >= bigEnd;
    const w = [
      quiet ? 0 : 2,
      stage >= 2 ? 2 : 1,
      !quiet && t >= lv.ringsFrom ? 1 : 0,
      big && t >= lv.wallsFrom ? 1 : 0,
      big && t >= lv.sweepsFrom ? 2 : 0,
      big && t >= lv.closeFrom ? 2 : 0,
      big && t >= lv.lanesFrom ? 4 : 0,
    ];
    let roll = r(w.reduce((a, b) => a + b, 0));
    let k: StormKind = 0;
    while (roll >= w[k]!) {
      roll -= w[k]!;
      k = (k + 1) as StormKind;
    }
    if (k === STORM_BOLT) {
      const warn = lerpStage(lv.boltWarn, stage);
      const count = stage >= lv.doubleFrom && r(100) < 45 ? 2 : 1;
      const xs: number[] = [];
      for (let i = 0; i < count; i++) {
        const width = lerpStage(lv.boltW, stage) + r(17) - 8;
        let x: number;
        // A share of the bolts walk a lane that sweeps across the arena (seeded phase), the rest fall anywhere.
        if (i === 0 && r(100) < 40) x = 30 + tri(t + (seed & 1023), 720, STORM_W - 60);
        else x = 24 + r(STORM_W - 48);
        // Never right on top of the last bolt or its twin: a doubled pair leaves room between.
        for (let tries = 0; tries < 6 && (Math.abs(x - lastBoltX) < 30 || xs.some((o) => Math.abs(o - x) < width + 80)); tries++) x = 24 + r(STORM_W - 48);
        x = clampInt(x, width >> 1, STORM_W - (width >> 1));
        xs.push(x);
        lastBoltX = x;
        threats.push({ k: STORM_BOLT, t0: t, go: t + warn, end: t + warn + STORM_STRIKE_TICKS - 1, x: x * 256, y: 0, w: width, vx: 0, vy: 0 });
        smallEnd = Math.max(smallEnd, t + warn + STORM_STRIKE_TICKS - 1);
      }
    } else if (k === STORM_ORB) {
      const count = stage >= lv.orbsFrom ? 1 + r(stage >= lv.orbsFrom + 2 ? 3 : 2) : 1;
      const speed = lerpStage(lv.orbSpeed, stage);
      for (let i = 0; i < count; i++) {
        const side = r(4);
        let sx: number;
        let sy: number;
        if (side === 0) {
          sx = 20 + r(STORM_W - 40);
          sy = STORM_TOP - 12;
        } else if (side === 1) {
          sx = STORM_W + 12;
          sy = STORM_TOP + 40 + r(STORM_H - STORM_TOP - 80);
        } else if (side === 2) {
          sx = 20 + r(STORM_W - 40);
          sy = STORM_H + 12;
        } else {
          sx = -12;
          sy = STORM_TOP + 40 + r(STORM_H - STORM_TOP - 80);
        }
        // Aimed at a seeded point in the busy middle of the arena, never at the player.
        const ax = 80 + r(STORM_W - 160);
        const ay = STORM_TOP + 160 + r(STORM_H - STORM_TOP - 300);
        const dx = (ax - sx) * 256;
        const dy = (ay - sy) * 256;
        const len = Math.max(1, isqrt(dx * dx + dy * dy));
        const vx = Math.trunc((dx * speed) / len);
        const vy = Math.trunc((dy * speed) / len);
        const go = t + lv.orbWarn + i * 6;
        // It runs until it has left the arena (with room for its radius).
        let x = sx * 256;
        let y = sy * 256;
        let n = 0;
        while (n < 2000) {
          x += vx;
          y += vy;
          n++;
          if (x < -24 * 256 || x > (STORM_W + 24) * 256 || y < (STORM_TOP - 30) * 256 || y > (STORM_H + 24) * 256) break;
        }
        threats.push({ k: STORM_ORB, t0: t + i * 6, go, end: go + n, x: sx * 256, y: sy * 256, w: 0, vx, vy });
      }
    } else if (k === STORM_RING) {
      const warn = lerpStage(lv.ringWarn, stage);
      const sp = lerpStage(lv.ringSpeed, stage);
      const reach = (lerpStage(lv.ringMax, stage) + r(31)) * 256;
      const cx = 60 + r(STORM_W - 120);
      const cy = STORM_TOP + 90 + r(STORM_H - STORM_TOP - 180);
      threats.push({ k: STORM_RING, t0: t, go: t + warn, end: t + warn + cdiv(reach, sp), x: cx * 256, y: cy * 256, w: reach, vx: 0, vy: sp });
      smallEnd = Math.max(smallEnd, t + warn + cdiv(reach, sp));
    } else if (k === STORM_LANES) {
      // All but one or two lanes light up; the safe lanes are seeded, never read from the player.
      const rows = r(100) < 35 ? 1 : 0;
      const warn = lerpStage(lv.lanesWarn, stage) + (rows ? 16 : 0);
      const twin = stage >= lv.laneTwinFrom && r(100) < 50 ? 2 : 1;
      let start = Math.max(t, smallEnd + 1);
      let last = -10;
      for (let n = 0; n < twin; n++) {
        const one = !rows && stage >= lv.laneOneFrom && r(100) < 50;
        let a = r(STORM_LANE_COUNT);
        // A second pattern moves its safe lanes: never the same lane as the one before.
        for (let tries = 0; tries < 6 && a === last; tries++) a = r(STORM_LANE_COUNT);
        let safe = 1 << a;
        if (!one) {
          let b = r(STORM_LANE_COUNT);
          for (let tries = 0; tries < 12 && Math.abs(b - a) < 2; tries++) b = r(STORM_LANE_COUNT);
          if (Math.abs(b - a) < 2) b = a >= 3 ? a - 3 : a + 3;
          safe |= 1 << b;
        }
        last = a;
        const lit = ((1 << STORM_LANE_COUNT) - 1) & ~safe;
        const go = start + (n === 0 ? warn : Math.max(30, warn - 10));
        threats.push({ k: STORM_LANES, t0: start, go, end: go + STORM_LANE_STRIKE - 1, x: rows, y: 0, w: lit, vx: 0, vy: 0 });
        // The second pattern's warning starts as the first one strikes.
        start = go;
      }
      bigEnd = threats[threats.length - 1]!.end + 24;
      quietEnd = bigEnd;
    } else if (k === STORM_CLOSE) {
      const warn = lerpStage(lv.closeWarn, stage);
      const sp = lerpStage(lv.closeSpeed, stage);
      const pocket = lerpStage(lv.closePocket, stage) * 256;
      const cx = 110 + r(STORM_W - 220);
      const cy = STORM_TOP + 200 + r(STORM_H - STORM_TOP - 400);
      // Big enough to cover most of the arena: out to its far corners less a seeded share.
      const far = Math.max(cx, STORM_W - cx);
      const farY = Math.max(cy - STORM_TOP, STORM_H - cy);
      const r0 = (Math.trunc((isqrt(far * far + farY * farY) * (74 + r(14))) / 100)) * 256;
      const t0 = Math.max(t, smallEnd + 1);
      const go = t0 + warn;
      const end = go + cdiv(r0 - pocket, sp) + STORM_CLOSE_HOLD;
      threats.push({ k: STORM_CLOSE, t0, go, end, x: cx * 256, y: cy * 256, w: r0, vx: pocket, vy: sp });
      bigEnd = end + 30;
      quietEnd = end;
    } else if (k === STORM_SWEEP) {
      const gap = lerpStage(lv.wallGap, stage);
      const sp = lerpStage(lv.wallSpeed, stage);
      const gy = STORM_TOP + (gap >> 1) + 12 + r(STORM_H - STORM_TOP - gap - 24);
      const fromLeft = r(2) === 0;
      const go = t + lv.wallWarn;
      const end = go + cdiv((STORM_SWEEP_X1 - STORM_SWEEP_X0) * 256, sp);
      threats.push({ k: STORM_SWEEP, t0: t, go, end, x: (fromLeft ? STORM_SWEEP_X0 : STORM_SWEEP_X1) * 256, y: gy * 256, w: gap, vx: fromLeft ? sp : -sp, vy: 0 });
      bigEnd = end + 1;
    } else {
      const gap = lerpStage(lv.wallGap, stage);
      const sp = lerpStage(lv.wallSpeed, stage);
      const gx = (gap >> 1) + 12 + r(STORM_W - gap - 24);
      const go = t + lv.wallWarn;
      const end = go + cdiv((STORM_WALL_Y1 - STORM_WALL_Y0) * 256, sp);
      threats.push({ k: STORM_WALL, t0: t, go, end, x: gx * 256, y: STORM_WALL_Y0 * 256, w: gap, vx: 0, vy: sp });
      bigEnd = end + 1;
    }
    const g = lerpStage(lv.gap, stage);
    t += Math.trunc((g * (75 + r(46))) / 100);
  }
  threats.sort((a, b) => a.t0 - b.t0 || a.k - b.k);
  let span = 0;
  for (const th of threats) span = Math.max(span, th.end - th.t0);

  const cells: StormCell[] = [];
  const first = 90;
  const lastStart = STORM_RUN_TICKS - lv.cellLife - 30;
  for (let i = 0; i < STORM_CELLS; i++) {
    const t0 = first + Math.trunc(((lastStart - first) * i) / (STORM_CELLS - 1)) + r(41) - 20;
    const x = 40 + r(STORM_W - 80);
    const y = STORM_TOP + 50 + r(STORM_H - STORM_TOP - 100);
    cells.push({ t0: clampInt(t0, first, lastStart), end: clampInt(t0, first, lastStart) + lv.cellLife, x: x * 256, y: y * 256 });
  }
  return { threats, cells, span, rng };
}

/* ============================ stormRev 3: three storms ============================ */

/** A storm's length: 30 s. The return (and everyone's fresh hits) comes on the tick it ends. */
export const STORM_THREE_TICKS = 30 * 60;
export const STORM_THREE_STORMS = 3;
/** Every threat of a storm is over this long before its end, so the arena is empty at the return. */
export const STORM_THREE_CALM = 48;
/** Gold cells dealt: ten a storm, two in the calm and eight in strikes' way. */
export const STORM_THREE_CELLS = 30;
export const STORM_THREE_CELLS_A_STORM = 10;

/** Which of the three storms a tick belongs to: 0, 1 or 2 (tick 1,800 is the first one's last). */
export function stormThreeOf(tick: number): number {
  return clampInt(Math.trunc((tick - 1) / STORM_THREE_TICKS), 0, STORM_THREE_STORMS - 1);
}

/** What leads a storm: lightning (lanes and columns), rings (closing rings, shock rings) or walls (walls, sweeps). */
export type StormLead = 0 | 1 | 2;
export const STORM_LEAD_LIGHTNING = 0;
export const STORM_LEAD_RINGS = 1;
export const STORM_LEAD_WALLS = 2;

/** Weights by kind (bolt, orb, ring, wall, sweep, closing ring, lanes) in a storm each family leads. */
const LEAD_WEIGHTS: readonly (readonly number[])[] = [
  [6, 2, 0, 0, 0, 0, 10],
  [1, 2, 6, 0, 0, 10, 0],
  [1, 4, 0, 6, 6, 0, 0],
];
/** The weight of a beat's rest while a big threat is on, so the lead shows and orange sparks don't fill every gap; it falls
 * away as the storm grows fierce. */
const REST_WEIGHTS: readonly number[] = [6, 6, 4];
/** What joins it from the storm's second third. */
const GUEST_WEIGHTS: readonly (readonly number[])[] = [
  [0, 1, 1, 1, 1, 1, 0],
  [2, 1, 0, 1, 1, 0, 2],
  [2, 0, 1, 0, 0, 1, 2],
];

function lerpPower(pair: readonly [number, number], power: number): number {
  return pair[0] + Math.trunc(((pair[1] - pair[0]) * power) / 1000);
}

/**
 * stormRev 3's whole round from the seed and the level: three storms and their gold, identical for every player. Each
 * storm's strength runs from its own calm start to its fierce end on the level's settings (`STORM_THREE[level].power`,
 * 0 = STORM 1's figures of the first rules, 1000 = STORM 5's).
 */
export function stormPlan3(seed: number, levelName: Level = "normal", rev: number = STORM_REV_THREE): StormPlan & { rng: number; leads: readonly StormLead[] } {
  const level = stormLevelOf(levelName);
  const lv = STORM_LEVELS[level];
  const three = stormThreeAt(level, rev);
  let rng = (seed ^ 0x3c0e5) | 0;
  const r = (n: number) => {
    const d = rngBelow(rng, n);
    rng = d.state;
    return d.value;
  };
  // Which family leads which storm: one of the six orders.
  const leads: StormLead[] = [0, 1, 2];
  for (let i = 2; i > 0; i--) {
    const j = r(i + 1);
    [leads[i], leads[j]] = [leads[j]!, leads[i]!];
  }
  const threats: StormThreat[] = [];
  const cells: StormCell[] = [];
  for (let storm = 0; storm < STORM_THREE_STORMS; storm++) {
    const from = storm * STORM_THREE_TICKS;
    const over = from + STORM_THREE_TICKS - STORM_THREE_CALM;
    const lead = leads[storm]!;
    const [low, high] = three.power[storm]!;
    const mine: StormThreat[] = [];
    let bigEnd = from;
    let quietEnd = from;
    let smallEnd = from;
    let lastBoltX = -1000;
    let t = from + 84;
    while (t < over - 40) {
      const into = t - from;
      const power = low + Math.trunc(((high - low) * Math.min(1500, into)) / 1500);
      const quiet = t < quietEnd;
      const big = t >= bigEnd;
      const guests = into >= 600;
      const w = LEAD_WEIGHTS[lead]!.map((lw, k) => {
        if ((k === STORM_BOLT || k === STORM_RING) && quiet) return 0;
        if (k >= STORM_WALL && !big) return 0;
        return lw + (guests ? GUEST_WEIGHTS[lead]![k]! : 0);
      });
      const total = w.reduce((a, b) => a + b, 0);
      let roll = r(total + (big ? 0 : Math.trunc((REST_WEIGHTS[lead]! * (1000 - power)) / 1000)));
      const rest = roll >= total;
      let k: StormKind = STORM_ORB;
      if (!rest) {
        k = 0;
        while (roll >= w[k]!) {
          roll -= w[k]!;
          k = (k + 1) as StormKind;
        }
      }
      if (rest) {
        // Nothing new this beat.
      } else if (k === STORM_BOLT) {
        const warn = lerpPower(lv.boltWarn, power);
        const count = power >= three.doubleAt && r(100) < 45 ? 2 : 1;
        const xs: number[] = [];
        for (let i = 0; i < count; i++) {
          const width = lerpPower(lv.boltW, power) + r(17) - 8;
          let x = 24 + r(STORM_W - 48);
          for (let tries = 0; tries < 6 && (Math.abs(x - lastBoltX) < 30 || xs.some((o) => Math.abs(o - x) < width + 80)); tries++) x = 24 + r(STORM_W - 48);
          x = clampInt(x, width >> 1, STORM_W - (width >> 1));
          xs.push(x);
          lastBoltX = x;
          const end = t + warn + STORM_STRIKE_TICKS - 1;
          if (end > over) continue;
          mine.push({ k: STORM_BOLT, t0: t, go: t + warn, end, x: x * 256, y: 0, w: width, vx: 0, vy: 0 });
          smallEnd = Math.max(smallEnd, end);
        }
      } else if (k === STORM_ORB) {
        const count = 1 + (power >= three.orbsAt ? r(power >= three.orbsAt + 400 ? 3 : 2) : 0);
        const speed = lerpPower(lv.orbSpeed, power);
        for (let i = 0; i < count; i++) {
          const side = r(4);
          const along = side === 0 || side === 2 ? 20 + r(STORM_W - 40) : STORM_TOP + 40 + r(STORM_H - STORM_TOP - 80);
          const sx = side === 1 ? STORM_W + 12 : side === 3 ? -12 : along;
          const sy = side === 0 ? STORM_TOP - 12 : side === 2 ? STORM_H + 12 : along;
          const ax = 80 + r(STORM_W - 160);
          const ay = STORM_TOP + 160 + r(STORM_H - STORM_TOP - 300);
          const dx = (ax - sx) * 256;
          const dy = (ay - sy) * 256;
          const len = Math.max(1, isqrt(dx * dx + dy * dy));
          const vx = Math.trunc((dx * speed) / len);
          const vy = Math.trunc((dy * speed) / len);
          const go = t + lv.orbWarn + i * 6;
          let x = sx * 256;
          let y = sy * 256;
          let n = 0;
          while (n < 2000) {
            x += vx;
            y += vy;
            n++;
            if (x < -24 * 256 || x > (STORM_W + 24) * 256 || y < (STORM_TOP - 30) * 256 || y > (STORM_H + 24) * 256) break;
          }
          if (go + n > over) continue;
          mine.push({ k: STORM_ORB, t0: t + i * 6, go, end: go + n, x: sx * 256, y: sy * 256, w: 0, vx, vy });
        }
      } else if (k === STORM_RING) {
        const warn = lerpPower(lv.ringWarn, power);
        const sp = lerpPower(lv.ringSpeed, power);
        const reach = (lerpPower(lv.ringMax, power) + r(31)) * 256;
        const cx = 60 + r(STORM_W - 120);
        const cy = STORM_TOP + 90 + r(STORM_H - STORM_TOP - 180);
        const end = t + warn + cdiv(reach, sp);
        if (end <= over) {
          mine.push({ k: STORM_RING, t0: t, go: t + warn, end, x: cx * 256, y: cy * 256, w: reach, vx: 0, vy: sp });
          smallEnd = Math.max(smallEnd, end);
        }
      } else if (k === STORM_LANES) {
        const rows = r(100) < 35 ? 1 : 0;
        const warn = lerpPower(lv.lanesWarn, power) + (rows ? 16 : 0);
        const twin = power >= three.twinAt && r(100) < 50 ? 2 : 1;
        let start = Math.max(t, smallEnd + 1);
        let last = -10;
        for (let n = 0; n < twin; n++) {
          const one = !rows && power >= three.oneAt && r(100) < 50;
          let a = r(STORM_LANE_COUNT);
          for (let tries = 0; tries < 6 && a === last; tries++) a = r(STORM_LANE_COUNT);
          let safe = 1 << a;
          if (!one) {
            let b = r(STORM_LANE_COUNT);
            for (let tries = 0; tries < 12 && Math.abs(b - a) < 2; tries++) b = r(STORM_LANE_COUNT);
            if (Math.abs(b - a) < 2) b = a >= 3 ? a - 3 : a + 3;
            safe |= 1 << b;
          }
          last = a;
          const lit = ((1 << STORM_LANE_COUNT) - 1) & ~safe;
          const go = start + (n === 0 ? warn : Math.max(30, warn - 10));
          const end = go + STORM_LANE_STRIKE - 1;
          if (end > over) break;
          mine.push({ k: STORM_LANES, t0: start, go, end, x: rows, y: 0, w: lit, vx: 0, vy: 0 });
          bigEnd = end + 24;
          quietEnd = bigEnd;
          start = go;
        }
      } else if (k === STORM_CLOSE) {
        const warn = lerpPower(lv.closeWarn, power);
        const sp = lerpPower(lv.closeSpeed, power);
        const pocket = lerpPower(lv.closePocket, power) * 256;
        const cx = 110 + r(STORM_W - 220);
        const cy = STORM_TOP + 200 + r(STORM_H - STORM_TOP - 400);
        const far = Math.max(cx, STORM_W - cx);
        const farY = Math.max(cy - STORM_TOP, STORM_H - cy);
        const r0 = Math.trunc((isqrt(far * far + farY * farY) * (74 + r(14))) / 100) * 256;
        const t0 = Math.max(t, smallEnd + 1);
        const go = t0 + warn;
        const end = go + cdiv(r0 - pocket, sp) + STORM_CLOSE_HOLD;
        if (end <= over) {
          mine.push({ k: STORM_CLOSE, t0, go, end, x: cx * 256, y: cy * 256, w: r0, vx: pocket, vy: sp });
          bigEnd = end + 30;
          quietEnd = end;
        }
      } else {
        const gap = lerpPower(lv.wallGap, power);
        const sp = lerpPower(lv.wallSpeed, power);
        const go = t + lv.wallWarn;
        if (k === STORM_SWEEP) {
          const gy = STORM_TOP + (gap >> 1) + 12 + r(STORM_H - STORM_TOP - gap - 24);
          const fromLeft = r(2) === 0;
          const end = go + cdiv((STORM_SWEEP_X1 - STORM_SWEEP_X0) * 256, sp);
          if (end <= over) {
            mine.push({ k: STORM_SWEEP, t0: t, go, end, x: (fromLeft ? STORM_SWEEP_X0 : STORM_SWEEP_X1) * 256, y: gy * 256, w: gap, vx: fromLeft ? sp : -sp, vy: 0 });
            bigEnd = end + 1;
          }
        } else {
          const gx = (gap >> 1) + 12 + r(STORM_W - gap - 24);
          const end = go + cdiv((STORM_WALL_Y1 - STORM_WALL_Y0) * 256, sp);
          if (end <= over) {
            mine.push({ k: STORM_WALL, t0: t, go, end, x: gx * 256, y: STORM_WALL_Y0 * 256, w: gap, vx: 0, vy: sp });
            bigEnd = end + 1;
          }
        }
      }
      t += Math.trunc((lerpPower(lv.gap, power) * three.pace * (75 + r(46))) / 10_000);
    }
    mine.sort((a, b) => a.t0 - b.t0 || a.k - b.k);
    for (const c of stormGold3(mine, from, lv.cellLife, three.goldLife, r)) cells.push(c);
    threats.push(...mine);
  }
  let span = 0;
  for (const th of threats) span = Math.max(span, th.end - th.t0);
  return { threats, cells, span, rng, leads };
}

/** The tick a threat first strikes a point (as it would a spark standing there), or 0 when it never does. */
export function stormStrikesAt(th: StormThreat, x: number, y: number): number {
  for (let tick = th.go; tick <= th.end; tick++) if (stormClear(th, tick, x, y) <= 0) return tick;
  return 0;
}

/** Where a storm's eight strike cells fall: [window start, window end, cells together, a lone cell elsewhere at the same
 * moment], in ticks into the storm. */
const GOLD_WINDOWS: readonly (readonly [number, number, number, number])[] = [
  [340, 660, 1, 0],
  [660, 980, 2, 0],
  [980, 1330, 2, 1],
  [1330, 1700, 2, 0],
];
/** A strike cell is dealt at most this long before its strike: never a long wait beside a slow wall. */
const GOLD_LIFE_MAX = 130;
/** A pair's two cells stand this far apart, and a fork's lone cell at least this far from its pair (px). */
const GOLD_PAIR_GAP = 34;
const GOLD_FORK_GAP = 170;
/** How long a cell lives where a window has no threat to put it under. */
const GOLD_PLAIN_LIFE = 100;

/**
 * One storm's ten gold cells: two in its calm opening, then eight in strikes' way: one alone, a pair, a fork (a pair in one
 * place and a lone cell in another at the same moment) and a pair in the fiercest part. A strike cell appears with its
 * threat's warning, on ground that threat will strike, and burns as it does.
 */
function stormGold3(mine: readonly StormThreat[], from: number, calmLife: number, minLife: number, r: (n: number) => number): StormCell[] {
  const out: StormCell[] = [];
  const spot = (): [number, number] => [(36 + r(STORM_W - 72)) * 256, (STORM_TOP + 46 + r(STORM_H - STORM_TOP - 92)) * 256];
  const inside = (x: number, y: number) => x >= 30 * 256 && x <= (STORM_W - 30) * 256 && y >= (STORM_TOP + 40) * 256 && y <= (STORM_H - 40) * 256;
  /** The strike cell a threat puts on a point, or null where it would burn too soon, too late or never. */
  const under = (th: StormThreat, x: number, y: number): StormCell | null => {
    if (!inside(x, y)) return null;
    const burn = stormStrikesAt(th, x, y);
    return burn && burn - th.t0 >= minLife && burn - th.t0 <= GOLD_LIFE_MAX ? { t0: th.t0, end: burn - 1, x, y } : null;
  };
  const beside = (x: number, y: number, way: number): [number, number] => [x + (way === 0 ? GOLD_PAIR_GAP : way === 1 ? -GOLD_PAIR_GAP : 0) * 256, y + (way === 2 ? GOLD_PAIR_GAP : way === 3 ? -GOLD_PAIR_GAP : 0) * 256];
  const apart = (c: StormCell, x: number, y: number) => {
    const dx = (c.x - x) >> 8;
    const dy = (c.y - y) >> 8;
    return dx * dx + dy * dy >= GOLD_FORK_GAP * GOLD_FORK_GAP;
  };
  for (let i = 0; i < 2; i++) {
    const [x, y] = spot();
    const t0 = from + 50 + i * 150 + r(40);
    out.push({ t0, end: t0 + calmLife, x, y });
  }
  for (const [a, b, count, lone] of GOLD_WINDOWS) {
    const hosts = mine.filter((th) => th.k !== STORM_ORB && th.t0 >= from + a && th.t0 < from + b);
    const put: StormCell[] = [];
    let host: StormThreat | null = null;
    for (let tries = 0; tries < 60 && !put.length && hosts.length; tries++) {
      const th = hosts[r(hosts.length)]!;
      const [x, y] = spot();
      const one = under(th, x, y);
      if (!one) continue;
      if (count === 2) {
        // A pair: a second cell beside the first, on ground the same threat strikes.
        const turn = r(4);
        let two: StormCell | null = null;
        for (let d = 0; d < 4 && !two; d++) two = under(th, ...beside(x, y, (turn + d) & 3));
        if (!two) continue;
        put.push(one, two);
      } else put.push(one);
      host = th;
    }
    if (!put.length) {
      const [x, y] = spot();
      const t0 = from + a + r(b - a - GOLD_PLAIN_LIFE);
      put.push({ t0, end: t0 + GOLD_PLAIN_LIFE, x, y });
      if (count === 2) put.push({ t0, end: t0 + GOLD_PLAIN_LIFE, x: x + (x < (STORM_W / 2) * 256 ? GOLD_PAIR_GAP : -GOLD_PAIR_GAP) * 256, y });
    }
    if (lone) {
      const first = put[0]!;
      let other: StormCell | null = null;
      let [x, y] = spot();
      for (let tries = 0; tries < 40 && !other; tries++) {
        if (apart(first, x, y)) other = host ? under(host, x, y) : null;
        if (!other) [x, y] = spot();
      }
      for (let tries = 0; tries < 20 && !other && !apart(first, x, y); tries++) [x, y] = spot();
      put.push(other ?? { t0: first.t0, end: first.end, x, y });
    }
    out.push(...put);
  }
  return out;
}

/* ================================ Geometry ================================ */

/** Where a threat is at `tick` (the orb's centre, the ring's radius, the wall's row), all 1/256 px. */
export function stormThreatAt(th: StormThreat, tick: number): { x: number; y: number; rad: number } {
  if (th.k === STORM_ORB) {
    const n = Math.max(0, tick - th.go);
    return { x: th.x + th.vx * n, y: th.y + th.vy * n, rad: 0 };
  }
  if (th.k === STORM_RING) return { x: th.x, y: th.y, rad: Math.min(th.w, Math.max(0, tick - th.go) * th.vy), };
  if (th.k === STORM_WALL) return { x: th.x, y: th.y + Math.max(0, tick - th.go) * th.vy, rad: 0 };
  if (th.k === STORM_SWEEP) return { x: th.x + Math.max(0, tick - th.go) * th.vx, y: th.y, rad: 0 };
  if (th.k === STORM_CLOSE) return { x: th.x, y: th.y, rad: Math.max(th.vx, th.w - Math.max(0, tick - th.go) * th.vy) };
  return { x: th.x, y: 0, rad: 0 };
}

/** True while the threat can hit (from `go` to `end`). */
export function stormLive(th: StormThreat, tick: number): boolean {
  return tick >= th.go && tick <= th.end;
}

/** Distance from a point to an axis-aligned box (1/256 px), through isqrt. */
function boxDist(px: number, py: number, x0: number, y0: number, x1: number, y1: number): number {
  const dx = px < x0 ? x0 - px : px > x1 ? px - x1 : 0;
  const dy = py < y0 ? y0 - py : py > y1 ? py - y1 : 0;
  if (dx === 0) return dy;
  if (dy === 0) return dx;
  return isqrt(dx * dx + dy * dy);
}

/**
 * The spark's clearance from a live threat's edge at `tick`, in 1/256 px: 0 or less is touching it. The drawn shapes
 * are exactly these (the bounds rule): the bolt's strip, the orb's circle, the ring's band, the wall's two bars.
 */
export function stormClear(th: StormThreat, tick: number, px: number, py: number): number {
  const sr = STORM_SPARK_R * 256;
  if (th.k === STORM_BOLT) return Math.abs(px - th.x) - (th.w * 128 + sr);
  const at = stormThreatAt(th, tick);
  if (th.k === STORM_ORB) {
    const dx = px - at.x;
    const dy = py - at.y;
    return isqrt(dx * dx + dy * dy) - (STORM_ORB_R * 256 + sr);
  }
  if (th.k === STORM_RING || th.k === STORM_CLOSE) {
    const dx = px - th.x;
    const dy = py - th.y;
    return Math.abs(isqrt(dx * dx + dy * dy) - at.rad) - (STORM_RING_TH * 128 + sr);
  }
  if (th.k === STORM_LANES) {
    const rows = th.x === 1;
    const p = rows ? py : px;
    let best = Number.MAX_SAFE_INTEGER;
    for (let i = 0; i < STORM_LANE_COUNT; i++) {
      if (!(th.w & (1 << i))) continue;
      const [a, b] = stormLaneBand(rows, i);
      best = Math.min(best, Math.max(a - p, p - b));
    }
    return best - sr;
  }
  const half = STORM_WALL_TH * 128;
  if (th.k === STORM_SWEEP) {
    const gapT = th.y - th.w * 128;
    const gapB = th.y + th.w * 128;
    const top = boxDist(px, py, at.x - half, -sr * 4, at.x + half, gapT);
    const bottom = boxDist(px, py, at.x - half, gapB, at.x + half, STORM_H * 256 + sr * 4);
    return Math.min(top, bottom) - sr;
  }
  const gapL = th.x - th.w * 128;
  const gapR = th.x + th.w * 128;
  const left = boxDist(px, py, -sr * 4, at.y - half, gapL, at.y + half);
  const right = boxDist(px, py, gapR, at.y - half, (STORM_W * 256) + sr * 4, at.y + half);
  return Math.min(left, right) - sr;
}

/** A close call looks back this many ticks (0.25 s): the threat must have been going to hit the spot you left. */
export const STORM_DODGE_TICKS = 15;

/**
 * A close call at `tick` (the sim's one rule, and the oracle's): the threat is lethal now (the caller checks), misses
 * the spark by less than `margin` px without touching it, and would have hit where the spark was STORM_DODGE_TICKS
 * ago (`ox`, `oy`), so the spark got out of its way at the last moment.
 */
export function stormDodged(th: StormThreat, tick: number, px: number, py: number, ox: number, oy: number, margin: number): boolean {
  const clear = stormClear(th, tick, px, py);
  return clear > 0 && clear < margin * 256 && stormClear(th, tick, ox, oy) <= 0;
}

/** The spark one tick on toward its target, at most `speed` px (1/256 px in and out). */
export function stormMove(px: number, py: number, tx: number, ty: number, speed: number): { x: number; y: number } {
  const dx = tx - px;
  const dy = ty - py;
  const cap = speed * 256;
  const d2 = dx * dx + dy * dy;
  if (d2 <= cap * cap) return { x: tx, y: ty };
  const len = isqrt(d2);
  return { x: px + Math.trunc((dx * cap) / len), y: py + Math.trunc((dy * cap) / len) };
}

/** A target as the sim holds it: whole px, held inside the arena. */
export function stormClampTarget(x: number, y: number): { x: number; y: number } {
  return { x: clampInt(Math.trunc(x), ARENA_X0, ARENA_X1), y: clampInt(Math.trunc(y), ARENA_Y0, ARENA_Y1) };
}

/** The index of the first threat whose warning shows at or after `tick − span` (threats are sorted by t0). */
export function stormWindowFrom(plan: StormPlan, tick: number): number {
  const from = tick - plan.span;
  let lo = 0;
  let hi = plan.threats.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (plan.threats[mid]!.t0 < from) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/* ================================ State ================================ */

/** A threat's flags in the run: touched it, its close call counted, an orange spark spent on a hit. */
export const STORM_F_TOUCH = 1;
export const STORM_F_DONE = 4;
export const STORM_F_SPENT = 8;

/** A moment the renderer shows (display only, but deterministic): 1 hit, 2 close call, 3 gold cell, 4 struck down. */
export interface StormPop {
  t: number;
  k: number;
  x: number;
  y: number;
}

export interface StormState {
  rev: number;
  /** The level's name (absent = Normal) and its data. */
  level?: Level;
  lv: StormLevel;
  plan: StormPlan;
  tick: number;
  /** The engine PRNG's state after the deal (nothing random happens after init). */
  rng: number;
  /** The spark (1/256 px) and its target (whole px). */
  px: number;
  py: number;
  tx: number;
  ty: number;
  hits: number;
  /** Cover ticks left after a hit. */
  cover: number;
  closes: number;
  /** Gold cells taken, as a bitmask over the plan's cells, and their count. */
  got: number;
  cells: number;
  /** Per threat flags (STORM_F_*), in plan order. */
  tf: readonly number[];
  /** 0 running, 1 outlasted (the buzzer), 2 struck down. */
  ended: number;
  endTick: number;
  acted: number;
  /** The last few moments, newest last (the renderer's pops). */
  pops: readonly StormPop[];
  /** The tick of the last hit (−1000 before any). */
  hitTick: number;
  /** Where the spark was over the last STORM_DODGE_TICKS ticks (1/256 px, x then y), slot `tick % STORM_DODGE_TICKS`:
   * what a close call looks back at. */
  trail: readonly number[];
  /** stormRev 3 only: hits taken in the storm now on (`hits` stays the whole round's), the tick that struck the spark out
   * of it (0 while it is in), and the ticks lasted in each of the three storms. */
  down?: number;
  out?: number;
  lived?: readonly number[];
}

/** The spark is out until the next storm (stormRev 3). */
export function stormIsOut(state: StormState): boolean {
  return (state.out ?? 0) > 0;
}
/** The hits it can still take: the round's, or (stormRev 3) the storm's now on. */
export function stormHitsLeft(state: StormState): number {
  return Math.max(0, state.lv.hits - (state.down ?? state.hits));
}
/** The gold cells a round deals. */
export function stormCellsDealt(rev: number): number {
  return rev >= STORM_REV_THREE ? STORM_THREE_CELLS : STORM_CELLS;
}

export function stormInit(seed: number, levelName?: Level | null, rev: StormRev = STORM_REV): StormState {
  const level = stormLevelOf(levelName);
  const lv = stormThree(rev) ? { ...STORM_LEVELS[level], hits: stormThreeAt(level, rev).hits } : STORM_LEVELS[level];
  const plan = stormThree(rev) ? stormPlan3(seed, level, rev) : stormPlan(seed, level);
  const sx = STORM_START_X;
  const sy = STORM_START_Y;
  return {
    rev,
    ...(level === "normal" ? {} : { level }),
    lv,
    plan: { threats: plan.threats, cells: plan.cells, span: plan.span },
    tick: 0,
    rng: plan.rng,
    px: sx * 256,
    py: sy * 256,
    tx: sx,
    ty: sy,
    hits: 0,
    cover: 0,
    closes: 0,
    got: 0,
    cells: 0,
    tf: new Array<number>(plan.threats.length).fill(0),
    ended: 0,
    endTick: 0,
    acted: 0,
    pops: [],
    hitTick: -1000,
    trail: new Array<number>(STORM_DODGE_TICKS * 2).fill(0).map((_, i) => (i & 1 ? sy * 256 : sx * 256)),
    ...(stormThree(rev) ? { down: 0, out: 0, lived: [0, 0, 0] } : {}),
  };
}

function pushPop(pops: readonly StormPop[], pop: StormPop): StormPop[] {
  const out = pops.length >= 8 ? pops.slice(pops.length - 7) : pops.slice();
  out.push(pop);
  return out;
}

export function stormStep(state: StormState, input: ArcadeInputEvent | null): StormState {
  if (state.ended) return state;
  if (stormThree(state.rev)) return stormStep3(state, input);
  const tick = state.tick + 1;
  let tx = state.tx;
  let ty = state.ty;
  let acted = state.acted;
  if (input && input.k === STORM_INPUT_TARGET) {
    const t = stormClampTarget(input.a, input.b);
    tx = t.x;
    ty = t.y;
    acted = 1;
  }
  const moved = stormMove(state.px, state.py, tx * 256, ty * 256, state.lv.speed);
  const px = moved.x;
  const py = moved.y;
  // Where the spark was STORM_DODGE_TICKS ago, then this tick's place in its slot.
  const slot = (tick % STORM_DODGE_TICKS) * 2;
  const ox = state.trail[slot]!;
  const oy = state.trail[slot + 1]!;
  const trail = state.trail.slice();
  trail[slot] = px;
  trail[slot + 1] = py;
  let cover = state.cover > 0 ? state.cover - 1 : 0;
  let hits = state.hits;
  let closes = state.closes;
  let pops: readonly StormPop[] = state.pops;
  let tf: number[] | null = null;
  let hitTick = state.hitTick;
  const plan = state.plan;
  let hitNow = false;

  for (let i = stormWindowFrom(plan, tick); i < plan.threats.length; i++) {
    const th = plan.threats[i]!;
    if (th.t0 > tick) break;
    if (!stormLive(th, tick)) continue;
    const before = (tf ?? state.tf)[i]!;
    if (before & STORM_F_SPENT) continue;
    let f = before;
    const clear = stormClear(th, tick, px, py);
    if (clear <= 0) {
      f |= STORM_F_TOUCH;
      if (cover === 0 && !hitNow) {
        hitNow = true;
        if (th.k === STORM_ORB) f |= STORM_F_SPENT;
      }
    } else if (!(f & (STORM_F_DONE | STORM_F_TOUCH)) && stormDodged(th, tick, px, py, ox, oy, state.lv.margin)) {
      // A close call: once a threat, only in its lethal frames, never after touching it.
      f |= STORM_F_DONE;
      closes += 1;
      pops = pushPop(pops, { t: tick, k: 2, x: px >> 8, y: py >> 8 });
    }
    if (f !== before) {
      if (!tf) tf = state.tf.slice();
      tf[i] = f;
    }
  }
  if (hitNow) {
    hits += 1;
    cover = STORM_COVER_TICKS;
    hitTick = tick;
    pops = pushPop(pops, { t: tick, k: hits >= state.lv.hits ? 4 : 1, x: px >> 8, y: py >> 8 });
  }

  let got = state.got;
  let cells = state.cells;
  const reach = (STORM_CELL_R + STORM_SPARK_R) * 256;
  for (let c = 0; c < plan.cells.length; c++) {
    const cell = plan.cells[c]!;
    if (tick < cell.t0 || tick > cell.end || got & (1 << c)) continue;
    const dx = px - cell.x;
    const dy = py - cell.y;
    if (dx * dx + dy * dy < reach * reach) {
      got |= 1 << c;
      cells += 1;
      pops = pushPop(pops, { t: tick, k: 3, x: cell.x >> 8, y: cell.y >> 8 });
    }
  }

  let ended = 0;
  let endTick = 0;
  if (hits >= state.lv.hits) {
    ended = 2;
    endTick = tick;
  } else if (tick >= STORM_RUN_TICKS) {
    ended = 1;
    endTick = tick;
  }
  return { ...state, tick, tx, ty, px, py, cover, hits, closes, got, cells, tf: tf ?? state.tf, ended, endTick, acted, pops, hitTick, trail };
}

/**
 * One tick of stormRev 3: the same spark, hits, cover and gold, in three storms. Struck out, the spark is gone (it neither
 * moves nor collects, and a drag does nothing) until the storm ends; on that tick everyone out stands at the start place,
 * and everyone's hits are full. Out of the last storm the round is over.
 */
function stormStep3(state: StormState, input: ArcadeInputEvent | null): StormState {
  const tick = state.tick + 1;
  const storm = stormThreeOf(tick);
  const acted = input && input.k === STORM_INPUT_TARGET ? 1 : state.acted;
  const turn = tick === (storm + 1) * STORM_THREE_TICKS && tick < STORM_RUN_TICKS;
  if (state.out) {
    if (!turn) return { ...state, tick, acted };
    const x = STORM_START_X * 256;
    const y = STORM_START_Y * 256;
    return {
      ...state, tick, acted, out: 0, down: 0, px: x, py: y, tx: STORM_START_X, ty: STORM_START_Y, cover: STORM_COVER_TICKS, hitTick: -1000,
      trail: state.trail.map((_, i) => (i & 1 ? y : x)),
    };
  }
  let tx = state.tx;
  let ty = state.ty;
  if (input && input.k === STORM_INPUT_TARGET) {
    const t = stormClampTarget(input.a, input.b);
    tx = t.x;
    ty = t.y;
  }
  const { x: px, y: py } = stormMove(state.px, state.py, tx * 256, ty * 256, state.lv.speed);
  const slot = (tick % STORM_DODGE_TICKS) * 2;
  const ox = state.trail[slot]!;
  const oy = state.trail[slot + 1]!;
  const trail = state.trail.slice();
  trail[slot] = px;
  trail[slot + 1] = py;
  let cover = state.cover > 0 ? state.cover - 1 : 0;
  let hits = state.hits;
  let down = state.down ?? 0;
  let closes = state.closes;
  let pops: readonly StormPop[] = state.pops;
  let tf: number[] | null = null;
  let hitTick = state.hitTick;
  const plan = state.plan;
  let hitNow = false;
  for (let i = stormWindowFrom(plan, tick); i < plan.threats.length; i++) {
    const th = plan.threats[i]!;
    if (th.t0 > tick) break;
    if (!stormLive(th, tick)) continue;
    const before = (tf ?? state.tf)[i]!;
    if (before & STORM_F_SPENT) continue;
    let f = before;
    if (stormClear(th, tick, px, py) <= 0) {
      f |= STORM_F_TOUCH;
      if (cover === 0 && !hitNow) {
        hitNow = true;
        if (th.k === STORM_ORB) f |= STORM_F_SPENT;
      }
    } else if (!(f & (STORM_F_DONE | STORM_F_TOUCH)) && stormDodged(th, tick, px, py, ox, oy, state.lv.margin)) {
      f |= STORM_F_DONE;
      closes += 1;
      pops = pushPop(pops, { t: tick, k: 2, x: px >> 8, y: py >> 8 });
    }
    if (f !== before) {
      if (!tf) tf = state.tf.slice();
      tf[i] = f;
    }
  }
  if (hitNow) {
    hits += 1;
    down += 1;
    cover = STORM_COVER_TICKS;
    hitTick = tick;
    pops = pushPop(pops, { t: tick, k: down >= state.lv.hits ? 4 : 1, x: px >> 8, y: py >> 8 });
  }
  let got = state.got;
  let cells = state.cells;
  const reach = (STORM_CELL_R + STORM_SPARK_R) * 256;
  for (let c = storm * STORM_THREE_CELLS_A_STORM; c < (storm + 1) * STORM_THREE_CELLS_A_STORM; c++) {
    const cell = plan.cells[c]!;
    if (tick < cell.t0 || tick > cell.end || got & (1 << c)) continue;
    const dx = px - cell.x;
    const dy = py - cell.y;
    if (dx * dx + dy * dy < reach * reach) {
      got |= 1 << c;
      cells += 1;
      pops = pushPop(pops, { t: tick, k: 3, x: cell.x >> 8, y: cell.y >> 8 });
    }
  }
  const lived = state.lived!.map((n, i) => (i === storm ? n + 1 : n));
  let out = down >= state.lv.hits ? tick : 0;
  let ended = 0;
  if (out && storm === STORM_THREE_STORMS - 1) ended = 2;
  else if (tick >= STORM_RUN_TICKS) ended = 1;
  if (turn) {
    // The storm is over: everyone's hits are full again.
    down = 0;
    out = 0;
  }
  return { ...state, tick, tx, ty, px, py, cover, hits, down, out, lived, closes, got, cells, tf: tf ?? state.tf, ended, endTick: ended ? tick : 0, acted, pops, hitTick, trail };
}

/* ================================ Scoring ================================ */

export const STORM_CORE_MAX = 100;
export const STORM_CELLS_MAX = 40;
export const STORM_CLOSE_MAX = 40;
export const STORM_CLOSE_EACH = 4;
export const STORM_UNTOUCHED_MAX = 20;

export const STORM_STD_SPEC: StdSpec = {
  field: "stormRev",
  rev: STORM_REV,
  parts: [
    { key: "core", label: "Survived", max: STORM_CORE_MAX, of: STORM_RUN_TICKS, item: "tick", how: "every second you last counts the same, all of it at the full 90 seconds" },
    { key: "cells", label: "Gold cells", max: STORM_CELLS_MAX, of: STORM_CELLS, item: "gold cell", how: `${STORM_CELLS_MAX / STORM_CELLS} for each of the ${STORM_CELLS} cells` },
    { key: "close", label: "Close calls", max: STORM_CLOSE_MAX, of: STORM_CLOSE_MAX / STORM_CLOSE_EACH, item: "close call", how: `${STORM_CLOSE_EACH} for each threat you get out of the way of at the last moment` },
    { key: "untouched", label: "Untouched", max: STORM_UNTOUCHED_MAX, of: 1, item: "run", how: "outlast the storm without a single hit" },
  ],
};

/** stormRev 2's parts (22 Dec 2026): Survived 140 + Gold cells 40 + Untouched 20 = 200. */
export const STORM_CORE_MAX_V2 = 140;

export const STORM_STD_SPEC_V2: StdSpec = {
  field: "stormRev",
  rev: STORM_REV_SURVIVAL,
  parts: [
    { key: "core", label: "Survived", max: STORM_CORE_MAX_V2, of: STORM_RUN_TICKS, item: "tick", how: "every second you last counts the same, all of it at the full 90 seconds" },
    { key: "cells", label: "Gold cells", max: STORM_CELLS_MAX, of: STORM_CELLS, item: "gold cell", how: `${STORM_CELLS_MAX / STORM_CELLS} for each of the ${STORM_CELLS} cells` },
    { key: "untouched", label: "Untouched", max: STORM_UNTOUCHED_MAX, of: 1, item: "run", how: "outlast the storm without a single hit" },
  ],
};

/** stormRev 3's parts (26 Dec 2026): Survived 90 (30 a storm) + Gold cells 90 + Untouched 20 = 200. */
export const STORM_CORE_MAX_V3 = 90;
export const STORM_CELLS_MAX_V3 = 90;

export const STORM_STD_SPEC_V3: StdSpec = {
  field: "stormRev",
  rev: STORM_REV_THREE,
  parts: [
    { key: "core", label: "Survived", max: STORM_CORE_MAX_V3, of: STORM_RUN_TICKS, item: "tick", how: "every second you last counts the same, 30 for each of the three storms" },
    { key: "cells", label: "Gold cells", max: STORM_CELLS_MAX_V3, of: STORM_THREE_CELLS, item: "gold cell", how: `${STORM_CELLS_MAX_V3 / STORM_THREE_CELLS} for each of the ${STORM_THREE_CELLS} cells` },
    { key: "untouched", label: "Untouched", max: STORM_UNTOUCHED_MAX, of: 1, item: "run", how: "last all three storms without a single hit" },
  ],
};

/** stormRev 4's parts (2 Jan 2027): stormRev 3's with more on staying out of the way, paid by the hit. */
export const STORM_CORE_MAX_V4 = 80;
export const STORM_UNTOUCHED_MAX_V4 = 30;
export const STORM_HIT_COSTS = 6;

export const STORM_STD_SPEC_V4: StdSpec = {
  field: "stormRev",
  rev: STORM_REV_KINDER,
  parts: [
    { key: "core", label: "Survived", max: STORM_CORE_MAX_V4, of: STORM_RUN_TICKS, item: "tick", how: "every second you last counts the same, over the three storms" },
    STORM_STD_SPEC_V3.parts[1]!,
    { key: "untouched", label: "Untouched", max: STORM_UNTOUCHED_MAX_V4, of: 1, item: "run", how: `be in at the end of the last storm, less ${STORM_HIT_COSTS} for each hit you took` },
  ],
};

/** Ticks survived: the whole run once outlasted, the struck-down tick, else the tick reached. */
export function stormSurvived(state: StormState): number {
  if (state.lived) return state.lived.reduce((a, b) => a + b, 0);
  return state.ended ? state.endTick : state.tick;
}

/** Tenths of a second as "73.4 s" (integer maths). */
export function stormSeconds(ticks: number): string {
  const tenths = Math.floor(ticks / 6);
  return `${Math.floor(tenths / 10)}.${tenths % 10} s`;
}

export function stormStdParts(state: StormState): StdPart[] | null {
  if (!state || (state.rev !== STORM_REV && state.rev !== STORM_REV_SURVIVAL && !stormThree(state.rev))) return null;
  const survived = stormSurvived(state);
  const untouched = state.ended === 1 && state.hits === 0;
  if (state.rev === STORM_REV_KINDER) {
    const clean = state.ended === 1 ? Math.max(0, STORM_UNTOUCHED_MAX_V4 - STORM_HIT_COSTS * state.hits) : 0;
    return [
      stdPart(STORM_STD_SPEC_V4, "core", stdLine(STORM_CORE_MAX_V4, survived, STORM_RUN_TICKS), stormSeconds(survived)),
      stdPart(STORM_STD_SPEC_V4, "cells", stdLine(STORM_CELLS_MAX_V3, state.cells, STORM_THREE_CELLS), `${state.cells} of ${STORM_THREE_CELLS}`),
      stdPart(STORM_STD_SPEC_V4, "untouched", clean, untouched ? "no hits" : state.ended === 1 ? `${state.hits} hit${state.hits === 1 ? "" : "s"}` : "not outlasted"),
    ];
  }
  if (state.rev === STORM_REV_THREE) {
    const hits = state.hits ? `${state.hits} hit${state.hits === 1 ? "" : "s"}` : "not outlasted";
    return [
      stdPart(STORM_STD_SPEC_V3, "core", stdLine(STORM_CORE_MAX_V3, survived, STORM_RUN_TICKS), stormSeconds(survived)),
      stdPart(STORM_STD_SPEC_V3, "cells", stdLine(STORM_CELLS_MAX_V3, state.cells, STORM_THREE_CELLS), `${state.cells} of ${STORM_THREE_CELLS}`),
      stdPart(STORM_STD_SPEC_V3, "untouched", untouched ? STORM_UNTOUCHED_MAX : 0, untouched ? "no hits" : hits),
    ];
  }
  if (state.rev === STORM_REV_SURVIVAL) {
    const hits = state.hits ? `${state.hits} hit${state.hits === 1 ? "" : "s"}` : "not outlasted";
    return [
      stdPart(STORM_STD_SPEC_V2, "core", stdLine(STORM_CORE_MAX_V2, survived, STORM_RUN_TICKS), stormSeconds(survived)),
      stdPart(STORM_STD_SPEC_V2, "cells", stdLine(STORM_CELLS_MAX, state.cells, STORM_CELLS), `${state.cells} of ${STORM_CELLS}`),
      stdPart(STORM_STD_SPEC_V2, "untouched", untouched ? STORM_UNTOUCHED_MAX : 0, untouched ? "no hits" : hits),
    ];
  }
  return [
    stdPart(STORM_STD_SPEC, "core", stdLine(STORM_CORE_MAX, survived, STORM_RUN_TICKS), stormSeconds(survived)),
    stdPart(STORM_STD_SPEC, "cells", stdLine(STORM_CELLS_MAX, state.cells, STORM_CELLS), `${state.cells} of ${STORM_CELLS}`),
    stdPart(STORM_STD_SPEC, "close", stdEach(state.closes, STORM_CLOSE_EACH, STORM_CLOSE_MAX), `${state.closes} close call${state.closes === 1 ? "" : "s"}`),
    stdPart(STORM_STD_SPEC, "untouched", untouched ? STORM_UNTOUCHED_MAX : 0, untouched ? "no hits" : state.hits ? `${state.hits} hit${state.hits === 1 ? "" : "s"}` : "not outlasted"),
  ];
}

export function stormScore(state: StormState): number {
  return stdScore(stormStdParts(state) ?? [], Boolean(state.acted));
}

/** The parts' sum before the at-least-1 rule (the live HUD). */
export function stormPartsSum(state: StormState): number {
  return stdSum(stormStdParts(state) ?? []);
}

/* ============================== Checkpoints ============================== */

export const STORM_CHECKPOINT_INTERVAL = 300;
export const STORM_CHECKPOINT_KEYS = ["tick", "hits", "ended", "checksum"] as const;
export interface StormCheckpoint {
  tick: number;
  hits: number;
  ended: number;
  checksum: number;
}

export function stormChecksum(state: StormState): number {
  const three = state.lived ? [state.down ?? 0, state.out ?? 0, ...state.lived] : [];
  return hashInts([state.tick, state.px, state.py, state.tx, state.ty, state.hits, state.cover, state.closes, state.got, state.cells, state.ended, state.acted, ...three, ...state.tf]);
}

export function stormCheckpoint(state: StormState): StormCheckpoint {
  return { tick: state.tick, hits: state.hits, ended: state.ended, checksum: stormChecksum(state) };
}

/* ================================ Game ================================ */

export const STORM_INPUT_RANGES = [inputRange(STORM_INPUT_TARGET, [0, STORM_W], [0, STORM_H])] as const;

const games = new Map<string, ArcadeGame<StormState, ArcadeInputEvent | null>>();

/** The Storm at a level (Normal when absent) and revision (1 when absent): what the phone plays and the server replays. */
export function stormGameFor(levelName?: Level | null, rev: StormRev = STORM_REV): ArcadeGame<StormState, ArcadeInputEvent | null> {
  const level = stormLevelOf(levelName);
  const key = `${level}/${rev}`;
  let g = games.get(key);
  if (!g) {
    g = {
      key: "storm",
      runTicks: STORM_RUN_TICKS,
      init: (seed: number) => stormInit(seed, level, rev),
      step: stormStep,
      isOver: (state) => state.ended !== 0,
      score: stormScore,
      draw: () => {},
      inputRanges: STORM_INPUT_RANGES,
    };
    games.set(key, g);
  }
  return g;
}

export const stormGame = stormGameFor("normal");

/** Pixels from 1/256 px (whole, for logs and bots). */
export const stormPx = (units: number) => units >> 8;
/** Re-exported for scripts: px → 1/256 px. */
export const stormFp = fp;
