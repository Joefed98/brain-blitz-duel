/**
 * Fission on the arcade scoring standard (docs/arcade-standard/burst.md): burstRev 18 since 22 Dec 2026, splits and fusions
 * (waves, clear speed, accuracy). Perfect runs are the deal's own witnesses (scripts/burst18-deal.ts), replayed by the
 * server. Played: one shot, and a walk that fires as it goes. Idle: no input, 0.
 */
import { burstFusionParts, BURST_FUSION_STD, BURST_REV_FUSION } from "../../src/lib/arcade/burstFusion";
import { burstEdge, burstGameFor, BURST_REV_DIRECTIONAL, type BurstDirection } from "../../src/lib/arcade/burst";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { finishRun, serverFusion } from "../burst-fusion-player";
import { LEVELS, readWins } from "../burst18-deal";
import type { StdEntry, StdRun } from "./entry";

const seeds = () => readWins().normal.slice(0, 2).map((w) => w.seed);
/** A run that holds `dir(tick)` and taps every `every` ticks, as the phone's controls send it. */
function held(seed: number, every: number, dir: (t: number) => BurstDirection): ArcadeInputEvent[] {
  const game = burstGameFor(BURST_REV_FUSION, "normal");
  const events: ArcadeInputEvent[] = [];
  let s = game.init(seed);
  while (!game.isOver(s)) {
    const e = burstEdge(s, dir(s.tick), s.tick % every === 0 && dir(s.tick) === s.heldDir);
    if (e) events.push(e);
    s = game.step(s, e);
  }
  return events;
}
const played = (seed: number, events: ArcadeInputEvent[]): number => {
  const r = serverFusion(seed, "normal", finishRun(seed, "normal", events).raw);
  return r.flagged ? -1 : r.score;
};

export const entry: StdEntry = {
  type: "burst",
  field: "burstRev",
  rev: BURST_REV_FUSION,
  before: BURST_REV_FUSION - 1,
  parts: BURST_FUSION_STD.parts,
  spec: BURST_FUSION_STD,
  liveSpec: true,
  perfect: (): StdRun[] => {
    const wins = readWins();
    return LEVELS.flatMap((level) => wins[level].slice(0, 3).map(({ seed, raw }) => {
      const r = serverFusion(seed, level, raw);
      const parts = burstFusionParts(r.state)!;
      return {
        label: `${level} seed ${seed} (200 at ${r.endedSeconds} s)`,
        score: r.flagged ? -1 : r.score,
        parts: Object.fromEntries(parts.map((p) => [p.key, p.points])),
        partMaxes: Object.fromEntries(parts.map((p) => [p.key, p.max])),
      };
    }));
  },
  played: (): StdRun[] => seeds().flatMap((seed) => [
    { label: `seed ${seed}: shots from the middle`, score: played(seed, held(seed, 90, () => 0)) },
    { label: `seed ${seed}: a walk that fires`, score: played(seed, held(seed, 45, (t) => (Math.trunc(t / 80) % 2 ? 1 : -1))) },
  ]),
  idle: (): StdRun[] => seeds().map((seed) => ({ label: `seed ${seed}: no input`, score: played(seed, []) })),
  help: { terms: ["Waves", "Clear speed", "Accuracy"] },
  older: () => burstFusionParts(burstGameFor(BURST_REV_DIRECTIONAL).init(4242)) === null,
};
