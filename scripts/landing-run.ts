/**
 * Landing Lights (landingRev 1) for the checks: the run a phone would send for a drag log (claimed score and
 * checkpoints included), played on the stored arrival schedule exactly as ArcadeCanvasStage plays it (one event a tick,
 * on the tick it was applied). Not a check: landing-check, landing-200-check and the arcade-standard entry import it.
 */
import { inputAt, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { landingCheckpoint, landingGameFor, LL_CHECKPOINT_INTERVAL, type LandingCheckpoint, type LandingState } from "../src/lib/arcade/landing";
import { encodeLandingRun, type LandingPuzzleData } from "../src/lib/duel/landing";

export function landingPhoneRun(puzzle: Pick<LandingPuzzleData, "level" | "arrivals" | "seed"> & { landingRev?: number }, events: readonly ArcadeInputEvent[], opts: { stopAt?: number } = {}): { answer: string; state: LandingState } {
  const game = landingGameFor(puzzle.level ?? "normal", puzzle.arrivals, puzzle.landingRev ?? 1);
  let s = game.init(puzzle.seed);
  const log: ArcadeInputEvent[] = [];
  const checkpoints: LandingCheckpoint[] = [];
  const byTick = new Map(events.map((e) => [e.t, e]));
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    const e = opts.stopAt !== undefined && t > opts.stopAt ? undefined : byTick.get(t);
    if (e) log.push({ ...e, d: e.d ?? 0 });
    s = game.step(s, inputAt(log, t));
    if (s.tick % LL_CHECKPOINT_INTERVAL === 0) checkpoints.push(landingCheckpoint(s));
  }
  return { answer: encodeLandingRun({ seed: puzzle.seed, claimedScore: game.score(s), events: log, endTick: s.tick, checkpoints }), state: s };
}
