/**
 * Bring It Down's scripted players (bringdownRev 1): one finger each, sending only what a finger sends (down, its places,
 * up, one event a tick) and reading only what is on screen. `random` swipes at whatever it sees, `beginner` takes any tower
 * in reach, `good` picks the swipe that rocks most and uses the lean when it must, `great` plans the whole block first, the
 * gap and (from Hard) two branches at once: its clean rounds prove the deals (scripts/fragile-bringdown-deal.ts).
 * `neighbour` is the lazy hand: always the nearest tower, never the lean. Deterministic.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { rngBelow } from "../src/lib/arcade/engine";
import {
  BD_CHECKPOINT_INTERVAL, BD_DOWN, BD_FALL, BD_INPUT, BD_ROCK, BD_UP, BRINGDOWN_LEVELS, bdDir, bdHits, bdReach, bringdownBlock, bringdownCheckpoint, bringdownInit, bringdownScore, bringdownStep, bringdownWith,
  type BdBlock, type BdDir, type BringdownRev, type BringdownState,
} from "../src/lib/arcade/bringdown";
import { encodeBringdownRun, replayBringdownRun, type BringdownResult } from "../src/lib/duel/bringdown";
import { bits, falls, type Fall } from "./bringdown-solve";
import type { Level } from "../src/lib/levels/levels";

export type BringdownPlayer = "random" | "beginner" | "good" | "great" | "neighbour";
interface Hand {
  /** Ticks before it acts on a tower that starts to rock, between swipes, and over a new charge. */
  see: number;
  rest: number;
  think: number;
  /** Aim error (radians). */
  aim: number;
}
const HANDS: Record<BringdownPlayer, Hand> = {
  random: { see: 26, rest: 16, think: 30, aim: 0.5 },
  beginner: { see: 26, rest: 14, think: 34, aim: 0.2 },
  good: { see: 15, rest: 8, think: 28, aim: 0.08 },
  neighbour: { see: 12, rest: 4, think: 24, aim: 0 },
  great: { see: 7, rest: 2, think: 22, aim: 0 },
};
/** A swipe as the finger draws it: five places, 7 px apart, and its direction as the sim will read it. */
const STEP = 7;
const PLACES = 5;

interface Move {
  dx: number;
  dy: number;
  /** 0 against the lean only, 1 with it only, 2 either. */
  lean: 0 | 1 | 2;
}

