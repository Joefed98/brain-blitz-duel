/**
 * Gold Rush's oracle for goldrushRev 2 (docs/arcade-standard/goldrush.md "goldrushRev 2"): a played run that banks 200,
 * built only from inputs a phone can send. It holds a direction until the turn (one press a turn, sent while the tile
 * before the turn is still being dug or driven, as a thumb queues it) and lets go at the end of a stretch.
 *
 * It plans in the real sim. Each choice is the gem (or the crate, or the place to blast a vault) worth most for its
 * road; a plan counts only if the sim plays it without a scratch and the way home stays open. When 200 is aboard or
 * the clock says so it drives to the depot. A few fixed variants of the weights are tried; the first that banks 200 by
 * GR2_ORACLE_BY is the run. The log is replayed by the server's own replay and the score read there. goldrushRev 3 (the
 * deep dig) is the same player on its own rules (`rev` 3).
 */
import type { Level } from "../src/lib/levels/levels";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  goldrush2Checkpoint, goldrush2GameFor, goldrush2LayerOf, goldrush2RulesFor, GOLDRUSH_REV_DEPOT, gr2GemValue, gr2IsGem, GR2_BED, GR2_BLAST_RADIUS, GR2_CHECKPOINT_INTERVAL, GR2_COLS, GR2_CRATE, GR2_DEPOT,
  GR2_EMPTY, GR2_INPUT, GR2_RELEASE, GR2_ROCK, GR2_RUN_TICKS, GR2_SOIL, GR2_TNT, GR2_WALK_TICKS, type Goldrush2State, type GoldrushDepotRev,
} from "../src/lib/arcade/goldrush2";
import { encodeGoldrush2Run, replayGoldrush2Run, type Goldrush2Result } from "../src/lib/duel/goldrush2";

/** The run must be over by here: at least six seconds of slack on every dealt cave. */
export const GR2_ORACLE_BY = GR2_RUN_TICKS - 360;
const W = GR2_COLS;
const STEPS = [-W, 1, W, -1] as const;
const ev = (t: number, a: number): ArcadeInputEvent => ({ t, k: GR2_INPUT, a, b: 0, c: 0, d: 0 });
const dirOf = (from: number, to: number): number => STEPS.indexOf((to - from) as (typeof STEPS)[number]) + 1;
const adj = (c: number, d: number): number => {
  const n = c + STEPS[d]!;
  if (n < 0 || (d === 1 && c % W === W - 1) || (d === 3 && c % W === 0)) return -1;
  return n;
};

interface Field {
  dist: number[];
  prev: number[];
}
/** Roads from a cell over soil, gems, crates and tunnels, never down from under a rock (it would follow). */
export function roads(s: Goldrush2State, from: number, avoid: ReadonlySet<number>): Field {
  const dig = goldrush2RulesFor(s.rev).digTicks;
  const n = s.grid.length;
  const dist = new Array<number>(n).fill(Infinity);
  const prev = new Array<number>(n).fill(-1);
  const done = new Uint8Array(n);
  const buckets: number[][] = [[from]];
  dist[from] = 0;
  for (let d = 0; d < buckets.length; d++) {
    for (const c of buckets[d] ?? []) {
      if (done[c] || dist[c] !== d) continue;
      done[c] = 1;
      for (let k = 0; k < 4; k++) {
        const m = adj(c, k);
        if (m < 0 || m >= n || done[m]) continue;
        const cell = s.grid[m]!;
        if (cell === GR2_ROCK || cell === GR2_BED || avoid.has(m)) continue;
        if (k === 2 && c >= W && s.grid[c - W] === GR2_ROCK) continue;
        let cost = d + (cell === GR2_EMPTY ? GR2_WALK_TICKS : dig[goldrush2LayerOf(Math.floor(m / W), s.rows)]!);
        // Under a rock: it holds only while the vehicle is there, and shuts the tunnel after.
        if (m >= W && s.grid[m - W] === GR2_ROCK) cost += 10;
        if (cost >= dist[m]!) continue;
        dist[m] = cost;
        prev[m] = c;
        (buckets[cost] ??= []).push(m);
      }
    }
  }
  return { dist, prev };
}
export function pathTo(f: Field, to: number): number[] {
  const out: number[] = [];
  for (let c = to; c >= 0; c = f.prev[c]!) out.push(c);
  return out.reverse().slice(1);
}

