import {
  crossGameFor,
  crossCheckpoint,
  CROSS_CHECKPOINT_INTERVAL,
  CROSS_INPUT_MOVE,
  crossBay,
  crossCourse,
  crossBlocked,
  crossColumnCentreFp,
  type CrossState,
} from "../src/lib/arcade/cross";
import { encodeCrossRun, replayCrossRun } from "../src/lib/duel/cross";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { roomSeed } from "./arcade-skill-bands/games";

import type { Level } from "../src/lib/levels/levels";
// Search from a safe deck, moving at most every 12 ticks. Wait at least one reaction before setting off.
function route(s: CrossState, from: number, to: number, bay = -1) {
  const lanes = crossCourse(s).lanes;
  let frontier = new Map([[from * 13 + s.col, [] as number[]]]);
  for (let t = 16; t < 469; t += 12) {
    const next = new Map<number, number[]>();
    for (const [k, path] of frontier) {
      const row = Math.trunc(k / 13),
        col = k % 13;
      for (const a of [0, 2, 3, -1]) {
        const x = col + (a === 2 ? -1 : a === 3 ? 1 : 0),
          y = row + (a === 0 ? 1 : 0);
        if (x < 0 || x > 12 || next.has(y * 13 + x)) continue;
        if (y === to) {
          if (bay < 0 || crossBay(x, 0) === bay) return [...path, a];
          continue;
        }
        let ok = true;
        if (y > from)
          for (let i = a === 0 ? 5 : 0; i < 12; i++)
            if (
              crossBlocked(
                lanes[y - 1]!,
                crossColumnCentreFp(x),
                s.tick - s.crossStart + t + i,
                20 * 256,
              )
            ) {
              ok = false;
              break;
            }
        if (ok) next.set(y * 13 + x, [...path, a]);
      }
    }
    frontier = next;
  }
}
export function crossingBank(level: Level, slowStart = false) {
  const game = crossGameFor(16, level);
  const wins = [];
  for (let n = 0; n < 300 && wins.length < (slowStart ? 1 : 50); n++) {
    const seed = roomSeed(n);
    let s = game.init(seed);
    const events: ArcadeInputEvent[] = [],
      checkpoints = [];
    function advance(a = -1) {
      const e = { t: s.tick + 1, k: CROSS_INPUT_MOVE, a, b: 0, c: 0, d: 0 };
      if (a >= 0) events.push(e);
      s = game.step(s, a < 0 ? null : e);
      if (s.tick % CROSS_CHECKPOINT_INTERVAL === 0) checkpoints.push(crossCheckpoint(s));
    }
    function walk(path: number[]) {
      for (let i = 0; i < 15; i++) advance();
      for (const a of path) {
        advance(a);
        for (let i = 1; i < 12 && !game.isOver(s); i++) advance();
      }
    }
    if (slowStart) for (let i = 0; i < 360; i++) advance();
    for (let i = 0; i < 5; i++) {
      while (s.tick < s.pauseUntil && !game.isOver(s)) advance();
      const first = route(s, 0, 4);
      if (!first) break;
      walk(first);
      walk([0, 0, 0, 0, 0]);
      if (s.lane !== 9) break;
      const routes = Array.from({ length: 5 }, (_, b) => route(s, 9, 13, b));
      if (routes.some((r) => !r)) break;
      walk(routes[i]!);
      if (s.crossings !== i + 1) break;
    }
    const score = game.score(s);
    if (slowStart ? score < 190 || score === 200 || s.crossings !== 5 : score !== 200) continue;
    const raw = encodeCrossRun({ seed, claimedScore: score, events, endTick: s.tick, checkpoints });
    const r = replayCrossRun(seed, raw, 16, level);
    if (r.score !== score || r.flagged) throw Error(level + " " + seed);
    wins.push({ seed, raw });
  }
  return wins;
}
