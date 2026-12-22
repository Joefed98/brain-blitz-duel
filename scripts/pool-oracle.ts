/**
 * Cue Ball's shot search (script only; floats are fine here, the result is an input log the sim replays):
 *
 *  - `simShot`: one shot rolled through the sim's own poolRollTick until every ball is still;
 *  - `candidates`: the ghost-ball aims at each target to each pocket with a clear line for the cue ball and the object
 *    ball, easiest (straightest, shortest) first;
 *  - `goodShots`: candidates swept over small aim nudges, powers and spins, kept when the target drops with no foul,
 *    no scratch and no early black;
 *  - `clearRack`: a depth-first search for a whole clearance (seven spots, then the black) without a miss or a foul,
 *    which also gives the six follow-up pots in a row; its shots are the bank's witness.
 *
 * Used by scripts/pool-bank.ts (the bank of proven layouts), the skill-band bot and pool-check.
 */
import {
  poolBallRUnits,
  poolIsSpot,
  poolRollTick,
  poolShot2,
  poolShotC,
  poolShotVelocity,
  poolSpin2Of,
  poolSpinCode,
  poolSpinOf,
  POOL_BLACK,
  POOL_CUE,
  POOL_POCKETS,
  POOL_SHOT_CAP,
  type PoolBall,
  type PoolSpin,
} from "../src/lib/arcade/pool";

/** A shot as the event carries it: poolRev 1 packs power and spin in c (d 0); poolRev 2 has c the power, d the spin. */
export interface Shot {
  a: number;
  b: number;
  c: number;
  d: number;
}

/** A spin in the oracle's own terms: top/back and side, each −2…2 on poolRev 1 and −100…100 on poolRev 2. */
export interface Spin {
  tb: number;
  side: number;
}

/** The rev's power and spin for a shot. */
export function shotParts(shot: Shot, rev = 1): { power: number; spin: Spin } {
  if (rev >= 2) {
    const d = poolSpin2Of(shot.d);
    return { power: shot.c, spin: { tb: d.y, side: d.x } };
  }
  const s = poolSpinOf(shot.c % 25);
  return { power: Math.floor(shot.c / 25), spin: { tb: s.topBack, side: s.side } };
}

export interface ShotEnd {
  balls: PoolBall[];
  dropped: number[];
  firstHit: number;
  ticks: number;
}

/** Rolls one shot from a still table to rest, exactly as the sim does (on the given revision). */
export function simShot(start: readonly PoolBall[], shot: Shot, rev = 1): ShotEnd {
  const balls = start.map((b) => ({ ...b }));
  const cue = balls.find((b) => b.id === POOL_CUE)!;
  const parts = shotParts(shot, rev);
  const v = poolShotVelocity(shot.a, shot.b, parts.power, rev);
  cue.vx = v.vx;
  cue.vy = v.vy;
  const spin: PoolSpin = { firstHit: -1, topBack: parts.spin.tb, side: parts.spin.side, sideLeft: parts.spin.side !== 0 ? 2 : 0 };
  if (rev >= 2) spin.fine = 1;
  if (rev >= 3) spin.strong = 1;
  const dropped: number[] = [];
  for (let t = 1; t <= POOL_SHOT_CAP + 1; t++) {
    const ev = poolRollTick(balls, spin, t, poolBallRUnits(rev));
    dropped.push(...ev.dropped);
    if (ev.still) return { balls, dropped, firstHit: spin.firstHit, ticks: t };
  }
  return { balls, dropped, firstHit: spin.firstHit, ticks: POOL_SHOT_CAP };
}

/** Spots still up. */
export const spotsLeft = (balls: readonly PoolBall[]) => balls.filter((b) => !b.down && poolIsSpot(b.id)).length;

