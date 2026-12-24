/**
 * Sports part A's finish clock (Dec 2026; display only): how far a signed look's finish has run, one way for Flightpath,
 * Swish, Ringer and Puck Rush, in 2D and in 3D. The shared round end's moment decides where there is one; a stage with
 * none (an example, a followed player's) plays the same finish from the run's last tick.
 */
import { roundEndNow } from "@/lib/roundEnd/moment";
import type { FinishLengths, RoundOutcome } from "@/lib/roundEnd/types";
import { reducedMotion } from "./art.renderer";

export interface LookFinish<C extends string = string> {
  /** Ms into the finish, held at its end. */
  t: number;
  win: boolean;
  /** The loss's own picture ("clock" for a win, where it means nothing). */
  cause: C;
}

/** By view: the finish it is on, so a sequence that has closed leaves the settled frame up and never plays it again. */
const seen = new WeakMap<object, { from: number; outcome: RoundOutcome }>();

export function lookFinishNow<C extends string>(
  type: string,
  view: object,
  ended: boolean,
  outcome: () => RoundOutcome,
  lengths: FinishLengths & { loss: number },
): LookFinish<C> | null {
  if (!ended) {
    seen.delete(view);
    return null;
  }
  const now = typeof performance === "undefined" ? 0 : performance.now();
  const m = roundEndNow(type);
  let mine = seen.get(view);
  if (m?.phase === "finish") mine = { from: m.startedAt, outcome: m.outcome };
  else mine ??= { from: m ? -Infinity : now, outcome: m?.outcome ?? outcome() };
  seen.set(view, mine);
  const win = mine.outcome.result === "win";
  const all = win ? lengths.win : lengths.loss;
  const settled = m ? m.still || m.phase !== "finish" : reducedMotion();
  return { t: settled ? all : Math.min(all, now - mine.from), win, cause: (mine.outcome.result === "win" ? "clock" : mine.outcome.cause) as C };
}

/** A stored count in words for a signed result line ("Seven goals at the buzzer"). */
const COUNTS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const PLACES = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"];
const capital = (w: string | undefined) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : null);
export const countWord = (n: unknown): string | null => (typeof n === "number" ? capital(COUNTS[n]) : null);
export const placeWord = (n: unknown): string | null => (typeof n === "number" ? capital(PLACES[n]) : null);
