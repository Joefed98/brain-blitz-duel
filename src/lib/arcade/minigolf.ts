/**
 * Minigolf (`minigolf`, Sports group, 30 Oct 2026; docs/arcade-standard/minigolf.md): five holes in 120 s on a night
 * garden terrace, top down. Pull back from the ball to aim and set the power; let go to putt.
 *
 * Deterministic (engine.ts): the seed lays out the five holes at init (each from its own template, mirrored and nudged
 * by the seed) and nothing random happens after; the ball rolls in 1/256 px with integer friction, rails, logs,
 * boulders, planters, slopes and ponds. Each hole grows on the last: a straight, a dogleg, an S-bend, a split route
 * and a grand finale. Pars come with the puzzle (each hole's best proven route + 1, scripts/minigolf-bank.ts), so a
 * birdie is always possible.
 *
 * Rules: 6 strokes a hole on golfRev 1, par + 3 on golfRev 2 (mgStrokeLimit); the last that stays out ends the hole
 * with closeness credit. Water costs a stroke and puts
 * the ball back where it was played from. A hole holed moves on to the next tee after a short pause.
 *
 * Scoring (golfRev 1, the arcade standard; arcadeStandard.ts): Holes up to 120 (24 a hole holed; an unfinished hole up
 * to 20 by closeness to the cup, a straight line from the tee's distance to the cup), Par up to 40 (8 a hole: full at
 * par or better, falling evenly to 0 at the stroke limit), Under par up to 20 (4 a hole), Speed up to 20 (all five
 * holed: full by MINIGOLF_FULL_BY_S_V1, 0 at the buzzer). Together 200; any shot scores at least 1, no input 0.
 *
 * golfRev 2 (31 Oct 2026, crazy golf; the stamp rooms deal): the same five kinds of hole, now with the classic
 * obstacles (minigolfCourseV2): windmills whose four sails turn across a doorway on the sim tick (integer trig, a
 * seeded starting angle; time the putt through the gap), tunnels (a ball rolling over an entrance comes out of its exit
 * heading the exit's way with 7/8 of its speed), sand traps (strong friction), humped hills (a dome pushing away from its
 * top), banked curved walls (arcs of short segments) and castle gates (a wall with one archway); ramps are drawn raised.
 * The hardest putt is 9.6 px a tick (golfRev 1: 8). Same parts and rules; Speed full by MINIGOLF_FULL_BY_S. Every golfRev 2
 * change rolls through mgRollTickV2 and minigolfCourseV2, so golfRev 1's courses and replays are exactly as before.
 */
import { clampInt, fp, inputRange, isqrt, type ArcadeGame, type ArcadeInputEvent, type CanvasSize } from "./engine";
import { STD_MAX, stdFinal, stdLine, stdPart, stdSpeed, type StdPart, type StdSpec } from "./arcadeStandard";
import { bounceOff, bounceSeg, closestOnSeg, idiv, ilen, NORM_ONE, rollFriction, sumInts, type Seg, type SportsCheckpoint } from "./sportsKit";
import { ANG_FULL, icos, isin, TRIG_ONE } from "./trig";
import { buildHoleV3, type MgSwell, type MillSpeed } from "./minigolfHolesV3";
import { buildHoleV5, buildHoleV6, MG_PAD_ABSORB, MG_PAD_DEFLECT, MG_PAD_SPRING } from "./minigolfHolesV5";
export type { MgSwell };

/* ================================ Constants ================================ */

/** The stamp rooms deal: golfRev 2, crazy golf (31 Oct 2026). golfRev 1 (the classic garden course) still replays. */
export const MINIGOLF_REV = 2;
export const MINIGOLF_REV_CLASSIC = 1;
export const MINIGOLF_RUN_S = 120;
export const MINIGOLF_RUN_TICKS = MINIGOLF_RUN_S * 60;
export const MINIGOLF_HOLES = 5;
export const MINIGOLF_STROKE_LIMIT = 6;

/**
 * A hole's stroke limit: 6 on golfRev 1; par + 3 on golfRev 2 (31 Oct 2026), so a par-5 finale leaves as much
 * room for mistakes as a par 3. Reaching it ends the hole with closeness credit, as before.
 */
export function mgStrokeLimit(rev: number, par: number, level: MgLevel = "normal"): number {
  if (rev >= MINIGOLF_REV_AGREED) return par + MG_V6_TRIAL[level].over;
  if (rev >= MINIGOLF_REV_COURSE) return par + MG_LEVELS[level].over;
  return rev >= 2 ? par + 3 : MINIGOLF_STROKE_LIMIT;
}

/* ========================= golfRev 3: the overhaul ========================= */

/**
 * golfRev 3 (the Crazy Golf overhaul, 15 Nov 2026; the stamp rooms deal): five holes from the proven hole bank
 * (minigolfHolesV3.ts, one per slot, named by the puzzle's `holes`), a lofted chip beside the putt, uneven ground on the
 * last two holes, 90 s, and four levels. golfRev 1 and 2 roll, score and replay exactly as before.
 */
export const MINIGOLF_REV_COURSE = 3;
export const MINIGOLF_RUN_S_V3 = 90;
export const MINIGOLF_RUN_TICKS_V3 = MINIGOLF_RUN_S_V3 * 60;
/** A run's length in ticks for a revision. */
export function minigolfRunTicksFor(rev: number): number {
  return rev >= MINIGOLF_REV_COURSE ? MINIGOLF_RUN_TICKS_V3 : MINIGOLF_RUN_TICKS;
}

/** The four levels (the difficulty framework's names; Normal is what rated play and the Daily deal). */
export type MgLevel = "easy" | "normal" | "hard" | "expert";
export const MG_LEVEL_NAMES: readonly MgLevel[] = ["easy", "normal", "hard", "expert"];
export interface MgLevelRules {
  /** Strokes allowed over par (the stroke limit is par + over). */
  over: number;
  /** The windmills' sails (minigolfHolesV3.ts V3_MILL_SPINS). */
  mill: MillSpeed;
  /** Speed full by this many seconds. */
  fullByS: number;
  /** The aim preview drawn while aiming (display only): its share of the full line, and whether it shows the first bounce. */
  preview: number;
  bounce: boolean;
  /** Par is the best route itself (Hard, Expert); holing in a best-route par earns "Under par". */
  parIsBest: boolean;
  /** Par = the best route's strokes + parOver (Easy and Normal 2, Hard and Expert 0). */
  parOver: number;
  /** Extra hazards from the hole's template, and the slopes, hills and swells made stronger by this share (display and sim). */
  extras: boolean;
  slopeScale: number;
}
/**
 * Each level's rules (docs/design/game-reviews/sports.md, Crazy Golf "Difficulty"; tuned in docs/arcade-standard/minigolf.md
 * "golfRev 3"): Easy par + 4, slower sails and an aim line showing its first bounce; Normal par + 3 and a straight line;
 * Hard par + 3 and a shorter line; Expert par + 2, faster sails and the shortest line.
 */
export const MG_LEVELS: Readonly<Record<MgLevel, MgLevelRules>> = {
  easy: { over: 4, mill: "slow", fullByS: 60, preview: 1, bounce: true, parIsBest: false, parOver: 2, extras: false, slopeScale: 1 },
  normal: { over: 3, mill: "normal", fullByS: 53, preview: 1, bounce: false, parIsBest: false, parOver: 2, extras: false, slopeScale: 1 },
  hard: { over: 3, mill: "normal", fullByS: 24, preview: 0.35, bounce: false, parIsBest: true, parOver: 0, extras: true, slopeScale: 1.4 },
  expert: { over: 2, mill: "fast", fullByS: 22, preview: 0.2, bounce: false, parIsBest: true, parOver: 0, extras: true, slopeScale: 1.8 },
};
/** A stored puzzle's level (no field: Normal). */
export function mgLevelOf(raw: unknown): MgLevel {
  return raw === "easy" || raw === "hard" || raw === "expert" ? raw : "normal";
}

/** A chip carries from MG_CHIP_MIN_PX to MG_CHIP_MAX_PX (by power) over MG_CHIP_MIN_T to MG_CHIP_MAX_T ticks in the air. */
export const MG_CHIP_MIN_PX = 40;
export const MG_CHIP_MAX_PX = 180;
export const MG_CHIP_MIN_T = 20;
export const MG_CHIP_MAX_T = 42;
/** On landing a chip keeps MG_CHIP_LAND_KEEP/256 of its speed (it checks up and rolls a little). */
export const MG_CHIP_LAND_KEEP = 80;
/** A chip's peak height (px, display only: the shadow and the ball's lift). */
export const MG_CHIP_PEAK_PX = 26;

/** A chip's launch: velocity (units a tick) and its flight time (ticks), for an aim direction and a power. */
export function mgChipLaunch(dx: number, dy: number, power: number): { vx: number; vy: number; air: number } {
  const p = clampInt(Math.trunc(power), 1, MG_POWER_MAX);
  const carry = fp(MG_CHIP_MIN_PX) + idiv(fp(MG_CHIP_MAX_PX - MG_CHIP_MIN_PX) * p, MG_POWER_MAX);
  const air = MG_CHIP_MIN_T + idiv((MG_CHIP_MAX_T - MG_CHIP_MIN_T) * p, MG_POWER_MAX);
  const speed = idiv(carry, air);
  const l = ilen(dx, dy);
  if (l <= 0) return { vx: 0, vy: -speed, air };
  return { vx: idiv(dx * speed, l), vy: idiv(dy * speed, l), air };
}

/** The five holes of a golfRev 3 course: the puzzle's hole ids, one per slot, with the level's windmills. */
export function minigolfCourseV3(holes: readonly number[], level: MgLevel = "normal"): MgHole[] {
  return holes.slice(0, MINIGOLF_HOLES).map((id, i) => buildHoleV3(id, i, level));
}

/** The five holes of a golfRev 5 course: golfRev 3's ids, with the redundant obstacles cut and the landing pads laid. */
export function minigolfCourseV5(holes: readonly number[], level: MgLevel = "normal"): MgHole[] {
  return holes.slice(0, MINIGOLF_HOLES).map((id, i) => mgHoleV5(id, i, level));
}

/** One golfRev 5 hole (the scripts' and checks' way to build a hole on its own). */
export function mgHoleV5(id: number, index: number, level: MgLevel = "normal"): MgHole {
  return buildHoleV5(id, index, level, { wet: inWater, sand: inSand });
}

/** A golfRev 3 ball: position and velocity (units) and the ticks of flight left (0 on the ground). */
export interface MgBallV3 {
  x: number;
  y: number;
  vx: number;
  vy: number;
  air: number;
  /**
   * golfRev 5: 1 + the extra ticks while a spring's high hop is in the air (it meets only the fence), else 0 or absent.
   */
  hop?: number;
}

/** golfRev 3's roll tick result: golfRev 2's, plus a chip's landing, a ball over the cup's lip and a sand stop. */
export interface MgRollV3 extends MgRollV2 {
  landed: boolean;
  lip: boolean;
  sand: boolean;
  /** golfRev 5: the kind of pad the ball landed on this tick (MG_PAD_*), else absent. */
  pad?: number;
}

/* ===================== golfRev 5: landing surfaces and shortcuts ===================== */

/**
 * golfRev 5 (the signed Sports redesign, gallery #715, Dec 2026): Crazy Golf's par from a strong human-limit player's
 * score, the landing surfaces and shortcuts (minigolfHolesV5.ts), the redundant obstacles cut. golfRev 1–4 replay and
 * score exactly as before.
 */
export const MINIGOLF_REV_SIG = 5;
export { MG_PAD_ABSORB, MG_PAD_DEFLECT, MG_PAD_SPRING };
/** A landing pad (units): its kind (MG_PAD_*), centre and radius, and a deflect plate's kick (NORM_ONE). */
export interface MgPad {
  kind: number;
  x: number;
  y: number;
  r: number;
  dx: number;
  dy: number;
}
/** A spring's hop: this many ticks in the air, at least MG_SPRING_MIN_V (units a tick) along the chip's heading. */
export const MG_SPRING_T = 26;
export const MG_SPRING_MIN_V = fp(3);
/** A hop that would come down on a wall, a building or a tower flies on a tick at a time, at most this many. */
export const MG_HOP_EXTRA_MAX = 40;
/** A deflect plate keeps MG_DEFLECT_KEEP/256 of the landing speed (at least MG_DEFLECT_MIN_V), along its kick. */
export const MG_DEFLECT_KEEP = 230;
export const MG_DEFLECT_MIN_V = fp(3.5);

/* ===================== golfRev 6: the agreed gameplay decisions ===================== */

/**
 * golfRev 6 (22 Dec 2026, docs/gameplay/games/minigolf.md): a hole pays 24 for holing out and up to 16 for its target (par),
 * 4 less for each stroke over it; an unfinished hole pays up to 20 by how close the ball lies instead. No speed, shortcut
 * or hazard points. The ground pulls the same at every level (the physics never changes): the harder levels tighten the
 * landing pads, the hazards, the sails and the aim line. golfRev 1 to 5 replay and score exactly as before.
 */
