/** Free Cell (freecellRev 8): the skill-band planner at three strengths, and two rules. */
import { FC_INPUT_MOVE, fcAllHome, fcApply, type FcState } from "../../../src/lib/arcade/cards/freecell";
import { bot } from "../../arcade-skill-bands/bots/freecell";
import { fcMoves } from "../../cards/freecellSolver";
import { band, live } from "../sports-kit";
import type { Players } from "../lib";

const facts = (s: FcState) => ({ done: fcAllHome(s) ? 1 : 0, seconds: Math.round(s.tick / 60), cellsUsed: s.cells.filter((c) => c >= 0).length });
const rule = (every: number, random: boolean) => live((_p, rng) => {
  let at = every;
  return (t, s: FcState) => {
    if (t < at || fcAllHome(s)) return null;
    at = t + every;
    const moves = fcMoves(s).filter((m) => fcApply(s, m[0], m[1], m[2]) !== null);
    // Home first, then a column, then a free cell.
    const rank = (m: readonly number[]) => (m[2]! >= 12 ? 0 : m[2]! < 8 ? 1 : 2);
    const best = random ? (moves.length ? rng.pick(moves) : null) : ([...rng.shuffle(moves)].sort((a, b) => rank(a) - rank(b))[0] ?? null);
    return best ? { t, k: FC_INPUT_MOVE, a: best[0], b: best[1], c: best[2], d: 0 } : null;
  };
}, facts);
export default {
  beginner: band(bot, "freecell", "weak", facts),
  good: band(bot, "freecell", "good", facts),
  master: band(bot, "freecell", "elite", facts),
  rules: { "any card home, else any card onto a column, else a free cell": rule(75, false), "any legal move, quickly": rule(45, true) },
  about: "The repo's skill-band planner. Beginner: about 4 s a move, one move in four a slip, sees only a short way. Good: 2.3 s a move, one slip in twelve, a deeper plan. Master: 1 s a move, next to no slips, a full plan.",
} satisfies Players;
