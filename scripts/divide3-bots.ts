/**
 * The Divide's computer players on divideRev 3 (1 Jan 2027; docs/arcade-standard/divide.md). They play the real sim the way a
 * person does: look at the board, picture a loop, guess where the sparks will be, go. What separates them is how fast they
 * decide, how well they guess, how many routes they picture, how exactly they turn and how much they dare. They say how the
 * rules pay, not how it feels under a thumb. Every run is encoded as the phone does and scored by the server's replay.
 *
 *   bun scripts/divide3-bots.ts [rounds=24] [levels] [players] [--from=1000]    # the table, on the boards each level deals first (or on seeds from there on)
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  divide3Advance, divide3CanGo, divide3Init, divide3Next, divide3Score, divide3StdParts, divide3Thaw, divide3X, divide3Y, DIVIDE3_BEACON, DIVIDE3_CAGE, DIVIDE3_CAGES, DIVIDE3_CUTS_MAX, type Divide3State,
} from "../src/lib/arcade/divide3";
import { divide3DealAt } from "../src/lib/duel/divide3Deal.server";
import type { Level } from "../src/lib/levels/levels";

export interface Divide3Bot {
  /** Ticks between getting home and going again. */
  think: number;
  /** How wrong the guess of a spark's heading is, radians. */
  off: number;
  /** Routes pictured, and times each is played through in the head. */
  tries: number;
  rolls: number;
  /** The chance a turn is a cell late. */
  slip: number;
  /** The furthest out they go, cells. */
  deep: number;
  /** What a life is worth to them, points, and how much they want a cage (0 to 1). */
  fear: number;
  cage: number;
  /** Out on the wire, how often they look again (ticks; 0 never). */
  watch: number;
  /** Charged, how long they wait for a good line. */
  wait: number;
  /** How good a trip must look before they take it, points (less the longer they have stood watching). */
  patience: number;
  /** How much they mind ending the run with points still on the board (0 to 1). */
  greed: number;
  nocage?: boolean;
  strips?: boolean;
}
export const DIVIDE3_BOTS = {
  beginner: { think: 75, off: 0.8, tries: 5, rolls: 1, slip: 0.35, deep: 7, fear: 14, cage: 0, watch: 0, wait: 0, patience: 0, greed: 0 },
  good: { think: 45, off: 0.4, tries: 14, rolls: 2, slip: 0.15, deep: 12, fear: 14, cage: 0.6, watch: 45, wait: 60, patience: 6, greed: 0.3 },
  master: { think: 24, off: 0.18, tries: 60, rolls: 4, slip: 0.02, deep: 20, fear: 16, cage: 1, watch: 24, wait: 150, patience: 16, greed: 0.8 },
  /** The master with no eye for a cage: is caging worth learning? */
  uncaged: { think: 24, off: 0.18, tries: 60, rolls: 4, slip: 0.02, deep: 20, fear: 16, cage: 0, watch: 24, wait: 0, patience: 16, greed: 0.8, nocage: true },
  /** As sharp as the master, but only ever shaves strips: does the safe way pay? */
  shaver: { think: 24, off: 0.18, tries: 60, rolls: 4, slip: 0.02, deep: 2, fear: 16, cage: 0, watch: 24, wait: 0, patience: 0, greed: 0, strips: true, nocage: true },
} as const satisfies Record<string, Divide3Bot>;
export type Divide3BotName = keyof typeof DIVIDE3_BOTS;