export class Driver {
  events: ArcadeInputEvent[] = [];
  constructor(public s: Goldrush2State, private step: (s: Goldrush2State, i: ArcadeInputEvent | null) => Goldrush2State) {}
  tick(a: number | null): void {
    const e = a === null ? null : ev(this.s.tick + 1, a);
    if (e) this.events.push(e);
    this.s = this.step(this.s, e);
  }
  /** Drives the cells in order, then lets go; false if the vehicle was hurt, stopped or the run ended short. */
  drive(path: readonly number[]): boolean {
    let i = 0;
    let stuck = 0;
    const hurt = this.s.damages + this.s.lost;
    while (i < path.length) {
      const dir = dirOf(this.s.at, path[i]!);
      if (!dir) return false;
      const at = this.s.at;
      this.tick(this.s.want === dir ? null : dir);
      if (this.s.damages + this.s.lost > hurt) return false;
      if (this.s.ended) return true;
      if (this.s.at !== at) {
        if (this.s.at !== path[i]) return false;
        i += 1;
        stuck = 0;
      } else if (++stuck > 40) return false;
    }
    if (this.s.want) this.tick(GR2_RELEASE);
    while (this.s.busy > this.s.tick && !this.s.ended) this.tick(null);
    return this.s.damages + this.s.lost === hurt;
  }
  fork(): Driver {
    const d = new Driver(this.s, this.step);
    return d;
  }
}

interface Weights {
  /** How much a target's own value counts against its road; the pull of the next gems round it. */
  near: number;
  pull: number;
  deep: number;
}
const VARIANTS: readonly Weights[] = [
  { near: 1, pull: 0.5, deep: 0 }, { near: 1, pull: 0.25, deep: 0.02 }, { near: 1.4, pull: 0.5, deep: 0 }, { near: 0.8, pull: 0.8, deep: 0.03 },
  { near: 1.2, pull: 0.15, deep: 0.05 }, { near: 1, pull: 1, deep: 0 }, { near: 0.7, pull: 0.3, deep: 0 }, { near: 1.6, pull: 0.8, deep: 0.02 },
  { near: 1.8, pull: 0.2, deep: 0.04 }, { near: 0.9, pull: 0, deep: 0.08 }, { near: 1.3, pull: 1.4, deep: 0.05 }, { near: 1, pull: 0.6, deep: 0.12 },
];

const TOTAL = 200;

