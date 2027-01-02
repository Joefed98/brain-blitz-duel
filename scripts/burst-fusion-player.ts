/**
 * A player for Fission burstRev 18 and 19 that keeps human limits, for the proved deals (scripts/burst18-deal.ts, burst19-deal.ts): it starts no press
 * and fires no beam until 250 ms after the latest split, fusion or entrance (REACT), holds a move for at least 150 ms (MOVE) and
 * aims at least 2 px inside an atom. It plans one beam at a time: every atom's path is known, so each candidate is an atom, a
 * part of it (left, middle, right) and a meeting tick; a beam search over real sim states keeps the most promising runs.
 *
 *   bun scripts/burst-fusion-player.ts <level> <count> [beam] [rev]
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { burstAtomsOf, burstEdge, burstGameFor, burstCheckpoint, BURST_CHECKPOINT_INTERVAL, BURST_TALL_H, BURST_WORLD_W, type BurstDirection, type BurstState } from "../src/lib/arcade/burst";
import { burstFusionParts, BURST_REV_FUSION, fusionBody, fusionPar, fusionRadius } from "../src/lib/arcade/burstFusion";
import { FUSION_TUNING as T } from "../src/lib/arcade/burstFusionTuning";
import { encodeBurstRun, replayBurstRun } from "../src/lib/duel/burst";
import type { Level } from "../src/lib/levels/levels";
import { roomSeed } from "./arcade-skill-bands/games";

export const REACT = 15;
export const MOVE = 9;
const FP = 256;
const BEAM_FP = 9 * FP;
const AHEAD = 170;

const gameAt = (level: Level, rev: number) => burstGameFor(rev, level);
type Game = ReturnType<typeof gameAt>;

interface Node {
  s: BurstState;
  log: Link | null;
  /** The first tick a new input may start. */
  ready: number;
  rank: number;
}
interface Link {
  e: ArcadeInputEvent;
  back: Link | null;
}

/** Hits left to land, unstable atoms counted for less: each may take another with it. */
function left(s: BurstState): number {
  const fu = s.fu!;
  let n = 0;
  for (let w = s.wave; w < fu.worth.length; w++) n += fu.worth[w]! * 0.7 + 2;
  for (const b of s.balls) n += b.ring !== undefined ? b.ring + 1 + 0.7 * fu.lv.bossInto.reduce((a, k) => a + burstAtomsOf(k.size), 0) : burstAtomsOf(b.size) * (b.unstable ? 0.45 : 1);
  return n;
}

/** Plays `s` on from `log`: a hold of `n` ticks towards `dir`, then a beam at tick `fireAt` (0: none), until it is settled. */
function play(game: Game, node: Node, dir: BurstDirection, n: number, start: number, fireAt: number, until: number): Node | null {
  let { s, log } = node;
  const send = (d: BurstDirection, fire: boolean) => {
    const e = burstEdge(s, d, fire);
    if (e) log = { e, back: log };
    s = game.step(s, e);
  };
  const lives = s.lives;
  let event = 0;
  let fired = 0;
  const from = s;
  for (let guard = 0; guard < 400; guard++) {
    if (game.isOver(s) || s.lives < lives) break;
    const t = s.tick + 1;
    const d: BurstDirection = n && t >= start && t < start + n ? dir : 0;
    const before = s;
    if (d !== s.heldDir) send(d, false);
    else if (t === fireAt) {
      send(d, true);
      fired = 1;
    } else send(d, false);
    if (s.hits !== before.hits || s.wave !== before.wave) {
      // A fusion before the beam (or in the middle of a hold) is news: a plan it interrupts is not one a person could make.
      if (n ? s.tick < start + n || (fireAt && !fired) : fireAt && !fired) return null;
      event = s.tick;
    }
    if (fireAt ? fired && !s.shots.length : s.tick >= until) break;
  }
  if (s.lives < lives || (fireAt && s.hits === from.hits)) return null;
  // Settled: the beam has landed. Wait out the reaction, and a gap between waves.
  return settle(game, { s, log, ready: Math.max(event, node.ready - REACT) + REACT, rank: 0 });
}
function settle(game: Game, node: Node): Node | null {
  let { s } = node;
  let { ready } = node;
  const lives = s.lives;
  while (!game.isOver(s) && (s.tick + 1 < ready || !s.balls.length)) {
    const was = s;
    s = game.step(s, null);
    if (s.wave !== was.wave || s.hits !== was.hits) ready = s.tick + REACT;
  }
  if (s.lives < lives) return null;
  const parts = s.fu!;
  // A wave past its par can no longer score its speed points.
  if (s.cleared < parts.took.length && s.balls.length && s.tick - s.waveAt! > fusionPar(parts, s.wave - 1)) return null;
  if (parts.took.some((t, w) => t > fusionPar(parts, w))) return null;
  return { s, log: node.log, ready, rank: s.tick + 64 * left(s) + Math.abs(s.x / FP - BURST_WORLD_W / 2) / 8 };
}

