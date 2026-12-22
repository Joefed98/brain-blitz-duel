/**
 * Mahjong Solitaire (Cards & Board, 30 Oct 2026): a human scans the free tiles for two with the same face, taps both,
 * and looks again.
 *
 * Scanning: the time to find a pair falls as the board offers more of them (FIND_MS × 3 ÷ (pairs on view + 2), plus an
 * orientation), shrinking with skill (thinkTicks). Weaker players take the first pair they see; better ones weigh what
 * a pair frees (the tiles under and beside it), blurred by their judgement, and keep a face's fourth tile in mind (with
 * four of a face free they take the pair that frees most). A slip taps a wrong free tile first (a wasted tap). With no
 * pair on the board the player notices after a reaction and a look round and presses Shuffle. mahjongRev 6 has none: the
 * player takes back a few pairs (more each time it happens) and picks again, trusting the pair that frees most less.
 */
import { msToTicks, type SkillLevel } from "../human";
import { driveEvents, type BotResult, type SkillBot } from "../bot";

import {
  mahjongFree,
  mahjongMoves,
  MAHJONG_INPUT_SHUFFLE,
  MAHJONG_INPUT_TAP,
  mahjongLayoutFor,
  MAHJONG_BUTTON_UNDO,
  MAHJONG_INPUT_BUTTON,
  MAHJONG_REV_BRIDGES,
  type MahjongState, type MahjongLayout,
} from "../../../src/lib/arcade/mahjong";

/** A place's layer on the board's own layout (the difficulty levels add 56- and 88-tile boards). */
const zOf = (layout: MahjongLayout, slot: number) => layout.slots[slot]!.z;

/** One tap, from finding the tile to the touch (ms). */
const TAP_MS: Record<SkillLevel, number> = { weak: 760, average: 560, good: 440, great: 370, near: 320, elite: 295, perfect: 150 };
/** Finding a pair on a board with one pair on view, for an average player (ms). */
const FIND_MS = 5200;
/** How much a player weighs what a pair frees. */
const FORESIGHT: Record<SkillLevel, number> = { weak: 0, average: 0.2, good: 0.5, great: 0.8, near: 1, elite: 1, perfect: 1 };

/** Tiles that would be free once `pair` is gone and are not free now (what taking it opens up). */
function freed(face: readonly number[], pair: readonly [number, number], layout: MahjongLayout): number {
  const after = face.slice();
  after[pair[0]] = -1;
  after[pair[1]] = -1;
  let n = 0;
  for (let i = 0; i < face.length; i++) if (after[i]! >= 0 && !mahjongFree(face, i, layout) && mahjongFree(after, i, layout)) n += 1;
  return n;
}

/** Perfect play's look-ahead: does a greedy clearing from here finish without a shuffle? */
function greedyClears(face: readonly number[], layout: MahjongLayout, depth = 40): boolean {
  const f = face.slice();
  for (let k = 0; k < depth; k++) {
    if (f.every((v) => v < 0)) return true;
    const moves = mahjongMoves(f, layout);
    if (!moves.length) return false;
    let best = moves[0]!;
    let bestV = -1;
    for (const m of moves) {
      const v = freed(f, m, layout) * 4 + zOf(layout, m[0]) + zOf(layout, m[1]);
      if (v > bestV) {
        bestV = v;
        best = m;
      }
    }
    f[best[0]] = -1;
    f[best[1]] = -1;
  }
  return f.every((v) => v < 0);
}

export const bot: SkillBot = ({ game, seed, human }): BotResult => {
  const lvl = human.level;
  const tap = () => msToTicks(TAP_MS[lvl] * (0.8 + 0.4 * human.u()));
  let queue: { k: number; a: number }[] = [];
  let nextAt = msToTicks(700) + human.reactTicks();
  let stuck = 0;
  const { events } = driveEvents<MahjongState>(
    game,
    (s, t) => {
      if (t < nextAt) return null;
      if (queue.length === 0) {
        const layout = mahjongLayoutFor(s);
        const moves = mahjongMoves(s.face, layout);
        if (moves.length === 0) {
          nextAt = t + human.reactTicks() + human.thinkTicks(900);
          queue = s.rev === MAHJONG_REV_BRIDGES ? Array.from({ length: 2 + 2 * ++stuck + human.int(0, 3) }, () => ({ k: MAHJONG_INPUT_BUTTON, a: MAHJONG_BUTTON_UNDO })) : [{ k: MAHJONG_INPUT_SHUFFLE, a: 0 }];
          return null;
        }
        nextAt = t + human.thinkTicks(250 + (FIND_MS * 3) / (moves.length + 2));
        let pick: readonly [number, number];
        if (lvl === "perfect") {
          // The ceiling: the pair that frees most among those that keep a clean clearing in reach.
          const ranked = [...moves].sort((a, b) => freed(s.face, b, layout) - freed(s.face, a, layout) || zOf(layout, b[0]) - zOf(layout, a[0]));
          pick = ranked.find((m) => {
            const f = s.face.slice();
            f[m[0]] = -1;
            f[m[1]] = -1;
            return greedyClears(f, layout);
          }) ?? ranked[0]!;
        } else {
          const seen = moves.slice(0, Math.max(1, Math.round(1 + FORESIGHT[lvl] * 5 * human.u())));
          // Stuck before (mahjongRev 6): look at more of the board than the first pairs seen.
          const order = (stuck ? moves : seen).map((m) => ({ m, r: human.u() }));
          order.sort((a, b) => a.r - b.r);
          const values = order.map(({ m }) => FORESIGHT[lvl] * (freed(s.face, m, layout) * 2 + (zOf(layout, m[0]) + zOf(layout, m[1])) / 2));
          const i = human.pick(values);
          pick = order[Math.max(0, i)]!.m;
        }
        queue = [{ k: MAHJONG_INPUT_TAP, a: pick[0] }, { k: MAHJONG_INPUT_TAP, a: pick[1] }];
        // A slip: a wrong free tile first (the selection moves on; the right pair follows).
        if (human.slip(0.6)) {
          const free: number[] = [];
          for (let i = 0; i < s.face.length; i++) if (mahjongFree(s.face, i, layout) && s.face[i] !== s.face[pick[0]]) free.push(i);
          if (free.length) queue.unshift({ k: MAHJONG_INPUT_TAP, a: free[human.int(0, free.length - 1)]! });
        }
        return null;
      }
      const next = queue.shift()!;
      nextAt = t + tap();
      return { k: next.k, a: next.a, b: 0, c: 0, d: 0 };
    },
    game.init(seed),
  );
  return { events };
};