export const MINIGOLF_REV_AGREED = 6;
export interface MgV6Trial {
  /** Strokes allowed over par. Easy's +4 is the stroke where the target's 16 has run down to nothing (the floor of 24). */
  over: number;
  /** A landing pad's radius (px): the landing zone. */
  padR: number;
}
/** golfRev 6's TRIAL values, all in one place for Joe's tuning (the sails and extra hazards a level: minigolfHolesV3.ts V3_LEVEL_BUILD). */
export const MG_V6_TRIAL: Readonly<Record<MgLevel, MgV6Trial>> = {
  easy: { over: 4, padR: 18 },
  normal: { over: 3, padR: 18 },
  hard: { over: 3, padR: 15 },
  expert: { over: 2, padR: 13 },
};
/**
 * golfRev 7 (23 Dec 2026, Joe: a club strikes the ball on every shot): golfRev 6's holes, levels and scoring with one
 * change to play. The stroke is let go on one tick (MG_SWING) and the club meets the ball MG7_STRIKE_TICKS later; from
 * there the ball runs exactly as golfRev 6's struck on that tick. The input log is unchanged. golfRev 1 to 6 replay as before.
 */
export const MINIGOLF_REV_CLUB = 7;
/**
 * golfRev 8 (2 Jan 2027, docs/arcade-standard/minigolf.md "golfRev 8"): golfRev 7's holes, pars, club and physics exactly. Only the points
 * move: holing out pays less, par pays more, and each stroke over par costs more the harder the level.
 */
export const MINIGOLF_REV_BUILD = 8;
/** golfRev 8's points (Trial): a hole holed, its par, and the most an unfinished hole can pay. */
export const MG_V8_HOLE_PTS = 16;
export const MG_V8_TARGET_PTS = 24;
export const MG_V8_CLOSE_PTS = 12;
export const MG_V8_STEP: Readonly<Record<"easy" | "normal" | "hard" | "expert", number>> = { easy: 6, normal: 8, hard: 10, expert: 18 };
/** Ticks from letting go to the club meeting the ball (0.1 s; TRIAL). */
export const MG7_STRIKE_TICKS = 6;
/** The target's points, what each stroke over it costs, and closeness kept in thousandths until the score's one rounding. */
export const MG_TARGET_PTS = 16;
export const MG_TARGET_STEP = 4;
export const MG_CLOSE_FINE = 1000;

/** The five holes of a golfRev 6 course. */
export function minigolfCourseV6(holes: readonly number[], level: MgLevel = "normal"): MgHole[] {
  return holes.slice(0, MINIGOLF_HOLES).map((id, i) => mgHoleV6(id, i, level));
}

/** One golfRev 6 hole (the scripts' and checks' way to build a hole on its own). */
export function mgHoleV6(id: number, index: number, level: MgLevel = "normal"): MgHole {
  return buildHoleV6(id, index, level, MG_V6_TRIAL[level].padR, { wet: inWater, sand: inSand });
}

/** The pad under a landing ball (its centre within the pad), or null. */
export function mgPadAt(h: MgHole, x: number, y: number): MgPad | null {
  for (const p of h.pads ?? []) if (ilen(x - p.x, y - p.y) <= p.r) return p;
  return null;
}

/** Whether a hop may come down at (x, y): clear of every solid edge, building and tall round thing. */
function hopClear(h: MgHole, x: number, y: number): boolean {
  const br = fp(MG_BALL_R);
  for (const s of h.segs) {
    const c = closestOnSeg(s, x, y);
    if (ilen(x - c.x, y - c.y) <= br + s.r + fp(1)) return false;
  }
  for (const c of h.planters) if (ilen(x - c.x, y - c.y) <= br + c.r + fp(1)) return false;
  for (const c of h.rocks) if (ilen(x - c.x, y - c.y) <= br + c.r + fp(1)) return false;
  for (const g of h.gates ?? []) for (const b of g.boxes ?? []) if (x >= b.x0 - br && x <= b.x1 + br && y >= b.y0 - br && y <= b.y1 + br) return false;
  return true;
}

/** Swells' push at (x, y) (units a tick², mutates v). */
function swellPush(h: MgHole, b: { x: number; y: number; vx: number; vy: number }): void {
  for (const w of h.swells ?? []) {
    const dx = b.x - w.x;
    const dy = b.y - w.y;
    const d = ilen(dx, dy);
    if (d <= 0 || d >= w.r) continue;
    const mag = idiv(4 * w.k * d * (w.r - d), w.r * w.r);
    if (mag === 0) continue;
    b.vx += idiv(mag * dx, d);
    b.vy += idiv(mag * dy, d);
  }
}

/**
 * One tick of a golfRev 3 ball on hole h (mutates b), `tick` the sim tick (the sails' angle). In the air (b.air > 0)
 * the ball moves in four substeps meeting only the tall things (the fence, gates, windmill houses and their sails,
 * banked curves, planters), then on its last air tick it lands: keeping MG_CHIP_LAND_KEEP/256 of its speed, in a pond
 * (water), in a bunker (stopped dead) or rolling on. On the ground it rolls exactly as golfRev 2's mgRollTickV2 and the
 * swells push it too. The sim and every script that searches shots roll through this one function.
 */
export function mgRollTickV3(h: MgHole, b: MgBallV3, rollTicks: number, tick: number): MgRollV3 {
  if (b.air > 0) {
    let hits = 0;
    let sail = false;
    const br = fp(MG_BALL_R);
    const mills = h.windmills ?? [];
    const feet = mills.map((m) => mgSails(m, tick));
    const high = (b.hop ?? 0) > 0;
    for (let i = 0; i < SUB; i++) {
      b.x += idiv(b.vx, SUB);
      b.y += idiv(b.vy, SUB);
      if (high) {
        // golfRev 5: a spring's hop is high: it meets only the fence.
        for (const s of h.fence ?? []) {
          const out = bounceSeg(b, s, br, MG_E_RAIL);
          if (out) {
            if (out.impact > 40) hits++;
            b.x = out.x;
            b.y = out.y;
            b.vx = out.vx;
            b.vy = out.vy;
          }
        }
        continue;
      }
      for (const s of h.tall ?? []) {
        const out = bounceSeg(b, s, br, s.r > 0 ? MG_E_LOG : MG_E_RAIL);
        if (out) {
          if (out.impact > 40) hits++;
          b.x = out.x;
          b.y = out.y;
          b.vx = out.vx;
          b.vy = out.vy;
        }
      }
      for (const c of h.planters) {
        const out = bounceOff(b, c.x, c.y, br + c.r, MG_E_PLANTER);
        if (out) {
          if (out.impact > 40) hits++;
          b.x = out.x;
          b.y = out.y;
          b.vx = out.vx;
          b.vy = out.vy;
        }
      }
      for (const fs of feet)
        for (const f of fs) {
          const impact = bounceSail(b, f, br);
          if (impact >= 0) {
            sail = true;
            if (impact > 40) hits++;
          }
        }
    }
    b.air -= 1;
    if (b.air > 0) return { hits, end: MG_END_NONE, sail, tunnel: false, landed: false, lip: false, sand: false };
    // golfRev 5: a hop never comes down on a wall, a building or a tower; it flies on a tick at a time.
    if (high && b.hop! <= MG_HOP_EXTRA_MAX && !hopClear(h, b.x, b.y)) {
      b.hop! += 1;
      b.air = 1;
      return { hits, end: MG_END_NONE, sail, tunnel: false, landed: false, lip: false, sand: false };
    }
    if (h.pads) b.hop = 0;
    // golfRev 5: a landing pad changes the landing.
    const pad = h.pads ? mgPadAt(h, b.x, b.y) : null;
    if (pad) {
      const v = ilen(b.vx, b.vy);
      if (pad.kind === MG_PAD_ABSORB) {
        b.vx = 0;
        b.vy = 0;
        mgApron(h, b);
        return { hits, end: MG_END_REST, sail, tunnel: false, landed: true, lip: false, sand: false, pad: pad.kind };
      }
      if (pad.kind === MG_PAD_SPRING) {
        const sp = Math.max(v, MG_SPRING_MIN_V);
        if (v > 0) {
          b.vx = idiv(b.vx * sp, v);
          b.vy = idiv(b.vy * sp, v);
        } else b.vy = -sp;
        b.air = MG_SPRING_T;
        b.hop = 1;
        return { hits, end: MG_END_NONE, sail, tunnel: false, landed: true, lip: false, sand: false, pad: pad.kind };
      }
      const sp = Math.max(idiv(v * MG_DEFLECT_KEEP, 256), MG_DEFLECT_MIN_V);
      b.vx = idiv(pad.dx * sp, NORM_ONE);
      b.vy = idiv(pad.dy * sp, NORM_ONE);
      return { hits, end: MG_END_NONE, sail, tunnel: false, landed: true, lip: false, sand: false, pad: pad.kind };
    }
    // Landing.
    b.vx = idiv(b.vx * MG_CHIP_LAND_KEEP, 256);
    b.vy = idiv(b.vy * MG_CHIP_LAND_KEEP, 256);
    if (inWater(h, b.x, b.y)) return { hits, end: MG_END_WATER, sail, tunnel: false, landed: true, lip: false, sand: false };
    if (inSand(h, b.x, b.y)) {
      b.vx = 0;
      b.vy = 0;
      mgApron(h, b);
      return { hits, end: MG_END_REST, sail, tunnel: false, landed: true, lip: false, sand: true };
    }
    if (ilen(b.vx, b.vy) <= MG_STOP_V) {
      b.vx = 0;
      b.vy = 0;
      mgApron(h, b);
      return { hits, end: MG_END_REST, sail, tunnel: false, landed: true, lip: false, sand: false };
    }
    return { hits, end: MG_END_NONE, sail, tunnel: false, landed: true, lip: false, sand: false };
  }
  // On the ground: golfRev 2's roll, with the swells' push before the friction and the lip noted (display only).
  const cupR = fp(MG_CUP_R - 2);
  const before = { x: b.x, y: b.y };
  const r = mgRollTickV2(h, b, rollTicks, tick);
  let lip = false;
  if (r.end === MG_END_NONE || r.end === MG_END_REST) {
    const near = (x: number, y: number) => (x - h.cup.x) * (x - h.cup.x) + (y - h.cup.y) * (y - h.cup.y) <= cupR * cupR;
    lip = near(b.x, b.y) || near((b.x + before.x) >> 1, (b.y + before.y) >> 1);
  }
  return { ...r, landed: false, lip, sand: false };
}

/** The world every hole is laid out in (world px); the holes grow inside it. */
export const MINIGOLF_W = 390;
export const MINIGOLF_H = 690;

export const MG_BALL_R = 5;
export const MG_CUP_R = 8;
/** The fastest a ball may cross the cup and still drop (px a tick, in units). */
export const MG_CAPTURE_V = fp(3.2);
/** A putt's speed from the softest to the hardest pull (units a tick). */
export const MG_MIN_V = fp(0.8);
export const MG_MAX_V = fp(8);
/** golfRev 2: the hardest putt about 20 % faster (9.6 px a tick). */
export const MG_MAX_V_V2 = fp(9.6);
/** Rolling friction: drag in 4096ths a tick and a constant slowing (units a tick). */
export const MG_DRAG = 96;
export const MG_DECEL = 6;
/** Below this speed a ball on a gentle slope stops. */
export const MG_STOP_V = 22;
/** Restitution (256ths): rails, logs, boulders, planters. */
export const MG_E_RAIL = 190;
export const MG_E_LOG = 205;
export const MG_E_ROCK = 150;
export const MG_E_PLANTER = 140;
/** Ticks between holing out and the next tee. */
export const MG_HOLE_PAUSE = 50;
/** A putt that has not stopped by this many ticks is stopped where it is. */
export const MG_ROLL_CAP = 720;
/** Substeps a tick (the ball never moves more than 3 px a substep). */
const SUB = 4;

/** Input kind 1: a putt. a, b = the aim direction (any length); c = power 1…1000. */
export const MG_INPUT_PUTT = 1;
export const MG_POWER_MAX = 1000;
export const MINIGOLF_INPUT_RANGES = [inputRange(MG_INPUT_PUTT, [-4096, 4096], [-4096, 4096], [1, MG_POWER_MAX])] as const;
/** Input kind 2 (golfRev 3): a lofted chip. a, b = the aim direction; c = power 1…1000 (the carry). */
export const MG_INPUT_CHIP = 2;
export const MINIGOLF_INPUT_RANGES_V3 = [
  inputRange(MG_INPUT_PUTT, [-4096, 4096], [-4096, 4096], [1, MG_POWER_MAX]),
  inputRange(MG_INPUT_CHIP, [-4096, 4096], [-4096, 4096], [1, MG_POWER_MAX]),
] as const;

export const MG_AIM = 0;
export const MG_ROLL = 1;
export const MG_PAUSE = 2;
export const MG_DONE = 3;
/** golfRev 7: the club on its way down to the ball. */
export const MG_SWING = 4;

/* ============================== The standard ============================== */

export const MG_HOLE_PTS = 24;
export const MG_CLOSE_PTS = 20;
export const MG_PAR_PTS = 8;
export const MG_UNDER_PTS = 4;
export const MG_SPEED_PTS = 20;
/**
 * Speed: full when all five are holed by this many seconds (the near-perfect skill-band median finish, measured with
 * scripts/arcade-skill-bands.ts minigolf --levels=near), 0 at the buzzer. golfRev 2: 53 s (52.9 s, 28 of 30 near-perfect
 * runs holing all five on the golfRev 2 bank with the par + 3 stroke limit, 31 Oct 2026; 51 s under the flat six).
 */