function options(game: Game, node: Node): Node[] {
  const s0 = node.s;
  const { walk, half, beam } = fusionBody(s0);
  // Where every atom will be, the cannon out of the way.
  const paths: { size: number; r: number; x: number; y: number; id: number }[][] = [];
  let g: BurstState = { ...s0, invuln: 1e9, shots: [] };
  let fuse = 0;
  for (let k = 0; k < AHEAD; k++) {
    const f = g.fu!.fusions;
    g = game.step(g, null);
    if (!fuse && g.fu!.fusions > f) fuse = g.tick;
    paths.push(g.wave === s0.wave ? g.balls.map((b) => ({ size: b.size, r: fusionRadius(g, b), x: b.x, y: b.y, id: b.id! * 4 + (b.ring ?? 3) })) : []);
  }
  const base = s0.tick + 1;
  const x0 = Math.round(s0.x / FP);
  const start = Math.max(base, node.ready);
  const found: { t: number; dir: BurstDirection; n: number; fireAt: number; key: string }[] = [];
  const count = new Map<string, number>();
  for (let k = 0; k < AHEAD; k++) {
    for (const b of paths[k]!) {
      for (const part of [0, -1, 1]) {
        const key = `${b.id}:${part}`;
        const have = count.get(key) ?? 0;
        if (have >= 2) continue;
        // Aim 2 px inside the atom and 2 px inside the part of it meant.
        const edge = (b.r * T.centrePct) / 100;
        const want = b.x / FP + part * ((edge + b.r) / 2);
        const span = part ? (b.r - edge) / 2 - 2 : edge - 2;
        const hit = base + k;
        const climb = Math.max(0, Math.ceil((BURST_TALL_H * FP - (b.y + b.r * FP)) / BEAM_FP) - 1);
        const fireAt = hit - climb;
        if (fireAt < start || (fuse && fireAt >= fuse)) continue;
        let n = Math.round((want - x0) / walk);
        if (n && Math.abs(n) < MOVE) n = Math.abs(want - x0) <= span ? 0 : n;
        const x = x0 + n * walk;
        if (Math.abs(x - want) > span || x < half || x > BURST_WORLD_W - half) continue;
        const hold = Math.abs(n);
        if ((n && hold < MOVE) || fireAt < start + hold + (n ? 1 : 0)) continue;
        // Nothing else in the beam's way.
        let clear = true;
        for (let j = 0; j <= climb && clear; j++) {
          const at = fireAt + j - base;
          const top = BURST_TALL_H * FP - BEAM_FP * (j + 1);
          const first = paths[at]!.find((o) => Math.abs(o.x - x * FP) <= (o.r + beam) * FP && o.y + o.r * FP >= top);
          if (first) clear = first.id === b.id && at === k;
        }
        if (!clear) continue;
        if (have && hit < found.findLast((o) => o.key === key)!.t + 12) continue;
        count.set(key, have + 1);
        found.push({ t: hit, dir: n < 0 ? -1 : n ? 1 : 0, n: hold, fireAt, key });
      }
    }
  }
  found.sort((a, b) => a.t - b.t);
  const out: Node[] = [];
  for (const o of found.slice(0, 26)) {
    const next = play(game, node, o.dir, o.n, start, o.fireAt, 0);
    if (next) out.push(next);
  }
  if (fuse) {
    const next = play(game, node, 0, 0, start, 0, fuse);
    if (next) out.push(next);
  }
  if (out.length < 6)
    for (const dir of [-1, 1] as const)
      for (const n of [10, 20, 34, 50]) {
        const next = play(game, node, dir, n, start, 0, start + n);
        if (next) out.push({ ...next, rank: next.rank + 40 });
      }
  return out;
}

