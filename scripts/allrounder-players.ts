/**
 * All-Rounder's computer players (allrounder-check, allrounder-deal; docs/arcade-standard/allrounder.md): hands of a known
 * shakiness on the five real controls. They read the meeting as an eye does (the lights, the gold, the ball) and their thumbs
 * miss by a seeded amount, so a run is the same every time it is asked for.
 *
 *  - `perfect`: no error at all. It proves a deal holds 200.
 *  - `master`, `good`, `beginner`: timing out by about 11, 33 and 75 ms, a thumb that trails the light and wavers, and less
 *    nerve over the bar.
 *  - `masher`, `holder`, `idle`: taps as fast as a thumb can, never lets go, never touches. None of them may do well.
 */
import { AR_DO, AR_DOWN, AR_H, AR_HIGH, AR_HAMMER, AR_HJ_FLY, AR_HJ_RUN, AR_HM_DIZZY, AR_HM_X, AR_HM_Y, AR_LAG, AR_LEAN_FROM, AR_LJ_RISE, AR_LJ_FLAT, AR_LJ_V, AR_LJ_ZONE, AR_LONG, AR_MOVE, AR_PH, AR_PV_BEND, AR_PV_LOCK, AR_PV_STEP, AR_SPRINT, AR_TRACK, AR_UP, arEvent, arGoldHalf, arLight, arOnGold, arVaultHeight, rounderAdvance, rounderInit, rounderScore, type ArState } from "../src/lib/arcade/allrounder";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { Level } from "../src/lib/levels/levels";

export interface Hand {
  /** Ticks out on any moment (the spread), and how much steadier a beat repeated makes it. */
  time: number;
  /** Ticks the thumb trails what it follows, px it wavers by. */
  trail: number;
  wave: number;
  /** Degrees ahead of the ball it means to be, and how far that wanders; the share of the dizzy clock it dares to use. */
  lead: number;
  wander: number;
  dare: number;
  /** Centidegrees out on the angle it thinks is best; cm inside the line it aims for. */
  angle: number;
  inside: number;
  /** cm of bar it leaves in hand on the last vault. */
  nerve: number;
  /** Chance in a hundred of missing a beat altogether. */
  blank: number;
}
export const HANDS = {
  perfect: { time: 0, trail: 0, wave: 0, lead: 72, wander: 0, dare: 100, angle: 0, inside: 0, nerve: 0, blank: 0 },
  master: { time: 0.65, trail: 1, wave: 4, lead: 72, wander: 9, dare: 98, angle: 120, inside: 12, nerve: 6, blank: 0 },
  good: { time: 2, trail: 3.5, wave: 11, lead: 66, wander: 24, dare: 84, angle: 500, inside: 30, nerve: 18, blank: 1 },
  beginner: { time: 4.5, trail: 9, wave: 26, lead: 45, wander: 52, dare: 58, angle: 1100, inside: 50, nerve: 50, blank: 8 },
} as const satisfies Record<string, Hand>;
export type Skill = keyof typeof HANDS;

/** A seeded stand-in for chance (the players are not the sim: floats are fine here). */
export function dice(seed: number): { u: () => number; n: () => number } {
  let a = (seed ^ 0x9e3779b9) >>> 0;
  const u = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // Three dice make a fair bell, and no thumb is out by a mile.
  return { u, n: () => (u() + u() + u() + u() - 2) * 1.732 };
}

export type Player = (s: ArState) => ArcadeInputEvent | null;

const clampI = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));
const at = (k: number, x: number, y: number): ArcadeInputEvent => ({ k, a: clampI(x, 0, 390), b: clampI(y, 0, AR_H) }) as ArcadeInputEvent;

