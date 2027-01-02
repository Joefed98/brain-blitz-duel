/** Puck Rush live on the room's TV: the line under the table, from the goals themselves. Pure. */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { PUCK_RUSH_LIVE_TUNING } from "./tuning";

export interface PuckRushTvMoment {
  /** Every goal so far, oldest first: the seat that scored it and the tick. */
  points: readonly { seat: 0 | 1; tick: number }[];
  tick: number;
  extra: boolean;
  /** The seat that must shoot, and the seconds it has, or null. */
  hold: { seat: 0 | 1; left: number } | null;
}

const WORDS = ["no", "one", "two", "three", "four", "five"];
/** Two goals this close together are worth saying, seconds. */
const QUICK = 12;

export function puckRushTvLine({ points, tick, extra, hold }: PuckRushTvMoment, names: readonly [string, string]): string {
  const { winGoals } = PUCK_RUSH_LIVE_TUNING;
  const score = [0, 1].map((seat) => points.filter((p) => p.seat === seat).length) as [number, number];
  const [a, b] = score;
  if (hold) return `${names[hold.seat]} must shoot: ${hold.left}`;
  if (extra || (a === b && a === winGoals - 1)) return "Next goal wins";
  const ahead = a > b ? 0 : 1;
  if (Math.max(a, b) === winGoals - 1) return `One more goal wins it for ${names[ahead]}`;
  const last = points[points.length - 1];
  if (!last) return `First to ${WORDS[winGoals]} goals`;
  let run = 0;
  while (run < points.length && points[points.length - 1 - run]!.seat === last.seat) run++;
  if (run >= 3) return `${WORDS[run]![0]!.toUpperCase()}${WORDS[run]!.slice(1)} goals in a row for ${names[last.seat]}`;
  const before = points[points.length - 2];
  const took = before ? Math.max(1, Math.round((last.tick - before.tick) / TICKS_PER_SECOND)) : Infinity;
  if (run === 2 && took <= QUICK && tick - last.tick < 8 * TICKS_PER_SECOND) return `Two goals in ${took} ${took === 1 ? "second" : "seconds"} for ${names[last.seat]}`;
  return a === b ? `Level at ${a}–${b}` : `${names[ahead]} leads ${Math.max(a, b)}–${Math.min(a, b)}`;
}