export const MINIGOLF_FULL_BY_S = 53;
/** golfRev 1's speed full-by (its near-perfect median, 30 Oct 2026). */
export const MINIGOLF_FULL_BY_S_V1 = 50;
/** Speed's full-by time for a revision (seconds). */
export function minigolfFullByS(rev: number, level: MgLevel = "normal"): number {
  if (rev >= MINIGOLF_REV_COURSE) return MG_LEVELS[level].fullByS;
  return rev >= 2 ? MINIGOLF_FULL_BY_S : MINIGOLF_FULL_BY_S_V1;
}

export const MINIGOLF_STD_SPEC: StdSpec = {
  field: "golfRev",
  rev: MINIGOLF_REV,
  parts: [
    { key: "core", label: "Holes", max: 120, of: MINIGOLF_HOLES, item: "hole", how: `${MG_HOLE_PTS} for each hole holed, or up to ${MG_CLOSE_PTS} by how close you get` },
    { key: "par", label: "Par", max: 40, of: MINIGOLF_HOLES, item: "hole", how: `${MG_PAR_PTS} for each hole in par or better, less for each stroke over` },
    { key: "under", label: "Under par", max: 20, of: MINIGOLF_HOLES, item: "hole", how: `${MG_UNDER_PTS} for each hole under par` },
    { key: "speed", label: "Speed", max: 20, of: 1, item: "finish", how: `hole all five within ${MINIGOLF_FULL_BY_S} s for all of it, falling to 0 at the buzzer` },
  ],
};

/**
 * golfRev 3's parts: the same four, Speed's full-by the level's (Normal's 53 s in the text; the help names the level's).
 */
export const MINIGOLF_STD_SPEC_V3: StdSpec = {
  ...MINIGOLF_STD_SPEC,
  rev: 3,
  parts: MINIGOLF_STD_SPEC.parts.map((p) =>
    p.key === "speed"
      ? { ...p, how: `hole all five within 53 s for all of it, falling to 0 at the buzzer` }
      : p.key === "under"
        ? { ...p, how: `${MG_UNDER_PTS} for each hole under par (on Hard and Expert, in par: par there is the best route)` }
        : p,
  ),
};

/**
 * golfRev 4's parts (D6): golfRev 3's four, the text naming Normal's own figures (MG_D6_FIGURES.normal: under par full at
 * four holes, the speed by 55 s).
 */
export const MINIGOLF_STD_SPEC_V4: StdSpec = {
  ...MINIGOLF_STD_SPEC_V3,
  rev: 4,
  parts: MINIGOLF_STD_SPEC_V3.parts.map((p) =>
    p.key === "speed"
      ? { ...p, how: `hole all five within 55 s for all of it, falling to 0 at the buzzer` }
      : p.key === "under"
        ? { ...p, how: `${(MG_UNDER_PTS * 5) / 4} for each hole under par, up to four` }
        : p,
  ),
};

/* ================================= Course ================================= */

export interface MgCircle {
  x: number;
  y: number;
  r: number;
}
export interface MgSlope {
  /** Box (units) and the pull it gives a rolling ball (units a tick², downhill). */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  ax: number;
  ay: number;
}
export interface MgHole {
  index: number;
  /** The kind of hole, for the art and the reveal. */
  shape: "straight" | "dogleg" | "sbend" | "split" | "grand";
  /** The fairway outline (units, x,y pairs, world space); its edges are the rails. */
  poly: number[];
  tee: { x: number; y: number };
  cup: { x: number; y: number };
  logs: Seg[];
  rocks: MgCircle[];
  planters: MgCircle[];
  ponds: MgCircle[];
  slopes: MgSlope[];
  /** Every solid edge (rails and logs) in one list, for the sim. */
  segs: Seg[];
  /** The tee's straight distance to the cup (units): an unfinished hole's closeness line. */
  reach: number;
  /** The hole's box in world px (for the art and the camera). */
  box: { x: number; y: number; w: number; h: number };
  /*
   * golfRev 2 (crazy golf) only: absent on golfRev 1's holes, so their course is exactly as it was dealt.
   */
  /** The revision whose physics roll this hole (2), absent on golfRev 1. */
  rev?: number;
  /** Walls across the fairway with one opening: castle gates (an archway) and the windmill's house (its doorway). */
  gates?: MgGate[];
  /** Windmills: four sails turning on a hub in a house's doorway (the angle from the sim tick). */
  windmills?: MgWindmill[];
  /** Tunnels: a ball rolling over an entrance comes out of its exit, heading the exit's way. */
  tunnels?: MgTunnel[];
  /** Sand traps (strong friction). */
  sands?: MgCircle[];
  /** Humped hills: a dome pushing a rolling ball away from its top. */
  hills?: MgHill[];
  /** Banked curved walls (arcs of short segments). */
  curves?: MgCurve[];
  /*
   * golfRev 3 (the Crazy Golf overhaul, 15 Nov 2026) only: absent on golfRev 1 and 2's holes.
   */
  /** Uneven ground (the last two holes): broad mounds and hollows (minigolfHolesV3.ts MgSwell). */
  swells?: MgSwell[];
  /** The solid edges a lofted chip still meets in the air (the fence, gates, windmill houses and banked curves). */
  tall?: Seg[];
  /** Which pond (and bunker) each circle belongs to (the art draws each union as one shape). */
  pondGroups?: number[];
  sandGroups?: number[];
  /** The hole's catalogue id (minigolfHolesV3.ts). */
  holeId?: number;
  /** Loop-the-loops (golfRev 3): two ends; a ball rolling into either fast enough comes out of the other. */
  loops?: MgLoop[];
  /** Bridges over water (golfRev 3): no water inside their deck; their low side rails are in `segs`. */
  bridges?: MgBridge[];
  /** Castle towers (golfRev 3): round and tall, the last entries of `planters` (the sim meets them as planters). */
  towers?: MgCircle[];
  /** golfRev 5: the landing pads (minigolfHolesV5.ts) and the fence (the outline's rails, all a spring's hop meets). */
  pads?: MgPad[];
  fence?: Seg[];
}

/**
 * A loop-the-loop (golfRev 3): its two ends (units) and the heading from end A into it (NORM_ONE; from end B it is the
 * opposite). A ball whose centre comes within MG_LOOP_R of an end, moving into the loop at MG_LOOP_MIN_V or faster,
 * goes round and comes out of the other end, heading on, keeping 13/16 of its speed; slower, it climbs, stalls and
 * rolls back out, half its speed, reversed. Tall side rails (in `segs` and `tall`) close its lane between the ends.
 */
export interface MgLoop {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  dx: number;
  dy: number;
}
/** A bridge's deck (units): no water inside it. `across`: the deck runs along x (its rails along its long sides). */
export interface MgBridge {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export const MG_LOOP_R = 10;
export const MG_LOOP_MIN_V = fp(4.2);
/** A loop's lane is this wide (px): its rails sit half of it either side of the line between the ends. */
export const MG_LOOP_LANE = 26;

/**
 * golfRev 3's hazards are smooth shapes (Joe, 15 Nov 2026: "never clusters of circles"): each pond and bunker is the
 * level set of a field over its circles, Σ (r²/d²)² (a circle alone is exactly its circle; overlapping ones melt into
 * one smooth outline; the fourth power keeps far circles from flooding a ring's middle), the same integer sum for the sim
 * and the art. A ball is in a bunker at a sum of 1 (4096ths) or more, and in water at 6/5 (about 2 px inside the drawn
 * edge of a 40 px pond, as golfRev 2's water was 2 px inside its circle), except on a bridge's deck. Each circle reaches
 * 3 radii (contributing nothing past it).
 */
export const MG_META_ONE = 4096;
export const MG_META_WATER = 4915;
export function mgMetaSum(cs: readonly MgCircle[], groups: readonly number[] | undefined, g: number, x: number, y: number): number {
  let sum = 0;
  for (let i = 0; i < cs.length; i++) {
    if ((groups?.[i] ?? i) !== g) continue;
    const c = cs[i]!;
    const dx = x - c.x;
    const dy = y - c.y;
    const d2 = dx * dx + dy * dy;
    const r2 = c.r * c.r;
    if (d2 >= 9 * r2) continue;
    // q = r²/d² in 4096ths (capped well inside 2^53 when squared); the circle's part is q² in 4096ths.
    const q = Math.min(Math.trunc((r2 * MG_META_ONE) / Math.max(d2, 1)), 64 * MG_META_ONE);
    sum += Math.trunc((q * q) / MG_META_ONE);
    if (sum > 8 * MG_META_ONE) return sum;
  }
  return sum;
}
function metaIn(cs: readonly MgCircle[], groups: readonly number[] | undefined, x: number, y: number, at: number): boolean {
  const seen: number[] = [];
  for (let i = 0; i < cs.length; i++) {
    const g = groups?.[i] ?? i;
    if (seen.includes(g)) continue;
    seen.push(g);
    if (mgMetaSum(cs, groups, g, x, y) >= at) return true;
  }
  return false;
}
/** golfRev 3: is (x, y) in water (a pond's smooth shape, not on a bridge)? */
export function mgInWaterV3(h: MgHole, x: number, y: number): boolean {
  for (const b of h.bridges ?? []) if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) return false;
  return metaIn(h.ponds, h.pondGroups, x, y, MG_META_WATER);
}
/** golfRev 3: is (x, y) in a bunker (its smooth shape)? */
export function mgInSandV3(h: MgHole, x: number, y: number): boolean {
  return metaIn(h.sands ?? [], h.sandGroups, x, y, MG_META_ONE);
}
/** A hole's water and sand tests: golfRev 3's smooth shapes, else golfRev 1 and 2's circles (unchanged). */
function inWater(h: MgHole, x: number, y: number): boolean {
  if (h.rev === 3) return mgInWaterV3(h, x, y);
  for (const p of h.ponds) if (inCircle(p, x, y, fp(2))) return true;
  return false;
}
function inSand(h: MgHole, x: number, y: number): boolean {
  if (h.rev === 3) return mgInSandV3(h, x, y);
  return (h.sands ?? []).some((c) => inCircle(c, x, y));
}

/** A wall from a to b (units) with one opening of half-width `half` centred at c; its two pieces are in `segs`. */
export interface MgGate {
  kind: "castle" | "mill";
  ax: number;
  ay: number;
  bx: number;
  by: number;
  cx: number;
  cy: number;
  half: number;
  /** True when the wall runs across the hole (along x). */
  across: boolean;
  segs: Seg[];
  /**
   * golfRev 3 (round 2 of the overhaul): the buildings on the wall, solid in the sim (their outlines are in `segs`
   * after the two wall pieces): a windmill's house either side of its doorway, a castle's keep. Boxes in units.
   */
  boxes?: { x0: number; y0: number; x1: number; y1: number }[];
}

/** A windmill's hub (units), its turn (angle units a tick, ± by the mirror), the angle at tick 0 and its wall's line. */
export interface MgWindmill {
  x: number;
  y: number;
  spin: number;
  phase: number;
  /** The sails' turn in 4096ths of a radian a tick (the surface speed for the bounce), signed as `spin`. */
  w4096: number;
  across: boolean;
  /** golfRev 3: the hub's height above the doorway and the sails' width (px); MG_MILL_H and MG_SAIL_W when absent. */
  h?: number;
  sw?: number;
}

/** A tunnel: entrance centre, exit centre (units) and the exit's heading (NORM_ONE). */
export interface MgTunnel {
  x: number;
  y: number;
  ox: number;
  oy: number;
  dx: number;
  dy: number;
}

/** A hill: centre and radius (units); `k` is its push at the rim (units a tick², falling to 0 at the top). */
export interface MgHill {
  x: number;
  y: number;
  r: number;
  k: number;
}

/** A banked curved wall: centre and radius (units), angles (ANG units) and its segments. */
export interface MgCurve {
  x: number;
  y: number;
  r: number;
  a0: number;
  a1: number;
  segs: Seg[];
}

/** A tiny integer PRNG for the deal only (mulberry32); play never draws. */
function dealRng(seed: number): (n: number) => number {
  let a = seed >>> 0;
  return (n: number) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return n <= 1 ? 0 : ((t ^ (t >>> 14)) >>> 0) % n;
  };
}

interface Template {
  shape: MgHole["shape"];
  w: number;
  h: number;
  poly: number[];
  tee: [number, number];
  cup: [number, number];
  /** Cup nudge range (px, each way). */
  cupJig: number;
  /** Fixed timber walls inside the outline (never nudged): ends (px) and a spare field (0). */
  walls: [number, number, number, number, number][];
  /** Diagonal timber banks (nudged by the seed): ends (px) and a spare field (0). */
  logs: [number, number, number, number, number][];
  rocks: [number, number, number][];
  planters: [number, number, number][];
  ponds: [number, number, number][];
  /** Slopes: box and direction (dx, dy in −1…1, downhill), strength 1–3. */
  slopes: [number, number, number, number, number, number, number][];
  /** Obstacle nudge range (px). */
  jig: number;
}

/**
 * The five holes, each bigger and longer than the last (px, hole space; 30 Oct 2026, the longer course): a long lane
 * up a ramp through a boulder field, a long dogleg round a pond, a three-leg S-bend, two routes round an island pond
 * (a ramp one way, boulders the other) and a three-leg switchback finale. `walls` are fixed timber walls inside the
 * outline (never nudged); `logs` are the diagonal banks the seed nudges.
 */