/** True when the shot was clean and potted the target group's ball(s) only. */
export function legalPot(before: readonly PoolBall[], end: ShotEnd, blackAt = 0): boolean {
  const left = spotsLeft(before);
  if (end.dropped.includes(POOL_CUE)) return false;
  if (end.dropped.some((id) => id >= 9)) return false;
  // Easy's open black (POOL_LEVEL_BLACK_AT): with at most `blackAt` left, a clean black pot ends the rack too.
  if (left > 0 && left <= blackAt && end.firstHit === POOL_BLACK) return end.dropped.includes(POOL_BLACK);
  if (left > 0) {
    if (end.firstHit < 0 || !poolIsSpot(end.firstHit)) return false;
    if (end.dropped.includes(POOL_BLACK)) return false;
    return end.dropped.some(poolIsSpot);
  }
  return end.firstHit === POOL_BLACK && end.dropped.includes(POOL_BLACK);
}

export interface Candidate {
  target: number;
  pocket: number;
  /** Aim angle (radians) from the cue ball to the ghost ball. */
  angle: number;
  /** Cut angle (degrees, 0 straight) and the two distances (px). */
  cut: number;
  cueDist: number;
  objDist: number;
  /** Lower is easier. */
  ease: number;
}

/** Distance (units) from point p to segment ab. */
function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(ax + dx * t - px, ay + dy * t - py);
}

/** Every ghost-ball aim with clear lines, easiest first (`maxCut` in degrees; the revision's ball, poolRev 7's bigger). */
export function candidates(balls: readonly PoolBall[], maxCut = 78, blackAt = 0, rev = 1): Candidate[] {
  const cue = balls.find((b) => b.id === POOL_CUE && !b.down);
  if (!cue) return [];
  const left = spotsLeft(balls);
  const targets = balls.filter((b) => !b.down && (left > 0 ? poolIsSpot(b.id) || (left <= blackAt && b.id === POOL_BLACK) : b.id === POOL_BLACK));
  const D = 2 * poolBallRUnits(rev);
  const out: Candidate[] = [];
  for (const t of targets) {
    POOL_POCKETS.forEach((p, pi) => {
      // Aim at a point just inside the pocket's mouth.
      const px = p.x;
      const py = p.y;
      const ux = px - t.x;
      const uy = py - t.y;
      const l = Math.hypot(ux, uy);
      if (l <= 0) return;
      const gx = t.x - (ux / l) * D;
      const gy = t.y - (uy / l) * D;
      const ax = gx - cue.x;
      const ay = gy - cue.y;
      const al = Math.hypot(ax, ay);
      if (al < 1) return;
      const cos = (ax * ux + ay * uy) / (al * l);
      const cut = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
      if (cut > maxCut) return;
      // Middle pockets take only balls coming in fairly square.
      if (!p.corner && Math.abs(uy) / l > 0.72) return;
      for (const o of balls) {
        if (o.down || o.id === POOL_CUE || o.id === t.id) continue;
        if (segDist(o.x, o.y, cue.x, cue.y, gx, gy) < D) return;
        if (segDist(o.x, o.y, t.x, t.y, px, py) < D) return;
      }
      const ease = cut * 1.2 + al / 256 / 6 + l / 256 / 5;
      out.push({ target: t.id, pocket: pi, angle: Math.atan2(ay, ax), cut, cueDist: al / 256, objDist: l / 256, ease });
    });
  }
  out.sort((a, b) => a.ease - b.ease);
  return out;
}

/** A shot on the revision: the aim angle, a power (1…1000) and a spin. */
export function shotFor(angle: number, power: number, spin: Spin, rev = 1): Shot {
  const a = Math.round(Math.cos(angle) * 4000);
  const b = Math.round(Math.sin(angle) * 4000);
  if (rev >= 2) return { a, b, ...poolShot2(power, spin.side, spin.tb) };
  return { a, b, c: poolShotC(power, poolSpinCode(spin.tb, spin.side)), d: 0 };
}

export const NO_SPIN: Spin = { tb: 0, side: 0 };

/** The power that rolls a cue ball about `px` px and then some (a rough feel, for ordering the sweep). */
export function powerFor(cueDist: number, objDist: number, cut: number): number {
  const need = cueDist + objDist / Math.max(0.25, Math.cos((cut * Math.PI) / 180)) + 60;
  return Math.max(120, Math.min(950, Math.round(need * 1.15)));
}

