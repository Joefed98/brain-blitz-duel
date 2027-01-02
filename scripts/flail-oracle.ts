/**
 * Flail's oracle (tool code): plays a deal by looking ahead in the real sim. Every `STEP` ticks it flies a handful of
 * pilots (flail-bots.ts) `AHEAD` ticks on from the state it is in, keeps a few of the best, and goes on; a run that reaches
 * 200 is returned as its input log. Nothing here is in the app: the check replays the log on the server's own replay.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { FLAIL_LEVELS, FLAIL_SPEED, FLAIL_SWINGS, flailGameFor, flailScore, MINE, type FlailState } from "../src/lib/arcade/flail";
import type { Level } from "../src/lib/levels/levels";
import { fly, mindOf, rndOf, type Mind, type Pilot, type Rnd } from "./flail-bots";

const STEP = 24;
const AHEAD = 84;

export function anyPilot(r: Rnd, keep?: Pilot): Pilot {
  if (keep && r() < 0.35) return { ...keep, lead: keep.lead + (r() - 0.5) * 0.3, go: Math.max(0, keep.go + (r() - 0.5) * 1.4), want: keep.want + (r() - 0.5) * 30 };
  return {
    c: 8 + r() * 26, lead: 0.55 + r() * 1.3, go: r() < 0.12 ? 0 : 1 + r() * 5, want: 40 + r() * 85, keep: 44 + r() * 52, push: 0.6 + r() * 2, dir: r() < 0.5 ? 1 : -1,
    crowd: r() * 2 - 0.4, look: 6, noise: 0, mines: r() < 0.35 ? 1 : 0, turn: 0.4 + r() * 0.55, every: 2,
  };
}

const at = (s: FlailState, x: number, y: number) => Math.hypot(s.sx / 256 - x, s.sy / 256 - y);
/** How good a place this is to go on from. */
export function worth(s: FlailState, shields: number): number {
  if (s.ended === 2 || s.ended === 3) return -1e9 + s.killed;
  let v = s.killed * 100 + Math.min(FLAIL_SWINGS, s.bigs) * 330 - (shields - s.shields) * 420 - s.tick * 1.1;
  if (s.bigs < FLAIL_SWINGS) v += (s.combo % 4) * 28 * (s.comboLeft > 10 ? 1 : 0.3);
  const hot = FLAIL_LEVELS[s.plan.level].hot;
  v += Math.min(1.4, s.speed / hot) * 55;
  // A ball near the end of its turns has a swing back to pay for.
  const used = Math.abs(s.wind) / (FLAIL_LEVELS[s.plan.level].turns * 65536);
  v -= used >= 1 ? 330 : used * used * 70;
  let near = 0;
  for (const e of s.enemies) {
    const d = at(s, e.x / 256, e.y / 256);
    if (e.kind === MINE) continue;
    near += Math.min(260, d) * 0.12;
    if (d < 52) v -= (52 - d) * 3;
    if (e.hp > 1) v -= e.hp * 95;
  }
  v -= near;
  if (s.ended === 1) v += 4000;
  // The swings still to come need ships: running out of them costs.
  return v;
}

interface Node {
  s: FlailState;
  m: Mind;
  p?: Pilot;
  log: readonly (readonly ArcadeInputEvent[])[];
  v: number;
}
export interface Proof {
  score: number;
  tick: number;
  log: ArcadeInputEvent[];
  state: FlailState;
}

export function solveFlail(seed: number, level: Level, opts: { tries?: number; beam?: number; salt?: number; rev?: number } = {}): Proof {
  const g = flailGameFor(level, opts.rev);
  const r = rndOf(seed * 13 + (opts.salt ?? 0) * 7717 + 3);
  const shields = FLAIL_LEVELS[level].shields;
  const s0 = g.init(seed);
  let beam: Node[] = [{ s: s0, m: mindOf(s0), log: [], v: 0 }];
  let best: Proof | null = null;
  const tries = opts.tries ?? 16;
  while (beam.length) {
    const next: Node[] = [];
    for (const n of beam) {
      for (let k = 0; k < tries; k++) {
        const p = k === 0 && n.p ? n.p : anyPilot(r, n.p);
        let s = n.s;
        const m: Mind = { ...n.m, seen: -99, way: k > 0 && r() < 0.35 ? p.dir : n.m.way };
        const add: ArcadeInputEvent[] = [];
        let cut: { s: FlailState; m: Mind; n: number } | null = null;
        for (let i = 0; i < AHEAD && !s.ended; i++) {
          const e = fly(s, m, p, r);
          if (e) add.push(e);
          s = g.step(s, e);
          if (i === STEP - 1) cut = { s, m: { ...m }, n: add.length };
        }
        const from = s.ended && !cut ? { s, m, n: add.length } : cut!;
        const v = worth(s, shields);
        next.push({ s: from.s, m: from.m, p, log: [...n.log, add.slice(0, from.n)], v });
        if (s.ended === 1) {
          const score = flailScore(s);
          if (!best || score > best.score) best = { score, tick: s.tick, log: [...n.log.flat(), ...add], state: s };
          if (score === 200) return best;
        }
      }
    }
    next.sort((a, b) => b.v - a.v);
    beam = [];
    const seen = new Set<number>();
    for (const n of next) {
      if (n.s.ended) continue;
      const key = n.s.killed * 1e6 + n.s.shields * 1e5 + Math.round(n.s.sx / 256 / 24) * 100 + Math.round(n.s.sy / 256 / 24);
      if (seen.has(key)) continue;
      seen.add(key);
      beam.push(n);
      if (beam.length >= (opts.beam ?? 5)) break;
    }
    if (best && beam.every((n) => n.s.tick > FLAIL_SPEED.fullAt)) break;
  }
  return best ?? { score: 0, tick: 0, log: [], state: s0 };
}

if (import.meta.main) {
  const level = (process.argv[2] ?? "normal") as Level;
  const n = Number(process.argv[3] ?? 4);
  for (let i = 0; i < n; i++) {
    const t = performance.now();
    const p = solveFlail(1000 + i * 7919, level, { tries: Number(process.argv[4] ?? 16), beam: Number(process.argv[5] ?? 5) });
    console.log(level, i, p.score, `${(p.tick / 60).toFixed(1)}s`, "bigs", p.state.bigs, "shields", p.state.shields, "killed", p.state.killed, "events", p.log.length, `${((performance.now() - t) / 1000).toFixed(1)}s`);
  }
}