const TEMPLATES: readonly Template[] = [
  {
    shape: "straight",
    w: 300,
    h: 520,
    poly: [0, 40, 40, 0, 260, 0, 300, 40, 300, 480, 260, 520, 40, 520, 0, 480],
    tee: [150, 482],
    cup: [150, 52],
    cupJig: 24,
    walls: [],
    logs: [[18, 200, 78, 150, 0], [282, 260, 222, 210, 0]],
    rocks: [[110, 340, 17], [200, 305, 16], [150, 395, 13]],
    planters: [[112, 92, 14], [188, 92, 14]],
    ponds: [],
    slopes: [[14, 150, 286, 245, 0, 1, 2], [14, 14, 286, 125, 1, 0, 1]],
    jig: 8,
  },
  {
    shape: "dogleg",
    w: 340,
    h: 580,
    poly: [0, 40, 40, 0, 300, 0, 340, 40, 340, 170, 300, 205, 150, 205, 150, 580, 0, 580],
    tee: [75, 545],
    cup: [292, 70],
    cupJig: 14,
    walls: [],
    logs: [[6, 90, 66, 16, 0]],
    rocks: [[60, 330, 15], [105, 420, 13]],
    planters: [[248, 48, 13], [262, 132, 12]],
    ponds: [[190, 140, 24]],
    slopes: [[8, 360, 142, 470, 0, 1, 2], [160, 10, 330, 195, 0, 1, 1]],
    jig: 6,
  },
  {
    shape: "sbend",
    w: 370,
    h: 620,
    poly: [0, 230, 220, 230, 220, 30, 250, 0, 340, 0, 370, 30, 370, 390, 150, 390, 150, 620, 0, 620],
    tee: [75, 585],
    cup: [300, 52],
    cupJig: 12,
    walls: [],
    logs: [[8, 300, 58, 240, 0], [362, 330, 318, 382, 0]],
    rocks: [[105, 480, 14], [290, 210, 14], [180, 320, 12]],
    planters: [[256, 74, 12], [346, 96, 12]],
    ponds: [[288, 330, 18]],
    slopes: [[226, 120, 364, 262, 0, 1, 2], [8, 400, 142, 560, 1, 0, 1]],
    jig: 5,
  },
  {
    shape: "split",
    w: 390,
    h: 660,
    poly: [0, 60, 60, 0, 330, 0, 390, 60, 390, 600, 330, 660, 60, 660, 0, 600],
    tee: [195, 625],
    cup: [195, 64],
    cupJig: 16,
    walls: [[195, 180, 195, 268, 0], [195, 432, 195, 540, 0]],
    logs: [[16, 560, 62, 610, 0], [374, 150, 330, 104, 0]],
    rocks: [[300, 310, 15], [282, 420, 14], [338, 365, 12]],
    planters: [[150, 104, 14], [240, 104, 14]],
    ponds: [[195, 350, 70]],
    slopes: [[14, 250, 120, 450, 0, 1, 2], [30, 14, 360, 150, -1, 0, 1]],
    jig: 5,
  },
  {
    shape: "grand",
    w: 390,
    h: 690,
    poly: [0, 40, 40, 0, 350, 0, 390, 40, 390, 650, 350, 690, 40, 690, 0, 650],
    tee: [55, 648],
    cup: [330, 100],
    cupJig: 8,
    walls: [[0, 460, 245, 460, 0], [150, 230, 390, 230, 0]],
    logs: [[310, 262, 365, 305, 0], [20, 420, 66, 376, 0]],
    rocks: [[180, 600, 14], [235, 545, 12], [120, 300, 12]],
    planters: [[288, 64, 13], [356, 150, 13], [232, 120, 11]],
    ponds: [[215, 350, 30], [80, 120, 22]],
    slopes: [[6, 240, 146, 452, 0, 1, 2], [10, 470, 384, 684, 0, 1, 1], [156, 8, 384, 222, 0, -1, 1]],
    jig: 4,
  },
];

/** The five holes for a seed: each template mirrored (or not) and nudged by the seed, placed in the world. */
export function minigolfCourse(seed: number): MgHole[] {
  const rnd = dealRng(seed ^ 0x51f15e);
  return TEMPLATES.map((t, index) => {
    const mirror = rnd(2) === 1;
    const ox = Math.floor((MINIGOLF_W - t.w) / 2);
    const oy = Math.floor((MINIGOLF_H - t.h) / 2);
    const mx = (x: number) => (mirror ? t.w - x : x);
    const jig = () => rnd(t.jig * 2 + 1) - t.jig;
    const P = (x: number, y: number) => ({ x: fp(ox + mx(x)), y: fp(oy + y) });
    const poly: number[] = [];
    const raw = t.poly;
    // A mirrored outline runs the other way round; the rails do not care.
    for (let i = 0; i < raw.length; i += 2) {
      const p = P(raw[i]!, raw[i + 1]!);
      poly.push(p.x, p.y);
    }
    const tee = P(t.tee[0], t.tee[1]);
    const cupJx = jig() * t.cupJig / Math.max(1, t.jig);
    const cup = P(t.cup[0] + Math.trunc(cupJx), t.cup[1] + Math.trunc((jig() * t.cupJig) / Math.max(1, t.jig * 3)));
    const walls: Seg[] = t.walls.map(([ax, ay, bx, by]) => {
      const a = P(ax, ay);
      const b = P(bx, by);
      return { ax: a.x, ay: a.y, bx: b.x, by: b.y, r: fp(5) };
    });
    const banks: Seg[] = t.logs.map(([ax, ay, bx, by]) => {
      const dx = jig();
      const dy = jig();
      const a = P(ax + dx, ay + dy);
      const b = P(bx + dx, by + dy);
      return { ax: a.x, ay: a.y, bx: b.x, by: b.y, r: fp(5) };
    });
    const logs = [...walls, ...banks];
    const circ = ([x, y, r]: [number, number, number]): MgCircle => {
      const p = P(x + jig(), y + jig());
      return { x: p.x, y: p.y, r: fp(r) };
    };
    const rocks = t.rocks.map(circ);
    const planters = t.planters.map(([x, y, r]) => {
      const p = P(x, y);
      return { x: p.x, y: p.y, r: fp(r) };
    });
    const ponds = t.ponds.map(([x, y, r]) => {
      const p = P(x + jig(), y + jig());
      return { x: p.x, y: p.y, r: fp(r) };
    });
    const slopes = t.slopes.map(([x0, y0, x1, y1, dx, dy, k]) => {
      const a = P(x0, y0);
      const b = P(x1, y1);
      const strength = 3 + k * 2;
      const sx = (mirror ? -dx : dx) * strength;
      const sy = dy * strength;
      return { x0: Math.min(a.x, b.x), y0: a.y, x1: Math.max(a.x, b.x), y1: b.y, ax: sx, ay: sy };
    });
    const segs: Seg[] = [];
    for (let i = 0; i < poly.length; i += 2) {
      const j = (i + 2) % poly.length;
      if (poly[i] === poly[j] && poly[i + 1] === poly[j + 1]) continue;
      segs.push({ ax: poly[i]!, ay: poly[i + 1]!, bx: poly[j]!, by: poly[j + 1]!, r: 0 });
    }
    segs.push(...logs);
    return {
      index,
      shape: t.shape,
      poly,
      tee,
      cup,
      logs,
      rocks,
      planters,
      ponds,
      slopes,
      segs,
      reach: ilen(cup.x - tee.x, cup.y - tee.y),
      box: { x: ox, y: oy, w: t.w, h: t.h },
    };
  });
}

/* ========================= golfRev 2: crazy golf ========================= */

/** Gate and windmill-house walls: half thickness (px). */
export const MG_GATE_R = 6;
/** Banked curved walls: half thickness (px) and pieces per arc. */
export const MG_CURVE_R = 4;
const CURVE_PIECES = 8;
/**
 * The windmill (a classic mill: its sails turn upright, in the plane of the house's wall, over the doorway): the
 * doorway's half-width (its centre to the wall's end, px). The hub stands MG_MILL_H above the doorway; a sail reaches
 * down to the ball only while it points within MG_MILL_PHI of straight down, and there its foot (MG_SAIL_W wide, a
 * capsule MG_SAIL_R thick across the wall's line) sweeps along the doorway at H·tan(angle) from its centre. The art
 * draws the sails as a cross MG_MILL_H beyond the wall (its lower sail crossing the line exactly at the foot) and
 * MG_SAIL_LEN long; MG_HUB_R is the drawn hub.
 */
export const MG_MILL_HALF = 42;
export const MG_MILL_H = 28;
export const MG_SAIL_W = 16;
export const MG_SAIL_LEN = 38;
export const MG_SAIL_R = 3;
export const MG_HUB_R = 6;
/** 39° in angle units (39 × 65536 ÷ 360). */
export const MG_MILL_PHI = 7099;
/** Four sails, a quarter turn every 64 ticks (angle units a tick): the doorway repeats every MG_MILL_PERIOD ticks. */
export const MG_MILL_SPIN = 256;
export const MG_MILL_SAILS = 4;
export const MG_MILL_PERIOD = ANG_FULL / MG_MILL_SAILS / MG_MILL_SPIN;
/** MG_MILL_SPIN in 4096ths of a radian a tick (256 × 2π ÷ 65536 × 4096 = 100.5). */
const MILL_W4096 = 101;
export const MG_E_SAIL = 150;
/** A ball whose centre comes within this of a tunnel's entrance drops in (px). */
export const MG_TUNNEL_R = 9;
/** A tunnel's exit keeps 7/8 of the speed, at least this (units a tick). */
export const MG_TUNNEL_MIN_V = fp(1.5);
/** Sand: drag in 4096ths a tick and a constant slowing (units a tick). */
export const MG_SAND_DRAG = 520;
export const MG_SAND_DECEL = 24;
/** A ball that stops in the doorway's line (where a sail's foot sweeps) is set down this far from it, on its side (px). */
export const MG_APRON = MG_SAIL_R + MG_BALL_R + 3;

interface TemplateV2 {
  shape: MgHole["shape"];
  w: number;
  h: number;
  poly: number[];
  tee: [number, number];
  cup: [number, number];
  cupJig: number;
  jig: number;
  /** Fixed timber walls (px). */
  walls: [number, number, number, number][];
  /** Diagonal timber banks (nudged). */
  logs: [number, number, number, number][];
  rocks: [number, number, number][];
  planters: [number, number, number][];
  ponds: [number, number, number][];
  /** Ramps: box, downhill direction, strength 1–3 (as golfRev 1). */
  slopes: [number, number, number, number, number, number, number][];
  /** Castle gates and windmill houses: kind, wall ends (px), the opening's centre along the wall and its half-width. */
  gates: ["castle" | "mill", number, number, number, number, number, number][];
  /** Tunnels: entrance (px), exit (px) and the exit's heading in degrees (0 = right, 90 = down). */
  tunnels: [number, number, number, number, number][];
  /** Sand traps (nudged): centre and radius (px). */
  sands: [number, number, number][];
  /** Hills (nudged): centre, radius (px) and the push at the rim (units a tick²). */
  hills: [number, number, number, number][];
  /** Banked curves: centre, radius (px), from and to (degrees, 0 = right, 90 = down). */
  curves: [number, number, number, number, number][];
}

/**
 * golfRev 2's five holes (px, hole space; 31 Oct 2026, crazy golf): the same five kinds and sizes as golfRev 1, each
 * with its classic obstacles, more on the later holes. A windmill on the first; a banked curve and a bunker round the
 * dogleg; a tunnel and a hill on the S-bend; two tunnels to different exits, a castle gate and a bunker on the split;
 * and a windmill, a castle gate, a hill, a bunker and a banked curve on the switchback finale. Ramps span their lane.
 */
