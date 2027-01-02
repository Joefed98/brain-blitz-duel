/**
 * The interval's three awards (docs/live/tv-show.md; signed 25 Dec 2026), as the TV is told them (awards.server.ts works them
 * out) and what it says of each. Pure.
 */
import { ordinal } from "./watch";
import type { PuzzleType } from "@/lib/duel/types";

export interface Award {
  kind: "start" | "climb" | "round" | "close";
  slot: number;
  /** The round it was won in, and its game. */
  round: number;
  type: PuzzleType;
  /** `start` and `round`: the score. `close`: the points between them (0: level), and who was the other. */
  points?: number;
  other?: number;
  /** `climb`: the places. */
  from?: number;
  to?: number;
}

/** They share the interval, and the last stands until the next round. */
export const awardMs = (awards: number): number => Math.floor(9_600 / Math.max(1, awards));
/** What an award says: its name, its figure, and the line under it. `names`: by slot. */
export function awardWords(a: Award, game: string, nameOf: (slot: number) => string): { label: string; figure: string; line: string } {
  const where = `in round ${["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][a.round - 1] ?? a.round}, ${game}`;
  if (a.kind === "climb") return { label: "Biggest climb", figure: `${ordinal(a.from!)} to ${ordinal(a.to!)}`, line: where };
  if (a.kind === "close") return { label: "Closest call", figure: a.points ? `By ${a.points}` : "Level", line: `${a.points ? "ahead of" : "with"} ${nameOf(a.other!)}, ${where}` };
  return { label: a.kind === "start" ? "Fastest start" : "Biggest round", figure: String(a.points), line: where };
}
