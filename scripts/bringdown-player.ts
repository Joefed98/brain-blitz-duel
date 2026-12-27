/**
 * Bring It Down's scripted players (bringdownRev 1): one finger each, sending only what a finger sends (down, its places,
 * up, one event a tick) and reading only what is on screen. `random` swipes at whatever it sees, `beginner` takes any tower
 * in reach, `good` picks the swipe that rocks most and uses the lean when it must, `great` plans a line through the whole
 * block first: its clean rounds prove the deals (scripts/bringdown-deal.ts). Deterministic.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { rngBelow } from "../src/lib/arcade/engine";
import {
  BD_CHECKPOINT_INTERVAL, BD_DOWN, BD_FALL, BD_INPUT, BD_ROCK, BD_UP, BRINGDOWN_LEVELS, bdDir, bdHits, bdReach, bringdownBlock, bringdownCheckpoint, bringdownInit, bringdownScore, bringdownStep, bringdownWith,
  type BdBlock, type BdDir, type BringdownState,
} from "../src/lib/arcade/bringdown";
import { encodeBringdownRun, replayBringdownRun, type BringdownResult } from "../src/lib/duel/bringdown";
import type { Level } from "../src/lib/levels/levels";

export type BringdownPlayer = "random" | "beginner" | "good" | "great";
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

/** One run's log. `salt` seeds the player's own errors; `style` changes how the great player orders its search. */
export function bringdownPlay(seed: number, level: Level, player: BringdownPlayer, salt = 1, style = 0): { events: ArcadeInputEvent[]; state: BringdownState } {
  const hand = HANDS[player];
  const lv = BRINGDOWN_LEVELS[level];
  let rng = (seed ^ (salt * 0x9e3779b1)) | 0;
  const r = () => {
    const d = rngBelow(rng, 1 << 20);
    rng = d.state;
    return d.value / (1 << 20);
  };
  const gauss = () => r() + r() + r() + r() - 2;
  let s = bringdownInit(seed, level);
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
  /** Every move from tower k that rocks exactly one more of `left`: [the one it rocks, the move]. */
  const single = (B: BdBlock, k: number, left: Set<number>, first: boolean): [number, Move][] => {
    const out: [number, Move][] = [];
    const p = B.towers[k]!;
    for (const j of left) {
      if (j === k) continue;
      const q = B.towers[j]!;
      const a = Math.atan2(q.y - p.y, q.x - p.x);
      let best: Move | null = null;
      for (const da of [0, 0.06, -0.06, 0.12, -0.12]) {
        const m = read(a + da);
        const near = !p.steel && !bad(B, k, m.u, p.h) ? meets(B, k, m.u, p.h, left) : [];
        const far = !first && !bad(B, k, m.u, bdReach(p.h)) ? meets(B, k, m.u, bdReach(p.h), left) : [];
        const n = near.length === 1 && near[0] === j;
        const f = far.length === 1 && far[0] === j;
        if (n && f) {
          best = { dx: m.dx, dy: m.dy, lean: 2 };
          break;
        }
        if (n && (!best || best.lean === 1)) best = { dx: m.dx, dy: m.dy, lean: 0 };
        else if (f && !best) best = { dx: m.dx, dy: m.dy, lean: 1 };
      }
      if (best) out.push([j, best]);
    }
    return out;
  };
  /** A line through every tower of `left` starting at k, or null. */
  const line = (B: BdBlock, k: number, left: Set<number>, first: boolean, budget: { n: number }): [number, Move][] | null => {
    if (budget.n-- < 0) return null;
    const after = new Set(left);
    after.delete(k);
    if (!after.size) return [];
    const near = (j: number) => [...after].filter((z) => z !== j && Math.hypot(B.towers[z]!.x - B.towers[j]!.x, B.towers[z]!.y - B.towers[j]!.y) < 130).length;
    const next = single(B, k, after, first).map(([j, m]) => ({ j, m, w: near(j) + (m.lean === 1 ? 1.5 : 0) + (style ? ((j * 7 + style * 13) % 5) * 0.5 : 0) })).sort((a, b) => a.w - b.w);
    for (const { j, m } of next) {
      const more = line(B, j, after, false, budget);
      if (more) return [[k, m], ...more];
    }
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
    }
    if (s.wait || rest-- > 0) return;
    const T = s.towers;
    const left = new Set(T.flatMap((t, k) => (t.st === BD_UP || t.st === BD_ROCK ? [k] : [])));
    if (!left.size) return;
    const rocking = T.flatMap((t, k) => (t.st === BD_ROCK ? [k] : [])).sort((a, b) => T[a]!.at - T[b]!.at);
    if (rocking.length) {
      const k = rocking[0]!;
      const age = s.tick - T[k]!.at;
      if (age < hand.see || left.size === 1) return;
      const p = B.towers[k]!;
      const free = new Set([...left].filter((j) => j === k || T[j]!.st === BD_UP));
      const now = (m: Move) => {
        const w = bringdownWith(level, k, T[k]!, s.tick + PLACES, bdDir(m.dx, m.dy));
        return m.lean === 2 || (m.lean === 1) === w;
      };
      if (player === "great") {
        let m = plan?.get(k);
        if (!m || free.size !== left.size) {
          const found = line(B, k, free, false, { n: 4000 });
          plan = found ? new Map(found) : null;
          m = plan?.get(k);
        }
        if (m) {
          if (now(m)) start(k, m.dx, m.dy);
          return;
        }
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
        const found = line(B, k, left, true, { n: 6000 });
        if (found) {
          plan = new Map(found);
          const m = plan.get(k) ?? { dx: 24, dy: 0, lean: 0 };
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
export function bringdownServerRun(seed: number, level: Level, run: { events: ArcadeInputEvent[]; state: BringdownState }): { raw: string; result: BringdownResult } {
  const raw = encodeBringdownRun({ seed, claimedScore: bringdownScore(run.state), events: run.events, endTick: run.state.tick, checkpoints: checkpoints.get(run.events) ?? [] });
  return { raw, result: replayBringdownRun(seed, raw, level) };
}

/** A proved 200 on this seed through the server replay, or null. */
export function bringdownOracle(seed: number, level: Level): { raw: string; result: BringdownResult; events: ArcadeInputEvent[] } | null {
  for (let style = 0; style < 4; style++) {
    const run = bringdownPlay(seed, level, "great", 1 + style, style);
    if (bringdownScore(run.state) !== 200) continue;
    const sent = bringdownServerRun(seed, level, run);
    if (sent.result.score === 200 && !sent.result.flagged) return { ...sent, events: run.events };
  }
  return null;
}
export { BD_DOWN };
