/**
 * Three Cups `cupsRev 2`'s deal: rev 1's own run for the room (cups, starts, swaps, times and where the fakes fall),
 * with every swap too long to follow at its shuffle's speed dealt again nearer, and the fakes on the new motion.
 * Server-only.
 */
import { cupsDealProblems, type CupsMove, type CupsPuzzleData, type CupsRound } from "../cups";
import { randInt, shuffled } from "../random";
import { CUPS_HEAT, CUPS_HEAT_CHARGE_SHARE, CUPS_HEAT_CLOCK_MS, CUPS_HEAT_LEVELS, CUPS_HEAT_NEED, CUPS_HEAT_SLOWEST_MS, CUPS_HEAT_SWAPS_MS, CUPS_HEATS, CUPS_REV_HEATS } from "./cupsHeats";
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

type Pair = readonly [number, number];
const same = (x: Pair | undefined, y: Pair) => !!x && x[0] === y[0] && x[1] === y[1];

/** One heat: `moves` moves, `fakes` of them fakes and `doubles` two pairs at once, none of either first. */
function dealHeat(cups: number, moves: number, fakes: number, doubles: number): CupsRound {
  const swapMs = Math.min(CUPS_HEAT_SLOWEST_MS, Math.floor(CUPS_HEAT_SWAPS_MS / moves)), reach = cupsReach(swapMs);
  const near: Pair[] = [];
  for (let a = 0; a < cups; a++) for (let b = a + 1; b < cups && b - a <= reach; b++) near.push([a, b]);
  // Two pairs side by side, so no two cups ever pass through each other.
  const twos = near.flatMap((p) => near.filter((q) => q[0] > p[1]).map((q) => [p, q] as const));
  for (let attempt = 0; attempt < 400; attempt++) {
    const kinds = shuffled([...new Array<number>(fakes).fill(2), ...new Array<number>(doubles).fill(1), ...new Array<number>(moves - fakes - doubles - 1).fill(0)]);
    const start = randInt(0, cups - 1), out: CupsMove[] = [];
    let last: Pair[] = [], at = start, moved = 0;
    for (const kind of [0, ...kinds]) {
      const fresh = (p: Pair) => !last.some((q) => same(q, p));
      if (kind === 1) {
        const two = shuffled([...twos]).find(([p, q]) => fresh(p) && fresh(q)) ?? shuffled([...twos])[0]!;
        out.push([two[0][0], two[0][1], 0, two[1][0], two[1][1]]);
        last = [...two];
      } else {
        const one = shuffled([...near]).find(fresh)!;
        out.push([one[0], one[1], kind === 2 ? 2 : 0]);
        last = [one];
      }
      const mine = kind === 2 ? undefined : last.find((p) => p[0] === at || p[1] === at);
      if (!mine) continue;
      at = at === mine[0] ? mine[1] : mine[0];
      moved++;
    }
    if (moved >= CUPS_HEAT_CHARGE_SHARE * (moves - fakes)) return { cups, start, swapMs, moves: out };
  }
  throw new Error("Three Cups: no heat keeps the charge moving");
}

/** `cupsRev 3`: eight heats on a fixed beat (cupsHeats.ts), in place of the twelve rounds the older deal made. */
export function dealCupsHeats(p: CupsPuzzleData): CupsPuzzleData {
  const l = CUPS_HEAT_LEVELS[p.level ?? "normal"];
  const fakes = new Array<number>(CUPS_HEATS).fill(0);
  const heats = Array.from({ length: CUPS_HEATS - l.fakesFrom }, (_, i) => l.fakesFrom + i);
  // One fake a heat, and a second only once every heat that can has its first.
  for (const h of [...shuffled([...heats]), ...shuffled([...heats])].slice(0, l.fakes)) fakes[h]! += 1;
  const rounds = l.cups.map((cups, i) =>
    dealHeat(cups, Math.round(l.moves[0] + ((l.moves[1] - l.moves[0]) * i) / (CUPS_HEATS - 1)), fakes[i]!, l.doublesFrom !== null && i >= l.doublesFrom ? l.doubles : 0),
  );
  const out: CupsPuzzleData = {
    type: "cups",
    cupsRev: CUPS_REV_HEATS,
    timeLimitMs: CUPS_HEAT_CLOCK_MS,
    rounds,
    allowedErrors: CUPS_HEATS - CUPS_HEAT_NEED,
    ...(p.level ? { level: p.level } : {}),
    play: { fullPickMs: CUPS_PLAY_STD.fullPickMs, closeRev: CUPS_CLOSE_REV, heat: { ...CUPS_HEAT } },
  };
  const problems = cupsDealProblems(out);
  if (problems.length) throw new Error(`Three Cups deal broke its rules: ${problems.join("; ")}`);
  return out;
}
