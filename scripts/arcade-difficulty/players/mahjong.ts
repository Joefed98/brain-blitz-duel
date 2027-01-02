import { bot } from "../../arcade-skill-bands/bots/mahjong";
import { driveEvents, type SkillBot } from "../../arcade-skill-bands/bot";
import { msToTicks } from "../../arcade-skill-bands/human";
import { MAHJONG_BUTTON_UNDO, MAHJONG_INPUT_BUTTON, MAHJONG_INPUT_TAP, mahjongFree, mahjongLayoutFor, mahjongMoves, type MahjongLayout, type MahjongState } from "../../../src/lib/arcade/mahjong";
import { bandPlayer } from "../bands";
import type { Player } from "../lib";

/** How many pairs on a master looks before taking one: a line that runs dry sooner than this is left alone. */
const AHEAD = 6;

const freed = (face: readonly number[], pair: readonly [number, number], lay: MahjongLayout): number => {
  const after = face.slice();
  after[pair[0]] = after[pair[1]] = -1;
  let n = 0;
  for (let i = 0; i < face.length; i++) if (after[i]! >= 0 && !mahjongFree(face, i, lay) && mahjongFree(after, i, lay)) n++;
  return n;
};

/** Taking what frees most each time, how many of the next few pairs there are (AHEAD or a clear: the line is good). */
function runsOn(face: readonly number[], lay: MahjongLayout): number {
  const f = face.slice();
  for (let k = 0; k < AHEAD; k++) {
    const moves = mahjongMoves(f, lay);
    if (!moves.length) return f.every((v) => v < 0) ? AHEAD : k;
    const best = moves.reduce((a, b) => (freed(f, b, lay) > freed(f, a, lay) ? b : a));
    f[best[0]] = f[best[1]] = -1;
  }
  return AHEAD;
}

/**
 * The master, at the top band's own pace of hand and eye. The band's player weighs only what the next pair frees, and once stuck takes
 * back a few pairs and guesses again, which on Hard and Expert kept it at six or eight pairs for a whole run. A person of that
 * strength sees a few pairs on, and takes back to where the trouble began.
 */
const master: SkillBot = ({ game, seed, human }) => {
  let queue: { k: number; a: number }[] = [];
  let nextAt = msToTicks(700) + human.reactTicks();
  let stuck = 0;
  return {
    events: driveEvents<MahjongState>(game, (s, t) => {
      if (t < nextAt) return null;
      if (!queue.length) {
        const lay = mahjongLayoutFor(s);
        const moves = mahjongMoves(s.face, lay);
        if (!moves.length) {
          nextAt = t + human.reactTicks() + human.thinkTicks(900);
          queue = Array.from({ length: Math.min(s.pairs, 3 + 3 * ++stuck) }, () => ({ k: MAHJONG_INPUT_BUTTON, a: MAHJONG_BUTTON_UNDO }));
          return null;
        }
        nextAt = t + human.thinkTicks(250 + 15_600 / (moves.length + 2));
        const values = moves.map((m) => {
          const f = s.face.slice();
          f[m[0]] = f[m[1]] = -1;
          return 6 * runsOn(f, lay) + 2 * freed(s.face, m, lay) + (stuck ? 3 * human.u() : 0);
        });
        const [a, b] = moves[Math.max(0, human.pick(values))]!;
        queue = [{ k: MAHJONG_INPUT_TAP, a }, { k: MAHJONG_INPUT_TAP, a: b }];
        return null;
      }
      const next = queue.shift()!;
      nextAt = t + msToTicks(295 * (0.8 + 0.4 * human.u()));
      return { ...next, b: 0, c: 0, d: 0 };
    }, game.init(seed)).events,
  };
};

const band = bandPlayer("mahjong", bot);
const top = bandPlayer("mahjong", master);

export const player: Player = (p, strength, level) => (strength === "master" ? top : band)(p, strength, level);
