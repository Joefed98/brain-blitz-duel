/** The Storm live on the room's TV: the line under the two arenas, from the match itself. Pure. */
import { stormIsOut, STORM_THREE_TICKS } from "@/lib/arcade/storm";
import { waitingIn } from "../kit/attack";
import type { StormMark } from "./match";
import type { StormLiveState } from "./game";
import { backIn } from "./view";

const STORMS = ["first", "second", "third"];
/** A moment is said for this long, ticks. */
const SAID = 150;

/** `points`: as the TV shows them. `marks`: what has happened lately, the first seat's as `mine`. */
export function stormTvLine(s: StormLiveState, points: readonly [number, number], marks: readonly StormMark[], names: readonly [string, string]): string {
  const name = (m: StormMark) => names[m.mine ? 0 : 1];
  const other = (m: StormMark) => names[m.mine ? 1 : 0];
  const lately = (kind: StormMark["kind"]) => marks.filter((m) => m.kind === kind && s.tick - m.tick < SAID).pop();
  const out = s.seats.map((p) => stormIsOut(p.run) || p.run.ended === 2);
  const struck = lately("struck");
  if (struck) return `${other(struck)}’s lightning hits ${name(struck)}`;
  if (out[0] && out[1]) return s.tick < 2 * STORM_THREE_TICKS ? `Both out, back in ${backIn(s.tick)} s` : "Both out";
  if (out[0] || out[1]) {
    const gone = names[out[0] ? 0 : 1];
    return s.seats[out[0] ? 0 : 1].run.ended === 2 ? `${gone} is out of the last storm` : `${gone} is out, back in ${backIn(s.tick)} s`;
  }
  const landed = lately("landed");
  if (landed) return `${other(landed)}’s lightning is coming down on ${name(landed)}`;
  const off = lately("off");
  if (off) return `${name(off)} takes ${off.n} off`;
  const sent = lately("sent");
  if (sent) return `${name(sent)} sends ${sent.n} to ${other(sent)}`;
  const most = Math.max(...s.seats.map((p) => waitingIn(p.lane)));
  if (most === 0 && s.tick % STORM_THREE_TICKS < 240) return `The ${STORMS[Math.min(2, Math.floor(s.tick / STORM_THREE_TICKS))]} storm`;
  const [a, b] = points;
  return a === b ? `Level at ${a}–${b}` : `${names[a > b ? 0 : 1]} leads ${Math.max(a, b)}–${Math.min(a, b)}`;
}