const TEMPLATES_V2: readonly TemplateV2[] = [
  {
    shape: "straight",
    w: 300,
    h: 520,
    poly: [0, 40, 40, 0, 260, 0, 300, 40, 300, 480, 260, 520, 40, 520, 0, 480],
    tee: [150, 482],
    cup: [150, 56],
    cupJig: 24,
    jig: 8,
    walls: [],
    logs: [],
    rocks: [[92, 168, 13]],
    planters: [[112, 96, 14], [188, 96, 14]],
    ponds: [],
    slopes: [[0, 300, 300, 400, 0, 1, 2]],
    gates: [["mill", 0, 250, 300, 250, 150, MG_MILL_HALF]],
    tunnels: [],
    sands: [],
    hills: [],
    curves: [],
  },
  {
    shape: "dogleg",
    w: 340,
    h: 580,
    poly: [0, 0, 300, 0, 340, 40, 340, 170, 300, 205, 150, 205, 150, 580, 0, 580],
    tee: [75, 545],
    cup: [292, 72],
    cupJig: 14,
    jig: 6,
    walls: [],
    logs: [],
    rocks: [[62, 300, 14]],
    planters: [[248, 48, 13], [262, 136, 12]],
    ponds: [[190, 140, 24]],
    slopes: [[0, 360, 150, 470, 0, 1, 2]],
    gates: [],
    tunnels: [],
    sands: [[176, 30, 26]],
    hills: [],
    curves: [[80, 80, 80, 180, 270]],
  },
  {
    shape: "sbend",
    w: 370,
    h: 620,
    poly: [0, 230, 220, 230, 220, 30, 250, 0, 340, 0, 370, 30, 370, 390, 150, 390, 150, 620, 0, 620],
    tee: [75, 585],
    cup: [300, 52],
    cupJig: 12,
    jig: 5,
    walls: [[0, 304, 74, 304]],
    logs: [[362, 330, 318, 382]],
    rocks: [[105, 470, 14], [312, 290, 12]],
    planters: [[256, 74, 12], [346, 96, 12]],
    ponds: [],
    slopes: [[220, 110, 370, 230, 0, 1, 2]],
    gates: [],
    tunnels: [[32, 262, 296, 214, -112]],
    sands: [],
    hills: [[180, 312, 42, 10]],
    curves: [],
  },
  {
    shape: "split",
    w: 390,
    h: 660,
    poly: [0, 60, 60, 0, 330, 0, 390, 60, 390, 600, 330, 660, 60, 660, 0, 600],
    tee: [195, 625],
    cup: [195, 64],
    cupJig: 16,
    jig: 5,
    walls: [[195, 180, 195, 268], [195, 432, 195, 540]],
    logs: [[374, 150, 330, 104]],
    rocks: [[300, 330, 14], [282, 440, 13]],
    planters: [[150, 104, 14], [240, 104, 14]],
    ponds: [[195, 350, 70]],
    slopes: [[0, 250, 125, 450, 0, 1, 2]],
    gates: [["castle", 201, 250, 390, 250, 322, 20]],
    tunnels: [
      [62, 566, 64, 150, 180],
      [328, 566, 345, 400, -100],
    ],
    sands: [[96, 92, 20]],
    hills: [],
    curves: [],
  },
  {
    shape: "grand",
    w: 390,
    h: 690,
    poly: [0, 0, 350, 0, 390, 40, 390, 650, 350, 690, 40, 690, 0, 650],
    tee: [55, 648],
    cup: [330, 100],
    cupJig: 8,
    jig: 4,
    walls: [],
    logs: [[20, 420, 66, 376]],
    rocks: [],
    planters: [[288, 64, 13], [356, 150, 13], [232, 120, 11]],
    ponds: [[318, 336, 20]],
    slopes: [[0, 240, 150, 450, 0, 1, 2]],
    gates: [
      ["mill", 0, 460, 390, 460, 318, MG_MILL_HALF],
      ["castle", 0, 230, 390, 230, 75, 20],
    ],
    tunnels: [],
    sands: [[178, 598, 22]],
    hills: [[210, 345, 40, 10]],
    curves: [[80, 80, 80, 180, 270]],
  },
];

/** Integer cos/sin of whole degrees (TRIG_ONE scale). */
const degAng = (deg: number) => idiv(deg * ANG_FULL, 360);

/** The five crazy-golf holes for a seed (golfRev 2): each template mirrored (or not) and nudged by the seed. */
export function minigolfCourseV2(seed: number): MgHole[] {
  const rnd = dealRng(seed ^ 0x6b1f2e);
  return TEMPLATES_V2.map((t, index) => {
    const mirror = rnd(2) === 1;
    const ox = Math.floor((MINIGOLF_W - t.w) / 2);
    const oy = Math.floor((MINIGOLF_H - t.h) / 2);
    const mx = (x: number) => (mirror ? t.w - x : x);
    const jig = () => rnd(t.jig * 2 + 1) - t.jig;
    const P = (x: number, y: number) => ({ x: fp(ox + mx(x)), y: fp(oy + y) });
    /** A point in hole px plus an offset in units (the curves' and tunnels' integer trig), placed in the world. */
    const PU = (x: number, y: number, ux: number, uy: number) => ({ x: fp(ox) + (mirror ? fp(t.w - x) - ux : fp(x) + ux), y: fp(oy + y) + uy });
    const poly: number[] = [];
    for (let i = 0; i < t.poly.length; i += 2) {
      const p = P(t.poly[i]!, t.poly[i + 1]!);
      poly.push(p.x, p.y);
    }
    const tee = P(t.tee[0], t.tee[1]);
    const cup = P(t.cup[0] + idiv(jig() * t.cupJig, Math.max(1, t.jig)), t.cup[1] + idiv(jig() * t.cupJig, Math.max(1, t.jig * 3)));
    const walls: Seg[] = t.walls.map(([ax, ay, bx, by]) => {
      const a = P(ax, ay);
      const b = P(bx, by);
      return { ax: a.x, ay: a.y, bx: b.x, by: b.y, r: fp(5) };
    });
    const banks: Seg[] = t.logs.map(([ax, ay, bx, by]) => {
      const dx = jig();
      const dy = jig();
      const a = P(ax + dx, ay + dy);
      const b = P(bx + dx, by + dy);
      return { ax: a.x, ay: a.y, bx: b.x, by: b.y, r: fp(5) };
    });
    const logs = [...walls, ...banks];
    const circ = ([x, y, r]: [number, number, number]): MgCircle => {
      const p = P(x + jig(), y + jig());
      return { x: p.x, y: p.y, r: fp(r) };
    };
    const rocks = t.rocks.map(circ);
    const planters = t.planters.map(([x, y, r]) => {
      const p = P(x, y);
      return { x: p.x, y: p.y, r: fp(r) };
    });
    const ponds = t.ponds.map(circ);
    const sands = t.sands.map(circ);
    const hills: MgHill[] = t.hills.map(([x, y, r, k]) => {
      const p = P(x + jig(), y + jig());
      return { x: p.x, y: p.y, r: fp(r), k };
    });
    const slopes = t.slopes.map(([x0, y0, x1, y1, dx, dy, k]) => {
      const a = P(x0, y0);
      const b = P(x1, y1);
      const strength = 3 + k * 2;
      return { x0: Math.min(a.x, b.x), y0: a.y, x1: Math.max(a.x, b.x), y1: b.y, ax: (mirror ? -dx : dx) * strength, ay: dy * strength };
    });
    const gates: MgGate[] = t.gates.map(([kind, ax, ay, bx, by, along, half]) => {
      const across = ay === by;
      const a = P(ax, ay);
      const b = P(bx, by);
      const c = across ? P(along, ay) : P(ax, along);
      const h2 = fp(half);
      // The two pieces, each from its outer end to the opening's edge (a mirror swaps which end is which).
      const lo = across ? { x: Math.min(a.x, b.x), y: a.y } : { x: a.x, y: Math.min(a.y, b.y) };
      const hi = across ? { x: Math.max(a.x, b.x), y: a.y } : { x: a.x, y: Math.max(a.y, b.y) };
      const r = fp(MG_GATE_R);
      const segs: Seg[] = across
        ? [
            { ax: lo.x, ay: lo.y, bx: c.x - h2, by: c.y, r },
            { ax: c.x + h2, ay: c.y, bx: hi.x, by: hi.y, r },
          ]
        : [
            { ax: lo.x, ay: lo.y, bx: c.x, by: c.y - h2, r },
            { ax: c.x, ay: c.y + h2, bx: hi.x, by: hi.y, r },
          ];
      return { kind, ax: lo.x, ay: lo.y, bx: hi.x, by: hi.y, cx: c.x, cy: c.y, half: h2, across, segs };
    });
    const windmills: MgWindmill[] = gates
      .filter((g) => g.kind === "mill")
      .map((g) => {
        const spin = mirror ? -MG_MILL_SPIN : MG_MILL_SPIN;
        return { x: g.cx, y: g.cy, spin, phase: rnd(ANG_FULL), w4096: mirror ? -MILL_W4096 : MILL_W4096, across: g.across };
      });
    const tunnels: MgTunnel[] = t.tunnels.map(([ix, iy, ex, ey, deg]) => {
      const a = degAng(deg);
      const dx = idiv(icos(a) * NORM_ONE, TRIG_ONE);
      const dy = idiv(isin(a) * NORM_ONE, TRIG_ONE);
      const i = P(ix, iy);
      const o = P(ex, ey);
      return { x: i.x, y: i.y, ox: o.x, oy: o.y, dx: mirror ? -dx : dx, dy };
    });
    const curves: MgCurve[] = t.curves.map(([cx, cy, r, d0, d1]) => {
      const a0 = degAng(d0);
      const a1 = degAng(d1);
      const pts: { x: number; y: number }[] = [];
      for (let k = 0; k <= CURVE_PIECES; k++) {
        const a = a0 + idiv((a1 - a0) * k, CURVE_PIECES);
        pts.push(PU(cx, cy, idiv(icos(a) * fp(r), TRIG_ONE), idiv(isin(a) * fp(r), TRIG_ONE)));
      }
      const segs: Seg[] = [];
      for (let k = 0; k < CURVE_PIECES; k++) segs.push({ ax: pts[k]!.x, ay: pts[k]!.y, bx: pts[k + 1]!.x, by: pts[k + 1]!.y, r: fp(MG_CURVE_R) });
      const c = P(cx, cy);
      // Mirrored, the arc runs the other way round: its angles are reflected (π − a).
      return { x: c.x, y: c.y, r: fp(r), a0: mirror ? (ANG_FULL / 2 - a1) & (ANG_FULL - 1) : a0, a1: mirror ? (ANG_FULL / 2 - a0) & (ANG_FULL - 1) : a1, segs };
    });
    const segs: Seg[] = [];
    for (let i = 0; i < poly.length; i += 2) {
      const j = (i + 2) % poly.length;
      if (poly[i] === poly[j] && poly[i + 1] === poly[j + 1]) continue;
      segs.push({ ax: poly[i]!, ay: poly[i + 1]!, bx: poly[j]!, by: poly[j + 1]!, r: 0 });
    }
    segs.push(...logs);
    for (const g of gates) segs.push(...g.segs);
    for (const c of curves) segs.push(...c.segs);
    return {
      index,
      shape: t.shape,
      poly,
      tee,
      cup,
      logs,
      rocks,
      planters,
      ponds,
      slopes,
      segs,
      reach: ilen(cup.x - tee.x, cup.y - tee.y),
      box: { x: ox, y: oy, w: t.w, h: t.h },
      rev: 2,
      gates,
      windmills,
      tunnels,
      sands,
      hills,
      curves,
    };
  });
}

/** A windmill's first sail's angle at a sim tick (angle units; 0 is straight down). */
export function mgMillAngle(m: MgWindmill, tick: number): number {
  return (m.phase + m.spin * tick) & (ANG_FULL - 1);
}

/** A sail's foot in the doorway: a capsule along the wall's line (units) and its speed along the line (units a tick). */
export interface MgSailFoot {
  seg: Seg;
  vx: number;
  vy: number;
  /** The sail's angle from straight down (signed angle units). */
  phi: number;
}

/**
 * The sails reaching the ground at a sim tick: each sail pointing within MG_MILL_PHI of straight down puts its foot in
 * the doorway at H·tan(φ) along the line from the doorway's centre, MG_SAIL_W ÷ cos(φ) long (integer trig).
 */
export function mgSails(m: MgWindmill, tick: number): MgSailFoot[] {
  const base = mgMillAngle(m, tick);
  const out: MgSailFoot[] = [];
  for (let k = 0; k < MG_MILL_SAILS; k++) {
    const phi = (((base + k * (ANG_FULL / MG_MILL_SAILS) + ANG_FULL / 2) & (ANG_FULL - 1)) - ANG_FULL / 2);
    if (phi <= -MG_MILL_PHI || phi >= MG_MILL_PHI) continue;
    const c = icos(phi);
    const s = isin(phi);
    const hub = m.h ?? MG_MILL_H;
    const at = idiv(fp(hub) * s, c);
    const half = idiv(fp((m.sw ?? MG_SAIL_W) / 2) * TRIG_ONE, c);
    // The foot's speed along the line: H·ω ÷ cos²(φ).
    const v = idiv(idiv(fp(hub) * m.w4096, 4096) * TRIG_ONE * TRIG_ONE, c * c);
    const seg: Seg = m.across
      ? { ax: m.x + at - half, ay: m.y, bx: m.x + at + half, by: m.y, r: fp(MG_SAIL_R) }
      : { ax: m.x, ay: m.y + at - half, bx: m.x, by: m.y + at + half, r: fp(MG_SAIL_R) };
    out.push({ seg, vx: m.across ? v : 0, vy: m.across ? 0 : v, phi });
  }
  return out;
}

/* ================================= State ================================= */

export interface MinigolfState {
  tick: number;
  rev: number;
  /** golfRev 4 (D6): 1 on a run scored on its level's D6 figures (MG_D6_FIGURES; outside the checksum, its world is golfRev 3's). */
  d6?: number;
  seed: number;
  /** The holes (dealt at init; never changed). */
  course: MgHole[];
  pars: number[];
  hole: number;
  phase: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Where the current putt was played from (water puts the ball back here). */
  fromX: number;
  fromY: number;
  strokes: number;
  rollTicks: number;
  pauseUntil: number;
  /** Per hole: strokes taken, holed (1/0), closeness points (an unfinished hole). */
  taken: number[];
  holed: number[];
  close: number[];
  /** The tick the fifth hole was holed (0 until then). */
  finishTick: number;
  acted: number;
  /** Effects (display only reads these): counts that rise on each event, and the last event's tick. */
  waters: number;
  bounces: number;
  holedTick: number;
  waterTick: number;
  bounceTick: number;
  /** golfRev 2: tunnels ridden (a count) and the last one's tick (display only reads these). */
  tunnels: number;
  tunnelTick: number;
  over: number;
  /*
   * golfRev 3 (0 / "normal" on earlier revisions; only golfRev 3's checkpoints sum the first four).
   */
  level: MgLevel;
  /** Ticks of flight left on a chip (0 on the ground) and the flight's whole length (display: the shadow, the lift). */
  air: number;
  airTotal: number;
  /** The stroke in play: 1 a putt, 2 a chip (0 before the first). */
  shot: number;
  /** Display only (never summed): chips played, landings, lips, sand stops and their last ticks. */
  chips: number;
  landTick: number;
  lips: number;
  lipTick: number;
  lipOn: number;
  sandStops: number;
  sandTick: number;
  /** Display only: loops gone round, loops rolled back out of, and the last one's tick. */
  loops: number;
  loopBacks: number;
  loopTick: number;
  /** golfRev 5: a spring's hop in the air (1 + its extra ticks; summed), and (display only) pads landed on, the last one's kind and tick. */
  hop?: number;
  pads?: number;
  padKind?: number;
  padTick?: number;
  /** golfRev 7: the stroke let go (its input) and the tick its club meets the ball; it stays until the next (summed). */
  sw?: { k: number; a: number; b: number; c: number; at: number } | null;
}

