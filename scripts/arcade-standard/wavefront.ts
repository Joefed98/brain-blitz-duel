/**
 * Wavefront on the arcade scoring standard (docs/arcade-standard/wavefront.md): wavRev 20 since 2 Jan 2027, linked
 * leaders (five waves, the gunship, the mothership, completion speed). Perfect runs are the deal's own witnesses
 * (scripts/wavefront20-deal.ts), replayed by the server. Played: one drag, and a slow sweep. Idle: no input, 0.
 */
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { wavCheckpoint, wavefrontGameFor, WAV_CHECKPOINT_INTERVAL, type WavState } from "../../src/lib/arcade/wavefront";
import { fleetBandParts, FLEET20_STD, WAV_REV_BUILD } from "../../src/lib/arcade/wavefrontFleet";
import { encodeWavefrontRun, replayWavefrontRun } from "../../src/lib/duel/wavefront";
import { LEVELS, readWins } from "../wavefront20-deal";
import type { StdEntry, StdRun } from "./entry";

/** A log played through the phone's sim and then the server replay (the server's score). */
function serverScore(seed: number, events: ArcadeInputEvent[]): number {
  const game = wavefrontGameFor(WAV_REV_BUILD);
  const byTick = new Map(events.map((e) => [e.t, e]));
  let state = game.init(seed) as WavState;
  const checkpoints = [];
  while (!game.isOver(state)) {
    state = game.step(state, byTick.get(state.tick + 1) ?? null) as WavState;
    if (state.tick % WAV_CHECKPOINT_INTERVAL === 0) checkpoints.push(wavCheckpoint(state));
  }
  const r = replayWavefrontRun(seed, encodeWavefrontRun({ seed, claimedScore: game.score(state), events, endTick: state.tick, checkpoints } as never), WAV_REV_BUILD);
  return r.flagged ? -1 : r.score;
}
const seeds = () => readWins().normal.slice(0, 2).map((w) => w.seed);
const drag = (t: number, a: number): ArcadeInputEvent => ({ t, k: ARCADE_INPUT_DRAG, a, b: 0, c: 0, d: 0 });

export const entry: StdEntry = {
  type: "wavefront",
  field: "wavRev",
  rev: WAV_REV_BUILD,
  before: WAV_REV_BUILD - 1,
  parts: FLEET20_STD.parts,
  spec: FLEET20_STD,
  liveSpec: true,
  perfect: (): StdRun[] => {
    const wins = readWins();
    return LEVELS.flatMap((level) => wins[level].slice(0, 3).map(({ seed, raw }) => {
      const r = replayWavefrontRun(seed, raw, WAV_REV_BUILD, level);
      const p = fleetBandParts(r.state);
      return { label: `${level} seed ${seed} (the mothership down at ${r.endedSeconds} s)`, score: r.flagged || p.points + p.bonus !== 200 ? -1 : r.score };
    }));
  },
  played: (): StdRun[] => seeds().flatMap((seed) => [
    { label: `seed ${seed}: one drag`, score: serverScore(seed, [drag(5, 150)]) },
    { label: `seed ${seed}: a slow sweep`, score: serverScore(seed, Array.from({ length: 50 }, (_, i) => drag(5 + i * 100, 40 + ((i * 60) % 310)))) },
  ]),
  idle: (): StdRun[] => seeds().map((seed) => ({ label: `seed ${seed}: no input`, score: serverScore(seed, []) })),
  help: { terms: ["Waves", "Gunship", "Mothership", "Completion speed"] },
};