const TAP = 5;
const BACK = [0, 3, 4, 1, 2];
const TURN = (d: number, by: number) => ((d - 1 + by) % 4) + 1;
const CELL = 24 * 256;
function prng(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** At this cell, turn this way. */
export interface Turn { cell: number; dir: number }
const solid = (s: Divide3State, c: number) => s.owned[c] === 1 || s.plan.blk[c]! > 0;

export function steer(s: Divide3State, plan: Turn[]): number {
  const t = plan[0];
  if (!t || (s.to >= 0 ? s.to : s.cell) !== t.cell || s.want === t.dir) return 0;
  plan.shift();
  return t.dir;
}

/** A loop pictured from where they stand: walk a little, go out, turn, come home. */
export function pictureRoute(s: Divide3State, P: Pick<Divide3Bot, "deep" | "strips">, r: () => number): Turn[] | null {
  const plan: Turn[] = [];
  const int = (n: number) => Math.floor(r() * n);
  let c = s.cell;
  const wired = s.trail.length > 0;
  if (!wired && r() < 0.75) {
    const d = 1 + int(4);
    const n = 1 + int(P.strips ? 8 : 14);
    let m = c;
    let k = 0;
    for (; k < n; k++) {
      const x = divide3Next(m, d);
      if (x < 0 || !s.owned[x]) break;
      m = x;
    }
    if (k) {
      plan.push({ cell: c, dir: d });
      c = m;
    }
  }
  const outs = [1, 2, 3, 4].filter((d) => {
    const m = divide3Next(c, d);
    return m >= 0 && !s.owned[m] && (!wired || divide3CanGo(s, c, d));
  });
  if (!outs.length) return null;
  let d = outs[int(outs.length)]!;
  plan.push({ cell: c, dir: d });
  if (s.charge && !wired) return plan;
  const used = new Set(s.trail);
  used.add(c);
  const legs = wired ? 1 + int(2) : 3;
  for (let l = 0; l < legs; l++) {
    const cap = l === 0 || P.strips ? (l === 1 ? 14 : P.deep) : P.deep * 1.3;
    const n = l === legs - 1 && l ? 99 : 1 + int(cap);
    for (let k = 0; k < n; k++) {
      const m = divide3Next(c, d);
      if (m < 0 || used.has(m)) return null;
      c = m;
      if (solid(s, m)) return plan;
      used.add(m);
    }
    if (l === legs - 1) return null;
    d = l === 1 && !wired && (P.strips || r() < 0.85) ? BACK[plan[plan.length - 2]!.dir]! : TURN(d, r() < 0.5 ? 1 : 3);
    plan.push({ cell: c, dir: d });
  }
  return null;
}

/** Plays a plan through in the head, with the sparks not quite where they will really be. */
function imagine(s: Divide3State, plan: readonly Turn[], P: Divide3Bot, r: () => number): { v: number; got: number } {
  const q = divide3Thaw(s);
  q.sparks = s.sparks.map((p) => {
    const a = (r() + r() - 1) * P.off * 1.6;
    return { ...p, vx: Math.round(p.vx * Math.cos(a) - p.vy * Math.sin(a)), vy: Math.round(p.vy * Math.cos(a) + p.vx * Math.sin(a)) };
  });
  const todo = plan.map((t) => ({ ...t }));
  const part = () => Object.fromEntries(divide3StdParts(q).map((p) => [p.key, p.points])) as Record<string, number>;
  const was = part();
  const { lives, land, cages } = q;
  const cuts = q.loops.length;
  let n = 0;
  for (; n < 420 && !q.ended && q.loops.length === cuts && q.lives === lives; n++) divide3Advance(q, steer(q, todo));
  const now = part();
  const up = (k: string) => now[k]! - was[k]!;
  const got = (q.land - land) / s.field;
  let v = (P.strips ? 0 : up("core")) + up("beacons") + got * 60 - (n / 60) * 1.2;
  if (P.strips && got > 0.08) v -= 25;
  const more = q.cages > cages;
  if (P.nocage) v -= more ? 12 + DIVIDE3_CAGE : 0;
  if (P.cage) v += P.cage * (up("cages") + (more ? 9 : 0));
  if (q.ended === 1) v += up("time") + up("lives") + 5 - P.greed * (DIVIDE3_CUTS_MAX - now["core"]! + 3 * DIVIDE3_BEACON - now["beacons"]! + (P.nocage ? 0 : DIVIDE3_CAGE * DIVIDE3_CAGES - now["cages"]!));
  if (q.lives < lives) v -= P.fear * (q.lives === 0 ? 2 : 1);
  if (q.loops.length === cuts && q.lives === lives) v -= 4;
  return { v, got };
}

function pick(s: Divide3State, P: Divide3Bot, r: () => number, tries: number): { plan: Turn[] | null; v: number; got: number } {
  let best: Turn[] | null = null;
  let bv = -1e9;
  let bg = 0;
  for (let i = 0; i < tries; i++) {
    let plan: Turn[] | null = null;
    for (let k = 0; k < 12 && !plan; k++) plan = pictureRoute(s, P, r);
    if (!plan) continue;
    let v = 0;
    let g = 0;
    for (let k = 0; k < P.rolls; k++) {
      const x = imagine(s, plan, P, r);
      v += x.v / P.rolls;
      g += x.got / P.rolls;
      if (x.v < -8) break;
    }
    if (v > bv) {
      bv = v;
      best = plan;
      bg = g;
    }
  }
  return { plan: best, v: bv, got: bg };
}
function slip(plan: Turn[], P: Divide3Bot, r: () => number): void {
  for (let i = 1; i < plan.length; i++) if (r() < P.slip) {
    const d = plan[i - 1]!.dir;
    const m = divide3Next(plan[i]!.cell, d);
    if (m < 0) continue;
    plan[i]!.cell = m;
    const k = plan[i + 1] ? divide3Next(plan[i + 1]!.cell, d) : -1;
    if (k >= 0) plan[i + 1]!.cell = k;
  }
}

/** `hits`: lives lost to the fire and to the patrol. */
export interface Divide3Play { state: Divide3State; events: ArcadeInputEvent[]; hits: [number, number] }
export function playDivide3(seed: number, level: Level, P: Divide3Bot, salt = 13, from = 30): Divide3Play {
  const s = divide3Thaw(divide3Init(seed, level));
  const r = prng(Math.imul(seed, 977) + salt);
  const events: ArcadeInputEvent[] = [];
  let plan: Turn[] = [];
  let next = from;
  let waited = 0;
  let seen = -1;
  let seenAt = 0;
  let dealt = -1;
  const hits: [number, number] = [0, 0];
  while (!s.ended) {
    const wired = s.trail.length > 0;
    if (!wired && s.to < 0 && !plan.length && !s.dir && s.tick >= next) {
      const q = pick(s, P, r, P.tries);
      const poor = s.charge && q.got < 0.16 && q.v < 24 && waited < P.wait;
      if (q.plan && (q.v > (P.strips ? -3 : Math.max(0, P.patience * (1 - waited / 180))) || waited > 200) && !poor) {
        plan = q.plan;
        waited = 0;
        slip(plan, P, r);
      } else {
        // Nothing looks good: step out of the patrol's way and look again.
        waited += 12;
        next = s.tick + 12;
        const p = s.patrol;
        if (Math.hypot(p.x - s.px, p.y - s.py) < 5 * CELL) {
          let bd = -1;
          let way = 0;
          for (let d = 1; d <= 4; d++) {
            const m = divide3Next(s.cell, d);
            if (m < 0 || !s.owned[m]) continue;
            const k = Math.hypot(divide3X(m) - p.x, divide3Y(m) - p.y);
            if (k > bd) {
              bd = k;
              way = d;
            }
          }
          if (way) {
            let m = s.cell;
            for (let k = 0; k < 4; k++) {
              const x = divide3Next(m, way);
              if (x >= 0 && s.owned[x]) m = x;
            }
            plan = [{ cell: s.cell, dir: way }, { cell: m, dir: TAP }];
          }
        }
      }
    } else if (wired) {
      const lit = s.fires.length > 0 && dealt !== s.wireT;
      if ((lit && s.tick >= seenAt) || (P.watch && s.tick % P.watch === 0)) {
        if (lit && seen !== s.wireT) {
          // A fire takes them a moment to see.
          seen = s.wireT;
          seenAt = s.tick + Math.max(10, Math.round(P.think * 0.45));
        } else {
          if (lit) dealt = s.wireT;
          // Is there a better way home than the one they are on?
          const from = divide3Thaw(s);
          while (from.to >= 0 && !from.ended && from.trail.length && from.prog > 0) divide3Advance(from, 0);
          const keep = imagine(s, plan, P, r);
          if (!from.ended && from.trail.length && keep.v < 6) {
            const q = pick(from, P, r, Math.max(6, P.tries >> 1));
            if (q.plan && q.v > keep.v + 1) plan = q.plan;
          }
        }
      }
    }
    const was = s.loops.length + s.cuts;
    const input = steer(s, plan);
    if (input) events.push({ t: s.tick + 1, k: 11, a: input, b: 0, c: 0, d: 0 });
    const lives = s.lives;
    divide3Advance(s, input);
    if (s.lives < lives) hits[s.hit!.why - 1]!++;
    if (s.loops.length + s.cuts !== was) {
      plan = [];
      next = s.tick + P.think;
    }
    if (!s.trail.length && !s.dir && s.to < 0 && plan.length && s.tick > next + 200) {
      plan = [];
      next = s.tick + 1;
    }
  }
  return { state: s, events, hits };
}

/* ---------- the table ---------- */
export interface Divide3Row { level: Level; who: string; seed: number; score: number; parts: number[]; how: number; secs: number; pct: number; cuts: number; best: number; cages: number; bolts: number[]; saves: number; hits: [number, number]; all: boolean; units: number; swipes: number }
export function divide3Row(level: Level, who: string, seed: number, P: Divide3Bot): Divide3Row {
  const { state: s, events, hits } = playDivide3(seed, level, P);
  return {
    level, who, seed, score: divide3Score(s), parts: divide3StdParts(s).map((p) => p.points), how: s.ended, secs: s.endTick / 60, pct: s.land / s.field, cuts: s.loops.length, best: s.loops.reduce((m, l) => Math.max(m, l.n), 0) / s.field,
    cages: s.cages, bolts: s.loops.filter((l) => l.bolt).map((l) => l.n / s.field), saves: s.saves, hits, all: s.sparks.every((p) => p.out), units: s.units, swipes: events.length,
  };
}
const avg = (a: readonly number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
export function divide3Table(rows: readonly Divide3Row[]): string {
  const f = (x: number, n = 0, w = 6) => x.toFixed(n).padStart(w);
  const at = (a: number[], q: number) => a.slice().sort((x, y) => x - y)[Math.floor((a.length - 1) * q)] ?? 0;
  const out = ["level   player     mean   10%   50%   90%  won%  secs  cuts best% cages bolt% saves  fire patrol allout% swipes | cuts cages beacons time lives"];
  for (const key of new Set(rows.map((r) => `${r.level} ${r.who}`))) {
    const g = rows.filter((r) => `${r.level} ${r.who}` === key);
    const T = g.map((r) => r.score);
    const m = (k: (r: Divide3Row) => number) => avg(g.map(k));
    out.push(g[0]!.level.padEnd(8) + g[0]!.who.padEnd(9) + f(avg(T)) + f(at(T, 0.1)) + f(at(T, 0.5)) + f(at(T, 0.9)) + f(100 * m((r) => Number(r.how === 1))) + f(m((r) => r.secs)) + f(m((r) => r.cuts), 1) + f(100 * m((r) => r.best)) + f(m((r) => r.cages), 1) + f(100 * avg(g.flatMap((r) => r.bolts)))
      + f(m((r) => r.saves), 1) + f(m((r) => r.hits[0]), 1) + f(m((r) => r.hits[1]), 1, 7) + f(100 * m((r) => Number(r.all)), 0, 8) + f(m((r) => r.swipes), 0, 7) + " |" + [0, 1, 2, 3, 4].map((i) => f(m((r) => r.parts[i]!))).join(""));
  }
  return out.join("\n");
}
/** Rounds split over four processes of this file. */
export async function divide3Rows(seeds: Record<Level, readonly number[]>, who: readonly Divide3BotName[], procs = 4): Promise<Divide3Row[]> {
  const jobs = (Object.keys(seeds) as Level[]).flatMap((level) => who.flatMap((w) => seeds[level].map((seed) => [level, w, seed] as const)));
  const parts = await Promise.all(Array.from({ length: procs }, async (_, k) => {
    const p = Bun.spawn(["bun", import.meta.path, "--jobs"], { stdin: new Blob([JSON.stringify(jobs.filter((__, i) => i % procs === k))]), stdout: "pipe", stderr: "inherit" });
    return JSON.parse(await new Response(p.stdout).text()) as Divide3Row[];
  }));
  const order = new Map(jobs.map(([l, w, s], i) => [`${l}${w}${s}`, i]));
  return parts.flat().sort((a, b) => order.get(`${a.level}${a.who}${a.seed}`)! - order.get(`${b.level}${b.who}${b.seed}`)!);
}

if (import.meta.main) {
  if (process.argv.includes("--jobs")) {
    const jobs = JSON.parse(await Bun.stdin.text()) as [Level, Divide3BotName, number][];
    console.log(JSON.stringify(jobs.map(([level, who, seed]) => divide3Row(level, who, seed, DIVIDE3_BOTS[who]))));
  } else {
    const [rounds = "24", levels = "easy,normal,hard,expert", who = Object.keys(DIVIDE3_BOTS).join()] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
    const from = Number(process.argv.find((a) => a.startsWith("--from="))?.slice(7) ?? -1);
    const t0 = Date.now();
    const seeds = Object.fromEntries(levels.split(",").map((l) => [l, Array.from({ length: Number(rounds) }, (_, i) => (from < 0 ? divide3DealAt(i, l as Level) : from + i))])) as Record<Level, number[]>;
    const rows = await divide3Rows(seeds, who.split(",") as Divide3BotName[]);
    console.log(divide3Table(rows));
    console.log(`${rows.length} rounds in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
}