/** One run's log. `salt` seeds the player's own errors; `style` changes how the great player orders its search, `branches` how many towers it keeps rocking at once. */
export function bringdownPlay(seed: number, level: Level, player: BringdownPlayer, salt = 1, style = 0, branches = 2, rev: BringdownRev = 1): { events: ArcadeInputEvent[]; state: BringdownState } {
  const hand = HANDS[player];
  const lv = BRINGDOWN_LEVELS[level];
  let rng = (seed ^ (salt * 0x9e3779b1)) | 0;
  const r = () => {
    const d = rngBelow(rng, 1 << 20);
    rng = d.state;
    return d.value / (1 << 20);
  };
  const gauss = () => r() + r() + r() + r() - 2;
  let s = bringdownInit(seed, level, rev);
  const events: ArcadeInputEvent[] = [];
  let swipe: { x: number; y: number; dx: number; dy: number; n: number } | null = null;
  let rest = 0;
  let think = -1;
  let plan: Map<number, Move> | null = null;
  let planBlock = -1;

  /** The direction the sim reads from a swipe towards an angle: its places are whole px. */
  const read = (a: number): { dx: number; dy: number; u: BdDir } => {
    const dx = Math.round(Math.cos(a) * STEP * (PLACES - 1));
    const dy = Math.round(Math.sin(a) * STEP * (PLACES - 1));
    return { dx, dy, u: bdDir(dx, dy) };
  };
  const bad = (B: BdBlock, k: number, u: BdDir, len: number) => B.homes.some((h, i) => !s.homesHit[i] && bdHits(B.towers[k]!, u, len, h));
  const meets = (B: BdBlock, k: number, u: BdDir, len: number, left: Iterable<number>) => [...left].filter((j) => j !== k && bdHits(B.towers[k]!, u, len, B.towers[j]!));
  let table: Fall[][] = [];
  /** What tower k can do with `up` still standing: the towers it rocks, and the swipe that does it and hits no home. */
  const moves = (B: BdBlock, k: number, up: number, first: boolean): [number, Move][] => {
    const out = new Map<number, Move>();
    for (const f of table[k]!) {
      const n = !B.towers[k]!.steel && !f.nearHome ? f.near & up : -1;
      const far = !first && !f.farHome ? f.far & up : -1;
      const add = (m: number, lean: Move["lean"]) => {
        const old = out.get(m);
        if (!old || (lean === 2 && old.lean !== 2) || (lean === 0 && old.lean === 1)) out.set(m, { dx: f.dx, dy: f.dy, lean });
      };
      if (n >= 0 && n === far) add(n, 2);
      else {
        if (n >= 0) add(n, first ? 2 : 0);
        if (far >= 0) add(far, 1);
      }
    }
    return [...out];
  };
  /** A swipe for every tower, so that those rocking (oldest first) and what they set rocking take all of `up`; or null. */
  const line = (B: BdBlock, live: readonly number[], up: number, first: boolean, budget: { n: number }, dead = new Set<string>()): [number, Move][] | null => {
    if (!live.length) return up ? null : [];
    if (live.length === 1 && !up) return [];
    const key = `${live.join()}/${up}`;
    if (budget.n-- < 0 || dead.has(key)) return null;
    const k = live[0]!;
    const rest = live.slice(1);
    const near = (m: number) => {
      let sum = 0;
      B.towers.forEach((t, j) => {
        if (m & (1 << j)) B.towers.forEach((q, z) => (sum += up & (1 << z) && !(m & (1 << z)) && Math.hypot(q.x - t.x, q.y - t.y) < 130 ? 1 : 0));
      });
      return sum / Math.max(1, bits(m));
    };
    const next = moves(B, k, up, first)
      .filter(([m]) => bits(m) + rest.length <= branches && (m || rest.length))
      .map(([m, move]) => ({ m, move, w: (m ? near(m) : 5) + (move.lean === 1 ? 1.5 : 0) - (branches > 1 && bits(m) === 2 ? 6 : 0) + (style ? (((m % 97) * 7 + style * 13) % 5) * 0.7 : 0) }))
      .sort((x, y) => x.w - y.w);
    for (const { m, move } of next) {
      const more = line(B, [...rest, ...B.towers.flatMap((_, j) => (m & (1 << j) ? [j] : []))], up & ~m, false, budget, dead);
      if (more) return [[k, move], ...more];
    }
    dead.add(key);
    return null;
  };
  const start = (k: number, dx: number, dy: number) => {
    const p = bringdownBlock(s).towers[k]!;
    const e = hand.aim ? gauss() * hand.aim : 0;
    const a = Math.atan2(dy, dx) + e;
    const m = hand.aim ? read(a) : { dx, dy };
    swipe = { x: p.x, y: p.y, dx: m.dx, dy: m.dy, n: 0 };
  };

  const decide = (): void => {
    const B = bringdownBlock(s);
    if (s.block !== planBlock) {
      planBlock = s.block;
      plan = null;
      think = -1;
      if (player === "great") table = falls(B);
    }
    if (s.wait || rest-- > 0) return;
    const T = s.towers;
    const left = new Set(T.flatMap((t, k) => (t.st === BD_UP || t.st === BD_ROCK ? [k] : [])));
    if (!left.size) return;
    const rocking = T.flatMap((t, k) => (t.st === BD_ROCK ? [k] : [])).sort((a, b) => T[a]!.at - T[b]!.at);
    if (rocking.length) {
      const k = rocking[0]!;
      const age = s.tick - T[k]!.at;
      if ((age < hand.see && player !== "great") || left.size === 1) return;
      const p = B.towers[k]!;
      const free = new Set([...left].filter((j) => j === k || T[j]!.st === BD_UP));
      const now = (m: Move, of = k) => {
        const w = bringdownWith(level, of, T[of]!, s.tick + PLACES, bdDir(m.dx, m.dy));
        return m.lean === 2 || (m.lean === 1) === w;
      };
      if (player === "great") {
        const falling = T.some((t) => t.st === BD_FALL);
        if (!plan || rocking.some((q) => !plan!.has(q))) {
          const found = falling ? null : line(B, rocking, [...left].reduce((m, j) => (T[j]!.st === BD_UP ? m | (1 << j) : m), 0), false, { n: 4000 });
          if (found) plan = new Map(found);
        }
        // Whichever rocking tower's swipe is on now, the oldest first.
        const go = rocking.find((q) => s.tick - T[q]!.at >= hand.see && plan?.has(q) && now(plan.get(q)!, q));
        if (go !== undefined) {
          const m = plan!.get(go)!;
          start(go, m.dx, m.dy);
          return;
        }
        if (plan?.has(k) || falling) return;
      }
      if (player === "neighbour") {
        const near = [...free].filter((j) => j !== k).sort((a, b) => Math.hypot(B.towers[a]!.x - p.x, B.towers[a]!.y - p.y) - Math.hypot(B.towers[b]!.x - p.x, B.towers[b]!.y - p.y))[0];
        if (near !== undefined) {
          const m = read(Math.atan2(B.towers[near]!.y - p.y, B.towers[near]!.x - p.x));
          start(k, m.dx, m.dy);
        }
        return;
      }
      // Any swipe that rocks something, the best it can see.
      const opts: { m: Move; v: number }[] = [];
      for (const j of free) {
        if (j === k) continue;
        const q = B.towers[j]!;
        const m = read(Math.atan2(q.y - p.y, q.x - p.x));
        const n = p.steel || bad(B, k, m.u, p.h) ? 0 : meets(B, k, m.u, p.h, free).length;
        const f = bad(B, k, m.u, bdReach(p.h)) ? 0 : meets(B, k, m.u, bdReach(p.h), free).length;
        const best = Math.max(n, f);
        if (best) opts.push({ m: { dx: m.dx, dy: m.dy, lean: n && f ? 2 : n ? 0 : 1 }, v: (player === "random" ? 0 : best) + r() * (player === "beginner" ? 2 : 0.5) - (n ? 0 : 0.4) });
      }
      opts.sort((a, b) => b.v - a.v);
      const top = opts[0];
      if (player === "random") {
        const a = r() * 6.28;
        const m = read(top && r() < 0.4 ? Math.atan2(top.m.dy, top.m.dx) : a);
        start(k, m.dx, m.dy);
        return;
      }
      if (top) {
        if (player === "beginner" ? r() < 0.5 || now(top.m) : now(top.m) || age > lv.rock - 8) start(k, top.m.dx, top.m.dy);
        return;
      }
      // Nothing in reach: with another rocking it lets this one go, clear of the homes.
      if (rocking.length > 1 || age > lv.rock - 24) {
        for (let q = 0; q < 24; q++) {
          const m = read((q * 6.283) / 24 + r());
          if (!bad(B, k, m.u, bdReach(p.h)) && (!p.steel || bringdownWith(level, k, T[k]!, s.tick + PLACES, m.u))) {
            start(k, m.dx, m.dy);
            return;
          }
        }
      }
      return;
    }
    if (T.some((t) => t.st === BD_FALL) || !s.charges) return;
    if (think < 0) think = hand.think;
    if (think-- > 0) return;
    think = -1;
    if (player === "great") {
      // The line the city was laid out on is one a planner can see: its first tower is tried first.
      for (const k of [B.path[0]!, ...left]) {
        if (!left.has(k) || B.towers[k]!.steel) continue;
        const found = line(B, [k], [...left].reduce((m, j) => (j === k ? m : m | (1 << j)), 0), true, { n: 3000 });
        if (found) {
          plan = new Map(found);
          const m = plan.get(k) ?? { dx: 28, dy: 0, lean: 0 };
          start(k, m.dx, m.dy);
          return;
        }
      }
    }
    let best: { k: number; dx: number; dy: number; v: number } | null = null;
    for (const k of left) {
      const p = B.towers[k]!;
      for (const j of left) {
        if (j === k) continue;
        const q = B.towers[j]!;
        const m = read(Math.atan2(q.y - p.y, q.x - p.x));
        const n = bad(B, k, m.u, p.h) ? 0 : meets(B, k, m.u, p.h, left).length;
        const v = n ? (player === "good" || player === "great" ? n + r() * 0.8 : r()) : -r();
        if (!best || v > best.v) best = { k, dx: m.dx, dy: m.dy, v };
      }
    }
    if (best) start(best.k, best.dx, best.dy);
    else {
      const k = [...left][0]!;
      const m = read(r() * 6.28);
      start(k, m.dx, m.dy);
    }
  };

  const cps: ReturnType<typeof bringdownCheckpoint>[] = [];
  let down = false;
  let at = { x: 0, y: 0 };
  while (!s.ended) {
    if (!swipe && !down) decide();
    let ev: ArcadeInputEvent | null = null;
    const t = s.tick + 1;
    if (swipe) {
      const w: { x: number; y: number; dx: number; dy: number; n: number } = swipe;
      at = { x: w.x + Math.round((w.dx * w.n) / (PLACES - 1)), y: w.y + Math.round((w.dy * w.n) / (PLACES - 1)) };
      ev = { t, k: BD_INPUT, a: at.x, b: at.y, c: 1, d: 0 };
      down = true;
      w.n++;
      if (w.n >= PLACES) swipe = null;
    } else if (down) {
      ev = { t, k: BD_INPUT, a: at.x, b: at.y, c: 0, d: 0 };
      down = false;
      rest = hand.rest;
    }
    if (ev) events.push(ev);
    s = bringdownStep(s, ev);
    if (s.tick % BD_CHECKPOINT_INTERVAL === 0) cps.push(bringdownCheckpoint(s));
  }
  checkpoints.set(events, cps);
  return { events, state: s };
}
const checkpoints = new WeakMap<ArcadeInputEvent[], ReturnType<typeof bringdownCheckpoint>[]>();

/** The run as the phone sends it, and the server's replay of it. */
export function bringdownServerRun(seed: number, level: Level, run: { events: ArcadeInputEvent[]; state: BringdownState }, rev: BringdownRev = 1): { raw: string; result: BringdownResult } {
  const raw = encodeBringdownRun({ seed, claimedScore: bringdownScore(run.state), events: run.events, endTick: run.state.tick, checkpoints: checkpoints.get(run.events) ?? [] });
  return { raw, result: replayBringdownRun(seed, raw, level, undefined, rev) };
}

/** A proved 200 on this seed through the server replay, or null. */
export function bringdownOracle(seed: number, level: Level, rev: BringdownRev = 1): { raw: string; result: BringdownResult; events: ArcadeInputEvent[] } | null {
  for (let q = 0; q < 8; q++) {
    const run = bringdownPlay(seed, level, "great", 1 + q, q >> 1, q % 2 ? 1 : 2, rev);
    if (bringdownScore(run.state) !== 200) continue;
    const sent = bringdownServerRun(seed, level, run, rev);
    if (sent.result.score === 200 && !sent.result.flagged) return { ...sent, events: run.events };
  }
  return null;
}
export { BD_DOWN };
