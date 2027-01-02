/** What the room's TV says of a live Blockzone as it is played. Never "you": the screen is shared. A check can drive it. */
import { bfStackHeight } from "@/lib/arcade/blockfall";
import { waitingIn } from "../kit/attack";
import type { AttackMoment } from "../kit/attackWatch";
import type { BlockzoneTradeState } from "./trade";

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];
const rows = (n: number): string => `${WORDS[n] ?? n} ${n === 1 ? "row" : "rows"}`;
const NEARLY = 16;
/** A moment's line stays this long, ms. */
const SAID_MS = 1_400;

export function tradeTvLine(s: BlockzoneTradeState, moments: readonly (readonly AttackMoment[])[], now: number, names: readonly [string, string], { over, winner }: { over: boolean; winner: number | null }): string {
  const full = s.seats.map((p) => p.well.ended === 2);
  if (full[0] && full[1]) return "Both wells are full";
  if (full[0] || full[1]) return `${names[full[0] ? 0 : 1]}’s well is full`;
  const [a, b] = s.seats.map((p) => p.score) as [number, number];
  if (over) return winner === null ? "Level at the end" : `${names[winner]} wins ${Math.max(a, b)}–${Math.min(a, b)}`;
  const told = moments
    .flatMap((list, seat) => list.filter((m) => (m.k === "cancel" || m.k === "land") && now - m.at < SAID_MS).map((m) => ({ m, seat })))
    .sort((x, y) => y.m.at - x.m.at)[0];
  if (told) return told.m.k === "land" ? `${rows(told.m.n)} landed on ${names[told.seat]}` : `${names[told.seat]} cancelled ${(WORDS[told.m.n] ?? String(told.m.n)).toLowerCase()}`;
  const coming = s.seats.map((p) => waitingIn(p.lane));
  const to = coming[1]! > coming[0]! ? 1 : 0;
  if (coming[to]) return `${rows(coming[to]!)} on ${coming[to] === 1 ? "its" : "their"} way to ${names[to]}`;
  if (s.extra) return "Level: the next row wins";
  const high = s.seats.findIndex((p) => bfStackHeight(p.well.board) >= NEARLY);
  if (high >= 0) return `${names[high]}’s well is nearly full`;
  return a === b ? `Level at ${a}` : `${names[a > b ? 0 : 1]} leads by ${Math.abs(a - b)}`;
}