function initState(seed: number, pars: readonly number[], rev: number, holes: readonly number[] = [], level: MgLevel = "normal"): MinigolfState {
  const course = rev >= MINIGOLF_REV_AGREED ? minigolfCourseV6(holes, level) : rev >= MINIGOLF_REV_SIG ? minigolfCourseV5(holes, level) : rev >= MINIGOLF_REV_COURSE ? minigolfCourseV3(holes, level) : rev >= 2 ? minigolfCourseV2(seed) : minigolfCourse(seed);
  const first = course[0]!;
  return {
    ...(rev >= MINIGOLF_REV_SIG ? { hop: 0, pads: 0, padKind: 0, padTick: 0 } : null),
    ...(rev >= MINIGOLF_REV_CLUB ? { sw: null } : null),
    tick: 0,
    rev,
    seed,
    course,
    // golfRev 3's Hard and Expert pars are the best route itself, so a par can be 1 (an ace); earlier revisions 2–5.
    pars: Array.from({ length: MINIGOLF_HOLES }, (_, i) => (rev >= MINIGOLF_REV_COURSE ? clampInt(pars[i] ?? 3, 1, 6) : clampInt(pars[i] ?? 3, 2, MINIGOLF_STROKE_LIMIT - 1))),
    hole: 0,
    phase: MG_AIM,
    x: first.tee.x,
    y: first.tee.y,
    vx: 0,
    vy: 0,
    fromX: first.tee.x,
    fromY: first.tee.y,
    strokes: 0,
    rollTicks: 0,
    pauseUntil: 0,
    taken: Array.from({ length: MINIGOLF_HOLES }, () => 0),
    holed: Array.from({ length: MINIGOLF_HOLES }, () => 0),
    close: Array.from({ length: MINIGOLF_HOLES }, () => 0),
    finishTick: 0,
    acted: 0,
    waters: 0,
    bounces: 0,
    holedTick: 0,
    waterTick: 0,
    bounceTick: 0,
    tunnels: 0,
    tunnelTick: 0,
    over: 0,
    level: rev >= MINIGOLF_REV_COURSE ? level : "normal",
    air: 0,
    airTotal: 0,
    shot: 0,
    chips: 0,
    landTick: 0,
    lips: 0,
    lipTick: 0,
    lipOn: 0,
    sandStops: 0,
    sandTick: 0,
    loops: 0,
    loopBacks: 0,
    loopTick: 0,
  };
}

/** A putt's velocity for an aim direction and a power (units a tick). */
export function mgPuttVelocity(dx: number, dy: number, power: number, rev = 1): { vx: number; vy: number } {
  const p = clampInt(Math.trunc(power), 1, MG_POWER_MAX);
  const max = rev >= 2 ? MG_MAX_V_V2 : MG_MAX_V;
  const speed = MG_MIN_V + idiv((max - MG_MIN_V) * p, MG_POWER_MAX);
  const l = ilen(dx, dy);
  if (l <= 0) return { vx: 0, vy: -speed };
  return { vx: idiv(dx * speed, l), vy: idiv(dy * speed, l) };
}

/** Closeness points for a ball resting at (x, y) on hole h: 0 at the tee's distance or further, 20 in the cup. */
export function mgClosePoints(h: MgHole, x: number, y: number): number {
  const d = ilen(x - h.cup.x, y - h.cup.y);
  return stdLine(MG_CLOSE_PTS, Math.max(0, h.reach - d), Math.max(1, h.reach));
}

function inCircle(c: MgCircle, x: number, y: number, inset = 0): boolean {
  const dx = x - c.x;
  const dy = y - c.y;
  const r = c.r - inset;
  return r > 0 && dx * dx + dy * dy < r * r;
}

/** One substep of a rolling ball on hole h (mutates b). Returns a bounce count. */
function substep(h: MgHole, b: { x: number; y: number; vx: number; vy: number }): number {
  b.x += idiv(b.vx, SUB);
  b.y += idiv(b.vy, SUB);
  let hits = 0;
  const br = fp(MG_BALL_R);
  for (const s of h.segs) {
    const out = bounceSeg(b, s, br, s.r > 0 ? MG_E_LOG : MG_E_RAIL);
    if (out) {
      if (out.impact > 40) hits++;
      b.x = out.x;
      b.y = out.y;
      b.vx = out.vx;
      b.vy = out.vy;
    }
  }
  for (const c of h.rocks) {
    const out = bounceOff(b, c.x, c.y, br + c.r, MG_E_ROCK);
    if (out) {
      if (out.impact > 40) hits++;
      Object.assign(b, { x: out.x, y: out.y, vx: out.vx, vy: out.vy });
    }
  }
  for (const c of h.planters) {
    const out = bounceOff(b, c.x, c.y, br + c.r, MG_E_PLANTER);
    if (out) {
      if (out.impact > 40) hits++;
      Object.assign(b, { x: out.x, y: out.y, vx: out.vx, vy: out.vy });
    }
  }
  return hits;
}

/** The slope pulling at (x, y), if any. */
function slopeAt(h: MgHole, x: number, y: number): MgSlope | null {
  for (const s of h.slopes) if (x >= s.x0 && x <= s.x1 && y >= s.y0 && y <= s.y1) return s;
  return null;
}

export const MG_END_NONE = 0;
export const MG_END_HOLED = 1;
export const MG_END_WATER = 2;
export const MG_END_REST = 3;

/**
 * One tick of a rolling ball on hole h (mutates b; `rollTicks` counts this tick): four substeps against the rails,
 * logs, boulders and planters, the cup and the ponds, then the slope's pull and the friction. The sim and every
 * script that searches putts (scripts/minigolf-oracle.ts) roll through this one function.
 */
export function mgRollTick(h: MgHole, b: { x: number; y: number; vx: number; vy: number }, rollTicks: number): { hits: number; end: number } {
  let hits = 0;
  const cupR = fp(MG_CUP_R - 2);
  for (let i = 0; i < SUB; i++) {
    hits += substep(h, b);
    const dx = b.x - h.cup.x;
    const dy = b.y - h.cup.y;
    if (dx * dx + dy * dy <= cupR * cupR && ilen(b.vx, b.vy) <= MG_CAPTURE_V) return { hits, end: MG_END_HOLED };
    for (const p of h.ponds) if (inCircle(p, b.x, b.y, fp(2))) return { hits, end: MG_END_WATER };
  }
  const slope = slopeAt(h, b.x, b.y);
  if (slope) {
    b.vx += slope.ax;
    b.vy += slope.ay;
  }
  const f = rollFriction(b.vx, b.vy, MG_DRAG, MG_DECEL);
  b.vx = f.vx;
  b.vy = f.vy;
  if (ilen(b.vx, b.vy) <= MG_STOP_V || rollTicks >= MG_ROLL_CAP) {
    b.vx = 0;
    b.vy = 0;
    return { hits, end: MG_END_REST };
  }
  return { hits, end: MG_END_NONE };
}

/** golfRev 2's roll tick result: the ends as mgRollTick, plus whether a sail was touched and a tunnel ridden. */
export interface MgRollV2 {
  hits: number;
  end: number;
  sail: boolean;
  tunnel: boolean;
  /** golfRev 3: a loop went round or rolled back this tick. */
  loop?: "round" | "back" | null;
}

/**
 * A ball against a sail's foot: the bounce off its closest point, measured against the foot's own speed along the
 * doorway, so a sail sweeping into the ball pushes it on. Mutates b; -1 when they do not touch.
 */
function bounceSail(b: { x: number; y: number; vx: number; vy: number }, f: MgSailFoot, br: number): number {
  const s = f.seg;
  const c = closestOnSeg(s, b.x, b.y);
  const reach = br + s.r;
  const dx = b.x - c.x;
  const dy = b.y - c.y;
  if (dx * dx + dy * dy >= reach * reach) return -1;
  const sx = f.vx;
  const sy = f.vy;
  const out = bounceOff({ x: b.x, y: b.y, vx: b.vx - sx, vy: b.vy - sy }, c.x, c.y, reach, MG_E_SAIL);
  if (!out) return -1;
  b.x = out.x;
  b.y = out.y;
  b.vx = out.vx + sx;
  b.vy = out.vy + sy;
  return out.impact;
}

/**
 * One tick of a rolling ball on a golfRev 2 hole (mutates b), `tick` the sim tick it rolls on (the sails' angle):
 * four substeps against the rails, logs, gates, curves, boulders, planters and the windmills' sails' feet, then the
 * tunnels, the cup and the ponds; then the ramps' and hills' pull and the friction (sand's where the ball is in a
 * bunker). A ball that stops in a windmill's doorway is set down clear of it on its side of the wall. The sim and
 * every script that searches putts roll through this one function.
 */
export function mgRollTickV2(h: MgHole, b: { x: number; y: number; vx: number; vy: number }, rollTicks: number, tick: number): MgRollV2 {
  let hits = 0;
  let sail = false;
  let tunnel = false;
  let loop: "round" | "back" | null = null;
  const cupR = fp(MG_CUP_R - 2);
  const br = fp(MG_BALL_R);
  const mills = h.windmills ?? [];
  const feet = mills.map((m) => mgSails(m, tick));
  const tunR = fp(MG_TUNNEL_R);
  for (let i = 0; i < SUB; i++) {
    hits += substep(h, b);
    for (let k = 0; k < mills.length; k++) {
      for (const f of feet[k]!) {
        const impact = bounceSail(b, f, br);
        if (impact >= 0) {
          sail = true;
          if (impact > 40) hits++;
        }
      }
    }
    for (const t of h.tunnels ?? []) {
      const dx = b.x - t.x;
      const dy = b.y - t.y;
      if (dx * dx + dy * dy > tunR * tunR) continue;
      const speed = Math.max(idiv(ilen(b.vx, b.vy) * 7, 8), MG_TUNNEL_MIN_V);
      b.x = t.ox;
      b.y = t.oy;
      b.vx = idiv(t.dx * speed, NORM_ONE);
      b.vy = idiv(t.dy * speed, NORM_ONE);
      tunnel = true;
      break;
    }
    // golfRev 3's loops (golfRev 1 and 2's holes have none).
    for (const l of h.loops ?? []) {
      const r = loopTick(l, b);
      if (r) {
        loop = r;
        break;
      }
    }
    const dx = b.x - h.cup.x;
    const dy = b.y - h.cup.y;
    if (dx * dx + dy * dy <= cupR * cupR && ilen(b.vx, b.vy) <= MG_CAPTURE_V) return { hits, end: MG_END_HOLED, sail, tunnel, loop };
    if (inWater(h, b.x, b.y)) return { hits, end: MG_END_WATER, sail, tunnel, loop };
  }
  const slope = slopeAt(h, b.x, b.y);
  if (slope) {
    b.vx += slope.ax;
    b.vy += slope.ay;
  }
  for (const hl of h.hills ?? []) {
    const dx = b.x - hl.x;
    const dy = b.y - hl.y;
    if (dx * dx + dy * dy >= hl.r * hl.r) continue;
    // A dome: the push grows from nothing at the top to k at the rim, always away from the top.
    b.vx += idiv(dx * hl.k, hl.r);
    b.vy += idiv(dy * hl.k, hl.r);
  }
  // golfRev 3's uneven ground (golfRev 2's holes have no swells, so their roll is unchanged).
  if (h.swells) swellPush(h, b);
  const sandy = inSand(h, b.x, b.y);
  const f = sandy ? rollFriction(b.vx, b.vy, MG_SAND_DRAG, MG_SAND_DECEL) : rollFriction(b.vx, b.vy, MG_DRAG, MG_DECEL);
  b.vx = f.vx;
  b.vy = f.vy;
  if (ilen(b.vx, b.vy) <= MG_STOP_V || rollTicks >= MG_ROLL_CAP) {
    b.vx = 0;
    b.vy = 0;
    mgApron(h, b);
    return { hits, end: MG_END_REST, sail, tunnel, loop };
  }
  return { hits, end: MG_END_NONE, sail, tunnel, loop };
}

/**
 * A loop's ends (mutates b): a ball within MG_LOOP_R of an end, moving into the loop, goes round to the other end if
 * fast enough ("round"), else stalls and rolls back out ("back"). Null when it touches neither end moving in.
 */
