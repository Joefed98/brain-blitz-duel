/**
 * Past Lives' lazy plays (pastRev 1; Codex's review of the idea, 27 Dec 2026): the shortcuts a tired or idle player would try,
 * which must not pay. The deal builder leaves out any seed one of them takes to LAZY_MOST, and pastlives-check plays them.
 *
 *  - straight: always toward the nearest cell, round the walls, minding no ghost; a ghost met is a shield burnt.
 *  - wait: stands still at the start of a life until every ghost has gone, then the same.
 *  - pause: the same, but stands still whenever a ghost is about to cross, seen perfectly 24 ticks ahead.
 */
import { PAST_BODY, PAST_INPUT_TARGET, PAST_REV_FIRST, pastGameFor, pastGhostAt, pastLevelAt, pastMove, type PastRev, type PastState } from "../src/lib/arcade/pastlives";
import type { Level } from "../src/lib/levels/levels";
import { pastWay } from "./pastlives-bots";

export const PAST_LAZY = ["straight", "wait", "pause"] as const;
export type PastLazy = (typeof PAST_LAZY)[number];
/** No dealt seed lets a lazy play score this much. */
export const PAST_LAZY_MOST = 190;

const U = 256;
export function pastLazyRun(seed: number, level: Level, play: PastLazy, rev: PastRev = PAST_REV_FIRST): PastState {
  const o = pastLevelAt(level, rev);
  const game = pastGameFor(level, rev);
  let s = game.init(seed);
  while (!game.isOver(s)) {
    const x = s.x / U;
    const y = s.y / U;
    const far = (q: { x: number; y: number }) => Math.hypot(q.x - x, q.y - y);
    const cell = s.plan.lives[s.life]!.filter((_, i) => !(s.got & (1 << i))).sort((a, b) => far(a) - far(b))[0]!;
    let to = pastWay(s, x, y, cell.x, cell.y);
    const stand = { x, y };
    if (play === "wait" && s.ghosts.some((g) => pastGhostAt(g, s.lt + 1, o.back))) to = stand;
    if (play === "pause") {
      let at = { x: s.x, y: s.y };
      for (let k = 1; k <= 24; k++) {
        at = pastMove(s.plan.walls, at.x, at.y, Math.round(to.x), Math.round(to.y), o.speed, rev);
        const met = k >= s.cover && s.ghosts.some((g) => {
          const p = pastGhostAt(g, s.lt + k, o.back);
          return p !== null && Math.hypot(p.x - at.x, p.y - at.y) < (2 * PAST_BODY + 4) * U;
        });
        if (met) {
          to = stand;
          break;
        }
      }
    }
    s = game.step(s, { t: s.tick + 1, k: PAST_INPUT_TARGET, a: Math.round(to.x), b: Math.round(to.y), c: 0, d: 0 });
  }
  return s;
}
/** The best any lazy play does on a seed. */
export const pastLazyBest = (seed: number, level: Level, rev: PastRev = PAST_REV_FIRST): number => Math.max(...PAST_LAZY.map((p) => pastGameFor(level).score(pastLazyRun(seed, level, p, rev))));
