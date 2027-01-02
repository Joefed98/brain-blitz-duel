/**
 * Made-up players for Grappler's forest race (swingRev 24): scripts/grappler/tune.ts measures with them and scripts/grappler-race-deal.ts proves
 * the deal with them. They are not people. They play through the same one thumb (held or not, and how far it has pulled) and the same
 * sim; each looks ahead by trying moves on copies of the race, and then its thumb lands early or late by its own amount.
 */
import { recordInput, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { GR_LOW, GR_MID, GR_TOP, GR_UP, GR_WATER, GR_WHEEL, grCourse, grStrip, grUseCourse, grWithStrips, type GrCourse } from "../../src/lib/arcade/grapplerCourse";
import { GR_AIR, GR_HELD, GR_INPUT_KIND, GR_INPUT_RANGES, GR_MOVE, GR_PLANT, GR_PULL, GR_RAD, GR_ROPE, GR_RUN, GR_RUN_TICKS, grAlong, grClone, grGold, grInit, grStep, grTarget, type GrState } from "../../src/lib/arcade/grapplerRace";
import type { GrLevel } from "../../src/lib/arcade/grapplerLevels";

export type Who = "best" | "master" | "good" | "beginner";
/** Skills taken away one at a time, to see what each is worth. */
export interface Without {
  pump?: boolean;
  feet?: boolean;
  over?: boolean;
  timing?: boolean;
  top?: boolean;
}
interface Kind {
  /** How far out the thumb is (ticks), and its pulls. */
  sd: number;
  pullSd?: number;
  /** How many holds ahead it looks, how many of its ideas it follows up, how wrong it judges them, how finely it tries. */
  depth: number;
  wide: number;
  fuzz: number;
  fine: number;
  /** How often it thinks to pump, the most times it goes round a wheel, how slow it is to see a new place. */
  pump: number;
  turns: number;
  react?: number;
}
export const KINDS: Readonly<Record<Exclude<Who, "beginner">, Kind>> = {
  best: { sd: 0, depth: 3, wide: 5, fuzz: 0, fine: 2, pump: 1, turns: 3 },
  master: { sd: 2.1, depth: 2, wide: 6, fuzz: 10, fine: 2, pump: 1, turns: 3 },
  good: { sd: 2.6, depth: 2, wide: 3, fuzz: 60, fine: 4, pump: 0.75, turns: 0, pullSd: 5, react: 5 },
};
const BEGINNER_SD = 9;
/** Ticks a thumb takes to pull the rope right in. */
const THUMB = 8;
const U = 256;

export function rng(seed: number): () => number {
  let a = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (r: () => number): number => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r());
/** One tick with the thumb so: the input a phone would send. */
const ev = { a: 0, b: 0, c: 0 };
export function thumb(s: GrState, down: boolean, pull = 0): void {
  const a = down ? 1 : 0;
  if (a === s.want && pull === s.pull) return grStep(s, null);
  ev.a = a;
  ev.b = pull;
  ev.c = down && !s.want ? (s.count + 1) & 3 : s.count;
  grStep(s, ev);
}

const over = (s: GrState): boolean => s.done > 0 || s.tick >= GR_RUN_TICKS;
const RATE = 8, ENERGY = 3, HIGH = 0.85, G = GR_MOVE.g / U;
/** What being here is worth, in distance: how far, less the time, and what the speed and the height will turn into. */
function worth(q: GrState, t: number): number {
  const v = q.mode === GR_ROPE ? grAlong(q) / U : 0, near = q.mode === GR_ROPE ? 0.5 * v * v : 0.5 * (q.vx * q.vx + q.vy * q.vy) / U / U;
  const fwd = q.mode === GR_ROPE ? (q.om >= 0 ? 1 : 0.55) : q.vx >= 0 ? 1 : 0.3;
  return q.x / U - RATE * t + ENERGY * (near * fwd + HIGH * G * (GR_WATER - Math.max(60, q.y / U))) - (q.mode === GR_HELD ? 1500 : 0);
}

type Act = readonly [tick: number, down: boolean, pull: boolean];
interface Way {
  acts: Act[];
  s: GrState;
  t: number;
  v: number;
  go?: number;
  every?: number;
}
/** Every way on from here, up to the next hold, foothold or fall. */
function ways(s0: GrState, k: Kind & { pumpNow?: boolean }, no: Without): Way[] {
  const out: Way[] = [], t0 = s0.tick, c = grCourse(s0.seed, s0.level);
  const done = (acts: Act[], s: GrState): void => void out.push({ acts, s, t: s.tick - t0, v: 0 });
  const air = (acts: Act[], s: GrState): void => {
    // Thumb up through the air; every few ticks, what if he threw the rope now?
    for (let n = 1; n < 170; n++) {
      if (n >= 3 && n % k.fine === 1 % k.fine && grTarget(s)) {
        const q = grClone(s);
        thumb(q, true);
        if (q.mode === GR_ROPE) done([...acts, [s.tick + 1, true, false]], q);
      }
      thumb(s, false);
      if (s.mode !== GR_AIR || over(s)) return done(acts, s);
    }
  };
  if (s0.mode === GR_ROPE) {
    const wheel = c.rings[s0.ring]!.kind === GR_WHEEL;
    let plan = 0;
    for (const pump of no.pump || k.pumpNow === false ? [null] : [null, -0.42, -0.2]) {
      const idx = ++plan, s = grClone(s0), pulled: Act[] = [];
      let at = -1, back = 0, prev = -1;
      for (let n = 1; n < (wheel ? 230 : 150); n++) {
        if (pump !== null && at < 0 && s.om > 0 && s.th > pump * GR_RAD) {
          at = s.tick + 1;
          pulled.push([at, true, true]);
        }
        thumb(s, true, at < 0 ? 0 : Math.round((Math.min(1, (s.tick + 2 - at) / THUMB) * GR_PULL)));
        if (s.mode !== GR_ROPE) {
          done(pulled.slice(), s);
          break;
        }
        if (s.turns > (no.over ? 0 : k.turns)) break;
        if ((no.over || k.turns === 0) && wheel && s.th > 1.75 * GR_RAD) break;
        const th = s.th / GR_RAD, up = s.om > 0 && (th > -0.12 || s.turns > 0);
        if (s.om < 0 && prev >= 0 && ++back > 1) break;
        prev = s.om;
        const gold = s.turns > 0, ok = gold ? grGold(s) && n % 2 === 0 : up && Math.cos(th) > 0 && n % k.fine === 0;
        if (ok && (!no.timing || th > 0.6 || gold)) {
          const q = grClone(s), acts: Act[] = [...pulled, [s.tick + 1, false, false]], from = out.length;
          thumb(q, false);
          while (q.mode === GR_ROPE && q.armed) thumb(q, false);
          if (q.mode === GR_AIR) air(acts, q);
          else done(acts, q);
          for (let i = from; i < out.length; i++) {
            out[i]!.go = idx * 1000 + n;
            out[i]!.every = gold ? 2 : k.fine;
          }
          if (no.timing && !gold) break;
        }
      }
    }
  } else if (s0.mode === GR_PLANT) {
    const s = grClone(s0);
    if (!no.feet) {
      thumb(s, false);
      thumb(s, true);
      thumb(s, true);
      thumb(s, false);
      const a: Act[] = [[s0.tick + 2, true, false], [s0.tick + 4, false, false]];
      if (s.mode === GR_AIR) air(a, s);
      else done(a, s);
    } else {
      while (s.mode === GR_PLANT) thumb(s, false);
      air([], s);
    }
  } else if (s0.mode === GR_RUN) {
    const s = grClone(s0), p = c.plats[s.on]!, still = no.feet && !p.floor;
    for (let n = 0; n < 260; n++) {
      const end = (p.x1 - s.x) / Math.max(U, s.vx);
      if (!still && s.vx > 2.5 * U && (n % 14 === 7 || (end < 5 && end >= 3.5))) {
        const q = grClone(s), a: Act[] = [[s.tick + 1, true, false], [s.tick + 3, false, false]];
        thumb(q, true);
        thumb(q, true);
        thumb(q, false);
        if (q.mode === GR_AIR) air(a, q);
        else done(a, q);
      }
      thumb(s, false);
      if (over(s) || (s.mode as number) === GR_AIR) {
        if (over(s) || s.vy < -5 * U) done([], s);
        else air([], s);
        break;
      }
      if (s.mode !== GR_RUN) {
        done([], s);
        break;
      }
    }
  } else if (s0.mode === GR_AIR) {
    const s = grClone(s0);
    if (s.want) thumb(s, false);
    if (s.mode === GR_AIR) air([], s);
    else done([], s);
  }
  return out;
}
function choose(s: GrState, k: Kind & { pumpNow?: boolean }, no: Without, r: () => number, depth: number): Way | null {
  const list = ways(s, k, no);
  if (!list.length) return null;
  for (const w of list) w.v = worth(w.s, w.t) + (k.fuzz ? gauss(r) * k.fuzz : 0);
  // A good player knows his own thumb: letting go here is only worth it if a tick or two either side is worth something too.
  if (k.sd && s.mode === GR_ROPE) {
    const best = new Map<number, number>();
    for (const w of list) if (w.go && !(best.get(w.go)! > w.v)) best.set(w.go, w.v);
    for (const w of list)
      if (w.go) {
        const every = w.every ?? 1, step = Math.max(1, Math.round(k.sd / every)) * every, lo = best.get(w.go - step) ?? w.v - 250, hi = best.get(w.go + step) ?? w.v - 250;
        w.v = 0.5 * w.v + 0.25 * (Math.min(w.v, lo) + Math.min(w.v, hi));
      }
  }
  list.sort((a, b) => b.v - a.v);
  if (depth <= 1) return list[0]!;
  // Different holds first, so that the ideas followed up are different ones.
  const seen = new Map<number, number>(), pick: Way[] = [];
  for (const w of list) {
    const key = w.s.mode * 1e4 + (w.s.mode === GR_ROPE ? w.s.ring : w.s.on), n = seen.get(key) ?? 0;
    if (n >= 2) continue;
    seen.set(key, n + 1);
    pick.push(w);
    if (pick.length >= k.wide) break;
  }
  let best = pick[0]!, bv = -1e9;
  for (const w of pick) {
    let v: number;
    if (over(w.s)) v = w.s.x / U - RATE * w.t + 5000;
    else {
      const next = choose(w.s, { ...k, fine: 4, wide: 3, fuzz: 0 }, no, r, depth - 1);
      v = next ? next.v - RATE * w.t : w.v - 3000;
    }
    if (v > bv) {
      bv = v;
      best = w;
    }
  }
  return { ...best, v: bv };
}

type Play = (s: GrState) => { down: boolean; pull: number };
/** A player: give it the state each tick, it gives back what its thumb does. */
function player(name: Exclude<Who, "beginner">, seed: number, no: Without): Play {
  const k: Kind & { pumpNow?: boolean } = { ...KINDS[name] }, r = rng(seed * 7919 + name.length);
  let acts: Act[] = [], mark = "", pullAt = -1, down = false, planAt = 0;
  return (s) => {
    const now = `${s.mode}:${s.ring}:${s.on}:${s.falls}:${s.trunk}:${s.catches}:${s.kicks}:${s.turns}:${s.armed}`;
    if (now !== mark || (!acts.length && s.tick > planAt + 24 && s.mode !== GR_HELD && !s.armed)) {
      // Something changed under him: look again. The last press or lift is already on its way.
      mark = now;
      planAt = s.tick;
      if (k.pump < 1) k.pumpNow = r() < k.pump;
      const w = s.mode === GR_HELD || s.armed || over(s) ? null : choose(s, k, no, r, k.depth);
      acts = [];
      pullAt = -1;
      if (w) {
        let t = s.tick + (k.react && s.mode !== GR_PLANT && s.mode !== GR_ROPE ? Math.round(k.react * r()) : 0);
        for (const [at, d, p] of w.acts) {
          const sd = p ? (k.pullSd ?? k.sd) : d && s.mode === GR_PLANT ? k.sd * 0.8 : k.sd;
          t = Math.max(t + 1, Math.round(at + gauss(r) * sd));
          acts.push([t, d, p]);
        }
      }
      if (s.mode === GR_AIR && down) down = false;
      if (s.mode === GR_ROPE && !s.armed) down = true;
    }
    while (acts.length && acts[0]![0] <= s.tick + 1) {
      const [, d, p] = acts.shift()!;
      down = d;
      if (p) pullAt = s.tick;
      if (!d) pullAt = -1;
      if (!p && d !== (s.down === 1)) break;
    }
    return { down, pull: pullAt >= 0 ? Math.round(Math.min(1, (s.tick + 1 - pullAt) / THUMB) * GR_PULL) : 0 };
  };
}
/** Someone's first goes: no look ahead, catches when the ring lights, lets go somewhere on the way up, jumps when the edge is close. */
function beginner(seed: number): Play {
  const r = rng(seed * 7919 + 8);
  let key = "", at = 0, down = false, aim = 0, pull = false;
  return (s) => {
    const c = grCourse(s.seed, s.level), now = `${s.mode}:${s.ring}:${s.on}:${s.falls}:${s.catches}:${s.trunk}`;
    if (now !== key) {
      key = now;
      at = 0;
      if (s.mode === GR_ROPE) {
        aim = 0.5 + gauss(r) * 0.32;
        pull = r() < 0.12;
      }
      if (s.mode === GR_RUN) {
        aim = 30 + Math.abs(gauss(r)) * 55;
        down = false;
      }
      if (s.mode === GR_PLANT) {
        at = s.tick + 9 + gauss(r) * BEGINNER_SD;
        down = false;
      }
      if (s.mode === GR_AIR) {
        down = false;
        at = s.tick + 10 + Math.abs(gauss(r)) * BEGINNER_SD * 1.5;
      }
    }
    if (s.mode === GR_ROPE) {
      const th = s.th / GR_RAD, v = grAlong(s) / U;
      down = true;
      if ((th > aim && s.om > 0) || (s.since > 130 && s.om > 0 && th > 0.1) || (s.om > 0 && v < 1.2 && th > 0.25)) down = false;
      if (!down && r() < 0.03) down = true;
      return { down, pull: pull && th > -0.4 ? GR_PULL : 0 };
    }
    if (s.mode === GR_PLANT) {
      if (s.tick >= at) down = true;
      return { down, pull: 0 };
    }
    if (s.mode === GR_AIR) {
      if (!down && s.tick > at && grTarget(s)) down = true;
      return { down, pull: 0 };
    }
    if (s.mode === GR_RUN) {
      const p = c.plats[s.on]!;
      let d = p.x1 - s.x;
      for (const b of grStrip(c, s.x).solids) if (b.kind === "log" && b.x0 > s.x && b.y1 === p.y) d = Math.min(d, b.x0 - s.x - 40 * U);
      // Sometimes he sees a low ring and goes for it.
      if (grTarget(s, s.x + 60 * U, s.y - 70 * U) && r() < 0.012) return { down: (down = !down), pull: 0 };
      if (d < aim * U && !s.down) down = true;
      else if (s.down && r() < 0.3) down = false;
      return { down, pull: 0 };
    }
    return { down: false, pull: 0 };
  };
}

/** A learned routine: always pull at the same point, always let go at the same angle, kick and leap on time. */
export function routine(go: number, pull: number, sd = 0, seed = 5): Play {
  const q = rng(seed), slip = (): number => (sd ? sd * gauss(q) : 0);
  let pulled = 0, out = 0;
  return (s) => {
    if (s.mode === GR_ROPE) {
      if (s.since < 2) out = slip();
      const th = (s.th + s.om * out) / GR_RAD;
      pulled = th > pull && s.om > 0 ? pulled + 1 : 0;
      return { down: !(s.om > 0 && th > go) && s.since < 260, pull: Math.min(GR_PULL, pulled) };
    }
    pulled = 0;
    if (s.mode === GR_PLANT) {
      if (s.plant <= 1) out = Math.abs(slip());
      return { down: !s.down && s.plant >= out, pull: 0 };
    }
    if (s.mode === GR_RUN) return { down: !s.down && grCourse(s.seed, s.level).plats[s.on]!.x1 - s.x < s.vx * 5, pull: 0 };
    if (s.mode === GR_AIR) return { down: s.down === 1 || (s.since > 6 && !!grTarget(s)), pull: 0 };
    return { down: false, pull: 0 };
  };
}
export const ROUTINES = [[0.35, -0.45], [0.5, -0.45], [0.65, -0.45]] as const;

/** Play a course to its end. `log`: keep the inputs as a phone records them. */
export function play(seed: number, level: GrLevel, think: Play, opt: { log?: ArcadeInputEvent[]; each?: (s: GrState) => void; best?: number } = {}): GrState {
  const s = grInit(seed, level, opt.best);
  while (!over(s)) {
    const i = think(s), a = i.down ? 1 : 0;
    if (a !== s.want || i.pull !== s.pull) {
      const e: ArcadeInputEvent = { t: s.tick + 1, k: GR_INPUT_KIND, a, b: i.pull, c: a && !s.want ? (s.count + 1) & 3 : s.count, d: 0 };
      if (opt.log) recordInput(opt.log, e, GR_INPUT_RANGES);
      grStep(s, e);
    } else grStep(s, null);
    opt.each?.(s);
  }
  return s;
}
export const thinker = (who: Who, seed: number, no: Without = {}): Play => (who === "beginner" ? beginner(seed) : player(who, seed, no));
/** The course with its canopy taken down, under a seed of its own. */
export function noCanopy(c: GrCourse): number {
  const seed = -c.seed - 1;
  grUseCourse(grWithStrips({ ...c, seed, rings: c.rings.filter((q) => q.tier !== GR_TOP && q.tier !== GR_UP).map((q, i) => ({ ...q, i })) }));
  return seed;
}
/** His time home, or the time he would have needed at the pace he was going (seconds). */
export const pace = (s: GrState): number => (s.done || (GR_RUN_TICKS * grCourse(s.seed, s.level).finish) / Math.max(1, s.far)) / 60;
export const TIERS = { low: GR_LOW, mid: GR_MID, up: GR_UP, top: GR_TOP };
/** How many fresh courses each dealt one is the pick of. */
export const AGAINST = 6;
/** Deals against the robot: of AGAINST fresh courses, the one on which the best learned routine does worst. */
export function against(level: GrLevel, n: number, from: number): number {
  let best = 0, worst = -1;
  for (let k = 0; k < AGAINST; k++) {
    const seed = Math.imul(from + n * AGAINST + k, 0x2545f491) >>> 1 || 1, t = Math.min(...ROUTINES.map(([go, pull]) => pace(play(seed, level, routine(go, pull)))));
    if (t > worst) {
      worst = t;
      best = seed;
    }
  }
  return best;
}
