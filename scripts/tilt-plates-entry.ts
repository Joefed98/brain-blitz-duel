/**
 * Tilt's live entry in arcade-standard-check: tiltRev 16 (timed mazes, 2 Jan 2027, on tiltRev 15's pressure plates; docs/arcade-standard/tilt.md
 * "tiltRev 16"). Perfect runs are the proved deal's stored witnesses, replayed through the server. tiltRev 14's entry
 * (scripts/arcade-standard/tilt.ts leanEntry) still runs as an archived one.
 */
import { decodeInputEvents } from "../src/lib/arcade/engine";
import { TILT_REV_PLATES, TILT_S_PROGRESS_SCALE, tiltLeanEvent, type TiltState } from "../src/lib/arcade/tilt";
import { tiltPlateParts, tiltPlatesGame, TILT_REV_TIMED, TILT_V16_STD } from "../src/lib/arcade/tiltPlates";
import { tiltTimedDeals } from "../src/lib/duel/tiltDealTimed.server";
import { replayTiltRun } from "../src/lib/duel/tilt";
import type { StdEntry } from "./arcade-standard/entry";
import { candidateSeed, readWitnesses } from "./strategy-deal-lib";
import { TILT_PLATES_BANK, tiltPlatesRunString } from "./tilt-plates-deal";

const record = (s: TiltState) => {
  const p = tiltPlateParts(s);
  return { core: p.core, par: p.par };
};
const replayed = (seed: number, events: Parameters<typeof tiltPlatesRunString>[2]) => replayTiltRun(seed, tiltPlatesRunString(seed, "normal", events, 16), TILT_REV_TIMED).score;

export const tiltPlatesEntry: StdEntry = {
  type: "tilt",
  field: "tiltRev",
  rev: TILT_REV_TIMED,
  before: TILT_REV_PLATES,
  parts: TILT_V16_STD.parts,
  spec: TILT_V16_STD,
  liveSpec: true,
  perfect: () =>
    readWitnesses(TILT_PLATES_BANK.witness)
      .witnesses.filter((w) => w.level === "normal")
      .filter((_, n) => n % 40 === 0)
      .map((w) => {
        const seed = candidateSeed(w.i);
        const r = replayTiltRun(seed, tiltPlatesRunString(seed, "normal", decodeInputEvents(w.log), 16), TILT_REV_TIMED);
        return { label: `the tiltRev 16 deal's witness on seed ${seed}, server replay`, score: r.flagged ? -1 : r.score, parts: record(r.state) };
      }),
  played: () => tiltTimedDeals("normal").slice(0, 2).map((seed) => ({ label: `seed ${seed}: one lean, let go at once`, score: replayed(seed, [tiltLeanEvent(1, 0, 30), tiltLeanEvent(0, 0, 31)]), want: 1 })),
  idle: () => tiltTimedDeals("normal").slice(0, 2).map((seed) => ({ label: `seed ${seed}: no input`, score: replayed(seed, []) })),
  help: { terms: ["equal share for each maze", "how near home", "inside its own time"] },
  extra: (ok) => {
    const s = tiltPlatesGame(undefined, 16).init(tiltTimedDeals("normal")[0]!);
    const at = (patch: Partial<TiltState>) => tiltPlateParts({ ...s, ...patch });
    ok(at({ mazes: 1, mazeTicks: [9999] }).core === 43 && at({ mazes: 2, mazeTicks: [9999, 9999] }).core === 86 && at({ mazes: 3, mazeTicks: [9999, 9999, 9999] }).core === 130, "three mazes pay 43, 86 and 130 (even shares of 130, rounded once)");
    ok(at({ mazes: 3, mazeTicks: [1, 9999, 9999] }).par === 23 && at({ mazes: 3, mazeTicks: [1, 1, 1] }).total === 200, "each maze inside its time pays a third of the 70");
    ok(at({ mazes: 0, progMaze: 0, prog: TILT_S_PROGRESS_SCALE }).core === 26, "the maze being played pays at most 60 % of its share");
    ok(at({ mazes: 3, mazeTicks: [1, 1, 1], falls: 9, cleanTo: 0 }).total === 200, "falls take no points off");
  },
};
