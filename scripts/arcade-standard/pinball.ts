/**
 * Pinball on the arcade scoring standard (docs/arcade-standard/pinball.md): pinRev 13 since 23 Dec 2026, pinRev 12's
 * table and rules with a plunger (general table, letters, drop targets, skill shots, called ramps, combinations, multiball, jackpots). Perfect runs are the deal's
 * own witnesses (scripts/pinball13-deal.ts), replayed by the server. Played: the planner's plain run with no second
 * thoughts, and a flipper pressed on a beat. Idle: no input, 0.
 */
import { pinballGameForAny, pinballStdParts, type Pin4State } from "../../src/lib/arcade/pinball4";
import { PIN_INPUT_FLIPPERS, PIN_INPUT_PLUNGER, PIN_REV_PLUNGER, PIN_REV_TALL } from "../../src/lib/arcade/pinball";
import { PIN_CALL_STD_V13 } from "../../src/lib/arcade/pinballCalls";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { replayPinballRun } from "../../src/lib/duel/pinball";
import { LEVELS, readWins } from "../pinball13-deal";
import { pinRunOf, play, served } from "../pinball11-player";
import type { StdEntry, StdRun } from "./entry";

const seeds = () => readWins().normal.slice(0, 2).map((w) => w.seed);
/** A full pull let go every 5 s, and both flippers up and down on a beat. */
const beat = (): ArcadeInputEvent[] => Array.from({ length: 170 }, (_, i) => (i % 10 ? { t: 40 + i * 30, k: PIN_INPUT_FLIPPERS, a: i % 2 ? 0 : 1 + (Math.trunc(i / 2) % 2), b: 0, c: 0, d: 0 } : { t: 40 + i * 30, k: PIN_INPUT_PLUNGER, a: 61, b: 1, c: 1, d: 0 }));
const played = (seed: number, events: ArcadeInputEvent[]): number => {
  const r = served(seed, "normal", pinRunOf(seed, "normal", events, PIN_REV_PLUNGER).raw, PIN_REV_PLUNGER);
  return r.flagged ? -1 : r.score;
};

export const entry: StdEntry = {
  type: "pinball",
  field: "pinRev",
  rev: PIN_REV_PLUNGER,
  before: PIN_REV_TALL,
  parts: PIN_CALL_STD_V13.parts,
  spec: PIN_CALL_STD_V13,
  liveSpec: true,
  perfect: (): StdRun[] => {
    const wins = readWins();
    return LEVELS.flatMap((level) => wins[level].slice(0, 3).map(({ seed, raw }) => {
      const r = replayPinballRun(seed, raw, PIN_REV_PLUNGER, level);
      const parts = pinballStdParts(r.state as Pin4State)!;
      return {
        label: `${level} seed ${seed} (200 at ${r.endedSeconds} s)`,
        score: r.flagged ? -1 : r.score,
        parts: Object.fromEntries(parts.map((p) => [p.key, p.points])),
        partMaxes: Object.fromEntries(parts.map((p) => [p.key, p.max])),
      };
    }));
  },
  played: (): StdRun[] => seeds().flatMap((seed) => [
    { label: `seed ${seed}: the plain player`, score: played(seed, play(seed, "normal", 1, PIN_REV_PLUNGER)) },
    { label: `seed ${seed}: flippers on a beat`, score: played(seed, beat()) },
  ]),
  idle: (): StdRun[] => seeds().map((seed) => ({ label: `seed ${seed}: no input`, score: played(seed, []) })),
  help: { terms: ["General table", "Letters", "Drop targets", "Skill shots", "Called ramps", "Combinations", "Multiball", "Jackpots"] },
  older: () => (pinballGameForAny(PIN_REV_TALL).init(4242) as Pin4State).plunge === undefined,
};
