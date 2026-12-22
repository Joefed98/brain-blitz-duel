/**
 * Spacewalk on the arcade scoring standard (docs/arcade-standard/cross.md): crossRev 18 since 22 Dec 2026, the cargo run
 * (five deliveries, two safe decks, damage-free deliveries, completion speed). Perfect runs are the deal's own witnesses
 * (scripts/cross18-deal.ts), replayed by the server. Played: one sideways step scores 1.
 */
import { crossCheckpoint, crossGameFor, CROSS_CHECKPOINT_INTERVAL, CROSS_INPUT_MOVE, type CrossState } from "../../src/lib/arcade/cross";
import { cargoBandParts, CROSS_CARGO_STD, CROSS_REV_CARGO } from "../../src/lib/arcade/crossCargo";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { encodeCrossRun, replayCrossRun } from "../../src/lib/duel/cross";
import { LEVELS, readWins } from "../cross18-deal";
import type { StdEntry, StdRun } from "./entry";

/** A log played through the phone's sim and then the server replay (the server's score). */
export function serverScore(seed: number, events: ArcadeInputEvent[]): number {
  const game = crossGameFor(CROSS_REV_CARGO);
  const byTick = new Map(events.map((e) => [e.t, e]));
  let state = game.init(seed) as CrossState;
  const checkpoints = [];
  while (!game.isOver(state)) {
    state = game.step(state, byTick.get(state.tick + 1) ?? null);
    if (state.tick % CROSS_CHECKPOINT_INTERVAL === 0) checkpoints.push(crossCheckpoint(state));
  }
  const r = replayCrossRun(seed, encodeCrossRun({ seed, claimedScore: game.score(state), events, endTick: state.tick, checkpoints }), CROSS_REV_CARGO);
  return r.flagged ? -1 : r.score;
}
const seeds = () => readWins().normal.slice(0, 2).map((w) => w.seed);

export const entry: StdEntry = {
  type: "cross",
  field: "crossRev",
  rev: CROSS_REV_CARGO,
  before: CROSS_REV_CARGO - 1,
  parts: CROSS_CARGO_STD.parts,
  spec: CROSS_CARGO_STD,
  liveSpec: true,
  perfect: (): StdRun[] => {
    const wins = readWins();
    return LEVELS.flatMap((level) => wins[level].slice(0, 3).map(({ seed, raw }) => {
      const r = replayCrossRun(seed, raw, CROSS_REV_CARGO, level);
      const p = cargoBandParts(r.state);
      return { label: `${level} seed ${seed} (five deliveries in ${r.endedSeconds} s)`, score: r.flagged || p.points + p.bonus !== 200 ? -1 : r.score };
    }));
  },
  played: (): StdRun[] => seeds().map((seed) => ({ label: `seed ${seed}: one sideways step`, score: serverScore(seed, [{ t: 5, k: CROSS_INPUT_MOVE, a: 2, b: 0, c: 0, d: 0 }]), want: 1 })),
  idle: (): StdRun[] => seeds().map((seed) => ({ label: `seed ${seed}: no input`, score: serverScore(seed, []) })),
  help: { terms: ["Deliveries", "First deck", "Second deck with cargo", "Damage-free deliveries", "Completion speed"] },
};