export interface FusionRun {
  score: number;
  raw: string;
  seconds: number;
  state: BurstState;
}
export function finishRun(seed: number, level: Level, events: readonly ArcadeInputEvent[], rev: number = BURST_REV_FUSION): FusionRun {
  const game = gameAt(level, rev);
  const by = new Map(events.map((e) => [e.t, e]));
  const checkpoints = [];
  let s = game.init(seed);
  while (!game.isOver(s)) {
    s = game.step(s, by.get(s.tick + 1) ?? null);
    if (s.tick % BURST_CHECKPOINT_INTERVAL === 0) checkpoints.push(burstCheckpoint(s));
  }
  return { score: game.score(s), raw: encodeBurstRun({ seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints } as never), seconds: s.tick / 60, state: s };
}
export const serverFusion = (seed: number, level: Level, raw: string, rev: number = BURST_REV_FUSION) => replayBurstRun(seed, raw, rev, level);

export function playFusion(seed: number, level: Level, beam: number, rev: number = BURST_REV_FUSION): FusionRun | null {
  const game = gameAt(level, rev);
  let front: Node[] = [settle(game, { s: game.init(seed), log: null, ready: 0, rank: 0 })!];
  for (let depth = 0; depth < 260 && front.length; depth++) {
    const next: Node[] = [];
    const seen = new Set<string>();
    for (const node of front)
      for (const o of options(game, node)) {
        if (o.s.done) {
          const events: ArcadeInputEvent[] = [];
          for (let l = o.log; l; l = l.back) events.push(l.e);
          return finishRun(seed, level, events.reverse(), rev);
        }
        const key = `${o.s.tick}:${o.s.x}:${o.s.hits}:${o.s.balls.length}`;
        if (seen.has(key)) continue;
        seen.add(key);
        next.push(o);
      }
    front = next.sort((a, b) => a.rank - b.rank).slice(0, beam);
  }
  return null;
}

if (import.meta.main) {
  const level = (process.argv[2] ?? "normal") as Level;
  const count = Number(process.argv[3] ?? 5);
  const beam = Number(process.argv[4] ?? 6);
  const rev = Number(process.argv[5] ?? BURST_REV_FUSION);
  for (let i = 0; i < count; i++) {
    const seed = roomSeed(i);
    const t0 = performance.now();
    const run = playFusion(seed, level, beam, rev);
    if (!run) {
      console.log(level, seed, "no run", Math.round(performance.now() - t0), "ms");
      continue;
    }
    const r = serverFusion(seed, level, run.raw, rev);
    const fu = run.state.fu!;
    console.log(level, seed, r.score, r.flagged, `${run.seconds.toFixed(1)} s`, burstFusionParts(r.state)!.map((p) => p.points).join("/"), `fusions ${fu.fusions}`, `took ${fu.took.join(",")}`, `par ${fu.took.map((_, w) => fusionPar(fu, w)).join(",")}`, `beams ${fu.landed.join(",")} missed ${fu.missed.join(",")} lives ${run.state.lives}`, Math.round(performance.now() - t0), "ms");
  }
}
