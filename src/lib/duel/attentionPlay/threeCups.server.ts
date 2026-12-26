/**
 * Three Cups `cupsRev 2`'s deal: rev 1's own run for the room (cups, starts, swaps, times and where the fakes fall),
 * with every swap too long to follow at its shuffle's speed dealt again nearer, and the fakes on the new motion.
 * Server-only.
 */
import { cupsDealProblems, type CupsMove, type CupsPuzzleData, type CupsRound } from "../cups";
import { shuffled } from "../random";
import { CUPS_CLOSE_REV, CUPS_PLAY_STD, CUPS_REV_PLAY, cupsReach } from "./threeCups";

function follow(round: CupsRound): CupsRound {
  const reach = cupsReach(round.swapMs);
  const near: [number, number][] = [];
  for (let a = 0; a < round.cups; a++) for (let b = a + 1; b < round.cups && b - a <= reach; b++) near.push([a, b]);
  const moves: CupsMove[] = [];
  round.moves.forEach(([a, b, fake], i) => {
    const same = (m: readonly number[] | undefined, x: number, y: number) => !!m && m[0] === x && m[1] === y;
    const pair = b - a <= reach && !same(moves[i - 1], a, b) ? [a, b] as const : shuffled(near).find(([x, y]) => !same(moves[i - 1], x, y) && !same(round.moves[i + 1], x, y))!;
    moves.push([pair[0], pair[1], fake ? 2 : 0]);
  });
  return { ...round, moves };
}

export function dealCupsPlay(p: CupsPuzzleData): CupsPuzzleData {
  const out: CupsPuzzleData = { ...p, cupsRev: CUPS_REV_PLAY, rounds: p.rounds.map(follow), play: { fullPickMs: CUPS_PLAY_STD.fullPickMs, closeRev: CUPS_CLOSE_REV } };
  const problems = cupsDealProblems(out);
  if (problems.length) throw new Error(`Three Cups deal broke its rules: ${problems.join("; ")}`);
  return out;
}
