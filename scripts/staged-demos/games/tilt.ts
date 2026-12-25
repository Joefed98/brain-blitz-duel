import { tiltCellCentre, tiltCellOf, tiltFieldX, tiltLeanEvent, tiltOpenNeighbour, TILT_LEAN_R, type Maze, type TiltState } from "../../../src/lib/arcade/tilt";
import { TILT_PAD_REACH } from "../../../src/lib/arcade/tiltArt.renderer";
import { tiltPlatesGame } from "../../../src/lib/arcade/tiltPlates";
import { tableView } from "../../../src/lib/arcade/tiltTable";
import type { Play, Pt } from "../lib";

/** The world the pad's reach is measured in (tilt.tsx). */
const WORLD = { w: 440, h: 820 };
const game = tiltPlatesGame();
type Lean = [x: number, y: number];
interface Way {
  s: TiltState;
  lean: Lean;
  /** What the thumb does, by the tick it lands on. */
  at: Map<number, Lean>;
}
const at = (m: Maze, row: number, col: number) => row * m.n + col;
const near = (from: number, to: number, by: number) => from + Math.max(-by, Math.min(by, to - from));

/** One tick with the thumb moved towards a lean, or left where it is. */
function tick(way: Way, want: Lean | null, by = 5): void {
  if (want) {
    const next: Lean = [near(way.lean[0], want[0], by), near(way.lean[1], want[1], by)];
    if (Math.round(next[0]) !== Math.round(way.lean[0]) || Math.round(next[1]) !== Math.round(way.lean[1])) way.at.set(way.s.tick + 1, next);
    way.lean = next;
  }
  const e = way.at.get(way.s.tick + 1);
  way.s = game.step(way.s, e ? tiltLeanEvent(Math.round(e[0]), Math.round(e[1]), way.s.tick + 1) : null);
}

/** Rolls the blue marble to a cell, easing off before each turn: `max` the furthest it leans, `every` ticks a new look. */
function roll(way: Way, target: number, max: number, every = 1): Way {
  const m = way.s.list[way.s.level]!;
  const level = way.s.level;
  const dist = tiltFieldX(m, target, way.s.keysGot ?? 0);
  const turns: number[] = [];
  for (let c = tiltCellOf(m, way.s.x, way.s.y), was = -1; c !== target; ) {
    const d = [0, 1, 2, 3].find((k) => tiltOpenNeighbour(m, c, k) >= 0 && dist[tiltOpenNeighbour(m, c, k)] === dist[c]! - 1)!;
    if (was >= 0 && d !== was) turns.push(c);
    was = d;
    c = tiltOpenNeighbour(m, c, d);
  }
  for (const c of [...turns, target]) {
    const p = tiltCellCentre(m, c);
    for (let i = 0; i < 900 && way.s.level === level; i++) {
      const { x, y, vx, vy } = way.s;
      if (Math.abs(x - p.x) + Math.abs(y - p.y) < (every > 1 ? 1900 : 1100) && Math.hypot(vx, vy) < (every > 1 ? 420 : 260)) break;
      const ease = every > 1 ? 0.3 : 0.2;
      let want: Lean = [(p.x - x) * 0.022 - vx * ease, (p.y - y) * 0.022 - vy * ease];
      const far = Math.hypot(...want);
      if (far > max) want = [(want[0] * max) / far, (want[1] * max) / far];
      tick(way, i % every === 0 ? want : null, 5 * every);
    }
  }
  return way;
}
const hold = (way: Way, want: Lean, ticks: number): Way => {
  for (let i = 0; i < ticks; i++) tick(way, want);
  return way;
};
const from = (s: TiltState, lean: Lean = [0, 0]): Way => ({ s, lean, at: new Map() });

/** Maze 3's end: both marbles rolled on together, the last leans of the way home for the two of them. */
export function together(start: Way): Way[] {
  interface Node { s: TiltState; lean: Lean; turn: number; ticks: number; up: Node | null; cost: number }
  const m = start.s.list[start.s.level]!;
  const home = [tiltFieldX(m, m.exit, 1), tiltFieldX(m, m.exit2!, 1)];
  const left = (f: number[], b: { x: number; y: number }, done?: number) => {
    const c = done ? -1 : tiltCellOf(m, b.x, b.y);
    if (c < 0) return -1;
    const p = tiltCellCentre(m, c);
    return f[c]! + (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)) / 15360;
  };
  const lean = (k: number): Lean => [Math.sin((k * Math.PI) / 4) * 32, Math.cos((k * Math.PI) / 4) * 32];
  const step = (n: Way, turn: number, ticks: number): boolean => {
    const falls = n.s.falls;
    for (let i = 0; i < ticks && !game.isOver(n.s); i++) {
      tick(n, lean(turn));
      if (n.s.falls !== falls) return false;
    }
    return true;
  };
  let beam: Node[] = [{ s: start.s, lean: start.lean, turn: 0, ticks: 0, up: null, cost: 0 }];
  const seen = new Set<string>();
  let end: Node | null = null;
  for (let depth = 0; depth < 60 && beam.length && !end; depth++) {
    const next: Node[] = [];
    for (const up of beam)
      for (let turn = 0; turn < 8; turn++)
        for (const ticks of [22, 34, 50]) {
          const way = from(up.s, up.lean);
          if (!step(way, turn, ticks)) continue;
          const s = way.s;
          const n: Node = { s, lean: way.lean, turn, ticks, up, cost: 0 };
          if (game.isOver(s)) {
            if (s.aHome && s.bHome && (!end || s.tick < end.s.tick)) end = n;
            continue;
          }
          const a = left(home[0]!, s, s.aHome), b = left(home[1]!, s.b!, s.bHome);
          if ((a < 0 && b > 4) || (b < 0 && a > 4)) continue;
          n.cost = a + b + Math.abs(a - b) * 0.7 + s.tick * 0.012;
          const key = [s.x >> 9, s.y >> 9, s.b!.x >> 9, s.b!.y >> 9, s.vx >> 7, s.vy >> 7, s.b!.vx >> 7, s.b!.vy >> 7, turn, s.aHome, s.bHome].join();
          if (seen.has(key)) continue;
          seen.add(key);
          next.push(n);
        }
    beam = next.sort((p, q) => p.cost - q.cost).slice(0, 600);
  }
  if (!end) throw new Error("tilt: no way home for both");
  const legs: Node[] = [];
  for (let n: Node | null = end; n?.up; n = n.up) legs.unshift(n);
  return legs.map((n) => {
    const way = from(n.up!.s, n.up!.lean);
    step(way, n.turn, n.ticks);
    return way;
  });
}

