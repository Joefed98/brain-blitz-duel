/**
 * Past Lives' oracle (pastRev 1 and 2; docs/arcade-standard/pastlives.md): a planner that finishes every life without touching a
 * ghost, fast enough for full Speed, and hands back the input log a phone would have sent. The log is then played through the
 * server's own replay (replayPastRun), and only that score counts as proof.
 *
 * It plans life by life. A leg (one cell to the next) is an A* search over place and time that runs the sim's own movement
 * (pastMove) a few ticks at a time, so what it plans is what happens; a life tries the orders of its cells shortest first.
 * Script-only: floats are fine here, the result is a log of whole px.
 */
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { PAST_BODY, PAST_CELL, PAST_COVER_LIFE, PAST_INPUT_TARGET, PAST_REV_FIRST, pastClampTarget, pastGameFor, pastGhostStep, pastLevelAt, pastLevelOf, pastMove, pastTouch, type PastRev, type PastState } from "../src/lib/arcade/pastlives";
import { encodePastRun, replayPastRun, type PastResult } from "../src/lib/duel/pastlives";
import type { Level } from "../src/lib/levels/levels";

const U = 256;
const STEP = 5;
const TAKE = PAST_BODY + PAST_CELL;
const DIRS = Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)] as const);

interface Node {
  x: number;
  y: number;
  lt: number;
  /** Cells taken so far this life. */
  got: number;
  tx: number;
  ty: number;
  /** Ticks this target was held to get here. */
  held: number;
  from: Node | null;
  f: number;
}

class Heap {
  private a: Node[] = [];
  get size() {
    return this.a.length;
  }
  push(n: Node) {
    const a = this.a;
    let i = a.length;
    a.push(n);
    while (i) {
      const p = (i - 1) >> 1;
      if (a[p]!.f <= n.f) break;
      a[i] = a[p]!;
      i = p;
    }
    a[i] = n;
  }
  pop(): Node {
    const a = this.a;
    const top = a[0]!;
    const n = a.pop()!;
    if (a.length) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= a.length) break;
        if (c + 1 < a.length && a[c + 1]!.f < a[c]!.f) c++;
        if (a[c]!.f >= n.f) break;
        a[i] = a[c]!;
        i = c;
      }
      a[i] = n;
    }
    return top;
  }
}

/** The ghosts of `s` as plain runs, for a quick check of a place and a time. */
function clearAt(s: PastState): (x: number, y: number, lt: number) => boolean {
  const back = pastLevelAt(s.level, s.rev).back;
  const live = s.ghosts.filter((g) => !g.burnt);
  const touch2 = (pastTouch(s.rev) * U) ** 2;
  return (x, y, lt) => {
    if (lt < PAST_COVER_LIFE) return true;
    for (const g of live) {
      const i = pastGhostStep(g, lt, back);
      if (i < 0) continue;
      const dx = g.path[2 * i]! - x;
      const dy = g.path[2 * i + 1]! - y;
      if (dx * dx + dy * dy < touch2) return false;
    }
    return true;
  };
}

/** From `start` to cell `goal` of this life (picking up any other on the way), touching nobody; null when the search gives up. */
function leg(s: PastState, start: Node, goal: { x: number; y: number }, clear: ReturnType<typeof clearAt>, limit: number): Node | null {
  const walls = s.plan.walls;
  const speed = pastLevelAt(s.level, s.rev).speed;
  const cells = s.plan.lives[s.life]!;
  const h = (x: number, y: number) => Math.max(0, Math.hypot(goal.x * U - x, goal.y * U - y) - TAKE * U) / speed;
  const open = new Heap();
  const seen = new Set<number>();
  open.push({ ...start, from: start, held: 0, f: start.lt + h(start.x, start.y) });
  let popped = 0;
  while (open.size && popped++ < limit) {
    const n = open.pop();
    const key = ((n.x >> 11) * 128 + (n.y >> 11)) * 4096 + n.lt;
    if (seen.has(key)) continue;
    seen.add(key);
    const aim = (x: number, y: number) => {
      const t = pastClampTarget(Math.round(x), Math.round(y));
      let px = n.x;
      let py = n.y;
      let got = n.got;
      for (let k = 1; k <= STEP; k++) {
        const p = pastMove(walls, px, py, t.x, t.y, speed, s.rev);
        px = p.x;
        py = p.y;
        for (let c = 0; c < cells.length; c++) if (!(got & (1 << c)) && Math.hypot(cells[c]!.x * U - px, cells[c]!.y * U - py) <= TAKE * U) got |= 1 << c;
        if (!clear(px, py, n.lt + k)) return null;
        const at = Math.hypot(goal.x * U - px, goal.y * U - py);
        if (at <= TAKE * U) return { x: px, y: py, lt: n.lt + k, got, tx: t.x, ty: t.y, held: k, from: n, f: 0 } satisfies Node;
      }
      open.push({ x: px, y: py, lt: n.lt + STEP, got, tx: t.x, ty: t.y, held: STEP, from: n, f: n.lt + STEP + h(px, py) * 1.02 });
      return null;
    };
    const direct = aim(goal.x, goal.y);
    if (direct) return direct;
    const reach = (speed * STEP * 2) / U;
    for (const [c, d] of DIRS) {
      const hit = aim(n.x / U + c * reach, n.y / U + d * reach);
      if (hit) return hit;
    }
    aim(n.x / U, n.y / U);
  }
  return null;
}