function loopTick(l: MgLoop, b: { x: number; y: number; vx: number; vy: number }): "round" | "back" | null {
  const r = fp(MG_LOOP_R);
  for (const end of [0, 1] as const) {
    const ex = end === 0 ? l.ax : l.bx;
    const ey = end === 0 ? l.ay : l.by;
    const dx = b.x - ex;
    const dy = b.y - ey;
    if (dx * dx + dy * dy > r * r) continue;
    // Into the loop from this end: along its heading from A, against it from B.
    const inx = end === 0 ? l.dx : -l.dx;
    const iny = end === 0 ? l.dy : -l.dy;
    if (b.vx * inx + b.vy * iny <= 0) continue;
    const speed = ilen(b.vx, b.vy);
    const out = fp(MG_LOOP_R + 3);
    if (speed >= MG_LOOP_MIN_V) {
      const ox = end === 0 ? l.bx : l.ax;
      const oy = end === 0 ? l.by : l.ay;
      const keep = idiv(speed * 13, 16);
      b.x = ox + idiv(inx * out, NORM_ONE);
      b.y = oy + idiv(iny * out, NORM_ONE);
      b.vx = idiv(inx * keep, NORM_ONE);
      b.vy = idiv(iny * keep, NORM_ONE);
      return "round";
    }
    b.x = ex - idiv(inx * out, NORM_ONE);
    b.y = ey - idiv(iny * out, NORM_ONE);
    b.vx = -idiv(b.vx, 2);
    b.vy = -idiv(b.vy, 2);
    return "back";
  }
  return null;
}

/**
 * A ball resting in a windmill's doorway, where a sail's foot will sweep, is set down MG_APRON from the wall's line on
 * its own side (mutates b).
 */
export function mgApron(h: MgHole, b: { x: number; y: number }): void {
  const near = fp(MG_SAIL_R + MG_BALL_R + 1);
  const half = fp(MG_MILL_HALF);
  for (const m of h.windmills ?? []) {
    const across = m.across ? b.y - m.y : b.x - m.x;
    const along = m.across ? b.x - m.x : b.y - m.y;
    if (across >= near || across <= -near || along >= half || along <= -half) continue;
    if (m.across) b.y = m.y + (across < 0 ? -1 : 1) * fp(MG_APRON);
    else b.x = m.x + (across < 0 ? -1 : 1) * fp(MG_APRON);
  }
}

/** The hole's closeness as the state keeps it: whole points, or on golfRev 6 thousandths of one (rounded once, in the score). */
function closeOf(s: MinigolfState, h: MgHole): number {
  if (s.rev < MINIGOLF_REV_AGREED) return mgClosePoints(h, s.x, s.y);
  const d = ilen(s.x - h.cup.x, s.y - h.cup.y);
  return idiv(MG_CLOSE_PTS * MG_CLOSE_FINE * Math.max(0, h.reach - d), Math.max(1, h.reach));
}

/** Ends the current hole (holed or not) and starts the pause before the next tee. */
function endHole(s: MinigolfState, holed: boolean): void {
  const h = s.course[s.hole]!;
  s.taken[s.hole] = s.strokes;
  s.holed[s.hole] = holed ? 1 : 0;
  s.close[s.hole] = holed ? 0 : closeOf(s, h);
  s.vx = 0;
  s.vy = 0;
  s.air = 0;
  if (s.rev >= MINIGOLF_REV_SIG) s.hop = 0;
  if (holed) {
    s.holedTick = s.tick;
    s.x = h.cup.x;
    s.y = h.cup.y;
  }
  if (s.hole === MINIGOLF_HOLES - 1) {
    if (holed && s.holed.every((v) => v === 1)) s.finishTick = s.tick;
    s.phase = MG_DONE;
    s.over = 1;
    return;
  }
  s.phase = MG_PAUSE;
  s.pauseUntil = s.tick + MG_HOLE_PAUSE;
}

/** One tick of the stroke in play (the ball rolling or in the air) at tick `s.tick`; ends the stroke or the hole when it settles. */
function rollStep(s: MinigolfState, h: MgHole): void {
  s.rollTicks += 1;
  const b = { x: s.x, y: s.y, vx: s.vx, vy: s.vy };
  let r: { hits: number; end: number };
  if (s.rev >= MINIGOLF_REV_COURSE) {
    const ball: MgBallV3 = { ...b, air: s.air, ...(s.rev >= MINIGOLF_REV_SIG ? { hop: s.hop ?? 0 } : null) };
    const r3 = mgRollTickV3(h, ball, s.rollTicks, s.tick);
    b.x = ball.x;
    b.y = ball.y;
    b.vx = ball.vx;
    b.vy = ball.vy;
    s.air = ball.air;
    if (s.rev >= MINIGOLF_REV_SIG) {
      s.hop = ball.hop ?? 0;
      if (r3.pad) {
        s.pads = (s.pads ?? 0) + 1;
        s.padKind = r3.pad;
        s.padTick = s.tick;
        // The spring's hop is a flight of its own (the shadow and the lift read airTotal).
        if (r3.pad === MG_PAD_SPRING) s.airTotal = ball.air;
      }
    }
    if (r3.tunnel) {
      s.tunnels += 1;
      s.tunnelTick = s.tick;
    }
    if (r3.landed) s.landTick = s.tick;
    if (r3.sand) {
      s.sandStops += 1;
      s.sandTick = s.tick;
    }
    if (r3.loop) {
      if (r3.loop === "round") s.loops += 1;
      else s.loopBacks += 1;
      s.loopTick = s.tick;
    }
    if (r3.lip && !s.lipOn) {
      s.lips += 1;
      s.lipTick = s.tick;
    }
    s.lipOn = r3.lip ? 1 : 0;
    r = r3;
  } else if (s.rev >= 2) {
    const r2 = mgRollTickV2(h, b, s.rollTicks, s.tick);
    if (r2.tunnel) {
      s.tunnels += 1;
      s.tunnelTick = s.tick;
    }
    r = r2;
  } else r = mgRollTick(h, b, s.rollTicks);
  s.x = b.x;
  s.y = b.y;
  s.vx = b.vx;
  s.vy = b.vy;
  if (r.hits > 0) {
    s.bounces += 1;
    s.bounceTick = s.tick;
  }
  if (r.end === MG_END_HOLED) {
    endHole(s, true);
  } else if (r.end === MG_END_WATER) {
    s.waters += 1;
    s.waterTick = s.tick;
    s.strokes += 1;
    s.x = s.fromX;
    s.y = s.fromY;
    s.vx = 0;
    s.vy = 0;
    s.air = 0;
    if (s.rev >= MINIGOLF_REV_SIG) s.hop = 0;
    if (s.strokes >= mgStrokeLimit(s.rev, s.pars[s.hole]!, s.level)) endHole(s, false);
    else s.phase = MG_AIM;
  } else if (r.end === MG_END_REST) {
    if (s.strokes >= mgStrokeLimit(s.rev, s.pars[s.hole]!, s.level)) endHole(s, false);
    else s.phase = MG_AIM;
  }
}

/** The ball leaves on a stroke's input: a putt along the ground, a chip into the air. */
function strike(s: MinigolfState, input: { k: number; a: number; b: number; c: number }): void {
  if (s.rev >= MINIGOLF_REV_COURSE && input.k === MG_INPUT_CHIP) {
    const v = mgChipLaunch(input.a, input.b, input.c);
    s.vx = v.vx;
    s.vy = v.vy;
    s.air = v.air;
    s.airTotal = v.air;
    s.chips += 1;
    s.shot = MG_INPUT_CHIP;
  } else {
    const v = mgPuttVelocity(input.a, input.b, input.c, s.rev >= MINIGOLF_REV_COURSE ? 2 : s.rev);
    s.vx = v.vx;
    s.vy = v.vy;
    if (s.rev >= MINIGOLF_REV_COURSE) s.shot = MG_INPUT_PUTT;
  }
  s.rollTicks = 0;
  s.phase = MG_ROLL;
}

/** One tick of a stroke already let go: the club coming down (golfRev 7), then the ball. */
function strokeStep(s: MinigolfState, h: MgHole): void {
  if (s.phase === MG_ROLL) rollStep(s, h);
  else if (s.phase === MG_SWING && s.sw && s.tick >= s.sw.at) strike(s, s.sw);
}

function stepState(prev: MinigolfState, input: ArcadeInputEvent | null): MinigolfState {
  if (prev.over) return prev;
  const s: MinigolfState = { ...prev, taken: prev.taken.slice(), holed: prev.holed.slice(), close: prev.close.slice() };
  s.tick += 1;
  const h = s.course[s.hole]!;

  if (s.phase === MG_PAUSE) {
    if (s.tick >= s.pauseUntil) {
      s.hole += 1;
      const next = s.course[s.hole]!;
      s.x = next.tee.x;
      s.y = next.tee.y;
      s.fromX = next.tee.x;
      s.fromY = next.tee.y;
      s.strokes = 0;
      s.phase = MG_AIM;
    }
  } else if (s.phase === MG_AIM) {
    const chip = s.rev >= MINIGOLF_REV_COURSE && input?.k === MG_INPUT_CHIP;
    if (input && (input.k === MG_INPUT_PUTT || chip) && input.c > 0 && (input.a !== 0 || input.b !== 0)) {
      if (s.rev >= MINIGOLF_REV_CLUB) {
        s.sw = { k: input.k, a: input.a, b: input.b, c: input.c, at: s.tick + MG7_STRIKE_TICKS };
        s.phase = MG_SWING;
      } else strike(s, input);
      s.fromX = s.x;
      s.fromY = s.y;
      s.strokes += 1;
      s.acted = 1;
    }
  } else strokeStep(s, h);

  if (!s.over && s.tick >= minigolfRunTicksFor(s.rev)) {
    // golfRev 6 (platform rule "at time"): a stroke already played is finished first, on the same schedule of ticks, then
    // counted once; nothing new can be played. The run still ends on this tick.
    if (s.rev >= MINIGOLF_REV_AGREED && (s.phase === MG_ROLL || s.phase === MG_SWING)) {
      const at = s.tick;
      while (s.phase === MG_ROLL || s.phase === MG_SWING) {
        s.tick += 1;
        strokeStep(s, h);
      }
      s.tick = at;
      // Everything that happened on the way counts as happening at the buzzer (the effects read ages from these).
      for (const k of ["finishTick", "holedTick", "waterTick", "bounceTick", "tunnelTick", "landTick", "lipTick", "sandTick", "loopTick", "padTick"] as const) if ((s[k] ?? 0) > at) s[k] = at;
    }
    // The buzzer: the hole in play earns its closeness from where the ball is.
    if (s.phase !== MG_PAUSE && s.phase !== MG_DONE) {
      const cur = s.course[s.hole]!;
      s.taken[s.hole] = s.strokes;
      s.close[s.hole] = closeOf(s, cur);
    }
    s.over = 1;
    s.phase = MG_DONE;
  }
  return s;
}

/* ================================= Score ================================= */

/** Each part of a final (or any) state, the core first. */
export function minigolfStdParts(s: MinigolfState): StdPart[] | null {
  if (s.rev === MINIGOLF_REV_AGREED || s.rev === MINIGOLF_REV_CLUB || s.rev === MINIGOLF_REV_BUILD) return minigolfStdPartsV6(s);
  if (s.rev === MINIGOLF_REV_SIG) return minigolfStdPartsV5(s);
  if (s.rev !== MINIGOLF_REV_CLASSIC && s.rev !== MINIGOLF_REV && s.rev !== MINIGOLF_REV_COURSE) return null;
  let core = 0;
  let par = 0;
  let under = 0;
  let holedN = 0;
  let pars = 0;
  let unders = 0;
  for (let i = 0; i < MINIGOLF_HOLES; i++) {
    if (s.holed[i]) {
      holedN++;
      core += MG_HOLE_PTS;
      const strokes = s.taken[i]!;
      const p = s.pars[i]!;
      const limit = mgStrokeLimit(s.rev, p, s.level);
      // golfRev 4 (D6): the par points full within the level's slack of par (Hard and Expert: par is the best route).
      const pFull = s.d6 ? Math.min(limit, p + MG_D6_FIGURES[s.level].parSlack) : p;
      const pp = strokes <= pFull ? MG_PAR_PTS : stdLine(MG_PAR_PTS, limit - strokes, limit - pFull);
      par += pp;
      if (strokes <= p) pars++;
      // golfRev 3's Hard and Expert: par is the best route itself, so holing in par earns the under-par bonus.
      if (strokes < p || (s.rev >= MINIGOLF_REV_COURSE && MG_LEVELS[s.level].parIsBest && strokes === p)) {
        under += MG_UNDER_PTS;
        unders++;
      }
    } else core += s.close[i]!;
  }
  core = Math.min(120, core);
  // golfRev 4 (D6): the under-par part full at the level's count of holes (a straight line), the speed at its own time.
  if (s.d6) under = stdLine(MG_UNDER_PTS * MINIGOLF_HOLES, unders, MG_D6_FIGURES[s.level].underFull);
  const done = holedN === MINIGOLF_HOLES && s.finishTick > 0;
  const fullBy = s.d6 ? MG_D6_FIGURES[s.level].fullByS : minigolfFullByS(s.rev, s.level);
  const speed = done ? stdSpeed(MG_SPEED_PTS, s.finishTick, fullBy * 60, minigolfRunTicksFor(s.rev)) : 0;
  const spec = s.rev >= MINIGOLF_REV_COURSE ? MINIGOLF_STD_SPEC_V3 : MINIGOLF_STD_SPEC;
  return [
    stdPart(spec, "core", core, `${holedN} of ${MINIGOLF_HOLES} holed`),
    stdPart(spec, "par", par, `${pars} at par or better`),
    stdPart(spec, "under", under, `${unders} under par`),
    stdPart(spec, "speed", speed, done ? `all holed in ${Math.round(s.finishTick / 6) / 10} s` : "not all holed"),
  ];
}