/**
 * The thumb rides the dial. Played in one run, a maze after another; the last maze ends the round, and that clip
 * holds on both marbles home.
 */
export default (async (d) => {
  const arena = (await d.page.locator("[data-game-region] [data-game-arena]").boundingBox())!;
  const { pad } = tableView(arena.width, arena.height);
  const unit = (Math.min(arena.width / WORLD.w, arena.height / WORLD.h) * TILT_PAD_REACH) / TILT_LEAN_R;
  const thumb = ([x, y]: Lean): Pt => [arena.x + pad.x + Math.round(x) * unit, arena.y + pad.y + Math.round(y) * unit];
  const state = () => d.state<TiltState>();
  const follow = async (way: Way) => {
    await d.follow(new Map([...way.at].map(([t, l]) => [t, () => d.move(thumb(l))])), way.s.tick);
    const s = await state();
    if (s.x !== way.s.x || s.y !== way.s.y) d.log(`off the plan at ${s.tick}: ${s.x},${s.y} not ${way.s.x},${way.s.y}`);
  };
  let lean: Lean = [0, 0];
  /** Follows a plan made from where the marble is, and makes it again every few ticks: a step of the clock is a tick or two. */
  const ride = async (plan: (way: Way) => void) => {
    for (;;) {
      const start = from(await state(), lean);
      const now = start.s.tick;
      plan(start);
      if (start.s.tick === now) return;
      const end = Math.min(start.s.tick, now + 24);
      const at = [...start.at].filter(([t]) => t <= end);
      await d.follow(new Map(at.map(([t, l]) => [t, () => d.move(thumb(l))])), end);
      if (at.length) lean = at[at.length - 1]![1];
      if (end === start.s.tick) return;
    }
  };
  const still = async (ticks: number) => {
    const until = (await d.tick()) + ticks;
    await ride((w) => void hold(w, [0, 0], Math.max(0, until - w.s.tick)));
  };
  /** Through the maze's cup and on to the next. */
  const out = async (level: number) => {
    const m = (await state()).list[level]!;
    await ride((w) => {
      if (w.s.level !== level) return;
      roll(w, m.exit, 38, 3);
      for (let i = 0; w.s.level === level && i < 200; i++) tick(w, [[40, 0], [0, 40], [-40, 0], [0, -40]][m.exitDir]! as Lean);
    });
  };
  const key = (w: Way) => w.s.keysGot ?? 0;
  let m = (await state()).list[0]!;
  await d.press(thumb([0, 0]));
  await ride((w) => void roll(w, at(m, 8, 6), 30));
  await d.move(thumb([0, 0]));
  await d.step(2);
  await d.release();
  lean = [0, 0];
  await d.wait(300);
  await d.clip("Drag the dial to lean the table", async () => {
    await d.wait(450);
    await d.press(thumb([0, 0]));
    await d.wait(250);
    const until = (await d.tick()) + 62;
    await ride((w) => void hold(w, [34, 0], Math.max(0, until - w.s.tick)));
    await d.release();
    lean = [0, 0];
    await d.wait(1500);
  });
  await d.press(thumb([0, 0]));
  await ride((w) => void roll(w, at(m, 9, 8), 30, 3));
  await d.clip("A key opens its gate", async () => {
    await ride((w) => void (key(w) || roll(w, m.keys![0]!, 32)));
    await still(12);
    await d.wait(1200);
  });
  await out(0);
  m = (await state()).list[1]!;
  await ride((w) => void (key(w) || roll(w, m.keys![0]!, 38, 3)));
  await ride((w) => void roll(w, at(m, 3, 10), 38, 3));
  await still(14);
  await d.clip("Lean gently near a hole", async () => {
    await d.wait(400);
    await ride((w) => void roll(w, at(m, 3, 6), 9));
    await still(10);
    await d.wait(600);
  });
  await out(1);
  m = (await state()).list[2]!;
  await ride((w) => void (key(w) || roll(w, m.keys![0]!, 36, 3)));
  // The two marbles' way home, looked for again after every few leans.
  let legs = together(from(await state(), lean));
  const more = async (until: (left: number) => boolean) => {
    while (legs.length && !until(legs[legs.length - 1]!.s.tick - (await d.tick()))) {
      const leg = legs.shift()!;
      await follow(leg);
      lean = leg.lean;
      const s = await state();
      if (legs.length && (Math.abs(s.x - leg.s.x) + Math.abs(s.y - leg.s.y) > 700 || Math.abs(s.b!.x - leg.s.b!.x) + Math.abs(s.b!.y - leg.s.b!.y) > 700)) legs = together(from(s, lean));
    }
  };
  await more((left) => left < 255);
  await d.clip("Each marble to its own cup", async () => {
    await more(() => false);
    // The run is over: hold on both marbles home.
    await d.wait(1300);
  });
}) satisfies Play;
