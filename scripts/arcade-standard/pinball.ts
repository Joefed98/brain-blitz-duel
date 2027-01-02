/**
 * Pinball on the arcade scoring standard (docs/arcade-standard/pinball.md): pinRev 14 since 2 Jan 2027, pinRev 13's table on its own
 * levels and points; pinRev 13 since 23 Dec 2026, pinRev 12's table and rules with a plunger (general table, letters, drop targets, skill shots, called ramps, combinations, multiball, jackpots). Perfect runs are the deal's
 * own witnesses (scripts/pinball13-deal.ts, scripts/pinball14-deal.ts), replayed by the server. Played: the planner's plain run with no second
 * thoughts, and a flipper pressed on a beat. Idle: no input, 0.
 */
import { pinballGameForAny, pinballStdParts, type Pin4State } from "../../src/lib/arcade/pinball4";
import { PIN_INPUT_FLIPPERS, PIN_INPUT_PLUNGER, PIN_REV_BUILD, PIN_REV_PLUNGER, PIN_REV_TALL } from "../../src/lib/arcade/pinball";
import { PIN_BUILD_STD, PIN_CALL_STD_V13 } from "../../src/lib/arcade/pinballCalls";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { replayPinballRun } from "../../src/lib/duel/pinball";
import type { StdSpec } from "../../src/lib/arcade/arcadeStandard";
import { LEVELS, readWins, type Wins } from "../pinball13-deal";
import { readWins14 } from "../pinball14-deal";
import { pinRunOf, play, served } from "../pinball11-player";
import type { StdEntry, StdRun } from "./entry";

const seeds = () => readWins().normal.slice(0, 2).map((w) => w.seed);
/** A full pull let go every 5 s, and both flippers up and down on a beat. */
const beat = (): ArcadeInputEvent[] => Array.from({ length: 170 }, (_, i) => (i % 10 ? { t: 40 + i * 30, k: PIN_INPUT_FLIPPERS, a: i % 2 ? 0 : 1 + (Math.trunc(i / 2) % 2), b: 0, c: 0, d: 0 } : { t: 40 + i * 30, k: PIN_INPUT_PLUNGER, a: 61, b: 1, c: 1, d: 0 }));
const playedOn = (rev: number) => (seed: number, events: ArcadeInputEvent[]): number => {
  const r = served(seed, "normal", pinRunOf(seed, "normal", events, rev).raw, rev);
  return r.flagged ? -1 : r.score;
};

/** One stamp's case on its own witnesses. */
const caseOf = (rev: number, spec: StdSpec, winsOf: () => Wins, older: () => boolean): StdEntry => {
  const played = playedOn(rev);
  return {
  type: "pinball",
  field: "pinRev",
  rev,
  before: rev - 1,
  parts: spec.parts,
  spec,
  liveSpec: true,
  perfect: (): StdRun[] => {
    const wins = winsOf();
    return LEVELS.flatMap((level) => wins[level].slice(0, 3).map(({ seed, raw }) => {
      const r = replayPinballRun(seed, raw, rev, level);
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
    { label: `seed ${seed}: the plain player`, score: played(seed, play(seed, "normal", 1, rev)) },
    { label: `seed ${seed}: flippers on a beat`, score: played(seed, beat()) },
  ]),
  idle: (): StdRun[] => seeds().map((seed) => ({ label: `seed ${seed}: no input`, score: played(seed, []) })),
  help: { terms: ["General table", "Letters", "Drop targets", "Skill shots", "Called ramps", "Combinations", "Multiball", "Jackpots", ...(rev === PIN_REV_BUILD ? ["Ball bonus"] : [])] },
  older,
  };
};
const v13 = caseOf(PIN_REV_PLUNGER, PIN_CALL_STD_V13, readWins, () => (pinballGameForAny(PIN_REV_TALL).init(4242) as Pin4State).plunge === undefined);
export const entry: StdEntry = {
  ...caseOf(PIN_REV_BUILD, PIN_BUILD_STD, readWins14, () => pinballStdParts(pinballGameForAny(PIN_REV_PLUNGER).init(4242) as Pin4State)!.map((p) => p.max).join() === "40,25,20,15,30,30,15,25"),
  // Stored rounds: everything pinRev 13's case says still holds on its own witnesses.
  extra: (ok) => {
    const total = (r: StdRun) => Object.values(r.parts ?? {}).reduce((a, b) => a + b, 0);
    for (const r of v13.perfect()) ok(r.score === 200 && total(r) === 200, `pinball: pinRev 13, ${r.label}`);
    ok(v13.played!().every((r) => r.score >= 1) && v13.idle().every((r) => r.score === 0) && v13.older!(), "pinball: pinRev 13's plain, beaten-on and idle runs score as they did");
  },
};
