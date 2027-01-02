/** Rally live on the room's TV: the line under the court, from the points themselves. Pure. */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { RALLY_LIVE_TUNING } from "./tuning";

export interface RallyTvMoment {
  /** Every point so far, oldest first: the seat that won it and the tick. */
  points: readonly { seat: 0 | 1; tick: number }[];
  tick: number;
  extra: boolean;
}

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
/** A comeback is worth saying this long after the player was behind, seconds. */
const LATELY = 12;

export function rallyTvLine({ points, tick, extra }: RallyTvMoment, names: readonly [string, string]): string {
  const { winPoints } = RALLY_LIVE_TUNING;
  const score: [number, number] = [0, 0];
  /** The last tick each seat was two points behind. */
  const behind = [-Infinity, -Infinity];
  for (const p of points) {
    for (const seat of [0, 1] as const) if (score[1 - seat]! - score[seat] >= 2) behind[seat] = p.tick;
    score[p.seat]++;
  }
  const [a, b] = score;
  if (extra || (a === b && a === winPoints - 1)) return "Next point wins";
  const ahead = a > b ? 0 : 1;
  if (Math.max(a, b) === winPoints - 1) return `One more point wins it for ${names[ahead]}`;
  const last = points[points.length - 1];
  if (!last) return `First to ${WORDS[winPoints]} points`;
  const ago = Math.round((tick - behind[last.seat]!) / TICKS_PER_SECOND);
  // Ahead or behind by one: saying "level" is better than how it got there.
  if (ago <= LATELY && a !== b) return `${names[last.seat]} was two points down ${ago <= 1 ? "a moment" : `${WORDS[ago] ?? ago} seconds`} ago`;
  let run = 0;
  while (run < points.length && points[points.length - 1 - run]!.seat === last.seat) run++;
  if (run >= 3) return `${WORDS[run]![0]!.toUpperCase()}${WORDS[run]!.slice(1)} points in a row for ${names[last.seat]}`;
  return a === b ? `Level at ${a}–${b}` : `${names[ahead]} leads ${Math.max(a, b)}–${Math.min(a, b)}`;
}