export interface Good {
  shot: Shot;
  end: ShotEnd;
  cand: Candidate;
  /** How easy the next shot is from where the cue ball stops (lower is better). */
  leave: number;
}

/** The spins the sweep tries: centre, then follow and draw, half and full (poolRev 2's dot at the same strengths). */
const SPINS_V1: Spin[] = [NO_SPIN, { tb: 1, side: 0 }, { tb: -1, side: 0 }, { tb: 2, side: 0 }, { tb: -2, side: 0 }];
const SPINS_V2: Spin[] = [NO_SPIN, { tb: 50, side: 0 }, { tb: -50, side: 0 }, { tb: 100, side: 0 }, { tb: -100, side: 0 }, { tb: 70, side: 70 }, { tb: -70, side: -70 }];
const NUDGES = [0, 0.15, -0.15, 0.35, -0.35, 0.6, -0.6];

/** The leave's quality: the easiest next candidate's ease (999 with none; 0 when the rack is done). */
export function leaveQuality(balls: readonly PoolBall[], rev = 1): number {
  if (balls.every((b) => b.down || b.id === POOL_CUE)) return 0;
  if (!balls.some((b) => !b.down && (poolIsSpot(b.id) || b.id === POOL_BLACK))) return 0;
  const c = candidates(balls, 65, 0, rev);
  if (!c.length) return 999;
  return c[0]!.ease + (c.length > 1 ? 0 : 15);
}

/** Clean pots from a still table, with each one's leave (best first); `limit` caps the candidates tried. */
export function goodShots(balls: readonly PoolBall[], opts: { limit?: number; want?: number; rev?: number; blackAt?: number } = {}): Good[] {
  const out: Good[] = [];
  const rev = opts.rev ?? 1;
  const SPINS = rev >= 2 ? SPINS_V2 : SPINS_V1;
  const cands = candidates(balls, 78, opts.blackAt ?? 0, rev).slice(0, opts.limit ?? 8);
  for (const cand of cands) {
    // poolRev 3's harder top speed: the same roll needs about 16/20 of the pull.
    const base = rev >= 3 ? Math.max(60, Math.round((powerFor(cand.cueDist, cand.objDist, cand.cut) * 16) / 20)) : powerFor(cand.cueDist, cand.objDist, cand.cut);
    const powers = [base, Math.round(base * 0.8), Math.round(base * 1.25), Math.round(base * 0.6), Math.round(base * 1.6)].map((p) => Math.max(60, Math.min(1000, p)));
    let found = 0;
    for (const nudge of NUDGES) {
      for (const power of powers) {
        for (const spin of SPINS) {
          const shot = shotFor(cand.angle + (nudge * Math.PI) / 180, power, spin, rev);
          const end = simShot(balls, shot, rev);
          if (!legalPot(balls, end, opts.blackAt ?? 0)) {
            if (spin === SPINS[0] && !end.dropped.includes(cand.target)) break; // this power misses: spins won't help much
            continue;
          }
          out.push({ shot, end, cand, leave: leaveQuality(end.balls, rev) });
          found++;
          if (found >= 6) break;
        }
        if (found >= 6) break;
      }
      if (found >= 3) break;
    }
    if (opts.want && out.length >= opts.want) break;
  }
  out.sort((a, b) => a.leave - b.leave);
  return out;
}

/** A clearance's shots (from the dealt table): seven spots and the black, every shot a clean pot. Null if none found. */
export function clearRack(balls: readonly PoolBall[], budget = { sims: 0, max: 60_000 }, depth = 0, rev = 1): Shot[] | null {
  if (!balls.some((b) => !b.down && b.id === POOL_BLACK)) return [];
  if (budget.sims > budget.max) return null;
  const goods = goodShots(balls, { limit: 6, rev });
  budget.sims += 1;
  for (const g of goods.slice(0, depth < 2 ? 4 : 3)) {
    const rest = clearRack(g.end.balls, budget, depth + 1, rev);
    if (rest) return [g.shot, ...rest];
    if (budget.sims > budget.max) return null;
  }
  return null;
}
