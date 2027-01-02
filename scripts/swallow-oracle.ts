/**
 * Swallow the Sun's oracle (tool code): plays a deal by looking ahead in the real sim. Every STEP ticks it flies a handful
 * of hunters (swallow-bots.ts), some sent at a world of its choosing, AHEAD ticks on from the state it is in, keeps the best
 * few and goes on. Nothing here is in the app: the check replays the log on the server's own replay.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { DUST, rimUsed, SUN, SWALLOW_SKIMS, SWALLOW_SPEED, SWALLOW_WORLDS, swallowAt, swallowGameFor, swallowScore, type SwallowRev, type SwallowState } from "../src/lib/arcade/swallow";
import type { Level } from "../src/lib/levels/levels";
import { hunt, mindOf, rndOf, type Hunter, type Mind, type Rnd } from "./swallow-bots";

const STEP = 30;
const AHEAD = 120;

export function anyHunter(r: Rnd, s: SwallowState): Hunter {
  let only: number | undefined;
  if (r() < 0.7) {
    // One of the nearest worlds, a skimmable one for choice.
    const hr = s.r;
    const want = s.skims < SWALLOW_SKIMS && r() < 0.7;
    const list: [number, number][] = [];
    for (let i = 0; i < s.size.length; i++) {
      const b = s.plan.bodies[i]!;
      if (!s.size[i] || b.kind === DUST) continue;
      const br = Math.sqrt(s.size[i]!);
      if (br > hr * 2.2) continue;
      if (want && br < hr) continue;
      if (b.kind === SUN && s.eaten < SWALLOW_WORLDS && r() < 0.8) continue;
      const a = swallowAt(s, i);
      list.push([i, Math.hypot(a.x - s.x, a.y - s.y) - hr - br]);
    }
    list.sort((a, b) => a[1] - b[1]);
    only = list[Math.floor(r() * Math.min(6, list.length))]?.[0];
  }
  return {
    look: 3, blind: 0, noise: 0, skim: r() < 0.7 ? 1.2 + r() * 0.9 : 0, ride: 0.25 + r() * 0.55, dir: r() < 0.5 ? 1 : -1, world: 0.2 + r() * 3, far: 6 + r() * 30, room: 0.3 + r() * 0.8,
    sunFrom: s.eaten >= SWALLOW_WORLDS ? 0 : 9999, only,
  };
}

export function worth(s: SwallowState): number {
  if (s.ended === 2 || s.ended === 3) return -1e9 + s.eaten;
  let v = Math.min(s.eaten, SWALLOW_WORLDS) * 100 + Math.min(SWALLOW_SKIMS, s.skims) * 520 + Math.log(s.r / 2304) * 260 - s.tick * 0.9 - s.bumps * 60;
  if (s.ended === 1) return v + (s.eaten >= SWALLOW_WORLDS ? 6000 : -4000) + (s.skims >= SWALLOW_SKIMS ? 2000 : 0);
  // A skim under way: the rim flown so far, and more once it counts.
  if (s.skims < SWALLOW_SKIMS) {
    let open = 0;
    for (let i = 0; i < s.size.length; i++) {
      if (!s.size[i] || !s.rim[i] || s.plan.bodies[i]!.kind === SUN) continue;
      if (s.mark[i]! & 2) open += 400;
      else if (s.size[i]! > s.mass) open += 90 * rimUsed(s.rim[i]!);
    }
    v += Math.min(open, (SWALLOW_SKIMS - s.skims) * 400);
  }
  // Worlds left behind cost by how far off they are.
  let left = 0;
  let near = 1e9;
  for (let i = 0; i < s.size.length; i++) {
    const b = s.plan.bodies[i]!;
    if (!s.size[i] || b.kind === DUST) continue;
    const d = Math.hypot(b.hx - s.x, b.hy - s.y) / 256;
    if (b.kind === SUN) {
      const br = Math.sqrt(s.size[i]!) / 256;
      if (s.eaten >= SWALLOW_WORLDS) v += (b.r / 256 - br) * 14 - Math.max(0, d - br - s.r / 256) * 0.5;
      continue;
    }
    near = Math.min(near, d);
    left += d;
  }
  if (near < 1e9) v -= near * 0.25 + left * 0.012;
  return v;
}

interface Node {
  s: SwallowState;
  m: Mind;
  p?: Hunter;
  log: readonly (readonly ArcadeInputEvent[])[];
  v: number;
}
export interface Proof {
  score: number;
  tick: number;
  log: ArcadeInputEvent[];
  state: SwallowState;
}

export function solveSwallow(seed: number, level: Level, opts: { tries?: number; beam?: number; salt?: number; rev?: SwallowRev } = {}): Proof {
  const g = swallowGameFor(level, opts.rev ?? 1);
  const r = rndOf(seed * 13 + (opts.salt ?? 0) * 7717 + 3);
  const s0 = g.init(seed);
  let beam: Node[] = [{ s: s0, m: mindOf(), log: [], v: 0 }];
  let best: Proof | null = null;
  let last = s0;
  while (beam.length) {
    const next: Node[] = [];
    for (const n of beam) {
      last = n.s;
      for (let k = 0; k < (opts.tries ?? 12); k++) {
        const p = k === 0 && n.p ? n.p : anyHunter(r, n.s);
        let s = n.s;
        const m: Mind = { ...n.m, seen: -99, id: -1 };
        const add: ArcadeInputEvent[] = [];
        let cut: { s: SwallowState; m: Mind; n: number } | null = null;
        for (let i = 0; i < AHEAD && !s.ended; i++) {
          const e = hunt(s, m, p, r);
          if (e) add.push(e);
          s = g.step(s, e);
          if (i === STEP - 1) cut = { s, m: { ...m }, n: add.length };
        }
        const from = cut ?? { s, m, n: add.length };
        next.push({ s: from.s, m: from.m, p, log: [...n.log, add.slice(0, from.n)], v: worth(s) });
        if (s.ended === 1) {
          const score = swallowScore(s);
          if (!best || score > best.score) best = { score, tick: s.tick, log: [...n.log.flat(), ...add], state: s };
          if (score === 200) return best;
        }
      }
    }
    next.sort((a, b) => b.v - a.v);
    beam = [];
    const seen = new Set<string>();
    for (const n of next) {
      if (n.s.ended) continue;
      const key = `${n.s.eaten}/${n.s.skims}/${Math.round(n.s.x / 256 / 40)}/${Math.round(n.s.y / 256 / 40)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      beam.push(n);
      if (beam.length >= (opts.beam ?? 4)) break;
    }
    if (beam.every((n) => n.s.tick > SWALLOW_SPEED.fullAt)) break;
  }
  return best ?? { score: 0, tick: last.tick, log: [], state: last };
}

if (import.meta.main) {
  const level = (process.argv[2] ?? "normal") as Level;
  for (let i = 0; i < Number(process.argv[3] ?? 4); i++) {
    const t = performance.now();
    const p = solveSwallow(1000 + i * 7919, level, { tries: Number(process.argv[4] ?? 14), beam: Number(process.argv[5] ?? 4), rev: process.argv[6] === "2" ? 2 : 1 });
    console.log(level, i, p.score, `${(p.tick / 60).toFixed(1)}s`, "eaten", p.state.eaten, "skims", p.state.skims, "r", Math.round(p.state.r / 256), "bumps", p.state.bumps, "events", p.log.length, `${((performance.now() - t) / 1000).toFixed(1)}s`);
  }
}