function play(seed: number, level: Level, w: Weights, rev: GoldrushDepotRev): Driver {
  const game = goldrush2GameFor(level, rev);
  // What a crate is worth to the player, and a vault (its two top gems).
  const crate = level === "easy" ? 0.5 : rev === GOLDRUSH_REV_DEPOT ? 7 : 5;
  const vault = 2 * goldrush2RulesFor(rev).gemValues[3]!;
  const d = new Driver(game.init(seed), game.step);
  /** Soon on top of a fuse: cells to stay out of (planning; the sim is the judge). */
  const hot = (s: Goldrush2State): Set<number> => {
    const out = new Set<number>();
    for (const c of s.charges) for (let y = -GR2_BLAST_RADIUS; y <= GR2_BLAST_RADIUS; y++) for (let x = -GR2_BLAST_RADIUS; x <= GR2_BLAST_RADIUS; x++) out.add(c.c + y * W + x);
    out.delete(s.at);
    return out;
  };
  /** Plays a plan ahead in the sim: unhurt to the end, clear of every fuse, and the way home still open in time. */
  const sound = (path: readonly number[], tnt: boolean): Driver | null => {
    const f = d.fork();
    if (!f.drive(path)) return null;
    if (tnt) f.tick(GR2_TNT);
    if (f.s.ended) return f.s.banked >= TOTAL ? f : null;
    const home = roads(f.s, f.s.at, new Set());
    const back = home.dist[GR2_DEPOT]!;
    if (f.s.tick + back * 1.08 + 30 > GR2_ORACLE_BY) return null;
    if (tnt) {
      // Out of the blast and still whole when it goes off.
      const away = new Set(hot(f.s));
      let best = -1;
      for (let c = 0; c < f.s.grid.length; c++) if (!away.has(c) && c !== f.s.at && home.dist[c]! < Infinity && (best < 0 || home.dist[c]! < home.dist[best]!)) best = c;
      if (best < 0 || home.dist[best]! > 150) return null;
    }
    // Loose things about to land on where it stops, or a fuse burning there.
    const g = f.fork();
    const hurt = g.s.damages + g.s.lost;
    for (let k = 0; k < (tnt ? 40 : 60) && !g.s.ended; k++) g.tick(null);
    return g.s.damages + g.s.lost > hurt ? null : f;
  };
  const commit = (path: readonly number[], tnt: boolean): void => {
    d.drive(path);
    if (tnt) d.tick(GR2_TNT);
  };
  let idle = 0;
  while (!d.s.ended && d.s.tick < GR2_RUN_TICKS) {
    const s = d.s;
    if (s.out || s.busy > s.tick) {
      d.tick(null);
      continue;
    }
    const f = roads(s, s.at, hot(s));
    const homeward = roads(s, GR2_DEPOT, new Set());
    if (s.banked + s.load >= TOTAL) {
      const home = pathTo(f, GR2_DEPOT);
      if (f.dist[GR2_DEPOT]! < Infinity && sound(home, false)) {
        commit(home, false);
        continue;
      }
    }
    interface Plan { path: number[]; tnt: boolean; score: number }
    const plans: Plan[] = [];
    const gemAt: number[] = [];
    for (let c = 0; c < s.grid.length; c++) if (gr2IsGem(s.grid[c]!)) gemAt.push(c);
    for (let c = 0; c < s.grid.length; c++) {
      const cell = s.grid[c]!;
      const dist = f.dist[c]!;
      if (dist === Infinity || c === s.at) continue;
      if (gr2IsGem(cell) || cell === GR2_CRATE) {
        const v = cell === GR2_CRATE ? crate : gr2GemValue(cell, rev);
        let around = 0;
        for (const g of gemAt) {
          const man = Math.abs((g % W) - (c % W)) + Math.abs(Math.floor(g / W) - Math.floor(c / W));
          if (g !== c && man <= 4) around += gr2GemValue(s.grid[g]!, rev) / (man + 1);
        }
        plans.push({ path: [], tnt: false, score: ((v + around * w.pull) * (1 + w.deep * Math.floor(c / W))) / Math.pow(dist + 14, w.near) });
        plans[plans.length - 1]!.path = [c];
      }
    }
    // A vault: the reachable tile whose blast takes the next wall between it and a gem nothing reaches.
    if (s.tnt > 0) {
      for (const g of gemAt) {
        if (homeward.dist[g]! < Infinity) continue;
        for (const [dir, cells] of [[1, 1], [-1, 1], [W, 0], [-W, 0]] as const) {
          let c = g;
          let walls = 0;
          let last = -1;
          for (let k = 0; k < 6; k++) {
            const n = c + dir;
            if (n < 0 || n >= s.grid.length || (cells && Math.floor(n / W) !== Math.floor(c / W))) break;
            c = n;
            if (s.grid[c] === GR2_BED) break;
            if (s.grid[c] === GR2_ROCK) walls += 1;
            else if (s.grid[c] === GR2_SOIL || s.grid[c] === GR2_EMPTY) {
              last = c;
              break;
            }
          }
          if (last < 0 || !walls || f.dist[last]! === Infinity) continue;
          if (s.charges.some((q) => Math.abs((q.c % W) - (last % W)) <= 2 && Math.abs(Math.floor(q.c / W) - Math.floor(last / W)) <= 2)) continue;
          plans.push({ path: [last], tnt: true, score: ((vault / walls) * (1 + w.deep * Math.floor(g / W))) / Math.pow(f.dist[last]! + 60, w.near) });
        }
      }
    }
    plans.sort((a, b) => b.score - a.score);
    let went = false;
    for (const p of plans.slice(0, 10)) {
      const path = pathTo(f, p.path[0]!);
      if (!sound(path, p.tnt)) continue;
      commit(path, p.tnt);
      went = true;
      break;
    }
    if (went) {
      idle = 0;
      continue;
    }
    // Clear of a fuse first, then home with what there is.
    const zone = hot(s);
    zone.add(s.at);
    if (s.charges.length && [...zone].length > 1 && s.charges.some((q) => Math.abs((q.c % W) - (s.at % W)) <= 1 && Math.abs(Math.floor(q.c / W) - Math.floor(s.at / W)) <= 1)) {
      const open = roads(s, s.at, new Set());
      let best = -1;
      for (let c = 0; c < s.grid.length; c++) if (!zone.has(c) && open.dist[c]! < Infinity && (best < 0 || open.dist[c]! < open.dist[best]!)) best = c;
      if (best >= 0) {
        commit(pathTo(open, best), false);
        continue;
      }
    }
    if (idle < 24) {
      idle += 1;
      for (let k = 0; k < 8 && !d.s.ended; k++) d.tick(null);
      continue;
    }
    if (f.dist[GR2_DEPOT]! < Infinity && s.at !== GR2_DEPOT) commit(pathTo(f, GR2_DEPOT), false);
    else break;
  }
  return d;
}

export interface Goldrush2Oracle {
  events: ArcadeInputEvent[];
  raw: string;
  result: Goldrush2Result;
  variant: number;
}

/** The oracle's run on a seed at a level, through the server's replay (the best variant's when none banks 200). */
export function goldrush2OracleRun(seed: number, level: Level = "normal", rev: GoldrushDepotRev = GOLDRUSH_REV_DEPOT): Goldrush2Oracle {
  let best: Driver | null = null;
  let variant = 0;
  for (let i = 0; i < VARIANTS.length; i++) {
    const d = play(seed, level, VARIANTS[i]!, rev);
    if (!best || d.s.banked > best.s.banked) {
      best = d;
      variant = i;
    }
    if (d.s.ended === 1) break;
  }
  const events = best!.events;
  const game = goldrush2GameFor(level, rev);
  let s = game.init(seed);
  const checkpoints = [];
  let i = 0;
  while (!s.ended) {
    const input = events[i]?.t === s.tick + 1 ? events[i++]! : null;
    s = game.step(s, input);
    if (s.tick % GR2_CHECKPOINT_INTERVAL === 0) checkpoints.push(goldrush2Checkpoint(s));
  }
  const raw = encodeGoldrush2Run({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
  return { events, raw, result: replayGoldrush2Run(seed, raw, level, undefined, rev), variant };
}
