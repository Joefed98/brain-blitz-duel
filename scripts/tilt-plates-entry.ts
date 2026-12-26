/**
 * Tilt's live entry in arcade-standard-check: tiltRev 15 (pressure plates, 22 Dec 2026; docs/arcade-standard/tilt.md
 * "tiltRev 15"). Perfect runs are the proved deal's stored witnesses, replayed through the server. tiltRev 14's entry
 * (scripts/arcade-standard/tilt.ts leanEntry) still runs as an archived one.
 */
import { decodeInputEvents } from "../src/lib/arcade/engine";
import { TILT_REV_LEAN, TILT_REV_PLATES, TILT_S_PROGRESS_SCALE, tiltLeanEvent, type TiltState } from "../src/lib/arcade/tilt";
import { tiltPlateParts, tiltPlatesGame, TILT_V15_STD } from "../src/lib/arcade/tiltPlates";
import { TILT_DEAL_PLATES } from "../src/lib/duel/tiltDealPlates.server";
import { replayTiltRun } from "../src/lib/duel/tilt";
import type { StdEntry } from "./arcade-standard/entry";
import { candidateSeed, readWitnesses } from "./strategy-deal-lib";
import { TILT_PLATES_BANK, tiltPlatesRunString } from "./tilt-plates-deal";

const record = (s: TiltState) => {
  const p = tiltPlateParts(s);
  return { core: p.core, par: p.par };
};
const replayed = (seed: number, events: Parameters<typeof tiltPlatesRunString>[2]) => replayTiltRun(seed, tiltPlatesRunString(seed, "normal", events), TILT_REV_PLATES).score;

export const tiltPlatesEntry: StdEntry = {
  type: "tilt",
  field: "tiltRev",
  rev: TILT_REV_PLATES,
  before: TILT_REV_LEAN,
  parts: TILT_V15_STD.parts,
  spec: TILT_V15_STD,
  liveSpec: true,
  perfect: () =>
    readWitnesses(TILT_PLATES_BANK.witness)
      .witnesses.filter((w) => w.level === "normal")
      .filter((_, n) => n % 40 === 0)
      .map((w) => {
        const seed = candidateSeed(w.i);
        const r = replayTiltRun(seed, tiltPlatesRunString(seed, "normal", decodeInputEvents(w.log)), TILT_REV_PLATES);
        return { label: `the tiltRev 15 deal's witness on seed ${seed}, server replay`, score: r.flagged ? -1 : r.score, parts: record(r.state) };
      }),
  played: () => TILT_DEAL_PLATES.normal.slice(0, 2).map((seed) => ({ label: `seed ${seed}: one lean, let go at once`, score: replayed(seed, [tiltLeanEvent(1, 0, 30), tiltLeanEvent(0, 0, 31)]), want: 1 })),
  idle: () => TILT_DEAL_PLATES.normal.slice(0, 2).map((seed) => ({ label: `seed ${seed}: no input`, score: replayed(seed, []) })),
  help: { terms: ["equal share for each maze", "how near home", "before its own time runs out"] },
  extra: (ok) => {
    const s = tiltPlatesGame().init(TILT_DEAL_PLATES.normal[0]!);
    const at = (patch: Partial<TiltState>) => tiltPlateParts({ ...s, ...patch });
    ok(at({ mazes: 1 }).core === 56 && at({ mazes: 2 }).core === 113 && at({ mazes: 3 }).core === 170, "three mazes pay 56, 113 and 170 (even shares of 170, rounded once)");
    ok(at({ mazes: 3, parsMet: 1 }).par === 10 && at({ mazes: 3, parsMet: 3 }).total === 200, "each maze within par pays 10 of the 30");
    ok(at({ mazes: 0, progMaze: 0, prog: TILT_S_PROGRESS_SCALE }).core === 34, "the maze being played pays at most 60 % of its share");
    ok(at({ mazes: 3, parsMet: 3, falls: 9, cleanTo: 0 }).total === 200, "falls take no points off");
  },
};