function orders(s: PastState, best: number): number[][] {
  const cells = s.plan.lives[s.life]!;
  const next = s.plan.lives[s.life + 1];
  const out: { o: number[]; d: number }[] = [];
  const go = (x: number, y: number, rest: number[], o: number[], d: number) => {
    if (!rest.length) {
      const on = next ? Math.min(...next.map((c) => Math.hypot(c.x - x, c.y - y))) : 0;
      out.push({ o, d: d + on * 0.5 });
      return;
    }
    for (const k of rest) go(cells[k]!.x, cells[k]!.y, rest.filter((r) => r !== k), [...o, k], d + Math.hypot(cells[k]!.x - x, cells[k]!.y - y));
  };
  go(s.x / U, s.y / U, cells.map((_, i) => i), [], 0);
  return out.sort((a, b) => a.d - b.d).slice(0, best).map((v) => v.o);
}

/** The targets for the life `s` has just started: the quickest found of the shortest orders, or null. */
export function pastPlanLife(s: PastState, tries = 6, limit = 6000): { targets: { lt: number; x: number; y: number }[]; ticks: number } | null {
  const cells = s.plan.lives[s.life]!;
  const full = (1 << cells.length) - 1;
  const clear = clearAt(s);
  let best: Node | null = null;
  let done = 0;
  for (const order of orders(s, tries * 12)) {
    let at: Node | null = { x: s.x, y: s.y, lt: 0, got: 0, tx: s.tx, ty: s.ty, held: 0, from: null, f: 0 };
    for (const k of order) {
      if (at.got & (1 << k)) continue;
      at = leg(s, at, cells[k]!, clear, limit);
      if (!at || (best && at.lt >= best.lt)) {
        at = null;
        break;
      }
      if (at.got === full) break;
    }
    if (at && at.got === full) best = at;
    if (at || best) if (++done >= tries) break;
  }
  if (!best) return null;
  const targets: { lt: number; x: number; y: number }[] = [];
  for (let n: Node | null = best; n && n.from; n = n.from) if (n.held) targets.push({ lt: n.lt - n.held + 1, x: n.tx, y: n.ty });
  return { targets: targets.reverse(), ticks: best.lt };
}

/** The oracle's run: its events and the state they end in (short of 200 when a life could not be planned). */
export function pastOracleEvents(seed: number, levelName?: Level | null, tries = 6, rev: PastRev = PAST_REV_FIRST): { events: ArcadeInputEvent[]; state: PastState } {
  const level = pastLevelOf(levelName);
  const game = pastGameFor(level, rev);
  const events: ArcadeInputEvent[] = [];
  let s = game.init(seed);
  while (!game.isOver(s)) {
    const plan = pastPlanLife(s, tries) ?? pastPlanLife(s, 30, 30_000);
    if (!plan) break;
    const life = s.life;
    let i = 0;
    while (!game.isOver(s) && s.life === life && s.lt < plan.ticks) {
      let ev: ArcadeInputEvent | null = null;
      const t = plan.targets[i];
      if (t && t.lt === s.lt + 1) {
        i++;
        if (t.x !== s.tx || t.y !== s.ty || !s.acted) ev = recordInput(events, { t: s.tick + 1, k: PAST_INPUT_TARGET, a: t.x, b: t.y, c: 0, d: 0 }, game.inputRanges);
      }
      s = game.step(s, ev);
    }
  }
  return { events, state: s };
}

/** The oracle's run through the server's replay: the proof. */
export function pastOracleRun(seed: number, level?: Level | null, tries = 6, rev: PastRev = PAST_REV_FIRST): { answer: string; result: PastResult; state: PastState } {
  const { events, state } = pastOracleEvents(seed, level, tries, rev);
  return pastProve(seed, level, events, state);
}

/** Any log through the server's replay on the stamp it was played on, with the checkpoints a phone sends. */
export function pastProve(seed: number, level: Level | null | undefined, events: ArcadeInputEvent[], state: PastState): { answer: string; result: PastResult; state: PastState } {
  const answer = encodePastRun({ seed, claimedScore: pastGameFor(level).score(state), events, endTick: state.tick, checkpoints: pastCheckpoints(seed, level, events, state.rev) });
  return { answer, result: replayPastRun(seed, answer, level, undefined, state.rev), state };
}

import { pastCheckpoint, PAST_CHECKPOINT_INTERVAL, type PastCheckpoint } from "../src/lib/arcade/pastlives";
function pastCheckpoints(seed: number, level: Level | null | undefined, events: ArcadeInputEvent[], rev: PastRev): PastCheckpoint[] {
  const game = pastGameFor(level, rev);
  const by = new Map(events.map((e) => [e.t, e]));
  const out: PastCheckpoint[] = [];
  let s = game.init(seed);
  while (!game.isOver(s) && s.tick < game.runTicks) {
    s = game.step(s, by.get(s.tick + 1) ?? null);
    if (s.tick % PAST_CHECKPOINT_INTERVAL === 0) out.push(pastCheckpoint(s));
  }
  return out;
}

if (import.meta.main) {
  const n = Number(process.argv[2] ?? 6);
  for (const level of ["easy", "normal", "hard", "expert"] as const) {
    const t0 = Date.now();
    const rows = Array.from({ length: n }, (_, i) => pastOracleRun(1000 + i * 77, level).result);
    console.log(level, rows.map((r) => `${r.score}${r.flagged ? "!" : ""}/${(r.state.tick / 60).toFixed(1)}s/L${r.state.life + 1}`).join(" "), `${((Date.now() - t0) / n / 1000).toFixed(1)}s each`);
  }
}