/** A hand of a given skill. */
export function player(skill: Skill, seed: number): Player {
  const h: Hand = HANDS[skill];
  const d = dice(seed);
  let key = "";
  let plan: number[] = [];
  let wx = 0;
  let wy = 0;
  let w2 = 0;
  const miss = () => d.n() * h.time;
  /** Presses at plan[0], lets go at plan[1]. */
  const press = (s: ArState, k: number, a: number, b: number): ArcadeInputEvent | null => {
    if (!s.d && k >= a && k < b) return at(AR_DOWN, 195, 540);
    if (s.d && k >= b) return at(AR_UP, 195, 540);
    return null;
  };
  return (s) => {
    const ev = arEvent(s);
    if (s.ph !== AR_PH.play) return s.d ? at(AR_UP, s.x, s.y) : null;
    const now = `${s.at}.${s.no}`;
    const fresh = now !== key;
    if (fresh) {
      key = now;
      plan = [];
      wx = wy = w2 = 0;
    }
    const k = s.k + 1;
    if (ev === AR_SPRINT) {
      if (s.act === AR_DO.set) {
        if (fresh) plan = [s.deal.gun + (skill === "perfect" ? 0 : 9 + Math.abs(miss()) * 2)];
        return s.d ? at(AR_UP, 195, 540) : k >= plan[0]! ? at(AR_DOWN, 195, 540) : null;
      }
      if (s.d) return at(AR_UP, 195, 540);
      if (s.dist >= AR_LEAN_FROM) {
        if (plan[1] !== -7) plan = [miss() * 0.8, -7];
        return s.lean < 0 && s.dist + s.v - AR_LAG * s.v >= AR_TRACK + plan[0]! * s.v - s.v / 2 ? at(AR_DOWN, 195, 540) : null;
      }
      if (plan[1] !== s.beat) plan = [d.u() * 100 < h.blank ? 999 : miss(), s.beat];
      return !s.taps && k >= s.beatT + AR_LAG + Math.round(plan[0]!) ? at(AR_DOWN, 195, 540) : null;
    }
    if (ev === AR_LONG) {
      if (s.act !== AR_DO.run) return null;
      const run = s.deal.runs[s.no]!;
      if (fresh) {
        for (const [a, b] of s.deal.golds[s.no]!) plan.push(a + AR_LAG + miss(), b + AR_LAG + miss());
        const line = run + AR_LJ_ZONE + AR_LAG - h.inside / AR_LJ_V;
        const ang = s.deal.best + d.n() * h.angle;
        const off = Math.round(line + miss() * 0.9);
        plan.push(Math.min(off - 4, Math.round(off - Math.max(4, (ang - AR_LJ_FLAT) / AR_LJ_RISE))), off);
      }
      for (let i = 0; i < plan.length; i += 2) {
        if (k < plan[i + 1]! + 8 || i + 2 >= plan.length) {
          const act = press(s, k, Math.round(plan[i]!), Math.round(plan[i + 1]!));
          if (act) return act;
          if (k < plan[i + 1]!) return null;
        }
      }
      return null;
    }
    if (ev === AR_HIGH) {
      if (s.act === AR_DO.set) {
        if (!s.d && s.k >= (skill === "perfect" ? 1 : 24)) return at(AR_DOWN, s.path[0]! / 16, s.path[1]! / 16);
        return null;
      }
      // The thumb trails the light and wavers about it.
      wx = wx * 0.94 + d.n() * h.wave * 0.34;
      wy = wy * 0.94 + d.n() * h.wave * 0.34;
      const p = arLight(s, s.ak + 1 - AR_LAG - h.trail);
      return at(AR_MOVE, (p.x - s.ox) / 16 + wx, (p.y - s.oy) / 16 + wy);
    }
    if (ev === AR_HAMMER) {
      if (s.act !== AR_DO.spin) return null;
      w2 = w2 * 0.95 + d.n() * h.wander * 0.31;
      const half = arGoldHalf(s);
      const speed = s.w >> 8;
      const gone = ((((s.th + s.deal.dir * speed * (1 - AR_LAG) - s.deal.gold) * s.deal.dir) % 65536) + 65536 + 32768) % 65536 - 32768;
      if (fresh) plan = [miss(), 0];
      const lap = 65536 / speed;
      const last = s.k + lap * 1.02 > AR_HM_DIZZY * (h.dare / 100);
      if (last && s.turned > 80_000 && s.d && Math.abs(gone - plan[0]! * speed) <= speed / 2 + 1) return at(AR_UP, s.x, s.y);
      if (s.d && s.k > AR_HM_DIZZY - 4 && Math.abs(gone) < half) return at(AR_UP, s.x, s.y);
      const a = ((s.th / 65536) * 360 + s.deal.dir * (h.lead + w2)) * (Math.PI / 180);
      return at(s.d ? AR_MOVE : AR_DOWN, AR_HM_X + 92 * Math.cos(a), AR_HM_Y + 92 * Math.sin(a));
    }
    // The vault: say how high, plant, bend, let go.
    if (s.act === AR_DO.fly) return null;
    if (fresh) {
      const mine = arVaultHeight(0, 1000, 0, s.lv) - (s.lv.cost / 100) * 24 * Math.max(0, h.time * 1.4 - s.lv.free * 0.8);
      const want = skill === "perfect" ? 600 : s.no === 0 ? mine - 20 - h.nerve : Math.max(s.bar, mine - h.nerve * (s.no === 1 ? 0.7 : 0.2) + d.n() * h.nerve * 0.4);
      plan = [clampI(Math.round((want - s.bar) / 5), -40, 40), miss(), miss(), 1000 - Math.abs(d.n()) * h.wave * 8];
    }
    const lock = s.box - AR_PV_LOCK;
    if (s.act === AR_DO.run) {
      if (k < lock - 2) {
        const base = 430;
        if (!s.d) return k >= 12 ? at(AR_DOWN, 195, base) : null;
        const y = base - plan[0]! * AR_PV_STEP - Math.sign(plan[0]!) * 2;
        return s.y === clampI(y, 0, AR_H) ? null : at(AR_MOVE, 195, s.y + Math.max(-8, Math.min(8, y - s.y)));
      }
      const t = Math.round(s.box + AR_LAG + plan[1]!);
      if (!s.d) return at(AR_DOWN, 195, 400);
      return k >= t ? at(AR_MOVE, 195, s.y + 26) : null;
    }
    const t = Math.round(s.deal.stiff + AR_LAG + plan[2]!);
    if (s.ak + 1 >= t) return at(AR_UP, s.x, s.y);
    const to = s.yPlant + ((AR_PV_BEND + 1) * plan[3]!) / 1000;
    return s.y < to ? at(AR_MOVE, 195, Math.min(to, s.y + 9)) : null;
  };
}

/** Taps as fast as a thumb can (ten a second), anywhere. */
export const masher: Player = (s) => (s.tick % 6 === 0 ? at(AR_DOWN, 195, 500) : s.tick % 6 === 3 ? at(AR_UP, 195, 500) : null);
/** Puts a thumb down and leaves it there. */
export const holder: Player = (s) => (s.d ? null : at(AR_DOWN, 195, 500));
export const idle: Player = () => null;

export interface Meeting {
  s: ArState;
  score: number;
  log: { t: number; k: number; a: number; b: number }[];
}
/** A whole round played by one of them, with the log a phone would have sent. */
export function meet(seed: number, level: Level, who: Player): Meeting {
  const s = rounderInit(seed, level);
  const log: Meeting["log"] = [];
  while (!s.ended) {
    const i = who(s);
    rounderAdvance(s, i);
    if (i) log.push({ t: s.tick, k: i.k, a: i.a, b: i.b });
  }
  return { s, score: rounderScore(s), log };
}
