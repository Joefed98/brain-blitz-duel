/**
 * Roofbound, the lava sprint (flipRev 19): what has happened between two states of a run, for the picture and the sound. A phone may run
 * two ticks for one picture, so nothing here reads a single tick's cue: each moment is found from what the sim counts. Display only.
 */
import { FR_RUN, type FrState } from "./flipRace";

export type FrMomentKind = "leap" | "dash" | "land" | "late" | "stride" | "full" | "smash" | "slide" | "under" | "hit" | "up" | "home" | "time";
export interface FrHappened {
  what: FrMomentKind;
  lane: number;
}
/** What happened after `a` and up to `b`, in the order it is best shown. `a` null: the run has just been met, and nothing has. */
export function frHappened(a: FrState | null, b: FrState): FrHappened[] {
  if (!a || a === b || b.tick <= a.tick || a.seed !== b.seed) return [];
  const out: FrHappened[] = [],
    say = (what: FrMomentKind, lane = b.lane): void => void out.push({ what, lane });
  if (b.lates > a.lates) say(b.kick >= 900 ? "stride" : "late", a.lane);
  if (b.dashes > a.dashes) say("dash", a.lane);
  else if (b.leaps > a.leaps) say("leap", a.lane);
  if (b.hits > a.hits) say("hit");
  if (b.smashes > a.smashes) say("smash");
  if (b.landAt !== a.landAt) say(a.hold > 0 && b.hold === 0 ? "up" : "land", b.to >= 0 ? b.lane : b.lane);
  if (b.charge >= FR_RUN.charge && a.charge < FR_RUN.charge) say("full");
  if (b.slides > a.slides) say("slide");
  if (b.under !== a.under && b.under >= 0) say("under");
  if (b.done && !a.done) say("home");
  else if (b.tick >= 5400 && a.tick < 5400) say("time");
  return out;
}