export function minigolfScore(s: MinigolfState): number {
  const parts = minigolfStdParts(s);
  if (!parts) return 0;
  return stdFinal(parts.reduce((a, p) => a + p.points, 0), s.acted === 1);
}

export function minigolfCheckpoint(s: MinigolfState): SportsCheckpoint & { hole: number; strokes: number } {
  return {
    tick: s.tick,
    hole: s.hole,
    strokes: s.strokes,
    // golfRev 3 adds the chip's flight (earlier revisions sum exactly as before).
    checksum: sumInts([s.tick, s.hole, s.phase, s.x, s.y, s.vx, s.vy, s.strokes, ...s.taken, ...s.holed, ...s.close, s.finishTick, ...(s.rev >= MINIGOLF_REV_COURSE ? [s.air, s.airTotal, s.shot, MG_LEVEL_NAMES.indexOf(s.level)] : []), ...(s.rev >= MINIGOLF_REV_SIG ? [s.hop ?? 0] : []), ...(s.rev >= MINIGOLF_REV_CLUB ? (s.sw ? [s.sw.k, s.sw.a, s.sw.b, s.sw.c, s.sw.at] : [0]) : [])]),
  };
}

/** Strokes over the whole run (taken on finished holes plus the hole in play). */
export function minigolfStrokes(s: MinigolfState): number {
  let n = 0;
  for (let i = 0; i < MINIGOLF_HOLES; i++) n += i === s.hole && !s.over && s.phase !== MG_PAUSE ? s.strokes : s.taken[i]!;
  return n;
}

const noDraw = (_ctx: CanvasRenderingContext2D, _s: MinigolfState, _size: CanvasSize) => {};

/** The game for a puzzle's pars and stamp (golfRev 1 when unstamped; rooms deal golfRev 2). */
export function minigolfGameFor(
  pars: readonly number[] = [3, 3, 3, 3, 3],
  rev: number = MINIGOLF_REV_CLASSIC,
  course: { holes?: readonly number[] | null; level?: MgLevel | null } = {},
): ArcadeGame<MinigolfState, ArcadeInputEvent | null> {
  // golfRev 3 needs its five hole ids; a golfRev 3 stamp without them (never dealt) plays as golfRev 2.
  const v3 = rev >= MINIGOLF_REV_COURSE && (course.holes?.length ?? 0) === MINIGOLF_HOLES;
  // golfRev 5 (the signed redesign): its own holes (pads, cuts) and parts. golfRev 6 (the agreed gameplay decisions): its
  // own level build and parts; golfRev 7 (the club): golfRev 6 struck
  // MG7_STRIKE_TICKS after the stroke is let go; golfRev 8 is golfRev 7 on its own points; a stamp past 8 plays as golfRev 8.
  const r = v3 && rev >= MINIGOLF_REV_BUILD ? MINIGOLF_REV_BUILD : v3 && rev >= MINIGOLF_REV_CLUB ? MINIGOLF_REV_CLUB : v3 && rev >= MINIGOLF_REV_AGREED ? MINIGOLF_REV_AGREED : v3 && rev >= MINIGOLF_REV_SIG ? MINIGOLF_REV_SIG : v3 ? MINIGOLF_REV_COURSE : rev >= MINIGOLF_REV ? MINIGOLF_REV : MINIGOLF_REV_CLASSIC;
  // golfRev 4 (D6): golfRev 3's world and play exactly, the state marked to score on the level's D6 figures.
  const d6 = v3 && rev === MINIGOLF_REV_D6;
  return {
    key: "minigolf",
    runTicks: minigolfRunTicksFor(r),
    init: (seed) => {
      const s = initState(seed, pars, r, course.holes ?? [], v3 ? (course.level ?? "normal") : "normal");
      return d6 ? { ...s, d6: 1 } : s;
    },
    step: stepState,
    isOver: (s) => s.over === 1,
    score: minigolfScore,
    draw: noDraw,
    inputRanges: v3 ? MINIGOLF_INPUT_RANGES_V3 : MINIGOLF_INPUT_RANGES,
  };
}

/** Squared distance helper for bots and art (units). */
export function mgDist(ax: number, ay: number, bx: number, by: number): number {
  return isqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by));
}

export { STD_MAX as MINIGOLF_MAX };

/* ================= golfRev 4 (D6, 27 Nov 2026): each part full where the realistic elite fills it ================= */

/**
 * golfRev 4 (D6; the polish plan's difficulty spec and Joe's Decision 1 A): golfRev 3's holes, hazards, sails, slopes,
 * aim lines and stroke limits at every level exactly (the state keeps rev 3; `d6` marks it, outside the checksum), each
 * part on the level's own figures: par points full within `parSlack` strokes of par (Hard and Expert, where par is the
 * best route itself), the under-par part a straight line full at `underFull` holes, the speed part full by `fullByS`.
 * The deal's holes are picked as golfRev 3's (MG_LEVELS' own times). Set from the skill-band bots under HUMAN_LIMITS
 * (scripts/d6-ladder.ts).
 */
export const MINIGOLF_REV_D6 = 4;
export interface MgD6Figures {
  parSlack: number;
  underFull: number;
  fullByS: number;
}
export const MG_D6_FIGURES: Readonly<Record<MgLevel, MgD6Figures>> = {
  easy: { parSlack: 0, underFull: 2, fullByS: 60 },
  normal: { parSlack: 0, underFull: 4, fullByS: 55 },
  hard: { parSlack: 2, underFull: 2, fullByS: 50 },
  expert: { parSlack: 2, underFull: 1, fullByS: 40 },
};

/* ============ golfRev 5 (the signed Sports redesign, Dec 2026): par from a strong human-limit player ============ */

/**
 * golfRev 5's figures per level: par is the realistic elite's score on the hole (the skill-band elite bot held to
 * HUMAN_LIMITS, the median of its runs; never below the proven best route), stored in the puzzle's `pars` from the hole
 * bank (minigolfHolesBankV5.server.ts). The stroke limit is par + MG_LEVELS' `over`. The under-par part is full at
 * `underFull` holes under par (a straight line), the speed part full by `fullByS`; the deal keeps both reachable by the
 * course's proven witnesses (crazy-golf-v5-check).
 */
export interface MgV5Figures {
  underFull: number;
  fullByS: number;
}
export const MG_V5_FIGURES: Readonly<Record<MgLevel, MgV5Figures>> = {
  easy: { underFull: 2, fullByS: 60 },
  normal: { underFull: 3, fullByS: 55 },
  hard: { underFull: 2, fullByS: 50 },
  expert: { underFull: 1, fullByS: 40 },
};

/** golfRev 5's parts (Normal's figures in the text; the help names the level's). Every count is the server's replay. */
export const MINIGOLF_STD_SPEC_V5: StdSpec = {
  ...MINIGOLF_STD_SPEC_V4,
  rev: MINIGOLF_REV_SIG,
  parts: MINIGOLF_STD_SPEC_V4.parts.map((p) =>
    p.key === "par"
      ? { ...p, how: `${MG_PAR_PTS} for each hole in par or better (par: a strong player's score), less for each stroke over` }
      : p.key === "under"
        ? { ...p, how: `${idiv(MG_UNDER_PTS * MINIGOLF_HOLES, MG_V5_FIGURES.normal.underFull)} for each hole under par, up to ${MG_V5_FIGURES.normal.underFull}` }
        : p.key === "speed"
          ? { ...p, how: `hole all five within ${MG_V5_FIGURES.normal.fullByS} s for all of it, falling to 0 at the buzzer` }
          : p,
  ),
};

/** golfRev 5's parts: Holes 120, Par 40, Under par 20, Speed 20 (200), each a count from the replayed state. */
function minigolfStdPartsV5(s: MinigolfState): StdPart[] {
  const fig = MG_V5_FIGURES[s.level];
  let core = 0;
  let par = 0;
  let holedN = 0;
  let pars = 0;
  let unders = 0;
  for (let i = 0; i < MINIGOLF_HOLES; i++) {
    if (!s.holed[i]) {
      core += s.close[i]!;
      continue;
    }
    holedN++;
    core += MG_HOLE_PTS;
    const strokes = s.taken[i]!;
    const p = s.pars[i]!;
    const limit = mgStrokeLimit(s.rev, p, s.level);
    par += strokes <= p ? MG_PAR_PTS : stdLine(MG_PAR_PTS, limit - strokes, limit - p);
    if (strokes <= p) pars++;
    if (strokes < p) unders++;
  }
  core = Math.min(120, core);
  const under = stdLine(MG_UNDER_PTS * MINIGOLF_HOLES, unders, fig.underFull);
  const done = holedN === MINIGOLF_HOLES && s.finishTick > 0;
  const speed = done ? stdSpeed(MG_SPEED_PTS, s.finishTick, fig.fullByS * 60, minigolfRunTicksFor(s.rev)) : 0;
  const spec = MINIGOLF_STD_SPEC_V5;
  return [
    stdPart(spec, "core", core, `${holedN} of ${MINIGOLF_HOLES} holed`),
    stdPart(spec, "par", par, `${pars} at par or better`),
    stdPart(spec, "under", under, `${unders} under par`),
    stdPart(spec, "speed", speed, done ? `all holed in ${Math.round(s.finishTick / 6) / 10} s` : "not all holed"),
  ];
}

/* ================= golfRev 6 (22 Dec 2026): 24 a hole and 16 for its target ================= */

export const MINIGOLF_STD_SPEC_V6: StdSpec = {
  field: "golfRev",
  rev: MINIGOLF_REV_AGREED,
  parts: [
    { key: "core", label: "Holes", max: MG_HOLE_PTS * MINIGOLF_HOLES, of: MINIGOLF_HOLES, item: "hole", how: `${MG_HOLE_PTS} for each hole holed; an unfinished hole up to ${MG_CLOSE_PTS} by how close you get` },
    { key: "par", label: "Par", max: MG_TARGET_PTS * MINIGOLF_HOLES, of: MINIGOLF_HOLES, item: "hole", how: `${MG_TARGET_PTS} for each hole in par or better, ${MG_TARGET_STEP} less for each stroke over` },
  ],
};

/** golfRev 7: the same two parts and maximums. */
export const MINIGOLF_STD_SPEC_V7: StdSpec = { ...MINIGOLF_STD_SPEC_V6, rev: MINIGOLF_REV_CLUB };

/** golfRev 8: the same two parts, par now the larger. */
export const MINIGOLF_STD_SPEC_V8: StdSpec = {
  field: "golfRev",
  rev: MINIGOLF_REV_BUILD,
  parts: [
    { key: "core", label: "Holes", max: MG_V8_HOLE_PTS * MINIGOLF_HOLES, of: MINIGOLF_HOLES, item: "hole", how: `${MG_V8_HOLE_PTS} for each hole holed; an unfinished hole up to ${MG_V8_CLOSE_PTS} by how close you get` },
    { key: "par", label: "Par", max: MG_V8_TARGET_PTS * MINIGOLF_HOLES, of: MINIGOLF_HOLES, item: "hole", how: `${MG_V8_TARGET_PTS} for each hole in par or better; each stroke over costs ${MG_V8_STEP.easy} on Easy, ${MG_V8_STEP.normal} on Normal, ${MG_V8_STEP.hard} on Hard and ${MG_V8_STEP.expert} on Expert` },
  ],
};

/** The target's points for a hole holed in `strokes` against `par`. */
export function mgTargetPoints(strokes: number, par: number): number {
  return Math.max(0, MG_TARGET_PTS - MG_TARGET_STEP * Math.max(0, strokes - par));
}

/** golfRev 6's and 7's parts: Holes 120 and Par 80 (golfRev 8: 80 and 120), each a count from the replayed state; closeness is rounded once, here. */
function minigolfStdPartsV6(s: MinigolfState): StdPart[] {
  const build = s.rev >= MINIGOLF_REV_BUILD;
  const spec = build ? MINIGOLF_STD_SPEC_V8 : MINIGOLF_STD_SPEC_V6;
  let holedN = 0;
  let fine = 0;
  let par = 0;
  let pars = 0;
  for (let i = 0; i < MINIGOLF_HOLES; i++) {
    if (!s.holed[i]) {
      fine += s.close[i]!;
      continue;
    }
    holedN++;
    par += build ? Math.max(0, MG_V8_TARGET_PTS - MG_V8_STEP[s.level ?? "normal"] * Math.max(0, s.taken[i]! - s.pars[i]!)) : mgTargetPoints(s.taken[i]!, s.pars[i]!);
    if (s.taken[i]! <= s.pars[i]!) pars++;
  }
  if (build) fine = idiv(fine * MG_V8_CLOSE_PTS, MG_CLOSE_PTS);
  const core = (build ? MG_V8_HOLE_PTS : MG_HOLE_PTS) * holedN + idiv(fine + MG_CLOSE_FINE / 2, MG_CLOSE_FINE);
  return [
    stdPart(spec, "core", core, `${holedN} of ${MINIGOLF_HOLES} holed`),
    stdPart(spec, "par", par, `${pars} at par or better`),
  ];
}
