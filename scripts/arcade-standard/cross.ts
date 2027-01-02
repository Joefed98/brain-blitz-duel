/**
 * Spacewalk on the arcade scoring standard (docs/arcade-standard/cross.md): crossRev 20 since 2 Jan 2027, crossRev 19 with a swipe
 * made as a wait ends kept (`entry`, on the same deal and the same winning swipes); crossRev 19 of 26 Dec 2026, the timetable
 * (`earlierToo`: deliveries, open bays, safe decks, damage-free deliveries, completion speed), and crossRev 18, the cargo run of
 * 22 Dec 2026, before it (`earlier`). Perfect runs are each deal's own witnesses (scripts/cross19-deal.ts, cross18-deal.ts),
 * replayed by the server. Played: one sideways step scores 1.
 */
import { crossCheckpoint, crossGameFor, CROSS_CHECKPOINT_INTERVAL, CROSS_INPUT_MOVE, type CrossState } from "../../src/lib/arcade/cross";
import { cargoBandParts, cargoOpenPoints, CROSS_CARGO_STD, CROSS_KEPT_STD, CROSS_REV_CARGO, CROSS_REV_KEPT, CROSS_REV_TIMETABLE, CROSS_TIMETABLE_STD } from "../../src/lib/arcade/crossCargo";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { encodeCrossRun, replayCrossRun } from "../../src/lib/duel/cross";
import { LEVELS, readWins } from "../cross18-deal";
import { onKept, readWins as readWins19 } from "../cross19-deal";
import type { StdEntry, StdRun } from "./entry";

/** A log played through the phone's sim and then the server replay (the server's score). */
export function serverScore(seed: number, events: ArcadeInputEvent[], rev = CROSS_REV_CARGO): number {
  const game = crossGameFor(rev);
  const byTick = new Map(events.map((e) => [e.t, e]));
  let state = game.init(seed) as CrossState;
  const checkpoints = [];
  while (!game.isOver(state)) {
    state = game.step(state, byTick.get(state.tick + 1) ?? null);
    if (state.tick % CROSS_CHECKPOINT_INTERVAL === 0) checkpoints.push(crossCheckpoint(state));
  }
  const r = replayCrossRun(seed, encodeCrossRun({ seed, claimedScore: game.score(state), events, endTick: state.tick, checkpoints }), rev);
  return r.flagged ? -1 : r.score;
}
const step: ArcadeInputEvent[] = [{ t: 5, k: CROSS_INPUT_MOVE, a: 2, b: 0, c: 0, d: 0 }];
const perfectRuns = (wins: ReturnType<typeof readWins>, rev: number): StdRun[] =>
  LEVELS.flatMap((level) => wins[level].slice(0, 3).map(({ seed, raw }) => {
    const r = replayCrossRun(seed, raw, rev, level);
    const p = cargoBandParts(r.state);
    return { label: `${level} seed ${seed} (five deliveries in ${r.endedSeconds} s)`, score: r.flagged || p.points + p.bonus !== 200 ? -1 : r.score };
  }));

/** crossRev 19's entry: its proofs still run as an archived one. */
export const earlierToo: StdEntry = {
  type: "cross",
  field: "crossRev",
  rev: CROSS_REV_TIMETABLE,
  before: CROSS_REV_CARGO,
  parts: CROSS_TIMETABLE_STD.parts,
  spec: CROSS_TIMETABLE_STD,
  liveSpec: true,
  perfect: () => perfectRuns(readWins19(), CROSS_REV_TIMETABLE),
  played: (): StdRun[] => readWins19().normal.slice(0, 2).map(({ seed }) => ({ label: `seed ${seed}: one sideways step`, score: serverScore(seed, step, CROSS_REV_TIMETABLE), want: 1 })),
  idle: (): StdRun[] => readWins19().normal.slice(0, 2).map(({ seed }) => ({ label: `seed ${seed}: no input`, score: serverScore(seed, [], CROSS_REV_TIMETABLE) })),
  help: { terms: ["Deliveries", "Open bays", "Safe decks", "Damage-free deliveries", "Completion speed"] },
  extra(ok) {
    ok([1, 2, 3, 4, 5].map(cargoOpenPoints).join() === "13,28,45,64,85", "cross: the open bays pay 13, 15, 17, 19 and 21");
  },
};

const keptWins = (): ReturnType<typeof readWins> => {
  const wins = readWins19();
  return Object.fromEntries(LEVELS.map((level) => [level, wins[level].slice(0, 3).map((w) => ({ ...w, raw: onKept(level, w) }))])) as ReturnType<typeof readWins>;
};
export const entry: StdEntry = {
  ...earlierToo,
  rev: CROSS_REV_KEPT,
  before: CROSS_REV_TIMETABLE,
  parts: CROSS_KEPT_STD.parts,
  spec: CROSS_KEPT_STD,
  perfect: () => perfectRuns(keptWins(), CROSS_REV_KEPT),
  played: (): StdRun[] => readWins19().normal.slice(0, 2).map(({ seed }) => ({ label: `seed ${seed}: one sideways step`, score: serverScore(seed, step, CROSS_REV_KEPT), want: 1 })),
  idle: (): StdRun[] => readWins19().normal.slice(0, 2).map(({ seed }) => ({ label: `seed ${seed}: no input`, score: serverScore(seed, [], CROSS_REV_KEPT) })),
};

const seeds = () => readWins().normal.slice(0, 2).map((w) => w.seed);

/** crossRev 18's entry: its proofs still run as an archived one. */
export const earlier: StdEntry = {
  type: "cross",
  field: "crossRev",
  rev: CROSS_REV_CARGO,
  before: CROSS_REV_CARGO - 1,
  parts: CROSS_CARGO_STD.parts,
  spec: CROSS_CARGO_STD,
  liveSpec: true,
  perfect: () => perfectRuns(readWins(), CROSS_REV_CARGO),
  played: (): StdRun[] => seeds().map((seed) => ({ label: `seed ${seed}: one sideways step`, score: serverScore(seed, step), want: 1 })),
  idle: (): StdRun[] => seeds().map((seed) => ({ label: `seed ${seed}: no input`, score: serverScore(seed, []) })),
  help: { terms: ["Deliveries", "First deck", "Second deck with cargo", "Damage-free deliveries", "Completion speed"] },
};
